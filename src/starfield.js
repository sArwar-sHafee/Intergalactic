import { getSoftPointTexture, mulberry32 } from './space-assets.js';

const THREE = window.THREE;

export function createDistantStars() {
  const sky = new THREE.Group();
  sky.name = 'Distant stars';
  const random = mulberry32(4627);
  const radius = 170000;
  const palette = [0xe4ebff, 0xffefd7, 0xb4d0ff, 0xffc5a6].map((color) => new THREE.Color(color));

  for (const { count, size, opacity } of [
    { count: 2400, size: 2.5, opacity: 0.78 },
    { count: 450, size: 3.8, opacity: 0.93 },
    { count: 75, size: 5.4, opacity: 1 }
  ]) {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const height = random() * 2 - 1;
      const angle = random() * Math.PI * 2;
      const horizontal = Math.sqrt(1 - height * height);
      positions.set([
        radius * horizontal * Math.cos(angle),
        radius * height,
        radius * horizontal * Math.sin(angle)
      ], i * 3);

      const color = palette[Math.floor(random() * palette.length)];
      const brightness = 0.7 + random() * 0.3;
      colors.set([color.r * brightness, color.g * brightness, color.b * brightness], i * 3);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const material = new THREE.PointsMaterial({
      map: getSoftPointTexture(), size, opacity, sizeAttenuation: false, vertexColors: true,
      transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending
    });
    const stars = new THREE.Points(geometry, material);
    stars.userData.flightSize = size;
    stars.userData.flightOpacity = opacity;
    stars.renderOrder = -1;
    sky.add(stars);
  }
  return sky;
}
