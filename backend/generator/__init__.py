"""Portfolio generator: JSON data + template + theme -> standalone HTML (or a zip of the code)."""
import io
import zipfile
from datetime import datetime
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, select_autoescape

from .avatars import DEFAULT_SKIN, avatar_svg, default_style
from .icons import icon_urls, parse_skills
from .themes import css_vars, get_theme

BASE = Path(__file__).parent
env = Environment(loader=FileSystemLoader(str(BASE / "templates")), autoescape=select_autoescape(["html", "j2"]))

GF = "https://fonts.googleapis.com/css2?family={}&display=swap"
TEMPLATES = {
    "aurora-glass": {"name": "Aurora Glass", "desc": "Frosted glass cards floating over drifting 3D crystals.",
                     "css": "aurora-glass", "shape": "ico", "center": False,
                     "head": "'Outfit',system-ui,sans-serif", "body": "'Inter',system-ui,sans-serif",
                     "fonts": GF.format("Inter:wght@400;500;600&family=Outfit:wght@600;700;800")},
    "neon-cyber": {"name": "Neon Cyber", "desc": "Glowing edges, scanlines and wireframe knots. Built for tech.",
                   "css": "neon-cyber", "shape": "knot", "center": False,
                   "head": "'Space Grotesk',system-ui,sans-serif", "body": "'Space Grotesk',system-ui,sans-serif",
                   "fonts": GF.format("JetBrains+Mono:wght@400;500&family=Space+Grotesk:wght@400;500;700")},
    "executive": {"name": "Executive", "desc": "Quiet, structured and serif-led. Ideal for client-facing work.",
                  "css": "executive", "shape": "box", "center": False,
                  "head": "'Source Serif 4',Georgia,serif", "body": "'Inter',system-ui,sans-serif",
                  "fonts": GF.format("Inter:wght@400;500;600&family=Source+Serif+4:wght@600;700")},
    "pastel-calm": {"name": "Pastel Calm", "desc": "Soft, rounded and breathable with gentle floating orbs.",
                    "css": "pastel-calm", "shape": "sphere", "center": False,
                    "head": "'Nunito',system-ui,sans-serif", "body": "'Nunito',system-ui,sans-serif",
                    "fonts": GF.format("Nunito:wght@400;600;700;800")},
    "dark-luxury": {"name": "Dark Luxury", "desc": "Centred, high-contrast and elegant with fine detailing.",
                    "css": "dark-luxury", "shape": "oct", "center": True,
                    "head": "'Cormorant Garamond',Georgia,serif", "body": "'Montserrat',system-ui,sans-serif",
                    "fonts": GF.format("Cormorant+Garamond:wght@500;600;700&family=Montserrat:wght@400;500;600")},
    "living-gradient": {"name": "Living Gradient", "desc": "Oversized flowing headlines and gradient-edged cards.",
                        "css": "living-gradient", "shape": "torus", "center": True,
                        "head": "'Sora',system-ui,sans-serif", "body": "'Sora',system-ui,sans-serif",
                        "fonts": GF.format("Sora:wght@400;500;600;700;800")},
}
DEFAULT_TEMPLATE = "aurora-glass"


def template_list():
    return [{"id": k, "name": v["name"], "desc": v["desc"]} for k, v in TEMPLATES.items()]


def _initials(name):
    parts = [p for p in name.split() if p]
    return "".join(p[0] for p in parts[:2]).upper() or "P"


def _style(data):
    return data.get("avatar") or default_style(data.get("gender", "other"))


def build_context(data: dict, template: str, theme_id: str, inline=True) -> dict:
    tpl = TEMPLATES.get(template) or TEMPLATES[DEFAULT_TEMPLATE]
    theme = get_theme(theme_id)
    name = data.get("full_name", "").strip() or "Your Name"
    ed = data.get("education") or {}
    inter = data.get("intermediate") or {}
    skills_raw = parse_skills(data.get("skills", ""))

    roles = []
    if data.get("headline"):
        roles.append(data["headline"])
    deg = " ".join(x for x in [ed.get("degree"), ed.get("branch")] if x)
    if deg:
        roles.append(f"{deg} {'student' if ed.get('status', 'Pursuing') == 'Pursuing' else 'graduate'}")
    if skills_raw:
        roles.append("Builds with " + ", ".join(skills_raw[:3]))

    edu = []
    if ed.get("college_name") or ed.get("degree"):
        title = ed.get("degree", "")
        if ed.get("branch"):
            title = f"{title} in {ed['branch']}" if title else ed["branch"]
        edu.append({"title": title or "Higher education", "college": ed.get("college_name", ""),
                    "logo": ed.get("college_image", ""), "years": ed.get("year", ""),
                    "status": ed.get("status", ""), "details": ed.get("details", "")})
    if inter.get("enabled") and inter.get("college_name"):
        edu.append({"title": inter.get("course") or "Intermediate", "college": inter["college_name"],
                    "logo": inter.get("image", ""), "years": inter.get("year", ""),
                    "status": inter.get("status", ""), "details": ""})

    projects = []
    for p in data.get("projects") or []:
        if not (p.get("title") or p.get("description")):
            continue
        projects.append({**p, "tech": parse_skills(p.get("tech_stack", ""))[:10]})

    about = [x.strip() for x in (data.get("about") or "").replace("\r", "").split("\n\n") if x.strip()]
    socials = [(lbl, data[k]) for lbl, k in [("GitHub", "github"), ("LinkedIn", "linkedin"),
                                              ("Instagram", "instagram"), ("Twitter / X", "twitter")] if data.get(k)]
    desc_src = " ".join(about) or f"Portfolio of {name}"
    return {
        "name": name, "initials": _initials(name), "roles": roles, "email": data.get("email", ""),
        "phone": data.get("phone", ""), "location": data.get("location", ""),
        "photo": data.get("photo", ""),
        "avatar": avatar_svg(_style(data), data.get("skin") or DEFAULT_SKIN, "h"),
        "avatar2": avatar_svg(_style(data), data.get("skin") or DEFAULT_SKIN, "p"),
        "about": about, "skills": [{"name": s, "urls": icon_urls(s)} for s in skills_raw],
        "edu": edu, "projects": projects, "socials": socials, "resume": data.get("resume_link", ""),
        "open_to_work": data.get("open_to_work", True),
        "stats": [(len(projects), "Projects built"), (len(skills_raw), "Technologies"), (len(edu), "Education")],
        "meta_desc": desc_src[:155], "year": datetime.now().year,
        "tpl": tpl, "theme": theme, "vars": css_vars(theme), "inline": inline,
        "css": (BASE / "assets" / "portfolio.css").read_text(encoding="utf-8") if inline else "",
        "js": (BASE / "assets" / "portfolio.js").read_text(encoding="utf-8") if inline else "",
    }


def render_portfolio(data: dict, template: str, theme_id: str, inline=True) -> str:
    return env.get_template("portfolio.html.j2").render(**build_context(data, template, theme_id, inline))


def build_single_html(data: dict, template: str, theme_id: str) -> str:
    """One self-contained file: CSS and JS are inside it, so it looks identical anywhere."""
    return render_portfolio(data, template, theme_id, inline=True)


def build_zip(data: dict, template: str, theme_id: str) -> bytes:
    """
    index.html            -> self-contained, identical to the live site (works even if opened without extracting)
    editable/             -> the same page split into index.html + style.css + script.js for developers
    """
    css = (BASE / "assets" / "portfolio.css").read_text(encoding="utf-8")
    js = (BASE / "assets" / "portfolio.js").read_text(encoding="utf-8")
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("index.html", build_single_html(data, template, theme_id))
        z.writestr("editable/index.html", render_portfolio(data, template, theme_id, inline=False))
        z.writestr("editable/style.css", css)
        z.writestr("editable/script.js", js)
        z.writestr("README.txt", (
            "YOUR PORTFOLIO (made with Persona AI)\n"
            "=====================================\n\n"
            "1. EXTRACT the zip first (right-click > Extract All). Do not open files from inside the zip viewer.\n"
            "2. Double-click index.html. It is ONE self-contained file and looks exactly like your live portfolio.\n"
            "   (An internet connection is needed for fonts, skill icons and the 3D background.)\n\n"
            "PUT IT ONLINE FOR FREE\n"
            "- Netlify: go to https://app.netlify.com/drop and drag the index.html file (or this folder) onto the page.\n"
            "- GitHub Pages: upload index.html to a repository and enable Pages in the repository settings.\n\n"
            "EDIT THE CODE\n"
            "- The editable/ folder has the same page split into index.html, style.css and script.js.\n"
            "  Keep those three files together in the same folder.\n"))
    return buf.getvalue()


SAMPLE = {
    "full_name": "Prasanna Patthi", "headline": "Full-Stack Developer & AI Enthusiast",
    "email": "prasanna@example.com", "phone": "+91 98765 43210", "location": "Hyderabad, India", "gender": "female",
    "avatar": "f-long", "skin": "tan",
    "github": "https://github.com/", "linkedin": "https://linkedin.com/", "resume_link": "https://example.com/resume.pdf",
    "education": {"college_name": "Example Institute of Technology", "degree": "B.Tech", "branch": "Computer Science",
                  "year": "2023 - 2027", "status": "Pursuing", "details": "Minor in Quantum Technologies."},
    "intermediate": {"enabled": True, "college_name": "Sunrise Junior College", "course": "Intermediate (MPC)",
                     "year": "2021 - 2023", "status": "Completed"},
    "about": "I am a computer science student who loves turning ideas into dependable products. I enjoy working across "
             "the stack, from clean interfaces to data pipelines, and I am always learning something new.",
    "skills": "Python, JavaScript, React, Node.js, MongoDB, SQL, Git, Docker",
    "projects": [
        {"title": "Campus Connect", "description": "A student community platform that helps freshers find clubs, mentors and events in one place.", "tech_stack": "React, Node.js, MongoDB", "github": "https://github.com/"},
        {"title": "ClimateScope", "description": "Interactive dashboards that turn raw climate data into clear trends and travel-season insights.", "tech_stack": "Python, Pandas, Streamlit", "github": "https://github.com/", "live_demo": "https://example.com"},
        {"title": "Lost & Found Hub", "description": "A simple portal for reporting and reclaiming lost belongings across a campus.", "tech_stack": "PHP, MySQL, Bootstrap"},
        {"title": "Study Planner AI", "description": "Builds a personalised weekly study plan from a student's syllabus and deadlines.", "tech_stack": "Python, FastAPI, Docker"},
    ],
}
