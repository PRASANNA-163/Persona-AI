"""Portfolio storage: Supabase Postgres (PostgREST) or a local JSON file in DEMO_MODE."""
import asyncio
import json
from pathlib import Path

import httpx

from .config import env, supabase_configured

LOCAL = Path(__file__).resolve().parent.parent / "data" / "portfolios.json"
_lock = asyncio.Lock()


class LocalStore:
    def _read(self):
        try:
            return json.loads(LOCAL.read_text(encoding="utf-8"))
        except (FileNotFoundError, json.JSONDecodeError):
            return {}

    async def get_by_slug(self, slug):
        return next((r for r in self._read().values() if r["slug"] == slug), None)

    async def get_by_user(self, user_id):
        return self._read().get(user_id)

    async def save(self, row):
        async with _lock:
            rows = self._read()
            rows[row["user_id"]] = row
            LOCAL.parent.mkdir(parents=True, exist_ok=True)
            LOCAL.write_text(json.dumps(rows), encoding="utf-8")
        return row


class SupabaseStore:
    @property
    def _h(self):
        k = env("SUPABASE_SERVICE_ROLE_KEY")
        return {"apikey": k, "Authorization": f"Bearer {k}", "Content-Type": "application/json"}

    @property
    def _u(self):
        return env("SUPABASE_URL").rstrip("/") + "/rest/v1/portfolios"

    async def _select(self, params):
        async with httpx.AsyncClient(timeout=15) as c:
            r = await c.get(self._u, params={**params, "select": "*", "limit": "1"}, headers=self._h)
        r.raise_for_status()
        rows = r.json()
        return rows[0] if rows else None

    async def get_by_slug(self, slug):
        return await self._select({"slug": f"eq.{slug}"})

    async def get_by_user(self, user_id):
        return await self._select({"user_id": f"eq.{user_id}"})

    async def save(self, row):
        h = {**self._h, "Prefer": "resolution=merge-duplicates,return=representation"}
        async with httpx.AsyncClient(timeout=15) as c:
            r = await c.post(self._u, params={"on_conflict": "user_id"}, json=row, headers=h)
        r.raise_for_status()
        out = r.json()
        return out[0] if out else row


def get_store():
    return SupabaseStore() if supabase_configured() else LocalStore()
