"""Send the portfolio link (+ code zip) with Resend. Fully optional."""
import base64
import html

import httpx

from .config import env


def configured() -> bool:
    return bool(env("RESEND_API_KEY"))


async def send_portfolio_email(to: str, name: str, url: str, zip_bytes: bytes):
    """Returns (ok, message)."""
    if not configured():
        return False, "Email is not configured on the server (RESEND_API_KEY missing)."
    n, u = html.escape(name), html.escape(url, quote=True)
    body = f"""<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;color:#14123a">
<h2 style="margin:0 0 8px">Your portfolio is live, {n}!</h2>
<p>Persona AI has generated your portfolio. Open it, bookmark it and share it anywhere.</p>
<p style="margin:24px 0"><a href="{u}" style="background:#6d4aff;color:#fff;padding:14px 26px;border-radius:999px;text-decoration:none;font-weight:bold">Open my portfolio</a></p>
<p style="font-size:14px;color:#555">Link: <a href="{u}">{u}</a></p>
<p style="font-size:14px;color:#555">The complete source code is attached as a zip. Unzip it and drag the folder onto netlify.com/drop to host it yourself.</p>
<p style="font-size:12px;color:#888">Email apps block JavaScript, so the animated portfolio opens in your browser instead of inside this message.</p></div>"""
    payload = {
        "from": env("RESEND_FROM", "Persona AI <onboarding@resend.dev>"), "to": [to],
        "subject": "Your Persona AI portfolio is ready", "html": body,
        "attachments": [{"filename": "portfolio-code.zip", "content": base64.b64encode(zip_bytes).decode()}],
    }
    try:
        async with httpx.AsyncClient(timeout=25) as c:
            r = await c.post("https://api.resend.com/emails", json=payload,
                             headers={"Authorization": f"Bearer {env('RESEND_API_KEY')}"})
    except httpx.HTTPError:
        return False, "Could not reach the email service."
    if r.status_code in (200, 201):
        return True, "Email sent."
    return False, f"Email service refused the request ({r.status_code}). With Resend's test sender you can only email your own account address."
