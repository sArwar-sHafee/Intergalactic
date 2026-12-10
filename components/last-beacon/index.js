import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'last-beacon',
  name: 'Last Beacon',
  shape: 'dwarf',
  type: 'Dwarf',
  profile: 'compact',
  distanceLy: 128_100_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
