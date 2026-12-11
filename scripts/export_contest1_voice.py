#!/usr/bin/env python3
"""Собрать выгрузку озвучки: конкурс 1 + служебные реплики + анекдоты."""

import json
import shutil
import subprocess
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "voiceover" / "export" / "contest1-2026-12-11"
ZIP = OUT.with_suffix(".zip")

CONTEST_SCRIPT = ROOT / "voiceover" / "script" / "contest1.json"
INTER_SCRIPT = ROOT / "voiceover" / "script" / "interludes.json"
CONTEST_PROFILE = ROOT / "voiceover" / "approved-dmitry-raw" / "contest1-profile.json"
APP_CONTEST = ROOT / "server" / "public" / "voice" / "stage1"
APP_INTER = ROOT / "server" / "public" / "voice" / "interludes"

DIR_CONTEST = OUT / "01_Конкурс_1_Исправленному_верить"
DIR_SERVICE = OUT / "02_Служебные_реплики"
DIR_JOKES = OUT / "03_Анекдоты"
DIR_FACTS = OUT / "04_Факты"


def duration(path: Path) -> float:
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        capture_output=True, text=True, check=True,
    )
    return float(r.stdout.strip() or 0)


def write_manifest(folder: Path, title: str, rows: list[tuple[str, str, float]]):
    lines = [f"# {title}", "", "| ID | Файл | Длительность |", "|---|---|---|"]
    for cid, file, dur in rows:
        lines.append(f"| `{cid}` | `{file}` | {dur:.2f} с |")
    (folder / "manifest.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    for d in (DIR_CONTEST, DIR_SERVICE, DIR_JOKES, DIR_FACTS):
        d.mkdir(parents=True, exist_ok=True)

    contest = json.loads(CONTEST_SCRIPT.read_text(encoding="utf-8"))
    inter = json.loads(INTER_SCRIPT.read_text(encoding="utf-8"))
    cby = {c["id"]: c for c in contest["script"]}
    iby = {c["id"]: c for c in inter["script"]}
    proc = {}
    if CONTEST_PROFILE.exists():
        try:
            p = json.loads(CONTEST_PROFILE.read_text(encoding="utf-8"))
            proc = {x["id"]: x.get("processing", "direct Edge") for x in p.get("items", [])}
        except Exception:
            pass

    contest_rows = []
    for cid, cue in cby.items():
        src = APP_CONTEST / f"{cid}.mp3"
        if not src.exists():
            raise SystemExit(f"нет файла: {src}")
        shutil.copy2(src, DIR_CONTEST / f"{cid}.mp3")
        contest_rows.append((cid, f"{cid}.mp3", duration(src)))
    write_manifest(DIR_CONTEST, "01. Конкурс 1 · Исправленному верить", contest_rows)

    service_rows = []
    joke_rows = []
    fact_texts = []
    for cid, cue in iby.items():
        if cid.startswith("gen_"):
            src = APP_INTER / f"{cid}.mp3"
            if src.exists():
                shutil.copy2(src, DIR_SERVICE / f"{cid}.mp3")
                service_rows.append((cid, f"{cid}.mp3", duration(src)))
        elif cid.startswith("joke_"):
            if cue.get("approved", False):
                src = APP_INTER / f"{cid}.mp3"
                if src.exists():
                    shutil.copy2(src, DIR_JOKES / f"{cid}.mp3")
                    joke_rows.append((cid, f"{cid}.mp3", duration(src)))
        elif cid.startswith("fact_"):
            fact_texts.append((cid, cue.get("text", "")))

    write_manifest(DIR_SERVICE, "02. Служебные реплики", service_rows)
    write_manifest(DIR_JOKES, "03. Анекдоты", joke_rows)

    fact_lines = [
        "# 04. Факты",
        "",
        "Пока **не озвучены**: ждут утверждения на кафедре.",
        "После утверждения сюда будут добавлены MP3.",
        "",
        "| ID | Текст |",
        "|---|---|",
    ]
    for cid, text in fact_texts:
        fact_lines.append(f"| `{cid}` | {text} |")
    (DIR_FACTS / "facts.md").write_text("\n".join(fact_lines) + "\n", encoding="utf-8")

    interludes_src = ROOT / "docs" / "11-voice-interludes.md"
    if interludes_src.exists():
        shutil.copy2(interludes_src, OUT / "interludes.md")

    root_lines = [
        "# Озвучка · конкурс 1 и дополнительные реплики",
        "",
        "Голос: **Edge TTS Dmitry** (`ru-RU-DmitryNeural`), вариант 02.",
        "Прямой Edge, pitch −8 Гц, без time-stretch и без combining acute.",
        "",
        "| Папка | Что внутри | Файлов |",
        "|---|---|---|",
        f"| `{DIR_CONTEST.name}/` | конкурс 1, 19 реплик | {len(contest_rows)} |",
        f"| `{DIR_SERVICE.name}/` | служебные реплики | {len(service_rows)} |",
        f"| `{DIR_JOKES.name}/` | утверждённые анекдоты | {len(joke_rows)} |",
        f"| `{DIR_FACTS.name}/` | факты, пока текстом | 0 аудио |",
        "",
        "В каждой папке — свой `manifest.md` с ID, файлами и длительностями.",
        "",
        "`interludes.md` — тексты всех реплик, анекдотов и фактов.",
    ]
    (OUT / "manifest.md").write_text("\n".join(root_lines) + "\n", encoding="utf-8")

    profile = {
        "project": "Орион · Царь горы 2.0",
        "voice": "Edge TTS ru-RU-DmitryNeural",
        "settings": "pitch -8Hz, прямой Edge, без time-stretch, без combining acute",
        "folders": {
            DIR_CONTEST.name: len(contest_rows),
            DIR_SERVICE.name: len(service_rows),
            DIR_JOKES.name: len(joke_rows),
            DIR_FACTS.name: 0,
        },
    }
    (OUT / "profile.json").write_text(json.dumps(profile, ensure_ascii=False, indent=2), encoding="utf-8")

    readme = f"""# Озвучка Ориона

Папка: `{OUT}`

- `01_Конкурс_1_Исправленному_верить/` — 19 реплик конкурса 1.
- `02_Служебные_реплики/` — 22 служебные реплики.
- `03_Анекдоты/` — 10 утверждённых анекдотов.
- `04_Факты/` — факты текстом, аудио пока нет.
- `interludes.md` — тексты дополнительных реплик, шуток и фактов.
- `manifest.md` — общая сводка.

Архив: `{ZIP}`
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
    print(f"Конкурс 1: {len(contest_rows)}; служебные: {len(service_rows)}; анекдоты: {len(joke_rows)}; факты: {len(fact_texts)} текстом")


if __name__ == "__main__":
    main()
