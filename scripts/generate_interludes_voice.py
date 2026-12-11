#!/usr/bin/env python3
"""Озвучка дополнительных реплик, анекдотов и фактов.

Прямой Edge Dmitry, +0%, pitch -8Hz, без time-stretch.
Можно перезапускать: готовые реплики пропускаются.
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
    concat_files,
    ffprobe_duration,
    make_silence,
    to_wav,
    trim_edges,
    words,
)

SCRIPT = ROOT / "voiceover" / "script" / "interludes.json"
OUT = ROOT / "voiceover" / "approved-dmitry-raw" / "interludes"
APP = ROOT / "server" / "public" / "voice" / "interludes"
DONE = ROOT / "voiceover" / "approved-dmitry-raw" / ".interludes-done.json"
PROFILE = ROOT / "voiceover" / "approved-dmitry-raw" / "interludes-profile.json"
VOICE = "ru-RU-DmitryNeural"
RATE = "+0%"
PITCH = "-8Hz"
PAUSE_JOBS = {
    "joke_11": (
        "На олимпиаде по патфизиологии шпаргалку можно.",
        "Нельзя только объяснить, почему у вас дрожат руки, когда вы её достаёте.",
        0.8,
    ),
}


def load_done():
    if DONE.exists():
        try:
            return set(json.loads(DONE.read_text(encoding="utf-8")))
        except Exception:
            return set()
    return set()


def save_done(done):
    DONE.write_text(json.dumps(sorted(done), ensure_ascii=False, indent=2), encoding="utf-8")


async def synth(text, dst):
    import edge_tts
    c = edge_tts.Communicate(text, VOICE, rate=RATE, volume="+0%", pitch=PITCH)
    with dst.open("wb") as f:
        async for chunk in c.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])


def build_pause(cid, work):
    a, b, pause = PAUSE_JOBS[cid]
    files = []
    for i, text in enumerate((a, b)):
        mp3 = work / f"part{i}.edge.mp3"
        wav = work / f"part{i}.wav"
        clean = work / f"part{i}.clean.wav"
        asyncio.run(synth(text, mp3))
        to_wav(mp3, wav)
        trim_edges(wav, clean)
        files.append(clean)
    sil = work / "pause.wav"
    make_silence(sil, pause)
    combined = work / "combined.wav"
    concat_files([files[0], sil, files[1]], combined)
    encode(combined, OUT / f"{cid}.mp3")
    shutil.copy2(OUT / f"{cid}.mp3", APP / f"{cid}.mp3")
    return ffprobe_duration(OUT / f"{cid}.mp3")


def encode(clean, mp3):
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error", "-i", str(clean),
        "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "192k", str(mp3),
    ], check=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", nargs="*", default=None)
    parser.add_argument("--all", action="store_true")
    args = parser.parse_args()
    data = json.loads(SCRIPT.read_text(encoding="utf-8"))
    cues = [c for c in data["script"] if c.get("approved", True)] if not args.all else data["script"]
    if args.only:
        wanted = set(args.only)
        cues = [c for c in cues if c["id"] in wanted]
    OUT.mkdir(parents=True, exist_ok=True)
    APP.mkdir(parents=True, exist_ok=True)
    done = load_done()
    for cue in cues:
        cid = cue["id"]
        text = cue["text"]
        if cid in done and (APP / f"{cid}.mp3").exists():
            print(f"skip {cid}", flush=True)
            continue
        work = OUT / "_work" / cid
        work.mkdir(parents=True, exist_ok=True)
        edge_mp3 = work / f"{cid}.edge.mp3"
        wav = work / f"{cid}.wav"
        clean = work / f"{cid}.clean.wav"
        ok = False
        for attempt in range(1, 11):
            try:
                if cid in PAUSE_JOBS:
                    dur = build_pause(cid, work)
                else:
                    asyncio.run(synth(text, edge_mp3))
                    if edge_mp3.stat().st_size < 1000:
                        raise RuntimeError("пустой файл")
                    to_wav(edge_mp3, wav)
                    trim_edges(wav, clean)
                    encode(clean, OUT / f"{cid}.mp3")
                    shutil.copy2(OUT / f"{cid}.mp3", APP / f"{cid}.mp3")
                    dur = ffprobe_duration(OUT / f"{cid}.mp3")
                done.add(cid)
                save_done(done)
                print(f"ok {cid} {dur:.2f}s", flush=True)
                ok = True
                break
            except Exception as e:
                wait = min(60, 8 + attempt * 5)
                print(f"fail {cid}: {str(e)[:80]} — {wait}s", flush=True)
                time.sleep(wait)
        if not ok:
            print(f"GIVE UP {cid}", flush=True)
        time.sleep(1.5)

    items = []
    for cue in cues:
        cid = cue["id"]
        p = OUT / f"{cid}.mp3"
        if p.exists():
            dur = ffprobe_duration(p)
            items.append({"id": cid, "text": cue["text"], "duration": round(dur, 2),
                          "words": words(cue["text"]), "wpm": round(words(cue["text"]) / dur * 60, 1) if dur else 0})
    PROFILE.write_text(json.dumps({
        "voice_id": VOICE, "provider": "edge-tts",
        "processing": "прямой Edge +0%, pitch -8Hz, без time-stretch",
        "total_files": len(items), "items": items,
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"done {len(done)} / {len(cues)}", flush=True)


if __name__ == "__main__":
    main()
