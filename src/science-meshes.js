import { createGlowSpriteTexture, getSoftPointTexture, mulberry32 } from './space-assets.js';

const THREE = window.THREE;
const fullTurn = 2 * Math.PI;

export function magneticFieldLine(shell, azimuth, steps = 72) {
  const end = Math.asin(1 / Math.sqrt(shell));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = end + (Math.PI - 2 * end) * i / steps;
    const distance = shell * Math.sin(angle) ** 2;
    const plane = distance * Math.sin(angle);
    return [plane * Math.cos(azimuth), distance * Math.cos(angle), plane * Math.sin(azimuth)];
  });
}

export function addMagnetar(group, destination, animatedHooks) {
  const { radius } = destination;
  const spin = new THREE.Group();
  const field = new THREE.Group();
  field.rotation.z = 0.58;
  const star = new THREE.Mesh(new THREE.SphereGeometry(radius, 36, 24), new THREE.MeshBasicMaterial({ color: 0xe4dfff }));
  field.add(star);
  for (const shell of [2.1, 3.2, 4.7]) {
    const material = new THREE.LineBasicMaterial({ color: shell === 2.1 ? 0xe2c2ff : 0x9b80ed, transparent: true, opacity: 0.40 });
    for (let i = 0; i < 8; i++) {
      const path = magneticFieldLine(shell, i * fullTurn / 8)
        .map(([x, y, z]) => new THREE.Vector3(x * radius, y * radius, z * radius));
      field.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(path), material));
    }
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: createGlowSpriteTexture('rgba(230,214,255,0.8)', 'rgba(150,107,255,0.36)', 'rgba(0,0,0,0)'),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  halo.scale.setScalar(radius * 4);
  field.add(halo);
  spin.add(field);
  group.add(spin);
  animatedHooks.push((dt) => { spin.rotation.y += dt * 0.48; });
}

export function addCrabFilaments(group, destination) {
  const random = mulberry32(1054);
  const filaments = [];
  const colors = [];
  const palette = [0xf2996e, 0xbc5d46, 0xe8c194, 0x7fabe5].map((value) => new THREE.Color(value));
  for (let strand = 0; strand < 95; strand++) {
    const { radius } = destination;
    const r = radius * (0.55 + random() * 0.48);
    const start = random() * fullTurn;
    const polar = Math.acos(2 * random() - 1);
    const phase = random() * fullTurn;
    const tint = palette[strand % palette.length];
    const points = Array.from({ length: 21 }, (_, index) => {
      const t = index / 20;
      const phi = start + t * 0.72;
      const theta = polar + 0.30 * Math.sin(t * 3.1 + phase);
      return [1.3 * r * Math.sin(theta) * Math.cos(phi), r * Math.cos(theta), r * Math.sin(theta) * Math.sin(phi)];
    });
    for (let i = 1; i < points.length; i++) {
      filaments.push(...points[i - 1], ...points[i]);
      colors.push(tint.r, tint.g, tint.b, tint.r, tint.g, tint.b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(filaments, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  group.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.56, depthWrite: false, blending: THREE.AdditiveBlending
  })));
  const plasma = new THREE.Sprite(new THREE.SpriteMaterial({
    map: createGlowSpriteTexture('rgba(212,232,255,0.68)', 'rgba(68,131,228,0.42)', 'rgba(0,0,0,0)'),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  plasma.scale.set(destination.radius * 1.6, destination.radius * 1.25, 1);
  group.add(plasma);
}

export function addRelativisticJet(group, disk, animatedHooks) {
  const jet = new THREE.Group();
  jet.quaternion.copy(disk.quaternion);
  group.add(jet);
  const streamGeometry = new THREE.CylinderGeometry(10, 2.2, 300, 24, 1, true);
  streamGeometry.rotateX(Math.PI / 2);
  streamGeometry.translate(0, 0, 164);
  const streamMaterial = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `
      varying vec3 plumeNormal;
      varying vec3 towardEye;
      varying float along;
      void main() {
        plumeNormal = normalize(normalMatrix * normal);
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        towardEye = -eye.xyz;
        along = uv.y;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      varying vec3 plumeNormal;
      varying vec3 towardEye;
      varying float along;
      void main() {
        float facing = abs(dot(normalize(plumeNormal), normalize(towardEye)));
        float taper = smoothstep(0.0, 0.08, along) * (1.0 - smoothstep(0.68, 1.0, along));
        float knots = 0.55 + 0.40 * pow(0.5 + 0.5 * sin(along * 44.0), 3.0);
        gl_FragColor = vec4(0.24, 0.54, 0.98, taper * knots * 0.20 * facing * facing);
      }`
  });
  jet.add(new THREE.Mesh(streamGeometry, streamMaterial));
  const random = mulberry32(87);
  const grains = Array.from({ length: 1050 }, (_, i) => ({
    phase: random(), turn: random() * fullTurn, width: random() ** 2, drift: 0.12 + random() * 0.16,
    direction: i < 910 ? 1 : -1
  }));
  const geometry = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array(grains.length * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const colors = new THREE.BufferAttribute(new Float32Array(grains.length * 3), 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', positions);
  geometry.setAttribute('color', colors);
  const plume = new THREE.Points(geometry, new THREE.PointsMaterial({
    map: getSoftPointTexture(), size: 3.7, vertexColors: true, transparent: true, opacity: 0.74,
    depthWrite: false, blending: THREE.AdditiveBlending
  }));
  plume.frustumCulled = false;
  jet.add(plume);
  let cycle = 0;
  function update(dt) {
    cycle += dt;
    grains.forEach(({ phase, turn, width, drift, direction }, index) => {
      const progress = (phase + cycle * drift) % 1;
      const length = direction === 1 ? 315 : 105;
      const z = direction * (15 + length * progress);
      const r = width * (3 + 18 * progress);
      const knot = 0.34 + 0.66 * (0.5 + 0.5 * Math.cos(z * 0.18)) ** 2;
      const brightness = knot * (1 - progress ** 4) * Math.min(1, progress * 28) * (direction === 1 ? 1 : 0.23);
      positions.setXYZ(index, Math.cos(turn + progress * 4) * r + 14 * progress ** 2, Math.sin(turn + progress * 4) * r, z);
      colors.setXYZ(index, brightness * 0.35, brightness * 0.72, brightness);
    });
    positions.needsUpdate = true;
    colors.needsUpdate = true;
  }
  update(0);
  animatedHooks.push(update);
}
