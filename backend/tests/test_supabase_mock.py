"""Checks the exact HTTP requests sent to Supabase and Resend (mocked - no network, no keys)."""
import asyncio
import json
import os

import httpx
import pytest

from core import mailer, store  # noqa: E402
from core.auth import get_user, _cache  # noqa: E402
from fastapi import HTTPException  # noqa: E402

REAL = httpx.AsyncClient


@pytest.fixture(autouse=True)
def _supabase_env(monkeypatch):
    monkeypatch.setenv("DEMO_MODE", "false")
    monkeypatch.setenv("SUPABASE_URL", "https://proj.supabase.co")
    monkeypatch.setenv("SUPABASE_ANON_KEY", "anon")
    monkeypatch.setenv("SUPABASE_SERVICE_ROLE_KEY", "service")
    monkeypatch.setenv("RESEND_API_KEY", "re_test")


def patch(monkeypatch, handler):
    monkeypatch.setattr(httpx, "AsyncClient", lambda *a, **k: REAL(transport=httpx.MockTransport(handler), **{x: y for x, y in k.items() if x != "transport"}))


def run(c):
    return asyncio.run(c)


def test_store_save_and_get(monkeypatch):
    seen = []

    def h(req: httpx.Request):
        seen.append(req)
        if req.method == "POST":
            return httpx.Response(201, json=[json.loads(req.content)])
        return httpx.Response(200, json=[{"user_id": "u1", "slug": "a-1234", "data": {}, "template": "t", "theme": "x"}])

    patch(monkeypatch, h)
    s = store.SupabaseStore()
    row = {"user_id": "u1", "slug": "a-1234", "data": {"full_name": "A"}, "template": "t", "theme": "x"}
    assert run(s.save(row))["slug"] == "a-1234"
    post = seen[0]
    assert post.url.path == "/rest/v1/portfolios" and post.url.params["on_conflict"] == "user_id"
    assert "merge-duplicates" in post.headers["prefer"] and post.headers["apikey"] == "service"
    assert run(s.get_by_slug("a-1234"))["user_id"] == "u1"
    assert seen[1].url.params["slug"] == "eq.a-1234"
    assert run(s.get_by_user("u1")) and seen[2].url.params["user_id"] == "eq.u1"


def test_auth_verifies_with_supabase(monkeypatch):
    _cache.clear()

    def h(req):
        assert req.url.path == "/auth/v1/user" and req.headers["authorization"] == "Bearer tok"
        return httpx.Response(200, json={"id": "uuid-1", "email": "a@b.co"})

    patch(monkeypatch, h)
    u = run(get_user("Bearer tok"))
    assert (u.id, u.email) == ("uuid-1", "a@b.co")
    with pytest.raises(HTTPException) as e:
        run(get_user(""))
    assert e.value.status_code == 401


def test_auth_rejects_bad_token(monkeypatch):
    _cache.clear()
    patch(monkeypatch, lambda req: httpx.Response(401, json={"msg": "bad"}))
    with pytest.raises(HTTPException) as e:
        run(get_user("Bearer nope"))
    assert e.value.status_code == 401


def test_email_payload(monkeypatch):
    seen = {}

    def h(req):
        seen["body"] = json.loads(req.content)
        seen["auth"] = req.headers["authorization"]
        return httpx.Response(200, json={"id": "1"})

    patch(monkeypatch, h)
    ok, _ = run(mailer.send_portfolio_email("to@x.co", "<b>Name</b>", "https://x/p/a", b"zipbytes"))
    assert ok and seen["auth"] == "Bearer re_test"
    assert seen["body"]["to"] == ["to@x.co"] and seen["body"]["attachments"][0]["filename"] == "portfolio-code.zip"
    assert "<b>Name</b>" not in seen["body"]["html"]   # escaped


def test_email_failure_is_reported(monkeypatch):
    patch(monkeypatch, lambda req: httpx.Response(403, json={}))
    ok, msg = run(mailer.send_portfolio_email("to@x.co", "N", "https://x", b""))
    assert not ok and "403" in msg
