import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'pale-vault',
  name: 'Pale Vault',
  shape: 'elliptical',
  type: 'Elliptical',
  profile: 'standard',
  distanceLy: 57_900_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
