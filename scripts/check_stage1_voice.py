#!/usr/bin/env python3
"""Проверить, что все голосовые ID этапа 1 есть в приложении."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STAGE = json.loads((ROOT / "server" / "content" / "stage1.json").read_text(encoding="utf-8"))
VOICE = ROOT / "server" / "public" / "voice" / "stage1"

ids = set()
for key in ("opening", "intro", "cards", "reveals", "scores", "timer", "results", "report", "intercepts", "bets"):
    ids.update(STAGE.get("voiceCatalog", {}).get(key, []))
for card in STAGE["cards"]:
    for key in ("voice", "revealVoice"):
        if card.get(key):
            ids.add(card[key])
    ids.update(card.get("hintVoices") or [])
for n in range(1, 7):
    ids.add(f"s_1_51_{n}")

missing = sorted(x for x in ids if not (VOICE / f"{x}.mp3").exists())
print(f"Проверено ID: {len(ids)}")
print(f"Нет файлов: {len(missing)}")
for x in missing:
    print("  MISSING", x)
