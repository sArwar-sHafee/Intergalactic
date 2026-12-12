import assert from 'node:assert/strict';
import { GALAXIES, ALL_DESTINATIONS } from '../components/index.js';
import { createMoonDestination } from '../src/local-destinations.js';
import { createOrbit } from '../src/physics.js';

const home = GALAXIES[0];
const byId = Object.fromEntries(home.destinations.map(body => [body.id, body]));
const { sun, earth, neptune, sgr_a } = byId;
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const output = { set: (...xyz) => xyz };
assert.equal(GALAXIES.length, new Set(GALAXIES.map(g => g.name)).size);
assert.equal(ALL_DESTINATIONS.length, 219);
assert(!GALAXIES.some(g => g.name === 'Interstellar Space'));
const { mercury } = byId;
assert.equal(sun.radius, 17);
assert.equal(earth.radius, 5.6);
assert.equal(earth.orbitRingR, 224);
assert.equal(mercury.orbitRingR, 84);
assert.equal(neptune.orbitRingR, 960);
assert.equal(createMoonDestination(home, earth, earth.satellites[0], 0).radius, 1.45);
assert(neptune.satellites[0].periodDays < 0);
for (const body of home.destinations.filter(b => b.periodDays)) {
  const orbit = createOrbit(body, home.physics);
  const start = orbit.advance(0, output);
  const halfway = orbit.advance(body.periodDays * 12, output);
  assert(distance(start, halfway) > body.orbitRingR);
  assert(distance(start, orbit.advance(body.periodDays * 12, output)) < 1e-6);
  for (const moon of body.satellites ?? []) assert(Number.isFinite(moon.periodDays));
}
console.log('Catalog, orbital periods and scale checks passed.');
