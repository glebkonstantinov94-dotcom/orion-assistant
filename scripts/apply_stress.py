#!/usr/bin/env python3
"""Применить словарь ударений к tts_text всех реплик.

Источник: 05_IT/voice_production/orion_tts.json
Словарь: 05_IT/voice_production/orion_stress_dictionary.json
Копия:    voiceover/script/voiceover.json (если есть)

По умолчанию только показывает изменения (--check). Для записи: --write.
Перед записью создаётся резервная копия .bak-YYYYMMDD-HHMMSS.
"""

import argparse
import json
import re
import shutil
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
IT = Path("/home/dablohlohlohfck/Work/Царь 2.0/Черновик_сценарий_и_ТЗ_2026-12-10/05_IT")
DICT = IT / "voice_production" / "orion_stress_dictionary.json"
TTS = IT / "voice_production" / "orion_tts.json"
REVIEW = ROOT / "voiceover" / "script" / "voiceover.json"

# Слово может уже содержать combining acute (U+0301).
WORD_RE = re.compile(r"[А-Яа-яЁё\u0301\-]+")


def load(path):
    with path.open(encoding="utf-8") as f:
        return json.load(f)


def apply_phrases(text, phrases):
    # Длинные фразы первыми, чтобы не разбить составные термины.
    for key, value in sorted(phrases.items(), key=lambda kv: len(kv[0]), reverse=True):
        if key in text:
            text = text.replace(key, value)
    return text


def apply_words(text, words):
    def repl(match):
        raw = match.group(0)
        base = raw.replace("\u0301", "")
        marked = words.get(base.lower())
        if marked is None:
            return raw
        if base[:1].isupper():
            marked = marked[:1].upper() + marked[1:]
        return marked

    return WORD_RE.sub(repl, text)


def transform(text, words, phrases):
    return apply_words(apply_phrases(text or "", phrases), words)


def iter_items(tts):
    for key in ("script", "qa", "fallbacks"):
        for item in tts.get(key, []):
            if isinstance(item, dict):
                yield item


def write_json(path, data, backup=True):
    if backup and path.exists():
        stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
        shutil.copy2(path, path.with_name(path.name + f".bak-{stamp}"))
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--write", action="store_true", help="записать изменения")
    parser.add_argument("--quiet", action="store_true", help="не печатать каждую правку")
    args = parser.parse_args()

    dictionary = load(DICT)
    words = dictionary.get("words", {})
    phrases = dictionary.get("phrases", {})
    tts = load(TTS)

    changes = []
    for item in iter_items(tts):
        before = item.get("tts_text", "")
        after = transform(before, words, phrases)
        if before != after:
            changes.append((item.get("id", "?"), before, after))
            item["tts_text"] = after

    print(f"Реплик с изменениями: {len(changes)}")
    if not args.quiet:
        for cid, before, after in changes:
            print(f"\n[{cid}]")
            print("  было:  ", before)
            print("  стало:", after)

    if args.write and changes:
        write_json(TTS, tts)
        if REVIEW.exists():
            review = load(REVIEW)
            by_id = {x.get("id"): x for x in review.get("items", [])}
            for cid, _, after in changes:
                if cid in by_id:
                    by_id[cid]["tts_text"] = after
            write_json(REVIEW, review)
        print(f"\nЗаписано: {TTS}")
        if REVIEW.exists():
            print(f"Обновлено: {REVIEW}")
    elif not args.write:
        print("\nЭто проверка. Для записи добавьте --write.")


if __name__ == "__main__":
    main()
