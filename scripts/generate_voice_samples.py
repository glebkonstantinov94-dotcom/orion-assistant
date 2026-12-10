#!/usr/bin/env python3
"""Новый набор голосов для выбора: Edge Dmitry + Piper Denis/Dmitri.

Результат: voiceover/samples/ и server/public/voice/samples/.
"""

import os
import shutil
import subprocess
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "voiceover", "samples")
PUBLIC = os.path.join(ROOT, "server", "public", "voice", "samples")
VOICES = "/home/dablohlohlohfck/Work/tsar-gory/tools/voices"
EDGE = "/home/dablohlohlohfck/Work/Царь 2.0/Черновик_сценарий_и_ТЗ_2026-12-10/05_IT/voice_production/voice_samples/01_dmitry/sample.mp3"

TEXT = (
    "Здравствуйте. Я Орион, бортовой интеллект экспедиции. "
    "Сегодня у нас олимпиада по патологической физиологии. "
    "Шесть команд, пять этапов."
)

VARIANTS = [
    # id, title, subtitle, model, length, noise, noise_w
    ("02_denis", "02 · Денис", "Piper · ровный, спокойный ведущий", "denis", 1.0, 0.667, 0.8),
    ("03_dmitri", "03 · Дмитрий", "Piper · ниже, увереннее", "dmitri", 1.0, 0.667, 0.8),
    ("04_denis_deep", "04 · Денис-низкий", "Piper · медленнее, глубже, «документальный»", "denis", 1.1, 0.55, 0.7),
    ("05_dmitri_deep", "05 · Дмитрий-низкий", "Piper · медленнее, глубже, «шоу-ведущий»", "dmitri", 1.1, 0.55, 0.7),
]


def synth(model, length, noise, noise_w, out_mp3):
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        wav = tmp.name
    try:
        subprocess.run(
            [
                "uvx", "piper-tts",
                "-m", os.path.join(VOICES, f"ru_RU-{model}-medium.onnx"),
                "-c", os.path.join(VOICES, f"ru_RU-{model}-medium.onnx.json"),
                "-f", wav,
                "--length-scale", str(length),
                "--noise-scale", str(noise),
                "--noise-w-scale", str(noise_w),
                "--sentence-silence", "0.35",
            ],
            input=TEXT.encode("utf-8"),
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-ar", "44100", "-b:a", "128k", out_mp3],
            check=True,
        )
    finally:
        try:
            os.remove(wav)
        except OSError:
            pass


def main():
    os.makedirs(OUT, exist_ok=True)
    # 01 Edge Dmitry — базовый ориентир
    edge_dir = os.path.join(OUT, "01_dmitry")
    os.makedirs(edge_dir, exist_ok=True)
    if os.path.exists(EDGE):
        shutil.copy2(EDGE, os.path.join(edge_dir, "sample.mp3"))

    for vid, title, subtitle, model, length, noise, noise_w in VARIANTS:
        d = os.path.join(OUT, vid)
        os.makedirs(d, exist_ok=True)
        print("synth", vid, model, length, noise, noise_w)
        synth(model, length, noise, noise_w, os.path.join(d, "sample.mp3"))

    cards = [
        ("01_dmitry", "01 · Дмитрий", "Edge TTS · базовый ориентир, 3,5/5", "EDGE"),
    ] + [(vid, title, subtitle, "PIPER") for vid, title, subtitle, *_ in VARIANTS]

    card_html = "\n".join(
        f'''<div class="card{' active' if i == 0 else ''}">
  <div class="top"><div><div class="name">{title}</div><div class="sub">{subtitle}</div></div><div class="tag">{tag}</div></div>
  <audio controls preload="none" src="{vid}/sample.mp3"></audio>
  <label class="pick"><input type="radio" name="voice" value="{vid}"{' checked' if i == 0 else ''}> выбрать этот голос</label>
</div>'''
        for i, (vid, title, subtitle, tag) in enumerate(cards)
    )

    html = f'''<!doctype html><html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Орион · выбор голоса</title>
<style>
:root{{--bg:#05070e;--panel:#0c1524;--line:#26344d;--gold:#e8b85c;--cyan:#7ad8e8;--text:#eef3fb;--muted:#9aa8bf}}
*{{box-sizing:border-box}} body{{margin:0;background:radial-gradient(900px 600px at 70% 0%,#0c1b2f,#05070e 60%);color:var(--text);font:16px/1.5 "Noto Sans",Arial,sans-serif}}
.wrap{{max-width:1100px;margin:0 auto;padding:40px 24px 100px}}
h1{{font:700 38px/1.1 Montserrat,Arial;margin:0 0 8px}} p{{color:var(--muted);margin:8px 0}}
.note{{border-left:3px solid var(--gold);background:rgba(232,184,92,.07);padding:12px 16px;border-radius:0 10px 10px 0;margin:18px 0;color:#d9e2f0}}
.grid{{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:16px}} @media(max-width:800px){{.grid{{grid-template-columns:1fr}}}}
.card{{background:linear-gradient(180deg,rgba(13,24,42,.95),rgba(7,14,27,.9));border:1px solid var(--line);border-radius:16px;padding:18px 20px}}
.card.active{{border-color:var(--gold);box-shadow:0 0 30px rgba(232,184,92,.12)}}
.top{{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}}
.name{{font:700 20px Montserrat,Arial}} .sub{{font-size:13px;color:var(--muted);margin-top:4px}}
.tag{{font:600 10px "Noto Sans Mono",monospace;letter-spacing:.12em;color:var(--cyan);border:1px solid rgba(122,216,232,.3);border-radius:999px;padding:4px 8px;white-space:nowrap}}
audio{{width:100%;margin-top:14px;filter:invert(.92) hue-rotate(180deg)}}
label.pick{{display:flex;align-items:center;gap:10px;margin-top:12px;color:#d9e2f0;font-size:14px;cursor:pointer}}
input[type=radio]{{accent-color:var(--gold);width:18px;height:18px}}
.footer{{position:sticky;bottom:0;background:rgba(5,7,14,.92);backdrop-filter:blur(8px);border-top:1px solid var(--line);padding:14px 24px;margin-top:30px}}
.footer .inner{{max-width:1100px;margin:0 auto;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}}
#choice{{font:700 18px Montserrat,Arial;color:var(--gold)}}
</style></head><body><div class="wrap">
<h1>Выбор голоса Ориона</h1>
<p>Одна и та же фраза. 01 — Edge TTS Дмитрий (базовый ориентир). 02–05 — новые варианты Piper: Денис и Дмитрий, обычный и низкий.</p>
<div class="note">Слушай в наушниках или на колонке. Оцени: разборчивость, темп, окончания, ударения, «хочется ли слушать 30 минут».</div>
<div class="grid">
{card_html}
</div>
<div class="footer"><div class="inner"><div>Выбрано: <span id="choice">01 · Дмитрий</span></div></div></div>
<script>
const out=document.getElementById('choice');
document.querySelectorAll('input[name=voice]').forEach(r=>r.addEventListener('change',()=>{{
  const card=r.closest('.card'); out.textContent=card.querySelector('.name').textContent;
  document.querySelectorAll('.card').forEach(c=>c.classList.remove('active')); card.classList.add('active');
}}));
</script></body></html>'''
    open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(html)

    readme = f"""# Голоса Ориона · новый набор

01 — Edge TTS Дмитрий (базовый ориентир, 3,5/5).
02 — Piper Денис, ровный.
03 — Piper Дмитрий, ниже.
04 — Piper Денис-низкий, медленнее и глубже.
05 — Piper Дмитрий-низкий, медленнее и глубже.

Фраза: «{TEXT}»

Слушать: `index.html`.
"""
    open(os.path.join(OUT, "README.md"), "w", encoding="utf-8").write(readme)

    # копия для приложения
    if os.path.isdir(PUBLIC):
        shutil.rmtree(PUBLIC)
    shutil.copytree(OUT, PUBLIC)
    print("done:", OUT)


if __name__ == "__main__":
    main()
