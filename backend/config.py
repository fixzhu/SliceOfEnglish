"""Configuration helpers for SliceOfEnglish backend."""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent
CHARACTERS_JSON_PATH = PROJECT_ROOT / "frontend" / "public" / "assets" / "characters.json"
AUDIO_CACHE_DIR = BACKEND_DIR / "cache" / "audio"

load_dotenv(BACKEND_DIR / ".env")

DEFAULT_CHARACTERS: list[dict[str, Any]] = [
    {
        "id": "char_a",
        "name": "Mina",
        "role_desc": "毒舌但靠谱的合租室友，擅长一针见血地指出老外真实的说话习惯",
        "tts_voice": "en-US-AvaNeural",
        "accent_color": "#f472b6",
        "praise_line": "Not bad at all! You actually nailed it today.",
    },
    {
        "id": "char_b",
        "name": "Leo",
        "role_desc": "随和爱吐槽的咖啡馆常客，说话自然放松、满嘴地道美式口语",
        "tts_voice": "en-US-AndrewNeural",
        "accent_color": "#60a5fa",
        "praise_line": "Nice work! That sounded super natural.",
    },
]


def get_llm_settings() -> dict[str, str]:
    """Return current LLM configuration from environment variables."""
    return {
        "api_key": os.getenv("LLM_API_KEY", "").strip(),
        "base_url": (os.getenv("LLM_BASE_URL") or "https://api.openai.com/v1").strip(),
        "model": (os.getenv("LLM_MODEL") or "gpt-4o-mini").strip(),
    }


def load_characters() -> list[dict[str, Any]]:
    """Read character definitions fresh from characters.json with safe fallback."""
    try:
        if CHARACTERS_JSON_PATH.is_file():
            data = json.loads(CHARACTERS_JSON_PATH.read_text(encoding="utf-8"))
            if isinstance(data, list) and data:
                return data
    except (OSError, json.JSONDecodeError):
        pass
    return [dict(item) for item in DEFAULT_CHARACTERS]


def resolve_tts_voice(speaker_id: str | None, explicit_voice: str | None) -> str:
    """Resolve an Edge-TTS voice name from explicit override or characters.json."""
    if explicit_voice and explicit_voice.strip():
        return explicit_voice.strip()
    characters = load_characters()
    if speaker_id:
        for char in characters:
            if char.get("id") == speaker_id and char.get("tts_voice"):
                return str(char["tts_voice"])
    return str(characters[0].get("tts_voice", "en-US-AvaNeural"))
