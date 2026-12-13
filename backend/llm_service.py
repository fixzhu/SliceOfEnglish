"""OpenAI-compatible LLM client and resilient JSON lesson parser."""

from __future__ import annotations

import json
import re
from typing import Any

import httpx

from config import get_llm_settings
from prompts import ALLOWED_BG_IDS
from schemas import LLMOverride, LessonPayload


class LLMConfigError(Exception):
    """Raised when no LLM API key is available."""


class LLMRequestError(Exception):
    """Raised when the upstream LLM request or JSON parsing fails."""


def resolve_effective_llm(override: LLMOverride | None) -> dict[str, str]:
    """Merge optional per-request UI override with backend .env settings."""
    env_cfg = get_llm_settings()
    api_key = (override.api_key if override and override.api_key else env_cfg["api_key"]).strip()
    base_url = (
        override.base_url if override and override.base_url else env_cfg["base_url"]
    ).strip()
    model = (override.model if override and override.model else env_cfg["model"]).strip()
    return {
        "api_key": api_key,
        "base_url": base_url.rstrip("/") or "https://api.openai.com/v1",
        "model": model or "gpt-4o-mini",
    }


def _extract_json_object(raw_content: str) -> dict[str, Any]:
    """Strip markdown code fences and parse the outermost JSON object."""
    cleaned = raw_content.strip()
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", cleaned, re.IGNORECASE)
    if fence_match:
        cleaned = fence_match.group(1).strip()

    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass

    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end > start:
        parsed = json.loads(cleaned[start : end + 1])
        if isinstance(parsed, dict):
            return parsed

    raise ValueError("LLM response did not contain a valid JSON object.")


def normalize_lesson_payload(
    raw_data: dict[str, Any],
    characters: list[dict[str, Any]],
) -> LessonPayload:
    """Validate and normalize raw LLM JSON into a strict LessonPayload."""
    valid_char_ids = [str(c.get("id")) for c in characters if c.get("id")] or ["char_a"]
    default_char_id = valid_char_ids[0]

    bg_id = str(raw_data.get("bg_id", "cafe")).strip()
    if bg_id not in ALLOWED_BG_IDS:
        bg_id = "cafe"

    raw_lines = raw_data.get("lines")
    if not isinstance(raw_lines, list) or not raw_lines:
        raise ValueError("LLM JSON missing non-empty 'lines' array.")

    normalized_lines: list[dict[str, Any]] = []
    for idx, item in enumerate(raw_lines, start=1):
        if not isinstance(item, dict):
            continue
        text = str(item.get("text", "")).strip()
        if not text:
            continue
        speaker_id = str(item.get("speaker_id", default_char_id)).strip()
        if speaker_id not in valid_char_ids:
            speaker_id = valid_char_ids[(idx - 1) % len(valid_char_ids)]

        expr = str(item.get("expression", "neutral")).strip().lower()
        if expr not in ("neutral", "happy", "thinking"):
            expr = "neutral"

        raw_phrases = item.get("key_phrases")
        phrases: list[dict[str, str]] = []
        if isinstance(raw_phrases, list):
            for p in raw_phrases:
                if isinstance(p, dict) and str(p.get("phrase", "")).strip():
                    phrases.append(
                        {
                            "phrase": str(p["phrase"]).strip(),
                            "meaning": str(p.get("meaning", "")).strip() or "地道口语表达",
                            "note": str(p.get("note", "")).strip(),
                        }
                    )

        normalized_lines.append(
            {
                "id": idx,
                "speaker_id": speaker_id,
                "expression": expr,
                "text": text,
                "linking_text": str(item.get("linking_text") or text).strip(),
                "phonetic_tip": str(item.get("phonetic_tip") or "").strip(),
                "translation": str(item.get("translation") or "").strip(),
                "key_phrases": phrases,
                "character_comment": str(item.get("character_comment") or "").strip(),
            }
        )

    if not normalized_lines:
        raise ValueError("No valid dialogue lines parsed from LLM response.")

    return LessonPayload.model_validate(
        {
            "title": str(raw_data.get("title") or "Daily English Slice").strip(),
            "bg_id": bg_id,
            "lines": normalized_lines,
            "source": "ai",
        }
    )


async def call_llm_lesson(
    messages: list[dict[str, str]],
    characters: list[dict[str, Any]],
    override: LLMOverride | None = None,
) -> LessonPayload:
    """Invoke an OpenAI-compatible chat completions endpoint and return LessonPayload."""
    cfg = resolve_effective_llm(override)
    if not cfg["api_key"]:
        raise LLMConfigError("LLM API key is not configured.")

    endpoint = f"{cfg['base_url']}/chat/completions"
    headers = {
        "Authorization": f"Bearer {cfg['api_key']}",
        "Content-Type": "application/json",
    }
    base_body: dict[str, Any] = {
        "model": cfg["model"],
        "messages": messages,
        "temperature": 0.7,
    }

    async with httpx.AsyncClient(timeout=45.0) as client:
        response = await client.post(
            endpoint,
            headers=headers,
            json={**base_body, "response_format": {"type": "json_object"}},
        )
        # Some OpenAI-compatible providers reject response_format=json_object with 400.
        if response.status_code == 400:
            response = await client.post(endpoint, headers=headers, json=base_body)

    if response.status_code >= 400:
        detail = response.text[:300]
        raise LLMRequestError(f"模型接口请求失败 ({response.status_code}): {detail}")

    try:
        payload = response.json()
        content = payload["choices"][0]["message"]["content"]
        parsed = _extract_json_object(content)
        return normalize_lesson_payload(parsed, characters)
    except (KeyError, IndexError, TypeError, ValueError, json.JSONDecodeError) as exc:
        raise LLMRequestError(f"模型返回格式解析失败: {exc}") from exc
