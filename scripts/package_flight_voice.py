#!/usr/bin/env python3
"""Собрать переносимую папку и ZIP для IT-специалиста.

Внутри: index.html, audio/, texts.md, manifest.csv, integration.md,
profile.json и README_ДЛЯ_IT.md. HTML работает локально, без сервера.
Автовоспроизведения нет: каждая реплика запускается кнопкой play.
"""

import shutil
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "voiceover" / "flight"
NAME = "orion_voice_flight_2026-12-14"
PKG_ROOT = SRC / "package"
PKG = PKG_ROOT / NAME
ZIP = PKG_ROOT / f"{NAME}.zip"

README = """# Орион · голосовой пакет для IT-специалиста

**Дата:** 14.12.2026
**Что это:** 123 реплики Ориона для олимпиады «Царь горы».
**Голос:** Edge TTS Dmitry, pitch −8 Гц, rate +0%, без time-stretch.

## Как открыть

1. Распакуйте папку целиком, не разрывая `index.html` и `audio/`.
2. Откройте `index.html` в Chrome или Firefox.
3. Аудио запускается **только кнопкой play**. Автовоспроизведения
   и автоперехода к следующей реплике нет.

## Что внутри

- `index.html` — плеер: все реплики по папкам, текст и кнопка play.
- `audio/` — 143 MP3: 123 основных реплики + 20 отдельных
  `main` / `whisper` для жюри.
- `texts.md` — все тексты.
- `manifest.csv` — ID, папка, файл, текст, длительность, когда включать.
- `integration.md` — как вставлять: триггеры, имена, тихая вставка, ротация.
- `profile.json` — служебный профиль длительностей.

## Важно для интеграции

- Один MP3 — одна реплика. Не склеивать разные реплики в один файл.
- Реплики не перекрывать; музыку приглушать на время реплики.
- Для жюри: `jury_XX.mp3` — готовая склейка (основная часть,
  пауза 2 секунды, затем та же речь тише);
  `jury_XX_main.mp3` и `jury_XX_whisper.mp3` — отдельные части.
- Имена экипажей не вшиты: связки заканчиваются на «экипаж»,
  имя подставляется отдельным файлом.
- Результаты по этапам: `res_stage1_01` … `res_stage5_01`.
  Не включать одну и ту же фразу на все этапы.
- 12 длинных фактов в этот пакет не входят: ждут утверждения кафедрой.
- Названия 8 команд ещё не утверждены; файлы имён будут позже.

## Контроль

- Реплик в банке: 123.
- MP3 в `audio/`: 143.
- Автовоспроизведение: отключено.
"""


def main():
    if PKG.exists():
        shutil.rmtree(PKG)
    PKG_ROOT.mkdir(parents=True, exist_ok=True)
    PKG.mkdir(parents=True)

    for name in ("index.html", "manifest.csv", "texts.md", "integration.md", "profile.json"):
        shutil.copy2(SRC / name, PKG / name)
    shutil.copytree(
        SRC / "audio", PKG / "audio",
        ignore=shutil.ignore_patterns("_work", "*.log"),
    )
    (PKG / "README_ДЛЯ_IT.md").write_text(README, encoding="utf-8")

    mp3s = list((PKG / "audio").rglob("*.mp3"))
    finals = [p for p in mp3s if not p.stem.endswith(("_main", "_whisper"))]
    print(f"package: {PKG}")
    print(f"mp3: {len(mp3s)} · final lines: {len(finals)}")

    if ZIP.exists():
        ZIP.unlink()
    with zipfile.ZipFile(ZIP, "w", compression=zipfile.ZIP_DEFLATED) as z:
        for p in sorted(PKG.rglob("*")):
            if p.is_file():
                z.write(p, p.relative_to(PKG_ROOT))
    print(f"zip: {ZIP} · {ZIP.stat().st_size / 1048576:.1f} MB")


if __name__ == "__main__":
    main()
