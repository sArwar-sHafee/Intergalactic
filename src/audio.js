import { preferences, state } from './state.js';
import { getSurfaceMusicTheme, renderSurfaceMusic } from './surface-music.js';

const fadeSeconds = 2;
let soundtrackId;
let surfaceSoundtrack;
let currentTrack;
let pendingTrack;
let fadingTrack;
let fadeTimer;
let muteTimer;

function ramp(gain, value, now, duration) {
  gain.cancelScheduledValues(now);
  gain.setValueAtTime(gain.value, now);
  gain.linearRampToValueAtTime(value, now + duration);
}

function releaseTrack(track) {
  if (!track) return;
  pauseTrack(track);
  if (track.media) {
    track.media.removeAttribute('src');
    track.media.load();
  }
  track.source?.disconnect();
  track.gain?.disconnect();
}

function pauseTrack(track) {
  if (track?.media) {
    track.media.pause();
  } else if (track?.source) {
    track.offset = (track.offset + track.gain.context.currentTime - track.startedAt) % track.buffer.duration;
    track.source.stop();
    track.source.disconnect();
    track.source = null;
  }
}

async function playTrack(ctx, track) {
  if (track.media) {
    if (track.media.paused) await track.media.play();
  } else if (!track.source) {
    const source = ctx.createBufferSource();
    source.buffer = track.buffer;
    source.loop = true;
    source.connect(track.gain);
    track.startedAt = ctx.currentTime;
    source.start(track.startedAt, track.offset);
    track.source = source;
  }
}

export const audioEngine = {
  ctx: null,
  masterGain: null,
  initialized: false,

  init() {
    if (this.initialized) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
      this.initialized = true;
    } catch (e) {}
  },

  setEnabled(enabled) {
    if (enabled && !this.initialized) this.init();
    if (!this.ctx || !this.masterGain) return;
    clearTimeout(muteTimer);
    ramp(this.masterGain.gain, enabled ? 0.72 : 0, this.ctx.currentTime, 0.3);
    if (enabled) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      this.playSoundtrack();
      return;
    }
    releaseTrack(pendingTrack);
    pendingTrack = null;
    muteTimer = setTimeout(() => pauseTrack(currentTrack), 350);
  },

  setSoundtrack(galaxyId) {
    const trackId = galaxyId ?? 'intergalactic';
    if (soundtrackId === trackId && !surfaceSoundtrack) return;
    surfaceSoundtrack = null;
    soundtrackId = trackId;
    this.playSoundtrack();
  },

  setSurfaceSoundtrack(destination, profile) {
    surfaceSoundtrack = { id: destination.id, theme: getSurfaceMusicTheme(destination, profile) };
    this.playSoundtrack();
  },

  async playSoundtrack() {
    if (!preferences.audioEnabled || !this.ctx) return;
    const zone = soundtrackId ?? state.currentGalaxyId;
    const surface = surfaceSoundtrack;
    const trackId = surface ? `surface:${surface.id}`
      : zone === 'milky_way' && preferences.milkyWayMusic === 'cinematic' ? 'milky_way-cinematic'
      : zone === 'm87' ? 'intergalactic' : zone;
    if (pendingTrack?.trackId === trackId) return;
    releaseTrack(pendingTrack);
    pendingTrack = null;
    if (currentTrack?.trackId === trackId) {
      playTrack(this.ctx, currentTrack).catch(() => {});
      return;
    }

    const next = { trackId, offset: 0 };
    pendingTrack = next;

    try {
      if (surface) {
        next.buffer = await renderSurfaceMusic(surface.id, surface.theme);
        if (pendingTrack !== next) return;
      }
      next.gain = this.ctx.createGain();
      next.gain.gain.value = 0;
      next.gain.connect(this.masterGain);
      if (!surface) {
        const trackUrl = new URL(`../assets/audio/${trackId}.mp3`, import.meta.url);
        if (zone === 'milky_way') trackUrl.searchParams.set('v', '51');
        next.media = new Audio(trackUrl);
        next.media.loop = true;
        next.source = this.ctx.createMediaElementSource(next.media);
        next.source.connect(next.gain);
      }
      await playTrack(this.ctx, next);
      if (pendingTrack !== next) return;
      pendingTrack = null;
      clearTimeout(fadeTimer);
      releaseTrack(fadingTrack);
      const now = this.ctx.currentTime;
      fadingTrack = currentTrack;
      if (fadingTrack) {
        ramp(fadingTrack.gain.gain, 0, now, fadeSeconds);
        fadeTimer = setTimeout(() => {
          releaseTrack(fadingTrack);
          fadingTrack = null;
        }, (fadeSeconds + 0.15) * 1000);
      }
      currentTrack = next;
      ramp(next.gain.gain, 0.8, now, fadeSeconds);
    } catch (error) {
      if (pendingTrack !== next) return;
      pendingTrack = null;
      releaseTrack(next);
      console.warn('Soundtrack could not play:', trackId, error);
    }
  },

  playWarp(intergalactic) {
    if (!preferences.audioEnabled || !this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = intergalactic ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(intergalactic ? 48 : 65, now);
      osc.frequency.exponentialRampToValueAtTime(intergalactic ? 520 : 340, now + 0.7);
      osc.frequency.exponentialRampToValueAtTime(60, now + (intergalactic ? 1.9 : 1.5));

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(220, now);
      filter.frequency.exponentialRampToValueAtTime(intergalactic ? 2400 : 1600, now + 0.7);
      filter.frequency.exponentialRampToValueAtTime(180, now + (intergalactic ? 1.9 : 1.5));

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(intergalactic ? 0.1 : 0.075, now + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (intergalactic ? 1.95 : 1.55));

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 2.0);
    } catch (e) {}
  },

  playClick() {
    if (!preferences.audioEnabled || !this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.06);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.08);
    } catch (e) {}
  }
};
