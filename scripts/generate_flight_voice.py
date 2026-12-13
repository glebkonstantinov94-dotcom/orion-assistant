#!/usr/bin/env python3
"""Озвучка полного банка Ориона.

Прямой Edge TTS Dmitry, pitch -8Hz, rate +0%, volume +0%.
Без atempo/rubberband и других time-stretch.
Можно перезапускать: готовые файлы пропускаются.

Запуск:
  uvx --with edge-tts python scripts/generate_flight_voice.py
  uvx --with edge-tts python scripts/generate_flight_voice.py --only op_01,jury_01
"""

import argparse
import asyncio
import json
import re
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

SCRIPT = ROOT / "voiceover" / "script" / "flight_bank.json"
OUT = ROOT / "voiceover" / "flight" / "audio"
DONE = ROOT / "voiceover" / "flight" / ".done.json"
PROFILE = ROOT / "voiceover" / "flight" / "profile.json"
MANIFEST = ROOT / "voiceover" / "flight" / "manifest.csv"
PLAYER = ROOT / "voiceover" / "flight" / "index.html"

VOICE = "ru-RU-DmitryNeural"
RATE = "+0%"
PITCH = "-8Hz"
VOLUME = "+0%"
WHISPER_VOLUME = "-12%"
PAUSE_AFTER_MAIN = 0.25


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


def encode(clean, mp3):
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error", "-i", str(clean),
            "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "192k",
            str(mp3),
        ],
        check=True,
    )


async def synth_once(text, dst, volume):
    import edge_tts

    communicate = edge_tts.Communicate(
        text, VOICE, rate=RATE, volume=volume, pitch=PITCH, max_retries=0
    )
    with dst.open("wb") as f:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])


def synth_retry(text, dst, volume, attempts=4):
    last = None
    waits = [15, 30, 45, 60]
    for attempt in range(1, attempts + 1):
        try:
            asyncio.run(synth_once(text, dst, volume))
            if dst.exists() and dst.stat().st_size > 1000:
                return
            raise RuntimeError("пустой аудиофайл")
        except Exception as exc:  # Edge иногда отдаёт ConnectionClosedBeforeAudio
            last = exc
            wait = waits[min(attempt - 1, len(waits) - 1)]
            print(f"    retry {attempt}: {str(exc)[:90]} — {wait}s", flush=True)
            if attempt < attempts:
                time.sleep(wait)
    raise RuntimeError(f"Edge TTS не сработал: {last}")


def split_sentences(text):
    parts = re.split(r"(?<=[.!?…])\s+", text.strip())
    return [p.strip() for p in parts if p.strip()]


def synth_to_mp3(text, dst, volume):
    """Синтез целиком; если Edge капризничает — по предложениям."""
    text = text.replace("\u0301", "").strip()
    parts = split_sentences(text)
    try:
        synth_retry(text, dst, volume, attempts=2)
        return
    except Exception as exc:
        if len(parts) <= 1:
            raise
        print(f"    дроблю на {len(parts)} частей: {str(exc)[:70]}", flush=True)

    work = dst.parent / f"_{dst.stem}_parts"
    work.mkdir(parents=True, exist_ok=True)
    wavs = []
    for i, part in enumerate(parts):
        edge = work / f"p{i:02d}.mp3"
        wav = work / f"p{i:02d}.wav"
        clean = work / f"p{i:02d}.clean.wav"
        synth_retry(part, edge, volume, attempts=3)
        to_wav(edge, wav)
        trim_edges(wav, clean)
        wavs.append(clean)
        if i < len(parts) - 1:
            sil = work / "pause.wav"
            if not sil.exists():
                make_silence(sil, 0.22)
            wavs.append(sil)
    combined = work / "combined.wav"
    concat_files(wavs, combined)
    encode(combined, dst)


def clean_wav(mp3, work, tag):
    wav = work / f"{tag}.wav"
    clean = work / f"{tag}.clean.wav"
    to_wav(mp3, wav)
    trim_edges(wav, clean)
    return clean


def build_cue(cue):
    cid = cue["id"]
    folder = cue["folder"]
    text = cue.get("text", "").strip()
    if not text:
        return None

    out_dir = OUT / folder
    out_dir.mkdir(parents=True, exist_ok=True)
    work = OUT / "_work" / cid
    work.mkdir(parents=True, exist_ok=True)

    if "[шёпот]" in text:
        main_text, whisper_text = [x.strip() for x in text.split("[шёпот]", 1)]
        main_edge = work / f"{cid}_main.edge.mp3"
        whisper_edge = work / f"{cid}_whisper.edge.mp3"
        print(f"    main + whisper", flush=True)
        synth_to_mp3(main_text, main_edge, VOLUME)
        time.sleep(2.0)
        synth_to_mp3(whisper_text, whisper_edge, WHISPER_VOLUME)

        main_clean = clean_wav(main_edge, work, f"{cid}_main")
        whisper_clean = clean_wav(whisper_edge, work, f"{cid}_whisper")
        encode(main_clean, out_dir / f"{cid}_main.mp3")
        encode(whisper_clean, out_dir / f"{cid}_whisper.mp3")

        sil = work / "pause.wav"
        if not sil.exists():
            make_silence(sil, PAUSE_AFTER_MAIN)
        combined = work / "combined.wav"
        concat_files([main_clean, sil, whisper_clean], combined)
        final = out_dir / f"{cid}.mp3"
        encode(combined, final)
    else:
        edge = work / f"{cid}.edge.mp3"
        synth_to_mp3(text, edge, VOLUME)
        clean = clean_wav(edge, work, cid)
        final = out_dir / f"{cid}.mp3"
        encode(clean, final)

    return {
        "id": cid,
        "folder": folder,
        "file": f"{folder}/{final.name}",
        "text": text,
        "duration_sec": round(ffprobe_duration(final), 2),
        "words": words(text),
        "whisper": "[шёпот]" in text,
    }


def write_profile(items):
    items = sorted(items, key=lambda x: x["id"])
    PROFILE.write_text(
        json.dumps(
            {
                "voice": VOICE,
                "pitch": PITCH,
                "rate": RATE,
                "processing": "прямой Edge, без time-stretch; хвост/начало обрезаны",
                "whisper": "отдельный файл, volume -12%",
                "total_files": len(items),
                "items": items,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )


def write_manifest(items):
    import csv

    by_id = {x["id"]: x for x in items}
    data = json.loads(SCRIPT.read_text(encoding="utf-8"))
    with MANIFEST.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["id", "folder", "file", "text", "duration_sec", "when", "approved"])
        for cue in data["script"]:
            cid = cue["id"]
            item = by_id.get(cid)
            dur = item["duration_sec"] if item else ""
            w.writerow([
                cid, cue["folder"], f"{cid}.mp3", cue["text"],
                dur, cue.get("when", ""), "true",
            ])


def esc(s):
    return (s or "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def write_player(items):
    by_id = {x["id"]: x for x in items}
    data = json.loads(SCRIPT.read_text(encoding="utf-8"))
    groups = {}
    for cue in data["script"]:
        groups.setdefault(cue["folder"], []).append(cue)

    rows = []
    for folder, cues in groups.items():
        rows.append(f'<h2>{esc(folder)}</h2>')
        for cue in cues:
            cid = cue["id"]
            item = by_id.get(cid)
            if not item:
                continue
            extra = ""
            if item.get("whisper"):
                main = f"audio/{folder}/{cid}_main.mp3"
                whis = f"audio/{folder}/{cid}_whisper.mp3"
                extra = (
                    f'<div class="split"><span>main</span>'
                    f'<audio controls preload="none" src="{esc(main)}"></audio>'
                    f'<span>whisper</span>'
                    f'<audio controls preload="none" src="{esc(whis)}"></audio></div>'
                )
            rows.append(
                f'<div class="cue"><div class="cid">{esc(cid)} · {item["duration_sec"]} с</div>'
                f'<div class="text">{esc(cue["text"])}</div>'
                f'<audio controls preload="none" src="audio/{folder}/{cid}.mp3"></audio>'
                f'{extra}</div>'
            )

    html = f"""<!doctype html><html lang="ru"><head><meta charset="utf-8">
<title>Орион · озвучка полного банка</title>
<style>
:root{{--bg:#03060d;--panel:#0c1626;--line:#26344d;--gold:#e8b85c;--cyan:#7ad8e8;--text:#eef3fb;--muted:#9aa8bf}}
*{{box-sizing:border-box}} body{{margin:0;background:radial-gradient(900px 600px at 70% 0%,#0c1b2f,#03060d 60%);color:var(--text);font:15px/1.5 "Noto Sans",Arial,sans-serif}}
.wrap{{max-width:1100px;margin:0 auto;padding:36px 24px 100px}}
h1{{font:700 34px/1.1 Montserrat,Arial;margin:0 0 8px}} h2{{font:700 22px/1.2 Montserrat,Arial;margin:34px 0 10px;color:var(--gold)}}
p{{color:var(--muted)}} .note{{border-left:3px solid var(--gold);background:rgba(232,184,92,.07);padding:12px 16px;border-radius:0 10px 10px 0;margin:16px 0;color:#d9e2f0}}
button{{background:var(--gold);color:#1a1205;border:0;border-radius:10px;padding:10px 16px;font:700 13px Montserrat,Arial;cursor:pointer}}
.cue{{background:linear-gradient(180deg,rgba(13,24,42,.95),rgba(7,14,27,.9));border:1px solid var(--line);border-radius:14px;padding:14px;margin:12px 0}}
.cid{{font:600 10px "Noto Sans Mono",monospace;letter-spacing:.12em;color:var(--cyan)}} .text{{margin:6px 0 10px;font-size:14px}}
audio{{width:100%;filter:invert(.92) hue-rotate(180deg)}} .split{{margin-top:8px;display:grid;grid-template-columns:60px 1fr;gap:8px;align-items:center}} .split span{{font:600 9px "Noto Sans Mono",monospace;color:var(--muted)}}
</style></head><body><div class="wrap">
<h1>Орион · озвучка</h1>
<p>Прямой Edge TTS Dmitry, pitch −8 Гц, rate +0%, без time-stretch. Файлы — в <code>voiceover/flight/audio</code>.</p>
<div class="note">Готово {len(items)} из {len(data["script"])}. Остальные догружаются в фоне — обновите страницу, чтобы увидеть новые реплики. Кнопка ниже играет всё, что уже готово, подряд.</div>
<button id="playall">Включить всё подряд</button>
{''.join(rows)}
<script>
const audios=[...document.querySelectorAll('audio')]; let i=0;
audios.forEach(a=>a.addEventListener('ended',()=>{{i++; if(i<audios.length) audios[i].play();}}));
document.getElementById('playall').onclick=()=>{{audios.forEach(a=>a.pause()); i=0; audios[0].play();}};
</script>
</div></body></html>"""
    PLAYER.write_text(html, encoding="utf-8")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", default="", help="ID через запятую; пусто = все")
    parser.add_argument("--force", action="store_true", help="переозвучить готовые")
    parser.add_argument("--player", action="store_true", help="только собрать плеер")
    args = parser.parse_args()

    data = json.loads(SCRIPT.read_text(encoding="utf-8"))
    cues = data["script"]
    if args.only:
        wanted = {x.strip() for x in args.only.split(",") if x.strip()}
        cues = [c for c in cues if c["id"] in wanted]
    if not cues:
        raise SystemExit("Не найдено ни одной реплики.")

    OUT.mkdir(parents=True, exist_ok=True)
    done = load_done()

    if not args.player:
        for cue in cues:
            cid = cue["id"]
            final = OUT / cue["folder"] / f"{cid}.mp3"
            if cid in done and final.exists() and not args.force:
                print(f"skip {cid}", flush=True)
                continue
            print(f"\n{cid} · {cue['folder']}", flush=True)
            try:
                item = build_cue(cue)
                if item:
                    done.add(cid)
                    save_done(done)
                    print(f"ok {cid} {item['duration_sec']:.2f}s", flush=True)
            except Exception as exc:
                print(f"GIVE UP {cid}: {str(exc)[:120]}", flush=True)
            time.sleep(2.5)

    # Собираем профиль по всем готовым файлам, а не только по текущему запуску.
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
    print(f"\nГотово: {len(items)} / {len(data['script'])}")
    print(f"Плеер: {PLAYER}")


if __name__ == "__main__":
    main()
