import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'ochre-shards',
  name: 'Small Magellanic Cloud',
  shape: 'irregular',
  type: 'Irregular',
  profile: 'tidal',
  distanceLy: 200_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
