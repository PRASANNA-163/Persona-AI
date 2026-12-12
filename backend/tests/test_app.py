import asyncio
import io
import os
import zipfile

import httpx  # noqa: E402
import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from ai.providers import AIManager, AllProvidersFailed, Provider, ProviderError  # noqa: E402
from main import app  # noqa: E402
from generator import SAMPLE  # noqa: E402

client = TestClient(app)
H = {"Authorization": "Bearer demo"}


def test_health_and_meta():
    assert client.get("/health").json()["ok"]
    m = client.get("/meta").json()
    assert len(m["templates"]) == 6 and len(m["themes"]) == 100


def test_auth_required():
    assert client.post("/ai/bio", json={"raw_text": "x" * 20}).status_code == 401
    assert client.get("/portfolio/mine").status_code == 401


def test_demo_page_every_template():
    for t in client.get("/meta").json()["templates"]:
        r = client.get("/demo", params={"template": t["id"], "theme": "obsidian-gold"})
        assert r.status_code == 200 and "Prasanna Patthi" in r.text


def test_unsafe_urls_are_stripped():
    d = {**SAMPLE, "github": "javascript:alert(1)", "projects": [{"title": "x", "description": "d", "github": "javascript:alert(1)", "live_demo": "example.com"}]}
    r = client.post("/portfolio/preview", json={"data": d}, headers=H)
    assert r.status_code == 200
    assert "javascript:" not in r.text and "https://example.com" in r.text


def test_html_is_escaped():
    d = {**SAMPLE, "full_name": "<script>alert(1)</script>"}
    r = client.post("/portfolio/preview", json={"data": d}, headers=H)
    assert "<script>alert(1)</script>" not in r.text


def test_generate_serve_download():
    r = client.post("/portfolio/generate", json={"data": SAMPLE, "template": "dark-luxury", "theme": "black-gold", "send_email": True}, headers=H)
    assert r.status_code == 200, r.text
    j = r.json()
    assert j["slug"].startswith("prasanna-patthi-") and j["email_sent"] is False
    page = client.get(f"/p/{j['slug']}")
    assert page.status_code == 200 and "Campus Connect" in page.text
    # regenerating keeps the same link
    r2 = client.post("/portfolio/generate", json={"data": SAMPLE, "template": "neon-cyber", "theme": "cyber-neon", "send_email": False}, headers=H)
    assert r2.json()["slug"] == j["slug"]
    assert client.get(f"/p/{j['slug']}").text.count("t-neon-cyber") >= 1
    z = client.get("/portfolio/download", headers=H)
    names = zipfile.ZipFile(io.BytesIO(z.content)).namelist()
    assert {"index.html", "README.txt", "editable/index.html", "editable/style.css", "editable/script.js"} <= set(names)
    zf = zipfile.ZipFile(io.BytesIO(z.content))
    root = zf.read("index.html").decode()
    assert 'href="style.css"' not in root and 'src="script.js"' not in root     # self-contained
    assert ".gtext{" in root and "initCarousel" not in root and "Campus Connect" in root
    h = client.get("/portfolio/download/html", headers=H)
    assert h.status_code == 200 and "attachment" in h.headers["content-disposition"] and h.text == root
    assert client.get("/p/does-not-exist").status_code == 404
    assert client.get("/portfolio/mine", headers=H).json()["portfolio"]["slug"] == j["slug"]


def test_validation():
    assert client.post("/portfolio/preview", json={"data": {**SAMPLE, "email": "bad"}}, headers=H).status_code == 422
    assert client.post("/portfolio/preview", json={"data": SAMPLE, "template": "nope"}, headers=H).status_code == 400


# ---------- AI fallback ----------
class Fake(Provider):
    def __init__(self, name, err=None, text="ok"):
        super().__init__("k", "m")
        self.name, self.err, self.text, self.calls = name, err, text, 0

    async def generate(self, client, system, user):
        self.calls += 1
        if self.err:
            raise ProviderError(self.name, self.err, "boom")
        return self.text


def run(c):
    return asyncio.run(c)


def test_fallback_on_quota():
    a, b = Fake("gemini", 429), Fake("groq", text="from groq")
    m = AIManager([a, b])
    assert run(m.generate("s", "u")) == ("from groq", "groq")
    # gemini is now cooling down -> skipped
    run(m.generate("s", "u"))
    assert a.calls == 1 and b.calls == 2


def test_all_fail():
    m = AIManager([Fake("gemini", 429), Fake("groq", 500)])
    with pytest.raises(AllProvidersFailed):
        run(m.generate("s", "u"))


def test_ai_endpoint_fallback(monkeypatch):
    import ai.providers as p
    monkeypatch.setattr(p, "_manager", AIManager([Fake("gemini", 429), Fake("groq", text="Polished bio.")]))
    r = client.post("/ai/bio", json={"raw_text": "i like coding and data", "profile": {"full_name": "A"}}, headers=H)
    assert r.status_code == 200 and r.json() == {"text": "Polished bio.", "provider": "groq"}
    monkeypatch.setattr(p, "_manager", AIManager([Fake("gemini", 500)]))
    assert client.post("/ai/project", json={"raw_text": "a project about x", "project": {}}, headers=H).status_code == 503


def test_avatars_and_sample_name():
    m = client.get("/meta").json()
    assert len(m["avatars"]["styles"]) == 10 and len(m["avatars"]["skins"]) == 4
    r = client.get("/avatar/f-bun/deep.svg")
    assert r.status_code == 200 and r.headers["content-type"].startswith("image/svg+xml") and "<svg" in r.text
    assert "<svg" in client.get("/avatar/nope%22onload/zzz.svg").text            # unknown values are harmless
    demo = client.get("/demo", params={"template": "aurora-glass", "theme": "sky-prism"}).text
    assert "Prasanna Patthi" in demo and "Aarav" not in demo and "Female" not in demo
    assert "Long hair avatar" in demo                                              # f-long default for the sample


def test_chosen_avatar_is_used_and_sanitised():
    d = {**SAMPLE, "avatar": "m-beard", "skin": "deep"}
    html = client.post("/portfolio/preview", json={"data": d}, headers=H).text
    assert "Beard avatar" in html
    d = {**SAMPLE, "avatar": '"><script>x</script>', "skin": "weird"}
    html = client.post("/portfolio/preview", json={"data": d}, headers=H).text
    assert "<script>x</script>" not in html
    assert "Long hair avatar" in html          # invalid style falls back to the gender default (female -> long hair)


def test_no_ai_keys_gives_a_clear_message(monkeypatch):
    import ai.providers as p
    monkeypatch.setattr(p, "_manager", AIManager([]))
    r = client.post("/ai/bio", json={"raw_text": "i like coding and data", "profile": {}}, headers=H)
    assert r.status_code == 503 and "No AI key is set" in r.json()["detail"]
    assert client.get("/health").json()["ai_providers"] == []


def test_unreachable_supabase_is_reported_and_logged(monkeypatch, caplog):
    monkeypatch.setenv("DEMO_MODE", "false")
    monkeypatch.setenv("SUPABASE_URL", "http://127.0.0.1:9")      # nothing listens here
    monkeypatch.setenv("SUPABASE_ANON_KEY", "x")
    r = client.post("/ai/bio", json={"raw_text": "i like coding and data"}, headers={"Authorization": "Bearer abc"})
    assert r.status_code == 503 and "login service (Supabase)" in r.json()["detail"]
    assert "Cannot reach Supabase" in caplog.text
