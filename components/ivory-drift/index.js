import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'ivory-drift',
  name: 'NGC 4889',
  shape: 'elliptical',
  type: 'Elliptical',
  profile: 'drift',
  distanceLy: 300_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
