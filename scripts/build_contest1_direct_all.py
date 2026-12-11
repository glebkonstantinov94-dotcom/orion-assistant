#!/usr/bin/env python3
"""Собрать все 19 реплик конкурса 1 напрямую в Edge, без time-stretch.

Скрипт умеет переживать rate limit: повторяет реплику с паузами и
продолжает с места остановки (файл `.direct-done.json`).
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

from generate_dmitry_voice import ffprobe_duration, to_wav, trim_edges, words  # noqa: E402

SCRIPT = ROOT / "voiceover" / "script" / "contest1.json"
WORK = ROOT / "voiceover" / "approved-dmitry-raw" / "_work_contest1"
AUDIO = ROOT / "voiceover" / "approved-dmitry-raw" / "audio"
APP = ROOT / "server" / "public" / "voice" / "stage1"
WORKDIR = ROOT / "voiceover" / "approved-dmitry-raw" / "_work_direct_all"
DONE = ROOT / "voiceover" / "approved-dmitry-raw" / ".direct-done.json"
VOICE = "ru-RU-DmitryNeural"
PITCH = "-8Hz"


def load_done():
    if DONE.exists():
        try:
            return set(json.loads(DONE.read_text(encoding="utf-8")))
        except Exception:
            return set()
    return set()


def save_done(done):
    DONE.write_text(json.dumps(sorted(done), ensure_ascii=False, indent=2), encoding="utf-8")


async def synth(text, rate, dst, connector):
    import edge_tts
    c = edge_tts.Communicate(
        text, VOICE, rate=rate, volume="+0%", pitch=PITCH, connector=connector
    )
    with dst.open("wb") as f:
        async for chunk in c.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])


def encode(clean, mp3):
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error", "-i", str(clean),
        "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "192k", str(mp3),
    ], check=True)


async def run():
    import aiohttp
    import socket

    data = json.loads(SCRIPT.read_text(encoding="utf-8"))
    WORKDIR.mkdir(parents=True, exist_ok=True)
    done = load_done()
    connector = aiohttp.TCPConnector(family=socket.AF_INET)
    items = []
    try:
        for cue in data["script"]:
            cid = cue["id"]
            text = cue["text"]
            if cid in done and (APP / f"{cid}.mp3").exists():
                print(f"skip {cid}", flush=True)
                continue
            part = WORK / cid / "part_00.clean.wav"
            raw = ffprobe_duration(part)
            w = words(text)
            raw_wpm = w / raw * 60 if raw else 0
            if w >= 6 and raw_wpm:
                rate_pct = round((105 / raw_wpm - 1) * 100)
                rate_pct = max(-22, min(25, rate_pct))
            else:
                rate_pct = 0
            rate = f"{rate_pct:+d}%"
            work = WORKDIR / cid
            work.mkdir(parents=True, exist_ok=True)
            edge_mp3 = work / f"{cid}.edge.mp3"
            wav = work / f"{cid}.wav"
            clean = work / f"{cid}.clean.wav"
            print(f"{cid}: raw={raw_wpm:.1f} rate={rate}", flush=True)
            ok = False
            for attempt in range(1, 21):
                try:
                    await synth(text, rate, edge_mp3, connector)
                    if edge_mp3.stat().st_size < 1000:
                        raise RuntimeError("пустой файл")
                    to_wav(edge_mp3, wav)
                    trim_edges(wav, clean)
                    encode(clean, AUDIO / f"{cid}.mp3")
                    shutil.copy2(AUDIO / f"{cid}.mp3", APP / f"{cid}.mp3")
                    dur = ffprobe_duration(AUDIO / f"{cid}.mp3")
                    items.append({"id": cid, "rate": rate, "duration": round(dur, 2), "wpm": round(w / dur * 60, 1)})
                    done.add(cid)
                    save_done(done)
                    print(f"  ok {dur:.2f}s {w/dur*60:.1f}wpm", flush=True)
                    ok = True
                    break
                except Exception as e:
                    wait = min(70, 10 + attempt * 6)
                    print(f"  fail {str(e)[:80]} — {wait}s", flush=True)
                    await asyncio.sleep(wait)
            if not ok:
                print(f"  GIVE UP {cid}", flush=True)
            await asyncio.sleep(3)
    finally:
        await connector.close()
    (WORKDIR / "profile.json").write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"done {len(done)} / {len(data['script'])}", flush=True)


if __name__ == "__main__":
    asyncio.run(run())
