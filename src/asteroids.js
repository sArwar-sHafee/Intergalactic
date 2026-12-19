import { simulatedOrbitScale } from './physics.js';
import { getSculptedRockGeometry, mulberry32 } from './space-assets.js';

const THREE = window.THREE;

export function addAsteroidFields(galaxyRoot, group, destination, orbitRate, animatedHooks) {
  const random = mulberry32(destination.id.length * 97);
  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color(destination.color).multiplyScalar(0.5),
    roughness: 0.97,
    vertexColors: true
  });
  const dummy = new THREE.Object3D();

  function createField(count, geometryIndex, orbitRadius, width, thickness, angularSpeed) {
    const field = new THREE.InstancedMesh(getSculptedRockGeometry(geometryIndex), material, count);
    field.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const extent = orbitRadius + width / 2 + 1;
    field.userData.pickBounds = new THREE.Box3(
      new THREE.Vector3(-extent, -thickness / 2 - 1, -extent),
      new THREE.Vector3(extent, thickness / 2 + 1, extent)
    );
    const rocks = Array.from({ length: count }, () => {
      const scale = 0.12 + Math.pow(random(), 2.5) * 0.55;
      const radius = orbitRadius + (random() - 0.5) * width;
      return {
        radius,
        height: (random() - 0.5) * thickness,
        phase: random() * Math.PI * 2,
        angularSpeed: angularSpeed * Math.min(2.2, Math.pow(orbitRadius / radius, 1.5)),
        tilt: random() * Math.PI * 2,
        spin: (random() - 0.5) * 0.85,
        scale: new THREE.Vector3(scale, scale * (0.65 + 0.5 * random()), scale * (0.75 + 0.5 * random()))
      };
    });

    let elapsed = 0;
    function moveRocks(dt) {
      elapsed += dt;
      rocks.forEach((rock, i) => {
        const phase = rock.phase + elapsed * rock.angularSpeed;
        dummy.position.set(Math.cos(phase) * rock.radius, rock.height, Math.sin(phase) * rock.radius);
        dummy.rotation.set(rock.tilt + elapsed * rock.spin, rock.tilt * 1.7, elapsed * rock.spin * 0.65);
        dummy.scale.copy(rock.scale);
        dummy.updateMatrix();
        field.setMatrixAt(i, dummy.matrix);
      });
      field.instanceMatrix.needsUpdate = true;
    }
    moveRocks(0);
    animatedHooks.push(moveRocks);
    return field;
  }

  const nearby = createField(150, 0, 16, 23, 8, 0.085 * simulatedOrbitScale);
  nearby.name = 'Nearby asteroids';
  group.add(nearby);
  const fields = [nearby];

  if (destination.orbitAround && destination.orbitRingR) {
    const belt = createField(240, 2, destination.orbitRingR, 24, 10, orbitRate);
    belt.name = 'Orbiting asteroid belt';
    belt.position.fromArray(destination.orbitAround);
    galaxyRoot.add(belt);
    fields.push(belt);
  }
  return fields;
}
