import { GALAXIES } from '../components/index.js';
import { catalogSeed } from '../components/physics-profiles.js';
import { createGalaxyLight, galaxyRadius, setGalaxyAppearance } from './galaxy-light.js';
import { getSoftPointTexture, mulberry32 } from './space-assets.js';

const THREE = window.THREE;
const boundaryRadius = 44500;
const cosmicWebStart = 42100;
const brakingStart = 41000;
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
  for (const galaxy of GALAXIES.slice(50)) {
    const rand = mulberry32(catalogSeed(galaxy.id));
    const azimuth = rand() * 2 * Math.PI;
    const center = new THREE.Vector3(Math.cos(azimuth), 0.32, Math.sin(azimuth)).normalize().multiplyScalar(39000);
    const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, azimuth, 0.18));
    frames.set(galaxy.id, { galaxy, radius: galaxyRadius(galaxy), center, rotation });
  }
  return frames;
}

const frames = buildFrames();
const worldPoint = new THREE.Vector3();
const worldDirection = new THREE.Vector3();
const offset = new THREE.Vector3();
const inverse = new THREE.Quaternion();
const origin = new THREE.Vector3();

export function createGalaxyAtlas() {
  const atlas = new THREE.Group();
  atlas.name = 'Charted galaxies';
  for (const { galaxy, center, rotation } of frames.values()) {
    const light = createGalaxyLight(galaxy, 3300);
    light.name = galaxy.name;
    light.position.copy(center);
    light.quaternion.copy(rotation);
    const palette = galaxy.overviewColors ?? galaxy.spiralColors;
    const beacon = new THREE.Sprite(new THREE.SpriteMaterial({
      color: new THREE.Color(palette[0]).lerp(new THREE.Color(palette[1]), 0.32),
      map: getSoftPointTexture(), transparent: true, depthWrite: false, fog: false, toneMapped: false
    }));
    beacon.name = `${galaxy.name} distant glow`;
    beacon.material.rotation = rotation.y * 2.5;
    beacon.renderOrder = 1;
    beacon.visible = false;
    light.add(beacon);
    light.userData.beacon = beacon;
    atlas.add(light);
  }
  return atlas;
}

export function setAtlasGalaxyAppearance(light, distance, detail, unitsPerPixel, time, visibility = 1) {
  const { radius, beacon } = light.userData;
  const brightness = 1 - 0.24 * THREE.MathUtils.smoothstep(distance, radius + 360, radius * 3.5);
  setGalaxyAppearance(light, distance, brightness * detail * visibility, time);
  const compact = (1 - detail) * visibility;
  beacon.visible = compact > 0.001;
  if (beacon.visible) {
    const size = unitsPerPixel * distance * (8 + (1 - brightness) * 9);
    beacon.scale.set(size * 1.35, size * 0.76, 1);
    beacon.material.opacity = compact * (0.74 + 0.15 * brightness);
    light.visible = true;
  }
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
  return convertGalaxyPosition(targetId, galaxyId, origin, center);
}

// Fixed in atlas coordinates so a resumed tour can approach from any galaxy.
const m87 = frames.get('m87').center;
const outward = m87.clone().normalize();
const sideways = new THREE.Vector3().crossVectors(outward, new THREE.Vector3(0, 1, 0)).normalize();
// Move sideways past M87 so the final outward boost never crosses its core again.
const clusterDirection = outward.clone().addScaledVector(sideways, 0.62).normalize();
export const landmarkPositions = {
  binary: m87.clone().addScaledVector(sideways, 3200),
  cluster: clusterDirection.clone().multiplyScalar(29800)
};

export function getLandmarkView(galaxyId, waypoint, aspect) {
  const center = landmarkPositions[waypoint];
  const position = waypoint === 'binary'
    ? center.clone().addScaledVector(sideways, -94).add(new THREE.Vector3(0, 66, 0))
    : clusterDirection.clone().multiplyScalar(36500);
  if (waypoint === 'binary') position.lerpVectors(center, position, 1 / Math.min(1, aspect));
  const local = point => convertGalaxyPosition(GALAXIES[0].id, galaxyId, point, new THREE.Vector3());
  return { position: local(position), target: local(center) };
}

export function getCosmicWebView(galaxyId, fromCluster = false) {
  const homeId = GALAXIES[0].id;
  const direction = fromCluster ? clusterDirection.clone() : frames.get(galaxyId).center.clone();
  if (direction.lengthSq() === 0) direction.set(1, 0.65, 1);
  const position = direction.setLength(boundaryRadius - 10);
  return {
    position: convertGalaxyPosition(homeId, galaxyId, position, new THREE.Vector3()),
    target: getGalaxyCenterInFrame(galaxyId, homeId)
  };
}

export function convertGalaxyPosition(fromId, toId, position, output) {
  const from = frames.get(fromId), to = frames.get(toId);
  return output.copy(position).applyQuaternion(from.rotation).add(from.center).sub(to.center)
    .applyQuaternion(inverse.copy(to.rotation).invert());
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
  const webExposure = THREE.MathUtils.smoothstep(worldPoint.length(), cosmicWebStart, boundaryRadius);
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
  return { galaxyId: nearest.galaxy.id, distanceRatio: Math.sqrt(distanceRatioSquared), insideGalaxy, insideActiveGalaxy, webExposure };
}

export function rebaseShip(fromId, toId, camera, velocity) {
  const from = frames.get(fromId), to = frames.get(toId);
  convertGalaxyPosition(fromId, toId, camera.position, camera.position);
  const inverseRotation = inverse.copy(to.rotation).invert();
  worldDirection.copy(velocity).applyQuaternion(from.rotation).applyQuaternion(inverseRotation);
  velocity.copy(worldDirection);
  camera.quaternion.premultiply(from.rotation).premultiply(inverseRotation);
}

export function slowOuterApproach(galaxyId, position, velocity, dt) {
  const frame = frames.get(galaxyId);
  worldPoint.copy(position).applyQuaternion(frame.rotation).add(frame.center);
  const distance = worldPoint.length();
  if (distance === 0 || distance + velocity.length() * dt <= brakingStart) return;
  worldDirection.copy(worldPoint).normalize().applyQuaternion(inverse.copy(frame.rotation).invert());
  const outwardSpeed = velocity.dot(worldDirection);
  if (outwardSpeed <= 0) return;
  const predicted = Math.min(boundaryRadius, distance + outwardSpeed * dt);
  const blend = THREE.MathUtils.smoothstep(predicted, brakingStart, cosmicWebStart + 250);
  const approachSpeed = 205 + 0.17 * (boundaryRadius - predicted);
  velocity.addScaledVector(worldDirection, -blend * Math.max(0, outwardSpeed - approachSpeed));
}

export function keepShipInBounds(galaxyId, position, velocity) {
  const frame = frames.get(galaxyId);
  worldPoint.copy(position).applyQuaternion(frame.rotation).add(frame.center);
  const distance = worldPoint.length();
  if (distance < boundaryRadius - 0.05) return false;
  worldDirection.copy(worldPoint).normalize().applyQuaternion(inverse.copy(frame.rotation).invert());
  const outwardVelocity = velocity.dot(worldDirection);
  if (outwardVelocity > 0) velocity.addScaledVector(worldDirection, -outwardVelocity);
  if (distance > boundaryRadius) position.copy(worldPoint.setLength(boundaryRadius).sub(frame.center).applyQuaternion(inverse));
  return true;
}
