const THREE = window.THREE;

function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash3(x, y, z) {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise3(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), uz = fz * fz * (3 - 2 * fz);
  const c000 = hash3(ix, iy, iz), c100 = hash3(ix + 1, iy, iz);
  const c010 = hash3(ix, iy + 1, iz), c110 = hash3(ix + 1, iy + 1, iz);
  const c001 = hash3(ix, iy, iz + 1), c101 = hash3(ix + 1, iy, iz + 1);
  const c011 = hash3(ix, iy + 1, iz + 1), c111 = hash3(ix + 1, iy + 1, iz + 1);
  const x00 = c000 + (c100 - c000) * ux, x10 = c010 + (c110 - c010) * ux;
  const x01 = c001 + (c101 - c001) * ux, x11 = c011 + (c111 - c011) * ux;
  return (x00 + (x10 - x00) * uy) * (1 - uz) + (x01 + (x11 - x01) * uy) * uz;
}

function fbm3(x, y, z, octaves) {
  let v = 0, amp = 0.5, freq = 1.0;
  for (let o = 0; o < octaves; o++) {
    v += amp * noise3(x * freq, y * freq, z * freq);
    freq *= 2.08;
    amp *= 0.5;
  }
  return v;
}

// Low-poly rock silhouettes with small craters and surface color variation.
const sculptedRockPool = [];
export function getSculptedRockGeometry(variantIdx) {
  if (sculptedRockPool.length === 0) {
    for (let v = 0; v < 6; v++) {
      const geo = new THREE.IcosahedronGeometry(1.0, 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const ox = v * 7.3 + 1.1, oy = v * 3.9 + 2.4, oz = v * 5.7 + 0.8;
      const sx = 0.85 + (v % 3) * 0.22;
      const sy = 0.72 + ((v + 1) % 3) * 0.18;
      const sz = 0.82 + ((v + 2) % 3) * 0.2;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
        const n = fbm3(vx * 1.45 + ox, vy * 1.45 + oy, vz * 1.45 + oz, 3);
        const crater = noise3(vx * 3.8 + oy, vy * 3.8 + oz, vz * 3.8 + ox);
        const disp = 0.68 + n * 0.52 - (crater > 0.72 ? (crater - 0.72) * 0.45 : 0);
        pos.setXYZ(i, vx * disp * sx, vy * disp * sy, vz * disp * sz);
        const shade = 0.45 + 0.45 * n - 0.25 * Math.max(0, crater - 0.5);
        colors.set([shade, shade, shade], i * 3);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      sculptedRockPool.push(geo);
    }
  }
  return sculptedRockPool[variantIdx % sculptedRockPool.length];
}

export function createGlowSpriteTexture(innerColor, midColor, outerColor) {
  const c = createCanvas(256, 256);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 128);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.35, midColor);
  g.addColorStop(0.7, outerColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

let softPointTexture;
export function getSoftPointTexture() {
  softPointTexture ??= createGlowSpriteTexture(
    'rgba(255,255,255,1)', 'rgba(255,255,255,0.65)', 'rgba(255,255,255,0.1)'
  );
  return softPointTexture;
}

const surfaceTextures = new Map();
const maxSurfaceTextures = 32;
let cloudTexture;

const rockyPalettes = {
  basalt: [[44, 43, 43], [163, 158, 149]],
  'dark-rock': [[32, 26, 24], [116, 96, 78]],
  dust: [[68, 49, 32], [184, 151, 111]],
  sulfur: [[109, 53, 24], [239, 205, 117]],
  'fractured-ice': [[72, 88, 97], [205, 214, 209]],
  'ice-rock': [[60, 66, 69], [182, 188, 182]],
  haze: [[89, 53, 26], [205, 153, 74]]
};

const photospherePalettes = {
  star: [[204, 88, 17], [255, 239, 161]],
  star_blue: [[89, 125, 218], [221, 239, 255]],
  star_red: [[147, 39, 16], [255, 181, 95]]
};

function paintLocalSurface(ctx, width, height, surface, rand) {
  const gas = surface === 'gas';
  const photosphere = photospherePalettes[surface];
  const [dark, bright] = photosphere ?? (gas ? [[85, 64, 50], [222, 195, 148]] : rockyPalettes[surface]);
  const offset = rand() * 30;
  const image = ctx.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    const latitude = (y + 0.5) / height * Math.PI;
    const axial = Math.cos(latitude);
    const radius = Math.sin(latitude);
    for (let x = 0; x < width; x++) {
      const longitude = x / width * Math.PI * 2;
      const sx = radius * Math.cos(longitude);
      const sz = radius * Math.sin(longitude);
      const broad = fbm3(sx * 3.2 + offset, axial * 3.2 + 7, sz * 3.2 + 13, 3);
      const fine = fbm3(sx * 12 + 21, axial * 12 + offset, sz * 12 + 4, 2);
      const band = 0.5 + 0.5 * Math.sin(latitude * 23 + broad * 2.3 + fine * 0.6);
      const shaded = (broad - 0.5) * 1.25 + (fine - 0.4) * 0.44 + 0.55;
      const fissure = surface === 'fractured-ice' && Math.abs(fine - 0.43) < 0.012 ? 0.12 : 0;
      let level = gas ? band * 0.51 + broad * 0.42 + fine * 0.14 : shaded - fissure;
      if (photosphere) {
        const granulation = noise3(sx * 37 + offset, axial * 37 + 10, sz * 37 + 20);
        const magneticRegion = Math.max(0, 0.38 - broad) * Math.max(0, 0.44 - fine);
        level = 0.78 + (granulation - 0.5) * 0.22 + (broad - 0.5) * 0.26 - magneticRegion * 4;
      }
      const tone = Math.max(0, Math.min(1, level));
      const pixel = (y * width + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        image.data[pixel + channel] = dark[channel] + (bright[channel] - dark[channel]) * tone;
      }
      image.data[pixel + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  if (photosphere || gas || surface === 'haze' || surface === 'sulfur') return;
  const craters = surface === 'fractured-ice' ? 22 : 80;
  for (let i = 0; i < craters; i++) {
    const x = rand() * width;
    const y = height * (0.1 + rand() * 0.8);
    const radius = 0.7 + rand() ** 2.3 * width * 0.035;
    for (const wrap of [-width, 0, width]) {
      const center = x + wrap;
      if (center + radius < 0 || center - radius > width) continue;
      const rim = ctx.createRadialGradient(center - radius * 0.28, y - radius * 0.25, 0, center, y, radius);
      rim.addColorStop(0, 'rgba(16,20,26,0.39)');
      rim.addColorStop(0.72, 'rgba(34,36,41,0.27)');
      rim.addColorStop(0.88, 'rgba(238,231,212,0.27)');
      rim.addColorStop(1, 'rgba(238,231,212,0)');
      ctx.fillStyle = rim;
      ctx.fillRect(center - radius, y - radius, radius * 2, radius * 2);
    }
  }
}

export function getPlanetTexture(dest) {
  const key = dest.id;
  const cached = surfaceTextures.get(key);
  if (cached) {
    surfaceTextures.delete(key);
    surfaceTextures.set(key, cached);
    return cached;
  }

  const c = dest.surface ? createCanvas(256, 128) : createCanvas(512, 256);
  const ctx = c.getContext('2d');
  const rand = mulberry32(key.split('').reduce((a, ch) => a + ch.charCodeAt(0) * 31, 17));
  const kind = dest.kind;

  if (dest.surface) {
    paintLocalSurface(ctx, c.width, c.height, dest.surface, rand);
  } else if (kind === 'star' || kind === 'star_blue' || kind === 'star_red') {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    if (kind === 'star_blue') {
      g.addColorStop(0, '#1d4ed8'); g.addColorStop(0.5, '#e0f2fe'); g.addColorStop(1, '#2563eb');
    } else if (kind === 'star_red') {
      g.addColorStop(0, '#7f1d1d'); g.addColorStop(0.5, '#fb923c'); g.addColorStop(1, '#991b1b');
    } else {
      g.addColorStop(0, '#f97316'); g.addColorStop(0.5, '#fde047'); g.addColorStop(1, '#ea580c');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 800; i++) {
      const r = 3 + rand() * 15;
      ctx.fillStyle = kind === 'star_blue'
        ? (rand() > 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(56,189,248,0.22)')
        : (rand() > 0.45 ? 'rgba(255,247,170,0.25)' : 'rgba(220,50,10,0.22)');
      ctx.beginPath();
      ctx.arc(rand() * 512, rand() * 256, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (key === 'earth' || kind === 'exoplanet_ocean') {
    const img = ctx.createImageData(512, 256);
    const data = img.data;
    const isOcean = kind === 'exoplanet_ocean';
    for (let py = 0; py < 256; py++) {
      const lat = (py / 255) * Math.PI;
      const sinLat = Math.sin(lat), cosLat = Math.cos(lat);
      const polar = Math.abs(cosLat);
      for (let px = 0; px < 512; px++) {
        const lon = (px / 512) * Math.PI * 2;
        const sx = sinLat * Math.cos(lon) * 2.2;
        const sy = cosLat * 2.2;
        const sz = sinLat * Math.sin(lon) * 2.2;
        const h = fbm3(sx + (isOcean ? 7.2 : 3.1), sy + 1.7, sz + 4.3, 4);
        const moisture = fbm3(sx * 1.6 + 11.4, sy * 1.6 + 2.9, sz * 1.6 + 7.1, 3);
        let r, g, b;
        if (polar + (h - 0.5) * 0.22 > 0.91) {
          r = 236; g = 244; b = 250;
        } else if (h < (isOcean ? 0.59 : 0.51)) {
          const depth = Math.max(0, Math.min(1, h / 0.55));
          r = isOcean ? Math.round(6 + depth * 22) : Math.round(7 + depth * 18);
          g = isOcean ? Math.round(70 + depth * 115) : Math.round(32 + depth * 82);
          b = isOcean ? Math.round(115 + depth * 95) : Math.round(86 + depth * 96);
        } else if (h < (isOcean ? 0.62 : 0.54)) {
          r = 194; g = 178; b = 128;
        } else if (h > 0.72) {
          r = 160; g = 152; b = 144;
        } else if (moisture < 0.45 && polar < 0.58) {
          r = 186; g = 152; b = 96;
        } else {
          const lush = Math.max(0, Math.min(1, (h - 0.54) / 0.18));
          r = Math.round(28 + lush * 42); g = Math.round(108 + lush * 32); b = Math.round(48 + lush * 18);
        }
        const idx = (py * 512 + px) * 4;
        data[idx] = r; data[idx + 1] = g; data[idx + 2] = b; data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  } else if (kind === 'exoplanet_lava') {
    const img = ctx.createImageData(512, 256);
    const data = img.data;
    for (let py = 0; py < 256; py++) {
      const lat = (py / 255) * Math.PI;
      const sinLat = Math.sin(lat), cosLat = Math.cos(lat);
      for (let px = 0; px < 512; px++) {
        const lon = (px / 512) * Math.PI * 2;
        const n = fbm3(sinLat * Math.cos(lon) * 3.0 + 2, cosLat * 3.0 + 5, sinLat * Math.sin(lon) * 3.0 + 1, 4);
        const crack = Math.abs(n - 0.5);
        let r, g, b;
        if (crack < 0.032) { r = 255; g = 210; b = 85; }
        else if (crack < 0.068) { r = 234; g = 88; b = 12; }
        else { const v = Math.round(22 + n * 34); r = v + 8; g = v; b = v; }
        const idx = (py * 512 + px) * 4;
        data[idx] = r; data[idx + 1] = g; data[idx + 2] = b; data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  } else if (kind === 'exoplanet_ice') {
    const img = ctx.createImageData(512, 256);
    const data = img.data;
    for (let py = 0; py < 256; py++) {
      const lat = (py / 255) * Math.PI;
      const sinLat = Math.sin(lat), cosLat = Math.cos(lat);
      for (let px = 0; px < 512; px++) {
        const lon = (px / 512) * Math.PI * 2;
        const n = fbm3(sinLat * Math.cos(lon) * 2.8 + 9, cosLat * 2.8 + 4, sinLat * Math.sin(lon) * 2.8 + 2, 4);
        const idx = (py * 512 + px) * 4;
        data[idx] = Math.round(145 + n * 100);
        data[idx + 1] = Math.round(200 + n * 52);
        data[idx + 2] = Math.round(230 + n * 25);
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  } else if (kind === 'exoplanet_emerald') {
    const bands = ['#065f46', '#10b981', '#047857', '#6ee7b7', '#0f766e', '#34d399', '#115e59', '#2dd4bf'];
    const bh = 256 / bands.length;
    bands.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(0, i * bh, 512, bh + 2); });
    for (let i = 0; i < 140; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(209,250,229,0.2)' : 'rgba(6,78,59,0.22)';
      ctx.fillRect(rand() * 512, rand() * 256, 35 + rand() * 100, 2 + rand() * 5);
    }
  } else if (key === 'mercury' || key === 'moon') {
    ctx.fillStyle = key === 'moon' ? '#cbd5e1' : '#8b8a87';
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 360; i++) {
      const x = rand() * 512, y = rand() * 256, r = 2 + rand() * 14;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(215,212,205,0.22)' : 'rgba(62,60,58,0.28)';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  } else if (key === 'venus') {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#c28b42'); g.addColorStop(0.5, '#f2d08f'); g.addColorStop(1, '#b57b34');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 110; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,240,200,0.16)' : 'rgba(160,98,28,0.14)';
      ctx.fillRect(0, rand() * 256, 512, 4 + rand() * 18);
    }
  } else if (key === 'mars') {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#9a3412'); g.addColorStop(0.5, '#c2410c'); g.addColorStop(1, '#7c2d12');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 320; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(234,88,12,0.25)' : 'rgba(67,20,7,0.25)';
      ctx.beginPath(); ctx.arc(rand() * 512, 14 + rand() * 228, 3 + rand() * 20, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(248,250,252,0.85)';
    ctx.fillRect(0, 0, 512, 10); ctx.fillRect(0, 246, 512, 10);
  } else if (key === 'jupiter') {
    const bands = ['#d6b892', '#b87a4b', '#e7d6be', '#9c5a34', '#d8b78e', '#c98a58', '#efe4d4', '#a8643a', '#d4b38a'];
    const bh = 256 / bands.length;
    bands.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(0, i * bh, 512, bh + 2); });
    for (let i = 0; i < 150; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,245,230,0.18)' : 'rgba(120,53,15,0.16)';
      ctx.fillRect(rand() * 512, rand() * 256, 30 + rand() * 90, 2 + rand() * 5);
    }
    ctx.save(); ctx.translate(310, 162); ctx.scale(1.6, 1.0);
    const spot = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
    spot.addColorStop(0, '#dc2626'); spot.addColorStop(0.65, '#b91c1c'); spot.addColorStop(1, 'rgba(217,119,6,0)');
    ctx.fillStyle = spot; ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  } else if (key === 'saturn') {
    const bands = ['#d8c593', '#eadcb3', '#c8b077', '#f0e5c4', '#d4be88', '#bfa46b', '#e5d5a7', '#cdb57c'];
    const bh = 256 / bands.length;
    bands.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(0, i * bh, 512, bh + 2); });
  } else if (key === 'uranus') {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#67e8f9'); g.addColorStop(0.5, '#a5f3fc'); g.addColorStop(1, '#22d3ee');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 256);
  } else if (key === 'neptune') {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#447f98'); g.addColorStop(0.5, '#83c8d7'); g.addColorStop(1, '#538ca8');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = rand() > 0.35 ? 'rgba(147,197,253,0.18)' : 'rgba(255,255,255,0.26)';
      ctx.fillRect(rand() * 512, rand() * 256, 40 + rand() * 100, 2 + rand() * 4);
    }
  } else {
    ctx.fillStyle = '#020205';
    ctx.fillRect(0, 0, 512, 256);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  surfaceTextures.set(key, tex);
  if (surfaceTextures.size > maxSurfaceTextures) {
    const oldest = surfaceTextures.keys().next().value;
    surfaceTextures.delete(oldest);
  }
  return tex;
}

export function generateCloudTexture() {
  if (cloudTexture) return cloudTexture;
  const c = createCanvas(512, 256);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(512, 256);
  const data = img.data;
  for (let py = 0; py < 256; py++) {
    const lat = (py / 255) * Math.PI;
    const sinLat = Math.sin(lat), cosLat = Math.cos(lat);
    for (let px = 0; px < 512; px++) {
      const lon = (px / 512) * Math.PI * 2;
      const sx = sinLat * Math.cos(lon) * 3.4;
      const sy = cosLat * 5.2;
      const sz = sinLat * Math.sin(lon) * 3.4;
      const n = 0.55 * noise3(sx + 8, sy + 2, sz + 5) + 0.3 * noise3(sx * 2.1, sy * 2.1, sz * 2.1) + 0.15 * noise3(sx * 4.5, sy * 4.5, sz * 4.5);
      const alpha = Math.max(0, Math.min(255, Math.round((n - 0.53) * 620)));
      const idx = (py * 512 + px) * 4;
      data[idx] = 248; data[idx + 1] = 252; data[idx + 2] = 255; data[idx + 3] = alpha;
    }
  }
  ctx.putImageData(img, 0, 0);
  cloudTexture = new THREE.CanvasTexture(c);
  return cloudTexture;
}

function generateRingTexture(style) {
  const c = createCanvas(512, 32);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 0);
  if (style === 'saturn') {
    g.addColorStop(0.0, 'rgba(210,190,145,0.0)');
    g.addColorStop(0.15, 'rgba(215,195,150,0.48)');
    g.addColorStop(0.35, 'rgba(240,226,188,0.88)');
    g.addColorStop(0.54, 'rgba(15,20,30,0.08)');
    g.addColorStop(0.62, 'rgba(232,216,178,0.75)');
    g.addColorStop(1.0, 'rgba(180,165,130,0.0)');
  } else if (style === 'blackhole') {
    g.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    g.addColorStop(0.08, 'rgba(255,248,220,0.98)');
    g.addColorStop(0.24, 'rgba(251,146,60,0.92)');
    g.addColorStop(0.55, 'rgba(234,88,12,0.68)');
    g.addColorStop(1.0, 'rgba(88,28,135,0.0)');
  } else if (style === 'blackhole_violet') {
    g.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    g.addColorStop(0.09, 'rgba(245,208,254,0.98)');
    g.addColorStop(0.26, 'rgba(168,85,247,0.9)');
    g.addColorStop(0.58, 'rgba(99,102,241,0.65)');
    g.addColorStop(1.0, 'rgba(30,27,75,0.0)');
  } else if (style === 'blackhole_cyan') {
    g.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    g.addColorStop(0.09, 'rgba(224,242,254,0.98)');
    g.addColorStop(0.26, 'rgba(34,211,238,0.9)');
    g.addColorStop(0.58, 'rgba(16,185,129,0.6)');
    g.addColorStop(1.0, 'rgba(6,78,59,0.0)');
  } else if (style === 'blackhole_gold') {
    g.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    g.addColorStop(0.08, 'rgba(255,255,240,1.0)');
    g.addColorStop(0.25, 'rgba(250,204,21,0.92)');
    g.addColorStop(0.55, 'rgba(217,119,6,0.68)');
    g.addColorStop(1.0, 'rgba(120,53,15,0.0)');
  } else if (style === 'emerald') {
    g.addColorStop(0.0, 'rgba(110,231,183,0.0)');
    g.addColorStop(0.25, 'rgba(52,211,153,0.62)');
    g.addColorStop(0.5, 'rgba(10,30,30,0.08)');
    g.addColorStop(0.72, 'rgba(167,243,208,0.52)');
    g.addColorStop(1.0, 'rgba(110,231,183,0.0)');
  } else {
    g.addColorStop(0.0, 'rgba(165,243,252,0.0)');
    g.addColorStop(0.4, 'rgba(165,243,252,0.34)');
    g.addColorStop(0.7, 'rgba(103,232,249,0.24)');
    g.addColorStop(1.0, 'rgba(103,232,249,0.0)');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 32);
  return new THREE.CanvasTexture(c);
}

export function createRadialRingMesh(innerR, outerR, style, additive) {
  const geo = new THREE.RingGeometry(innerR, outerR, 100);
  const posAttr = geo.attributes.position;
  const uvAttr = geo.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i), vy = posAttr.getY(i);
    uvAttr.setXY(i, (Math.sqrt(vx * vx + vy * vy) - innerR) / (outerR - innerR), 0.5);
  }
  const mat = new THREE.MeshBasicMaterial({
    map: generateRingTexture(style),
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
  });
  return new THREE.Mesh(geo, mat);
}

export function createOrbitLine(points, color, opacity) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
  return new THREE.Line(geometry, material);
}

export function createOrbitCircleLine(center, radius, colorHex, opacity) {
  const pts = [];
  const segs = 128;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pts.push(new THREE.Vector3(center[0] + Math.cos(a) * radius, center[1], center[2] + Math.sin(a) * radius));
  }
  return createOrbitLine(pts, colorHex, opacity);
}
