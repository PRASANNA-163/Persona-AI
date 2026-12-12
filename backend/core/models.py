"""Validated + sanitised data model for a portfolio."""
import re
from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator

from generator.avatars import DEFAULT_SKIN, SKINS, STYLES

IMG_RE = re.compile(r"^data:image/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$")
MAX_IMG = 900_000


def clean_url(v: str) -> str:
    v = (v or "").strip()
    if not v:
        return ""
    low = v.lower()
    if low.startswith(("http://", "https://")):
        return v[:500]
    if re.match(r"^[a-z][a-z0-9+.-]*:", low):   # javascript:, data:, mailto: ... rejected
        return ""
    return ("https://" + v)[:500]


def clean_img(v: str) -> str:
    v = (v or "").strip()
    if not v:
        return ""
    if v.lower().startswith(("http://", "https://")):
        return v[:500]
    if len(v) <= MAX_IMG and IMG_RE.match(v):
        return v
    return ""


class _Base(BaseModel):
    model_config = {"str_strip_whitespace": True}


class Education(_Base):
    college_name: str = Field("", max_length=160)
    college_image: str = ""
    degree: str = Field("", max_length=120)
    branch: str = Field("", max_length=120)
    year: str = Field("", max_length=40)
    status: Literal["Pursuing", "Completed"] = "Pursuing"
    details: str = Field("", max_length=600)

    @field_validator("college_image")
    @classmethod
    def _img(cls, v): return clean_img(v)


class Intermediate(_Base):
    enabled: bool = False
    college_name: str = Field("", max_length=160)
    course: str = Field("", max_length=120)
    year: str = Field("", max_length=40)
    status: Literal["Pursuing", "Completed"] = "Completed"
    image: str = ""

    @field_validator("image")
    @classmethod
    def _img(cls, v): return clean_img(v)


class Project(_Base):
    title: str = Field("", max_length=120)
    description: str = Field("", max_length=1500)
    tech_stack: str = Field("", max_length=300)
    github: str = ""
    live_demo: str = ""
    image: str = ""

    @field_validator("github", "live_demo")
    @classmethod
    def _url(cls, v): return clean_url(v)

    @field_validator("image")
    @classmethod
    def _img(cls, v): return clean_img(v)


class PortfolioData(_Base):
    full_name: str = Field(..., min_length=1, max_length=100)
    headline: str = Field("", max_length=100)
    email: str = Field("", max_length=160)
    phone: str = Field("", max_length=30)
    location: str = Field("", max_length=120)
    gender: Literal["male", "female", "other"] = "other"
    avatar: str = ""          # one of generator.avatars.STYLES ("" = pick by gender)
    skin: str = DEFAULT_SKIN  # one of generator.avatars.SKINS
    github: str = ""
    linkedin: str = ""
    instagram: str = ""
    twitter: str = ""
    photo: str = ""
    education: Education = Education()
    intermediate: Intermediate = Intermediate()
    about: str = Field("", max_length=2500)
    skills: str = Field("", max_length=800)
    resume_link: str = ""
    open_to_work: bool = True
    projects: List[Project] = Field(default_factory=list, max_length=12)

    @field_validator("github", "linkedin", "instagram", "twitter", "resume_link")
    @classmethod
    def _url(cls, v): return clean_url(v)

    @field_validator("photo")
    @classmethod
    def _img(cls, v): return clean_img(v)

    @field_validator("avatar")
    @classmethod
    def _avatar(cls, v): return v if v in STYLES else ""

    @field_validator("skin")
    @classmethod
    def _skin(cls, v): return v if v in SKINS else DEFAULT_SKIN

    @field_validator("email")
    @classmethod
    def _email(cls, v):
        if v and not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", v):
            raise ValueError("invalid email")
        return v


class GenerateIn(_Base):
    data: PortfolioData
    template: str = "aurora-glass"
    theme: str = "aurora-dream"
    send_email: bool = True


class PreviewIn(_Base):
    data: PortfolioData
    template: str = "aurora-glass"
    theme: str = "aurora-dream"
