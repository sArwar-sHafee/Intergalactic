import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'blue-flint',
  name: 'Blue Flint',
  shape: 'irregular',
  type: 'Irregular',
  profile: 'rapid',
  distanceLy: 102_600_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
