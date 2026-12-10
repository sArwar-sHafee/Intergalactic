import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'red-sepulcher',
  name: 'Red Sepulcher',
  shape: 'elliptical',
  type: 'Elliptical',
  profile: 'compact',
  distanceLy: 59_700_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
