"""Illustrated avatars: 10 styles x 4 skin tones. Outfit colours come from the theme CSS variables
(with fallbacks, so the same SVG also looks right when used as a plain <img> in the picker)."""

STYLES = {
    "f-long": "Long hair", "f-bun": "Bun", "f-bob": "Bob", "f-curly": "Curls", "f-pony": "Ponytail",
    "m-short": "Short", "m-beard": "Beard", "m-curly": "Curly crop", "m-quiff": "Quiff", "n-crop": "Cropped",
}
SKINS = {
    "light": ("#f8d9c1", "#eec3a6"), "tan": ("#eab98f", "#dba478"),
    "brown": ("#c68b61", "#b27650"), "deep": ("#8c5a3b", "#784a2f"),
}
HAIR = {
    "f-long": "#2a2438", "f-bun": "#4a2f27", "f-bob": "#1f1b2e", "f-curly": "#2b1d1a", "f-pony": "#5b3a29",
    "m-short": "#2a2438", "m-beard": "#2b2320", "m-curly": "#1d1815", "m-quiff": "#4b3426", "n-crop": "#3a2f55",
}
FEMININE = {"f-long", "f-bun", "f-bob", "f-curly", "f-pony"}
DEFAULT_SKIN = "tan"


def default_style(gender: str) -> str:
    return {"female": "f-long", "male": "m-short"}.get(gender, "n-crop")


def _circles(pts, fill):
    return "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}"/>' for x, y, r in pts)


def _hair(style, c):
    """returns (back_layer, front_layer, extra_layer_over_face)"""
    if style == "f-long":
        return (f'<path d="M58 96c-8-50 18-66 42-66s50 16 42 66c-2 30 6 46 14 60H44c8-14 16-30 14-60z" fill="{c}"/>',
                f'<path d="M62 90c2-30 18-44 40-44 22 0 36 16 36 44-8-18-18-28-36-28-14 0-28 8-40 28z" fill="{c}"/>', "")
    if style == "f-bun":
        return (f'<circle cx="100" cy="30" r="17" fill="{c}"/>',
                f'<path d="M63 92c-1-32 14-48 37-48s38 16 37 48c-8-18-20-26-37-26S71 74 63 92z" fill="{c}"/>', "")
    if style == "f-bob":
        return (f'<path d="M55 104C47 52 72 30 100 30s53 22 45 74c-1 14 2 24 8 34H47c6-10 9-20 8-34z" fill="{c}"/>',
                f'<path d="M62 90c2-30 17-42 38-42s36 12 38 42c-10-12-22-17-38-17S72 78 62 90z" fill="{c}"/>', "")
    if style == "f-curly":
        back = _circles([(60, 72, 19), (72, 50, 19), (92, 40, 19), (112, 40, 19), (130, 50, 19), (142, 72, 19),
                         (56, 98, 19), (144, 98, 19), (58, 122, 17), (142, 122, 17)], c)
        return (back, _circles([(82, 58, 14), (101, 52, 14), (120, 58, 14)], c), "")
    if style == "f-pony":
        return (f'<path d="M136 72c26 4 36 34 24 66-4-24-12-36-26-42z" fill="{c}"/>',
                f'<path d="M62 90c2-30 18-44 40-44 22 0 36 16 36 44-8-18-18-28-36-28-14 0-28 8-40 28z" fill="{c}"/>',
                '<circle cx="138" cy="74" r="7" fill="var(--a2,#7b78c8)"/>')
    if style == "m-short":
        return ("", f'<path d="M62 88c-2-36 20-52 40-52 24 0 40 16 38 52-6-18-16-26-38-26S68 72 62 88z" fill="{c}"/>', "")
    if style == "m-beard":
        return ("", f'<path d="M62 88c-2-36 20-52 40-52 24 0 40 16 38 52-6-18-16-26-38-26S68 72 62 88z" fill="{c}"/>',
                f'<path d="M65 100c2 28 16 42 35 42s33-14 35-42c-7 12-18 18-35 18s-28-6-35-18z" fill="{c}"/>')
    if style == "m-curly":
        return ("", _circles([(70, 62, 15), (86, 50, 15), (104, 48, 15), (122, 52, 15), (135, 66, 14), (65, 80, 13), (138, 82, 13)], c), "")
    if style == "m-quiff":
        return ("", f'<path d="M60 90c-6-40 12-62 46-62 20 0 34 10 36 26-9-7-20-9-32-5-18 6-30 18-34 41z" fill="{c}"/>', "")
    return ("", f'<path d="M64 88c0-30 16-46 36-46s36 16 36 46c-8-12-20-18-36-18S72 76 64 88z" fill="{c}"/>', "")


def avatar_svg(style: str = "n-crop", skin: str = DEFAULT_SKIN, uid: str = "a") -> str:
    style = style if style in STYLES else "n-crop"
    s1, s2 = SKINS.get(skin, SKINS[DEFAULT_SKIN])
    hair = HAIR[style]
    back, front, over = _hair(style, hair)
    fem = style in FEMININE
    beard = style == "m-beard"
    gid = f"avg-{uid}"
    mouth = ('<path d="M91 118q9 6 18 0" stroke="#e8b9a8" stroke-width="3.2" fill="none" stroke-linecap="round"/>' if beard else
             '<path d="M89 112q11 9 22 0" stroke="#b5654f" stroke-width="3.4" fill="none" stroke-linecap="round"/>')
    brow = f'stroke="{hair}" stroke-width="3" fill="none" stroke-linecap="round"'
    lashes = (f'<path d="M80 92l-4-3M120 92l4-3" stroke="#2b2b3a" stroke-width="2.2" stroke-linecap="round"/>' if fem else "")
    return (
        f'<svg viewBox="0 0 200 200" role="img" aria-label="{STYLES[style]} avatar" xmlns="http://www.w3.org/2000/svg">'
        f'<defs><linearGradient id="{gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--a1,#7aa8d6)" stop-opacity=".35"/>'
        f'<stop offset="1" stop-color="var(--a2,#b9a7e8)" stop-opacity=".35"/></linearGradient></defs>'
        f'<rect width="200" height="200" fill="url(#{gid})"/>'
        f'{back}'
        f'<path d="M30 200c0-44 31-66 70-66s70 22 70 66z" fill="var(--a1,#4a86b8)"/>'
        f'<path d="M84 126h32v28q-16 12-32 0z" fill="{s2}"/>'
        f'<circle cx="64" cy="98" r="7" fill="{s1}"/><circle cx="136" cy="98" r="7" fill="{s1}"/>'
        f'<ellipse cx="100" cy="92" rx="36" ry="42" fill="{s1}"/>'
        f'{over}'
        f'<circle cx="86" cy="96" r="3.6" fill="#2b2b3a"/><circle cx="114" cy="96" r="3.6" fill="#2b2b3a"/>{lashes}'
        f'<path d="M77 85q9-6 17-1" {brow}/><path d="M106 84q8-5 17 1" {brow}/>'
        f'<path d="M100 99q3 7-1 9" stroke="{s2}" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
        f'<circle cx="75" cy="108" r="6" fill="#ff8f8f" opacity=".22"/><circle cx="125" cy="108" r="6" fill="#ff8f8f" opacity=".22"/>'
        f'{mouth}{front}</svg>'
    )


def public_list():
    return {"styles": [{"id": k, "name": v} for k, v in STYLES.items()],
            "skins": [{"id": k, "color": v[0]} for k, v in SKINS.items()],
            "default_skin": DEFAULT_SKIN}
