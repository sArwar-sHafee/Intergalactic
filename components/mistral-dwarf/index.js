import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'mistral-dwarf',
  name: 'Sculptor Dwarf',
  shape: 'dwarf',
  type: 'Dwarf',
  profile: 'inclined',
  distanceLy: 290_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
