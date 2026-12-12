import re
import secrets
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.responses import HTMLResponse

from core import mailer
from core.auth import User, get_user
from core.config import public_base
from core.models import GenerateIn, PreviewIn
from core.store import get_store
from generator import SAMPLE, TEMPLATES, DEFAULT_TEMPLATE, build_single_html, build_zip, render_portfolio, template_list
from generator.avatars import DEFAULT_SKIN, avatar_svg, public_list as avatar_list
from generator.themes import CATEGORY_ORDER, DEFAULT_THEME, THEMES, public_list

router = APIRouter(tags=["portfolio"])
NO_STORE = {"Cache-Control": "no-store"}


def _check(template, theme):
    if template not in TEMPLATES:
        raise HTTPException(400, "Unknown template.")
    if theme not in THEMES:
        raise HTTPException(400, "Unknown colour theme.")


def _slugify(name):
    s = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:30] or "portfolio"
    return s


@router.get("/meta")
async def meta():
    return {"templates": template_list(), "themes": public_list(), "categories": CATEGORY_ORDER,
            "default_template": DEFAULT_TEMPLATE, "default_theme": DEFAULT_THEME, "avatars": avatar_list()}


@router.get("/avatar/{style}/{skin}.svg")
async def avatar(style: str, skin: str):
    """Avatar picture for the picker in the form (cached; unknown values fall back safely)."""
    return Response(avatar_svg(style, skin, "pick"), media_type="image/svg+xml",
                    headers={"Cache-Control": "public, max-age=86400"})


@router.get("/demo", response_class=HTMLResponse)
async def demo(template: str = DEFAULT_TEMPLATE, theme: str = DEFAULT_THEME):
    _check(template, theme)
    return HTMLResponse(render_portfolio(SAMPLE, template, theme), headers={"Cache-Control": "public, max-age=300"})


@router.post("/portfolio/preview", response_class=HTMLResponse)
async def preview(body: PreviewIn, user: User = Depends(get_user)):
    _check(body.template, body.theme)
    return HTMLResponse(render_portfolio(body.data.model_dump(), body.template, body.theme), headers=NO_STORE)


@router.get("/portfolio/mine")
async def mine(user: User = Depends(get_user)):
    row = await get_store().get_by_user(user.id)
    if not row:
        return {"portfolio": None}
    return {"portfolio": {"slug": row["slug"], "url": f"{public_base()}/p/{row['slug']}", "data": row["data"],
                          "template": row["template"], "theme": row["theme"]}}


@router.post("/portfolio/generate")
async def generate(body: GenerateIn, user: User = Depends(get_user)):
    _check(body.template, body.theme)
    store = get_store()
    data = body.data.model_dump()
    existing = await store.get_by_user(user.id)
    slug = existing["slug"] if existing else None
    if not slug:
        base = _slugify(body.data.full_name)
        for _ in range(8):
            cand = f"{base}-{secrets.token_hex(2)}"
            if not await store.get_by_slug(cand):
                slug = cand
                break
        if not slug:
            raise HTTPException(500, "Could not create a unique link. Please try again.")
    now = datetime.now(timezone.utc).isoformat()
    await store.save({"user_id": user.id, "slug": slug, "data": data, "template": body.template,
                      "theme": body.theme, "updated_at": now})
    url = f"{public_base()}/p/{slug}"

    email_sent, email_msg = False, "Email not requested."
    to = data.get("email") or user.email
    if body.send_email and to:
        zip_bytes = build_zip(data, body.template, body.theme)
        email_sent, email_msg = await mailer.send_portfolio_email(to, data["full_name"], url, zip_bytes)
    return {"slug": slug, "url": url, "email_sent": email_sent, "email_message": email_msg, "email_to": to}


@router.post("/portfolio/email")
async def resend_email(user: User = Depends(get_user)):
    row = await get_store().get_by_user(user.id)
    if not row:
        raise HTTPException(404, "Generate your portfolio first.")
    to = row["data"].get("email") or user.email
    if not to:
        raise HTTPException(400, "No email address on your portfolio.")
    ok, msg = await mailer.send_portfolio_email(to, row["data"]["full_name"], f"{public_base()}/p/{row['slug']}",
                                                build_zip(row["data"], row["template"], row["theme"]))
    return {"email_sent": ok, "email_message": msg, "email_to": to}


@router.get("/portfolio/download")
async def download(user: User = Depends(get_user)):
    row = await get_store().get_by_user(user.id)
    if not row:
        raise HTTPException(404, "Generate your portfolio first.")
    z = build_zip(row["data"], row["template"], row["theme"])
    return Response(z, media_type="application/zip",
                    headers={"Content-Disposition": f'attachment; filename="{row["slug"]}-portfolio.zip"', **NO_STORE})


@router.get("/portfolio/download/html")
async def download_html(user: User = Depends(get_user)):
    """The whole portfolio as ONE file that looks identical to the live page."""
    row = await get_store().get_by_user(user.id)
    if not row:
        raise HTTPException(404, "Generate your portfolio first.")
    html = build_single_html(row["data"], row["template"], row["theme"])
    return Response(html, media_type="text/html; charset=utf-8",
                    headers={"Content-Disposition": f'attachment; filename="{row["slug"]}.html"', **NO_STORE})


@router.get("/p/{slug}", response_class=HTMLResponse)
async def public_portfolio(slug: str):
    row = await get_store().get_by_slug(slug)
    if not row:
        raise HTTPException(404, "Portfolio not found.")
    return HTMLResponse(render_portfolio(row["data"], row["template"], row["theme"]),
                        headers={"Cache-Control": "public, max-age=60"})
