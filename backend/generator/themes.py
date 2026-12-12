"""~100 colour themes (from the Persona AI brief) resolved into safe, readable CSS tokens."""
import colorsys
import re


# ---------- colour helpers ----------
def h2r(h):
    h = h.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def r2h(rgb):
    return "#%02x%02x%02x" % tuple(max(0, min(255, round(x))) for x in rgb)


def mix(a, b, t):
    ra, rb = h2r(a), h2r(b)
    return r2h(tuple(ra[i] * (1 - t) + rb[i] * t for i in range(3)))


def lum(c):
    def f(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (f(x) for x in h2r(c))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def to_hls(c):
    r, g, b = (x / 255 for x in h2r(c))
    return colorsys.rgb_to_hls(r, g, b)


def from_hls(h, l, s):
    r, g, b = colorsys.hls_to_rgb(h % 1.0, max(0, min(1, l)), max(0, min(1, s)))
    return r2h((r * 255, g * 255, b * 255))


def shift_hue(c, deg):
    h, l, s = to_hls(c)
    return from_hls(h + deg / 360, l, s)


def analog(c):
    """A lighter, slightly warmer neighbour of c - keeps the brand colour recognisable."""
    h, l, s = to_hls(c)
    return from_hls(h - 22 / 360, min(0.82, l + (1 - l) * 0.22), s)


def ensure_contrast(fg, bg, ratio=3.2):
    """Move fg lightness away from bg until the contrast ratio is met."""
    h, l, s = to_hls(fg)
    go_light = lum(bg) < 0.4
    for _ in range(30):
        cur = from_hls(h, l, s)
        if contrast(cur, bg) >= ratio:
            return cur
        l += 0.03 if go_light else -0.03
        if l >= 1 or l <= 0:
            break
    return "#ffffff" if go_light else "#0f172a"


def slug(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


# ---------- theme catalogue ----------
# (category, name, c1, c2, mode)  modes: grad | bgacc | tint | light
CATALOG = [
    ("Gradient", "Aurora Dream", "#667eea", "#764ba2", "grad"),
    ("Gradient", "Sunset Bliss", "#f093fb", "#f5576c", "grad"),
    ("Gradient", "Ocean Tide", "#4facfe", "#00f2fe", "grad"),
    ("Gradient", "Forest Mist", "#43e97b", "#38f9d7", "grad"),
    ("Gradient", "Golden Hour", "#f6d365", "#fda085", "grad"),
    ("Gradient", "Midnight Rose", "#a18cd1", "#fbc2eb", "grad"),
    ("Gradient", "Deep Space", "#1a1a2e", "#16213e", "bgacc"),
    ("Gradient", "Melon Punch", "#ff9a9e", "#feada6", "grad"),
    ("Gradient", "Minty Fresh", "#84fab0", "#8fd3f4", "grad"),
    ("Gradient", "Lava Flow", "#f12711", "#f5af19", "grad"),

    ("Peaceful & Calm", "Morning Dew", "#e0f2fe", "#bae6fd", "light"),
    ("Peaceful & Calm", "Lavender Field", "#f3e8ff", "#ddd6fe", "light"),
    ("Peaceful & Calm", "Sage Garden", "#ecfdf5", "#a7f3d0", "light"),
    ("Peaceful & Calm", "Blush Calm", "#fdf2f8", "#fbcfe8", "light"),
    ("Peaceful & Calm", "Warm Ivory", "#fefce8", "#fef08a", "light"),
    ("Peaceful & Calm", "Seafoam", "#f0fdfa", "#99f6e4", "light"),
    ("Peaceful & Calm", "Dusk Mauve", "#f5f3ff", "#ddd6fe", "light"),
    ("Peaceful & Calm", "Peach Cloud", "#fff7ed", "#fed7aa", "light"),
    ("Peaceful & Calm", "Ice Crystal", "#eff6ff", "#bfdbfe", "light"),
    ("Peaceful & Calm", "Cherry Blossom", "#fff1f2", "#fecdd3", "light"),

    ("Bold", "Electric Storm", "#1a1a2e", "#0f3460", "bgacc"),
    ("Bold", "Acid Lime", "#0a0a0a", "#39ff14", "bgacc"),
    ("Bold", "Hot Magenta", "#ff0080", "#7928ca", "grad"),
    ("Bold", "Fire & Ice", "#00c6ff", "#ff416c", "grad"),
    ("Bold", "Volcano", "#ff4500", "#ffd700", "grad"),
    ("Bold", "Cyber Purple", "#12c2e9", "#f64f59", "grad"),
    ("Bold", "Toxic Teal", "#11998e", "#38ef7d", "grad"),
    ("Bold", "Deep Impact", "#000000", "#434343", "bgacc"),
    ("Bold", "Royal Flush", "#0052d4", "#6fb1fc", "grad"),
    ("Bold", "Blazing Sun", "#f7971e", "#ffd200", "grad"),

    ("Professional", "Navy Executive", "#0f172a", "#1e3a5f", "bgacc"),
    ("Professional", "Slate Monochrome", "#f8fafc", "#cbd5e1", "light"),
    ("Professional", "Carbon Steel", "#1c1c1e", "#3a3a3c", "bgacc"),
    ("Professional", "Blueprint", "#1e40af", "#3b82f6", "grad"),
    ("Professional", "Forest Corporate", "#064e3b", "#047857", "bgacc"),
    ("Professional", "Silver & Black", "#0a0a0a", "#c0c0c0", "bgacc"),
    ("Professional", "Bordeaux", "#4a0010", "#991b1b", "bgacc"),
    ("Professional", "Midnight Teal", "#042f2e", "#0d9488", "bgacc"),
    ("Professional", "Dove Grey", "#f9fafb", "#e5e7eb", "light"),
    ("Professional", "Cobalt Executive", "#1e293b", "#0369a1", "bgacc"),

    ("Aesthetic", "Cherry Twilight", "#2d1b69", "#38ef7d", "bgacc"),
    ("Aesthetic", "Celestial", "#1a1a2e", "#e94560", "bgacc"),
    ("Aesthetic", "Rose Gold", "#b76e79", "#f7d6cf", "grad"),
    ("Aesthetic", "Opal Dream", "#a8edea", "#fed6e3", "light"),
    ("Aesthetic", "Tropical Paradise", "#00b4d8", "#caf0f8", "grad"),
    ("Aesthetic", "Peony Garden", "#f8b4b8", "#7b2d8b", "grad"),
    ("Aesthetic", "Autumn Spice", "#92400e", "#fbbf24", "grad"),
    ("Aesthetic", "Moonlit Water", "#e0e7ff", "#818cf8", "light"),
    ("Aesthetic", "Paradise Island", "#0d7377", "#fc5185", "grad"),
    ("Aesthetic", "Golden Nebula", "#2c1654", "#f7bc07", "bgacc"),

    ("Neon & Plasma", "Cyber Neon", "#0d0d0d", "#00d4ff", "bgacc"),
    ("Neon & Plasma", "Plasma Pink", "#0a0a0a", "#ff00cc", "bgacc"),
    ("Neon & Plasma", "UV Violet", "#0a0a0a", "#7700ff", "bgacc"),
    ("Neon & Plasma", "Gamma Ray", "#001a00", "#00ff41", "bgacc"),
    ("Neon & Plasma", "Solar Wind", "#1a0500", "#ff6a00", "bgacc"),
    ("Neon & Plasma", "Ion Storm", "#000033", "#00ccff", "bgacc"),
    ("Neon & Plasma", "Acid Flash", "#0a1a00", "#ccff00", "bgacc"),
    ("Neon & Plasma", "Blood Plasma", "#1a0000", "#ff0033", "bgacc"),
    ("Neon & Plasma", "Quantum Field", "#000a1a", "#00ccff", "bgacc"),
    ("Neon & Plasma", "Xenon Arc", "#0a0a0a", "#00ccff", "bgacc"),

    ("Duotone", "Black & Gold", "#0a0a0a", "#ffd700", "bgacc"),
    ("Duotone", "Navy & Ivory", "#0f172a", "#f8f5e9", "bgacc"),
    ("Duotone", "Teal & Cream", "#0d7377", "#fdf6ec", "bgacc"),
    ("Duotone", "Burgundy & Blush", "#7f1d1d", "#fce7f3", "bgacc"),
    ("Duotone", "Forest & Sky", "#064e3b", "#e0f2fe", "bgacc"),
    ("Duotone", "Charcoal & Coral", "#1c1c1e", "#ff6b6b", "bgacc"),
    ("Duotone", "Plum & Mint", "#4c1d95", "#d1fae5", "bgacc"),
    ("Duotone", "Rust & Sky", "#9a3412", "#e0f2fe", "bgacc"),
    ("Duotone", "Ink & Neon", "#0f0f23", "#39ff14", "bgacc"),
    ("Duotone", "Sand & Ocean", "#b5916a", "#0077b6", "tint"),

    ("Dark & Luxurious", "Obsidian Gold", "#0a0a0a", "#ffd700", "bgacc"),
    ("Dark & Luxurious", "Midnight Sapphire", "#0a0a1a", "#4facfe", "bgacc"),
    ("Dark & Luxurious", "Black Orchid", "#0d0010", "#b388ff", "bgacc"),
    ("Dark & Luxurious", "Volcanic Ash", "#1a0a00", "#ff6b35", "bgacc"),
    ("Dark & Luxurious", "Emerald Night", "#001a0f", "#00ff9d", "bgacc"),
    ("Dark & Luxurious", "Onyx Rose", "#1a0010", "#ff69b4", "bgacc"),
    ("Dark & Luxurious", "Deep Crimson", "#1a0000", "#dc143c", "bgacc"),
    ("Dark & Luxurious", "Starless Night", "#000000", "#a0a0a0", "bgacc"),
    ("Dark & Luxurious", "Titanium Silver", "#0a0a0a", "#c0c0c0", "bgacc"),
    ("Dark & Luxurious", "Royal Amethyst", "#1a0040", "#e040fb", "bgacc"),
]

# Glass: (name, r, g, b, alpha)
GLASS = [
    ("Arctic Glass", 255, 255, 255, 0.25), ("Violet Glass", 167, 139, 250, 0.30),
    ("Rose Glass", 251, 113, 133, 0.25), ("Teal Glass", 20, 184, 166, 0.25),
    ("Gold Glass", 251, 191, 36, 0.25), ("Dark Glass", 15, 23, 42, 0.60),
    ("White Mist", 255, 255, 255, 0.50), ("Green Glass", 74, 222, 128, 0.20),
    ("Sky Prism", 99, 179, 237, 0.25), ("Coral Mist", 251, 146, 60, 0.25),
]

# Animated: (name, stops)
ANIMATED = [
    ("Wave Flow", ["#667eea", "#764ba2", "#f093fb", "#4facfe"]),
    ("Solar Flare", ["#f12711", "#f5af19", "#ff4500", "#ffd700"]),
    ("Northern Lights", ["#43e97b", "#38f9d7", "#4facfe", "#764ba2"]),
    ("Deep Ocean", ["#0f2027", "#203a43", "#2c5364", "#00c6ff"]),
    ("Candy Swirl", ["#ff9a9e", "#fad0c4", "#f093fb", "#a18cd1"]),
    ("Forest Breathe", ["#134e5e", "#43e97b", "#38f9d7", "#0b6623"]),
    ("Twilight Sky", ["#1a1a2e", "#3a1c71", "#d76d77", "#ffaf7b"]),
    ("Sunrise", ["#f6d365", "#fda085", "#f5576c", "#a18cd1"]),
    ("Rainbow Drift", ["#ff0080", "#ff8c00", "#40e0d0", "#7928ca"]),
    ("Nebula Pulse", ["#0f0c29", "#302b63", "#24243e", "#e040fb"]),
]

DARK_TEXT, LIGHT_TEXT = "#0f172a", "#f8fafc"


def _finish(bg1, bg2, a1, a2, extra=None, force_text=None):
    mid = mix(bg1, bg2, 0.5)
    text = force_text or (LIGHT_TEXT if contrast(mid, LIGHT_TEXT) >= contrast(mid, DARK_TEXT) else DARK_TEXT)
    a1, a2 = ensure_contrast(a1, mid, 3.2), ensure_contrast(a2, mid, 3.2)
    dark = text == LIGHT_TEXT
    t = {
        "bg1": bg1, "bg2": bg2, "text": text, "muted": mix(text, mid, 0.38),
        "a1": a1, "a2": a2,
        "btn_text": DARK_TEXT if contrast(a1, DARK_TEXT) >= contrast(a1, "#ffffff") else "#ffffff",
        "card": "rgba(255,255,255,0.06)" if dark else "rgba(255,255,255,0.62)",
        "border": "rgba(255,255,255,0.13)" if dark else "rgba(15,23,42,0.10)",
        "dark": dark, "glass": False, "anim": None,
    }
    if extra:
        t.update(extra)
    return t


def _build():
    out = {}
    for cat, name, c1, c2, mode in CATALOG:
        if mode == "grad":
            base = "#0b0b14"
            t = _finish(mix(c1, base, 0.84), mix(c2, base, 0.84), c1, c2, force_text=LIGHT_TEXT)
        elif mode == "bgacc":
            bg2 = mix(c1, c2, 0.5 if lum(c2) < 0.2 else 0.15)
            t = _finish(c1, bg2, c2, analog(c2))
        elif mode == "tint":
            a1 = c2
            t = _finish(mix(c1, "#ffffff", 0.88), mix(c1, "#ffffff", 0.72), a1, analog(a1))
        else:  # light
            a1 = mix(c2, "#1e1b4b", 0.62)
            t = _finish(c1, c2, a1, analog(a1), force_text=DARK_TEXT)
        t.update({"id": slug(name), "name": name, "category": cat})
        out[t["id"]] = t

    for name, r, g, b, a in GLASS:
        tint = r2h((r, g, b))
        h, l, s = to_hls(tint)
        hue = h if s > 0.12 else 215 / 360
        light_glass = lum(tint) > 0.8 and a >= 0.45
        if light_glass:
            bg1, bg2 = from_hls(hue, 0.82, 0.75), from_hls(hue + 0.12, 0.76, 0.7)
            a1 = from_hls(hue, 0.32, 0.7)
            t = _finish(bg1, bg2, a1, shift_hue(a1, 50), force_text=DARK_TEXT)
        else:
            bg1, bg2 = from_hls(hue, 0.30, 0.72), from_hls(hue + 0.14, 0.2, 0.7)
            a1 = from_hls(hue, 0.78, 0.9)
            t = _finish(bg1, bg2, a1, shift_hue(a1, 55), force_text=LIGHT_TEXT)
        t.update({
            "id": slug(name), "name": name, "category": "Glassy",
            "card": f"rgba({r},{g},{b},{a})",
            "border": "rgba(255,255,255,0.35)" if not light_glass else "rgba(255,255,255,0.7)",
            "glass": True,
        })
        out[t["id"]] = t

    for name, stops in ANIMATED:
        a2 = from_hls(to_hls(stops[-1])[0], 0.82, 0.9)
        t = _finish(stops[0], stops[1], "#ffffff", a2, force_text="#ffffff")
        t.update({
            "id": slug(name), "name": name, "category": "Animated", "anim": stops,
            "card": "rgba(0,0,0,0.28)", "border": "rgba(255,255,255,0.20)",
            "a1": "#ffffff", "a2": a2, "btn_text": DARK_TEXT, "dark": True, "glass": True,
        })
        out[t["id"]] = t
    return out


THEMES = _build()
CATEGORY_ORDER = ["Gradient", "Glassy", "Animated", "Peaceful & Calm", "Bold", "Professional",
                  "Aesthetic", "Neon & Plasma", "Duotone", "Dark & Luxurious"]
DEFAULT_THEME = "aurora-dream"


def get_theme(theme_id):
    return THEMES.get(theme_id) or THEMES[DEFAULT_THEME]


def css_vars(t):
    r1, r2 = h2r(t["a1"]), h2r(t["a2"])
    v = {
        "--bg1": t["bg1"], "--bg2": t["bg2"], "--text": t["text"], "--muted": t["muted"],
        "--a1": t["a1"], "--a2": t["a2"], "--a1-rgb": "%d,%d,%d" % r1, "--a2-rgb": "%d,%d,%d" % r2,
        "--card": t["card"], "--border": t["border"], "--btn-text": t["btn_text"],
    }
    if t["anim"]:
        for i, c in enumerate(t["anim"], 1):
            v[f"--s{i}"] = c
    return ";".join(f"{k}:{val}" for k, val in v.items())


def public_list():
    return [
        {"id": t["id"], "name": t["name"], "category": t["category"], "bg1": t["bg1"], "bg2": t["bg2"],
         "a1": t["a1"], "a2": t["a2"], "anim": t["anim"], "glass": t["glass"]}
        for t in THEMES.values()
    ]
