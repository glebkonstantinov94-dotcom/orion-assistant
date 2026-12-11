#!/usr/bin/env python3
"""Утверждённый голос: Edge TTS Dmitry, вариант 02.

Генерирует этап 1 «от входа в зал»: пролог, открытие, правила, перехват,
все 8 карточек, подсказки, раскрытия, ставку и итоги. Без меток ударения,
pitch -8 Гц, целевой темп 105 слов/мин. Без тембровой обработки.

Запуск:
  uvx --with edge-tts python scripts/generate_raw_stage1.py
  uvx --with edge-tts python scripts/generate_raw_stage1.py --force
"""

import argparse
import asyncio
import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from generate_dmitry_voice import (  # noqa: E402
    IT, TTS, VOICE, SR,
    concat_files, ffprobe_duration, make_silence, split_long_pauses,
    stretch, to_wav, trim_edges, words,
)

OUT = ROOT / "voiceover" / "approved-dmitry-raw"
RATE = "+0%"
PITCH = "-8Hz"
TARGET_WPM = 105.0
AUDIO = OUT / "audio"
APP_VOICE = ROOT / "server" / "public" / "voice" / "stage1"
TEAMS = ["ПУЛЬСАР", "КЛИНОК", "ВЕГА", "АРГО", "СИРИУС", "ОРИОН"]


def run(cmd, **kwargs):
    subprocess.run(cmd, check=True, **kwargs)


async def synth(text, dst, retries=3):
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
            await asyncio.sleep(1.5 * attempt)


def id_for_variant(base_id, n):
    return f"{base_id}_{n}"


async def build(cue_id, text, work, force=False):
    mp3 = AUDIO / f"{cue_id}.mp3"
    if mp3.exists() and not force:
        return False, ffprobe_duration(mp3)

    work.mkdir(parents=True, exist_ok=True)
    parts = split_long_pauses(text, cue_id)
    files = []
    pauses = []
    for i, (part_text, pause_after) in enumerate(parts):
        part_mp3 = work / f"part_{i:02d}.mp3"
        part_wav = work / f"part_{i:02d}.wav"
        clean = work / f"part_{i:02d}.clean.wav"
        print(f"  {cue_id}: {i + 1}/{len(parts)} · {part_text[:60]}")
        await synth(part_text, part_mp3)
        to_wav(part_mp3, part_wav)
        trim_edges(part_wav, clean)
        files.append(clean)
        pauses.append(pause_after)

    # Темп: целимся в 105 слов/мин, паузы не растягиваем.
    speech_dur = sum(ffprobe_duration(f) for f in files)
    raw_wpm = (words(text) / speech_dur * 60) if speech_dur else 0
    atempo = (TARGET_WPM / raw_wpm) if (raw_wpm and words(text) >= 6) else 1.0
    atempo = max(0.80, min(1.25, atempo))

    concat_list = []
    for i, f in enumerate(files):
        stretched = work / f"part_{i:02d}.st.wav"
        stretch(f, stretched, atempo)
        concat_list.append(stretched)
        if i < len(pauses) and pauses[i]:
            sil = work / f"sil_{i:02d}.wav"
            make_silence(sil, pauses[i])
            concat_list.append(sil)

    raw = work / f"{cue_id}.raw.wav"
    concat_files(concat_list, raw)
    # Исходник: без pitch/EQ/компрессора, только формат для приложения.
    run([
        "ffmpeg", "-y", "-loglevel", "error", "-i", str(raw),
        "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "192k", str(mp3),
    ])
    return True, ffprobe_duration(mp3)


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--no-copy", action="store_true")
    args = parser.parse_args()

    try:
        import edge_tts  # noqa: F401
    except ImportError:
        print("Запустите через: uvx --with edge-tts python scripts/generate_raw_stage1.py", file=sys.stderr)
        raise SystemExit(2)

    data = json.loads(TTS.read_text(encoding="utf-8"))
    cues = [c for c in data["script"] if c.get("stage") in (0, 1)]
    by_id = {c["id"]: c for c in cues}

    # В прологе не читаем шесть placeholder-приветствий: есть s_0_26.
    # Базовые реплики с [N] не нужны — вместо них варианты по экипажам.
    skip = {f"s_0_{n:02d}" for n in range(20, 26)}
    skip |= {"s_1_17", "s_1_25", "s_1_26", "s_1_51"}
    selected = [c for c in cues if c["id"] not in skip]

    # Варианты с именем экипажа.
    variants = []
    for base in ("s_1_17", "s_1_25", "s_1_26", "s_1_51"):
        src = by_id.get(base)
        if not src:
            continue
        for n, team in enumerate(TEAMS, 1):
            text = src["text"].replace("[N]", f"«{team}»")
            variants.append((id_for_variant(base, n), text))

    OUT.mkdir(parents=True, exist_ok=True)
    AUDIO.mkdir(parents=True, exist_ok=True)
    work_root = OUT / "_work"

    items = []
    for cue in selected:
        cue_id = cue["id"]
        text = cue["text"]
        created, dur = await build(cue_id, text, work_root / cue_id, force=args.force)
        items.append({
            "id": cue_id,
            "text": text,
            "duration": round(dur, 2),
            "words": words(text),
            "wpm": round(words(text) / dur * 60, 1) if dur else 0,
            "created": created,
        })
        print(f"  → {cue_id} {dur:.2f} с")

    for cue_id, text in variants:
        created, dur = await build(cue_id, text, work_root / cue_id, force=args.force)
        items.append({
            "id": cue_id,
            "text": text,
            "duration": round(dur, 2),
            "words": words(text),
            "wpm": round(words(text) / dur * 60, 1) if dur else 0,
            "created": created,
        })
        print(f"  → {cue_id} {dur:.2f} с")

    profile = {
        "approved": "dmitry_02_no_marks",
        "approved_at": "2026-12-11",
        "rating": "утверждён организатором (вариант 02)",
        "voice_id": VOICE,
        "provider": "edge-tts",
        "processing": "без тембровой обработки; target 105 wpm, pitch -8Hz; без меток ударения",
        "total_files": len(items),
        "items": items,
    }
    (OUT / "profile.json").write_text(
        json.dumps(profile, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    # Копия в приложение.
    if not args.no_copy:
        APP_VOICE.mkdir(parents=True, exist_ok=True)
        for item in items:
            shutil.copy2(AUDIO / f"{item['id']}.mp3", APP_VOICE / f"{item['id']}.mp3")
        print(f"Скопировано в {APP_VOICE}")

    print(f"Готово: {len(items)} файлов в {AUDIO}")


if __name__ == "__main__":
    asyncio.run(main())
