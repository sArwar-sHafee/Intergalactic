import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'rustwater-bridge',
  name: 'Rustwater Bridge',
  shape: 'pair',
  type: 'Interacting pair',
  profile: 'eccentric',
  distanceLy: 87_100_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
