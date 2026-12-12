"""Auth: verifies Supabase access tokens (or accepts a demo user in DEMO_MODE)."""
import logging
import time
from dataclasses import dataclass

import httpx
from fastapi import Header, HTTPException

from .config import demo_mode, env


@dataclass
class User:
    id: str
    email: str


log = logging.getLogger("auth")
_cache: dict = {}   # token -> (expires_at, User)


async def get_user(authorization: str = Header(default="")) -> User:
    token = authorization[7:].strip() if authorization.lower().startswith("bearer ") else ""
    if not token:
        raise HTTPException(401, "Please log in first.")

    url = env("SUPABASE_URL")
    if not url:
        if demo_mode():
            return User(id="demo-user", email="demo@persona.ai")
        raise HTTPException(500, "Server auth is not configured. Set SUPABASE_URL or DEMO_MODE=true.")

    hit = _cache.get(token)
    if hit and hit[0] > time.time():
        return hit[1]

    key = env("SUPABASE_ANON_KEY") or env("SUPABASE_SERVICE_ROLE_KEY")
    try:
        async with httpx.AsyncClient(timeout=10) as c:
            r = await c.get(f"{url.rstrip('/')}/auth/v1/user", headers={"apikey": key, "Authorization": f"Bearer {token}"})
    except httpx.HTTPError as e:
        log.error("Cannot reach Supabase at %s to verify the login: %r. Check SUPABASE_URL in backend/.env "
                  "(it must look like https://<project-ref>.supabase.co) and this computer's internet/VPN/firewall.", url, e)
        raise HTTPException(503, "The server could not reach the login service (Supabase). Check SUPABASE_URL in backend/.env and your internet connection, then restart the backend.")
    if r.status_code != 200:
        if r.status_code in (400, 403) or "apikey" in r.text.lower():
            log.error("Supabase rejected the API key (HTTP %s). SUPABASE_ANON_KEY in backend/.env is wrong or from a different project.", r.status_code)
        raise HTTPException(401, "Your session has expired. Please log in again.")
    j = r.json()
    user = User(id=j["id"], email=j.get("email", ""))
    if len(_cache) > 500:
        _cache.clear()
    _cache[token] = (time.time() + 60, user)
    return user
