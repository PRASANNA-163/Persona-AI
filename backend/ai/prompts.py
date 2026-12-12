SYSTEM = (
    "You are a professional portfolio copywriter. Rewrite the user's raw text into polished, "
    "confident, natural-sounding English. Use ONLY facts that appear in the information given. "
    "Never invent employers, numbers, awards, metrics or technologies. Do not use markdown, "
    "bullet points, quotation marks or emojis. Return only the final text."
)


def bio_prompt(raw: str, p: dict) -> str:
    return (
        "Write a first-person 'About Me' paragraph of 60-90 words for a portfolio website.\n"
        f"Name: {p.get('full_name', '')}\n"
        f"Degree: {p.get('degree', '')} in {p.get('branch', '')}\n"
        f"College: {p.get('college_name', '')}\n"
        f"Year / status: {p.get('year', '')} / {p.get('status', '')}\n"
        f"Extra education details: {p.get('details', '')}\n"
        f"Skills: {p.get('skills', '')}\n\n"
        f"User's raw text:\n{raw}"
    )


def project_prompt(raw: str, project: dict) -> str:
    return (
        "Write a project description of 40-70 words for a portfolio project card. Cover what it does, "
        "the problem it solves and the user's role, but only where that information is given.\n"
        f"Project title: {project.get('title', '')}\n"
        f"Tech stack: {project.get('tech_stack', '')}\n\n"
        f"User's raw text:\n{raw}"
    )
