import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

const galaxy = createFictionalGalaxy({
  id: 'helix-reach',
  name: 'Interstellar Space',
  shape: 'spiral',
  type: 'Spiral',
  profile: 'eccentric',
  distanceLy: 11_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});

export default {
  ...galaxy,
  catalog: 'Simulated region',
  desc: 'A simulated stretch of interstellar space with a hot blue star, two planetary stops, and a glowing nebula.'
};
