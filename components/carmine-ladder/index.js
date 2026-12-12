import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

const galaxy = createFictionalGalaxy({
  id: 'carmine-ladder',
  name: 'NGC 1365',
  shape: 'barred',
  type: 'Barred spiral',
  profile: 'rapid',
  distanceLy: 56_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});

export default { ...galaxy, overviewColors: ['#f06276', '#f5bb87', '#b35179'] };
