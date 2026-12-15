import { sampleGalaxy } from './galaxy-shape.js';
import { createLocalDestination, createMoonDestination } from './local-destinations.js';
import { createOrbit, orbitalRate, simulatedOrbitScale } from './physics.js';
import { createGlowSpriteTexture, createOrbitCircleLine, createRadialRingMesh, getPlanetTexture } from './space-assets.js';

const THREE = window.THREE;
const starColors = ['#fde047', '#93c5fd', '#f87171', '#fcd34d', '#bfdbfe', '#fde68a', '#fbbf76'];
const starKinds = ['star', 'star_blue', 'star_red', 'star', 'star_blue', 'star', 'star_red'];
const rocky = { kind: 'planet', surface: 'basalt', color: '#a6a097' };
const desert = { kind: 'planet', surface: 'dust', color: '#c8a07b' };
const ocean = { kind: 'exoplanet_ocean', color: '#8dc2d6' };
const ice = { kind: 'exoplanet_ice', surface: 'fractured-ice', color: '#b3c9d5' };
const gas = { kind: 'exoplanet_emerald', surface: 'gas', color: '#dfc8a1' };
const planetProfiles = [rocky, ocean, desert, ice, gas, rocky, desert];
const kmPerLightYear = 9.4607e12;
const systemGap = 120;
const ringOuterRadius = 2.13;
const observedSceneNote = 'The view is an artist’s impression. Sizes, positions, and orbital speeds are adjusted for exploration.';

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

function createSimulatedSystem(galaxyName, position, index, random) {
  const designation = String(index + 1).padStart(2, '0');
  const name = `${galaxyName} Survey ${designation}`;
  const tilt = [(random() - 0.5) * 2.4, 0, (random() - 0.5) * 2.4];
  const starIndex = Math.floor(random() * starColors.length);
  const radius = 5.5 + random() * 5.5;
  const star = { name, kind: starKinds[starIndex], color: starColors[starIndex], radius };
  const planetCount = 2 + Math.floor(random() * 4);
  const planets = Array.from({ length: planetCount }, (_, index) => {
    const sceneOrbitRadius = radius * 2.4 + index * (14 + random() * 8);
    const planetRadius = 1.4 + random() * 2.8;
    const profile = planetProfiles[Math.floor(random() * planetProfiles.length)];
    const phase = random() * Math.PI * 2;
    const ringed = planetRadius > 3.1 && random() > 0.55;
    return {
      ...(ringed ? gas : profile), name: `${name} ${String.fromCharCode(98 + index)}`, radius: planetRadius,
      sceneOrbitRadius, phase, ringed, sceneOrbitSpeed: 0.18 / (index + 1)
    };
  });
  return { position, tilt, star, planets };
}

function surveyExtent({ star, planets }) {
  return planets.reduce((extent, planet) => Math.max(extent,
    planet.sceneOrbitRadius + planet.radius * (planet.ringed ? ringOuterRadius : 1)), star.radius);
}

function chartedBounds(galaxy) {
  const apoapsis = new THREE.Vector3();
  return galaxy.destinations.map((body) => {
    let extent = body.radius * (body.rings?.outerRadiusMultiplier ?? 1);
    for (const [index, moon] of (body.satellites ?? []).entries()) {
      const satellite = createMoonDestination(galaxy, body, moon, index);
      const distance = Math.hypot(body.radius * moon.orbitRadiusMultiplier, moon.orbitHeight);
      extent = Math.max(extent, distance + satellite.radius);
    }
    for (const star of body.stars ?? []) {
      extent = Math.max(extent, Math.abs(star.offset) + star.radius);
    }
    if (body.orbitAround && body.orbitRingR) {
      const center = new THREE.Vector3(...body.orbitAround);
      createOrbit(body, galaxy.physics).positionAt(Math.PI, apoapsis);
      return { position: body.orbitAround, extent: apoapsis.distanceTo(center) + extent };
    }
    return { position: body.pos, extent };
  });
}

function clearSurveyPosition([x, y, z], extent, occupied) {
  // Keep the sampled position in the galactic plane and use the nearest clear height.
  const blockedHeights = [];
  for (const neighbor of occupied) {
    const [nx, ny, nz] = neighbor.position;
    const distance = extent + neighbor.extent + systemGap;
    const heightSquared = distance ** 2 - (x - nx) ** 2 - (z - nz) ** 2;
    if (heightSquared <= 0) continue;
    const halfHeight = Math.sqrt(heightSquared);
    blockedHeights.push([ny - halfHeight, ny + halfHeight]);
  }
  blockedHeights.sort(([a], [b]) => a - b);

  let above = y;
  for (const [bottom, top] of blockedHeights) {
    if (bottom < above && above < top) above = top;
  }
  let below = y;
  for (const [bottom, top] of blockedHeights.reverse()) {
    if (bottom < below && below < top) below = bottom;
  }
  return [x, above - y < y - below ? above : below, z];
}

export function addSurveySystems(root, simulatedRoot, galaxy, random, animatedHooks, registerBody, registerSimulatedBody) {
  const geometry = new THREE.SphereGeometry(1, 30, 22);
  const glowTexture = createGlowSpriteTexture('rgba(255,255,255,0.9)', 'rgba(255,250,230,0.38)', 'rgba(255,243,210,0)');
  const galaxyName = galaxy.name.replace(/\s+\([^)]*\)$/, '');
  const stars = [];
  const light = new THREE.PointLight(0xffffff, 0, 170, 1.6);
  root.add(light);

  function addSystem({ position, tilt, star, planets, lightYears }, simulated) {
    const system = new THREE.Group();
    system.name = `${star.name} system`;
    system.position.fromArray(position);
    system.rotation.set(...tilt);

    const starMesh = new THREE.Mesh(geometry, createStarMaterial(star.kind));
    starMesh.scale.setScalar(star.radius);
    system.add(starMesh);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture, color: star.color, opacity: 0.7, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending
    }));
    glow.scale.setScalar(star.radius * 4.6);
    system.add(glow);
    stars.push({ position: system.position, color: star.color, simulated });

    const distFromEarthKm = lightYears * kmPerLightYear;
    if (simulated) {
      registerSimulatedBody(star, starMesh);
    } else {
      registerBody(createLocalDestination(galaxy, {
        ...star, observed: true, orbitDist: star.radius * 3.1, distFromEarthKm,
        diamLabel: 'Approx. diameter', distLabel: 'From Earth', distance: `≈${lightYears} light-years`,
        orbitLabel: 'System', orbit: star.name, moonsLabel: 'Planets modeled', moons: String(planets.length),
        scanNote: observedSceneNote
      }), starMesh);
    }

    for (const planet of planets) {
      const { kind, color, surface, radius, sceneOrbitRadius, sceneOrbitSpeed, phase, ringed } = planet;
      const pivot = new THREE.Group();
      pivot.rotation.y = phase;
      const map = getPlanetTexture({ id: `survey-surface-${surface ?? kind}`, kind, surface });
      const planetMesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
        map, color, roughness: 0.89, metalness: 0
      }));
      planetMesh.scale.setScalar(radius);
      planetMesh.position.x = sceneOrbitRadius;
      pivot.add(planetMesh);
      if (ringed) {
        const ring = createRadialRingMesh(1.42, ringOuterRadius, 'saturn', false);
        ring.rotation.x = Math.PI / 2;
        ring.rotation.y = 0.35;
        planetMesh.add(ring);
      }
      system.add(pivot, createOrbitCircleLine([0, 0, 0], sceneOrbitRadius, 0x94a3b8, 0.12));
      const orbitSpeed = simulated ? simulatedOrbitScale * sceneOrbitSpeed * galaxy.physics.orbitRate : orbitalRate(planet.periodDays);
      animatedHooks.push((dt) => {
        pivot.rotation.y += orbitSpeed * dt;
        planetMesh.rotation.y += 0.07 * dt;
      });

      if (simulated) {
        registerSimulatedBody(planet, planetMesh);
      } else {
        registerBody(createLocalDestination(galaxy, {
          ...planet, observed: true, orbitDist: Math.max(7, radius * 3.4), primaryId: star.id, distFromEarthKm,
          diamLabel: 'Approx. diameter', distLabel: 'Orbital radius', distance: planet.orbitRadius,
          orbitLabel: 'Orbital period', orbit: planet.period, moonsLabel: 'Host star', moons: star.name,
          scanNote: observedSceneNote
        }), planetMesh);
      }
    }
    (simulated ? simulatedRoot : root).add(system);
  }

  const occupied = chartedBounds(galaxy);
  for (const observed of galaxy.observedSystems ?? []) {
    occupied.push({ position: observed.position, extent: surveyExtent(observed) });
    addSystem({ ...observed, tilt: [observed.inclination, 0, 0] }, false);
  }
  const positions = sampleSystemPositions(galaxy, random);
  if (galaxy.id === 'milky_way') positions.push([600, 300, 310], [375, -285, 112]);
  positions.forEach((position, index) => {
    const system = createSimulatedSystem(galaxyName, position, index, random);
    const extent = surveyExtent(system);
    system.position = clearSurveyPosition(position, extent, occupied);
    occupied.push({ position: system.position, extent });
    addSystem(system, true);
  });

  return (position) => {
    let closest = null;
    let limit = light.distance ** 2;
    for (const star of stars) {
      if (star.simulated && !simulatedRoot.visible) continue;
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
