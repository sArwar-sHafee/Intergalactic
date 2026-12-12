"""Arrange the credited recordings into loopable tracks for the galaxy catalog."""

import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import subprocess

import numpy as np


PROJECT = Path(__file__).resolve().parents[1]
RATE = 24000
DURATION = 72
SOURCE_NAMES = (
    "New Direction",
    "Deep Relaxation",
    "Music for Manatees",
    "Tranquility Base",
    "Peace of Mind",
    "Ethereal Relaxation",
)
CHORDS = (
    (0, 5, 9, 7),
    (0, 7, 5, 3),
    (0, 3, 8, 5),
    (0, 2, 7, 5),
    (0, 8, 5, 10),
)


def catalog_ids():
    command = """
import { GALAXIES } from './components/index.js';
console.log(JSON.stringify(GALAXIES.map(galaxy => galaxy.id)));
"""
    return json.loads(subprocess.check_output(["node", "--input-type=module", "-e", command], cwd=PROJECT))


def decode_source(path):
    data = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(path), "-t", "40", "-af", "lowpass=f=3800",
        "-ar", str(RATE), "-ac", "2", "-f", "f32le", "-"
    ])
    source = np.frombuffer(data, dtype="<f4").reshape(-1, 2)
    if source.shape[0] < RATE * 26:
        raise ValueError(f"{path} needs at least 26 seconds of audio")
    return source


def recording_layer(source, time, random):
    source_seconds = len(source) / RATE
    width = min(source_seconds - 2, random.uniform(23, 32))
    start = random.uniform(0.6, source_seconds - width - 0.4)
    overlap = 3.2
    speed = (width - overlap) / DURATION
    phase = time * speed
    source_time = np.arange(len(source)) / RATE
    a = np.column_stack([
        np.interp(start + overlap + phase, source_time, channel) for channel in source.T
    ])
    blend = np.clip((phase - (width - 2 * overlap)) / overlap, 0, 1)
    fade = ((1 - np.cos(np.pi * blend)) / 2)[:, None]
    b = np.column_stack([
        np.interp(start + blend * overlap, source_time, channel) for channel in source.T
    ])
    return a * (1 - fade) + b * fade, speed


def pad_layer(time, melody, random, source, stretch):
    mono = source[RATE * 3:RATE * 15].mean(axis=1)
    spectrum = np.abs(np.fft.rfft(mono * np.hanning(len(mono))))
    frequencies = np.fft.rfftfreq(len(mono), d=1 / RATE)
    selection = (frequencies >= 65) & (frequencies <= 260)
    pitch = frequencies[selection][spectrum[selection].argmax()] * stretch
    while pitch < 53:
        pitch *= 2
    voicing = (0, 7, 12, 19 if melody % 2 else 24)
    result = np.zeros((len(time), 2), dtype=np.float32)
    phrase = DURATION / 4
    for bar, step in enumerate(CHORDS[melody % len(CHORDS)]):
        phase = ((time - (bar + 0.25) * phrase + DURATION / 2) % DURATION) - DURATION / 2
        envelope = np.cos(np.minimum(np.abs(phase) / (phrase * 0.78), 1) * np.pi / 2) ** 2
        for voice, interval in enumerate(voicing):
            frequency = round(pitch * 2 ** ((step + interval) / 12) * DURATION) / DURATION
            phase_offset = random.uniform(0, 2 * np.pi)
            drift = 0.16 * np.sin(time * 2 * np.pi * (voice + 1) / DURATION + phase_offset)
            angle = 2 * np.pi * frequency * time + drift + phase_offset
            tone = (np.sin(angle) + 0.14 * np.sin(2 * angle)) * envelope * (0.036 / (voice + 1) ** 0.75)
            pan = random.uniform(-0.53, 0.53)
            result[:, 0] += tone * np.sqrt((1 - pan) / 2)
            result[:, 1] += tone * np.sqrt((1 + pan) / 2)
    return result


def write_track(mix, track_id, artist, output):
    subprocess.run([
        "ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-",
        "-codec:a", "libmp3lame", "-b:a", "48k", "-metadata", f"title=Intergalactic · {track_id}",
        "-metadata", f"artist={artist}", str(output / f"{track_id}.mp3"),
    ], input=np.asarray(mix, dtype="<f4").tobytes(), check=True)


def build(job, sources, output):
    index, galaxy_id = job
    random = np.random.default_rng(index * 65537 + 1341)
    time = np.arange(RATE * DURATION) / RATE
    source = sources[index % len(sources)]
    recording, stretch = recording_layer(source, time, random)
    rms = np.sqrt(np.mean(recording ** 2))
    recording *= min(1.3, 0.043 / max(rms, 0.001))
    mix = recording + pad_layer(time, index // len(sources) + index, random, source, stretch)
    level = np.sqrt(np.mean(mix ** 2))
    mix *= min(0.073 / max(level, 0.001), 0.43 / np.max(np.abs(mix)))
    write_track(mix, galaxy_id, "Intergalactic arrangement with music by Kevin MacLeod", output)
    return galaxy_id


def build_intergalactic(output):
    random = np.random.default_rng(1977)
    time = np.arange(RATE * DURATION) / RATE
    cycle = 2 * np.pi * time / DURATION
    mix = np.zeros((len(time), 2))
    chords = ((38, 50, 57, 64, 65), (34, 53, 57, 60, 62), (41, 53, 57, 60, 67), (36, 48, 55, 62, 64))
    phrase = DURATION / len(chords)

    for bar, chord in enumerate(chords):
        distance = (time - bar * phrase + DURATION / 2) % DURATION - DURATION / 2
        envelope = np.cos(np.minimum(np.abs(distance) / (phrase * 0.85), 1) * np.pi / 2) ** 2
        for voice, note in enumerate(chord):
            # Quantize the pad frequencies to whole cycles for a continuous loop.
            frequency = round(440 * 2 ** ((note - 69) / 12) * DURATION) / DURATION
            phase = 2 * np.pi * frequency * time + random.uniform(0, 2 * np.pi)
            drift = 0.48 * np.sin((voice + 1) * cycle + 1.4 * bar)
            pan = 0.48 * np.sin(cycle + (voice + bar) * 1.6)
            tone = envelope * (np.sin(phase + drift) + 0.24 * np.sin(2 * phase - drift))
            tone *= 0.086 / (1 + 0.32 * voice)
            mix[:, 0] += tone * np.sqrt((1 - pan) / 2)
            mix[:, 1] += tone * np.sqrt((1 + pan) / 2)

    chimes = ((3.8, 69), (11.2, 76), (21.1, 65), (29.4, 72),
              (39.8, 69), (47.3, 67), (56.4, 62), (65.6, 69))
    for index, (start, note) in enumerate(chimes):
        frequency = 440 * 2 ** ((note - 69) / 12)
        age = (time - start) % DURATION
        envelope = np.minimum(age / 0.14, 1) * np.exp(-age / 2.4)
        envelope *= np.clip((14 - age) / 2, 0, 1)
        phase = 2 * np.pi * frequency * age
        tone = 0.026 * envelope * (np.sin(phase) + 0.14 * np.sin(2.01 * phase))
        primary = index % 2
        mix[:, primary] += tone
        mix[:, 1 - primary] += 0.47 * np.roll(tone, RATE // 2)

    rms = np.sqrt(np.mean(mix ** 2))
    mix *= min(0.058 / rms, 0.33 / np.max(np.abs(mix)))
    write_track(mix, "intergalactic", "Intergalactic original synth composition", output)


def build_milky_way(output):
    time = np.arange(RATE * DURATION) / RATE
    chord_sets = (
        ((45, 52, 59, 64), (42, 49, 57, 64), (38, 50, 57, 61), (40, 52, 56, 62)),
        ((38, 50, 57, 64), (34, 53, 57, 62), (41, 53, 60, 67), (36, 48, 55, 62)),
    )
    tracks = (("milky_way", (69, 76, 71, 73, 69, 64, 66, 71)),
              ("milky_way-cinematic", (69, 74, 72, 77, 67, 72, 67, 64)))
    for style, ((track, melody), chords) in enumerate(zip(tracks, chord_sets)):
        left = np.zeros_like(time)
        right = np.zeros_like(time)
        for index, chord in enumerate(chords):
            distance = (time - (index * 18 + 8) + 36) % DURATION - 36
            envelope = np.cos(np.minimum(np.abs(distance) / 15, 1) * np.pi / 2) ** 2
            for voice, note in enumerate(chord):
                frequency = round(440 * 2 ** ((note - 69) / 12) * DURATION) / DURATION
                phase = 2 * np.pi * frequency * time + voice * 0.53
                modulation = 0.30 * np.sin(2 * np.pi * (voice + 3) * time / DURATION + index)
                tone = (np.sin(phase + modulation) + 0.14 * np.sin(phase * 2)) * envelope
                tone *= 0.049 / (1 + voice * 0.28)
                left += tone * (0.88 + 0.1 * np.sin(voice + index))
                right += tone * (0.88 - 0.1 * np.sin(voice + index))

        for index, note in enumerate(melody):
            start = index * 9 + (3.0 if index % 2 == 0 else 1.4)
            age = (time - start) % DURATION
            frequency = 440 * 2 ** ((note - 69) / 12)
            phase = 2 * np.pi * frequency * age
            if style == 0:
                attack = np.minimum(age / 0.035, 1)
                voice = np.sin(phase) + 0.34 * np.sin(2.002 * phase) * np.exp(-age / 0.86)
            else:
                attack = np.sin(np.minimum(age / 1.8, 1) * np.pi / 2) ** 2
                voice = np.sin(phase + 0.45 * np.sin(2 * np.pi * 0.67 * age)) + 0.22 * np.sin(2 * phase)
            tone = 0.14 * attack * np.exp(-age / (1.9 + 1.4 * style)) * np.clip((13 - age) / 2, 0, 1) * voice
            left += tone * 0.72 + np.roll(tone, int(RATE * 0.63)) * 0.19
            right += tone * 0.60 + np.roll(tone, int(RATE * 0.39)) * 0.28

        if style == 1:
            age = time % 4.5
            pulse = 0.027 * np.sin(2 * np.pi * 49 * age) * np.minimum(age / 0.28, 1) * np.exp(-age / 0.6)
            pulse *= np.clip((4.5 - age) / 0.2, 0, 1)
            left += pulse
            right += pulse
        mix = np.column_stack((left, right))
        mix *= min(0.063 / np.sqrt(np.mean(mix ** 2)), 0.36 / np.max(np.abs(mix)))
        write_track(mix, track, "Intergalactic original composition", output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("recordings", nargs="?", type=Path, help="Directory containing the six credited MP3 recordings")
    parser.add_argument("--milky-way-only", action="store_true", help="Build the original Milky Way tracks")
    args = parser.parse_args()
    if not args.milky_way_only and args.recordings is None:
        parser.error("provide a recordings directory or use --milky-way-only")
    output = PROJECT / "assets" / "audio"
    output.mkdir(parents=True, exist_ok=True)
    build_milky_way(output)
    if args.milky_way_only:
        return
    sources = [decode_source(args.recordings / f"{title}.mp3") for title in SOURCE_NAMES]
    jobs = [(index, galaxy_id) for index, galaxy_id in enumerate(catalog_ids())
            if galaxy_id not in {"milky_way", "m87"}]
    with ThreadPoolExecutor(max_workers=3) as pool:
        for galaxy_id in pool.map(lambda job: build(job, sources, output), jobs):
            print(f"Built {galaxy_id}.mp3", flush=True)
    build_intergalactic(output)
    print("Built intergalactic.mp3", flush=True)


if __name__ == "__main__":
    main()
