#!/usr/bin/env python3
"""Генерация озвучки Ориона голосом Edge TTS Dmitry.

Подход:
- реплика синтезируется целиком, чтобы сохранить естественные паузы Dmitry;
- длинные смысловые паузы («…», 3 секунды после «поднимите руку») вставляются
  между цельными частями;
- финальный акцент: за 0,4 с до последней трети добавляется люфт-пауза,
  начало звучит на 3% быстрее, финал — на 3% медленнее;
- темп задаётся в словах в минуту речи (без учёта вставленных пауз).

Запуск:
  uvx --with edge-tts python scripts/generate_dmitry_voice.py \
    --only s_0_01,s_0_02 --wpm 100,105,113 --out voiceover/prosody-test

По умолчанию voiceover/approved не перезаписывается.
"""

import argparse
import asyncio
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
IT = Path("/home/dablohlohlohfck/Work/Царь 2.0/Черновик_сценарий_и_ТЗ_2026-12-10/05_IT")
TTS = IT / "voice_production" / "orion_tts.json"
VOICE = "ru-RU-DmitryNeural"
SR = 48000

WORD_RE = re.compile(
    r"[A-Za-zА-Яа-яЁё0-9\u0301]+(?:[-'][A-Za-zА-Яа-яЁё0-9\u0301]+)*"
)


def words(text):
    return len(WORD_RE.findall(text or ""))


def run(cmd, **kwargs):
    subprocess.run(cmd, check=True, **kwargs)


def ffprobe_duration(path):
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", str(path)],
        capture_output=True, text=True, check=True,
    )
    return float(r.stdout.strip() or 0)


def to_wav(src, dst):
    run([
        "ffmpeg", "-y", "-loglevel", "error", "-i", str(src),
        "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s24le", str(dst),
    ])


def trim_edges(src, dst):
    """Убрать только ведущую/хвостовую тишину, внутренние паузы сохранить."""
    af = (
        "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,"
        "areverse,"
        "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,"
        "areverse"
    )
    run([
        "ffmpeg", "-y", "-loglevel", "error", "-i", str(src),
        "-af", af, "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s24le", str(dst),
    ])


def make_silence(dst, seconds):
    run([
        "ffmpeg", "-y", "-loglevel", "error",
        "-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=mono",
        "-t", f"{seconds:.3f}", "-c:a", "pcm_s24le", str(dst),
    ])


def stretch(src, dst, atempo):
    atempo = max(0.70, min(1.60, atempo))
    run([
        "ffmpeg", "-y", "-loglevel", "error", "-i", str(src),
        "-af", f"atempo={atempo:.5f}",
        "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s24le", str(dst),
    ])


def slice_audio(src, dst, start, end):
    run([
        "ffmpeg", "-y", "-loglevel", "error", "-i", str(src),
        "-af", f"atrim=start={start:.3f}:end={end:.3f},asetpts=PTS-STARTPTS",
        "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s24le", str(dst),
    ])


def process_profile(src, dst):
    af = (
        "rubberband=pitch=1.06:formant=preserved,"
        "highpass=f=80,"
        "equalizer=f=200:t=q:w=1:g=2.5,"
        "equalizer=f=3000:t=q:w=1.2:g=5,"
        "deesser=i=0.35,"
        "acompressor=threshold=-18dB:ratio=3:attack=10:release=120:makeup=2,"
        "loudnorm=I=-16:TP=-1.5:LRA=11"
    )
    run([
        "ffmpeg", "-y", "-loglevel", "error", "-i", str(src),
        "-af", af, "-ar", "44100", "-b:a", "192k", str(dst),
    ])


def split_long_pauses(text, cue_id):
    """Список (текст, пауза_после). Режем только по «…» и явным паузам."""
    text = re.sub(r"\s+", " ", text).strip()
    if cue_id == "s_0_01":
        text = text.replace("руку. …", "руку. <<PAUSE:3.0>>")
        text = text.replace("руку.…", "руку. <<PAUSE:3.0>>")
    text = text.replace("…", "<<PAUSE:0.8>>")

    parts = []
    for chunk in re.split(r"(<<PAUSE:[0-9.]+>>)", text):
        chunk = chunk.strip()
        if not chunk:
            continue
        m = re.fullmatch(r"<<PAUSE:([0-9.]+)>>", chunk)
        if m:
            if parts:
                parts[-1] = (parts[-1][0], float(m.group(1)))
            continue
        parts.append((chunk, 0.0))
    return parts


def find_prosody_split(wav):
    """Найти тишину около 70% длительности. Вернуть (секунда, длина_тишины)."""
    dur = ffprobe_duration(wav)
    if dur < 5:
        return None
    r = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(wav),
         "-af", "silencedetect=noise=-38dB:d=0.12", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    text = r.stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", text)]
    ends = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", text)]
    candidates = []
    for s, e in zip(starts, ends):
        mid = (s + e) / 2
        if 0.45 * dur <= mid <= 0.88 * dur:
            candidates.append((abs(mid - 0.70 * dur), mid, max(0.0, e - s)))
    if not candidates:
        return None
    _, mid, silence_dur = min(candidates)
    return mid, silence_dur


async def synth_edge(text, dst, retries=3):
    import edge_tts

    for attempt in range(1, retries + 1):
        try:
            communicate = edge_tts.Communicate(text, VOICE, rate="+0%", volume="+0%", pitch="+0Hz")
            with dst.open("wb") as f:
                async for chunk in communicate.stream():
                    if chunk["type"] == "audio":
                        f.write(chunk["data"])
            if dst.exists() and dst.stat().st_size > 1000:
                return
            raise RuntimeError("пустой аудиофайл")
        except Exception as exc:
            if attempt == retries:
                raise RuntimeError(f"Edge TTS не сработал для «{text[:60]}…»: {exc}") from exc
            await asyncio.sleep(1.2 * attempt)


def concat_files(files, dst):
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as f:
        for path in files:
            f.write(f"file '{Path(path).resolve()}'\n")
        list_path = f.name
    try:
        run([
            "ffmpeg", "-y", "-loglevel", "error",
            "-f", "concat", "-safe", "0", "-i", list_path,
            "-c", "copy", str(dst),
        ])
    finally:
        Path(list_path).unlink(missing_ok=True)


async def build_cue(cue, wpm_values, out_root, prosody=True, keep_raw=False):
    cue_id = cue["id"]
    text = cue.get("tts_text") or cue.get("text") or ""
    if not text:
        return []

    work = out_root / "_work" / cue_id
    work.mkdir(parents=True, exist_ok=True)
    parts = split_long_pauses(text, cue_id)
    total_words = words(text)
    fixed_pauses = sum(p for _, p in parts)

    # 1. Синтез цельных частей.
    speech_parts = []
    for i, (part_text, _) in enumerate(parts):
        mp3 = work / f"part_{i:02d}.mp3"
        wav = work / f"part_{i:02d}.wav"
        clean = work / f"part_{i:02d}.clean.wav"
        print(f"  {cue_id}: часть {i + 1}/{len(parts)} · {part_text[:65]}")
        await synth_edge(part_text, mp3)
        to_wav(mp3, wav)
        trim_edges(wav, clean)
        speech_parts.append(clean)

    raw_speech = sum(ffprobe_duration(p) for p in speech_parts)
    raw_wpm = (total_words / raw_speech * 60) if raw_speech else 0
    results = []

    for target in wpm_values:
        atempo = (target / raw_wpm) if raw_wpm else 1.0
        atempo = max(0.70, min(1.60, atempo))

        pieces_by_part = []
        extra_pause = 0.0
        if prosody and len(parts) == 1:
            split = find_prosody_split(speech_parts[0])
            if split:
                cut, silence_dur = split
                dur = ffprobe_duration(speech_parts[0])
                first = work / f"pros_first_{target}.wav"
                second = work / f"pros_second_{target}.wav"
                slice_audio(speech_parts[0], first, 0, cut)
                slice_audio(speech_parts[0], second, cut, dur)
                # Начало чуть быстрее, финал чуть медленнее.
                stretched = []
                for src, mult in ((first, 1.03), (second, 0.97)):
                    dst = work / f"{src.stem}_st.wav"
                    stretch(src, dst, atempo * mult)
                    stretched.append(dst)
                extra_pause = 0.40 if silence_dur < 0.40 else 0.20
                pieces_by_part = [[(stretched[0], extra_pause), (stretched[1], 0.0)]]
                print(f"  {cue_id}: акцент на 70% ({cut:.1f} с), люфт-пауза {extra_pause:.2f} с")

        if not pieces_by_part:
            for src in speech_parts:
                dst = work / f"{src.stem}_st_{target}.wav"
                stretch(src, dst, atempo)
                pieces_by_part.append([(dst, 0.0)])

        # Расставляем длинные паузы между частями.
        concat_list = []
        for i, (_, pause_after) in enumerate(parts):
            for piece, lift in pieces_by_part[i]:
                concat_list.append(piece)
                if lift:
                    sil = work / f"lift_{target}.wav"
                    if not sil.exists():
                        make_silence(sil, lift)
                    concat_list.append(sil)
            if pause_after:
                sil = work / f"long_{i}_{target}.wav"
                if not sil.exists():
                    make_silence(sil, pause_after)
                concat_list.append(sil)

        raw_concat = work / f"concat_{target}.wav"
        out_mp3 = out_root / cue_id / f"{target}.mp3"
        out_mp3.parent.mkdir(parents=True, exist_ok=True)
        concat_files(concat_list, raw_concat)
        process_profile(raw_concat, out_mp3)
        if keep_raw:
            shutil.copy2(raw_concat, out_mp3.with_suffix(".raw.wav"))

        final_dur = ffprobe_duration(out_mp3)
        speech_after = sum(
            ffprobe_duration(p) for part in pieces_by_part for p, _ in part
        )
        results.append({
            "id": cue_id,
            "target_wpm": target,
            "atempo": round(atempo, 4),
            "raw_wpm": round(raw_wpm, 2),
            "speech_duration": round(speech_after, 2),
            "fixed_pauses": round(fixed_pauses, 2),
            "lift_pause": round(extra_pause, 2),
            "total_duration": round(final_dur, 2),
            "articulation_wpm": round(total_words / speech_after * 60, 2) if speech_after else 0,
            "effective_wpm": round(total_words / final_dur * 60, 2) if final_dur else 0,
            "audio": str(out_mp3.relative_to(out_root)),
            "text": text,
        })
        print(f"  {cue_id}: {target} сл/мин речи → {final_dur:.2f} с "
              f"(факт. {results[-1]['effective_wpm']:.0f} с учётом пауз)")

    return results


def esc(s):
    return (s or "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def build_player(results, out_root):
    cues = {}
    for r in results:
        cues.setdefault(r["id"], []).append(r)

    rows = []
    for cue_id, items in cues.items():
        items = sorted(items, key=lambda x: x["target_wpm"])
        first = items[0]
        players = []
        old = ROOT / "voiceover" / "approved" / "audio" / f"{cue_id}.mp3"
        if old.exists():
            players.append(
                f'<div class="audio"><div class="file">Сейчас утверждено (113)</div>'
                f'<audio controls preload="none" src="../approved/audio/{cue_id}.mp3"></audio></div>'
            )
        raw = ROOT / "voiceover" / "audio" / "dmitry" / f"{cue_id}.wav"
        if raw.exists():
            players.append(
                f'<div class="audio"><div class="file">Исходник Dmitry</div>'
                f'<audio controls preload="none" src="../audio/dmitry/{cue_id}.wav"></audio></div>'
            )
        for r in items:
            players.append(
                f'<div class="audio"><div class="file">{r["target_wpm"]} сл/мин речи · '
                f'{r["total_duration"]} с · факт. {r["effective_wpm"]} сл/мин с паузами</div>'
                f'<audio controls preload="none" src="{cue_id}/{r["target_wpm"]}.mp3"></audio></div>'
            )
        rows.append(
            f'<div class="cue"><div class="cid">{cue_id} · {words(first["text"])} слов</div>'
            f'<div class="text">{esc(first["text"])}</div>'
            f'<div class="grid">{"".join(players)}</div></div>'
        )

    html = f"""<!doctype html><html lang="ru"><head><meta charset="utf-8">
<title>Орион · тест подачи Dmitry</title>
<style>
:root{{--bg:#03060d;--panel:#0c1626;--line:#26344d;--gold:#e8b85c;--cyan:#7ad8e8;--text:#eef3fb;--muted:#9aa8bf}}
*{{box-sizing:border-box}} body{{margin:0;background:radial-gradient(900px 600px at 70% 0%,#0c1b2f,#03060d 60%);color:var(--text);font:15px/1.5 "Noto Sans",Arial,sans-serif}}
.wrap{{max-width:1100px;margin:0 auto;padding:36px 24px 100px}}
h1{{font:700 34px/1.1 Montserrat,Arial;margin:0 0 8px}} p{{color:var(--muted)}}
.note{{border-left:3px solid var(--gold);background:rgba(232,184,92,.07);padding:12px 16px;border-radius:0 10px 10px 0;margin:16px 0;color:#d9e2f0}}
.cue{{background:linear-gradient(180deg,rgba(13,24,42,.95),rgba(7,14,27,.9));border:1px solid var(--line);border-radius:14px;padding:16px;margin:16px 0}}
.cid{{font:600 10px "Noto Sans Mono",monospace;letter-spacing:.12em;color:var(--cyan)}}
.text{{margin:6px 0 12px;font-size:14px}} .grid{{display:grid;grid-template-columns:1fr 1fr;gap:12px}} @media(max-width:800px){{.grid{{grid-template-columns:1fr}}}}
.file{{font:600 9px "Noto Sans Mono",monospace;color:var(--muted);margin-bottom:4px}} audio{{width:100%;filter:invert(.92) hue-rotate(180deg)}}
</style></head><body><div class="wrap">
<h1>Dmitry · тест подачи</h1>
<p>Исправлены ударения: та́ймеры, се́ктор, ба́ллов. Пауза 3 секунды после «поднимите руку» в s_0_01. Финальный акцент: люфт-пауза 0,2–0,4 с около последней трети, начало на 3% быстрее, финал на 3% медленнее.</p>
<div class="note">Четыре варианта темпа речи. В утверждённом профиле уже стоит 113, поэтому 100 звучит медленнее текущего. Сравните и скажите, какой оставить — после этого сгенерирую остальные реплики.</div>
{''.join(rows)}
</div></body></html>"""
    (out_root / "index.html").write_text(html, encoding="utf-8")


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", default="", help="id через запятую; пусто = все")
    parser.add_argument("--wpm", default="100,105,113", help="темпы речи через запятую")
    parser.add_argument("--out", default="voiceover/prosody-test", help="папка результата")
    parser.add_argument("--no-prosody", action="store_true", help="без финального акцента")
    parser.add_argument("--keep-raw", action="store_true")
    args = parser.parse_args()

    try:
        import edge_tts  # noqa: F401
    except ImportError:
        print("Нет edge-tts. Запустите через:\n"
              "  uvx --with edge-tts python scripts/generate_dmitry_voice.py ...", file=sys.stderr)
        raise SystemExit(2)

    data = json.loads(TTS.read_text(encoding="utf-8"))
    cues = data.get("script", [])
    if args.only:
        wanted = {x.strip() for x in args.only.split(",") if x.strip()}
        cues = [c for c in cues if c.get("id") in wanted]
    if not cues:
        raise SystemExit("Не найдено ни одной реплики.")

    wpm_values = [int(x) for x in args.wpm.split(",") if x.strip()]
    out_root = (ROOT / args.out).resolve()
    out_root.mkdir(parents=True, exist_ok=True)

    all_results = []
    for cue in cues:
        print(f"\n{cue['id']}: {cue.get('text', '')[:80]}")
        all_results.extend(await build_cue(
            cue, wpm_values, out_root,
            prosody=not args.no_prosody, keep_raw=args.keep_raw,
        ))

    (out_root / "report.json").write_text(
        json.dumps(all_results, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    build_player(all_results, out_root)
    print(f"\nГотово: {out_root}")
    print(f"Плеер: {out_root / 'index.html'}")


if __name__ == "__main__":
    asyncio.run(main())
