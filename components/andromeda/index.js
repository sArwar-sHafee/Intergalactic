import m31_blue_giant from './m31-blue-giant.js';
import m31_ocean from './m31-ocean.js';
import m31_nebula from './m31-nebula.js';
import m31_asteroids from './m31-asteroids.js';
import m31_comet from './m31-comet.js';
import m31_core from './m31-core.js';

export default {
  id: 'andromeda',
  name: 'Andromeda (M31)',
  catalog: 'Messier 31',
  distanceLabel: '2.5M ly',
  type: 'Giant Spiral Galaxy',
  accent: '#c084fc',
  fogColor: 0x070314,
  armCount: 4,
  spiralColors: ['#c084fc', '#60a5fa', '#f472b6'],
  nebulaA: ['rgba(168,85,247,0.18)', 'rgba(236,72,153,0.07)'],
  nebulaB: ['rgba(59,130,246,0.15)', 'rgba(139,92,246,0.06)'],
  systemCenter: [560, 0, -180],
  desc: 'Our nearest major galactic neighbor at 2.5 million light-years away, holding ~1 trillion stars, uncharted spiral-arm planetary systems, and a 100M-Sun central black hole.',
  destinations: [
    m31_blue_giant,
    m31_ocean,
    m31_nebula,
    m31_asteroids,
    m31_comet,
    m31_core
  ]
};
