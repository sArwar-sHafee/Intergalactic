import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

const galaxy = createFictionalGalaxy({
  id: 'red-sepulcher',
  name: 'Red Sepulcher',
  shape: 'elliptical',
  type: 'Elliptical',
  profile: 'compact',
  distanceLy: 59_700_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});

export default { ...galaxy, overviewColors: ['#cf6957', '#e8a68c', '#aa4c66'] };
