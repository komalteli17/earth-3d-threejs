import * as THREE from 'three';
import { createGlowSpriteTexture } from '../utils/textureLoader.js';

const starVertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vColor = aColor;
    float twinkle = 0.65 + 0.35 * sin(uTime * 1.6 + aPhase);
    vTwinkle = twinkle;

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (140.0 / -mvPosition.z) * (0.85 + 0.25 * twinkle);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const starFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;

    float core = smoothstep(0.5, 0.05, dist);
    float alpha = pow(core, 1.8) * vTwinkle;
    gl_FragColor = vec4(vColor, alpha);
  }
`;

const nebulaVertexShader = /* glsl */ `
  varying vec3 vDir;

  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const nebulaFragmentShader = /* glsl */ `
  uniform float uTime;
  varying vec3 vDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(
        mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
        mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x),
        f.y
      ),
      mix(
        mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
        mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x),
        f.y
      ),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.05;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 p = vDir * 2.6 + vec3(uTime * 0.005, -uTime * 0.003, 0.0);
    float n1 = fbm(p);
    float n2 = fbm(p * 1.7 + vec3(3.1, 1.4, 2.7));

    // Galactic band mask
    float band = exp(-pow((vDir.y + vDir.x * 0.35) * 2.1, 2.0));

    vec3 deepSpace = vec3(0.008, 0.015, 0.036);
    vec3 blueNebula = vec3(0.04, 0.18, 0.45) * smoothstep(0.35, 0.85, n1);
    vec3 purpleNebula = vec3(0.22, 0.07, 0.38) * smoothstep(0.42, 0.88, n2);
    vec3 cyanAccent = vec3(0.05, 0.35, 0.52) * smoothstep(0.58, 0.92, n1 * n2 * 2.1);

    vec3 color = deepSpace + (blueNebula + purpleNebula + cyanAccent) * (0.45 + 0.65 * band) * 0.65;
    gl_FragColor = vec4(color, 1.0);
  }
`;

/**
 * Creates deep space environment: procedural blue/purple nebula sky sphere,
 * multi-colored animated starfield, and floating cosmic dust particles.
 */
export function createSpaceEnvironment(scene) {
  const spaceGroup = new THREE.Group();
  scene.add(spaceGroup);

  // 1. Deep-space procedural nebula dome
  const nebulaGeo = new THREE.SphereGeometry(140, 48, 32);
  const nebulaMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: nebulaVertexShader,
    fragmentShader: nebulaFragmentShader,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const nebulaMesh = new THREE.Mesh(nebulaGeo, nebulaMat);
  spaceGroup.add(nebulaMesh);

  // 2. Animated Starfield (4,000 stars)
  const starCount = 4000;
  const starPositions = new Float32Array(starCount * 3);
  const starSizes = new Float32Array(starCount);
  const starPhases = new Float32Array(starCount);
  const starColors = new Float32Array(starCount * 3);

  const palette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xcce6ff),
    new THREE.Color(0x9ec5ff),
    new THREE.Color(0xd8c8ff),
    new THREE.Color(0xffe8cc),
  ];

  for (let i = 0; i < starCount; i++) {
    const r = 45 + Math.random() * 85;
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);

    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    starPositions[i * 3 + 2] = r * Math.cos(phi);

    starSizes[i] = 0.7 + Math.pow(Math.random(), 3) * 2.8;
    starPhases[i] = Math.random() * Math.PI * 2;

    const c = palette[Math.floor(Math.random() * palette.length)];
    starColors[i * 3] = c.r;
    starColors[i * 3 + 1] = c.g;
    starColors[i * 3 + 2] = c.b;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(starColors, 3));

  const starMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: starVertexShader,
    fragmentShader: starFragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const starField = new THREE.Points(starGeo, starMat);
  spaceGroup.add(starField);

  // 3. Floating glowing dust & micro-particles around orbital volume
  const dustCount = 260;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustColors = new Float32Array(dustCount * 3);

  for (let i = 0; i < dustCount; i++) {
    const radius = 3.1 + Math.random() * 6.5;
    const theta = Math.random() * Math.PI * 2;
    const y = (Math.random() - 0.5) * 5.2;

    dustPositions[i * 3] = Math.cos(theta) * radius;
    dustPositions[i * 3 + 1] = y;
    dustPositions[i * 3 + 2] = Math.sin(theta) * radius;

    const tint = Math.random() > 0.4 ? new THREE.Color(0x56ccf2) : new THREE.Color(0xa78bfa);
    dustColors[i * 3] = tint.r;
    dustColors[i * 3 + 1] = tint.g;
    dustColors[i * 3 + 2] = tint.b;
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));

  const dustMat = new THREE.PointsMaterial({
    size: 0.085,
    map: createGlowSpriteTexture('rgba(255,255,255,0.95)', 'rgba(110,190,255,0.45)'),
    vertexColors: true,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const dustPoints = new THREE.Points(dustGeo, dustMat);
  spaceGroup.add(dustPoints);

  return {
    spaceGroup,
    update(elapsed, delta) {
      starMat.uniforms.uTime.value = elapsed;
      nebulaMat.uniforms.uTime.value = elapsed;
      starField.rotation.y += delta * 0.004;
      dustPoints.rotation.y -= delta * 0.018;
      dustPoints.position.y = Math.sin(elapsed * 0.35) * 0.08;
    },
  };
}
