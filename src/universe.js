import { GALAXIES } from '../components/index.js';
import { catalogSeed } from '../components/physics-profiles.js';
import { createGalaxyLight, galaxyRadius } from './galaxy-light.js';
import { mulberry32 } from './space-assets.js';

const THREE = window.THREE;
const boundaryRadius = 44500;
const galaxyEntryMargin = 360;

function buildFrames() {
  const frames = new Map();
  const shells = [
    { start: 1, count: 6, radius: 9100 },
    { start: 7, count: 15, radius: 19500 },
    { start: 22, count: 28, radius: 33100 }
  ];
  frames.set(GALAXIES[0].id, {
    galaxy: GALAXIES[0], radius: galaxyRadius(GALAXIES[0]), center: new THREE.Vector3(), rotation: new THREE.Quaternion()
  });
  for (const { start, count, radius } of shells) {
    for (let i = 0; i < count; i++) {
      const galaxy = GALAXIES[start + i];
      const rand = mulberry32(catalogSeed(galaxy.id));
      const y = 1 - (2 * i + 1) / count;
      const horizontal = Math.sqrt(1 - y * y);
      const azimuth = i * 2.399963 + start * 0.275;
      const center = new THREE.Vector3(Math.cos(azimuth) * horizontal, y, Math.sin(azimuth) * horizontal)
        .multiplyScalar(radius * (0.95 + 0.1 * rand()));
      const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(
        (rand() - 0.5) * 2.7, rand() * Math.PI * 2, (rand() - 0.5) * 2.7
      ));
      frames.set(galaxy.id, { galaxy, radius: galaxyRadius(galaxy), center, rotation });
    }
  }
  return frames;
}

const frames = buildFrames();
const worldPoint = new THREE.Vector3();
const worldDirection = new THREE.Vector3();
const offset = new THREE.Vector3();
const inverse = new THREE.Quaternion();

export function createGalaxyAtlas() {
  const atlas = new THREE.Group();
  atlas.name = 'Charted galaxies';
  for (const { galaxy, center, rotation } of frames.values()) {
    const light = createGalaxyLight(galaxy, 3300);
    light.name = galaxy.name;
    light.position.copy(center);
    light.quaternion.copy(rotation);
    atlas.add(light);
  }
  return atlas;
}

export function setAtlasOrigin(atlas, galaxyId) {
  const frame = frames.get(galaxyId);
  atlas.quaternion.copy(frame.rotation).invert();
  atlas.position.copy(frame.center).negate().applyQuaternion(atlas.quaternion);
  for (const galaxy of atlas.children) {
    galaxy.visible = galaxy.userData.galaxy.id !== galaxyId;
  }
  atlas.updateMatrixWorld(true);
}

export function getGalaxyCenterInFrame(galaxyId, targetId, center = new THREE.Vector3()) {
  const frame = frames.get(galaxyId);
  return center.copy(frames.get(targetId).center).sub(frame.center)
    .applyQuaternion(inverse.copy(frame.rotation).invert());
}

export function findGalaxyAhead(galaxyId, position, forward, courseId) {
  const frame = frames.get(galaxyId);
  worldPoint.copy(position).applyQuaternion(frame.rotation).add(frame.center);
  worldDirection.copy(forward).applyQuaternion(frame.rotation);
  let target = null;
  let nearest = null;
  let bestDot = Math.cos(Math.PI / 18);
  let nearestDistance = Infinity;
  for (const entry of frames.values()) {
    if (entry === frame) continue;
    offset.subVectors(entry.center, worldPoint);
    const distance = offset.length();
    if (distance < nearestDistance) {
      nearest = entry;
      nearestDistance = distance;
    }
    const dot = worldDirection.dot(offset) / Math.max(1, distance);
    if (dot > bestDot) {
      target = entry;
      bestDot = dot;
    }
  }
  const course = courseId !== galaxyId && frames.get(courseId);
  const entry = course || target || nearest;
  const localCenter = getGalaxyCenterInFrame(galaxyId, entry.galaxy.id);
  return { galaxy: entry.galaxy, localCenter, distance: position.distanceTo(localCenter), inSight: entry === target };
}

export function locateGalaxy(galaxyId, position) {
  const frame = frames.get(galaxyId);
  worldPoint.copy(position).applyQuaternion(frame.rotation).add(frame.center);
  for (const entry of frames.values()) {
    if (entry !== frame && entry.center.distanceToSquared(worldPoint) < (entry.radius + galaxyEntryMargin) ** 2) {
      return entry.galaxy;
    }
  }
  return null;
}

export function getSkyRegion(galaxyId, position) {
  const frame = frames.get(galaxyId);
  worldPoint.copy(position).applyQuaternion(frame.rotation).add(frame.center);
  let nearest = frame;
  const activeDistanceSquared = position.lengthSq();
  let distanceRatioSquared = activeDistanceSquared / frame.radius ** 2;
  const insideActiveGalaxy = activeDistanceSquared < (frame.radius + galaxyEntryMargin) ** 2;
  let insideGalaxy = insideActiveGalaxy;
  for (const entry of frames.values()) {
    const distanceSquared = entry.center.distanceToSquared(worldPoint);
    const ratioSquared = distanceSquared / entry.radius ** 2;
    insideGalaxy ||= distanceSquared < (entry.radius + galaxyEntryMargin) ** 2;
    if (ratioSquared < distanceRatioSquared) {
      nearest = entry;
      distanceRatioSquared = ratioSquared;
    }
  }
  return { galaxyId: nearest.galaxy.id, distanceRatio: Math.sqrt(distanceRatioSquared), insideGalaxy, insideActiveGalaxy };
}

export function rebaseShip(fromId, toId, camera, velocity) {
  const from = frames.get(fromId), to = frames.get(toId);
  inverse.copy(to.rotation).invert();
  camera.position.applyQuaternion(from.rotation).add(from.center).sub(to.center).applyQuaternion(inverse);
  worldDirection.copy(velocity).applyQuaternion(from.rotation).applyQuaternion(inverse);
  velocity.copy(worldDirection);
  camera.quaternion.premultiply(from.rotation).premultiply(inverse);
}

export function keepShipInBounds(galaxyId, position, velocity) {
  const frame = frames.get(galaxyId);
  worldPoint.copy(position).applyQuaternion(frame.rotation).add(frame.center);
  if (worldPoint.lengthSq() <= boundaryRadius ** 2) return false;
  worldDirection.copy(worldPoint).normalize().applyQuaternion(inverse.copy(frame.rotation).invert());
  const outwardVelocity = velocity.dot(worldDirection);
  if (outwardVelocity > 0) velocity.addScaledVector(worldDirection, -outwardVelocity);
  position.copy(worldPoint.setLength(boundaryRadius).sub(frame.center).applyQuaternion(inverse));
  return true;
}
