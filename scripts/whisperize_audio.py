#!/usr/bin/env python3
"""Приближение шёпота из обычной речи.

Не настоящий TTS-шёпот: Edge такой стиль не отдаёт. Скрипт разрушает
гармоническую структуру (рандомизация фазы), убирает низ, добавляет
лёгкое дыхание и выравнивает уровень. Получается «шёпотное» звучание.

Запуск:
  uvx --with numpy --with scipy --with soundfile python scripts/whisperize_audio.py \
    in.wav out.wav
"""

import argparse

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, istft, sosfilt, stft


def whisperize(x, sr, seed=42, phase_mix=0.12, noise=0.006, highpass=260):
    rng = np.random.default_rng(seed)
    x = x.astype(np.float32) / 32768.0
    f, t, z = stft(x, fs=sr, nperseg=1024, noverlap=768, window="hann")
    mag = np.abs(z)
    original = np.angle(z)
    random_phase = rng.uniform(-np.pi, np.pi, mag.shape)
    mixed = phase_mix * original + (1.0 - phase_mix) * random_phase
    z2 = mag * np.exp(1j * mixed)
    _, y = istft(z2, fs=sr, nperseg=1024, noverlap=768, window="hann")
    y = y[: len(x)]
    if len(y) < len(x):
        y = np.pad(y, (0, len(x) - len(y)))

    sos = butter(4, highpass / (sr / 2), btype="high", output="sos")
    y = sosfilt(sos, y)
    y = y + rng.normal(0, noise, len(y))

    peak = float(np.max(np.abs(y))) or 1.0
    y = y / peak * 0.9
    return (y * 32767).astype(np.int16)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("src")
    parser.add_argument("dst")
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--phase-mix", type=float, default=0.12)
    parser.add_argument("--noise", type=float, default=0.006)
    parser.add_argument("--highpass", type=int, default=260)
    args = parser.parse_args()

    sr, x = wavfile.read(args.src)
    if x.ndim > 1:
        x = x[:, 0]
    out = whisperize(
        x, sr, seed=args.seed, phase_mix=args.phase_mix,
        noise=args.noise, highpass=args.highpass,
    )
    wavfile.write(args.dst, sr, out)
    print(f"written {args.dst} · {len(out) / sr:.2f}s")


if __name__ == "__main__":
    main()
