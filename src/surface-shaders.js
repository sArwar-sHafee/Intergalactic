const noise = `
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 u = fract(p);
  u = u * u * (3.0 - 2.0 * u);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), u.x), u.y);
}
float fbm(vec2 p) {
  float value = 0.0;
  float weight = 0.54;
  for (int i = 0; i < 4; i++) {
    value += weight * noise(p);
    p = mat2(1.62, -1.27, 1.27, 1.62) * p + 19.4;
    weight *= 0.45;
  }
  return value;
}
`;

export const skyVertex = `
varying vec3 vDirection;
void main() {
  vDirection = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const skyFragment = `
varying vec3 vDirection;
uniform vec3 uSky, uHaze, uLight, uSun, uSecondSun, uHost, uHostDirection;
uniform float uSecondSunWeight, uCoastalLight;
uniform float uAtmosphere, uSeed, uTime, uRings, uHostRings, uHostSize, uMode, uTail, uPlasmaPattern;
${noise}
void main() {
  vec3 ray = normalize(vDirection);
  float height = max(ray.y, 0.0);
  float horizon = exp(-height * 5.5);
  float sunlight = max(dot(ray, uSun), 0.0);
  vec3 color = mix(uSky, uHaze, horizon * uAtmosphere * 0.81);
  color += uHaze * pow(sunlight, 12.0) * (0.12 + 0.22 * uAtmosphere);
  if (uCoastalLight > 0.5) {
    vec3 twilight = mix(vec3(0.73, 0.57, 0.77), vec3(1.0, 0.69, 0.55), pow(sunlight, 7.0));
    color = mix(uSky, twilight, exp(-height * 3.9) * 0.9);
    color += vec3(0.18, 0.07, 0.025) * pow(sunlight, 20.0);
  }
  vec2 sky = vec2(atan(ray.x, -ray.z), asin(ray.y));
  vec2 starGrid = sky * vec2(190.0, 145.0);
  float star = hash(floor(starGrid) + uSeed);
  float point = length(fract(starGrid) - 0.5) * (0.7 + star);
  color += vec3(0.65, 0.79, 1.0) * smoothstep(0.99, 1.0, star)
    * (1.0 - smoothstep(0.06, 0.23, point)) * (1.0 - uAtmosphere) * smoothstep(-0.09, 0.2, ray.y);

  if (uMode < 1.5 && (uAtmosphere > 0.23 || uMode > 0.5)) {
    vec2 clouds = ray.xz / (0.28 + height) * 2.9 + uSeed + vec2(uTime * 0.012, 0.0);
    float wisps = fbm(clouds + vec2(fbm(clouds * 1.4), 0.0));
    float cover = smoothstep(0.43, 0.73, wisps) * smoothstep(-0.05, 0.2, ray.y);
    float band = fbm(clouds * vec2(0.43, 2.8));
    if (uMode > 0.5) cover = (cover + band * (0.65 + 0.35 * horizon)) * smoothstep(-0.12, 0.12, ray.y);
    vec3 cloudLight = mix(uHaze * 0.55, uLight, pow(sunlight, 3.0) + 0.12);
    if (uCoastalLight > 0.5) {
      cloudLight = mix(vec3(0.58, 0.49, 0.75), vec3(1.0, 0.79, 0.70), 0.25 + 0.75 * pow(sunlight, 8.0));
    }
    color = mix(color, cloudLight, cover * (0.44 + 0.2 * uMode));
  }

  if (uMode > 1.5) {
    float haze = fbm(vec2(sky.x * 8.0 + uTime * 0.04, sky.y * 25.0) + uSeed);
    color += mix(uHaze, uLight, haze) * horizon * (0.28 + haze * 0.34);
    if (uPlasmaPattern == 1.0 || uPlasmaPattern == 2.0) {
      bool flareStar = uPlasmaPattern == 2.0;
      vec2 center = flareStar ? vec2(0.37, 0.01) : vec2(-0.26, 0.0);
      vec2 extent = flareStar ? vec2(0.16, 0.25) : vec2(0.23, 0.32);
      vec2 loop = (sky - center) / extent;
      loop.x += loop.y * 0.23 + 0.03 * sin(loop.y * 12.0);
      float radius = length(loop);
      float thread = exp(-abs(radius - 1.0) * 38.0) * (0.53 + 0.47 * sin(haze * 12.0 + uTime * 0.62));
      float glow = exp(-abs(radius - 0.92) * 9.0) * 0.28;
      float intensity = flareStar ? 0.92 : 0.57;
      color += mix(uHaze, uLight, thread * 0.75) * (thread + glow)
        * smoothstep(-0.04, 0.19, loop.y) * intensity;
    }
  }

  if (uRings > 0.5) {
    float arc = 0.15 + ray.x * 0.24 + ray.z * 0.12 + ray.x * ray.x * 0.18;
    float band = (ray.y - arc) * 13.0;
    float bands = smoothstep(0.0, 0.09, band) * (1.0 - smoothstep(1.1, 1.3, band));
    bands *= 0.42 + 0.58 * sin(band * 29.0 + 0.12) * sin(band * 21.0 + 1.3);
    color = mix(color, uLight, bands * 0.59);
  }

  if (uTail > 0.5) {
    float stream = exp(-abs(sky.y - 0.18 - 0.66 * sky.x) * 14.0);
    float streaks = fbm(vec2(sky.x * 4.0 - uTime * 0.09, (sky.y - 0.58 * sky.x) * 32.0));
    color += (uTail > 1.5 ? vec3(0.29, 0.42, 0.93) : vec3(0.28, 0.59, 0.81))
      * stream * streaks * smoothstep(-0.9, 0.0, sky.x) * 0.7;
  }

  if (uMode < 1.5) {
    float disc = smoothstep(0.99974, 0.99984, sunlight);
    vec3 primaryColor = vec3(1.0, 0.86, 0.63);
    if (uSecondSunWeight > 0.0) {
      disc = smoothstep(0.99922, 0.99941, sunlight);
      primaryColor = vec3(0.92, 0.58, 0.32);
      float companion = max(dot(ray, uSecondSun), 0.0);
      float redDisc = smoothstep(0.99976, 0.99984, companion);
      color += vec3(0.97, 0.19, 0.09) * (redDisc * 0.94 + pow(companion, 530.0) * 0.52);
      color += vec3(0.21, 0.041, 0.026) * pow(companion, 35.0);
    }
    if (uCoastalLight > 0.5) {
      disc = smoothstep(0.99865, 0.99900, sunlight);
      color = mix(color, vec3(1.0, 0.93, 0.74), disc * 0.9);
      color += vec3(0.22, 0.094, 0.04) * pow(sunlight, 180.0);
    } else {
      color += primaryColor * (disc + pow(sunlight, 330.0) * 0.31);
    }
  }

  if (uHostSize > 0.0 && dot(ray, uHostDirection) > 0.96) {
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), uHostDirection));
    vec3 up = cross(uHostDirection, right);
    vec2 p = vec2(dot(ray, right), dot(ray, up)) / uHostSize;
    float radius = length(p);
    float rings = length(vec2(p.x + p.y * 0.74, (p.y - p.x * 0.19) * 4.8));
    float ringMask = smoothstep(1.46, 1.54, rings) * (1.0 - smoothstep(2.1, 2.2, rings));
    vec3 ringColor = mix(uHost * 0.52, vec3(0.93, 0.83, 0.67), 0.45 + 0.27 * cos(rings * 75.0));
    if (uHostRings > 0.5) color = mix(color, ringColor, ringMask * 0.8);
    if (radius < 1.01) {
      vec3 normal = vec3(p, sqrt(max(0.0, 1.0 - dot(p,p))));
      vec3 light = normalize(vec3(-0.72, 0.42, 0.53));
      float shading = max(0.0, dot(normal, light));
      float bands = 0.63 + 0.24 * sin(p.y * 21.0 + fbm(p * 6.0) * 4.0);
      vec3 orb = (uHost * 0.55 + vec3(bands * 0.32)) * (0.14 + shading * 0.95);
      color = mix(color, orb, 1.0 - smoothstep(0.98, 1.01, radius));
      if (uHostRings > 0.5 && p.y < p.x * 0.19) color = mix(color, ringColor, ringMask * 0.8);
    }
  }
  color += (hash(floor(gl_FragCoord.xy)) - 0.5) * 0.018 * uCoastalLight;
  gl_FragColor = vec4(color, 1.0);
}
`;

export const groundVertex = `
varying vec3 vPosition, vNormal;
uniform float uTime, uMaterial, uCoastalLight;
void main() {
  vNormal = normalize(mat3(modelMatrix) * normal);
  vec4 world = modelMatrix * vec4(position, 1.0);
  if (uMaterial == 3.0) {
    vec2 a = vec2(0.34, 0.20), b = vec2(-0.19, 0.51), c = vec2(0.56, -0.25);
    float time = uTime * mix(1.0, 0.61, uCoastalLight);
    float swell = dot(world.xz, a) - time * 1.23;
    float wash = dot(world.xz, b) - time * 1.72;
    float cap = dot(world.xz, c) + time * 1.85;
    world.y += 0.19 * sin(swell) + 0.11 * sin(wash) + 0.06 * sin(cap);
    vec2 slope = 0.19 * a * cos(swell) + 0.11 * b * cos(wash) + 0.06 * c * cos(cap);
    vNormal = normalize(vNormal + vec3(-slope.x, 0.0, -slope.y));
  }
  vPosition = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const groundFragment = `
varying vec3 vPosition, vNormal;
uniform vec3 uLand, uLight, uHaze, uSun, uSecondSun, uSky;
uniform float uSecondSunWeight, uCoastalLight;
uniform float uSeed, uTime, uAtmosphere, uMaterial, uStorm, uAccent, uPlasmaPattern;
${noise}

vec2 granuleShape(vec2 p) {
  vec2 origin = floor(p);
  vec2 f = fract(p);
  float closest = 9.0;
  float second = 9.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 offset = vec2(float(x), float(y));
      vec2 cell = origin + offset;
      vec2 seed = vec2(hash(cell), hash(cell + 37.61));
      vec2 center = 0.5 + (seed - 0.5) * 0.69 + 0.10 * sin(seed * 17.0 + uTime * 0.32);
      vec2 delta = offset + center - f;
      float d = dot(delta, delta);
      second = min(second, max(closest, d));
      closest = min(closest, d);
    }
  }
  return vec2(closest, second - closest);
}

vec3 sunspot(vec3 plasma, vec2 point, vec2 center, vec2 axes, float grain) {
  vec2 p = (point - center) / axes;
  float radius = length(p) + (grain - 0.45) * 0.23;
  float angle = atan(p.y, p.x + 0.0001);
  float filaments = 0.5 + 0.5 * sin(angle * 35.0 + radius * 10.0 + grain * 8.0);
  float umbra = smoothstep(0.45, 0.65, radius);
  vec3 spot = mix(vec3(0.14, 0.046, 0.019), plasma * (0.32 + filaments * 0.40), umbra);
  return mix(spot, plasma, smoothstep(0.78, 1.1, radius));
}

vec3 photosphereColor(vec2 point, float detail, float broad) {
  vec2 p = point + uSeed;
  if (uPlasmaPattern == 4.0) {
    vec2 stream = p * vec2(0.12, 0.34) + vec2(uTime * 0.25, -uTime * 0.08);
    float eddies = fbm(stream * 0.45);
    float ribbons = 0.5 + 0.5 * cos(stream.y + eddies * 14.0);
    float strands = fbm(stream + vec2(eddies * 3.0, 0.0));
    return mix(uLand, uLight, smoothstep(0.12, 0.94, strands * 0.7 + ribbons * 0.46));
  }

  float size = 0.69;
  if (uPlasmaPattern == 2.0) size = 0.49;
  if (uPlasmaPattern == 3.0) size = 0.13;
  if (uPlasmaPattern == 5.0) size = 0.87;
  vec2 surface = p * size + vec2(detail, broad) * (uPlasmaPattern == 3.0 ? 1.65 : 0.46);
  surface += vec2(uTime * 0.035, -uTime * 0.016);
  vec2 distortion = vec2(noise(surface * 0.83 + 23.7), noise(surface * 0.76 - 41.4)) - 0.5;
  vec2 cell = granuleShape(surface + distortion * 0.77);
  float mottling = fbm(surface * 2.3);
  float granule = smoothstep(0.009, 0.22 + mottling * 0.14, cell.y)
    * (1.0 - 0.18 * smoothstep(0.08, 0.50, cell.x));
  float heat = 0.10 + granule * (0.40 + 0.35 * mottling) + broad * 0.31;
  vec3 color = mix(uLand, uLight, heat);
  if (uPlasmaPattern == 1.0) {
    color = sunspot(color, point, vec2(-9.0, -32.0), vec2(5.4, 7.7), detail);
    color = sunspot(color, point, vec2(13.0, -46.0), vec2(2.7, 4.3), broad);
    color = sunspot(color, point, vec2(20.0, -51.0), vec2(3.9, 5.7), detail);
  } else if (uPlasmaPattern == 2.0) {
    float flare = smoothstep(0.57, 0.75, fbm(surface * 0.26 + uTime * 0.04));
    color += uLight * flare * (0.2 + granule * 0.45);
  } else if (uPlasmaPattern == 3.0) {
    float plumes = fbm(surface * 0.87);
    color += uLight * smoothstep(0.42, 0.72, plumes) * granule * 0.49;
  }
  return color;
}

void main() {
  vec2 p = vPosition.xz + uSeed;
  vec3 eye = normalize(cameraPosition - vPosition);
  vec3 normal = normalize(vNormal);
  float distanceToEye = length(cameraPosition - vPosition);
  float grit = noise(p * 1.5);
  float detail = fbm(p * 0.33);
  float broad = fbm(p * 0.09);
  float diffuse = clamp(dot(normal, uSun), 0.0, 1.0);
  float slope = 1.0 - abs(normal.y);
  float strata = sin(vPosition.y * 4.4 + broad * 7.0) * 0.12 * smoothstep(0.09, 0.5, slope);
  vec3 color = mix(uLand, uLight, clamp(detail * 0.67 + broad * 0.36 + strata, 0.0, 1.0));
  color *= 0.45 + diffuse * 0.64 + grit * 0.19;

  if (uMaterial == 1.0 || uMaterial == 2.0) {
    float vein = abs(sin((p.x * 0.26 + p.y * 0.1) + fbm(p * 0.13) * 8.0
      + broad * 2.6 + detail * 0.66));
    float crack = (1.0 - smoothstep(0.03, 0.32, vein)) * (0.52 + broad * 0.68);
    if (uMaterial == 1.0) {
      color = mix(color, uLand * 0.37, crack * 0.52);
      color += uLight * pow(max(dot(reflect(-uSun, normal), eye), 0.0), 18.0) * 0.4;
    } else {
      color = mix(color, uLand * 0.45, crack * 0.44);
      color += vec3(1.0, 0.20 + detail * 0.31, 0.045) * pow(crack, 1.4) * (0.70 + 0.16 * sin(uTime * 0.5 + broad * 10.0));
    }
  } else if (uMaterial == 3.0) {
    float rippleA = sin(dot(p, vec2(1.85, 1.04)) - uTime * 2.8 + detail * 4.0);
    float rippleB = sin(dot(p, vec2(-1.2, 2.3)) + uTime * 2.1 + broad * 3.6);
    normal = normalize(normal + vec3(rippleA * 0.09, 0.0, rippleB * 0.075));
    vec3 reflected = reflect(-eye, normal);
    float fresnel = 0.08 + 0.84 * pow(1.0 - max(dot(eye, normal), 0.0), 4.0);
    float shine = pow(max(dot(reflected, uSun), 0.0), 54.0);
    float clouds = fbm(reflected.xz * 3.0 + uSeed + vec2(uTime * 0.025, 0.0));
    vec3 reflection = mix(uHaze * 0.84, uSky, clamp(reflected.y * 1.9, 0.0, 1.0));
    reflection = mix(reflection, uHaze, smoothstep(0.47, 0.73, clouds) * 0.48);
    color = mix(uLand * 0.82 + uLight * (broad * 0.22 + max(normal.x, 0.0) * 0.12), reflection, fresnel);
    color += vec3(1.0, 0.91, 0.72) * shine * 0.92;
    if (uCoastalLight > 0.5) {
      float swell = 0.5 + 0.5 * sin(vPosition.x * 0.36 + vPosition.z * 0.83 + detail * 5.5 - uTime * 1.25);
      color = mix(uLand, uLight, 0.14 + 0.29 * broad + 0.16 * swell);
      vec3 reflectionBlue = mix(vec3(0.16, 0.38, 0.78), vec3(0.36, 0.66, 0.98), clamp(reflected.y * 1.8, 0.0, 1.0));
      color = mix(color, reflectionBlue, fresnel * 0.35);
      float ripple = smoothstep(0.79, 0.98, 0.5 + 0.29 * rippleA + 0.19 * rippleB);
      color += vec3(0.18, 0.38, 0.57) * ripple * (0.28 + 0.42 * broad);
      color = mix(color, vec3(0.98, 0.70, 0.66), min(0.61, shine * 0.66));
    }
  } else if (uMaterial == 4.0) {
    vec2 flow = p * vec2(0.036, 0.098);
    vec2 storm = (vPosition.xz - vec2(12.0, -39.0)) * vec2(0.42, 1.0);
    float swirl = atan(storm.y, storm.x) + length(storm) * 0.26 + uTime * 0.22;
    float swirlMask = exp(-length(storm) * 0.093) * uStorm;
    flow += vec2(cos(swirl), sin(swirl)) * swirlMask * 2.0;
    flow.x += uTime * 0.07;
    float bands = 0.5 + 0.5 * sin(flow.y + fbm(flow * 0.95) * 5.0);
    float cloud = fbm(flow * vec2(0.8, 1.6)) * 0.73 + bands * 0.27;
    color = mix(uLand, uLight, smoothstep(0.24, 0.75, cloud));
    color *= 0.75 + diffuse * 0.26;
    color += uLight * smoothstep(0.60, 0.89, fbm(flow * 1.8 + 44.0)) * 0.49;
    color += vec3(0.20, 0.046, 0.024) * uSecondSunWeight * max(dot(normal, uSecondSun), 0.0);
  } else if (uMaterial == 5.0) {
    color = photosphereColor(vPosition.xz, detail, broad);
  }

  if (uAccent > 0.5) {
    float grass = (1.0 - smoothstep(0.15, 0.60, slope)) * smoothstep(0.18, 0.57, detail);
    vec3 turf = mix(vec3(0.115, 0.30, 0.09), vec3(0.34, 0.57, 0.19), broad * 1.25);
    if (uCoastalLight > 0.5) {
      turf = mix(vec3(0.12, 0.30, 0.32), vec3(0.42, 0.57, 0.36), smoothstep(0.24, 0.73, broad));
      color = mix(color, vec3(0.31, 0.32, 0.49), slope * 0.25);
    }
    color = mix(color, turf * (0.71 + diffuse * 0.44 + grit * 0.13), grass * 0.86);
    float snow = smoothstep(13.0, 24.0, vPosition.y + detail * 7.0 - slope * 15.0);
    vec3 snowTint = mix(vec3(0.82, 0.88, 0.91), mix(vec3(0.72, 0.68, 0.86), vec3(1.0, 0.82, 0.76), diffuse), uCoastalLight);
    color = mix(color, snowTint * (0.62 + diffuse * 0.4), snow);
  }
  float fog = 1.0 - exp(-distanceToEye * (0.0006 + 0.0048 * uAtmosphere));
  vec3 fogTint = uMaterial == 3.0 && uCoastalLight > 0.5 ? vec3(0.41, 0.50, 0.80) : uHaze;
  color = mix(color, fogTint, fog * (0.58 + 0.28 * uAtmosphere));
  color += (hash(floor(gl_FragCoord.xy)) - 0.5) * 0.018 * uCoastalLight;
  gl_FragColor = vec4(color, 1.0);
}
`;
