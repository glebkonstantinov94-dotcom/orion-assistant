#!/usr/bin/env python3
"""Собрать плеер утверждённого исходника Dmitry."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "voiceover" / "approved-dmitry-raw"
profile = json.loads((OUT / "profile.json").read_text(encoding="utf-8"))
items = profile["items"]


def esc(s):
    return (s or "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


groups = [
    ("Пролог и открытие", [x for x in items if x["id"].startswith("s_0_")]),
    ("Этап 1 · карточки и правила", [x for x in items if x["id"].startswith("s_1_") and "_" not in x["id"][4:]]),
    ("Этап 1 · варианты по экипажам", [x for x in items if x["id"].startswith(("s_1_17_", "s_1_25_", "s_1_26_", "s_1_51_"))]),
    ("Репортаж", [x for x in items if x["id"].startswith("s_r")]),
    ("Таймер", [x for x in items if x["id"] in ("time30", "time10", "timeup")]),
]

rows = []
for title, group in groups:
    if not group:
        continue
    rows.append(f"<h2>{esc(title)}</h2><div class='grid'>")
    for x in group:
        rows.append(
            f"<div class='cue'><div class='cid'>{esc(x['id'])} · {x['duration']} с · "
            f"{x['words']} слов · {x['wpm']} сл/мин</div>"
            f"<div class='text'>{esc(x['text'].replace(chr(0x301), ''))}</div>"
            f"<audio controls preload='none' src='audio/{esc(x['id'])}.mp3'></audio></div>"
        )
    rows.append("</div>")

html = f"""<!doctype html><html lang="ru"><head><meta charset="utf-8">
<title>Орион · утверждённый голос Dmitry</title>
<style>
:root{{--bg:#03060d;--panel:#0c1626;--line:#26344d;--gold:#e8b85c;--cyan:#7ad8e8;--text:#eef3fb;--muted:#9aa8bf}}
*{{box-sizing:border-box}} body{{margin:0;background:radial-gradient(900px 600px at 70% 0%,#0c1b2f,#03060d 60%);color:var(--text);font:15px/1.5 "Noto Sans",Arial,sans-serif}}
.wrap{{max-width:1100px;margin:0 auto;padding:36px 24px 100px}}
h1{{font:700 34px/1.1 Montserrat,Arial;margin:0 0 8px}} h2{{font:700 22px/1.2 Montserrat,Arial;color:var(--gold);margin:30px 0 10px}}
p{{color:var(--muted)}} .note{{border-left:3px solid var(--gold);background:rgba(232,184,92,.07);padding:12px 16px;border-radius:0 10px 10px 0;margin:16px 0;color:#d9e2f0}}
.grid{{display:grid;grid-template-columns:1fr;gap:12px}}
.cue{{background:linear-gradient(180deg,rgba(13,24,42,.95),rgba(7,14,27,.9));border:1px solid var(--line);border-radius:14px;padding:14px 16px}}
.cid{{font:600 10px "Noto Sans Mono",monospace;letter-spacing:.12em;color:var(--cyan)}} .text{{margin:6px 0 10px;font-size:14px}}
audio{{width:100%;filter:invert(.92) hue-rotate(180deg)}}
</style></head><body><div class="wrap">
<h1>Утверждённый голос: исходник Dmitry</h1>
<p>Edge TTS Dmitry без pitch, EQ, компрессора и изменения темпа. Этап 1 целиком:
пролог, открытие, правила, перехват, 8 карточек, подсказки, раскрытия, ставка, итоги.</p>
<div class="note">В «s_0_02» слово «таймеры» заменено на «отсчёт»: Edge TTS упорно
ставил в «таймеры» ударение на последний слог. В «s_0_01» после «поднимите руку»
стоит пауза 3 секунды.</div>
<p><a href="../index.html" style="color:var(--cyan)">← вся папка озвучки</a></p>
{''.join(rows)}
</div></body></html>"""

(OUT / "index.html").write_text(html, encoding="utf-8")
print(f"Плеер: {OUT / 'index.html'}")
