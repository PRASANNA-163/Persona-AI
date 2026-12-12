"""AI providers with automatic fallback (Gemini -> Groq -> xAI Grok ...)."""
import os
import time
import logging
import httpx

log = logging.getLogger("ai")


class ProviderError(Exception):
    def __init__(self, provider: str, status, message: str):
        super().__init__(f"{provider}: {status} {message}")
        self.provider = provider
        self.status = status


class AllProvidersFailed(Exception):
    def __init__(self, message: str = "", configured: bool = True):
        super().__init__(message)
        self.configured = configured   # False => no API key is set at all


class Provider:
    name = "base"

    def __init__(self, api_key, model):
        self.api_key = api_key
        self.model = model

    @property
    def enabled(self) -> bool:
        return bool(self.api_key)

    async def generate(self, client, system, user):
        raise NotImplementedError


class GeminiProvider(Provider):
    name = "gemini"

    async def generate(self, client, system, user):
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"
        body = {
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": [{"role": "user", "parts": [{"text": user}]}],
            "generationConfig": {"temperature": 0.7, "maxOutputTokens": 700},
        }
        r = await client.post(url, json=body, headers={"x-goog-api-key": self.api_key})
        if r.status_code != 200:
            raise ProviderError(self.name, r.status_code, r.text[:200])
        try:
            parts = r.json()["candidates"][0]["content"]["parts"]
            return "".join(p.get("text", "") for p in parts).strip()
        except (KeyError, IndexError, TypeError):
            raise ProviderError(self.name, 502, "empty or blocked response")


class OpenAICompatProvider(Provider):
    """Groq, xAI Grok and OpenAI share the same request format."""

    def __init__(self, name, base_url, api_key, model):
        super().__init__(api_key, model)
        self.name = name
        self.base_url = base_url

    async def generate(self, client, system, user):
        body = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            "temperature": 0.7,
            "max_tokens": 700,
        }
        r = await client.post(self.base_url, json=body, headers={"Authorization": f"Bearer {self.api_key}"})
        if r.status_code != 200:
            raise ProviderError(self.name, r.status_code, r.text[:200])
        try:
            return r.json()["choices"][0]["message"]["content"].strip()
        except (KeyError, IndexError, TypeError):
            raise ProviderError(self.name, 502, "empty response")


def _env(name: str, default: str = "") -> str:
    """Read an env value and drop stray spaces/quotes that often sneak in when pasting keys on Windows."""
    return os.getenv(name, default).strip().strip("\"'").strip()


def _registry() -> dict:
    return {
        "gemini": GeminiProvider(_env("GEMINI_API_KEY"), _env("GEMINI_MODEL", "gemini-2.5-flash")),
        "groq": OpenAICompatProvider(
            "groq", "https://api.groq.com/openai/v1/chat/completions",
            _env("GROQ_API_KEY"), _env("GROQ_MODEL", "llama-3.3-70b-versatile")),
        "xai": OpenAICompatProvider(
            "xai", "https://api.x.ai/v1/chat/completions",
            _env("XAI_API_KEY"), _env("XAI_MODEL", "grok-3-mini")),
    }


class AIManager:
    def __init__(self, providers=None):
        if providers is None:
            reg = _registry()
            order = [n.strip() for n in _env("AI_PROVIDER_ORDER", "gemini,groq").split(",")]
            providers = [reg[n] for n in order if n in reg and reg[n].enabled]
        self.providers = providers
        self.cooldown_until: dict = {}
        if not self.providers:
            log.warning("No AI providers configured - check GEMINI_API_KEY / GROQ_API_KEY in .env")

    @staticmethod
    def _cooldown(err: ProviderError) -> int:
        if err.status == 429:
            return 300      # quota / rate limit -> pause 5 min
        if err.status in (400, 401, 403, 404):
            return 3600     # bad key / model / no access -> pause 1 h
        return 30           # 5xx, empty response

    async def generate(self, system: str, user: str):
        """Returns (text, provider_name). Raises AllProvidersFailed."""
        now = time.time()
        live = [p for p in self.providers if self.cooldown_until.get(p.name, 0) <= now]
        candidates = live or self.providers   # if all cooling down, still try them
        errors = []
        if not self.providers:
            raise AllProvidersFailed("no providers configured", configured=False)
        async with httpx.AsyncClient(timeout=25.0) as client:
            for p in candidates:
                try:
                    text = await p.generate(client, system, user)
                    if not text:
                        raise ProviderError(p.name, 502, "empty text")
                    return text, p.name
                except ProviderError as e:
                    self.cooldown_until[p.name] = time.time() + self._cooldown(e)
                    log.warning("AI provider failed, falling back: %s", e)
                    errors.append(str(e))
                except (httpx.TimeoutException, httpx.TransportError) as e:
                    self.cooldown_until[p.name] = time.time() + 30
                    log.warning("AI network error %s: %r", p.name, e)
                    errors.append(f"{p.name}: network error")
        raise AllProvidersFailed("; ".join(errors) or "no providers configured", configured=bool(self.providers))

    def status(self) -> list:
        now = time.time()
        return [{"name": p.name, "model": p.model, "paused_for_seconds": max(0, int(self.cooldown_until.get(p.name, 0) - now))}
                for p in self.providers]


_manager = None


def get_manager() -> AIManager:
    global _manager
    if _manager is None:
        _manager = AIManager()
    return _manager
