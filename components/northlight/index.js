import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'northlight',
  name: 'NGC 1300',
  shape: 'barred',
  type: 'Barred spiral',
  profile: 'standard',
  distanceLy: 61_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
