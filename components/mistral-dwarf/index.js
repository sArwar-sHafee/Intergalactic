import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'mistral-dwarf',
  name: 'Mistral Dwarf',
  shape: 'dwarf',
  type: 'Dwarf',
  profile: 'inclined',
  distanceLy: 122_200_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
