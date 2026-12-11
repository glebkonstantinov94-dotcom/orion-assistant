#!/usr/bin/env python3
"""Озвучка конкурса 1 «Исправленному верить».

Голос утверждён: Edge TTS Dmitry (ru-RU-DmitryNeural), вариант 02,
pitch -8 Гц, rate +18%, без combining acute.

Важно: реплики генерируются одним запросом Edge и без ffmpeg-atempo.
Именно так был собран утверждённый пакет 02; принудительное растяжение
до 105 слов/мин давало лёгкий резонанс/«раздвоение».

Запуск:
  uvx --with edge-tts python scripts/generate_contest1_voice.py
  uvx --with edge-tts python scripts/generate_contest1_voice.py --force
"""

import argparse
import asyncio
import json
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from generate_dmitry_voice import (  # noqa: E402
    ffprobe_duration,
    to_wav,
    trim_edges,
    words,
)
from generate_raw_stage1 import (  # noqa: E402
    APP_VOICE,
    AUDIO,
    OUT,
)

SCRIPT = ROOT / "voiceover" / "script" / "contest1.json"
PROFILE = OUT / "contest1-profile.json"

VOICE = "ru-RU-DmitryNeural"
RATE = "+18%"
PITCH = "-8Hz"


async def synth(text: str, dst: Path, retries: int = 8):
    import edge_tts

    for attempt in range(1, retries + 1):
        try:
            c = edge_tts.Communicate(text, VOICE, rate=RATE, volume="+0%", pitch=PITCH)
            with dst.open("wb") as f:
                async for chunk in c.stream():
                    if chunk["type"] == "audio":
                        f.write(chunk["data"])
            if dst.exists() and dst.stat().st_size > 1000:
                return
            raise RuntimeError("пустой файл")
        except Exception as exc:
            if attempt == retries:
                raise RuntimeError(f"Edge TTS: {text[:50]}… -> {exc}") from exc
            await asyncio.sleep(min(25, 4 * attempt))


def build_direct(cue_id: str, text: str, work: Path, force: bool = False):
    """Один запрос Edge → WAV → trim → MP3. Без atempo и без склейки частей."""
    mp3 = AUDIO / f"{cue_id}.mp3"
    if mp3.exists() and not force:
        return False, ffprobe_duration(mp3)

    work.mkdir(parents=True, exist_ok=True)
    edge_mp3 = work / f"{cue_id}.edge.mp3"
    wav = work / f"{cue_id}.wav"
    clean = work / f"{cue_id}.clean.wav"

    print(f"  {cue_id}: {text[:60]}")
    asyncio.run(synth(text, edge_mp3))
    to_wav(edge_mp3, wav)
    trim_edges(wav, clean)
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error", "-i", str(clean),
            "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "192k", str(mp3),
        ],
        check=True,
    )
    return True, ffprobe_duration(mp3)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--no-copy", action="store_true")
    args = parser.parse_args()

    try:
        import edge_tts  # noqa: F401
    except ImportError:
        print(
            "Запустите через: uvx --with edge-tts python scripts/generate_contest1_voice.py",
            file=sys.stderr,
        )
        raise SystemExit(2)

    data = json.loads(SCRIPT.read_text(encoding="utf-8"))
    cues = data["script"]
    AUDIO.mkdir(parents=True, exist_ok=True)
    APP_VOICE.mkdir(parents=True, exist_ok=True)
    work_root = OUT / "_work_contest1_direct"

    items = []
    for cue in cues:
        cue_id = cue["id"]
        text = cue["text"]
        created, dur = build_direct(cue_id, text, work_root / cue_id, force=args.force)
        items.append(
            {
                "id": cue_id,
                "text": text,
                "duration": round(dur, 2),
                "words": words(text),
                "wpm": round(words(text) / dur * 60, 1) if dur else 0,
                "created": created,
            }
        )
        print(f"  → {cue_id} {dur:.2f} с")
        time.sleep(1.5)

    profile = {
        "approved": "dmitry_02_no_marks",
        "approved_at": "2026-12-11",
        "contest": "Конкурс 1 · Исправленному верить",
        "voice_id": VOICE,
        "provider": "edge-tts",
        "processing": "без тембровой обработки; rate +18%, pitch -8Hz; без меток ударения; без atempo",
        "total_files": len(items),
        "items": items,
    }
    PROFILE.write_text(json.dumps(profile, ensure_ascii=False, indent=2), encoding="utf-8")

    if not args.no_copy:
        for item in items:
            shutil.copy2(AUDIO / f"{item['id']}.mp3", APP_VOICE / f"{item['id']}.mp3")
        print(f"Скопировано в {APP_VOICE}")

    print(f"Готово: {len(items)} файлов; профиль: {PROFILE}")


if __name__ == "__main__":
    main()
