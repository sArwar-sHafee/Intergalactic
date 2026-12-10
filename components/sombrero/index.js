import m104_red_giant from './m104-red-giant.js';
import m104_lava from './m104-lava.js';
import m104_asteroids from './m104-asteroids.js';
import m104_ice from './m104-ice.js';
import m104_core from './m104-core.js';

export default {
  id: 'sombrero',
  name: 'Sombrero (M104)',
  catalog: 'Messier 104',
  distanceLabel: '28M ly',
  type: 'Edge-On Spiral Galaxy',
  accent: '#f59e0b',
  fogColor: 0x0e0703,
  armCount: 3,
  spiralColors: ['#f59e0b', '#fef08a', '#fb7185'],
  nebulaA: ['rgba(245,158,11,0.17)', 'rgba(234,88,12,0.07)'],
  nebulaB: ['rgba(251,113,133,0.13)', 'rgba(217,119,6,0.06)'],
  systemCenter: [590, 0, -120],
  desc: 'A stately spiral galaxy 28 million light-years away in Virgo, famed for its golden equatorial dust ring, ~2,000 globular clusters, and 1-billion-Sun central black hole.',
  destinations: [
    m104_red_giant,
    m104_lava,
    m104_asteroids,
    m104_ice,
    m104_core
  ]
};
