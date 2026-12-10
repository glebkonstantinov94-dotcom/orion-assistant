#!/usr/bin/env python3
"""Дополнить profile.json утверждённого пакета: правки s_0_34/s_0_42 и таймер."""

import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "voiceover" / "approved-dmitry-raw"
AUDIO = OUT / "audio"
TTS = Path("/home/dablohlohlohfck/Work/Царь 2.0/Черновик_сценарий_и_ТЗ_2026-12-10/05_IT/voice_production/orion_tts.json")

WORD_RE = re.compile(r"[A-Za-zА-Яа-яЁё0-9\u0301]+(?:[-'][A-Za-zА-Яа-яЁё0-9\u0301]+)*")


def duration(path):
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        capture_output=True, text=True, check=True,
    )
    return float(r.stdout.strip() or 0)


def words(text):
    return len(WORD_RE.findall(text or ""))


def main():
    profile = json.loads((OUT / "profile.json").read_text(encoding="utf-8"))
    by_id = {x["id"]: x for x in profile["items"]}

    source = json.loads(TTS.read_text(encoding="utf-8"))
    source_by_id = {x["id"]: x for x in source["script"]}

    for cue_id in ("s_0_34", "s_0_42"):
        text = source_by_id[cue_id]["tts_text"]
        dur = duration(AUDIO / f"{cue_id}.mp3")
        by_id[cue_id] = {
            "id": cue_id,
            "text": text,
            "duration": round(dur, 2),
            "words": words(text),
            "wpm": round(words(text) / dur * 60, 1) if dur else 0,
            "created": True,
        }

    extras = {
        "time30": "Тридцать секунд.",
        "time10": "Десять секунд. Пора решать.",
        "timeup": "Время вышло.",
    }
    for cue_id, text in extras.items():
        dur = duration(AUDIO / f"{cue_id}.mp3")
        by_id[cue_id] = {
            "id": cue_id,
            "text": text,
            "duration": round(dur, 2),
            "words": words(text),
            "wpm": round(words(text) / dur * 60, 1) if dur else 0,
            "created": True,
        }

    profile["items"] = sorted(by_id.values(), key=lambda x: x["id"])
    profile["total_files"] = len(profile["items"])
    (OUT / "profile.json").write_text(
        json.dumps(profile, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"profile: {profile['total_files']} файлов")


if __name__ == "__main__":
    main()
