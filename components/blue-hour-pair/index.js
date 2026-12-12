import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'blue-hour-pair',
  name: 'NGC 2207 and IC 2163',
  shape: 'pair',
  type: 'Interacting pair',
  profile: 'inclined',
  distanceLy: 114_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
