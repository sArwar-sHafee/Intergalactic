// Each surface gets a repeatable composition, with instrumentation chosen by its environment.
const palettes = {
  earth: { root: 50, chords: [[0, 7, 14, 18], [-5, 2, 12, 16], [-2, 5, 12, 17], [-7, 0, 9, 14]],
    notes: [0, 2, 4, 7, 9], air: 720, airLevel: 0.039, swell: 0.66, chime: 0.024 },
  ice: { root: 45, chords: [[0, 7, 14, 19], [-3, 4, 11, 16], [2, 9, 14, 21], [-5, 2, 9, 16]],
    notes: [0, 2, 7, 9, 12], air: 1280, airLevel: 0.024, swell: 0.46, chime: 0.036 },
  stellar: { root: 40, chords: [[0, 7, 12, 15], [-2, 5, 10, 17], [1, 8, 13, 20], [-5, 2, 9, 14]],
    notes: [0, 1, 3, 7, 8], air: 170, airLevel: 0.069, swell: 0.75, chime: 0.020 },
  volcanic: { root: 43, chords: [[0, 7, 12, 15], [-4, 3, 8, 15], [-2, 5, 10, 17], [-7, 0, 7, 12]],
    notes: [0, 3, 5, 7, 10], air: 220, airLevel: 0.059, swell: 0.66, chime: 0.022 },
  ocean: { root: 47, chords: [[0, 7, 12, 16], [-3, 4, 11, 15], [-5, 2, 7, 16], [2, 9, 14, 19]],
    notes: [0, 2, 4, 7, 9], air: 480, airLevel: 0.051, swell: 0.88, chime: 0.021 },
  clouds: { root: 48, chords: [[0, 7, 12, 19], [3, 10, 15, 22], [-2, 5, 10, 17], [-5, 2, 9, 14]],
    notes: [0, 3, 5, 7, 10], air: 425, airLevel: 0.035, swell: 0.52, chime: 0.026 },
  rocky: { root: 45, chords: [[0, 7, 12, 15], [-5, 2, 7, 14], [-3, 4, 9, 16], [2, 9, 14, 17]],
    notes: [0, 3, 7, 10, 12], air: 320, airLevel: 0.022, swell: 0.38, chime: 0.024 },
  pulsar: { root: 42, chords: [[0, 7, 12, 18], [-3, 4, 9, 16], [2, 9, 14, 17], [-5, 2, 7, 14]],
    notes: [0, 3, 6, 7, 10], air: 270, airLevel: 0.032, swell: 0.63, chime: 0.023 }
};

export function getSurfaceMusicTheme(destination, profile) {
  if (destination.id === 'earth') return 'earth';
  if (destination.id === 'uranus' || destination.id === 'neptune') return 'ice';
  switch (profile.geology) {
    case 'photosphere': return 'stellar';
    case 'pulsar': return 'pulsar';
    case 'ice':
    case 'ice-rock':
    case 'comet': return 'ice';
    case 'sulfur':
    case 'lava':
    case 'haze': return 'volcanic';
    case 'ocean': return 'ocean';
    case 'clouds': return 'clouds';
    default: return 'rocky';
  }
}

function randomFor(id) {
  let seed = 2166136261;
  for (const character of id) seed = Math.imul(seed ^ character.codePointAt(0), 16777619);
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const frequencyFor = (note) => 440 * 2 ** ((note - 69) / 12);

function tone(ctx, output, { at, length, pitch, level, pan = 0, type = 'sine',
  attack = 0.1, release = length / 2, finalPitch = pitch, detune = 0 }) {
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();
  const balance = ctx.createStereoPanner();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(pitch, at);
  oscillator.frequency.exponentialRampToValueAtTime(finalPitch, at + length);
  oscillator.detune.value = detune;
  envelope.gain.setValueAtTime(0, at);
  envelope.gain.linearRampToValueAtTime(level, at + attack);
  envelope.gain.setTargetAtTime(0, at + length - release, release / 6);
  envelope.gain.linearRampToValueAtTime(0, at + length);
  balance.pan.value = pan;
  oscillator.connect(envelope).connect(balance).connect(output);
  oscillator.start(at);
  oscillator.stop(at + length);
}

function addAir(ctx, output, palette, duration, random) {
  const noise = ctx.createBuffer(2, ctx.length, ctx.sampleRate);
  const cycle = noise.length / 2;
  for (let channel = 0; channel < noise.numberOfChannels; channel++) {
    const samples = noise.getChannelData(channel);
    for (let i = 0; i < cycle; i++) {
      const seconds = i / ctx.sampleRate;
      const phase = 2 * Math.PI * seconds / duration;
      const tide = 0.62 + palette.swell * (0.22 * Math.sin(4 * phase + channel * 0.7) + 0.14 * Math.sin(7 * phase));
      samples[i] = samples[i + cycle] = (2 * random() - 1) * tide;
    }
  }
  const source = ctx.createBufferSource();
  source.buffer = noise;
  const warmth = ctx.createBiquadFilter();
  warmth.type = 'lowpass';
  warmth.frequency.value = palette.air;
  warmth.Q.value = 0.25;
  const airGain = ctx.createGain();
  airGain.gain.value = palette.airLevel;
  source.connect(warmth).connect(airGain).connect(output);
  source.start();
}

function addEnvironment(ctx, output, theme, time, duration, random) {
  if (theme === 'earth') {
    // Short slurred whistles in intermittent phrases sit above the wind bed.
    for (let phrase = 0; phrase < 8; phrase++) {
      const start = time + phrase * duration / 8 + random() * 2;
      const base = 1550 + random() * 1200;
      const pan = random() * 1.45 - 0.725;
      for (let call = 0; call < 3; call++) {
        const pitch = base * (0.82 + random() * 0.38);
        const at = start + call * (0.12 + 0.045 * phrase % 0.09);
        const length = 0.055 + random() * 0.075;
        const level = 0.027 + random() * 0.015;
        const finalPitch = pitch * (call === 1 ? 1.3 : 0.72);
        tone(ctx, output, { at, pitch, finalPitch, length, level, pan, attack: 0.012, release: length - 0.02 });
        tone(ctx, output, { at, pitch: pitch * 2, finalPitch: finalPitch * 2, length, level: level * 0.13,
          pan, attack: 0.012, release: length - 0.02 });
      }
    }
  } else if (theme === 'stellar' || theme === 'volcanic' || theme === 'pulsar') {
    const pulses = theme === 'pulsar' ? 20 : 11;
    for (let i = 0; i < pulses; i++) {
      const pitch = 45 + random() * 35;
      tone(ctx, output, { at: time + (i + random() * 0.4) * duration / pulses, length: 1.6,
        pitch, finalPitch: pitch * 0.58, level: 0.02, pan: random() - 0.5,
        type: 'triangle', attack: 0.26, release: 1.2 });
    }
  }
}

export async function renderSurfaceMusic(destinationId, theme) {
  const OfflineContext = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OfflineContext) throw new Error('Offline Web Audio is unavailable');
  const palette = palettes[theme];
  const random = randomFor(destinationId);
  const seconds = 36 + 4 * Math.floor(random() * 4);
  const samplesPerSecond = 24000;
  const frames = samplesPerSecond * seconds;
  // Render a lead-in cycle so notes and effects can carry across the loop seam.
  const ctx = new OfflineContext(2, frames * 2, samplesPerSecond);
  addAir(ctx, ctx.destination, palette, seconds, random);
  const music = ctx.createGain();
  music.gain.value = 0.75;
  music.connect(ctx.destination);
  const echo = ctx.createDelay();
  echo.delayTime.value = 0.64 + random() * 0.45;
  const echoGain = ctx.createGain();
  echoGain.gain.value = 0.25;
  music.connect(echo).connect(echoGain).connect(ctx.destination);

  const root = palette.root + Math.floor(random() * 8) - 3;
  const rotation = Math.floor(random() * palette.chords.length);
  const bar = seconds / palette.chords.length;
  const pad = [];
  const melody = [];
  for (let i = 0; i < palette.chords.length; i++) {
    const chord = palette.chords[(i + rotation) % palette.chords.length];
    for (const [voice, interval] of chord.entries()) {
      const pitch = frequencyFor(root + interval);
      const pan = [-0.3, 0.36, -0.43, 0.31][voice];
      pad.push({ at: i * bar, pitch, pan, level: 0.053 / Math.sqrt(voice + 1),
        length: bar + 4.4, attack: 3.2, release: 4.9 });
      pad.push({ at: i * bar, pitch: pitch * (voice > 1 ? 2 : 1), pan: -pan, level: 0.014,
        detune: 3 + random() * 5, type: voice < 2 ? 'triangle' : 'sine',
        length: bar + 4.4, attack: 3.8, release: 5.3 });
    }
    for (let note = 0; note < 2; note++) {
      const interval = palette.notes[Math.floor(random() * palette.notes.length)];
      const pitch = frequencyFor(root + interval + 24);
      const at = i * bar + bar * (0.13 + note * 0.47 + random() * 0.2);
      const pan = random() * 1.05 - 0.525;
      melody.push({ at, pitch, pan, level: palette.chime, length: 5.2, attack: theme === 'ice' ? 0.22 : 0.5, release: 4.6 });
      melody.push({ at, pitch: pitch * (theme === 'ice' ? 2.004 : 2), pan: -pan,
        level: palette.chime * 0.28, length: 2.6, attack: 0.16, release: 2.32 });
    }
  }
  for (const time of [0, seconds]) {
    for (const note of [...pad, ...melody]) tone(ctx, music, { ...note, at: note.at + time });
    addEnvironment(ctx, ctx.destination, theme, time, seconds, randomFor(`${destinationId}:environment`));
  }

  const rendered = await ctx.startRendering();
  const loop = ctx.createBuffer(2, frames, samplesPerSecond);
  for (let channel = 0; channel < loop.numberOfChannels; channel++) {
    loop.copyToChannel(rendered.getChannelData(channel).subarray(frames), channel);
  }
  return loop;
}
