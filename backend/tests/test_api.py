"""Unit tests for SliceOfEnglish FastAPI backend."""

from __future__ import annotations

import asyncio
import sys
from pathlib import Path
from unittest.mock import AsyncMock, patch

import httpx

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import main  # noqa: E402
import tts_service  # noqa: E402
from schemas import LessonPayload  # noqa: E402


def _request(method: str, path: str, **kwargs) -> httpx.Response:
    async def _call() -> httpx.Response:
        transport = httpx.ASGITransport(app=main.app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            return await client.request(method, path, **kwargs)

    return asyncio.run(_call())


def test_health_and_characters() -> None:
    health_res = _request("GET", "/api/health")
    assert health_res.status_code == 200
    body = health_res.json()
    assert body["status"] == "ok"
    assert len(body["scenes"]) == 5

    char_res = _request("GET", "/api/characters")
    assert char_res.status_code == 200
    chars = char_res.json()
    assert len(chars) >= 2
    assert chars[0]["id"] == "char_a"
    assert chars[0]["tts_voice"]


def test_generate_demo_fallback_when_no_api_key(monkeypatch) -> None:
    monkeypatch.delenv("LLM_API_KEY", raising=False)
    res = _request("POST", "/api/generate", json={"scene_tag": "cafe", "random_mode": False})
    assert res.status_code == 200
    data = res.json()
    assert data["source"] == "demo"
    assert data["bg_id"] == "cafe"
    assert 4 <= len(data["lines"]) <= 6
    assert "︶" in data["lines"][0]["linking_text"]


def test_generate_with_mocked_llm(monkeypatch) -> None:
    monkeypatch.setenv("LLM_API_KEY", "test-key")
    mocked_payload = LessonPayload.model_validate(
        {
            "title": "Subway Delay Chat",
            "bg_id": "street_sunset",
            "source": "ai",
            "lines": [
                {
                    "id": 1,
                    "speaker_id": "char_a",
                    "expression": "neutral",
                    "text": "The train is running behind again.",
                    "linking_text": "The train︶is running behind︶again.",
                    "phonetic_tip": "train is 连读；behind again 连读。",
                    "translation": "地铁又晚点了。",
                    "key_phrases": [
                        {
                            "phrase": "running behind",
                            "meaning": "晚点、落后于计划",
                            "note": "交通晚点或工作进度落后都能用。",
                        }
                    ],
                    "character_comment": "别总说 late 了，地道一点用 running behind。",
                }
            ],
        }
    )

    with patch("main.call_llm_lesson", new=AsyncMock(return_value=mocked_payload)):
        res = _request("POST", "/api/generate", json={"scene_tag": "opinions"})
        assert res.status_code == 200
        assert res.json()["source"] == "ai"
        assert res.json()["title"] == "Subway Delay Chat"


def test_clean_requires_key_and_parses_srt(monkeypatch) -> None:
    monkeypatch.delenv("LLM_API_KEY", raising=False)
    no_key_res = _request(
        "POST",
        "/api/clean",
        json={"raw_text": "1\n00:00:01,000 --> 00:00:03,000\nHey!"},
    )
    assert no_key_res.status_code == 400

    mocked_payload = LessonPayload.model_validate(
        {
            "title": "Cleaned Subtitle Snippet",
            "bg_id": "room",
            "source": "ai",
            "lines": [
                {
                    "id": 1,
                    "speaker_id": "char_b",
                    "expression": "happy",
                    "text": "I'm beat, let's call it a night.",
                    "linking_text": "I'm beat, let's call︶it︶a night.",
                    "phonetic_tip": "call it a 连读成 cal-li-da。",
                    "translation": "我累坏了，今晚就到这吧。",
                    "key_phrases": [
                        {
                            "phrase": "call it a night",
                            "meaning": "今晚到此为止、收工休息",
                            "note": "比 finish for tonight 地道得多。",
                        }
                    ],
                    "character_comment": "超常用的下班/收工表达！",
                }
            ],
        }
    )

    with patch("main.call_llm_lesson", new=AsyncMock(return_value=mocked_payload)):
        res = _request(
            "POST",
            "/api/clean",
            json={
                "raw_text": "1\n00:00:01,000 --> 00:00:03,000\nI'm beat, let's call it a night.",
                "llm_override": {"api_key": "override-key"},
            },
        )
        assert res.status_code == 200
        assert res.json()["lines"][0]["text"] == "I'm beat, let's call it a night."


def test_tts_caches_audio_on_disk(tmp_path, monkeypatch) -> None:
    monkeypatch.setattr(tts_service, "AUDIO_CACHE_DIR", tmp_path)
    calls = 0

    async def fake_edge_tts(text: str, voice: str, pitch: str, output_path: Path) -> None:
        nonlocal calls
        calls += 1
        output_path.write_bytes(b"ID3-FAKE-MP3-DATA")

    monkeypatch.setattr(tts_service, "_run_edge_tts", fake_edge_tts)

    first = _request("POST", "/api/tts", json={"text": "Grab a quick bite.", "speaker_id": "char_a"})
    assert first.status_code == 200
    assert first.headers["x-audio-cache"] == "MISS"
    assert first.content == b"ID3-FAKE-MP3-DATA"
    assert calls == 1

    second = _request("POST", "/api/tts", json={"text": "Grab a quick bite.", "speaker_id": "char_a"})
    assert second.status_code == 200
    assert second.headers["x-audio-cache"] == "HIT"
    assert second.content == b"ID3-FAKE-MP3-DATA"
    assert calls == 1
