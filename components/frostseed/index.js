import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'frostseed',
  name: 'Frostseed',
  shape: 'dwarf',
  type: 'Dwarf',
  profile: 'eccentric',
  distanceLy: 124_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
