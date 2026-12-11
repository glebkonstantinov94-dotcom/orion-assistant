# Финальное утверждение голоса

**Утверждён вариант 02.**

- Голос: Edge TTS Dmitry (`ru-RU-DmitryNeural`).
- Без меток ударения (combining acute), потому что Edge читает их как лишний
  звук «э»: «ориоэн», «секундоэ».
- Темп в полном пакете: **105 слов/мин** (в тестовой фразе 02 был +18%, но на длинных репликах это давало 149 слов/мин — слишком быстро).
- Pitch: **−8 Гц**.
- Без тембровой обработки (pitch/EQ/компрессор не применяются).

Файлы:

- `01_reference.mp3` — эталон `voiceover/samples/01_dmitry`, 10,75 с, 95 слов/мин.
- `02_plain_matched.mp3` — утверждённый вариант, 10,87 с.
- `03_plain_current.mp3` — отклонённый медленный вариант.
- `04_marked_matched.mp3` — отклонённый вариант с метками.

Перегенерировать этап 1:

```bash
cd /home/dablohlohlohfck/Work/orion-assistant
uvx --with edge-tts python scripts/generate_raw_stage1.py --force
python3 scripts/finalize_raw_stage1.py
python3 scripts/build_raw_player.py
python3 scripts/build_voiceover_review.py
```
