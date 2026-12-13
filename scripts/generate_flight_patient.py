#!/usr/bin/env python3
"""Терпеливая догрузка озвучки Ориона.

Edge часто отдаёт ConnectionClosedBeforeAudio для голоса Dmitry.
Скрипт не долбит сервис: одна попытка, пауза, при серии ошибок —
длинный отдых. Готовые файлы не перезаписывает.

Запуск:
  uvx --with edge-tts python scripts/generate_flight_patient.py --initial-wait 300
"""

import argparse
import asyncio
import json
import time
from pathlib import Path
import sys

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
from generate_flight_voice import (  # noqa: E402
    DONE,
    OUT,
    PAUSE_AFTER_MAIN,
    SCRIPT,
    VOLUME,
    WHISPER_VOLUME,
    encode,
    split_sentences,
    synth_once,
    write_manifest,
    write_player,
    write_profile,
)


def load_done():
    if DONE.exists():
        try:
            return set(json.loads(DONE.read_text(encoding="utf-8")))
        except Exception:
            return set()
    return set()


def save_done(done):
    DONE.write_text(
        json.dumps(sorted(done), ensure_ascii=False, indent=2), encoding="utf-8"
    )


def synth_whole(text, dst, volume):
    text = text.replace("\u0301", "").strip()
    try:
        asyncio.run(synth_once(text, dst, volume))
        return dst.exists() and dst.stat().st_size > 1000
    except Exception as exc:
        print(f"      fail: {str(exc)[:90]}", flush=True)
        return False


def synth_text(text, dst, volume, work, tag):
    """Одна попытка целиком; если не вышло — по предложениям."""
    if synth_whole(text, dst, volume):
        return True
    parts = split_sentences(text)
    if len(parts) <= 1:
        return False
    print(f"      дроблю на {len(parts)} частей", flush=True)
    wavs = []
    for i, part in enumerate(parts):
        edge = work / f"{tag}_p{i:02d}.mp3"
        if not synth_whole(part, edge, volume):
            return False
        wav = work / f"{tag}_p{i:02d}.wav"
        clean = work / f"{tag}_p{i:02d}.clean.wav"
        to_wav(edge, wav)
        trim_edges(wav, clean)
        wavs.append(clean)
        if i < len(parts) - 1:
            sil = work / f"{tag}_pause.wav"
            if not sil.exists():
                make_silence(sil, 0.22)
            wavs.append(sil)
        time.sleep(2.5)
    combined = work / f"{tag}_combined.wav"
    concat_files(wavs, combined)
    encode(combined, dst)
    return True


def build_cue(cue):
    cid = cue["id"]
    folder = cue["folder"]
    text = cue.get("text", "").strip()
    out_dir = OUT / folder
    out_dir.mkdir(parents=True, exist_ok=True)
    final = out_dir / f"{cid}.mp3"
    if final.exists():
        return True
    work = OUT / "_work" / cid
    work.mkdir(parents=True, exist_ok=True)

    if "[шёпот]" in text:
        main_text, whisper_text = [x.strip() for x in text.split("[шёпот]", 1)]
        main_edge = work / f"{cid}_main.edge.mp3"
        whisper_edge = work / f"{cid}_whisper.edge.mp3"
        if not synth_text(main_text, main_edge, VOLUME, work, f"{cid}_main"):
            return False
        time.sleep(3)
        if not synth_text(whisper_text, whisper_edge, WHISPER_VOLUME, work, f"{cid}_whisper"):
            return False

        main_clean = work / f"{cid}_main.clean.wav"
        whisper_clean = work / f"{cid}_whisper.clean.wav"
        to_wav(main_edge, work / f"{cid}_main.wav")
        to_wav(whisper_edge, work / f"{cid}_whisper.wav")
        trim_edges(work / f"{cid}_main.wav", main_clean)
        trim_edges(work / f"{cid}_whisper.wav", whisper_clean)
        encode(main_clean, OUT / folder / f"{cid}_main.mp3")
        encode(whisper_clean, OUT / folder / f"{cid}_whisper.mp3")

        sil = work / "pause.wav"
        if not sil.exists():
            make_silence(sil, PAUSE_AFTER_MAIN)
        combined = work / "combined.wav"
        concat_files([main_clean, sil, whisper_clean], combined)
        encode(combined, final)
    else:
        edge = work / f"{cid}.edge.mp3"
        if not synth_text(text, edge, VOLUME, work, cid):
            return False
        wav = work / f"{cid}.wav"
        clean = work / f"{cid}.clean.wav"
        to_wav(edge, wav)
        trim_edges(wav, clean)
        encode(clean, final)
    return True


def refresh(data):
    items = []
    for cue in data["script"]:
        final = OUT / cue["folder"] / f"{cue['id']}.mp3"
        if not final.exists():
            continue
        items.append({
            "id": cue["id"],
            "folder": cue["folder"],
            "file": f"{cue['folder']}/{final.name}",
            "text": cue["text"],
            "duration_sec": round(ffprobe_duration(final), 2),
            "words": words(cue["text"]),
            "whisper": "[шёпот]" in cue["text"],
        })
    write_profile(items)
    write_manifest(items)
    write_player(items)
    return len(items)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--initial-wait", type=int, default=300)
    parser.add_argument("--delay", type=int, default=18)
    parser.add_argument("--fail-delay", type=int, default=60)
    parser.add_argument("--cooldown", type=int, default=300)
    parser.add_argument("--max-fails", type=int, default=3)
    parser.add_argument("--passes", type=int, default=20)
    parser.add_argument("--only", default="", help="ID через запятую; пусто = все")
    args = parser.parse_args()

    data = json.loads(SCRIPT.read_text(encoding="utf-8"))
    if args.only:
        wanted = {x.strip() for x in args.only.split(",") if x.strip()}
        data["script"] = [c for c in data["script"] if c["id"] in wanted]
    OUT.mkdir(parents=True, exist_ok=True)
    done = load_done()

    if args.initial_wait:
        print(f"initial wait {args.initial_wait}s", flush=True)
        time.sleep(args.initial_wait)

    for pass_no in range(1, args.passes + 1):
        pending = [
            c for c in data["script"]
            if not (OUT / c["folder"] / f"{c['id']}.mp3").exists()
        ]
        if not pending:
            break
        print(f"\n=== pass {pass_no}: pending {len(pending)} ===", flush=True)
        fails = 0
        for cue in pending:
            cid = cue["id"]
            final = OUT / cue["folder"] / f"{cid}.mp3"
            if final.exists():
                continue
            print(f"\n{cid} · {cue['folder']}", flush=True)
            try:
                ok = build_cue(cue)
            except Exception as exc:
                print(f"  error: {str(exc)[:120]}", flush=True)
                ok = False
            if ok:
                done.add(cid)
                save_done(done)
                total = refresh(data)
                print(f"  ok {cid} · всего {total}", flush=True)
                fails = 0
                time.sleep(args.delay)
            else:
                fails += 1
                print(f"  skip {cid} · серия {fails}/{args.max_fails}", flush=True)
                if fails >= args.max_fails:
                    print(f"  cooldown {args.cooldown}s", flush=True)
                    time.sleep(args.cooldown)
                    fails = 0
                    break
                time.sleep(args.fail_delay)
        time.sleep(5)

    total = refresh(data)
    print(f"\nГотово: {total} / {len(data['script'])}", flush=True)


if __name__ == "__main__":
    main()
