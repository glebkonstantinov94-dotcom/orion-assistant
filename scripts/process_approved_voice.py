#!/usr/bin/env python3
"""Обработка утверждённого голоса 04 Edge Host.

Берёт готовые WAV Edge TTS Dmitry из audio_package и прогоняет через
профиль 04: pitch 1.06, formant preserved, темп 112–114 слов/мин,
EQ 200 Гц +2.5, 3 кГц +5, deesser, компрессор, loudnorm −16 LUFS.

Результат: voiceover/approved/ (MP3 + profile.json + index.html).
"""

import json
import os
import re
import shutil
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IT = "/home/dablohlohlohfck/Work/Царь 2.0/Черновик_сценарий_и_ТЗ_2026-12-10/05_IT"
SRC = os.path.join(IT, "audio_package", "audio", "orion")
SCRIPT = os.path.join(IT, "orion_script.json")
TTS = os.path.join(IT, "voice_production", "orion_tts.json")
OUT = os.path.join(ROOT, "voiceover", "approved")
os.makedirs(os.path.join(OUT, "audio"), exist_ok=True)

script = json.load(open(SCRIPT, encoding="utf-8"))
tts = json.load(open(TTS, encoding="utf-8"))
text_by_id = {x["id"]: x.get("text", "") for x in tts["script"]}
block_by_id = {}
for b in script["blocks"]:
    for c in b.get("cues", []):
        block_by_id[c["id"]] = b.get("title", "")

WORDS_RE = re.compile(r"[\wА-Яа-яЁё-]+", re.UNICODE)


def words(text):
    return len(WORDS_RE.findall(text or ""))


def duration(path):
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
        capture_output=True, text=True, check=True,
    )
    return float(r.stdout.strip() or 0)


def base_id(cue):
    if cue in text_by_id:
        return cue
    m = re.match(r"^(.*?)(?:_v\d+|_\d+)$", cue)
    return m.group(1) if m and m.group(1) in text_by_id else cue


def process(wav, mp3, atempo):
    af = (
        "rubberband=pitch=1.06:formant=preserved,"
        f"atempo={atempo:.4f},"
        "highpass=f=80,"
        "equalizer=f=200:t=q:w=1:g=2.5,"
        "equalizer=f=3000:t=q:w=1.2:g=5,"
        "deesser=i=0.35,"
        "acompressor=threshold=-18dB:ratio=3:attack=10:release=120:makeup=2,"
        "loudnorm=I=-16:TP=-1.5:LRA=11"
    )
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-af", af, "-ar", "44100", "-b:a", "192k", mp3],
        check=True,
    )


def main():
    items = []
    for f in sorted(os.listdir(SRC)):
        if not f.endswith(".wav"):
            continue
        cue = f[:-4]
        bid = base_id(cue)
        text = text_by_id.get(bid, "")
        w = words(text)
        wav = os.path.join(SRC, f)
        orig_dur = duration(wav)
        wpm = (w / orig_dur * 60) if orig_dur else 0
        if w >= 6:
            target = 113.0
            atempo = max(0.90, min(1.60, target / max(wpm, 1)))
        else:
            atempo = 1.08
        mp3_name = f"{cue}.mp3"
        mp3 = os.path.join(OUT, "audio", mp3_name)
        process(wav, mp3, atempo)
        new_dur = duration(mp3)
        items.append({
            "id": cue,
            "base": bid,
            "block": block_by_id.get(bid, ""),
            "text": text,
            "words": w,
            "original_wpm": round(wpm, 1),
            "atempo": round(atempo, 3),
            "original_duration": round(orig_dur, 2),
            "processed_duration": round(new_dur, 2),
            "audio": f"audio/{mp3_name}",
            "original": f"../audio/dmitry/{f}",
        })
        print(f"{cue:18} words={w:3} {wpm:6.1f} wpm -> {atempo:.3f}  {new_dur:5.2f}s")

    unique_bases = len({x["base"] for x in items})
    profile = {
        "approved": "04_edge_host",
        "approved_at": "2026-12-11",
        "rating": "5/5",
        "voice_id": "ru-RU-DmitryNeural",
        "provider": "edge-tts",
        "processing": {
            "pitch": 1.06,
            "formant": "preserved",
            "target_wpm": 113,
            "eq": {"chest_200": 2.5, "presence_3000": 5.0},
            "deesser": 0.35,
            "compressor": {"threshold": "-18dB", "ratio": 3, "attack": 10, "release": 120, "makeup": 2},
            "loudnorm": {"I": -16, "TP": -1.5, "LRA": 11},
        },
        "available_files": len(items),
        "available_unique_cues": unique_bases,
        "total_cues": 299,
        "missing_unique_cues": 299 - unique_bases,
        "items": items,
    }
    json.dump(profile, open(os.path.join(OUT, "profile.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    sections = []
    current = None
    for x in items:
        if x["block"] != current:
            if current is not None:
                sections.append("</div>")
            current = x["block"]
            sections.append(f'<h2>{current or "Без блока"}</h2><div class="grid">')
        sections.append(f'''<div class="cue">
<div class="cid">{x["id"]} · {x["words"]} слов · {x["original_wpm"]} → 113 wpm</div>
<div class="text">{x["text"]}</div>
<div class="ab">
<div><div class="file">Dmitry (оригинал)</div><audio controls preload="none" src="{x["original"]}"></audio></div>
<div><div class="file">04 Edge Host (утверждён)</div><audio controls preload="none" src="{x["audio"]}"></audio></div>
</div></div>''')
    if current is not None:
        sections.append("</div>")

    html = f'''<!doctype html><html lang="ru"><head><meta charset="utf-8">
<title>Орион · утверждённый голос 04 Edge Host</title>
<style>
:root{{--bg:#03060d;--panel:#0c1626;--line:#26344d;--gold:#e8b85c;--cyan:#7ad8e8;--text:#eef3fb;--muted:#9aa8bf}}
*{{box-sizing:border-box}} body{{margin:0;background:radial-gradient(900px 600px at 70% 0%,#0c1b2f,#03060d 60%);color:var(--text);font:15px/1.5 "Noto Sans",Arial,sans-serif}}
.wrap{{max-width:1200px;margin:0 auto;padding:36px 24px 100px}}
h1{{font:700 36px/1.1 Montserrat,Arial;margin:0 0 8px}} h2{{font:700 22px/1.2 Montserrat,Arial;color:var(--gold);margin:34px 0 12px}}
p{{color:var(--muted)}} .note{{border-left:3px solid var(--gold);background:rgba(232,184,92,.07);padding:12px 16px;border-radius:0 10px 10px 0;margin:16px 0;color:#d9e2f0}}
.grid{{display:grid;grid-template-columns:1fr;gap:14px}} .cue{{background:linear-gradient(180deg,rgba(13,24,42,.95),rgba(7,14,27,.9));border:1px solid var(--line);border-radius:14px;padding:14px 16px}}
.cid{{font:600 10px "Noto Sans Mono",monospace;letter-spacing:.12em;color:var(--cyan)}} .text{{margin:6px 0 10px;font-size:14px}}
.ab{{display:grid;grid-template-columns:1fr 1fr;gap:12px}} @media(max-width:900px){{.ab{{grid-template-columns:1fr}}}}
.file{{font:600 9px "Noto Sans Mono",monospace;color:var(--muted);margin-bottom:4px}} audio{{width:100%;filter:invert(.92) hue-rotate(180deg)}}
</style></head><body><div class="wrap">
<h1>Утверждённый голос: 04 Edge Host</h1>
<p>Edge TTS Dmitry, обработанный под целевые параметры. Оценка заказчика: <b>5/5</b>.</p>
<div class="note">Обработано <b>{len(items)}</b> файлов ({unique_bases} уникальных реплик) из 299. Остальные {299 - unique_bases} уникальных реплик требуют доступа к Edge TTS (VPN/прокси/другая машина). Это контрольная партия из реального сценария — можно слушать и сравнивать с оригиналом.</div>
<p><b>Профиль:</b> pitch 1.06 · formant preserved · 112–114 слов/мин · EQ 200 Гц +2.5 дБ · 3 кГц +5 дБ · deesser 0.35 · компрессор 3:1 · −16 LUFS / −1.5 dBTP.</p>
{''.join(sections)}
</div></body></html>'''
    open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(html)

    readme = f"""# Утверждённый голос 04 Edge Host

- **Оценка:** 5/5.
- **База:** Edge TTS Dmitry (`ru-RU-DmitryNeural`).
- **Обработка:** pitch 1.06, formant preserved, темп 112–114 слов/мин,
  EQ 200 Гц +2.5 дБ, 3 кГц +5 дБ, deesser 0.35, компрессор 3:1,
  loudnorm −16 LUFS / −1.5 dBTP.
- **Готово:** {len(items)} файлов ({unique_bases} уникальных реплик) из 299
  (пролог/открытие и этап 1).
- **Не хватает:** {299 - unique_bases} уникальных реплик.

## Что внутри

- `index.html` — A/B плеер: оригинал Dmitry и обработанный 04 Edge Host.
- `audio/` — обработанные MP3.
- `profile.json` — настройки и список реплик.

## Что дальше

1. Прослушать контрольную партию.
2. Получить доступ к Edge TTS для остальных 253 реплик.
3. Сгенерировать все 299, обработать этим же профилем.
4. После приёмки — интеграция в приложение.
"""
    open(os.path.join(OUT, "README.md"), "w", encoding="utf-8").write(readme)
    print("done", len(items))


if __name__ == "__main__":
    main()
