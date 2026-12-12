"""Map a skill name to colourful icon URLs (Devicon / Simple Icons) with fallbacks."""
import re

DEV = "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/{n}/{n}-{v}.svg"
SI = "https://cdn.simpleicons.org/{n}"

# normalised skill -> ("d", devicon-name) or ("s", simpleicons-slug)
KNOWN = {
    "python": "d:python", "java": "d:java", "javascript": "d:javascript", "js": "d:javascript",
    "typescript": "d:typescript", "ts": "d:typescript", "c": "d:c", "cpp": "d:cplusplus",
    "cplusplus": "d:cplusplus", "csharp": "d:csharp", "html": "d:html5", "html5": "d:html5",
    "css": "d:css3", "css3": "d:css3", "react": "d:react", "reactjs": "d:react", "nodejs": "d:nodejs",
    "node": "d:nodejs", "express": "d:express", "expressjs": "d:express", "mongodb": "d:mongodb",
    "mongo": "d:mongodb", "mysql": "d:mysql", "postgresql": "d:postgresql", "postgres": "d:postgresql",
    "sql": "d:azuresqldatabase", "sqlite": "d:sqlite", "git": "d:git", "github": "d:github",
    "docker": "d:docker", "kubernetes": "d:kubernetes", "linux": "d:linux", "django": "d:django",
    "flask": "d:flask", "fastapi": "d:fastapi", "spring": "d:spring", "springboot": "d:spring",
    "angular": "d:angularjs", "vue": "d:vuejs", "vuejs": "d:vuejs", "nextjs": "d:nextjs",
    "tailwind": "d:tailwindcss", "tailwindcss": "d:tailwindcss", "bootstrap": "d:bootstrap",
    "sass": "d:sass", "php": "d:php", "laravel": "d:laravel", "ruby": "d:ruby", "rails": "d:rails",
    "go": "d:go", "golang": "d:go", "rust": "d:rust", "kotlin": "d:kotlin", "swift": "d:swift",
    "dart": "d:dart", "flutter": "d:flutter", "android": "d:android", "firebase": "d:firebase",
    "supabase": "d:supabase", "redis": "d:redis", "oracle": "d:oracle", "mariadb": "d:mariadb",
    "tensorflow": "d:tensorflow", "pytorch": "d:pytorch", "numpy": "d:numpy", "pandas": "d:pandas",
    "matplotlib": "d:matplotlib", "scikitlearn": "d:scikitlearn", "sklearn": "d:scikitlearn",
    "opencv": "d:opencv", "jupyter": "d:jupyter", "figma": "d:figma", "photoshop": "d:photoshop",
    "illustrator": "d:illustrator", "vscode": "d:vscode", "aws": "d:amazonwebservices",
    "azure": "d:azure", "gcp": "d:googlecloud", "googlecloud": "d:googlecloud", "graphql": "d:graphql",
    "jquery": "d:jquery", "npm": "d:npm", "webpack": "d:webpack", "vite": "d:vitejs", "bash": "d:bash",
    "matlab": "d:matlab", "r": "d:r", "arduino": "d:arduino", "unity": "d:unity", "blender": "d:blender",
    "postman": "d:postman", "jira": "d:jira", "wordpress": "d:wordpress", "nginx": "d:nginx",
    "heroku": "d:heroku", "netlify": "d:netlify", "vercel": "d:vercel", "streamlit": "s:streamlit",
    "powerbi": "s:powerbi", "excel": "s:microsoftexcel", "msexcel": "s:microsoftexcel",
    "tableau": "s:tableau", "pyspark": "s:apachespark", "spark": "s:apachespark", "hadoop": "s:apachehadoop",
    "kafka": "s:apachekafka", "selenium": "s:selenium", "gradle": "s:gradle", "maven": "s:apachemaven",
    "ai": "s:openai", "ml": "s:scikitlearn", "machinelearning": "s:scikitlearn",
    "deeplearning": "s:tensorflow", "huggingface": "s:huggingface", "langchain": "s:langchain",
    "canva": "s:canva", "notion": "s:notion", "slack": "s:slack", "discord": "s:discord",
}


def norm(name: str) -> str:
    n = name.strip().lower().replace("c++", "cpp").replace("c#", "csharp")
    return re.sub(r"[^a-z0-9]", "", n.replace(".js", "js"))


def icon_urls(skill: str):
    n = norm(skill)
    urls = []
    k = KNOWN.get(n)
    if k:
        kind, val = k.split(":")
        if kind == "d":
            urls += [DEV.format(n=val, v="original"), DEV.format(n=val, v="plain"), SI.format(n=val)]
        else:
            urls += [SI.format(n=val)]
    elif n:
        urls += [DEV.format(n=n, v="original"), DEV.format(n=n, v="plain"), SI.format(n=n)]
    return urls


def parse_skills(raw: str):
    seen, out = set(), []
    for part in re.split(r"[,\n;]+", raw or ""):
        s = part.strip()
        if s and s.lower() not in seen:
            seen.add(s.lower())
            out.append(s[:40])
    return out[:40]
