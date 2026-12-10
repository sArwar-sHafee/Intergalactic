export const PHYSICS_PROFILES = {
  standard: { label: 'Standard', orbitRate: 1, eccentricity: 0, inclination: 0, thrust: 1, retention: 0.28, gravity: 0, softening: 210 },
  rapid: { label: 'Rapid', orbitRate: 2, eccentricity: 0.08, inclination: 0.13, thrust: 1.3, retention: 0.22, gravity: 450000, softening: 220 },
  drift: { label: 'Drift', orbitRate: 0.58, eccentricity: 0.06, inclination: 0.2, thrust: 0.78, retention: 0.67, gravity: 220000, softening: 300 },
  eccentric: { label: 'Eccentric', orbitRate: 1.1, eccentricity: 0.37, inclination: 0.17, thrust: 1, retention: 0.35, gravity: 1100000, softening: 230 },
  inclined: { label: 'Inclined', orbitRate: 0.92, eccentricity: 0.15, inclination: 0.85, thrust: 1, retention: 0.35, gravity: 750000, softening: 210 },
  tidal: { label: 'Tidal', orbitRate: 1.32, eccentricity: 0.25, inclination: 0.32, thrust: 1.1, retention: 0.38, gravity: 1700000, softening: 210, companionGravity: 2000000 },
  compact: { label: 'Compact', orbitRate: 1.52, eccentricity: 0.19, inclination: 0.24, thrust: 1.24, retention: 0.19, gravity: 4200000, softening: 185 }
};

export function catalogSeed(id) {
  let hash = 2166136261;
  for (const char of id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return hash >>> 0;
}

export function createPhysics(profile, id) {
  const physics = PHYSICS_PROFILES[profile];
  if (profile === 'standard' && id === 'milky_way') return physics;
  const variation = 0.87 + catalogSeed(id) / 4294967295 * 0.27;
  return {
    ...physics,
    orbitRate: physics.orbitRate * variation,
    eccentricity: physics.eccentricity * variation,
    inclination: physics.inclination * variation,
    gravity: physics.gravity * variation
  };
}
