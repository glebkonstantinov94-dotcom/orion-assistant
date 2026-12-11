#!/usr/bin/env python3
"""Выгрузка озвучки по понятным папкам."""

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
APP_CONTEST = ROOT / "server" / "public" / "voice" / "stage1"
APP_INTER = ROOT / "server" / "public" / "voice" / "interludes"

F_CONTEST = "озвучка первый этап"
F_CORRECT = "правильный ответ"
F_PARTIAL = "частично верно"
F_WRONG = "неправильный ответ"
F_NEUTRAL = "нейтральные"
F_JURY = "жюри совещается"
F_TRANS = "переходы и финал"
F_JOKES = "анекдоты"
F_FACTS = "интересные факты"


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
    folders = {
        F_CONTEST: OUT / F_CONTEST,
        F_CORRECT: OUT / F_CORRECT,
        F_PARTIAL: OUT / F_PARTIAL,
        F_WRONG: OUT / F_WRONG,
        F_NEUTRAL: OUT / F_NEUTRAL,
        F_JURY: OUT / F_JURY,
        F_TRANS: OUT / F_TRANS,
        F_JOKES: OUT / F_JOKES,
        F_FACTS: OUT / F_FACTS,
    }
    for d in folders.values():
        d.mkdir(parents=True, exist_ok=True)

    contest = json.loads(CONTEST_SCRIPT.read_text(encoding="utf-8"))
    inter = json.loads(INTER_SCRIPT.read_text(encoding="utf-8"))
    rows = {k: [] for k in folders}
    fact_texts = []

    for cue in contest["script"]:
        cid = cue["id"]
        src = APP_CONTEST / f"{cid}.mp3"
        if not src.exists():
            raise SystemExit(f"нет файла: {src}")
        shutil.copy2(src, folders[F_CONTEST] / f"{cid}.mp3")
        rows[F_CONTEST].append((cid, f"{cid}.mp3", duration(src)))

    for cue in inter["script"]:
        cid = cue["id"]
        if cid.startswith("fact_"):
            fact_texts.append((cid, cue.get("text", "")))
            continue
        src = APP_INTER / f"{cid}.mp3"
        if not src.exists():
            continue
        if cid.startswith("gen_correct_"):
            f = F_CORRECT
        elif cid.startswith("gen_partial_"):
            f = F_PARTIAL
        elif cid.startswith("gen_wrong_"):
            f = F_WRONG
        elif cid.startswith("gen_thanks_"):
            f = F_NEUTRAL
        elif cid.startswith("gen_jury_"):
            f = F_JURY
        elif cid.startswith("gen_next_") or cid.startswith("gen_final_"):
            f = F_TRANS
        elif cid.startswith("joke_"):
            if not cue.get("approved", False):
                continue
            f = F_JOKES
        else:
            continue
        shutil.copy2(src, folders[f] / f"{cid}.mp3")
        rows[f].append((cid, f"{cid}.mp3", duration(src)))

    titles = {
        F_CONTEST: "Озвучка · первый этап",
        F_CORRECT: "Правильный ответ",
        F_PARTIAL: "Частично верно",
        F_WRONG: "Неправильный ответ",
        F_NEUTRAL: "Нейтральные реплики",
        F_JURY: "Жюри совещается",
        F_TRANS: "Переходы и финал",
        F_JOKES: "Анекдоты",
    }
    for f, title in titles.items():
        write_manifest(folders[f], title, rows[f])

    fact_lines = [
        "# Интересные факты",
        "",
        "Пока **не озвучены**: ждут утверждения на кафедре.",
        "После утверждения сюда будут добавлены MP3.",
        "",
        "| ID | Текст |",
        "|---|---|",
    ]
    for cid, text in fact_texts:
        fact_lines.append(f"| `{cid}` | {text} |")
    (folders[F_FACTS] / "facts.md").write_text("\n".join(fact_lines) + "\n", encoding="utf-8")

    interludes_src = ROOT / "docs" / "11-voice-interludes.md"
    if interludes_src.exists():
        shutil.copy2(interludes_src, OUT / "interludes.md")

    root = [
        "# Озвучка · первый этап, ответы, анекдоты",
        "",
        "Голос: **Edge TTS Dmitry** (`ru-RU-DmitryNeural`), вариант 02.",
        "Прямой Edge, pitch −8 Гц, без time-stretch и без combining acute.",
        "",
        "| Папка | Что внутри | MP3 |",
        "|---|---|---|",
    ]
    for f in [F_CONTEST, F_CORRECT, F_PARTIAL, F_WRONG, F_NEUTRAL, F_JURY, F_TRANS, F_JOKES]:
        root.append(f"| `{f}` | {titles[f]} | {len(rows[f])} |")
    root.append(f"| `{F_FACTS}` | факты текстом, аудио пока нет | 0 |")
    root += [
        "",
        "В каждой папке — `manifest.md` с ID, файлами и длительностями.",
        "`interludes.md` — все тексты, включая факты.",
    ]
    (OUT / "manifest.md").write_text("\n".join(root) + "\n", encoding="utf-8")

    (OUT / "profile.json").write_text(json.dumps({
        "project": "Орион · Царь горы 2.0",
        "voice": "Edge TTS ru-RU-DmitryNeural",
        "settings": "pitch -8Hz, прямой Edge, без time-stretch, без combining acute",
        "folders": {f: len(rows[f]) for f in rows},
    }, ensure_ascii=False, indent=2), encoding="utf-8")

    readme = f"""# Озвучка Ориона

Папка: `{OUT}`

- `{F_CONTEST}/` — 19 реплик конкурса 1.
- `{F_CORRECT}/` — правильные ответы.
- `{F_PARTIAL}/` — частично верные.
- `{F_WRONG}/` — неправильные.
- `{F_NEUTRAL}/` — нейтральные.
- `{F_JURY}/` — жюри совещается.
- `{F_TRANS}/` — переходы и финал.
- `{F_JOKES}/` — утверждённые анекдоты.
- `{F_FACTS}/` — факты текстом, аудио пока нет.
- `interludes.md` — все тексты.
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
    for f in [F_CONTEST, F_CORRECT, F_PARTIAL, F_WRONG, F_NEUTRAL, F_JURY, F_TRANS, F_JOKES]:
        print(f"  {f}: {len(rows[f])}")


if __name__ == "__main__":
    main()
