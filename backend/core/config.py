import os


def env(name, default=""):
    return os.getenv(name, default).strip()


def demo_mode() -> bool:
    return env("DEMO_MODE", "false").lower() == "true"


def supabase_configured() -> bool:
    return bool(env("SUPABASE_URL") and env("SUPABASE_SERVICE_ROLE_KEY"))


def public_base() -> str:
    return env("PUBLIC_BASE_URL", "http://localhost:8000").rstrip("/")


def cors_origins():
    return [o.strip().rstrip("/") for o in env("FRONTEND_URL", "http://localhost:5173").split(",") if o.strip()]
