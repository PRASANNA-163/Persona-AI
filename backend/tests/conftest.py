import pytest


@pytest.fixture(autouse=True)
def _demo_env(monkeypatch):
    """Default for every test: demo mode, no Supabase, no email."""
    monkeypatch.setenv("DEMO_MODE", "true")
    for k in ("SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "RESEND_API_KEY"):
        monkeypatch.setenv(k, "")


@pytest.fixture(autouse=True)
def _tmp_store(monkeypatch, tmp_path):
    """Never touch the real backend/data/portfolios.json during tests."""
    import core.store as store
    monkeypatch.setattr(store, "LOCAL", tmp_path / "portfolios.json")
