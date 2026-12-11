import { preferences, state } from './state.js';

const fadeSeconds = 2;
let soundtrackId;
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
  track.media.pause();
  track.media.removeAttribute('src');
  track.media.load();
  track.source.disconnect();
  track.gain.disconnect();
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
    muteTimer = setTimeout(() => currentTrack?.media.pause(), 350);
  },

  setSoundtrack(galaxyId) {
    const trackId = galaxyId ?? 'intergalactic';
    if (soundtrackId === trackId) return;
    soundtrackId = trackId;
    this.playSoundtrack();
  },

  playSoundtrack() {
    if (!preferences.audioEnabled || !this.ctx) return;
    const zone = soundtrackId ?? state.currentGalaxyId;
    const trackId = zone === 'milky_way' && preferences.milkyWayMusic === 'cinematic' ? 'milky_way-cinematic'
      : zone === 'm87' ? 'intergalactic' : zone;
    if (pendingTrack?.trackId === trackId) return;
    releaseTrack(pendingTrack);
    pendingTrack = null;
    if (currentTrack?.trackId === trackId) {
      if (currentTrack.media.paused) currentTrack.media.play().catch(() => {});
      return;
    }

    const trackUrl = new URL(`../assets/audio/${trackId}.mp3`, import.meta.url);
    if (zone === 'milky_way') trackUrl.searchParams.set('v', '51');
    const media = new Audio(trackUrl);
    media.loop = true;
    const source = this.ctx.createMediaElementSource(media);
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    source.connect(gain);
    gain.connect(this.masterGain);
    const next = { trackId, media, source, gain };
    pendingTrack = next;

    media.play().then(() => {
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
    }).catch((error) => {
      if (pendingTrack !== next) return;
      pendingTrack = null;
      releaseTrack(next);
      console.warn('Soundtrack could not play:', trackId, error);
    });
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
