import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'black-kelp',
  name: 'Barnard’s Galaxy (NGC 6822)',
  shape: 'irregular',
  type: 'Irregular',
  profile: 'compact',
  distanceLy: 1_600_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
