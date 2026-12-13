"""FastAPI application entrypoint for SliceOfEnglish."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from config import AUDIO_CACHE_DIR, get_llm_settings, load_characters, resolve_tts_voice
from demo_data import get_demo_lesson
from llm_service import (
    LLMConfigError,
    LLMRequestError,
    call_llm_lesson,
    resolve_effective_llm,
)
from prompts import (
    SCENE_METADATA,
    build_clean_messages,
    build_generate_messages,
    resolve_scene_tag,
)
from schemas import CleanRequest, GenerateRequest, LessonPayload, TTSRequest
from tts_service import synthesize_speech


@asynccontextmanager
async def lifespan(_app: FastAPI):
    AUDIO_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    yield


app = FastAPI(title="SliceOfEnglish API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Audio-Cache"],
)


@app.get("/api/health")
def health_check() -> dict[str, object]:
    """Return backend readiness and whether a default LLM API key is configured."""
    cfg = get_llm_settings()
    return {
        "status": "ok",
        "llm_configured": bool(cfg["api_key"]),
        "default_model": cfg["model"],
        "scenes": [
            {"id": key, "label": val["label"], "bg_id": val["bg_id"]}
            for key, val in SCENE_METADATA.items()
        ],
    }


@app.get("/api/characters")
def get_characters() -> list[dict[str, object]]:
    """Serve character definitions from frontend/public/assets/characters.json."""
    return load_characters()


@app.post("/api/generate", response_model=LessonPayload)
async def generate_lesson(req: GenerateRequest) -> LessonPayload:
    """Generate a 4-6 line Slice-of-Life listening lesson, falling back to demo packs if unconfigured."""
    scene_tag = resolve_scene_tag(req.scene_tag, req.random_mode)
    characters = load_characters()
    effective = resolve_effective_llm(req.llm_override)

    if not effective["api_key"]:
        return LessonPayload.model_validate(get_demo_lesson(scene_tag))

    messages = build_generate_messages(
        scene_tag,
        characters,
        group_name=req.group_name,
        custom_topic=req.custom_topic,
    )
    try:
        return await call_llm_lesson(messages, characters, req.llm_override)
    except LLMConfigError:
        return LessonPayload.model_validate(get_demo_lesson(scene_tag))
    except LLMRequestError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"生成精听内容失败: {exc}") from exc


@app.post("/api/clean", response_model=LessonPayload)
async def clean_lesson(req: CleanRequest) -> LessonPayload:
    """Clean arbitrary pasted English text into a structured 4-step listening lesson."""
    raw_text = req.raw_text.strip()
    if not raw_text:
        raise HTTPException(status_code=400, detail="请先粘贴英文内容。")

    effective = resolve_effective_llm(req.llm_override)
    if not effective["api_key"]:
        raise HTTPException(
            status_code=400,
            detail="请先在 backend/.env 或右上角「设置」中配置 LLM API Key 后使用现榨模式。",
        )

    characters = load_characters()
    messages = build_clean_messages(raw_text, characters)
    try:
        return await call_llm_lesson(messages, characters, req.llm_override)
    except LLMRequestError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"文本清洗转化失败: {exc}") from exc


@app.post("/api/tts")
async def generate_tts(req: TTSRequest) -> FileResponse:
    """Synthesize or serve cached Edge-TTS audio for a dialogue line or phrase."""
    text = req.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="TTS text cannot be empty.")

    voice = resolve_tts_voice(req.speaker_id, req.voice)
    try:
        audio_path, cache_hit = await synthesize_speech(text, voice, req.pitch)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"语音合成失败: {exc}") from exc

    return FileResponse(
        path=audio_path,
        media_type="audio/mpeg",
        headers={
            "Cache-Control": "public, max-age=31536000",
            "X-Audio-Cache": "HIT" if cache_hit else "MISS",
        },
    )
