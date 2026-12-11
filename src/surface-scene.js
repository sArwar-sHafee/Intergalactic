import { catalogSeed } from '../components/physics-profiles.js';
import { mulberry32 } from './space-assets.js';
import { groundFragment, groundVertex, skyFragment, skyVertex } from './surface-shaders.js';

const THREE = window.THREE;
const terrainSize = 560;
const siteRadius = 110;
const pitchLimit = 1.35;
const mouseYawSensitivity = 0.002;
const mousePitchSensitivity = 0.00165;
const mouseLookResponse = 20;
const edgeTurnRate = 1.8;
const dragLookSensitivity = 0.0045;
const jumpSpeed = 4.8;
const runSpeedMultiplier = 2;
const heightAdjustLimit = 1.05;
const heightAdjustSpeed = 1.1;
const materialTypes = { ice: 1, lava: 2, water: 3, clouds: 4, plasma: 5 };
const plasmaPatterns = { solar: 1, flare: 2, giant: 3, blue: 4, quiet: 5 };
const color = (value) => new THREE.Color(value);

function createTerrainSampler(profile, random) {
  const values = Float32Array.from({ length: 4096 }, () => random());
  const offset = random() * 130;
  const craters = Array.from({ length: profile.craters ?? 0 }, () => ({
    x: (random() - 0.5) * 350, z: (random() - 0.5) * 350, radius: 7 + random() * 25
  }));
  function noise(x, y) {
    const a = Math.floor(x);
    const b = Math.floor(y);
    const fx = x - a;
    const fy = y - b;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const value = (i, j) => values[(i * 197 + j * 271) & 4095];
    const row = (j) => THREE.MathUtils.lerp(value(a, j), value(a + 1, j), u);
    return THREE.MathUtils.lerp(row(b), row(b + 1), v);
  }
  return (x, z) => {
    const px = x * profile.grain + offset;
    const pz = z * profile.grain - offset;
    const broad = noise(px * 0.54, pz * 0.54);
    const middle = noise(px * 1.23 + 13, pz * 1.12 - 21);
    const small = noise(px * 3.6 - 25, pz * 3.6 + 11);
    const ridge = (1 - Math.abs(2 * middle - 1)) ** 2 * Math.max(0, broad - 0.23);
    const dune = profile.dunes ? Math.sin(px * 3.4 + broad * 3 + pz * 0.41) * profile.dunes * 0.22 : 0;
    const distance = Math.hypot(x, z);
    let height = (1.6 * broad + 0.62 * middle + 0.24 * small - 1.18 + dune) * profile.relief;
    if (profile.ridges) height += ridge * profile.relief * 1.4 * Math.min(1, distance / 34);
    for (const crater of craters) {
      const r = Math.hypot(crater.x - x, crater.z - z) / crater.radius;
      if (r > 1.34) continue;
      height += crater.radius * (0.14 * Math.exp(-((r - 0.91) ** 2) * 65)
        - 0.19 * (1 - THREE.MathUtils.smoothstep(r, 0.36, 0.97)));
    }
    if (profile.vegetation) {
      const coast = Math.hypot((x - 6) * 0.88, (z + 52) * 0.66);
      const inlet = 1 - THREE.MathUtils.smoothstep(coast, 11, 48);
      const shore = (1 - THREE.MathUtils.smoothstep(distance, 7, 31)) * 0.78;
      height = THREE.MathUtils.lerp(height - inlet * 22, 1.9 - 0.11 * (4 - z), shore);
    }
    // Lower the far edge so it blends into the horizon from anywhere inside the site.
    return height - THREE.MathUtils.smoothstep(distance, 150, 280) * 30;
  };
}

function addTerrain(scene, profile, uniforms, sampleHeight) {
  const geometry = new THREE.PlaneGeometry(terrainSize, terrainSize, 240, 240).rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    positions.setY(i, sampleHeight(positions.getX(i), positions.getZ(i)));
  }
  geometry.computeVertexNormals();
  const material = new THREE.ShaderMaterial({
    vertexShader: groundVertex, fragmentShader: groundFragment, uniforms: {
      ...uniforms, uMaterial: { value: materialTypes[profile.materials] ?? 0 },
      uStorm: { value: Number(Boolean(profile.storm)) }, uAccent: { value: Number(Boolean(profile.vegetation)) }
    }
  });
  scene.add(new THREE.Mesh(geometry, material));
  if (profile.waterline !== undefined) {
    const water = new THREE.Mesh(new THREE.PlaneGeometry(terrainSize, terrainSize, 180, 180).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        vertexShader: groundVertex, fragmentShader: groundFragment, uniforms: {
          ...uniforms, uLand: { value: color('#064b68') }, uLight: { value: color('#52c1b9') },
          uMaterial: { value: materialTypes.water }, uStorm: { value: 0 }, uAccent: { value: 0 }
        }
      }));
    water.position.y = profile.waterline;
    scene.add(water);
  }
}

function addLandmarks(scene, profile, random, sampleHeight) {
  if (profile.airborne || profile.materials === 'water') return;
  const tree = profile.vegetation;
  const count = tree ? 450 : 270;
  const geometry = tree ? new THREE.LatheGeometry([
    [0, -1.3], [0.095, -1.3], [0.095, -0.95], [0.64, -0.95], [0.32, -0.23],
    [0.49, -0.26], [0.24, 0.39], [0.34, 0.33], [0, 1.32]
  ].map(([radius, height]) => new THREE.Vector2(radius, height)), 8) : new THREE.DodecahedronGeometry(1);
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  const features = new THREE.InstancedMesh(geometry, material, count);
  const instance = new THREE.Object3D();
  const tint = new THREE.Color();
  let placed = 0;
  for (let i = 0; i < count * 3 && placed < count; i++) {
    const x = (random() - 0.5) * 288;
    const z = (random() - 0.5) * 288;
    const height = sampleHeight(x, z);
    if (tree && (height < profile.waterline + 0.6 || height > 14 || Math.hypot(x, z - 4) < 7)) continue;
    const size = tree ? 0.55 + random() * 1.13 : 0.14 + random() ** 2 * 1.14;
    instance.position.set(x, height + size * (tree ? 1.35 : 0.33), z);
    instance.rotation.set(tree ? 0 : random() * 6, random() * 6, tree ? 0 : random() * 6);
    instance.scale.set(size * (tree ? 1 : 1.3), size, size);
    instance.updateMatrix();
    features.setMatrixAt(placed, instance.matrix);
    tint.set(tree ? '#43853d' : profile.light).multiplyScalar(0.46 + random() * 0.42);
    features.setColorAt(placed++, tint);
  }
  features.count = placed;
  scene.add(features);
}

function addBeltRocks(scene, random, profile) {
  const geometry = new THREE.IcosahedronGeometry(1, 1);
  const shape = geometry.attributes.position;
  for (let i = 0; i < shape.count; i++) {
    const scale = 0.78 + 0.21 * Math.sin(shape.getX(i) * 11 + shape.getY(i) * 14 + shape.getZ(i) * 7);
    shape.setXYZ(i, shape.getX(i) * scale, shape.getY(i) * scale, shape.getZ(i) * scale);
  }
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ color: profile.light, flatShading: true });
  for (let i = 0; i < 18; i++) {
    const rock = new THREE.Mesh(geometry, material);
    const heading = (random() - 0.5) * Math.PI * 2;
    const radius = 145 + random() * 210;
    rock.position.set(Math.sin(heading) * radius, 26 + random() * 70, -Math.cos(heading) * radius);
    rock.scale.set(2 + random() * 13, 1 + random() * 5, 3 + random() * 7);
    rock.rotation.set(random() * 4, random() * 4, random() * 4);
    scene.add(rock);
  }
}

function selectLandingSite(sampleHeight) {
  const site = new THREE.Vector3(0, 0, 4);
  let bestView = -Infinity;
  for (const x of [-27, -14, 0, 14, 27]) {
    for (const z of [-11, 4, 19, 34]) {
      const base = sampleHeight(x, z);
      const foreground = Math.max(sampleHeight(x - 5, z - 10), sampleHeight(x, z - 12), sampleHeight(x + 5, z - 10));
      const middle = sampleHeight(x, z - 34);
      const slope = Math.abs(sampleHeight(x - 3, z) - sampleHeight(x + 3, z));
      const view = (base - foreground) * 1.2 + (base - middle) * 0.31 - slope - Math.hypot(x, z - 4) * 0.08;
      if (view > bestView) {
        site.set(x, 0, z);
        bestView = view;
      }
    }
  }
  return site;
}

export function createSurfaceScene(destination, profile, parent, aspect, reducedMotion) {
  const seed = catalogSeed(destination.id);
  const random = mulberry32(seed);
  const isSolarBody = destination.galaxyId === 'milky_way' && !destination.observed;
  const land = color(profile.land);
  if (!isSolarBody) {
    const tint = color(destination.color ?? profile.light);
    land.lerp(tint, 0.15).offsetHSL((random() - 0.5) * 0.09, 0, 0);
  }
  const sun = new THREE.Vector3(-0.30 - random() * 0.20, 0.38 + random() * 0.14, -0.85).normalize();
  const uniforms = {
    uSeed: { value: (seed % 53900) / 117 },
    uTime: { value: 0 },
    uSun: { value: sun },
    uPlasmaPattern: { value: plasmaPatterns[profile.plasmaPattern] ?? 0 },
    uAtmosphere: { value: profile.atmosphere ?? 0 },
    uLand: { value: land },
    uSky: { value: color(profile.sky) },
    uLight: { value: color(profile.light) },
    uHaze: { value: color(profile.haze) }
  };
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, aspect(), 0.15, 850);
  const hostSize = parent ? Math.min(0.14, Math.max(0.036, parent.radius / destination.radius * 0.01)) : 0;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(690, 36, 22), new THREE.ShaderMaterial({
    vertexShader: skyVertex, fragmentShader: skyFragment, side: THREE.BackSide, depthWrite: false,
    uniforms: {
      ...uniforms,
      uRings: { value: Number(Boolean(destination.rings)) },
      uHost: { value: color(parent?.color ?? '#ffffff') },
      uHostSize: { value: hostSize },
      uHostDirection: { value: new THREE.Vector3(0.23, 0.28, -1).normalize() },
      uHostRings: { value: Number(Boolean(parent?.rings)) },
      uMode: { value: profile.materials === 'plasma' ? 2 : Number(profile.materials === 'clouds') },
      uTail: { value: profile.pulsar ? 2 : Number(profile.comet) }
    }
  }));
  sky.renderOrder = -1;
  scene.add(sky);
  scene.fog = new THREE.FogExp2(profile.haze, 0.0007 + 0.0038 * (profile.atmosphere ?? 0));
  scene.add(new THREE.HemisphereLight('#fff2e1', profile.land, 1.15));
  const light = new THREE.DirectionalLight('#fff0d6', 1.4);
  light.position.copy(sun);
  scene.add(light);

  const sampleHeight = createTerrainSampler(profile, random);
  addTerrain(scene, profile, uniforms, sampleHeight);
  addLandmarks(scene, profile, random, sampleHeight);
  if (profile.belt) addBeltRocks(scene, random, profile);

  const initialPitch = profile.materials === 'plasma' ? -0.17 : profile.vegetation ? -0.11 : 0.015;
  const direction = new THREE.Euler(initialPitch, 0, 0, 'YXZ');
  const pendingMouseLook = new THREE.Vector2();
  const forward = new THREE.Vector3();
  const strafe = new THREE.Vector3();
  const movement = new THREE.Vector3();
  const position = profile.airborne || profile.vegetation || profile.materials === 'water'
    ? new THREE.Vector3(0, 0, 4) : selectLandingSite(sampleHeight);
  const siteFloor = (x, z) => Math.max(profile.waterline ?? -Infinity, sampleHeight(x, z));
  const eyeHeight = profile.airborne ? 17 : 5.1;
  // Compress gravity extremes so even tiny bodies and stellar descents remain playable.
  const gravity = Math.min(22, 2.6 + 7.2 * (profile.gravity / 9.8) ** 0.72);
  let descent = reducedMotion.matches ? 0 : 1.65;
  let jumpHeight = 0;
  let jumpVelocity = 0;
  let heightAdjustment = 0;
  function updateCamera() {
    const height = eyeHeight + 9 * descent ** 2 + jumpHeight + heightAdjustment;
    camera.position.set(position.x, siteFloor(position.x, position.z) + height, position.z);
    camera.quaternion.setFromEuler(direction);
    sky.position.copy(camera.position);
  }
  function look(horizontal, vertical) {
    direction.y += horizontal;
    direction.x = THREE.MathUtils.clamp(direction.x + vertical, -pitchLimit, pitchLimit);
  }
  function lookWithPointer(dx, dy, dragging) {
    if (dragging) {
      pendingMouseLook.set(0, 0);
      look(-dx * dragLookSensitivity, dy * dragLookSensitivity);
      return;
    }

    pendingMouseLook.x -= dx * mouseYawSensitivity;
    const targetPitch = direction.x + pendingMouseLook.y - dy * mousePitchSensitivity;
    pendingMouseLook.y = THREE.MathUtils.clamp(targetPitch, -pitchLimit, pitchLimit) - direction.x;
  }
  updateCamera();

  return {
    lookWithPointer,
    jump() {
      if (descent === 0 && jumpHeight === 0 && jumpVelocity === 0) jumpVelocity = jumpSpeed;
    },
    render(renderer, dt, keys, heldControls, mouseLookX) {
      if (mouseLookX === null) pendingMouseLook.set(0, 0);
      const mouseBlend = reducedMotion.matches ? 1 : -Math.expm1(-mouseLookResponse * dt);
      const edgePosition = mouseLookX ?? 0;
      const edgeStrength = THREE.MathUtils.smoothstep(Math.abs(edgePosition), 0.88, 0.99);
      const edgeYaw = -Math.sign(edgePosition) * edgeStrength * edgeTurnRate * dt;
      const turnLeft = keys.ArrowLeft || keys.KeyZ || heldControls.KeyZ;
      const turnRight = keys.ArrowRight || keys.KeyX || heldControls.KeyX;
      const keyYaw = (Number(Boolean(turnLeft)) - Number(Boolean(turnRight))) * dt * 0.95;
      const keyPitch = (Number(Boolean(keys.ArrowUp)) - Number(Boolean(keys.ArrowDown))) * dt * 0.82;
      look(keyYaw + edgeYaw + pendingMouseLook.x * mouseBlend, keyPitch + pendingMouseLook.y * mouseBlend);
      pendingMouseLook.multiplyScalar(1 - mouseBlend);
      forward.set(-Math.sin(direction.y), 0, -Math.cos(direction.y));
      strafe.set(Math.cos(direction.y), 0, -Math.sin(direction.y));
      movement.copy(forward).multiplyScalar(Number(Boolean(keys.KeyW)) - Number(Boolean(keys.KeyS)));
      movement.addScaledVector(strafe, Number(Boolean(keys.KeyD)) - Number(Boolean(keys.KeyA)));
      const movementSpeed = (profile.airborne ? 18 : 8)
        * (keys.ShiftLeft || keys.ShiftRight ? runSpeedMultiplier : 1);
      position.addScaledVector(movement.normalize(), dt * movementSpeed);
      position.clampLength(0, siteRadius);
      descent = reducedMotion.matches ? 0 : Math.max(0, descent - dt);
      const verticalInput = Number(Boolean(keys.KeyQ || heldControls.KeyQ))
        - Number(Boolean(keys.KeyE || heldControls.KeyE));
      heightAdjustment = THREE.MathUtils.clamp(heightAdjustment + verticalInput * dt * heightAdjustSpeed,
        -heightAdjustLimit, heightAdjustLimit);
      if (jumpHeight > 0 || jumpVelocity > 0) {
        jumpHeight = Math.max(0, jumpHeight + jumpVelocity * dt - 0.5 * gravity * dt ** 2);
        jumpVelocity = jumpHeight > 0 ? jumpVelocity - gravity * dt : 0;
      }
      if (!reducedMotion.matches) uniforms.uTime.value += dt;
      const viewportAspect = aspect();
      if (camera.aspect !== viewportAspect) {
        camera.aspect = viewportAspect;
        camera.updateProjectionMatrix();
      }
      updateCamera();
      renderer.render(scene, camera);
      return descent === 0;
    },
    dispose() {
      const geometries = new Set();
      const materials = new Set();
      scene.traverse((object) => {
        if (object.isInstancedMesh) object.dispose();
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) materials.add(object.material);
      });
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
    }
  };
}
