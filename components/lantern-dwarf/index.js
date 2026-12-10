import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'lantern-dwarf',
  name: 'Lantern Dwarf',
  shape: 'dwarf',
  type: 'Dwarf',
  profile: 'standard',
  distanceLy: 114_400_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
