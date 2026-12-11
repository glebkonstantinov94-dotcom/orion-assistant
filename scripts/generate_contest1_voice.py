#!/usr/bin/env python3
"""Озвучка конкурса 1 «Исправленному верить».

Голос утверждён: Edge TTS Dmitry (ru-RU-DmitryNeural), вариант 02,
pitch -8 Гц, целевой темп 105 слов/мин, без combining acute.

Запуск:
  uvx --with edge-tts python scripts/generate_contest1_voice.py
  uvx --with edge-tts python scripts/generate_contest1_voice.py --force
"""

import argparse
import asyncio
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from generate_raw_stage1 import (  # noqa: E402
    APP_VOICE,
    AUDIO,
    OUT,
    build,
    ffprobe_duration,
    words,
)

SCRIPT = ROOT / "voiceover" / "script" / "contest1.json"
PROFILE = OUT / "contest1-profile.json"


async def main():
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
    work_root = OUT / "_work_contest1"

    items = []
    for cue in cues:
        cue_id = cue["id"]
        text = cue["text"]
        created, dur = await build(cue_id, text, work_root / cue_id, force=args.force)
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

    profile = {
        "approved": "dmitry_02_no_marks",
        "approved_at": "2026-12-11",
        "contest": "Конкурс 1 · Исправленному верить",
        "voice_id": data.get("voice", "ru-RU-DmitryNeural"),
        "provider": "edge-tts",
        "processing": "без тембровой обработки; target 105 wpm, pitch -8Hz; без меток ударения",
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
    asyncio.run(main())
