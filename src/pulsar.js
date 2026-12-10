import { createGlowSpriteTexture } from './space-assets.js';

const THREE = window.THREE;

function createSurface(radius) {
  const material = new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 surface;
      varying vec3 viewNormal;
      varying vec3 toEye;
      void main() {
        surface = normal;
        viewNormal = normalMatrix * normal;
        vec4 eyePosition = modelViewMatrix * vec4(position, 1.0);
        toEye = -eyePosition.xyz;
        gl_Position = projectionMatrix * eyePosition;
      }`,
    fragmentShader: `
      varying vec3 surface;
      varying vec3 viewNormal;
      varying vec3 toEye;
      float mottling(vec3 p) {
        vec3 warped = p + 0.38*sin(p.yzx*1.7 + sin(p.zxy));
        return dot(sin(warped + warped.yzx) * cos(warped.zxy), vec3(0.333));
      }
      void main() {
        vec3 n = normalize(surface);
        float facing = max(dot(normalize(viewNormal), normalize(toEye)), 0.0);
        float pole = abs(n.y);
        float variation = 0.13*mottling(n*8.0) + 0.05*mottling(n*28.0);
        vec3 crust = mix(vec3(0.32, 0.50, 0.83), vec3(1.05, 1.22, 1.55),
                         0.37 + 0.56*pow(pole, 3.0) + variation);
        float cap = pow(pole, 20.0);
        vec3 emission = mix(crust, vec3(2.6, 2.55, 2.35), cap);
        emission *= 0.38 + 0.62*sqrt(facing);
        emission += vec3(1.8, 1.9, 2.1) * cap * pow(facing, 5.0);
        gl_FragColor = vec4(emission, 1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`
  });
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 48), material);
}

function createBeams(radius) {
  // Render a soft cross-section facing the observer along each magnetic pole.
  const length = 8 * radius;
  const geometry = new THREE.PlaneGeometry(2 * radius, length);
  geometry.translate(0, radius + length / 2, 0);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 beamUV;
      void main() {
        beamUV = uv;
        vec3 axis = normalize(modelViewMatrix[1].xyz);
        vec3 center = (modelViewMatrix * vec4(0.0, position.y, 0.0, 1.0)).xyz;
        vec3 across = cross(axis, -center);
        across /= max(length(across), 0.0001);
        float width = mix(0.24, 0.98, uv.y);
        gl_Position = projectionMatrix * vec4(center + across * position.x * width, 1.0);
      }`,
    fragmentShader: `
      varying vec2 beamUV;
      void main() {
        float x = 2.0*beamUV.x - 1.0;
        float height = beamUV.y;
        float spine = exp(-24.0*x*x);
        float haze = exp(-5.5*x*x);
        float fade = smoothstep(0.0, 0.045, height) * exp(-2.3*height)
                     * (1.0 - smoothstep(0.62, 1.0, height));
        vec3 color = mix(vec3(0.32, 0.51, 0.86), vec3(0.87, 0.93, 1.0), spine);
        gl_FragColor = vec4(color, (0.44*spine + 0.30*haze) * fade);
      }`
  });
  const north = new THREE.Mesh(geometry, material);
  const south = north.clone();
  south.rotation.x = Math.PI;
  return [north, south];
}

export function addPulsar(group, dest, animatedHooks) {
  const spin = new THREE.Group();
  spin.rotation.order = 'ZXY';
  spin.rotation.z = THREE.MathUtils.degToRad(dest.tiltDeg);
  const magnetic = new THREE.Group();
  magnetic.rotation.x = THREE.MathUtils.degToRad(48);
  magnetic.add(createSurface(dest.radius), ...createBeams(dest.radius));
  spin.add(magnetic);
  group.add(spin);

  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: createGlowSpriteTexture('rgba(221,235,255,0.95)', 'rgba(142,183,255,0.42)', 'rgba(70,112,203,0.04)'),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  halo.scale.setScalar(6.2 * dest.radius);
  group.add(halo);
  const toObserver = new THREE.Vector3();
  const pole = new THREE.Vector3();
  halo.onBeforeRender = (_renderer, _scene, camera) => {
    toObserver.setFromMatrixPosition(camera.matrixWorld).sub(group.getWorldPosition(pole)).normalize();
    pole.setFromMatrixColumn(magnetic.matrixWorld, 1).normalize();
    const alignment = Math.abs(pole.dot(toObserver));
    halo.material.opacity = 0.32 + 0.68 * Math.pow(alignment, 18);
  };

  // Slow the displayed rotation so the observer can follow a single sweep.
  animatedHooks.push((dt) => { spin.rotation.y += 2.0 * dt; });
}
