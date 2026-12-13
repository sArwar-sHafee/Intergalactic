import { addDestinations } from './destination-meshes.js';
import { catalogSeed } from '../components/physics-profiles.js';
import { createCosmicWeb, createSimulatedUniverses, setCosmicWebExposure, setSimulatedUniversesExposure } from './cosmic-web.js';
import { getObjectCategory } from './destination-details.js';
import { renderGalaxyCard } from './galaxy-card.js';
import { createGalaxyLight, galaxyRadius, setGalaxyAppearance } from './galaxy-light.js';
import { sampleGalaxy } from './galaxy-shape.js';
import { createGlowSpriteTexture, getSoftPointTexture, mulberry32 } from './space-assets.js';
import { createDistantStars } from './starfield.js';
import { streamText } from './text-stream.js';
import { addSurveySystems } from './survey-systems.js';
import { addFlightLandmarks } from './tour-scenes.js';
import { landmarkPositions, createGalaxyAtlas, getSkyRegion, setAtlasGalaxyAppearance, setAtlasOrigin } from './universe.js';
import { getCurrentGalaxy, getDestination, mobileCockpit, preferences, setLocalDestinations, state } from './state.js';

const THREE = window.THREE;
const remoteCenter = new THREE.Vector3();
const hoverRay = new THREE.Raycaster();
const hoverPointer = new THREE.Vector2();
const hoverHits = [];
const galaxyHits = [];
const hoverPoint = new THREE.Vector3();
const asteroidBounds = new THREE.Box3();
const asteroidHits = [];
const hoverGalaxyCenter = new THREE.Vector3();
const hoverSphere = new THREE.Sphere();
const hoverLabel = document.getElementById('destination-hover-label');
const mobileAimLabel = document.getElementById('mobile-aim-label');
const galaxyHoverCard = document.getElementById('galaxy-hover-card');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const hoverCharacterInterval = 45;
const galaxyCharacterInterval = 10;

export const container = document.getElementById('space-container');
export let camera, renderer;
export let webglAvailable = true;
let scene;
let galaxyRoot = null;
let simulatedSystems;
let distantStars;
let galaxyAtlas;
let cosmicWeb;
let simulatedUniverses;
let updateLandmarks;
let outerSky;
let galaxyPoints;
let overviewPlanetRadius;
let overviewSystemCenter;
let overviewRadius;
let animatedHooks = [];
let destinationMeshes = new Map();
let localBodies = new Map();
let activeDestinations = [];
let asteroidFields = [];
let updateSurveyLight;
let hoveredDestination;
let hoverMeshes = [];
let simulatedHoverMeshes = [];
let simulatedObjectCounts = new Map();
let hoverRegions = [];
let lastHoverPosition;
let activeBodyLabel;
let activeHoverGalaxy;
let cancelGalaxyStream;
let hoverStartedAt = 0;
let warpLines = null;
let warpLinePositions = null;
export let drawFallback2D;

export function initThreeRenderer() {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(58, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 200000);

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    resizeSceneViewport();
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);
  } catch (err) {
    webglAvailable = false;
    initFallback2D();
    return;
  }

  const streakCount = 280;
  warpLinePositions = new Float32Array(streakCount * 6);
  const streakGeo = new THREE.BufferGeometry();
  streakGeo.setAttribute('position', new THREE.BufferAttribute(warpLinePositions, 3));
  const streakMat = new THREE.LineBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  warpLines = new THREE.LineSegments(streakGeo, streakMat);
  warpLines.visible = false;
  warpLines.frustumCulled = false;
  scene.add(warpLines);
  distantStars = createDistantStars();
  scene.add(distantStars);
  galaxyAtlas = createGalaxyAtlas();
  scene.add(galaxyAtlas);
  cosmicWeb = createCosmicWeb(galaxyAtlas.children.map((entry) => entry.position));
  simulatedUniverses = createSimulatedUniverses();
  outerSky = new THREE.Group();
  outerSky.add(cosmicWeb, simulatedUniverses);
  updateLandmarks = addFlightLandmarks(outerSky, landmarkPositions);
  scene.add(outerSky);
}

export function resizeSceneViewport() {
  if (!camera || !renderer) return;
  const width = container.clientWidth;
  const height = Math.max(1, container.clientHeight);
  const touch = window.matchMedia('(pointer: coarse)').matches;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, touch ? 1.35 : 2));
  renderer.setSize(width, height);
}

export function getOverviewDistance() {
  const halfAngle = Math.atan(Math.tan(58 * Math.PI / 360) * Math.min(camera.aspect, 1));
  return Math.min(17500, (overviewRadius ?? 2400) / Math.sin(halfAngle) * 1.15);
}

export function getDestinationPosition(destination) {
  const local = localBodies.get(destination.id);
  if (local) return local.object.getWorldPosition(local.position);
  return destinationMeshes.get(destination.id)?.position ?? new THREE.Vector3(...destination.pos);
}

export function getActiveDestinations() {
  return webglAvailable ? activeDestinations : getCurrentGalaxy().destinations;
}

export function getGalaxyObjectCounts() {
  const counts = new Map(simulatedSystems?.visible ? simulatedObjectCounts : []);
  for (const destination of getActiveDestinations()) {
    const category = getObjectCategory(destination.kind);
    if (category) counts.set(category, (counts.get(category) ?? 0) + 1);
  }
  return counts;
}

export function getHoveredDestination() {
  return state.pointerOnSky && !state.isDragging && state.hudVisible ? hoveredDestination : undefined;
}

export function setSimulatedObjectsVisible(visible) {
  if (simulatedSystems) simulatedSystems.visible = visible;
}

export function getScannerDistance(destination, position, centerDistance) {
  if (destination.kind !== 'asteroids' || !destination.orbitRingR || !destination.orbitAround) return centerDistance;
  const [x, y, z] = destination.orbitAround;
  const radial = Math.hypot(position.x - x, position.z - z);
  return Math.min(centerDistance, Math.hypot(radial - destination.orbitRingR, position.y - y));
}

export function advanceScene(dt) {
  for (const animate of animatedHooks) animate(dt);
}

function setHoverRay(x, y) {
  hoverPointer.set(2 * x / window.innerWidth - 1, 1 - 2 * y / window.innerHeight);
  hoverRay.setFromCamera(hoverPointer, camera);
  hoverRay.near = camera.near;
  hoverRay.far = camera.far;
}

export function pickSkyTarget(x, y) {
  setHoverRay(x, y);
  return pickBodyOnHoverRay();
}

function pickBodyOnHoverRay() {
  hoverHits.length = 0;
  hoverRay.intersectObjects(hoverMeshes, false, hoverHits);
  if (simulatedSystems?.visible) hoverRay.intersectObjects(simulatedHoverMeshes, false, hoverHits);
  const hit = destinationMeshes.get('sgr_a')?.visible === false
    ? hoverHits.find(({ object }) => object.userData.hoverTarget?.destination?.id !== 'sgr_a')
    : hoverHits[0];
  let target = hit?.object.userData.hoverTarget;
  let hitDistance = hit?.distance ?? camera.far;
  for (const { radius, position, hoverTarget } of hoverRegions) {
    hoverSphere.set(position, radius);
    if (!hoverRay.ray.intersectSphere(hoverSphere, hoverPoint)) continue;
    const distance = hoverRay.ray.origin.distanceTo(hoverPoint);
    if (distance >= hoverRay.near && distance < hitDistance) {
      target = hoverTarget;
      hitDistance = distance;
    }
  }
  const origin = hoverRay.ray.origin;
  const rockReach = 100;
  for (const { field, destination } of asteroidFields) {
    if (getScannerDistance(destination, origin, origin.distanceTo(getDestinationPosition(destination))) > rockReach) continue;
    asteroidBounds.copy(field.userData.pickBounds).applyMatrix4(field.matrixWorld);
    if (!asteroidBounds.containsPoint(origin)) {
      if (!hoverRay.ray.intersectBox(asteroidBounds, hoverPoint) || origin.distanceToSquared(hoverPoint) > rockReach ** 2) continue;
    }
    asteroidHits.length = 0;
    hoverRay.far = Math.min(hitDistance, rockReach);
    field.raycast(hoverRay, asteroidHits);
    for (const hit of asteroidHits) {
      if (hit.distance >= hitDistance) continue;
      target = field.userData.hoverTarget;
      hitDistance = hit.distance;
    }
  }
  hoverRay.far = camera.far;
  return target;
}

function pickVisibleGalaxy() {
  let target;
  let closestDistance = camera.far;
  const halfPixelScale = Math.tan(camera.fov * Math.PI / 360) / window.innerHeight;

  for (const light of [galaxyPoints, ...galaxyAtlas.children]) {
    if (!light.visible || (light !== galaxyPoints && !galaxyAtlas.visible)) continue;
    const { galaxy, haze, beacon } = light.userData;
    hoverGalaxyCenter.setFromMatrixPosition(light.matrixWorld);
    const distance = hoverRay.ray.origin.distanceTo(hoverGalaxyCenter);
    // The glow has a fixed pixel size, so the ray's tolerance grows with distance.
    hoverRay.params.Points.threshold = distance * halfPixelScale * (haze.material.size + 4);
    galaxyHits.length = 0;
    if (haze.visible) haze.raycast(hoverRay, galaxyHits);
    if (beacon?.visible) beacon.raycast(hoverRay, galaxyHits);
    for (const hit of galaxyHits) {
      if (hit.distance >= closestDistance) continue;
      target = galaxy;
      closestDistance = hit.distance;
    }
  }
  return target;
}

function positionSkyHover(element, x, y, changed) {
  const { innerWidth: width, innerHeight: height } = window;
  const previous = lastHoverPosition;
  if (!changed && previous?.element === element && previous.x === x && previous.y === y
    && previous.width === width && previous.height === height) return;

  const cardWidth = element.offsetWidth;
  const cardHeight = element.offsetHeight;
  const left = x + cardWidth + 20 <= width ? x + 14 : Math.max(4, x - cardWidth - 12);
  const top = y + cardHeight + 18 <= height ? y + 12 : Math.max(4, y - cardHeight - 8);
  element.style.transform = `translate3d(${left}px, ${top}px, 0)`;
  lastHoverPosition = { element, x, y, width, height };
}

function hideGalaxyHover() {
  if (galaxyHoverCard.hidden) return;
  cancelGalaxyStream?.();
  galaxyHoverCard.hidden = true;
}

function showTargetLabel(element, label) {
  const starting = element.hidden || activeBodyLabel !== label;
  const now = performance.now();
  if (starting) {
    hoverStartedAt = now;
    activeBodyLabel = label;
    element.querySelector('.destination-hover-width').textContent = label;
    element.hidden = false;
  }
  const count = reducedMotion.matches ? label.length : 1 + Math.floor((now - hoverStartedAt) / hoverCharacterInterval);
  const visibleText = label.slice(0, count);
  const text = element.querySelector('.destination-hover-text');
  if (text.textContent !== visibleText) text.textContent = visibleText;
  return starting;
}

function showGalaxyHover(galaxy, x, y) {
  const changed = galaxyHoverCard.hidden || activeHoverGalaxy !== galaxy;
  if (changed) {
    cancelGalaxyStream?.();
    activeHoverGalaxy = galaxy;
    renderGalaxyCard(galaxyHoverCard, galaxy);
    galaxyHoverCard.hidden = false;
    cancelGalaxyStream = streamText(galaxyHoverCard, galaxyCharacterInterval);
  }
  positionSkyHover(galaxyHoverCard, x, y, changed);
}

function updateSkyHover(outsideGalaxies) {
  hoveredDestination = undefined;
  if (mobileCockpit.matches) {
    hoverLabel.hidden = true;
    hideGalaxyHover();
    if (state.flightMode !== 'free' || state.isWarping || !preferences.showMobileController) {
      mobileAimLabel.hidden = true;
      return;
    }
    setHoverRay(window.innerWidth / 2, window.innerHeight / 2);
    const galaxy = outsideGalaxies && pickVisibleGalaxy();
    const body = galaxy ? null : pickBodyOnHoverRay();
    if (galaxy) showTargetLabel(mobileAimLabel, `${galaxy.name} · Galaxy`);
    else if (body) showTargetLabel(mobileAimLabel, `${body.name} · ${body.type}`);
    else mobileAimLabel.hidden = true;
    return;
  }
  mobileAimLabel.hidden = true;
  if (!state.pointerOnSky || state.isDragging || state.isWarping || !state.hudVisible) {
    if (!hoverLabel.hidden) hoverLabel.hidden = true;
    hideGalaxyHover();
    return;
  }

  const { lastPointerX: x, lastPointerY: y } = state;
  setHoverRay(x, y);
  const galaxy = outsideGalaxies && pickVisibleGalaxy();
  if (galaxy) {
    if (!hoverLabel.hidden) hoverLabel.hidden = true;
    showGalaxyHover(galaxy, x, y);
    return;
  }
  hideGalaxyHover();
  const body = pickBodyOnHoverRay();
  if (body) {
    hoveredDestination = body.destination;
    const starting = showTargetLabel(hoverLabel, `${body.name} · ${body.type}`);
    positionSkyHover(hoverLabel, x, y, starting);
  } else if (!hoverLabel.hidden) {
    hoverLabel.hidden = true;
  }
}

export function renderScene() {
  const time = reducedMotion.matches ? 0 : performance.now() * 0.001;
  distantStars.position.copy(camera.position);
  const inOverview = state.flightMode === 'overview';
  const galacticDistance = camera.position.length();
  const depth = camera.position.distanceTo(overviewSystemCenter);
  const localFade = state.currentGalaxyId === 'milky_way' ? THREE.MathUtils.smoothstep(depth, 1050, 1600) : 1;
  const farView = localFade * THREE.MathUtils.smoothstep(galacticDistance, overviewRadius * 0.55, overviewRadius + 360);
  const region = getSkyRegion(state.currentGalaxyId, camera.position);
  const webExposure = state.flightMode === 'free' ? region.webExposure : 0;
  const galaxyVisibility = 1 - THREE.MathUtils.smoothstep(webExposure, 0.04, 0.87);
  const sagittariusA = destinationMeshes.get('sgr_a');
  if (sagittariusA) {
    // Resolve the distant core by distance alone so switching flight modes is seamless.
    const scale = 1 - THREE.MathUtils.smoothstep(galacticDistance, 1800, 3800);
    sagittariusA.visible = scale > 0;
    sagittariusA.scale.setScalar(Math.max(scale, 0.0001));
  }
  setGalaxyAppearance(galaxyPoints, galacticDistance, (inOverview ? 1 : farView) * galaxyVisibility, time);
  const backgroundExposure = inOverview ? 1 : THREE.MathUtils.smoothstep(region.distanceRatio, 1.08, 1.88);
  const unitsPerPixel = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, container.clientHeight);
  galaxyAtlas.visible = galaxyVisibility > 0.001;
  galaxyRoot.visible = galaxyAtlas.visible;
  for (const galaxy of galaxyAtlas.children) {
    const { galaxy: entry } = galaxy.userData;
    if (entry.id === state.currentGalaxyId) continue;
    const distance = camera.position.distanceTo(galaxy.getWorldPosition(remoteCenter));
    const detail = entry.id === region.galaxyId ? 1 : backgroundExposure;
    setAtlasGalaxyAppearance(galaxy, distance, detail, unitsPerPixel, time, galaxyVisibility);
  }
  updateLandmarks(camera, time, galaxyVisibility);
  setCosmicWebExposure(cosmicWeb, webExposure);
  setSimulatedUniversesExposure(simulatedUniverses, preferences.showSimulatedObjects
    ? THREE.MathUtils.smoothstep(webExposure, 0.52, 1) : 0);
  // Compare the sky points with a typical featured planet at its projected distance.
  const planetPixels = container.clientHeight * overviewPlanetRadius / (Math.max(depth, 1) * Math.tan(camera.fov * Math.PI / 360));
  const overviewSize = THREE.MathUtils.clamp(planetPixels * 0.85, 8.5, 18);
  distantStars.children.forEach((stars, i) => {
    stars.material.size = inOverview ? overviewSize * [0.56, 0.8, 1][i] : stars.userData.flightSize;
    stars.material.opacity = stars.userData.flightOpacity * (inOverview ? 0.48 : 1 - 0.37 * farView) * (1 - webExposure * 0.50);
    stars.geometry.setDrawRange(0, Math.ceil(stars.geometry.attributes.position.count * (inOverview ? 0.32 : 1 - 0.53 * farView)));
  });
  updateSurveyLight(camera.position);
  renderer.render(scene, camera);
  updateSkyHover(state.flightMode === 'free' && !region.insideGalaxy);
  return region;
}

function disposeGalaxy(root) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  root.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) {
      materials.add(object.material);
      if (object.material.map) textures.add(object.material.map);
    }
    if (object.isInstancedMesh) object.dispose();
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
  textures.delete(getSoftPointTexture());
  textures.forEach((texture) => texture.dispose());
}

export function buildGalaxyScene(galaxy) {
  if (!webglAvailable || !scene) return;

  if (galaxyRoot) {
    scene.remove(galaxyRoot);
    disposeGalaxy(galaxyRoot);
  }
  galaxyRoot = new THREE.Group();
  animatedHooks = [];
  scene.fog = new THREE.FogExp2(galaxy.fogColor, 0.00018);
  overviewSystemCenter = new THREE.Vector3(...galaxy.systemCenter);
  overviewRadius = galaxyRadius(galaxy);
  setAtlasOrigin(galaxyAtlas, galaxy.id);
  distantStars.quaternion.copy(galaxyAtlas.quaternion);
  outerSky.position.copy(galaxyAtlas.position);
  outerSky.quaternion.copy(galaxyAtlas.quaternion);
  const radii = galaxy.destinations.filter((body) => body.orbitAround && body.kind !== 'asteroids')
    .map((body) => body.radius).sort((a, b) => a - b);
  overviewPlanetRadius = radii[Math.floor(radii.length / 2)] ?? 6;

  // Lighting: ambient + bright starlight at the featured system + warm galactic core glow
  galaxyRoot.add(new THREE.AmbientLight(0x475569, 0.78));
  const sysLight = new THREE.PointLight(0xfff5dc, 2.5, 2200, 0.32);
  sysLight.position.set(galaxy.systemCenter[0], galaxy.systemCenter[1], galaxy.systemCenter[2]);
  galaxyRoot.add(sysLight);

  const coreLight = new THREE.PointLight(galaxy.spiralColors[1], 1.6, 1800, 0.5);
  coreLight.position.set(0, 0, 0);
  galaxyRoot.add(coreLight);

  const rim = new THREE.DirectionalLight(0x93c5fd, 0.52);
  rim.position.set(500, 320, 420);
  galaxyRoot.add(rim);

  // -----------------------------------------------------------------------
  // A. STAR DENSITY IN THE GALAXY OVERVIEW
  // -----------------------------------------------------------------------
  const rand = mulberry32(catalogSeed(galaxy.id));
  galaxyPoints = createGalaxyLight(galaxy, 9000, rand);
  galaxyPoints.name = 'Active galaxy starlight';
  galaxyRoot.add(galaxyPoints);
  const arms = galaxy.armCount || 4;

  // Luminous dust clouds follow the shape of the galaxy.
  const nebTexA = createGlowSpriteTexture(galaxy.nebulaA[0], galaxy.nebulaA[1], 'rgba(0,0,0,0)');
  const nebTexB = createGlowSpriteTexture(galaxy.nebulaB[0], galaxy.nebulaB[1], 'rgba(0,0,0,0)');
  for (let i = 0; i < 12; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: i % 2 === 0 ? nebTexA : nebTexB,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    sp.position.fromArray(sampleGalaxy(galaxy.shape, arms, i, rand));
    const s = 340 + rand() * 380;
    sp.scale.set(s, s, 1);
    galaxyRoot.add(sp);
  }

  localBodies = new Map();
  hoveredDestination = undefined;
  function registerBody(destination, object) {
    object.name = destination.name;
    object.userData.hoverTarget = {
      destination, name: destination.name, type: getObjectCategory(destination.kind) ?? destination.type
    };
    localBodies.set(destination.id, { destination, object, position: new THREE.Vector3() });
  }

  simulatedSystems = new THREE.Group();
  simulatedSystems.name = 'Simulated systems';
  setSimulatedObjectsVisible(preferences.showSimulatedObjects);
  galaxyRoot.add(simulatedSystems);
  simulatedHoverMeshes = [];
  simulatedObjectCounts = new Map();
  function registerSimulatedBody(body, mesh) {
    const category = getObjectCategory(body.kind);
    simulatedObjectCounts.set(category, (simulatedObjectCounts.get(category) ?? 0) + 1);
    mesh.name = body.name;
    // A hover target without a destination cannot enter navigation or the scanner.
    const target = { name: body.name, type: `Simulated ${category}` };
    mesh.traverse((object) => {
      if (!object.isMesh) return;
      object.userData.hoverTarget = target;
      simulatedHoverMeshes.push(object);
    });
  }
  updateSurveyLight = addSurveySystems(galaxyRoot, simulatedSystems, galaxy, rand, animatedHooks, registerBody, registerSimulatedBody);
  ({ meshes: destinationMeshes, asteroidFields } = addDestinations(galaxyRoot, galaxy, animatedHooks, registerBody));
  for (const { field, destination } of asteroidFields) {
    field.userData.hoverTarget = { destination, name: destination.name, type: getObjectCategory(destination.kind) };
  }
  const localDestinations = Array.from(localBodies.values(), ({ destination }) => destination);
  setLocalDestinations(localDestinations);
  activeDestinations = [...galaxy.destinations, ...localDestinations];

  const pickableMeshes = new Set();
  hoverRegions = [];
  for (const destination of activeDestinations) {
    const group = destinationMeshes.get(destination.id) ?? localBodies.get(destination.id).object;
    const hoverTarget = { destination, name: destination.name, type: getObjectCategory(destination.kind) ?? destination.type };
    if (destination.kind === 'nebula' || destination.kind === 'asteroids') {
      const radius = destination.kind === 'nebula' ? Math.max(22, destination.radius) : destination.radius;
      hoverRegions.push({ radius, position: group.position, hoverTarget });
      continue;
    }
    group.traverse((object) => {
      if (object.isMesh && (!object.material.transparent || object.geometry.type === 'RingGeometry')) {
        object.userData.hoverTarget ??= hoverTarget;
        pickableMeshes.add(object);
      }
    });
  }
  hoverMeshes = [...pickableMeshes];
  scene.add(galaxyRoot);
}

function initFallback2D() {
  const c = document.createElement('canvas');
  c.style.width = '100%';
  c.style.height = '100%';
  container.appendChild(c);
  const ctx = c.getContext('2d');
  function draw2D() {
    c.width = container.clientWidth;
    c.height = container.clientHeight;
    ctx.fillStyle = '#02040c';
    ctx.fillRect(0, 0, c.width, c.height);
    const d = getDestination(state.currentTargetId);
    const cx = c.width / 2, cy = c.height / 2, r = Math.min(c.width, c.height) * 0.22;
    const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    g.addColorStop(0, d.color); g.addColorStop(1, '#0f172a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }
  window.addEventListener('resize', draw2D);
  drawFallback2D = draw2D;
  draw2D();
}



export function updateWarpStreaks(intensity) {
  if (!warpLines || !camera) return;
  warpLines.visible = intensity > 0.02;
  if (!warpLines.visible) return;
  warpLines.material.opacity = Math.min(0.85, intensity * 0.9);

  const forward = new THREE.Vector3();
  camera.getWorldDirection(forward);
  const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
  const up = new THREE.Vector3().crossVectors(right, forward).normalize();

  const streakCount = warpLinePositions.length / 6;
  const t = performance.now() * 0.0025 * (1 + intensity * 3);
  const length = 6 + intensity * 38;

  for (let i = 0; i < streakCount; i++) {
    const angle = (i * 2.39996) % (Math.PI * 2);
    const radius = 5 + ((i * 7.3) % 42);
    const zOffset = ((i * 13.7 + t * 90) % 140) - 20;

    const base = camera.position.clone()
      .addScaledVector(forward, 120 - zOffset)
      .addScaledVector(right, Math.cos(angle) * radius)
      .addScaledVector(up, Math.sin(angle) * radius);
    const tail = base.clone().addScaledVector(forward, -length);

    const idx = i * 6;
    warpLinePositions[idx] = base.x; warpLinePositions[idx + 1] = base.y; warpLinePositions[idx + 2] = base.z;
    warpLinePositions[idx + 3] = tail.x; warpLinePositions[idx + 4] = tail.y; warpLinePositions[idx + 5] = tail.z;
  }
  warpLines.geometry.attributes.position.needsUpdate = true;
}
