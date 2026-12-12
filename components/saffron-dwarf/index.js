import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'saffron-dwarf',
  name: 'Leo II',
  shape: 'dwarf',
  type: 'Dwarf',
  profile: 'rapid',
  distanceLy: 760_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
