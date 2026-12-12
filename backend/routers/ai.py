import time
from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from ai.prompts import SYSTEM, bio_prompt, project_prompt
from ai.providers import AllProvidersFailed, get_manager
from core.auth import User, get_user
from core.config import env

router = APIRouter(prefix="/ai", tags=["ai"])
_usage = defaultdict(lambda: [0, 0.0])   # user_id -> [count, window_start]


def _check_limit(user_id: str):
    limit = int(env("AI_DAILY_LIMIT", "40") or 40)
    rec = _usage[user_id]
    if time.time() - rec[1] > 86400:
        rec[0], rec[1] = 0, time.time()
    if rec[0] >= limit:
        raise HTTPException(429, f"Daily AI limit of {limit} reached. Please try again tomorrow.")
    rec[0] += 1


class BioIn(BaseModel):
    raw_text: str = Field(min_length=10, max_length=2000)
    profile: dict = {}


class ProjectIn(BaseModel):
    raw_text: str = Field(min_length=10, max_length=2000)
    project: dict = {}


class AIOut(BaseModel):
    text: str
    provider: str


async def _run(prompt: str, user: User) -> AIOut:
    _check_limit(user.id)
    try:
        text, provider = await get_manager().generate(SYSTEM, prompt)
    except AllProvidersFailed as e:
        if not e.configured:
            raise HTTPException(503, "No AI key is set on the server. Add GEMINI_API_KEY and/or GROQ_API_KEY to backend/.env, then restart the backend.")
        raise HTTPException(503, "The AI is busy right now (free quota used up or temporary error). Please try again in a minute. Details are in the backend terminal.")
    return AIOut(text=text.strip().strip('"'), provider=provider)


@router.post("/bio", response_model=AIOut)
async def professionalise_bio(data: BioIn, user: User = Depends(get_user)):
    return await _run(bio_prompt(data.raw_text, data.profile), user)


@router.post("/project", response_model=AIOut)
async def professionalise_project(data: ProjectIn, user: User = Depends(get_user)):
    return await _run(project_prompt(data.raw_text, data.project), user)
