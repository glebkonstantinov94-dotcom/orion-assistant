#!/usr/bin/env python3
"""Собрать конкурс 1 из чистых Edge-частей без time-stretch.

c1_open_01 оставляем прямым Edge -18% (уже звучит хорошо).
Остальные — прямой Edge +0% из `_work_contest1`, без rubberband/atempo.
Так убираются призвуки; темп — естественный, может отличаться между репликами.
"""

import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from generate_dmitry_voice import ffprobe_duration, words  # noqa: E402

SCRIPT = ROOT / "voiceover" / "script" / "contest1.json"
WORK = ROOT / "voiceover" / "approved-dmitry-raw" / "_work_contest1"
AUDIO = ROOT / "voiceover" / "approved-dmitry-raw" / "audio"
APP = ROOT / "server" / "public" / "voice" / "stage1"
PROFILE = ROOT / "voiceover" / "approved-dmitry-raw" / "contest1-profile.json"
DONE = ROOT / "voiceover" / "approved-dmitry-raw" / ".direct-done.json"
KEEP = {"c1_open_01"}


def encode(src, dst):
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error", "-i", str(src),
        "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "192k", str(dst),
    ], check=True)


def main():
    data = json.loads(SCRIPT.read_text(encoding="utf-8"))
    items = []
    done = []
    for cue in data["script"]:
        cid = cue["id"]
        text = cue["text"]
        w = words(text)
        if cid in KEEP:
            dst = APP / f"{cid}.mp3"
            proc = "direct Edge -18%"
        else:
            part = WORK / cid / "part_00.clean.wav"
            if not part.exists():
                raise SystemExit(f"нет исходника: {part}")
            dst = AUDIO / f"{cid}.mp3"
            encode(part, dst)
            shutil.copy2(dst, APP / f"{cid}.mp3")
            proc = "direct Edge +0%"
        dur = ffprobe_duration(dst)
        items.append({
            "id": cid, "text": text, "duration": round(dur, 2),
            "words": w, "wpm": round(w / dur * 60, 1) if dur else 0,
            "processing": proc,
        })
        done.append(cid)
        print(f"{cid:18} {proc:16} {dur:5.2f}s {w/dur*60:5.1f} wpm")
    profile = {
        "approved": "dmitry_02_no_marks",
        "approved_at": "2026-12-11",
        "contest": "Конкурс 1 · Исправленному верить",
        "voice_id": "ru-RU-DmitryNeural",
        "provider": "edge-tts",
        "processing": "прямой Edge, без time-stretch; c1_open_01 -18%, остальные +0%",
        "total_files": len(items),
        "items": items,
    }
    PROFILE.write_text(json.dumps(profile, ensure_ascii=False, indent=2), encoding="utf-8")
    DONE.write_text(json.dumps(sorted(done), ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Готово: {len(items)}")


if __name__ == "__main__":
    main()
