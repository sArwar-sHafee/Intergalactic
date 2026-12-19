import assert from 'node:assert/strict';
import { GALAXIES, ALL_DESTINATIONS } from '../components/index.js';
import { createMoonDestination } from '../src/local-destinations.js';
import { createOrbit, destinationOrbitRate, orbitalPeriodSeconds, orbitalRate, simulatedOrbitScale } from '../src/physics.js';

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
const yearSeconds = 146;
function checkPeriod(days) {
  const seconds = 2 * Math.PI / orbitalRate(days);
  const expected = orbitalPeriodSeconds(days);
  assert(Math.abs(seconds - expected) < 1e-8);
}
checkPeriod(earth.periodDays);
assert(Math.abs(2 * Math.PI / orbitalRate(earth.periodDays) - yearSeconds) < 1e-8);
for (const galaxy of GALAXIES) {
  for (const system of galaxy.observedSystems ?? []) {
    for (const planet of system.planets) checkPeriod(planet.periodDays);
  }
  for (const body of galaxy.destinations) {
    if (body.binaryPeriodDays) checkPeriod(body.binaryPeriodDays);
    for (const moon of body.satellites ?? []) {
      if (moon.periodDays) checkPeriod(moon.periodDays);
      else assert(Number.isFinite(moon.angularSpeed));
    }
    if (!body.orbitRingR) continue;
    const rate = destinationOrbitRate(body, galaxy.physics);
    const expected = body.periodDays
      ? -orbitalPeriodSeconds(body.periodDays)
      : 2 * Math.PI * body.orbitRingR / (simulatedOrbitScale * body.orbitalVelKms * 0.16 * galaxy.physics.orbitRate);
    assert(Math.abs(2 * Math.PI / rate - expected) < 1e-8, body.id);
    const orbit = createOrbit(body, galaxy.physics);
    const start = orbit.advance(0, output);
    const halfPeriod = Math.abs(expected) / 2;
    assert(distance(start, orbit.advance(halfPeriod, output)) > body.orbitRingR, body.id);
    assert(distance(start, orbit.advance(halfPeriod, output)) < 1e-6, body.id);
  }
}
console.log('Catalog, orbital periods and scale checks passed.');
