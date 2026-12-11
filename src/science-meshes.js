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

export function addCrabFilaments(group, { radius }) {
  const random = mulberry32(1054);
  const remnant = new THREE.Group();
  remnant.rotation.z = -0.42;
  group.add(remnant);

  function direction() {
    const z = 2 * random() - 1;
    const angle = fullTurn * random();
    const span = Math.sqrt(1 - z * z);
    return new THREE.Vector3(span * Math.cos(angle), span * Math.sin(angle), z);
  }

  function addGas(positions, colors, size, opacity) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    remnant.add(new THREE.Points(geometry, new THREE.PointsMaterial({
      map: getSoftPointTexture(), size: size * radius, vertexColors: true,
      transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending
    })));
  }

  const seeds = Array.from({ length: 37 }, direction);
  const shell = [], shellColors = [], mist = [], mistColors = [];
  const rust = new THREE.Color(0xac4537), gold = new THREE.Color(0xffcb91);
  const blue = new THREE.Color(0x43689c), teal = new THREE.Color(0x8ccac9);
  const tint = new THREE.Color();

  for (let i = 0; i < 42000; i++) {
    const { x, y, z } = direction();
    // Trace the seams where neighboring gas pockets meet on a distorted shell.
    const ripple = Math.sin(8*x + 3*y) * Math.cos(7*z - y);
    const u = x + 0.13 * Math.sin(5*y + 2*z) + 0.035 * ripple;
    const v = y + 0.12 * Math.sin(6*z - x) + 0.025 * Math.sin(17*x + y);
    const w = z + 0.11 * Math.sin(5*x + 2*y);
    let first = -Infinity, second = -Infinity;
    for (const seed of seeds) {
      const dot = seed.x*u + seed.y*v + seed.z*w;
      if (dot > first) { second = first; first = dot; }
      else if (dot > second) second = dot;
    }
    const seam = (first - second) / (0.012 + 0.008 * ripple);
    if (seam > 2 || random() > Math.exp(-seam)) continue;
    const r = radius * (0.89 + 0.09 * Math.sin(4*x - 3*y + z) + 0.055 * ripple + 0.032 * random());
    shell.push(1.32*r*x, r*(0.89*y + 0.09*x*x), 0.93*r*z);
    tint.copy(rust).lerp(gold, Math.exp(-seam) * (0.5 + 0.45*ripple));
    shellColors.push(tint.r, tint.g, tint.b);
  }
  addGas(shell, shellColors, 0.051, 0.85);

  for (let i = 0; i < 1450; i++) {
    const { x, y, z } = direction();
    const r = Math.cbrt(random());
    mist.push(radius*r*1.15*x, radius*r*(0.76*y + 0.09*Math.sin(5*x)), radius*r*0.8*z);
    tint.copy(blue).lerp(teal, r*r);
    mistColors.push(tint.r, tint.g, tint.b);
  }
  addGas(mist, mistColors, 0.30, 0.13);

  const pulsar = new THREE.Sprite(new THREE.SpriteMaterial({
    map: getSoftPointTexture(), color: 0xdbeaff, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending
  }));
  pulsar.scale.setScalar(radius * 0.075);
  remnant.add(pulsar);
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
