#!/usr/bin/env python3
"""Генерация озвучки первого этапа через Piper.

Источник текста: 05_IT/voice_production/orion_tts.json (tts_text).
Голос: tsar-gory/tools/voices/ru_RU-ruslan-medium.onnx.
Результат: orion-assistant/server/public/voice/stage1/*.mp3 + manifest.json.
"""

import json
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TSAR = "/home/dablohlohlohfck/Work/tsar-gory"
TTS_JSON = "/home/dablohlohlohfck/Work/Царь 2.0/Черновик_сценарий_и_ТЗ_2026-12-10/05_IT/voice_production/orion_tts.json"
PIPER = os.path.join(TSAR, "tools", "piper", "piper")
MODEL = os.path.join(TSAR, "tools", "voices", "ru_RU-ruslan-medium.onnx")
OUT = os.path.join(ROOT, "server", "public", "voice", "stage1")

TEAM_NAMES = ["Пульсар", "Клинок", "Вега", "Арго", "Сириус", "Орион"]

os.makedirs(OUT, exist_ok=True)


def synth(text: str, out_mp3: str) -> int:
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        wav = tmp.name
    try:
        subprocess.run(
            [PIPER, "--model", MODEL, "--output_file", wav],
            input=text.encode("utf-8"),
            cwd=TSAR,
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        subprocess.run(
            [
                "ffmpeg", "-y", "-loglevel", "error",
                "-i", wav,
                "-ar", "44100", "-b:a", "128k",
                out_mp3,
            ],
            check=True,
        )
    finally:
        try:
            os.remove(wav)
        except OSError:
            pass
    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out_mp3],
        capture_output=True, text=True, check=True,
    )
    return int(float(probe.stdout.strip() or 0) * 1000)


def main():
    data = json.load(open(TTS_JSON, encoding="utf-8"))
    items = [x for x in data["script"] if x.get("stage") == 1]
    manifest = {"voice": "ru_RU-ruslan-medium", "stage": 1, "items": []}

    for item in items:
        cue = item["id"]
        text = item.get("tts_text") or item.get("text") or ""
        display = item.get("text") or text
        if "[N]" in text:
            for idx, name in enumerate(TEAM_NAMES, start=1):
                variant = re.sub(r"\[N\]", f"«{name}»", text)
                display_variant = re.sub(r"\[N\]", f"«{name}»", display)
                fname = f"{cue}_{idx}.mp3"
                path = os.path.join(OUT, fname)
                ms = synth(variant, path)
                manifest["items"].append(
                    {"id": f"{cue}_{idx}", "base": cue, "team": idx, "file": fname, "duration_ms": ms, "text": display_variant}
                )
                print(f"{fname:24} {ms/1000:6.2f}s")
        else:
            fname = f"{cue}.mp3"
            path = os.path.join(OUT, fname)
            ms = synth(text, path)
            manifest["items"].append(
                {"id": cue, "base": cue, "team": None, "file": fname, "duration_ms": ms, "text": display}
            )
            print(f"{fname:24} {ms/1000:6.2f}s")

    # Короткие таймерные фразы и «Время вышло»
    extra = {
        "time30": "Тридцать секунд.",
        "time10": "Десять секунд.",
        "timeup": "Время вышло.",
    }
    for cue, text in extra.items():
        fname = f"{cue}.mp3"
        ms = synth(text, os.path.join(OUT, fname))
        manifest["items"].append(
            {"id": cue, "base": cue, "team": None, "file": fname, "duration_ms": ms, "text": text}
        )
        print(f"{fname:24} {ms/1000:6.2f}s")

    json.dump(manifest, open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("items:", len(manifest["items"]))


if __name__ == "__main__":
    sys.exit(main())
