#!/usr/bin/env python3
"""Пересобрать озвучку конкурса 1 без ffmpeg atempo.

Исходники — чистые Edge-части из `_work_contest1` (rate +0%, pitch -8Hz).
Для длинных реплик темп доводится до 105 слов/мин через rubberband
(качественный time-stretch), для коротких — без обработки.

Так убирается «резонанс/раздвоение», которое давал atempo.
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
APP_VOICE = ROOT / "server" / "public" / "voice" / "stage1"
PROFILE = ROOT / "voiceover" / "approved-dmitry-raw" / "contest1-profile.json"
TARGET = 105.0
SKIP = {"c1_open_01"}  # эта реплика уже собрана прямым Edge


def encode(src: Path, dst: Path, tempo: float | None):
    af = []
    if tempo is not None and abs(tempo - 1.0) >= 0.01:
        if tempo < 1.0:
            opts = "formant=preserved:window=long:smoothing=on:transients=smooth:pitchq=quality"
        else:
            opts = "formant=preserved:window=standard:smoothing=on:transients=crisp:pitchq=quality"
        af = ["-af", f"rubberband=tempo={tempo:.4f}:{opts}"]
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error", "-i", str(src), *af,
            "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "192k", str(dst),
        ],
        check=True,
    )


def main():
    data = json.loads(SCRIPT.read_text(encoding="utf-8"))
    AUDIO.mkdir(parents=True, exist_ok=True)
    APP_VOICE.mkdir(parents=True, exist_ok=True)
    items = []

    for cue in data["script"]:
        cid = cue["id"]
        text = cue["text"]
        if cid in SKIP:
            w = words(text)
            dst = AUDIO / f"{cid}.mp3"
            dur = ffprobe_duration(dst)
            items.append({
                "id": cid, "text": text, "duration": round(dur, 2),
                "words": w, "wpm": round(w / dur * 60, 1) if dur else 0,
                "raw_wpm": None, "tempo": 1.0, "processing": "direct Edge",
            })
            print(f"{cid}: skip (direct Edge)")
            continue
        part = WORK / cid / "part_00.clean.wav"
        if not part.exists():
            raise SystemExit(f"нет исходника: {part}")
        raw_dur = ffprobe_duration(part)
        w = words(text)
        raw_wpm = w / raw_dur * 60 if raw_dur else 0
        tempo = 1.0
        if w >= 6 and raw_wpm:
            tempo = max(0.80, min(1.25, TARGET / raw_wpm))
        dst = AUDIO / f"{cid}.mp3"
        encode(part, dst, tempo)
        shutil.copy2(dst, APP_VOICE / f"{cid}.mp3")
        dur = ffprobe_duration(dst)
        items.append({
            "id": cid,
            "text": text,
            "duration": round(dur, 2),
            "words": w,
            "wpm": round(w / dur * 60, 1) if dur else 0,
            "raw_wpm": round(raw_wpm, 1),
            "tempo": round(tempo, 3),
            "processing": "rubberband",
        })
        print(f"{cid:18} raw={raw_wpm:5.1f} tempo={tempo:.3f} → {dur:5.2f}s {w/dur*60:5.1f} wpm")

    profile = {
        "approved": "dmitry_02_no_marks",
        "approved_at": "2026-12-11",
        "contest": "Конкурс 1 · Исправленному верить",
        "voice_id": "ru-RU-DmitryNeural",
        "provider": "edge-tts",
        "processing": "pitch -8Hz, rate +0% в исходнике; rubberband до 105 wpm; без atempo; без combining acute",
        "total_files": len(items),
        "items": items,
    }
    PROFILE.write_text(json.dumps(profile, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Готово: {len(items)}; профиль: {PROFILE}")


if __name__ == "__main__":
    main()
