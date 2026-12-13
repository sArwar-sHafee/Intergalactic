import { fbm3, mulberry32, noise3, paintTexture } from './texture-painter.js';
import { createMoonDestination } from './local-destinations.js';
export { mulberry32 };

const THREE = window.THREE;

function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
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
const maxSurfaceTextures = 64;
const clouds = { id: 'cloud-layer', kind: 'clouds' };
const pending = new Map();
let worker;
let busy = false;

function finish(job, image) {
  // Keep the same Three.js texture so existing materials pick up the new pixels.
  job.texture.image = image;
  job.texture.needsUpdate = true;
  pending.delete(job.spec.id);
  busy = false;
  processNext();
}

function disableWorker() {
  worker?.terminate();
  worker = null;
  busy = false;
  processNext();
}

function processNext() {
  if (busy || !pending.size) return;
  // Selected destination first, then visible materials, then speculative surfaces.
  const job = [...pending.values()].reduce((best, next) => next.priority > best.priority ? next : best);
  job.started = true;
  busy = true;
  if (worker === undefined) {
    try {
      if (!globalThis.OffscreenCanvas) worker = null;
      else worker = new Worker(new URL('./texture-worker.js', import.meta.url), { type: 'module' });
    } catch {
      worker = null;
    }
  }
  if (!worker) {
    // Yield between surfaces on browsers without worker canvas support.
    setTimeout(() => finish(job, paintTexture(job.spec, createCanvas)), 0);
    return;
  }
  worker.onerror = disableWorker;
  worker.onmessage = ({ data }) => {
    // CanvasTexture expects the normal canvas orientation and can be re-uploaded after disposal.
    const canvas = createCanvas(data.width, data.height);
    canvas.getContext('2d').drawImage(data, 0, 0);
    data.close();
    finish(job, canvas);
  };
  worker.postMessage(job.spec);
}

function requestTexture({ id, kind, surface }, priority = 0) {
  let texture = surfaceTextures.get(id) ?? pending.get(id)?.texture;
  if (!texture) {
    const preview = createCanvas(1, 1);
    if (kind !== 'clouds') {
      const ctx = preview.getContext('2d');
      ctx.fillStyle = kind?.startsWith('star') ? '#ffdfab' : id === 'earth' ? '#276398' : '#878484';
      ctx.fillRect(0, 0, 1, 1);
    }
    texture = new THREE.CanvasTexture(preview);
    pending.set(id, { spec: { id, kind, surface }, texture, priority });
  } else if (priority && pending.has(id)) {
    const job = pending.get(id);
    job.priority = Math.max(priority, job.priority);
  }
  surfaceTextures.delete(id);
  surfaceTextures.set(id, texture);
  if (surfaceTextures.size > maxSurfaceTextures) surfaceTextures.delete(surfaceTextures.keys().next().value);
  processNext();
  return texture;
}

export function getPlanetTexture(dest) {
  return requestTexture(dest, 1);
}

export function generateCloudTexture() {
  return requestTexture(clouds, 1);
}

const customMeshes = new Set(['asteroids', 'comet', 'pulsar', 'magnetar', 'nebula']);
export function preloadGalaxyTextures(galaxy, targetId) {
  // Drop speculative work when the course changes. Never drop a material's live request.
  for (const [id, job] of pending) {
    if (!job.priority && !job.started) {
      pending.delete(id);
      surfaceTextures.delete(id);
    }
  }
  const bodies = [...galaxy.destinations].sort((a, b) => Number(b.id === targetId) - Number(a.id === targetId));
  for (const body of bodies) {
    if (customMeshes.has(body.kind) || body.kind.startsWith('blackhole')) continue;
    const priority = body.id === targetId ? 2 : 0;
    for (const spec of body.kind === 'binary' ? body.stars : [body]) requestTexture(spec, priority);
    if (body.cloudLayer) requestTexture(clouds, priority);
    body.satellites?.forEach((moon, index) => {
      const { surface } = createMoonDestination(galaxy, body, moon, index);
      requestTexture({ id: `satellite-surface-${surface}`, surface });
    });
  }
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
