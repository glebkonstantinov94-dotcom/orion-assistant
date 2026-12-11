#!/usr/bin/env python3
"""Догенерировать реплики конкурса 1 в утверждённом режиме 02.

Edge иногда отдаёт 1006/rate limit. Скрипт идёт по списку, делает паузы
и повторяет неудачные реплики. Уже готовые direct-файлы отмечаются в
`contest1-direct-done.json`, чтобы не генерировать их заново.
"""

import asyncio
import json
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from generate_contest1_voice import AUDIO, APP_VOICE, synth  # noqa: E402
from generate_dmitry_voice import ffprobe_duration, to_wav, trim_edges  # noqa: E402

SCRIPT = ROOT / "voiceover" / "script" / "contest1.json"
DONE = ROOT / "voiceover" / "approved-dmitry-raw" / "contest1-direct-done.json"
WORK = ROOT / "voiceover" / "approved-dmitry-raw" / "_work_contest1_direct_resume"


def load_done():
    if DONE.exists():
        try:
            return set(json.loads(DONE.read_text(encoding="utf-8")))
        except Exception:
            return set()
    return set()


def save_done(done):
    DONE.write_text(json.dumps(sorted(done), ensure_ascii=False, indent=2), encoding="utf-8")


def encode(clean: Path, mp3: Path):
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error", "-i", str(clean),
            "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "192k", str(mp3),
        ],
        check=True,
    )


def main():
    data = json.loads(SCRIPT.read_text(encoding="utf-8"))
    cues = data["script"]
    print("resume: старт, пауза 60 с для сброса rate limit…", flush=True)
    time.sleep(60)
    done = load_done()
    # c1_open_01/02 уже собраны direct-режимом.
    done |= {"c1_open_01", "c1_open_02"}
    save_done(done)

    for cue in cues:
        cid = cue["id"]
        text = cue["text"]
        if cid in done and (AUDIO / f"{cid}.mp3").exists():
            print(f"skip {cid}", flush=True)
            continue

        work = WORK / cid
        work.mkdir(parents=True, exist_ok=True)
        edge_mp3 = work / f"{cid}.edge.mp3"
        wav = work / f"{cid}.wav"
        clean = work / f"{cid}.clean.wav"

        for attempt in range(1, 31):
            try:
                print(f"{cid}: attempt {attempt}", flush=True)
                asyncio.run(synth(text, edge_mp3))
                to_wav(edge_mp3, wav)
                trim_edges(wav, clean)
                src_mp3 = AUDIO / f"{cid}.mp3"
                encode(clean, src_mp3)
                shutil.copy2(src_mp3, APP_VOICE / f"{cid}.mp3")
                done.add(cid)
                save_done(done)
                print(f"  ok {cid} {ffprobe_duration(src_mp3):.2f}s", flush=True)
                break
            except Exception as exc:
                wait = min(60, 8 + attempt * 4)
                print(f"  fail {cid}: {str(exc)[:90]} — sleep {wait}s", flush=True)
                time.sleep(wait)
        else:
            print(f"  GIVE UP {cid}", flush=True)

        time.sleep(2)

    print(f"done: {len(done)} / {len(cues)}", flush=True)


if __name__ == "__main__":
    main()
