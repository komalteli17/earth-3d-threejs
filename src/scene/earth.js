import * as THREE from 'three';

export const EARTH_RADIUS = 2.0;

const earthVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const earthFragmentShader = /* glsl */ `
  uniform sampler2D uDayTexture;
  uniform sampler2D uNightTexture;
  uniform sampler2D uNormalMap;
  uniform sampler2D uSpecularMap;
  uniform vec3 uSunDirection;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  // Screen-space tangent frame for normal mapping without precomputed tangents
  vec3 perturbNormalArb(vec3 surfPos, vec3 surfNorm, vec2 uv, vec3 mapN) {
    vec3 q0 = dFdx(surfPos);
    vec3 q1 = dFdy(surfPos);
    vec2 st0 = dFdx(uv);
    vec2 st1 = dFdy(uv);

    vec3 N = normalize(surfNorm);
    vec3 q1perp = cross(q1, N);
    vec3 q0perp = cross(N, q0);

    vec3 T = q1perp * st0.x + q0perp * st1.x;
    vec3 B = q1perp * st0.y + q0perp * st1.y;

    float det = max(dot(T, T), dot(B, B));
    float scale = (det == 0.0) ? 0.0 : inversesqrt(det);

    return normalize(T * (mapN.x * scale) + B * (mapN.y * scale) + N * mapN.z);
  }

  void main() {
    vec3 dayColor = texture2D(uDayTexture, vUv).rgb;
    vec3 nightLights = texture2D(uNightTexture, vUv).rgb;
    float specularMask = texture2D(uSpecularMap, vUv).r;

    vec3 rawNormal = texture2D(uNormalMap, vUv).xyz * 2.0 - 1.0;
    rawNormal.xy *= 0.65;
    vec3 geoNormal = normalize(vWorldNormal);
    vec3 normal = perturbNormalArb(vWorldPosition, geoNormal, vUv, rawNormal);

    vec3 sunDir = normalize(uSunDirection);
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);

    // Diffuse illumination using perturbed surface normal & soft terminator using geometric normal
    float geoSunDot = dot(geoNormal, sunDir);
    float surfSunDot = dot(normal, sunDir);

    float dayFactor = smoothstep(-0.14, 0.22, geoSunDot);
    float nightFactor = 1.0 - smoothstep(-0.24, 0.08, geoSunDot);

    // Realistic diffuse shading on lit hemisphere
    float diffuse = max(surfSunDot, 0.0);
    float litIntensity = 0.08 + 1.18 * pow(diffuse, 0.92);

    // Ocean specular reflection
    vec3 halfVec = normalize(sunDir + viewDir);
    float specAngle = max(dot(normal, halfVec), 0.0);
    float specular = pow(specAngle, 48.0) * specularMask * smoothstep(0.0, 0.2, geoSunDot) * 0.72;

    // Warm golden/amber twilight scatter along the terminator band
    float twilight = exp(-pow((geoSunDot + 0.03) / 0.11, 2.0));
    vec3 twilightTint = vec3(1.0, 0.44, 0.18) * twilight * 0.16;

    // Atmospheric Fresnel rim scattering on the Earth surface
    float fresnel = pow(1.0 - max(dot(geoNormal, viewDir), 0.0), 3.6);
    vec3 rimScatter = vec3(0.22, 0.62, 1.0) * fresnel * (0.28 + 0.72 * dayFactor) * 0.72;

    // Night-side base ambient + warm city lights
    vec3 nightAmbient = dayColor * vec3(0.03, 0.05, 0.10);
    vec3 cityGlow = nightLights * vec3(1.15, 0.88, 0.56) * 1.45 * nightFactor;

    vec3 dayLit = dayColor * litIntensity + vec3(0.85, 0.93, 1.0) * specular;
    vec3 finalColor = mix(nightAmbient, dayLit, dayFactor) + cityGlow + twilightTint + rimScatter;

    gl_FragColor = vec4(finalColor, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const cloudsVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const cloudsFragmentShader = /* glsl */ `
  uniform sampler2D uCloudsTexture;
  uniform vec3 uSunDirection;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vec4 cloudSample = texture2D(uCloudsTexture, vUv);
    float alpha = cloudSample.a;
    if (alpha < 0.02) discard;

    vec3 normal = normalize(vWorldNormal);
    vec3 sunDir = normalize(uSunDirection);
    float sunDot = dot(normal, sunDir);

    float dayLight = smoothstep(-0.18, 0.35, sunDot);
    float twilight = exp(-pow((sunDot + 0.02) / 0.13, 2.0));

    vec3 dayCloud = vec3(0.96, 0.98, 1.0);
    vec3 nightCloud = vec3(0.02, 0.04, 0.09);
    vec3 cloudColor = mix(nightCloud, dayCloud, dayLight);
    cloudColor += vec3(1.0, 0.55, 0.3) * twilight * 0.18;

    // Slightly lower opacity on the night side so city lights shine through cleanly
    float finalAlpha = alpha * mix(0.22, 0.76, dayLight);

    gl_FragColor = vec4(cloudColor, finalAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const atmosphereVertexShader = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const atmosphereFragmentShader = /* glsl */ `
  uniform vec3 uSunDirection;

  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vec3 normal = normalize(vWorldNormal);
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    vec3 sunDir = normalize(uSunDirection);

    // BackSide sphere: dot(normal, viewDir) is negative at edges/center, strongest near limb
    float rim = clamp(0.68 + dot(normal, viewDir), 0.0, 1.0);
    float intensity = pow(rim, 3.4);

    // Stronger atmospheric scatter on sunlit hemisphere, subtle blue corona on night limb
    float sunFacing = smoothstep(-0.35, 0.55, dot(-normal, sunDir));
    vec3 dayGlow = vec3(0.22, 0.64, 1.0);
    vec3 nightGlow = vec3(0.07, 0.20, 0.52);
    vec3 glowColor = mix(nightGlow, dayGlow, sunFacing);

    float alpha = intensity * mix(0.32, 0.95, sunFacing);
    gl_FragColor = vec4(glowColor * alpha * 1.35, alpha);
  }
`;

/**
 * Builds the realistic Earth globe, independent cloud sphere, and Fresnel atmosphere halo.
 */
export function createEarthSystem(textures, sunDirection) {
  const earthGroup = new THREE.Group();
  // Axial tilt (23.4°) for realistic presentation
  earthGroup.rotation.z = THREE.MathUtils.degToRad(14.5);

  const globePivot = new THREE.Group();
  earthGroup.add(globePivot);

  // 1. Earth Surface Sphere
  const surfaceGeo = new THREE.SphereGeometry(EARTH_RADIUS, 96, 96);
  const surfaceMat = new THREE.ShaderMaterial({
    uniforms: {
      uDayTexture: { value: textures.day },
      uNightTexture: { value: textures.night },
      uNormalMap: { value: textures.normal },
      uSpecularMap: { value: textures.specular },
      uSunDirection: { value: sunDirection.clone() },
    },
    vertexShader: earthVertexShader,
    fragmentShader: earthFragmentShader,
  });

  const surfaceMesh = new THREE.Mesh(surfaceGeo, surfaceMat);
  surfaceMesh.name = 'EarthSurface';
  globePivot.add(surfaceMesh);

  // 2. Animated Cloud Layer
  const cloudsGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.013, 80, 80);
  const cloudsMat = new THREE.ShaderMaterial({
    uniforms: {
      uCloudsTexture: { value: textures.clouds },
      uSunDirection: { value: sunDirection.clone() },
    },
    vertexShader: cloudsVertexShader,
    fragmentShader: cloudsFragmentShader,
    transparent: true,
    depthWrite: false,
  });

  const cloudsMesh = new THREE.Mesh(cloudsGeo, cloudsMat);
  cloudsMesh.name = 'EarthClouds';
  globePivot.add(cloudsMesh);

  // 3. Outer Fresnel Atmosphere Glow
  const atmosGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.135, 72, 72);
  const atmosMat = new THREE.ShaderMaterial({
    uniforms: {
      uSunDirection: { value: sunDirection.clone() },
    },
    vertexShader: atmosphereVertexShader,
    fragmentShader: atmosphereFragmentShader,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });

  const atmosphereMesh = new THREE.Mesh(atmosGeo, atmosMat);
  atmosphereMesh.name = 'EarthAtmosphere';
  earthGroup.add(atmosphereMesh);

  return {
    earthGroup,
    globePivot,
    surfaceMesh,
    cloudsMesh,
    atmosphereMesh,
    update(delta, autoRotate = true) {
      if (autoRotate) {
        globePivot.rotation.y += delta * 0.042;
      }
      // Clouds drift independently slightly faster than surface
      cloudsMesh.rotation.y += delta * 0.014;
    },
  };
}
