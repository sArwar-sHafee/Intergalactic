import m51_pulsar from './m51-pulsar.js';
import m51_binary from './m51-binary.js';
import m51_emerald from './m51-emerald.js';
import m51_debris from './m51-debris.js';
import m51_core from './m51-core.js';

export default {
  id: 'whirlpool',
  name: 'Whirlpool (M51)',
  catalog: 'Messier 51',
  distanceLabel: '26.8M ly',
  type: 'Grand-Design Spiral',
  accent: '#2dd4bf',
  fogColor: 0x020c10,
  armCount: 2,
  spiralColors: ['#2dd4bf', '#38bdf8', '#a7f3d0'],
  nebulaA: ['rgba(20,184,166,0.17)', 'rgba(56,189,248,0.07)'],
  nebulaB: ['rgba(16,185,129,0.14)', 'rgba(14,165,233,0.06)'],
  systemCenter: [520, 0, 210],
  desc: 'A grand-design two-arm spiral galaxy ~26.8 million light-years away, filled with starburst planetary systems, binary stars, pulsars, and an active galactic core.',
  destinations: [
    m51_pulsar,
    m51_binary,
    m51_emerald,
    m51_debris,
    m51_core
  ]
};
