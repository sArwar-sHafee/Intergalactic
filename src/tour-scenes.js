import { createRadialRingMesh, getSoftPointTexture, mulberry32 } from './space-assets.js';

const THREE = window.THREE;
const scenes = new Map();
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 150);
export const supportsTourScene = view => view === 'merger' || view === 'cluster';

function particles(scene, positions, colors, size) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  scene.add(new THREE.Points(geometry, new THREE.PointsMaterial({
    size, vertexColors: true, map: getSoftPointTexture(), transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending
  })));
}

function buildCluster(scene, rand) {
  const positions = [], colors = [], cores = [], lights = [];
  const point = new THREE.Vector3();
  for (let i = 0; i < 95; i++) {
    const center = new THREE.Vector3().setFromSphericalCoords(
      i ? 1 + 6 * rand() : 0, Math.acos(2 * rand() - 1), 2 * Math.PI * rand()
    );
    const tilt = new THREE.Euler(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    const radius = i ? 0.15 + rand() * 0.65 : 1.45;
    const warm = rand() < 0.4;
    cores.push(...center.toArray());
    lights.push(1, 0.86, 0.66);
    for (let j = 0; j < 550 * radius; j++) {
      const r = rand() ** 2;
      const a = r * 5 + (j % 2) * Math.PI + rand() * 0.9;
      point.set(Math.cos(a) * r, Math.sin(a) * r, (rand() - 0.5) * 0.12)
        .multiplyScalar(radius).applyEuler(tilt).add(center);
      positions.push(point.x, point.y, point.z);
      if (warm || r < 0.2) colors.push(0.78, 0.47, 0.25);
      else colors.push(0.25, 0.49, 1);
    }
  }
  particles(scene, positions, colors, 0.055);
  particles(scene, cores, lights, 0.45);
  return () => {};
}

function buildBlackHoles(scene, merge = true) {
  const holes = [1, 0.84].map(radius => {
    const hole = new THREE.Group();
    const shadow = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 40),
      new THREE.MeshBasicMaterial({ color: 0x000000 }));
    const disk = createRadialRingMesh(radius * 1.08, radius * 2.45, 'blackhole', true);
    disk.rotation.x = 1.28;
    const rim = new THREE.Sprite(new THREE.SpriteMaterial({
      map: getSoftPointTexture(), color: 0xff943c, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    rim.scale.setScalar(radius * 6);
    hole.add(shadow, disk, rim);
    scene.add(hole);
    return hole;
  });
  return time => {
    const p = merge ? Math.min(1, time / 7) : 0;
    const angle = merge ? 14 * (1 - (1 - p) ** 0.62) : time * 0.55;
    const distance = 3.15 * (1 - p) ** 0.4;
    holes.forEach((hole, i) => {
      const r = distance * (i ? -1.1 : 0.9);
      hole.position.set(r * Math.cos(angle), 0, r * Math.sin(angle));
      hole.children[1].rotation.z = merge ? -time : -time * 0.55;
      hole.visible = !i || p < 1;
      hole.scale.setScalar(i ? 1 : 1 + 0.5 * p ** 18);
    });
  };
}

// The flight scene shares these models with the independent science illustrations.
export function addFlightLandmarks(sky, positions) {
  const binary = new THREE.Group();
  binary.name = 'Simulated binary black holes';
  binary.position.copy(positions.binary);
  binary.scale.setScalar(8);
  const orbit = buildBlackHoles(binary, false);

  const cluster = new THREE.Group();
  cluster.name = 'Simulated galaxy cluster';
  cluster.position.copy(positions.cluster);
  const scale = 360;
  cluster.scale.setScalar(scale);
  buildCluster(cluster, mulberry32(150914));
  for (const points of cluster.children) {
    // Point sizes are in camera units, independent of the group's scale.
    points.material.size *= scale;
    points.material.fog = false;
  }
  sky.add(binary, cluster);
  const center = new THREE.Vector3();
  return (camera, time, visibility) => {
    binary.visible = camera.position.distanceTo(binary.getWorldPosition(center)) < 4000;
    if (binary.visible) orbit(time);
    const distance = camera.position.distanceTo(cluster.getWorldPosition(center));
    const opacity = visibility * (1 - THREE.MathUtils.smoothstep(distance, 8500, 14500));
    cluster.visible = opacity > 0;
    for (const points of cluster.children) points.material.opacity = opacity;
  };
}

function build(view) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x020510);
  const rand = mulberry32(150914);
  const positions = [], colors = [];
  for (let i = 0; i < 6000; i++) {
    const light = rand() ** 3;
    positions.push(rand() * 100 - 50, rand() * 100 - 50, rand() * 100 - 50);
    colors.push(light * 0.7, light * 0.85, light);
  }
  particles(scene, positions, colors, 0.13);
  const update = view === 'merger' ? buildBlackHoles(scene) : buildCluster(scene, rand);
  return { scene, update };
}

export function renderTourScene(renderer, view, time, yaw = 0, pitch = 0) {
  if (!scenes.has(view)) scenes.set(view, build(view));
  const { scene, update } = scenes.get(view);
  update(time);
  const aspect = renderer.domElement.width / renderer.domElement.height;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  const cluster = view === 'cluster';
  const distance = (cluster ? 13 + Math.min(time, 6) * 1.4 : 15) / Math.min(1, aspect);
  camera.position.setFromSphericalCoords(distance, Math.PI / 2 - (cluster ? 0.2 : 0.56) - pitch,
    yaw + time * (cluster ? 0.14 : 0.05));
  camera.lookAt(0, 0, 0);
  renderer.render(scene, camera);
}
