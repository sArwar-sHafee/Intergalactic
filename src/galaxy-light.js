import { catalogSeed } from '../components/physics-profiles.js';
import { sampleGalaxy, sampleSpiralOverview } from './galaxy-shape.js';
import { getSoftPointTexture, mulberry32 } from './space-assets.js';

const THREE = window.THREE;

export function galaxyRadius(galaxy) {
  return { dwarf: 1160, ring: 1810, elliptical: 2000, lenticular: 2160, irregular: 1990, pair: 1960 }[galaxy.shape] ?? 2330;
}

function points(positions, colors) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    map: getSoftPointTexture(), vertexColors: true, sizeAttenuation: false,
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending
  });
  return new THREE.Points(geometry, material);
}

export function createGalaxyLight(galaxy, count, rand = mulberry32(catalogSeed(galaxy.id))) {
  const spPos = new Float32Array(count * 3);
  const spCol = new Float32Array(count * 3);
  const ivory = new THREE.Color('#fff2df');
  const cCore = new THREE.Color(galaxy.spiralColors[1]).lerp(ivory, 0.55);
  const cArm = new THREE.Color(galaxy.spiralColors[0]).lerp(new THREE.Color('#b7cbea'), 0.61);
  const cOuter = new THREE.Color(galaxy.spiralColors[2]).lerp(new THREE.Color('#b2bed6'), 0.53);
  const arms = galaxy.armCount || 4;
  const spiral = galaxy.shape === 'spiral' || galaxy.shape === 'barred';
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
      mixColor = cCore.clone().lerp(ivory, rand() * 0.45);
      if (spiral && sample >= 710) {
        const arm = sampleSpiralOverview(galaxy, i, spiralRandom);
        [x, y, z] = arm.position;
        intensity = arm.intensity;
        mixColor.lerp(cArm, 0.52);
      }
    } else if (sample < 7800) {
      [x, y, z] = sampleGalaxy(galaxy.shape, arms, i, rand);
      if (spiral) {
        const arm = sampleSpiralOverview(galaxy, i, spiralRandom);
        [x, y, z] = arm.position;
        intensity = arm.intensity;
      }
      const frac = Math.hypot(x, y, z) / 2300;
      mixColor = cCore.clone().lerp(cArm, Math.min(1, frac * 1.25)).lerp(cOuter, Math.max(0, frac - 0.45));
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
  const haze = points(new Float32Array(hazePositions), new Float32Array(hazeColors));
  const light = new THREE.Group();
  light.add(haze, stars);
  light.userData = { galaxy, radius: galaxyRadius(galaxy), stars, haze, detail: count / 9000 };
  return light;
}

export function setGalaxyAppearance(light, distance, visibility) {
  const { stars, haze, detail } = light.userData;
  light.visible = visibility > 0.001;
  const scale = THREE.MathUtils.clamp(5500 / Math.max(distance, 1), 0.38, 1.45);
  stars.material.size = 2.7 * scale;
  stars.material.opacity = 0.76 * visibility;
  haze.material.size = 11.5 * scale;
  haze.material.opacity = Math.min(0.27, 0.13 / detail) * visibility;
}
