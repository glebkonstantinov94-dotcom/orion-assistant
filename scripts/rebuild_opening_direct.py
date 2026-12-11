#!/usr/bin/env python3
"""Пересобрать открытие конкурса 1 напрямую в Edge, без time-stretch.

Для каждой реплики подбирается rate, чтобы темп был около 105 слов/мин.
Это убирает резину/резонанс, который давал rubberband/atempo на медленных
коэффициентах.
"""

import asyncio
import json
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
OUTDIR = ROOT / "voiceover" / "approved-dmitry-raw" / "_opening_direct"
VOICE = "ru-RU-DmitryNeural"
PITCH = "-8Hz"
OPENING = [f"c1_open_{i:02d}" for i in range(1, 8)]


async def synth_rate(text, rate, dst):
    import edge_tts
    c = edge_tts.Communicate(text, VOICE, rate=rate, volume="+0%", pitch=PITCH)
    with dst.open("wb") as f:
        async for chunk in c.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])


def encode(clean, mp3):
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error", "-i", str(clean),
        "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "192k", str(mp3),
    ], check=True)


def main():
    data = json.loads(SCRIPT.read_text(encoding="utf-8"))
    by_id = {c["id"]: c for c in data["script"]}
    OUTDIR.mkdir(parents=True, exist_ok=True)
    items = []
    for cid in OPENING:
        text = by_id[cid]["text"]
        part = WORK / cid / "part_00.clean.wav"
        raw = ffprobe_duration(part)
        w = words(text)
        raw_wpm = w / raw * 60
        rate_pct = round((105 / raw_wpm - 1) * 100)
        rate_pct = max(-22, min(25, rate_pct))
        rate = f"{rate_pct:+d}%"
        print(f"{cid}: raw={raw_wpm:.1f} rate={rate}", flush=True)
        edge_mp3 = OUTDIR / f"{cid}.edge.mp3"
        wav = OUTDIR / f"{cid}.wav"
        clean = OUTDIR / f"{cid}.clean.wav"
        ok = False
        for attempt in range(1, 11):
            try:
                asyncio.run(synth_rate(text, rate, edge_mp3))
                if edge_mp3.stat().st_size < 1000:
                    raise RuntimeError("пустой файл")
                to_wav(edge_mp3, wav)
                trim_edges(wav, clean)
                encode(clean, AUDIO / f"{cid}.mp3")
                subprocess.run(["cp", str(AUDIO / f"{cid}.mp3"), str(APP / f"{cid}.mp3")], check=True)
                dur = ffprobe_duration(AUDIO / f"{cid}.mp3")
                items.append({"id": cid, "rate": rate, "duration": round(dur, 2), "wpm": round(w / dur * 60, 1)})
                print(f"  ok {dur:.2f}s {w/dur*60:.1f}wpm", flush=True)
                ok = True
                break
            except Exception as e:
                wait = min(45, 8 + attempt * 5)
                print(f"  fail {str(e)[:80]} — {wait}s", flush=True)
                time.sleep(wait)
        if not ok:
            print(f"  GIVE UP {cid}", flush=True)
        time.sleep(4)
    (OUTDIR / "profile.json").write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
    print("done", len(items), flush=True)


if __name__ == "__main__":
    main()
