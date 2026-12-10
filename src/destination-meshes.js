import { addAsteroidFields } from './asteroids.js';
import { createOrbit } from './physics.js';
import {
  createGlowSpriteTexture, createRadialRingMesh, generateCloudTexture,
  getPlanetTexture, getSculptedRockGeometry, getSoftPointTexture, mulberry32
} from './space-assets.js';

const THREE = window.THREE;

export function addDestinations(galaxyRoot, destinations, physics, animatedHooks) {
  const meshes = new Map();
  destinations.forEach((dest) => {
    const group = new THREE.Group();
    group.name = dest.id;
    group.position.fromArray(dest.pos);
    const orbitalSpeed = dest.orbitalVelKms * 0.16 * physics.orbitRate;

    if (dest.orbitAround && dest.orbitRingR) {
      const isBelt = dest.kind === 'asteroids';
      const trackColor = isBelt ? 0xa8a29e : 0x38bdf8;
      const orbit = createOrbit(dest, physics);
      const path = Array.from({ length: 129 }, (_, i) => orbit.positionAt(i * Math.PI / 64, new THREE.Vector3()));
      const geometry = new THREE.BufferGeometry().setFromPoints(path);
      const material = new THREE.LineBasicMaterial({ color: trackColor, transparent: true, opacity: isBelt ? 0.1 : 0.16 });
      galaxyRoot.add(new THREE.Line(geometry, material));
      orbit.advance(0, group.position);
      animatedHooks.push((dt) => orbit.advance(dt, group.position));
    }

    if (dest.kind === 'asteroids') {
      addAsteroidFields(galaxyRoot, group, dest, orbitalSpeed, animatedHooks);
    } else if (dest.kind === 'comet') {
      // Sculpted icy comet nucleus + glowing cyan coma + elongated particle tail
      const nucleus = new THREE.Mesh(
        getSculptedRockGeometry(1),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 })
      );
      nucleus.scale.setScalar(1.35);
      group.add(nucleus);

      const coma = new THREE.Sprite(new THREE.SpriteMaterial({
        map: createGlowSpriteTexture('rgba(224,242,254,0.95)', 'rgba(56,189,248,0.45)', 'rgba(14,165,233,0.0)'),
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
      }));
      coma.scale.set(12, 12, 1);
      group.add(coma);

      const tailCount = 420;
      const tailPos = new Float32Array(tailCount * 3);
      const tRand = mulberry32(77);
      const grains = Array.from({ length: tailCount }, () => ({
        phase: tRand(), offsetY: tRand() - 0.5, offsetZ: tRand() - 0.5
      }));
      const tGeo = new THREE.BufferGeometry();
      const tailPositions = new THREE.BufferAttribute(tailPos, 3).setUsage(THREE.DynamicDrawUsage);
      tGeo.setAttribute('position', tailPositions);
      const tail = new THREE.Points(tGeo, new THREE.PointsMaterial({
        map: getSoftPointTexture(), color: 0x7dd3fc, size: 1.2, transparent: true, opacity: 0.62,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      tail.frustumCulled = false;
      group.add(tail);
      let tailPhase = 0;
      function flowTail(dt) {
        tailPhase = (tailPhase + dt * 0.16) % 1;
        grains.forEach(({ phase, offsetY, offsetZ }, i) => {
          const t = (phase + tailPhase) % 1;
          const spread = 0.8 + t * 6.5;
          tailPositions.setXYZ(i, -t * 44, offsetY * spread, offsetZ * spread);
        });
        tailPositions.needsUpdate = true;
      }
      flowTail(0);
      animatedHooks.push(flowTail, (dt) => {
        nucleus.rotation.y += 0.55 * dt;
        nucleus.rotation.x += 0.3 * dt;
      });
    } else if (dest.kind === 'pulsar') {
      const pulsarGroup = new THREE.Group();
      pulsarGroup.rotation.z = THREE.MathUtils.degToRad(dest.tiltDeg);
      pulsarGroup.add(new THREE.Mesh(new THREE.SphereGeometry(dest.radius, 36, 28), new THREE.MeshBasicMaterial({ color: 0xe0f2fe })));
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: createGlowSpriteTexture('rgba(255,255,255,0.95)', 'rgba(34,211,238,0.65)', 'rgba(6,182,212,0.0)'),
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
      }));
      halo.scale.set(dest.radius * 4.5, dest.radius * 4.5, 1);
      pulsarGroup.add(halo);

      const beamMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false });
      const beamTop = new THREE.Mesh(new THREE.ConeGeometry(4.0, 42, 24, 1, true), beamMat);
      beamTop.position.set(0, 23, 0); beamTop.rotation.x = Math.PI;
      const beamBot = new THREE.Mesh(new THREE.ConeGeometry(4.0, 42, 24, 1, true), beamMat);
      beamBot.position.set(0, -23, 0);
      pulsarGroup.add(beamTop, beamBot);

      group.add(pulsarGroup);
      animatedHooks.push((dt) => { pulsarGroup.rotation.y += 3.2 * dt; });
    } else if (dest.kind === 'binary') {
      const binPivot = new THREE.Group();
      for (const star of dest.stars) {
        const geometry = new THREE.SphereGeometry(star.radius, star.widthSegments, star.heightSegments);
        const material = new THREE.MeshBasicMaterial({ map: getPlanetTexture(star) });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.x = star.offset;
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({
          map: createGlowSpriteTexture(...star.glowColors),
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
        }));
        glow.scale.set(star.glowSize, star.glowSize, 1);
        mesh.add(glow);
        binPivot.add(mesh);
      }
      group.add(binPivot);
      animatedHooks.push((dt) => { binPivot.rotation.y += dest.angularSpeed * dt; });
    } else if (dest.kind === 'nebula') {
      const nebGroup = new THREE.Group();
      const nRand = mulberry32(404);
      const colors = [
        ['rgba(232,121,249,0.42)', 'rgba(168,85,247,0.18)'],
        ['rgba(56,189,248,0.35)', 'rgba(99,102,241,0.14)'],
        ['rgba(244,114,182,0.38)', 'rgba(192,132,252,0.15)']
      ];
      for (let i = 0; i < 16; i++) {
        const pair = colors[i % colors.length];
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({
          map: createGlowSpriteTexture(pair[0], pair[1], 'rgba(0,0,0,0)'),
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
        }));
        sp.position.set((nRand() - 0.5) * 26, (nRand() - 0.5) * 18, (nRand() - 0.5) * 24);
        const s = 18 + nRand() * 24; sp.scale.set(s, s, 1);
        nebGroup.add(sp);
      }
      for (let i = 0; i < 32; i++) {
        const pStar = new THREE.Mesh(new THREE.SphereGeometry(0.28 + nRand() * 0.45, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        pStar.position.set((nRand() - 0.5) * 28, (nRand() - 0.5) * 20, (nRand() - 0.5) * 28);
        nebGroup.add(pStar);
      }
      group.add(nebGroup);
      animatedHooks.push((dt) => { nebGroup.rotation.y += 0.08 * dt; });
    } else {
      // Planet, Exoplanet, Star, or Galactic Core Black Hole
      const geo = new THREE.SphereGeometry(dest.radius, 52, 38);
      const tex = getPlanetTexture(dest);
      const isBlackHole = dest.kind.startsWith('blackhole');
      const isStar = dest.kind.startsWith('star');

      let mat;
      if (isStar) mat = new THREE.MeshBasicMaterial({ map: tex });
      else if (isBlackHole) mat = new THREE.MeshBasicMaterial({ color: 0x010103 });
      else mat = new THREE.MeshStandardMaterial({ map: tex, roughness: dest.surfaceRoughness ?? 0.78, metalness: 0.06 });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.z = THREE.MathUtils.degToRad(dest.tiltDeg);
      group.add(mesh);
      animatedHooks.push((dt) => { mesh.rotation.y += dest.rotSpeed * 60 * dt; });

      if (isStar) {
        const coronaColors = dest.kind === 'star_blue'
          ? ['rgba(224,242,254,0.9)', 'rgba(56,189,248,0.48)', 'rgba(37,99,235,0.08)']
          : dest.kind === 'star_red'
            ? ['rgba(254,215,170,0.85)', 'rgba(239,68,68,0.48)', 'rgba(153,27,27,0.08)']
            : ['rgba(255,245,180,0.85)', 'rgba(251,146,60,0.45)', 'rgba(234,88,12,0.08)'];
        const corona = new THREE.Sprite(new THREE.SpriteMaterial({
          map: createGlowSpriteTexture(coronaColors[0], coronaColors[1], coronaColors[2]),
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
        }));
        corona.scale.set(dest.radius * 4.4, dest.radius * 4.4, 1);
        group.add(corona);
      }

      if (dest.cloudLayer) {
        const cloudMesh = new THREE.Mesh(
          new THREE.SphereGeometry(dest.radius * 1.022, 44, 34),
          new THREE.MeshStandardMaterial({ map: generateCloudTexture(), transparent: true, opacity: 0.78, depthWrite: false })
        );
        group.add(cloudMesh);
        animatedHooks.push((dt) => { cloudMesh.rotation.y += 0.0052 * 60 * dt; });

        const atmo = new THREE.Sprite(new THREE.SpriteMaterial({
          map: createGlowSpriteTexture('rgba(56,189,248,0)', 'rgba(56,189,248,0.28)', 'rgba(56,189,248,0)'),
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
        }));
        atmo.scale.set(dest.radius * 2.55, dest.radius * 2.55, 1);
        group.add(atmo);
      }

      for (const moon of dest.satellites ?? []) {
        const moonPivot = new THREE.Group();
        moonPivot.rotation.y = moon.initialAngle;
        const moonMesh = new THREE.Mesh(
          new THREE.SphereGeometry(moon.radius, 24, 20),
          new THREE.MeshStandardMaterial({ map: getPlanetTexture({ id: 'moon', kind: 'planet' }), roughness: 0.9 })
        );
        moonMesh.position.set(dest.radius * moon.orbitRadiusMultiplier, moon.orbitHeight, 0);
        moonPivot.add(moonMesh);
        group.add(moonPivot);
        animatedHooks.push((dt) => { moonPivot.rotation.y += moon.angularSpeed * dt; });
      }

      if (dest.rings) {
        const { style, innerRadiusMultiplier, outerRadiusMultiplier } = dest.rings;
        const ring = createRadialRingMesh(dest.radius * innerRadiusMultiplier, dest.radius * outerRadiusMultiplier, style, false);
        ring.rotation.x = Math.PI / 2;
        ring.rotation.y = THREE.MathUtils.degToRad(dest.tiltDeg);
        group.add(ring);
      }

      if (isBlackHole) {
        const disk = createRadialRingMesh(dest.radius * 1.18, dest.radius * 3.25, dest.kind, true);
        disk.rotation.x = Math.PI / 2.25;
        disk.rotation.y = 0.25;
        group.add(disk);
        animatedHooks.push((dt) => { disk.rotation.z -= 0.9 * dt; });

        const lensMid = dest.kind === 'blackhole_violet' ? 'rgba(168,85,247,0.65)'
          : dest.kind === 'blackhole_cyan' ? 'rgba(34,211,238,0.65)'
          : dest.kind === 'blackhole_gold' ? 'rgba(250,204,21,0.72)'
          : 'rgba(251,146,60,0.65)';
        const lens = new THREE.Sprite(new THREE.SpriteMaterial({
          map: createGlowSpriteTexture('rgba(0,0,0,0)', lensMid, 'rgba(0,0,0,0)'),
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
        }));
        lens.scale.set(dest.radius * 3.6, dest.radius * 3.6, 1);
        group.add(lens);
      }

    }

    galaxyRoot.add(group);
    meshes.set(dest.id, group);
  });
  return meshes;
}
