import { magneticFieldLine } from './science-meshes.js';
import { mulberry32 } from './space-assets.js';

const turn = 2 * Math.PI;
const random = mulberry32(1701);
const between = (a, b, t) => a + (b - a) * t;
const stars = Array.from({ length: 165 }, () => [random(), random(), random()]);
const debris = Array.from({ length: 160 }, () => [random() * turn, 0.25 + random() * 0.75, random()]);
const crystals = Array.from({ length: 46 }, () => [random(), random(), 0.4 + random() * 0.6]);
const field = [2.2, 3.2, 4.3].flatMap((shell) =>
  Array.from({ length: 8 }, (_, i) => magneticFieldLine(shell, i * turn / 8, 32)));

const clusters = [
  [0, 0, 0], [-1.45, 0.54, 0.42], [-2.35, -0.3, -1.1], [-2.8, 0.82, 0.79],
  [1.1, 0.7, 0.55], [2.4, 1.3, -0.48], [2.55, 0.21, 0.24], [2.2, -0.92, 0.62],
  [0.85, -0.75, -0.5], [-0.26, -1.1, 0.5], [-1.6, -1.03, -0.63], [-0.8, 1.08, -1.08],
  [0.95, 0.26, -1.46], [2.9, 0.57, -1.65], [-2.45, -0.93, 1.15], [-0.22, 0.9, 1.38],
  [1.16, 1.62, 0.73], [0.07, -1.61, -1.2], [-0.55, -0.16, 1.04],
  [-3.9, 1.7, -1.6], [-5.3, 2.7, -0.58], [-6.9, 1.8, 0.5], [-8.8, 2.8, 1.3],
  [-4.2, -1.8, 0.72], [-7.6, -2.9, 0.2], [-8.8, -0.2, -1.4], [-5.6, -0.3, -2.1],
  [-3.5, 3.1, 2.7], [-1.8, 4.4, 2.1], [0.45, 4.1, 3.1], [2.8, 4.4, 0.5],
  [5.2, 3.2, -0.53], [7.3, 3.8, 2.9], [9.2, 2.3, -0.4], [8.2, 0.2, 1.1],
  [5.3, 1.25, -2.1], [4.1, -0.68, -1.1], [5.9, -2.8, 0.95], [8.8, -3.35, 1.5],
  [2.8, -3.7, -1.1], [0.72, -4.55, 1.1], [-1.9, -3.5, 0.9], [-4.1, -4.3, 1.6]
];
const links = [
  [0, 1], [0, 4], [0, 8], [0, 18], [1, 2], [1, 3], [1, 11], [2, 10], [2, 14], [2, 11],
  [3, 15], [4, 5], [4, 6], [4, 12], [4, 15], [4, 16], [5, 13], [6, 7], [6, 13],
  [7, 8], [7, 12], [8, 9], [8, 12], [8, 17], [9, 10], [9, 18], [10, 14], [10, 17],
  [11, 12], [11, 16], [14, 18], [15, 16], [15, 18],
  [3, 19], [19, 20], [20, 21], [21, 22], [21, 25], [21, 26], [14, 23], [23, 24],
  [24, 25], [23, 26], [26, 19], [19, 27], [27, 28], [20, 27], [28, 29], [29, 30],
  [15, 29], [16, 30], [30, 31], [31, 32], [31, 35], [32, 33], [33, 34], [34, 35],
  [13, 35], [13, 36], [35, 36], [34, 37], [36, 37], [37, 38], [37, 39], [7, 36],
  [17, 39], [39, 40], [40, 41], [41, 42], [42, 23], [24, 42], [10, 41]
];
const webPoints = links.flatMap(([start, end], strand) =>
  Array.from({ length: 37 }, () => {
    const t = random();
    const wiggle = Math.sin(t * Math.PI) * Math.sin(t * 5.2 + strand) * 0.14;
    const point = clusters[start].map((a, i) => between(a, clusters[end][i], t) + (random() - 0.5) ** 3 * 1.1);
    point[1] += wiggle;
    return [...point, random()];
  }));
for (const cluster of clusters) {
  for (let i = 0; i < 27; i++) {
    webPoints.push([...cluster.map((axis) => axis + (random() - 0.5) ** 3 * 3.0), random()]);
  }
}

const lensedGalaxies = [[-76, -29], [42, 20], [-23, 68], [91, -73]].map(([along, depth], i) => ({
  along: along + depth * 0.35, side: (i % 2 ? -1 : 1) * (2 + i), angle: random() * turn, tint: i
}));
const backgroundGalaxies = Array.from({ length: 36 }, () => {
  const side = (18 + random() * 112) * (random() < 0.5 ? -1 : 1);
  return { along: (random() - 0.5) * 325, side, angle: random() * turn, tint: Math.floor(random() * 4) };
});

function disk(ctx, x, y, radius, fill) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, turn);
  ctx.fillStyle = fill;
  ctx.fill();
}

function halo(ctx, x, y, radius, inner, middle) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.36, middle);
  gradient.addColorStop(1, 'transparent');
  disk(ctx, x, y, radius, gradient);
}

function trace(ctx, points, style, width = 1) {
  ctx.beginPath();
  points.forEach(([x, y], index) => {
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.stroke();
}

function projector(yaw, pitch, scale) {
  const cosYaw = Math.cos(yaw), sinYaw = Math.sin(yaw);
  const cosPitch = Math.cos(pitch), sinPitch = Math.sin(pitch);
  return ([x, y, z]) => {
    const depth = z * cosYaw - x * sinYaw;
    return [scale * (x * cosYaw + z * sinYaw), scale * (depth * sinPitch - y * cosPitch), depth];
  };
}

function drawDiamonds(ctx, { time }) {
  const radius = 94;
  halo(ctx, 0, 0, 114, '#234b91', 'rgba(49,110,205,0.22)');
  disk(ctx, 0, 0, radius, '#3d70a5');
  ctx.save();
  ctx.clip();
  const sky = ctx.createLinearGradient(0, -radius, 0, radius);
  sky.addColorStop(0, '#afcbdb');
  sky.addColorStop(0.23, '#4d8fbb');
  sky.addColorStop(0.53, '#39668f');
  sky.addColorStop(1, '#213660');
  ctx.fillStyle = sky;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  for (let i = -8; i < 9; i++) {
    trace(ctx, [[-radius, i * 10 + 14], [-22, i * 10], [34, i * 10 - 3], [radius, i * 10 + 5]], '#a3cef42b', 2.5);
  }
  ctx.beginPath();
  ctx.rect(0, -radius, radius, 2 * radius);
  ctx.clip();
  disk(ctx, 0, 0, radius, '#25395f');
  disk(ctx, 0, 0, 84, '#31597d');
  disk(ctx, 0, 0, 73, '#36778d');
  disk(ctx, 0, 0, 55, '#25425e');
  disk(ctx, 0, 0, 24, '#a97867');
  for (const [seed, second, speed] of crystals) {
    const age = (second + time * speed * 0.32) % 1;
    const angle = between(-1.32, 1.32, seed);
    const r = between(77, 29, age);
    const x = r * Math.cos(angle), y = r * Math.sin(angle);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + age);
    ctx.globalAlpha = Math.min(1, age * 8, (1 - age) * 5);
    ctx.fillStyle = '#d9f5ff';
    ctx.fillRect(-1.35, -1.35, 2.7, 2.7);
    ctx.restore();
  }
  ctx.restore();
  trace(ctx, [[0, -94], [0, 94]], 'rgba(160,202,244,0.66)');
}

function drawMagnetar(ctx, { time, toggle }) {
  const project = projector(time * 0.95 + 0.45, 0.27, 23);
  const tilt = 0.47;
  if (toggle) {
    for (const line of field) {
      const geometry = line.map(([x, y, z]) => project([x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt), z]));
      trace(ctx, geometry, 'rgba(172,133,254,0.31)', 1.15);
    }
  }
  const burst = Math.max(0, time - 1.1);
  if (burst > 0 && burst < 1.8) {
    ctx.beginPath();
    ctx.arc(0, 0, 24 + 67 * burst, 0, turn);
    ctx.strokeStyle = `rgba(214,192,255,${0.69 * (1 - burst / 1.8)})`;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
  halo(ctx, 0, 0, 49, '#f8eeff', 'rgba(155,107,249,0.36)');
  disk(ctx, 0, 0, 14, '#d4c3fb');
  disk(ctx, -2, -2, 11, '#eeeaff');
}

function drawSupernova(ctx, { time }) {
  const age = Math.min(1, time / 7.5);
  const expansion = 12 + 85 * age ** 0.55;
  const flash = Math.exp(-((time - 0.55) ** 2) * 5);
  halo(ctx, 0, 0, 34 + flash * 80 + expansion * 0.38, '#fff0cc', `rgba(239,117,69,${0.24 + flash * 0.47})`);
  for (const [angle, spread, seed] of debris) {
    if (age === 0) break;
    const r = expansion * spread;
    const x = 1.3 * r * Math.cos(angle), y = 0.84 * r * Math.sin(angle);
    const tint = seed > 0.74 ? 'rgba(133,184,255,0.68)' : 'rgba(249,155,110,0.53)';
    trace(ctx, [[x * 0.86, y * 0.86], [x + Math.sin(angle) * spread * 5, y]], tint, 0.65 + seed);
  }
  disk(ctx, 0, 0, 2.5 + flash * 13, '#fff3dc');
}

function drawMerger(ctx, { time }) {
  const progress = Math.min(1, time / 8);
  const chirp = (t) => 26 * t + 37 * t ** 4;
  const merger = 0.89;
  const phase = chirp(progress);
  const separation = 65 * Math.max(0, (merger - progress) / merger) ** 0.57;
  const y = -22;
  if (progress < merger) {
    ctx.beginPath();
    ctx.ellipse(0, y, Math.max(1, separation), Math.max(1, separation * 0.43), 0, 0, turn);
    ctx.strokeStyle = 'rgba(107,153,221,0.28)';
    ctx.stroke();
    for (const sign of [-1, 1]) {
      const x = sign * Math.cos(phase) * separation;
      const py = y + sign * Math.sin(phase) * separation * 0.43;
      halo(ctx, x, py, 26, '#b7d4ff', 'rgba(84,137,224,0.32)');
      disk(ctx, x, py, sign === 1 ? 8 : 10.5, '#030511');
    }
  } else {
    halo(ctx, 0, y, 42, '#e0e7ff', 'rgba(95,142,230,0.47)');
    disk(ctx, 0, y, 15.5, '#030511');
  }
  const traceY = 79;
  trace(ctx, [[-140, traceY], [140, traceY]], '#284468');
  const wave = [];
  for (let i = 0; i <= 250 * progress; i++) {
    const t = i / 250;
    const amp = t < merger ? 1.4 + 20 * (t / merger) ** 4 : 23 * Math.exp(-(t - merger) * 41);
    wave.push([between(-140, 140, t), traceY + amp * Math.sin(chirp(t) * 2)]);
  }
  trace(ctx, wave, '#a9dbff', 1.3);
}

function drawWeb(ctx, { yaw, pitch, zoom }) {
  const project = projector(yaw, pitch, 49 * 1.93 ** (1 - zoom));
  for (const [i, j] of links) {
    trace(ctx, [project(clusters[i]), project(clusters[j])], 'rgba(64,99,165,0.19)');
  }
  for (const point of webPoints) {
    const [x, y] = project(point);
    const intensity = point[3];
    const color = point[2] > 0.18 ? '#efb67f' : '#8fb9f8';
    ctx.globalAlpha = 0.18 + intensity * 0.54;
    disk(ctx, x, y, 0.42 + intensity * 0.67, color);
  }
  ctx.globalAlpha = 1;
  for (const cluster of clusters) {
    const [x, y] = project(cluster);
    if (Math.abs(x) > 260 || Math.abs(y) > 150) continue;
    halo(ctx, x, y, 18, 'rgba(255,220,173,0.85)', 'rgba(112,115,223,0.13)');
  }
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, turn);
  ctx.strokeStyle = '#beeffa';
  ctx.stroke();
}

function drawString(ctx, { toggle, yaw }) {
  const colors = ['#e6c3a0', '#a9c4f0', '#dd9896', '#a9dbd6'];
  ctx.save();
  ctx.rotate(-0.63 + yaw * 0.64);
  for (const galaxy of [...backgroundGalaxies, ...lensedGalaxies]) {
    const isLensed = toggle && lensedGalaxies.includes(galaxy);
    const offsets = isLensed ? [-8.5, 8.5] : [galaxy.side];
    for (const offset of offsets) {
      ctx.save();
      ctx.translate(galaxy.along, offset);
      ctx.rotate(galaxy.angle);
      ctx.scale(1.5, 0.63);
      halo(ctx, 0, 0, isLensed ? 6.5 : 4.7, colors[galaxy.tint], `${colors[galaxy.tint]}72`);
      ctx.restore();
    }
  }
  if (toggle) {
    ctx.setLineDash([4, 5]);
    trace(ctx, [[-260, 0], [260, 0]], 'rgba(193,159,255,0.69)');
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawCluster(ctx, { yaw, pitch }) {
  const project = projector(yaw, pitch, 45);
  for (const [index, point] of clusters.slice(0, 19).entries()) {
    const [x, y] = project(point);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(index * 2.4 + yaw);
    ctx.scale(1.45, index % 3 === 0 ? 0.46 : 0.78);
    halo(ctx, 0, 0, index === 0 ? 27 : 12 + index % 5,
      index % 3 === 0 ? '#ffddb1' : '#bddcff', 'rgba(111,135,219,0.26)');
    ctx.restore();
  }
}

const views = {
  diamonds: drawDiamonds, magnetar: drawMagnetar, supernova: drawSupernova,
  merger: drawMerger, cluster: drawCluster, web: drawWeb, string: drawString
};

export function drawTourVisual(canvas, view, settings) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(canvas.clientWidth * ratio), height = Math.round(canvas.clientHeight * ratio);
  if (width === 0 || height === 0) return;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const backdrop = ctx.createLinearGradient(0, 0, width, height);
  backdrop.addColorStop(0, '#090f22');
  backdrop.addColorStop(1, '#060913');
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, width, height);
  for (const [x, y, brightness] of stars) {
    ctx.fillStyle = `rgba(176,204,245,${0.09 + brightness * 0.37})`;
    ctx.fillRect(x * width, y * height, (0.6 + brightness * 0.65) * ratio, (0.6 + brightness * 0.65) * ratio);
  }
  const scale = Math.min(width / 330, height / 240);
  ctx.setTransform(scale, 0, 0, scale, width / 2, height / 2);
  views[view](ctx, settings);
}
