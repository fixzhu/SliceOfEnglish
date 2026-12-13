"""Pydantic schemas matching the SliceOfEnglish lesson JSON contract."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class KeyPhrase(BaseModel):
    phrase: str = Field(..., min_length=1)
    meaning: str = Field(..., min_length=1)
    note: str = Field(default="")


class DialogueLine(BaseModel):
    id: int
    speaker_id: str
    expression: Literal["neutral", "happy", "thinking"] = "neutral"
    text: str = Field(..., min_length=1)
    linking_text: str = Field(default="")
    phonetic_tip: str = Field(default="")
    translation: str = Field(default="")
    key_phrases: list[KeyPhrase] = Field(default_factory=list)
    character_comment: str = Field(default="")


class LessonPayload(BaseModel):
    title: str = Field(..., min_length=1)
    bg_id: str = Field(default="cafe")
    lines: list[DialogueLine] = Field(..., min_length=1)
    source: Literal["ai", "demo"] = "ai"


class LLMOverride(BaseModel):
    api_key: str | None = None
    base_url: str | None = None
    model: str | None = None


class GenerateRequest(BaseModel):
    scene_tag: str | None = None
    group_name: str | None = None
    custom_topic: str | None = None
    random_mode: bool = False
    llm_override: LLMOverride | None = None


class CleanRequest(BaseModel):
    raw_text: str = Field(..., min_length=1)
    llm_override: LLMOverride | None = None


class TTSRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=1000)
    speaker_id: str | None = None
    voice: str | None = None
    pitch: str = "+0Hz"
