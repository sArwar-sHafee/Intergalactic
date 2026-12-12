import { catalogSeed } from '../components/physics-profiles.js';

// One Earth day every 24 seconds. Preserve relative periods even at game scale.
export const angularRate = days => 2 * Math.PI / (24 * days);

export function createOrbit(destination, physics) {
  const { orbitAround: center, orbitRingR: radius, pos } = destination;
  const seed = catalogSeed(destination.id);
  const ratio = 0.7 + (seed % 61) / 100;
  const isBelt = destination.kind === 'asteroids';
  const eccentricity = destination.eccentricity ?? (isBelt ? 0 : physics.eccentricity * ratio);
  const inclination = destination.inclinationDeg != null
    ? destination.inclinationDeg * Math.PI / 180
    : isBelt ? 0 : physics.inclination * ratio * (seed % 2 === 0 ? 1 : -1);
  const apsis = eccentricity === 0 ? 0 : (seed % 360) * Math.PI / 180;
  const sinApsis = Math.sin(apsis), cosApsis = Math.cos(apsis);
  const sinTilt = Math.sin(inclination), cosTilt = Math.cos(inclination);
  const minorAxis = radius * Math.sqrt(1 - eccentricity * eccentricity);
  const phase = Math.atan2(pos[2] - center[2], pos[0] - center[0]) - apsis;

  function positionAt(eccentricAnomaly, output) {
    const x = radius * (Math.cos(eccentricAnomaly) - eccentricity);
    const z = minorAxis * Math.sin(eccentricAnomaly);
    return output.set(
      center[0] + x * cosApsis - z * sinApsis * cosTilt,
      center[1] + z * sinTilt,
      center[2] + x * sinApsis + z * cosApsis * cosTilt
    );
  }

  let meanAnomaly = phase - eccentricity * Math.sin(phase);
  const angularSpeed = destination.periodDays ? -angularRate(destination.periodDays) : destination.orbitalVelKms * 0.16 * physics.orbitRate / radius;
  return {
    positionAt,
    advance(dt, output) {
      meanAnomaly = (meanAnomaly + angularSpeed * dt) % (2 * Math.PI);
      let anomaly = meanAnomaly;
      for (let i = 0; i < 4; i++) {
        anomaly -= (anomaly - eccentricity * Math.sin(anomaly) - meanAnomaly) / (1 - eccentricity * Math.cos(anomaly));
      }
      return positionAt(anomaly, output);
    }
  };
}

function addGravity(velocity, position, dt, x, z, strength, softening) {
  const dx = x - position.x;
  const dy = -position.y;
  const dz = z - position.z;
  const force = strength * dt / Math.pow(dx * dx + dy * dy + dz * dz + softening * softening, 1.5);
  velocity.x += dx * force;
  velocity.y += dy * force;
  velocity.z += dz * force;
}

export function applyFlightGravity(velocity, position, physics, dt) {
  if (physics.gravity) addGravity(velocity, position, dt, 0, 0, physics.gravity, physics.softening);
  if (physics.companionGravity) addGravity(velocity, position, dt, 570, -390, physics.companionGravity, physics.softening);
}
