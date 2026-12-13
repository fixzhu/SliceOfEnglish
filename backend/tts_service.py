"""Edge-TTS synthesis service with deterministic SHA-256 disk caching."""

from __future__ import annotations

import asyncio
import hashlib
import os
from pathlib import Path

import edge_tts

from config import AUDIO_CACHE_DIR

_KEY_LOCKS: dict[str, asyncio.Lock] = {}


def _get_lock(cache_key: str) -> asyncio.Lock:
    lock = _KEY_LOCKS.get(cache_key)
    if lock is None:
        lock = asyncio.Lock()
        _KEY_LOCKS[cache_key] = lock
    return lock


async def _run_edge_tts(text: str, voice: str, pitch: str, output_path: Path) -> None:
    """Synthesize text to an MP3 file using edge-tts."""
    proxy = os.getenv("TTS_PROXY") or os.getenv("HTTPS_PROXY") or os.getenv("HTTP_PROXY") or None
    communicator = edge_tts.Communicate(
        text=text,
        voice=voice,
        pitch=pitch,
        proxy=proxy,
        connect_timeout=10,
        receive_timeout=15,
    )
    await communicator.save(str(output_path))


async def synthesize_speech(text: str, voice: str, pitch: str = "+0Hz") -> tuple[Path, bool]:
    """Return (cached_mp3_path, cache_hit) for the given text, voice, and pitch."""
    clean_text = text.strip()
    clean_voice = voice.strip() or "en-US-AvaNeural"
    clean_pitch = pitch.strip() or "+0Hz"
    cache_key = hashlib.sha256(
        f"{clean_voice}\n{clean_pitch}\n{clean_text}".encode("utf-8")
    ).hexdigest()

    AUDIO_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    target_path = AUDIO_CACHE_DIR / f"{cache_key}.mp3"

    if target_path.is_file() and target_path.stat().st_size > 0:
        return target_path, True

    async with _get_lock(cache_key):
        if target_path.is_file() and target_path.stat().st_size > 0:
            return target_path, True

        tmp_path = AUDIO_CACHE_DIR / f".{cache_key}.{os.getpid()}.tmp.mp3"
        try:
            try:
                await asyncio.wait_for(
                    _run_edge_tts(clean_text, clean_voice, clean_pitch, tmp_path),
                    timeout=18.0,
                )
            except TimeoutError as exc:
                raise TimeoutError("Edge-TTS 连接超时，请检查网络或配置 TTS_PROXY") from exc
            if not tmp_path.is_file() or tmp_path.stat().st_size == 0:
                raise RuntimeError("Edge-TTS produced an empty audio file.")
            os.replace(tmp_path, target_path)
        finally:
            if tmp_path.is_file():
                try:
                    tmp_path.unlink()
                except OSError:
                    pass

    return target_path, False
