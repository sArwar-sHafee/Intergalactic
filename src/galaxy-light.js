import { catalogSeed } from '../components/physics-profiles.js';
import { sampleGalaxy, sampleSpiralOverview } from './galaxy-shape.js';
import { getSoftPointTexture, mulberry32 } from './space-assets.js';

const THREE = window.THREE;

export function galaxyRadius(galaxy) {
  if (galaxy.id === 'milky_way') return 5300;
  return { dwarf: 1160, ring: 1810, elliptical: 2000, lenticular: 2160, irregular: 1990, pair: 1960 }[galaxy.shape] ?? 2330;
}

function points(positions, colors, blending = THREE.NormalBlending) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    map: getSoftPointTexture(), vertexColors: true, sizeAttenuation: false,
    transparent: true, depthWrite: false, fog: false, blending
  });
  return new THREE.Points(geometry, material);
}

export function createGalaxyLight(galaxy, count, rand = mulberry32(catalogSeed(galaxy.id))) {
  const spPos = new Float32Array(count * 3);
  const spCol = new Float32Array(count * 3);
  const palette = galaxy.overviewColors ?? galaxy.spiralColors;
  const cCore = new THREE.Color(palette[1]);
  const cArm = new THREE.Color(palette[0]);
  const cOuter = new THREE.Color(palette[2]);
  const dust = new THREE.Color('#251525');
  const regions = galaxy.emissionColor && new THREE.Color(galaxy.emissionColor);
  const arms = galaxy.armCount || 4;
  const spiral = galaxy.shape === 'spiral' || galaxy.shape === 'barred';
  const companion = galaxy.id === 'whirlpool';
  const spiralRandom = mulberry32(catalogSeed(galaxy.id) ^ 0x31c38f);

  for (let i = 0; i < count; i++) {
    const sample = i * 9000 / count;
    let x, y, z, mixColor, intensity = 1;
    if (sample < (galaxy.shape === 'ring' || galaxy.shape === 'irregular' || galaxy.shape === 'pair' ? 350 : 1500)) {
      // Dense glowing Galactic Core Bulge around [0, 0, 0]
      const r = 38 + Math.pow(rand(), 1.6) * 340;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      x = r * Math.sin(phi) * Math.cos(theta);
      y = r * Math.cos(phi) * 0.42;
      z = r * Math.sin(phi) * Math.sin(theta);
      mixColor = cCore.clone();
      if (companion) {
        x -= 440;
        z += 175;
      }
      if (spiral && sample >= 710) {
        const arm = sampleSpiralOverview(galaxy, i, spiralRandom);
        [x, y, z] = arm.position;
        intensity = arm.intensity;
        mixColor.lerp(cArm, 0.52);
      }
    } else if (sample < 7800) {
      if (companion && sample < 6660) {
        const arm = sampleSpiralOverview(galaxy, i, spiralRandom);
        x = arm.position[0] * 0.61 - 440;
        y = arm.position[1];
        z = arm.position[2] * 0.61 + 175;
        intensity = arm.intensity * 1.2;
      } else if (companion) {
        const [cx, cy, cz] = sampleGalaxy('lenticular', 1, i, rand);
        x = cx * 0.29 + 1030;
        y = cy * 0.65;
        z = cz * 0.29 - 820;
      } else if (spiral) {
        const arm = sampleSpiralOverview(galaxy, i, spiralRandom);
        [x, y, z] = arm.position;
        intensity = arm.intensity;
      } else {
        [x, y, z] = sampleGalaxy(galaxy.shape, arms, i, rand);
      }
      const frac = Math.hypot(x, y, z) / 2300;
      mixColor = cCore.clone().lerp(cArm, Math.min(1, frac * 1.55)).lerp(cOuter, Math.max(0, frac - 0.36));
      if (companion) mixColor = sample < 6660 ? cArm.clone().lerp(cCore, Math.max(0, 1 - Math.hypot(x + 440, z - 175) / 660)) : cCore.clone();
      if (regions && Math.sin(x * 0.043 + z * 0.018) * Math.cos(z * 0.028) > 0.66) {
        mixColor.lerp(regions, 0.83);
      }
      if (galaxy.id === 'sombrero' && Math.abs(y) < 27 && Math.hypot(x, z) > 480) {
        mixColor.lerp(dust, 0.88);
        intensity *= 0.46;
      }
    } else {
      // Faint stars in the extended stellar halo of the active galaxy.
      const r = 2400 + rand() * 2400;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      x = r * Math.sin(phi) * Math.cos(theta);
      y = r * Math.cos(phi);
      z = r * Math.sin(phi) * Math.sin(theta);
      mixColor = new THREE.Color('#e2e8f0').lerp(cArm, rand() * 0.4);
      intensity = 0.12;
    }
    const b = (0.52 + rand() * 0.48) * intensity;
    spPos[i * 3] = x; spPos[i * 3 + 1] = y; spPos[i * 3 + 2] = z;
    spCol[i * 3] = mixColor.r * b; spCol[i * 3 + 1] = mixColor.g * b; spCol[i * 3 + 2] = mixColor.b * b;
  }


  const hazePositions = [];
  const hazeColors = [];
  // Larger, overlapping points represent the unresolved glow between brighter stars.
  for (let i = 0; i < count; i += 3) {
    const offset = i * 3;
    if (i * 9000 / count >= 7800) break;
    hazePositions.push(spPos[offset], spPos[offset + 1], spPos[offset + 2]);
    hazeColors.push(spCol[offset], spCol[offset + 1], spCol[offset + 2]);
  }
  const stars = points(spPos, spCol);
  const haze = points(new Float32Array(hazePositions), new Float32Array(hazeColors), THREE.AdditiveBlending);
  const highlights = [];
  const highlightColors = [];
  for (let i = 350; i < count * 0.84; i += 191) {
    const offset = i * 3;
    highlights.push(...spPos.subarray(offset, offset + 3));
    highlightColors.push(...spCol.subarray(offset, offset + 3));
  }
  const glints = points(new Float32Array(highlights), new Float32Array(highlightColors), THREE.AdditiveBlending);
  haze.renderOrder = 1;
  glints.renderOrder = 2;
  const light = new THREE.Group();
  light.add(stars, haze, glints);
  let jet;
  if (galaxy.id === 'm87') {
    const jetPositions = [], jetColors = [];
    for (let i = 0; i < 230; i++) {
      const t = rand();
      const r = 18 + 51 * t;
      const brightness = (1 - t) * (0.36 + 0.55 * Math.sin(t * 29) ** 2);
      jetPositions.push(t * 590 + (rand() - 0.5) * r, t * 460 + (rand() - 0.5) * r, t * -90 + (rand() - 0.5) * r);
      jetColors.push(0.25 * brightness, 0.65 * brightness, brightness);
    }
    jet = points(new Float32Array(jetPositions), new Float32Array(jetColors), THREE.AdditiveBlending);
    jet.renderOrder = 3;
    light.add(jet);
  }
  if (galaxy.id === 'milky_way') light.scale.setScalar(galaxyRadius(galaxy) / 2330);
  light.userData = { radius: galaxyRadius(galaxy), galaxy, stars, haze, glints, jet, shimmerPhase: catalogSeed(galaxy.id) % 29 };
  return light;
}

export function setGalaxyAppearance(light, distance, visibility, time) {
  const { stars, haze, glints, jet, shimmerPhase } = light.userData;
  light.visible = visibility > 0.001;
  stars.visible = haze.visible = glints.visible = light.visible;
  const scale = THREE.MathUtils.clamp(5500 / Math.max(distance, 1), 0.38, 1.45);
  stars.material.size = 2.5 * scale;
  stars.material.opacity = 0.88 * visibility;
  haze.material.size = 8.2 * scale;
  haze.material.opacity = 0.15 * visibility;
  glints.material.size = 4.2 * scale;
  glints.material.opacity = (0.31 + 0.12 * Math.sin(time * 1.3 + shimmerPhase)) * visibility;
  if (jet) {
    jet.visible = light.visible;
    jet.material.size = 3.1 * scale;
    jet.material.opacity = 0.48 * visibility;
  }
}
