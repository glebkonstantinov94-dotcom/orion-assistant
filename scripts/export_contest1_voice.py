#!/usr/bin/env python3
"""Собрать папку с озвучкой конкурса 1 для отправки/Яндекс Диска."""

import json
import shutil
import subprocess
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = ROOT / "voiceover" / "script" / "contest1.json"
APP_VOICE = ROOT / "server" / "public" / "voice" / "stage1"
OUT = ROOT / "voiceover" / "export" / "contest1-2026-12-11"
ZIP = OUT.with_suffix(".zip")

DONE_FILE = ROOT / "voiceover" / "approved-dmitry-raw" / ".direct-done.json"
if DONE_FILE.exists():
    try:
        DIRECT = set(json.loads(DONE_FILE.read_text(encoding="utf-8")))
    except Exception:
        DIRECT = {"c1_open_01"}
else:
    DIRECT = {"c1_open_01"}

ORDER = [
    "c1_open_01", "c1_open_02", "c1_open_03", "c1_open_04",
    "c1_open_05", "c1_open_06", "c1_open_07",
    "c1_rules_01", "c1_rules_02", "c1_rules_03",
    "c1_start",
    "c1_time_60", "c1_time_30", "c1_time_10", "c1_timeup",
    "c1_results_01", "c1_results_02", "c1_results_03",
    "c1_transition",
]

BLOCKS = {
    "c1_open_01": "Открытие · приветствие",
    "c1_open_02": "Открытие · Орион о себе",
    "c1_open_03": "Открытие · экипажи",
    "c1_open_04": "Открытие · обзор",
    "c1_open_05": "Открытие · портреты",
    "c1_open_06": "Открытие · общие правила",
    "c1_open_07": "Открытие · переход к конкурсу",
    "c1_rules_01": "Правила конкурса 1",
    "c1_rules_02": "Правила конкурса 1 · оценка",
    "c1_rules_03": "Правила конкурса 1 · приготовиться",
    "c1_start": "Старт",
    "c1_time_60": "Таймер · 1 минута",
    "c1_time_30": "Таймер · 30 секунд",
    "c1_time_10": "Таймер · 10 секунд",
    "c1_timeup": "Таймер · время вышло",
    "c1_results_01": "Результаты · начало",
    "c1_results_02": "Результаты · таблица",
    "c1_results_03": "Результаты · на что смотреть",
    "c1_transition": "Переход к конкурсу 2",
}


def duration(path: Path) -> float:
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        capture_output=True, text=True, check=True,
    )
    return float(r.stdout.strip() or 0)


def main():
    data = json.loads(SCRIPT.read_text(encoding="utf-8"))
    by_id = {c["id"]: c for c in data["script"]}
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "audio").mkdir(exist_ok=True)

    rows = []
    for cid in ORDER:
        src = APP_VOICE / f"{cid}.mp3"
        if not src.exists():
            raise SystemExit(f"нет файла: {src}")
        dst = OUT / "audio" / f"{cid}.mp3"
        shutil.copy2(src, dst)
        rows.append({
            "id": cid,
            "file": f"audio/{cid}.mp3",
            "block": BLOCKS.get(cid, ""),
            "text": by_id[cid]["text"],
            "duration": round(duration(src), 2),
            "processing": "direct Edge" if cid in DIRECT else "rubberband",
        })

    profile = {
        "project": "Орион · Царь горы 2.0",
        "contest": "Конкурс 1 · Исправленному верить",
        "approved": "dmitry_02_no_marks",
        "approved_at": "2026-12-11",
        "voice": "Edge TTS ru-RU-DmitryNeural",
        "settings": (
            "pitch -8Hz; все реплики — прямой Edge без time-stretch"
            if len(DIRECT) == 19
            else "pitch -8Hz; c1_open_01 — прямой Edge; остальные — rubberband до 105 слов/мин; без atempo; без combining acute"
        ),
        "files": len(rows),
        "items": rows,
    }
    (OUT / "profile.json").write_text(
        json.dumps(profile, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    interludes_src = ROOT / "docs" / "11-voice-interludes.md"
    if interludes_src.exists():
        shutil.copy2(interludes_src, OUT / "interludes.md")

    inter_src = ROOT / "server" / "public" / "voice" / "interludes"
    inter_dst = OUT / "interludes"
    inter_rows = []
    if inter_src.exists():
        (inter_dst / "audio").mkdir(parents=True, exist_ok=True)
        for p in sorted(inter_src.glob("*.mp3")):
            shutil.copy2(p, inter_dst / "audio" / p.name)
            inter_rows.append((p.stem, round(duration(p), 2)))

    lines = [
        "# Озвучка конкурса 1 · «Исправленному верить»",
        "",
        "Голос: **Edge TTS Dmitry** (`ru-RU-DmitryNeural`), вариант 02.",
        (
            "Настройки: pitch −8 Гц; все реплики — прямой Edge без time-stretch."
            if len(DIRECT) == 19
            else "Настройки: pitch −8 Гц; `c1_open_01` — прямой Edge; остальные — rubberband до 105 слов/мин; без atempo и combining acute."
        ),
        "",
        "## Файлы",
        "",
        "| № | Файл | Блок | Обработка | Длительность |",
        "|---|---|---|---|---|",
    ]
    for i, r in enumerate(rows, 1):
        lines.append(f"| {i:02d} | `{r['file']}` | {r['block']} | {r['processing']} | {r['duration']:.2f} с |")
    lines += [
        "",
        "## Тексты",
        "",
    ]
    for r in rows:
        lines += [f"### `{r['id']}` · {r['block']}", "", f"> {r['text']}", ""]
    lines += [
        "## Примечания",
        "",
        "- Название «Царь горы» в озвучке не произносится: остаётся на экране.",
        "- В озвучке «компьютер» вместо «ноутбук» — на экране остаётся «ноутбук».",
        "- Это сделано из-за особенностей ударения Edge TTS; не возвращайте эти слова без проверки.",
        "- Файлы можно слушать по порядку из таблицы; это сценарий конкурса 1.",
        "",
        "## Дополнительные материалы",
        "",
        "В папке есть `interludes.md` — дополнительные реплики, анекдоты и факты",
        "для пауз, пока жюри проверяет ответы. Озвучка — в `interludes/audio/`.",
    ]
    if inter_rows:
        ilines = [
            "# Озвучка дополнительных реплик",
            "",
            "| ID | Файл | Длительность |",
            "|---|---|---|",
        ]
        for cid, dur in inter_rows:
            ilines.append(f"| `{cid}` | `audio/{cid}.mp3` | {dur:.2f} с |")
        (inter_dst / "manifest.md").write_text("\n".join(ilines) + "\n", encoding="utf-8")
    (OUT / "manifest.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


    readme = f"""# Озвучка конкурса 1

Папка: `{OUT}`

- `audio/` — 19 MP3-файлов.
- `manifest.md` — порядок, блоки, тексты, длительности.
- `profile.json` — параметры голоса и список файлов.
- `interludes.md` — тексты дополнительных реплик, анекдотов и фактов.
- `interludes/audio/` — озвучка этих реплик (если уже сгенерирована).
- `interludes/manifest.md` — список и длительности.

Голос: Edge TTS Dmitry, вариант 02.
Настройки: pitch −8 Гц; `c1_open_01` — прямой Edge; остальные — rubberband до 105 слов/мин; без atempo и combining acute.

Архив для загрузки: `{ZIP}`
"""
    (OUT / "README.md").write_text(readme, encoding="utf-8")

    if ZIP.exists():
        ZIP.unlink()
    with zipfile.ZipFile(ZIP, "w", compression=zipfile.ZIP_DEFLATED) as z:
        for p in sorted(OUT.rglob("*")):
            if p.is_file():
                z.write(p, p.relative_to(OUT))

    print(f"Папка: {OUT}")
    print(f"Архив: {ZIP}")
    print(f"Файлов: {len(rows)}")


if __name__ == "__main__":
    main()
