import { state } from './state.js';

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
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 180;
      filter.connect(this.masterGain);

      const osc1 = this.ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.value = 55;

      const osc2 = this.ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 82.41;

      const droneGain = this.ctx.createGain();
      droneGain.gain.value = 0.22;

      osc1.connect(droneGain);
      osc2.connect(droneGain);
      droneGain.connect(filter);
      osc1.start();
      osc2.start();
      this.initialized = true;
    } catch (e) {}
  },

  setEnabled(enabled) {
    if (enabled && !this.initialized) this.init();
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(enabled ? 0.35 : 0.0001, now, 0.25);
  },

  playWarp(intergalactic) {
    if (!state.audioEnabled || !this.ctx || !this.masterGain) return;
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
      gain.gain.linearRampToValueAtTime(intergalactic ? 0.32 : 0.24, now + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (intergalactic ? 1.95 : 1.55));

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 2.0);
    } catch (e) {}
  },

  playClick() {
    if (!state.audioEnabled || !this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.06);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.08);
    } catch (e) {}
  }
};
