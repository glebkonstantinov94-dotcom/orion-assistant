#!/usr/bin/env python3
"""Собирает изображения конкурса 2 «Где логика?».

Фотографии вырезаются из старых карточек «Царь 2.0 / 2-ый этап» без шапки,
номера карточки и поясняющих подписей. Панели данных перерисовываются
заново: только цифры и нейтральные подписи, без названия диагноза.

Запуск: python3 scripts/generate_contest2_cards.py
"""
from __future__ import annotations

import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT.parent / "Царь 2.0" / "2-ый этап" / "images"
OUT = ROOT / "server" / "public" / "contest2"
HTML = Path("/tmp/opencode/contest2-html")

CSS = r"""
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#eef4f8}
.card{
  width:100vw;height:100vh;padding:34px 38px;background:#f7fafc;
  border:1px solid #d6e2ec;border-radius:24px;color:#183246;
  font-family:'Liberation Sans',sans-serif;display:flex;flex-direction:column;
}
.label{font-size:14px;letter-spacing:.16em;text-transform:uppercase;color:#6b7f92;font-weight:700}
.grid{display:grid;gap:14px;margin-top:22px;flex:1}
.grid.two{grid-template-columns:1fr 1fr}
.grid.three{grid-template-columns:repeat(3,1fr)}
.grid.four{grid-template-columns:1fr 1fr}
.metric{
  background:#fff;border:1px solid #dbe6ef;border-radius:16px;padding:18px 20px;
  display:flex;flex-direction:column;justify-content:center;min-width:0;
}
.name{font-size:18px;color:#415a70;font-weight:600}
.value{font-family:'Montserrat',sans-serif;font-size:54px;font-weight:700;line-height:1.05;margin-top:6px}
.value.bad{color:#c0392b}
.value.good{color:#1f7a8c}
.unit{font-size:15px;color:#7a8fa2;margin-top:6px}
.note{font-size:16px;color:#5d7387;margin-top:12px}
.text{font-size:30px;line-height:1.36;font-weight:600;color:#183246;margin-top:20px}
.text.small{font-size:24px;font-weight:400;color:#415a70;line-height:1.42;margin-top:14px}
.row{display:flex;align-items:center;gap:16px}
.badge{display:inline-block;padding:6px 12px;border-radius:999px;background:#fdecea;color:#b03a2e;
  font-size:14px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
""".strip()

PANELS = {
    "g04_2": """
      <div class="card">
        <div class="label">Газовый состав артериальной крови</div>
        <div class="grid four">
          <div class="metric"><span class="name">PaCO₂</span><span class="value bad">65</span><span class="unit">мм рт. ст.</span></div>
          <div class="metric"><span class="name">pH</span><span class="value bad">7,25</span><span class="unit">артериальная кровь</span></div>
          <div class="metric"><span class="name">HCO₃⁻</span><span class="value">28</span><span class="unit">ммоль/л</span></div>
          <div class="metric"><span class="name">PaO₂</span><span class="value good">90</span><span class="unit">мм рт. ст.</span></div>
        </div>
      </div>
    """,
    "g05_3": """
      <div class="card" style="justify-content:space-between">
        <div class="label">Неврологический осмотр</div>
        <div class="text" style="font-size:34px">Слева — в начале осмотра, справа — после 60 секунд взгляда вверх.</div>
        <div class="note" style="font-size:22px;color:#415a70;border-top:1px solid #dbe6ef;padding-top:14px">
          После отдыха опущение века уменьшается. Зрачковые реакции сохранены.
        </div>
      </div>
    """,
    "g06_2": """
      <div class="card">
        <div class="label">Ионизированный кальций</div>
        <div class="grid four">
          <div class="metric"><span class="name">iCa²⁺</span><span class="value bad">0,82</span><span class="unit">ммоль/л · норма 1,12–1,32</span></div>
          <div class="metric"><span class="name">Проба с манжетой</span><span class="value bad" style="font-size:38px">положительная</span><span class="unit">20 мм рт. ст. выше систолического, 3 мин</span></div>
        </div>
      </div>
    """,
    "g07_2": """
      <div class="card">
        <div class="label">Показатели кислорода</div>
        <div class="grid three">
          <div class="metric"><span class="name">SpO₂</span><span class="value bad">85%</span><span class="unit">пульсоксиметрия</span></div>
          <div class="metric"><span class="name">PaO₂</span><span class="value good">180</span><span class="unit">мм рт. ст.</span></div>
          <div class="metric"><span class="name">SaO₂</span><span class="value good">99%</span><span class="unit">расчётная по газовому анализу</span></div>
        </div>
      </div>
    """,
    "g08_2": """
      <div class="card">
        <div class="label">Гемодинамика</div>
        <div class="grid four">
          <div class="metric"><span class="name">АД</span><span class="value bad">75/45</span><span class="unit">мм рт. ст.</span></div>
          <div class="metric"><span class="name">ЧСС</span><span class="value bad">126</span><span class="unit">в минуту</span></div>
        </div>
      </div>
    """,
    "g08_3": """
      <div class="card" style="justify-content:space-between">
        <div class="label">Жалобы и осмотр</div>
        <div class="text" style="font-size:34px">Через 10 минут после укуса осы: зуд, волдыри, отёк губ, свистящее дыхание.</div>
        <div class="note" style="font-size:22px;color:#415a70;border-top:1px solid #dbe6ef;padding-top:14px">
          Кожные проявления — не единственный признак.
        </div>
      </div>
    """,
}


def run(cmd: list[str]) -> None:
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def crop(name: str, source: str, box: str) -> None:
    run(["magick", str(SRC / source), "-crop", box, "+repage", str(OUT / f"{name}.png")])


def render(name: str, body: str, w: int = 760, h: int = 440) -> None:
    html = f"""<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head>
<body>{body}</body></html>"""
    HTML.mkdir(parents=True, exist_ok=True)
    path = HTML / f"{name}.html"
    path.write_text(html, encoding="utf-8")
    run([
        "chromium", "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
        "--force-device-scale-factor=1", f"--window-size={w},{h}",
        f"--screenshot={OUT / f'{name}.png'}", f"file://{path}",
    ])


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)

    # Фотографии: только сцена, без шапки «NN / 15» и подписи «Назовите процесс…».
    crop("g01_1", "stage_01.png", "965x465+55+180")
    crop("g01_2", "stage_01.png", "530x720+1030+145")
    crop("g02_1", "stage_03.png", "690x720+40+140")
    crop("g02_2", "stage_03.png", "790x720+770+145")
    crop("g03_1", "stage_04.png", "665x707+80+183")
    crop("g03_2", "stage_04.png", "790x720+770+145")
    crop("g04_1", "stage_05.png", "1200x330+80+185")
    crop("g05_1", "stage_08.png", "665x480+80+260")
    crop("g05_2", "stage_08.png", "665x480+855+260")
    crop("g06_1", "stage_10.png", "1440x330+80+185")
    crop("g07_1", "stage_13.png", "1440x330+80+185")
    crop("g08_1", "stage_15.png", "1440x330+80+185")

    for name, body in PANELS.items():
        if name in ("g05_3", "g08_3"):
            render(name, body, 980, 300)
        else:
            render(name, body)

    print(f"Готово: {len(list(OUT.glob('*.png')))} изображений в {OUT}")


if __name__ == "__main__":
    main()
