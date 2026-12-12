import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'last-beacon',
  name: 'Ursa Minor Dwarf',
  shape: 'dwarf',
  type: 'Dwarf',
  profile: 'compact',
  distanceLy: 230_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
