import { sampleGalaxy } from './galaxy-shape.js';
import { createLocalDestination } from './local-destinations.js';
import { createGlowSpriteTexture, createOrbitCircleLine, createRadialRingMesh, getPlanetTexture } from './space-assets.js';

const THREE = window.THREE;
const starColors = ['#fde047', '#93c5fd', '#f87171', '#fcd34d', '#bfdbfe', '#fde68a', '#fbbf76'];
const starKinds = ['star', 'star_blue', 'star_red', 'star', 'star_blue', 'star', 'star_red'];
const rocky = { kind: 'planet', type: 'Rocky planet', surface: 'basalt', color: '#a6a097',
  description: 'Dark basins and impact craters break up the rocky terrain.',
  note: 'At the day–night boundary, low light makes the mottled surface easier to see.' };
const desert = { kind: 'planet', type: 'Desert planet', surface: 'dust', color: '#c8a07b',
  description: 'Dust-colored plains and darker ridges cover this modeled dry world.',
  note: 'The uneven surface is easiest to see at an angle to the daylight.' };
const ocean = { kind: 'exoplanet_ocean', type: 'Ocean planet', color: '#8dc2d6',
  description: 'Expanses of water separate scattered land and ice on this modeled ocean world.',
  note: 'Look for islands and bright polar regions as the planet rotates.' };
const ice = { kind: 'exoplanet_ice', type: 'Ice planet', surface: 'fractured-ice', color: '#b3c9d5',
  description: 'Pale ice covers the surface, with darker seams between brighter regions.',
  note: 'The fine streaks and mottled ice become clearer once the world fills more of the view.' };
const gas = { kind: 'exoplanet_emerald', type: 'Gas giant', surface: 'gas', color: '#dfc8a1',
  description: 'Winding cloud bands give this modeled gas giant its layered appearance.',
  note: 'The bands follow the planet’s rotation. Changes in cloud color trace variations between adjacent bands.' };
const planetProfiles = [rocky, ocean, desert, ice, gas, rocky, desert];

function createStarMaterial(kind) {
  const material = new THREE.MeshBasicMaterial({
    map: getPlanetTexture({ id: `survey-surface-${kind}`, surface: kind })
  });
  material.onBeforeCompile = (shader) => {
    const varyings = 'varying vec3 surfaceNormal;\nvarying vec3 toObserver;\n';
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      surfaceNormal = normalize(normalMatrix * normal);
      toObserver = -mvPosition.xyz;
    `);
    shader.fragmentShader = varyings + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float facing = max(dot(normalize(surfaceNormal), normalize(toObserver)), 0.0);
      diffuseColor.rgb *= 0.55 + 0.65 * pow(facing, 0.58);
    `);
  };
  return material;
}

function sampleSystemPositions(galaxy, random) {
  const [x, y, z] = galaxy.systemCenter;
  const arms = galaxy.armCount || 4;
  const positions = [];
  for (let i = 0; i < 28; i++) {
    const point = sampleGalaxy(galaxy.shape, arms, i, random);
    if (Math.hypot(...point) < 240 || Math.hypot(point[0] - x, point[1] - y, point[2] - z) < 390) continue;
    positions.push(point);
  }

  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const angle = (i + (side > 0 ? 0.5 : 0)) * Math.PI / 3 + (random() - 0.5) * 0.25;
      const radius = 260 + random() * 240;
      const height = 510 + random() * 310;
      positions.push([x + Math.cos(angle) * radius, y + height * side, z + Math.sin(angle) * radius]);
    }
  }
  return positions;
}

export function addSurveySystems(root, galaxy, random, animatedHooks, registerBody) {
  const geometry = new THREE.SphereGeometry(1, 30, 22);
  const glowTexture = createGlowSpriteTexture('rgba(255,255,255,0.9)', 'rgba(255,250,230,0.38)', 'rgba(255,243,210,0)');
  const galaxyName = galaxy.name.replace(/\s+\([^)]*\)$/, '');
  const homeGalaxy = galaxy.id === 'milky_way';
  const distFromEarthKm = homeGalaxy ? null : galaxy.destinations[0].distFromEarthKm;
  const stars = [];
  const light = new THREE.PointLight(0xffffff, 0, 170, 1.6);
  root.add(light);

  sampleSystemPositions(galaxy, random).forEach((position, index) => {
    const designation = String(index + 1).padStart(2, '0');
    const prefix = `${galaxy.id}-survey-${designation}`;
    const name = `${galaxyName} Survey ${designation}`;
    const system = new THREE.Group();
    system.name = `${name} system`;
    system.position.fromArray(position);
    system.rotation.set((random() - 0.5) * 2.4, 0, (random() - 0.5) * 2.4);

    const starIndex = Math.floor(random() * starColors.length);
    const color = starColors[starIndex];
    const kind = starKinds[starIndex];
    const radius = 5.5 + random() * 5.5;
    const star = new THREE.Mesh(geometry, createStarMaterial(kind));
    star.scale.setScalar(radius);
    system.add(star);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture, color, opacity: 0.7, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    glow.scale.setScalar(radius * 4.6);
    system.add(glow);
    stars.push({ position: system.position, color });

    const planetCount = 2 + Math.floor(random() * 4);
    registerBody(createLocalDestination(galaxy, {
      id: prefix, name, kind, color, radius, orbitDist: radius * 3.1, distFromEarthKm,
      type: kind === 'star_blue' ? 'Blue-white star' : kind === 'star_red' ? 'Orange star' : 'Yellow star',
      distLabel: 'Galaxy', distance: galaxy.name, orbitLabel: 'System', orbit: name,
      moonsLabel: 'Orbiting planets', moons: String(planetCount),
      desc: `${name} is a simulated star with ${planetCount} modeled planets. The star lights the day side of each world as it orbits.`
    }), star);

    for (let p = 0; p < planetCount; p++) {
      const orbitRadius = radius * 2.4 + p * (14 + random() * 8);
      const planetRadius = 1.4 + random() * 2.8;
      let profile = planetProfiles[Math.floor(random() * planetProfiles.length)];
      const pivot = new THREE.Group();
      pivot.rotation.y = random() * Math.PI * 2;
      const ringed = planetRadius > 3.1 && random() > 0.55;
      if (ringed) profile = gas;
      const map = getPlanetTexture({ id: `survey-surface-${profile.surface ?? profile.kind}`, kind: profile.kind, surface: profile.surface });
      const planet = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
        map, color: profile.color, roughness: 0.89, metalness: 0
      }));
      planet.scale.setScalar(planetRadius);
      planet.position.x = orbitRadius;
      pivot.add(planet);
      if (ringed) {
        const ring = createRadialRingMesh(1.42, 2.13, 'saturn', false);
        ring.rotation.x = Math.PI / 2;
        ring.rotation.y = 0.35;
        planet.add(ring);
      }
      system.add(pivot, createOrbitCircleLine([0, 0, 0], orbitRadius, 0x94a3b8, 0.12));
      const orbitSpeed = 0.18 * galaxy.physics.orbitRate / (p + 1);
      animatedHooks.push((dt) => {
        pivot.rotation.y += orbitSpeed * dt;
        planet.rotation.y += 0.07 * dt;
      });

      const suffix = String.fromCharCode(98 + p);
      registerBody(createLocalDestination(galaxy, {
        id: `${prefix}-${suffix}`, name: `${name} ${suffix}`, kind: profile.kind, color: profile.color,
        radius: planetRadius, orbitDist: Math.max(7, planetRadius * 3.4), primaryId: prefix, distFromEarthKm,
        type: ringed ? 'Ringed gas giant' : profile.type,
        distLabel: 'Orbital radius', distance: `${orbitRadius.toFixed(1)} scene units`,
        orbitLabel: 'Primary', orbit: name, moonsLabel: 'Rings', moons: ringed ? 'Present' : 'None modeled',
        desc: profile.description, scanNote: profile.note
      }), planet);
    }
    root.add(system);
  });

  return (position) => {
    let closest = null;
    let limit = light.distance ** 2;
    for (const star of stars) {
      const distance = position.distanceToSquared(star.position);
      if (distance >= limit) continue;
      closest = star;
      limit = distance;
    }
    light.intensity = closest ? 1.8 : 0;
    if (closest) {
      light.position.copy(closest.position);
      light.color.set(closest.color);
    }
  };
}
