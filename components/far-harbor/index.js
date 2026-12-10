import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'far-harbor',
  name: 'Far Harbor',
  shape: 'dwarf',
  type: 'Dwarf',
  profile: 'drift',
  distanceLy: 120_300_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
