import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'thistle-cloud',
  name: 'Thistle Cloud',
  shape: 'irregular',
  type: 'Irregular',
  profile: 'drift',
  distanceLy: 100_700_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
