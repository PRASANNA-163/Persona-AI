from dotenv import load_dotenv

load_dotenv()  # must run before modules that read env

import logging

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from core.config import cors_origins, demo_mode, env, supabase_configured
from routers import ai, portfolio

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("persona")

app = FastAPI(title="Persona AI", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=cors_origins(), allow_methods=["*"], allow_headers=["*"])
app.include_router(ai.router)
app.include_router(portfolio.router)


@app.on_event("startup")
async def _startup():
    from ai.providers import get_manager
    log.info("Persona AI started | demo_mode=%s | supabase=%s", demo_mode(), supabase_configured())
    if demo_mode():
        log.warning("DEMO_MODE is ON: any bearer token is accepted. Never use this in production.")

    names = [p.name for p in get_manager().providers]
    if names:
        log.info("AI providers ready (in fallback order): %s", " -> ".join(names))
    else:
        log.warning("NO AI KEYS FOUND. The Professionalise buttons will fail until GEMINI_API_KEY or GROQ_API_KEY "
                    "is set in backend/.env. Restart the backend after editing .env.")

    url = env("SUPABASE_URL").rstrip("/")
    if url:
        if not url.startswith(("http://", "https://")):
            log.error("SUPABASE_URL must start with https:// (got %r).", url)
        else:
            try:
                async with httpx.AsyncClient(timeout=6) as c:
                    r = await c.get(f"{url}/auth/v1/settings", headers={"apikey": env("SUPABASE_ANON_KEY") or env("SUPABASE_SERVICE_ROLE_KEY")})
                if r.status_code == 200:
                    log.info("Supabase reachable at %s", url)
                else:
                    log.error("Supabase answered HTTP %s. Check SUPABASE_URL and SUPABASE_ANON_KEY belong to the same project.", r.status_code)
            except httpx.HTTPError as e:
                log.error("CANNOT REACH SUPABASE at %s: %r. Logins cannot be verified, so every /ai and /portfolio call will return 503. "
                          "Check SUPABASE_URL, your internet connection, VPN and firewall.", url, e)


@app.get("/")
def root():
    return {"name": "Persona AI API", "docs": "/docs", "health": "/health"}


@app.get("/health")
def health():
    from ai.providers import get_manager
    return {"ok": True, "demo_mode": demo_mode(), "supabase": supabase_configured(),
            "ai_providers": [p.name for p in get_manager().providers], "ai_status": get_manager().status()}
