import { addDestinations } from './destination-meshes.js';
import { catalogSeed } from '../components/physics-profiles.js';
import { createGalaxyLight, galaxyRadius, setGalaxyAppearance } from './galaxy-light.js';
import { sampleGalaxy } from './galaxy-shape.js';
import { createGlowSpriteTexture, createOrbitCircleLine, createRadialRingMesh, getSoftPointTexture, mulberry32 } from './space-assets.js';
import { createDistantStars } from './starfield.js';
import { createGalaxyAtlas, getSkyRegion, setAtlasOrigin } from './universe.js';
import { getDestination, state } from './state.js';

const THREE = window.THREE;
const remoteCenter = new THREE.Vector3();

export const container = document.getElementById('space-container');
export let camera, renderer;
export let webglAvailable = true;
let scene;
let galaxyRoot = null;
let distantStars;
let galaxyAtlas;
let galaxyPoints;
let overviewPlanetRadius;
let overviewSystemCenter;
let overviewRadius;
let animatedHooks = [];
let destinationMeshes = new Map();
let warpLines = null;
let warpLinePositions = null;
export let drawFallback2D;

export function initThreeRenderer() {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(58, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 200000);

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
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
}

export function getOverviewDistance() {
  const halfAngle = Math.atan(Math.tan(58 * Math.PI / 360) * Math.min(camera.aspect, 1));
  return Math.min(17500, (overviewRadius ?? 2400) / Math.sin(halfAngle) * 1.15);
}

export function getDestinationPosition(destination) {
  return destinationMeshes.get(destination.id)?.position ?? new THREE.Vector3(...destination.pos);
}

export function advanceScene(dt) {
  for (const animate of animatedHooks) animate(dt);
}

export function renderScene() {
  distantStars.position.copy(camera.position);
  const inOverview = state.flightMode === 'overview';
  const galacticDistance = camera.position.length();
  const farView = THREE.MathUtils.smoothstep(galacticDistance, overviewRadius * 0.55, overviewRadius + 360);
  setGalaxyAppearance(galaxyPoints, galacticDistance, inOverview ? 1 : farView);
  const region = getSkyRegion(state.currentGalaxyId, camera.position);
  const backgroundExposure = inOverview ? 1 : THREE.MathUtils.smoothstep(region.distanceRatio, 1.08, 1.88);
  galaxyAtlas.visible = backgroundExposure > 0.001 || region.galaxyId !== state.currentGalaxyId;
  if (galaxyAtlas.visible) {
    for (const galaxy of galaxyAtlas.children) {
      const { galaxyId, radius } = galaxy.userData;
      if (galaxyId === state.currentGalaxyId) continue;
      const distance = camera.position.distanceTo(galaxy.getWorldPosition(remoteCenter));
      const brightness = 1 - 0.24 * THREE.MathUtils.smoothstep(distance, radius + 360, radius * 3.5);
      // Keep the approaching galaxy in view while its surroundings grow fainter.
      const exposure = galaxyId === region.galaxyId ? 1 : backgroundExposure;
      setGalaxyAppearance(galaxy, distance, brightness * exposure);
    }
  }
  // Compare the sky points with a typical featured planet at its projected distance.
  const depth = camera.position.distanceTo(overviewSystemCenter);
  const planetPixels = container.clientHeight * overviewPlanetRadius / (Math.max(depth, 1) * Math.tan(camera.fov * Math.PI / 360));
  const overviewSize = THREE.MathUtils.clamp(planetPixels * 0.85, 8.5, 18);
  distantStars.children.forEach((stars, i) => {
    stars.material.size = inOverview ? overviewSize * [0.56, 0.8, 1][i] : stars.userData.flightSize;
    stars.material.opacity = stars.userData.flightOpacity * (inOverview ? 0.48 : 1 - 0.37 * farView);
    stars.geometry.setDrawRange(0, Math.ceil(stars.geometry.attributes.position.count * (inOverview ? 0.32 : 1 - 0.53 * farView)));
  });
  renderer.render(scene, camera);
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

  // -----------------------------------------------------------------------
  // B. PROCEDURAL PLANETARY SYSTEMS IN AND AROUND THE DISK
  // -----------------------------------------------------------------------
  const starColors = ['#fde047', '#93c5fd', '#fdba74', '#f87171', '#e0f2fe', '#fcd34d'];
  const planetPalette = ['#38bdf8', '#f59e0b', '#10b981', '#a78bfa', '#fb7185', '#94a3b8', '#f97316', '#2dd4bf', '#eab308', '#60a5fa'];
  const sharedSphereGeo = new THREE.SphereGeometry(1, 20, 16);
  const starGlowTex = createGlowSpriteTexture('rgba(255,255,255,0.85)', 'rgba(186,230,253,0.3)', 'rgba(0,0,0,0)');

  const systemCandidates = 28;
  const systemsPerHemisphere = 6;
  const positions = [];
  for (let i = 0; i < systemCandidates; i++) {
    const [x, y, z] = sampleGalaxy(galaxy.shape, arms, i, rand);
    if (Math.hypot(x, y, z) < 240 || Math.hypot(x - galaxy.systemCenter[0], y, z - galaxy.systemCenter[2]) < 390) continue;
    positions.push([x, y, z]);
  }

  // Distribute nearby systems across azimuth so either hemisphere has visible landmarks.
  const [systemX, systemY, systemZ] = galaxy.systemCenter;
  for (const side of [-1, 1]) {
    for (let i = 0; i < systemsPerHemisphere; i++) {
      const angle = (i + (side > 0 ? 0.5 : 0)) * Math.PI * 2 / systemsPerHemisphere + (rand() - 0.5) * 0.25;
      const radius = 260 + rand() * 240;
      const height = 510 + rand() * 310;
      positions.push([
        systemX + Math.cos(angle) * radius,
        systemY + height * side,
        systemZ + Math.sin(angle) * radius
      ]);
    }
  }

  for (const position of positions) {
    const sysGroup = new THREE.Group();
    sysGroup.name = 'Procedural planetary system';
    sysGroup.position.fromArray(position);
    // Tilt the star system as a whole so the orbit tracks and planets share a plane.
    sysGroup.rotation.set((rand() - 0.5) * 2.4, 0, (rand() - 0.5) * 2.4);

    const starCol = starColors[Math.floor(rand() * starColors.length)];
    const starRad = 5.5 + rand() * 5.5;
    const starMesh = new THREE.Mesh(sharedSphereGeo, new THREE.MeshBasicMaterial({ color: starCol }));
    starMesh.scale.setScalar(starRad);
    sysGroup.add(starMesh);

    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: starGlowTex, color: starCol, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    glow.scale.set(starRad * 5.5, starRad * 5.5, 1);
    sysGroup.add(glow);

    // 2 to 5 circular orbiting planets around this unnamed star
    const pCount = 2 + Math.floor(rand() * 4);
    for (let p = 0; p < pCount; p++) {
      const pOrbitR = starRad * 2.4 + p * (14 + rand() * 8);
      const pRad = 1.4 + rand() * 2.8;
      const pCol = planetPalette[Math.floor(rand() * planetPalette.length)];
      const pPivot = new THREE.Group();
      pPivot.rotation.y = rand() * Math.PI * 2;

      const pMesh = new THREE.Mesh(
        sharedSphereGeo,
        new THREE.MeshStandardMaterial({ color: pCol, roughness: 0.72, metalness: 0.06 })
      );
      pMesh.scale.setScalar(pRad);
      pMesh.position.set(pOrbitR, 0, 0);
      pPivot.add(pMesh);

      // Occasional subtle ring on an unnamed gas giant
      if (pRad > 3.1 && rand() > 0.55) {
        const pRing = createRadialRingMesh(pRad * 1.35, pRad * 2.0, 'uranus', false);
        pRing.position.set(pOrbitR, 0, 0);
        pRing.rotation.x = Math.PI / 2;
        pRing.rotation.y = 0.35;
        pPivot.add(pRing);
      }

      sysGroup.add(pPivot);
      sysGroup.add(createOrbitCircleLine([0, 0, 0], pOrbitR, 0x94a3b8, 0.12));

      const orbitSpeed = (0.18 * galaxy.physics.orbitRate / (p + 1)) * (rand() > 0.1 ? 1 : -1);
      animatedHooks.push((dt) => { pPivot.rotation.y += orbitSpeed * dt; });
    }

    galaxyRoot.add(sysGroup);
  }

  destinationMeshes = addDestinations(galaxyRoot, galaxy.destinations, galaxy.physics, animatedHooks);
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
