import { getSoftPointTexture, mulberry32 } from './space-assets.js';

const THREE = window.THREE;

function pointCloud(positions, colors, size) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    map: getSoftPointTexture(), size, sizeAttenuation: false, vertexColors: true,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  });
  return new THREE.Points(geometry, material);
}

export function createCosmicWeb(chartedCenters = []) {
  const random = mulberry32(69413);
  const count = 500;
  const scatter = () => random() + random() - 1;
  const nodes = Array.from({ length: count }, (_, i) => {
    const height = THREE.MathUtils.clamp(1 - 2 * (i + 0.5) / count + scatter() * 0.075, -1, 1);
    const azimuth = i * 2.399963 + scatter() * 0.25;
    const horizontal = Math.sqrt(1 - height * height);
    const radius = 81000 + scatter() * 9400;
    return new THREE.Vector3(Math.cos(azimuth) * horizontal, height, Math.sin(azimuth) * horizontal).multiplyScalar(radius);
  });
  nodes.push(...chartedCenters);
  const seen = new Set();
  const dustPositions = [], dustColors = [], clusterPositions = [], clusterColors = [];
  const cool = new THREE.Color('#8fb8ff');
  const warm = new THREE.Color('#fbc89f');
  const violet = new THREE.Color('#b48eff');
  const tint = new THREE.Color();
  const trailPoint = new THREE.Vector3();
  const bend = new THREE.Vector3();
  const turn = new THREE.Vector3();

  function addDust(point, spread, color, brightness) {
    dustPositions.push(point.x + scatter() * spread, point.y + scatter() * spread, point.z + scatter() * spread);
    dustColors.push(color.r * brightness, color.g * brightness, color.b * brightness);
  }

  nodes.forEach((node, index) => {
    const isCharted = index >= count;
    const ranked = nodes.map((other, neighbor) => ({ neighbor, distance: node.distanceToSquared(other) }))
      .filter(({ neighbor }) => neighbor !== index)
      .sort((a, b) => a.distance - b.distance);
    const neighbors = ranked.slice(0, index % 7 === 0 ? 4 : 2 + index % 2);
    if (isCharted && index % 11 === 0) neighbors.push(ranked.find(({ neighbor }) => neighbor < count));
    for (const { neighbor, distance } of neighbors) {
      const key = Math.min(index, neighbor) * nodes.length + Math.max(index, neighbor);
      if (seen.has(key)) continue;
      seen.add(key);
      const next = nodes[neighbor];
      const length = Math.sqrt(distance);
      bend.crossVectors(node, next).setLength(length * 0.14 * scatter());
      turn.copy(node).add(next).setLength(length * (0.03 + random() * 0.19));
      const strandSize = 42 + Math.floor(length / 460);
      tint.copy(cool).lerp(violet, random() * 0.64);
      for (let i = 0; i < strandSize; i++) {
        const t = (i + random()) / strandSize;
        const edge = Math.sin(t * Math.PI);
        trailPoint.copy(node).lerp(next, t).addScaledVector(bend, edge).addScaledVector(turn, edge * (0.8 - t));
        const spread = i % 3 === 0 ? 1750 : 340 + random() * 620;
        const brightness = 0.54 + random() * 0.50;
        addDust(trailPoint, spread, tint, brightness * (isCharted ? 0.56 : 1));
      }
    }

    const size = 0.45 + random() * 0.55;
    tint.copy(cool).lerp(warm, random());
    if (!isCharted) {
      clusterPositions.push(node.x, node.y, node.z);
      clusterColors.push(tint.r * size, tint.g * size, tint.b * size);
    }
    for (let i = 0; i < 38; i++) addDust(node, 490 + random() * 1850, tint, (0.48 + random() * 0.52) * (isCharted ? 0.56 : 1));
  });

  const strands = pointCloud(dustPositions, dustColors, 3.6);
  const clusters = pointCloud(clusterPositions, clusterColors, 28);
  strands.renderOrder = -3;
  clusters.renderOrder = -3;
  const web = new THREE.Group();
  web.name = 'Cosmic web';
  web.visible = false;
  web.add(strands, clusters);
  return web;
}

export function setCosmicWebExposure(web, exposure) {
  web.visible = exposure > 0.001;
  if (!web.visible) return;
  const [strands, clusters] = web.children;
  strands.material.opacity = 0.86 * exposure;
  clusters.material.opacity = 0.61 * exposure;
}

export function createSimulatedUniverses() {
  const random = mulberry32(100019);
  const palette = ['#9e9cff', '#69ced6', '#efa689', '#c595db'].map((color) => new THREE.Color(color));
  const group = new THREE.Group();
  group.name = 'Simulated universes';
  group.visible = false;
  const count = 20;
  const positions = [], colors = [];
  const normal = new THREE.Vector3(0, 0, 1);
  const rotation = new THREE.Quaternion();
  const point = new THREE.Vector3();
  const core = getSoftPointTexture();

  for (let i = 0; i < count; i++) {
    const y = 1 - 2 * (i + 0.5) / count;
    const azimuth = i * 2.399963 + 0.25;
    const horizontal = Math.sqrt(1 - y * y);
    const center = new THREE.Vector3(horizontal * Math.cos(azimuth), y, horizontal * Math.sin(azimuth));
    rotation.setFromUnitVectors(normal, center);
    center.multiplyScalar(121000 + random() * 16000);
    const radius = 3750 + random() * 2300;
    const flattening = 0.65 + random() * 0.22;
    const tilt = random() * Math.PI;
    const color = palette[i % palette.length];

    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: core, color, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
      rotation: tilt
    }));
    glow.position.copy(center);
    glow.scale.set(radius * 2.8, radius * 2.8 * flattening, 1);
    glow.renderOrder = -5;
    group.add(glow);

    for (let j = 0; j < 420; j++) {
      const angle = random() * Math.PI * 2;
      const rim = j < 135;
      const waviness = 0.72 + 0.12 * Math.cos(angle * 3 + i) + 0.055 * Math.sin(angle * 11);
      const magnitude = radius * (rim ? waviness + (random() - 0.5) * 0.12 : waviness * Math.sqrt(random()));
      const x = Math.cos(angle) * magnitude;
      const cy = Math.sin(angle) * magnitude * flattening;
      point.set(x * Math.cos(tilt) - cy * Math.sin(tilt), x * Math.sin(tilt) + cy * Math.cos(tilt),
        (random() - 0.5) * radius * 0.35).applyQuaternion(rotation).add(center);
      positions.push(point.x, point.y, point.z);
      const brightness = (rim ? 0.50 : 0.20) + random() * 0.45;
      colors.push(color.r * brightness, color.g * brightness, color.b * brightness);
    }
  }

  const points = pointCloud(positions, colors, 4.2);
  points.renderOrder = -5;
  group.add(points);
  return group;
}

export function setSimulatedUniversesExposure(group, exposure) {
  group.visible = exposure > 0.001;
  if (!group.visible) return;
  for (const layer of group.children) layer.material.opacity = exposure * (layer.isSprite ? 0.28 : 0.84);
}
