import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'furnace-ring',
  name: 'Furnace Ring',
  shape: 'ring',
  type: 'Ring',
  profile: 'rapid',
  distanceLy: 73_400_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
