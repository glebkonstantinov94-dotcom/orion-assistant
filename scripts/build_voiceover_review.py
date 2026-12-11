#!/usr/bin/env python3
"""Сборка папки voiceover/ для прослушивания и утверждения озвучки.

Не интегрирует ничего в рабочую программу.
Берёт полный сценарий (299 реплик), существующие WAV Edge TTS Dmitry
и черновые Piper-файлы для сравнения.
"""

import json
import os
import re
import shutil
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IT = "/home/dablohlohlohfck/Work/Царь 2.0/Черновик_сценарий_и_ТЗ_2026-12-10/05_IT"
AUDIO = os.path.join(IT, "audio_package", "audio", "orion")
SCRIPT = os.path.join(IT, "orion_script.json")
TTS = os.path.join(IT, "voice_production", "orion_tts.json")
VOICE_SAMPLES = os.path.join(IT, "voice_production", "voice_samples")

OUT = os.path.join(ROOT, "voiceover")
RAW = os.path.join(OUT, "approved-dmitry-raw", "audio")
os.makedirs(os.path.join(OUT, "script"), exist_ok=True)
os.makedirs(os.path.join(OUT, "audio", "dmitry"), exist_ok=True)
os.makedirs(os.path.join(OUT, "audio", "piper-ruslan"), exist_ok=True)
os.makedirs(os.path.join(OUT, "samples"), exist_ok=True)

script = json.load(open(SCRIPT, encoding="utf-8"))
tts = json.load(open(TTS, encoding="utf-8"))
tts_by_id = {x["id"]: x for x in tts["script"]}

# block by cue
block_by_cue = {}
for b in script["blocks"]:
    for c in b.get("cues", []):
        block_by_cue[c["id"]] = {
            "block_id": b.get("id"),
            "block_title": b.get("title"),
            "stage": b.get("stage"),
        }

# existing Dmitry files
wavs = sorted(f for f in os.listdir(AUDIO) if f.endswith(".wav"))
raw_by_id = {}
if os.path.isdir(RAW):
    raw_by_id = {f[:-4]: f for f in os.listdir(RAW) if f.endswith(".mp3")}
for f in wavs:
    shutil.copy2(os.path.join(AUDIO, f), os.path.join(OUT, "audio", "dmitry", f))

# current Piper samples for comparison
for f in ["s_1_00.mp3", "s_1_01.mp3"]:
    src = os.path.join(ROOT, "server", "public", "voice", "stage1", f)
    if os.path.exists(src):
        shutil.copy2(src, os.path.join(OUT, "audio", "piper-ruslan", f))

# map existing audio to cue base
def base_of(cue_id):
    if cue_id in tts_by_id:
        return cue_id
    m = re.match(r"^(.*?)(?:_v\d+|_\d+)$", cue_id)
    return m.group(1) if m and m.group(1) in tts_by_id else cue_id

audio_by_base = defaultdict(list)
for f in wavs:
    cid = f[:-4]
    audio_by_base[base_of(cid)].append(f)

items = []
for x in tts["script"]:
    cid = x["id"]
    info = block_by_cue.get(cid, {})
    raw_files = (
        [raw_by_id[cid]]
        if cid in raw_by_id
        else [f for k, f in raw_by_id.items() if base_of(k) == cid]
    )
    files = raw_files or audio_by_base.get(cid, [])
    items.append({
        "id": cid,
        "stage": x.get("stage"),
        "block_id": info.get("block_id"),
        "block_title": info.get("block_title"),
        "text": x.get("text", ""),
        "tts_text": x.get("tts_text", ""),
        "files": files,
        "raw": bool(raw_files),
        "has_audio": bool(files),
    })

# add variant-only cue ids that are not in tts (e.g. s_1_17_v1) as extras
known = {x["id"] for x in tts["script"]}
extras = []
for cid, files in audio_by_base.items():
    if cid not in known:
        extras.append({"id": cid, "files": files})
for cid, f in raw_by_id.items():
    if cid not in known and not any(e["id"] == cid for e in extras):
        extras.append({"id": cid, "files": [f], "raw": True})

by_stage = Counter(x["stage"] for x in items if x["has_audio"])
total_by_stage = Counter(x["stage"] for x in items)
missing = [x["id"] for x in items if not x["has_audio"]]

manifest = {
    "voice_id": "ru-RU-DmitryNeural",
    "provider": "edge-tts",
    "draft_voice": "piper ru_RU-ruslan-medium",
    "total_cues": len(items),
    "present_cues": len([x for x in items if x["has_audio"]]),
    "missing_cues": len(missing),
    "by_stage_present": {str(k): by_stage[k] for k in sorted(by_stage)},
    "by_stage_total": {str(k): total_by_stage[k] for k in sorted(total_by_stage)},
    "missing": missing,
    "notes": "Утверждён исходник Edge TTS Dmitry (approved-dmitry-raw). Piper Ruslan — архив.",
}
json.dump(manifest, open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
json.dump({"items": items, "extras": extras}, open(os.path.join(OUT, "script", "voiceover.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)

# markdown script
md = ["# Полный сценарий озвучки", "", f"Всего реплик: {len(items)}. Готово аудио: {manifest['present_cues']}.", ""]
last_block = None
for x in items:
    if x["block_title"] != last_block:
        last_block = x["block_title"]
        md.append(f"\n## {last_block or 'Без блока'}\n")
    mark = "✅" if x["has_audio"] else "❌"
    md.append(f"- {mark} **{x['id']}** — {x['text']}")
open(os.path.join(OUT, "script", "voiceover.md"), "w", encoding="utf-8").write("\n".join(md))

# HTML player
def esc(s):
    return (s or "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

def audio_tag(path):
    return f'<audio controls preload="none" src="{esc(path)}"></audio>'

sections = []
current = None
for x in items:
    if x["block_title"] != current:
        if current is not None:
            sections.append("</div>")
        current = x["block_title"]
        sections.append(f'<h2>{esc(current or "Без блока")}</h2><div class="grid">')
    if x["has_audio"]:
        base = "approved-dmitry-raw/audio/" if x.get("raw") else "audio/dmitry/"
        players = "".join(
            f'<div class="audio"><div class="file">{esc(f)}</div>{audio_tag(base + f)}</div>'
            for f in x["files"]
        )
    else:
        players = '<div class="missing">аудио ещё нет</div>'
    sections.append(
        f'<div class="cue{" cue--missing" if not x["has_audio"] else ""}">'
        f'<div class="cid">{esc(x["id"])} · этап {x["stage"]}</div>'
        f'<div class="text">{esc(x["text"])}</div>{players}</div>'
    )
if current is not None:
    sections.append("</div>")

html = f"""<!doctype html><html lang="ru"><head><meta charset="utf-8">
<title>Орион · озвучка на утверждение</title>
<style>
:root{{--bg:#03060d;--panel:#0c1626;--line:#26344d;--gold:#e8b85c;--cyan:#7ad8e8;--text:#eef3fb;--muted:#9aa8bf;--red:#ef6b5b;--green:#6fd39a}}
*{{box-sizing:border-box}} body{{margin:0;background:radial-gradient(900px 600px at 70% 0%,#0c1b2f,#03060d 60%);color:var(--text);font:15px/1.5 "Noto Sans",Arial,sans-serif}}
.wrap{{max-width:1200px;margin:0 auto;padding:36px 24px 100px}}
h1{{font:700 36px/1.1 Montserrat,Arial;margin:0 0 8px}} h2{{font:700 22px/1.2 Montserrat,Arial;color:var(--gold);margin:34px 0 12px}}
p{{color:var(--muted)}} .note{{border-left:3px solid var(--gold);background:rgba(232,184,92,.07);padding:12px 16px;border-radius:0 10px 10px 0;margin:16px 0;color:#d9e2f0}}
.grid{{display:grid;grid-template-columns:1fr 1fr;gap:14px}} @media(max-width:900px){{.grid{{grid-template-columns:1fr}}}}
.cue{{background:linear-gradient(180deg,rgba(13,24,42,.95),rgba(7,14,27,.9));border:1px solid var(--line);border-radius:14px;padding:14px 16px}}
.cue--missing{{border-color:rgba(239,107,91,.35)}} .cid{{font:600 10px "Noto Sans Mono",monospace;letter-spacing:.12em;color:var(--cyan)}}
.text{{margin:6px 0 10px;font-size:14px}} .audio{{margin-top:8px}} .file{{font:600 9px "Noto Sans Mono",monospace;color:var(--muted);margin-bottom:4px}}
audio{{width:100%;filter:invert(.92) hue-rotate(180deg)}} .missing{{color:var(--red);font:600 12px "Noto Sans Mono",monospace;margin-top:8px}}
.stat{{display:flex;gap:14px;flex-wrap:wrap;margin:18px 0}} .stat div{{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:10px 14px}}
.stat b{{display:block;font:700 24px "Noto Sans Mono",monospace;color:var(--gold)}}
.cmp{{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:16px 0}} @media(max-width:900px){{.cmp{{grid-template-columns:1fr}}}}
.cmp .card{{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px}}
</style></head><body><div class="wrap">
<h1>Озвучка Ориона · утверждение</h1>
<p>Утверждённый голос: <b>исходник Edge TTS Dmitry</b> (<code>ru-RU-DmitryNeural</code>). Piper Ruslan — архив.</p>
<div class="note">Утверждён <b>исходник Dmitry</b> для этапа 1: <a href="approved-dmitry-raw/index.html" style="color:var(--cyan)">approved-dmitry-raw/index.html</a>. Там пролог, открытие, правила, перехват, 8 карточек, ставка и итоги. Edge TTS доступен; остальные этапы можно догенерировать скриптом <code>scripts/generate_raw_stage1.py</code>.</div>
<div class="note">Вариант <b>04 Edge Host</b> отклонён и оставлен архивом: <a href="approved/index.html" style="color:var(--cyan)">approved/index.html</a>.</div>
<div class="note">Шесть индивидуальных приветствий экипажей (s_0_20…s_0_25) не записаны: в открытии звучит общее приветствие <b>s_0_26</b>. Этапы 2–5 ещё не озвучены.</div>
<div class="stat">
<div><b>{manifest['present_cues']} / {manifest['total_cues']}</b>реплик с аудио</div>
<div><b>{manifest['by_stage_present'].get('0',0)} / {manifest['by_stage_total'].get('0',0)}</b>пролог и открытие</div>
<div><b>{manifest['by_stage_present'].get('1',0)} / {manifest['by_stage_total'].get('1',0)}</b>этап 1</div>
<div><b>{manifest['missing_cues']}</b>ещё нет</div>
</div>
<h2>Сравнение голосов</h2>
<div class="cmp">
<div class="card"><b>Edge TTS Dmitry — утверждённый</b>{audio_tag('audio/dmitry/s_1_00.wav')}</div>
<div class="card"><b>Piper Ruslan — черновик</b>{audio_tag('audio/piper-ruslan/s_1_00.mp3')}</div>
</div>
<h2>6 кандидатов голоса</h2>
<p>Открой <a href="samples/index.html" style="color:var(--cyan)">samples/index.html</a>, чтобы сравнить 6 кандидатов.</p>
{''.join(sections)}
</div></body></html>"""
open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(html)

readme = f"""# Озвучка Ориона · отдельная папка

**Этап 1 интегрирован в приложение.** Остальное — для прослушивания и утверждения.

## Статус

- Утверждённый голос: **Edge TTS Dmitry, вариант 02** (`ru-RU-DmitryNeural`).
  Без меток ударения, темп 105 слов/мин, pitch −8 Гц, без тембровой обработки.
- Профиль 04 Edge Host **отклонён**; `approved/` — архив.
- Утверждённый пакет этапа 1: `approved-dmitry-raw/`.
- Piper Ruslan — архив, в приложении не используется.
- Всего реплик в сценарии: **{len(items)}**.
- Готово: **{manifest['present_cues']}**.
- Не хватает: **{manifest['missing_cues']}** (этапы 2–5 и 6 приветствий).

## Что внутри

- `index.html` — плеер: сравнение голосов и все реплики по блокам.
- `script/voiceover.json` — полный сценарий с cue_id, текстом и статусом.
- `script/voiceover.md` — то же человекочитаемо.
- `audio/dmitry/` — существующие WAV Edge TTS Dmitry.
- `audio/piper-ruslan/` — черновые MP3 Piper для сравнения.
- `samples/` — 6 кандидатов голоса.
- `approved-dmitry-raw/` — утверждённый вариант 02 для этапа 1.
- `voice-final/` — финальное сравнение голосов; утверждён вариант 02.
- `approved/` — архив отклонённого 04 Edge Host.
- `manifest.json` — сводка и список недостающих реплик.

## Что осталось

1. Этап 1 утверждён и интегрирован в приложение.
2. Шесть индивидуальных приветствий (s_0_20…s_0_25) не записаны:
   в открытии звучит общее `s_0_26`.
3. Сгенерировать этапы 2–5 и финал исходником Dmitry.
4. Проверить полный прогон вечера.
"""
open(os.path.join(OUT, "README.md"), "w", encoding="utf-8").write(readme)

print("voiceover/ готов")
print(json.dumps(manifest, ensure_ascii=False, indent=2))
