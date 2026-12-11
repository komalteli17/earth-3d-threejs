import * as THREE from 'three';
import { createGlowSpriteTexture } from '../utils/textureLoader.js';

const orbitRingVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying float vAngle;

  void main() {
    vUv = uv;
    vAngle = atan(position.z, position.x);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const orbitRingFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform vec3 uColor;
  uniform float uOpacity;

  varying vec2 vUv;
  varying float vAngle;

  void main() {
    // Traveling energy pulse along ring circumference
    float sweep = 0.5 + 0.5 * sin(vAngle * 2.0 - uTime * uSpeed);
    float pulse = pow(sweep, 6.0);
    float fineDash = 0.72 + 0.28 * sin(vAngle * 48.0 + uTime * 0.4);

    vec3 col = uColor * (0.55 + 1.35 * pulse);
    float alpha = uOpacity * fineDash * (0.28 + 0.72 * pulse);

    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Builds a detailed multi-part 3D satellite (gold foil bus, twin solar wings, comms dish, beacon).
 */
function createSatelliteModel(accentColor = 0x38bdf8) {
  const sat = new THREE.Group();

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6b450,
    metalness: 0.85,
    roughness: 0.28,
  });
  const alloyMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.78,
    roughness: 0.3,
  });
  const solarMat = new THREE.MeshStandardMaterial({
    color: 0x103b73,
    emissive: 0x0a254d,
    emissiveIntensity: 0.65,
    metalness: 0.65,
    roughness: 0.22,
  });

  // Main octagonal/cylindrical thermal-foil bus
  const bus = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.085), goldMat);
  sat.add(bus);

  // Structural crossbar for solar wings
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.34, 8), alloyMat);
  boom.rotation.z = Math.PI / 2;
  sat.add(boom);

  // Twin solar wings with subtle frame
  const wingGeo = new THREE.BoxGeometry(0.115, 0.004, 0.052);
  const leftWing = new THREE.Mesh(wingGeo, solarMat);
  leftWing.position.set(-0.105, 0, 0);
  sat.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, solarMat);
  rightWing.position.set(0.105, 0, 0);
  sat.add(rightWing);

  // Earth-facing parabolic dish (+Z points toward Earth via lookAt)
  const dish = new THREE.Mesh(
    new THREE.ConeGeometry(0.026, 0.016, 16, 1, true),
    alloyMat
  );
  dish.rotation.x = -Math.PI / 2;
  dish.position.set(0, 0, 0.052);
  sat.add(dish);

  // Beacon light
  const beaconMat = new THREE.MeshBasicMaterial({ color: accentColor });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 8), beaconMat);
  beacon.position.set(0, 0.036, 0);
  sat.add(beacon);

  const glowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowSpriteTexture('rgba(255,255,255,1)', 'rgba(56,189,248,0.65)'),
      color: accentColor,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glowSprite.scale.set(0.085, 0.085, 1);
  beacon.add(glowSprite);

  return { sat, beacon, glowSprite };
}

/**
 * Builds a sleek 3D orbital spacecraft with delta wings, cockpit canopy, and ion thrusters.
 */
function createSpacecraftModel() {
  const craft = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.72,
    roughness: 0.26,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.8,
    roughness: 0.35,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.9,
    metalness: 0.9,
    roughness: 0.1,
  });

  // Main fuselage oriented along +Z forward
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 0.12, 12), hullMat);
  fuselage.rotation.x = Math.PI / 2;
  craft.add(fuselage);

  // Nose cone
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.052, 12), hullMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.086;
  craft.add(nose);

  // Cockpit canopy
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), canopyMat);
  canopy.scale.set(0.78, 0.6, 1.8);
  canopy.position.set(0, 0.013, 0.025);
  craft.add(canopy);

  // Swept delta wings (extruded or sculpted box blades)
  const wingGeo = new THREE.BoxGeometry(0.14, 0.004, 0.055);
  const wings = new THREE.Mesh(wingGeo, darkTrimMat);
  wings.position.set(0, -0.002, -0.018);
  craft.add(wings);

  // Twin angled tail fins
  const finGeo = new THREE.BoxGeometry(0.004, 0.032, 0.034);
  const leftFin = new THREE.Mesh(finGeo, hullMat);
  leftFin.position.set(-0.024, 0.014, -0.042);
  leftFin.rotation.z = 0.35;
  craft.add(leftFin);

  const rightFin = new THREE.Mesh(finGeo, hullMat);
  rightFin.position.set(0.024, 0.014, -0.042);
  rightFin.rotation.z = -0.35;
  craft.add(rightFin);

  // Twin ion thruster glow cones
  const thrusterMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const plumeGeo = new THREE.ConeGeometry(0.011, 0.065, 10);
  const leftPlume = new THREE.Mesh(plumeGeo, thrusterMat);
  leftPlume.rotation.x = -Math.PI / 2;
  leftPlume.position.set(-0.01, 0, -0.092);
  craft.add(leftPlume);

  const rightPlume = new THREE.Mesh(plumeGeo, thrusterMat);
  rightPlume.rotation.x = -Math.PI / 2;
  rightPlume.position.set(0.01, 0, -0.092);
  craft.add(rightPlume);

  const thrusterGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowSpriteTexture('rgba(224,247,255,1)', 'rgba(56,189,248,0.6)'),
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  thrusterGlow.scale.set(0.11, 0.11, 1);
  thrusterGlow.position.set(0, 0, -0.075);
  craft.add(thrusterGlow);

  return { craft, leftPlume, rightPlume, thrusterGlow };
}

/**
 * Creates the full orbital ring system, orbiting 3D satellites, and patrolling spacecraft.
 */
export function createOrbitalSystem(scene) {
  const orbitalGroup = new THREE.Group();
  scene.add(orbitalGroup);

  const ringConfigs = [
    {
      radius: 2.62,
      tiltX: THREE.MathUtils.degToRad(24),
      tiltZ: THREE.MathUtils.degToRad(-16),
      color: new THREE.Color(0x38bdf8),
      speed: 1.15,
      opacity: 0.72,
      satSpeed: 0.34,
      satPhase: 0.4,
      accent: 0x38bdf8,
    },
    {
      radius: 3.08,
      tiltX: THREE.MathUtils.degToRad(-38),
      tiltZ: THREE.MathUtils.degToRad(28),
      color: new THREE.Color(0x818cf8),
      speed: -0.9,
      opacity: 0.58,
      satSpeed: -0.24,
      satPhase: 2.6,
      accent: 0xa78bfa,
    },
    {
      radius: 3.55,
      tiltX: THREE.MathUtils.degToRad(62),
      tiltZ: THREE.MathUtils.degToRad(12),
      color: new THREE.Color(0x22d3ee),
      speed: 0.72,
      opacity: 0.46,
      satSpeed: 0.19,
      satPhase: 4.5,
      accent: 0x34d399,
    },
  ];

  const ringShaders = [];
  const satellites = [];

  ringConfigs.forEach((cfg, idx) => {
    const planeGroup = new THREE.Group();
    planeGroup.rotation.x = cfg.tiltX;
    planeGroup.rotation.z = cfg.tiltZ;
    orbitalGroup.add(planeGroup);

    // Thin glowing torus ring
    const ringGeo = new THREE.TorusGeometry(cfg.radius, 0.0045, 8, 180);
    ringGeo.rotateX(Math.PI / 2);

    const ringMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: cfg.speed },
        uColor: { value: cfg.color },
        uOpacity: { value: cfg.opacity },
      },
      vertexShader: orbitRingVertexShader,
      fragmentShader: orbitRingFragmentShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    planeGroup.add(ringMesh);
    ringShaders.push(ringMat);

    // Primary 3D satellite on this orbit
    const satObj = createSatelliteModel(cfg.accent);
    planeGroup.add(satObj.sat);
    satellites.push({
      ...satObj,
      radius: cfg.radius,
      speed: cfg.satSpeed,
      phase: cfg.satPhase,
      planeGroup,
    });

    // Add a second opposing satellite on the first ring for richer orbital traffic
    if (idx === 0) {
      const satObj2 = createSatelliteModel(0x34d399);
      planeGroup.add(satObj2.sat);
      satellites.push({
        ...satObj2,
        radius: cfg.radius,
        speed: cfg.satSpeed,
        phase: cfg.satPhase + Math.PI,
        planeGroup,
      });
    }
  });

  // Elliptical spacecraft patrol plane + trail
  const craftPlane = new THREE.Group();
  craftPlane.rotation.x = THREE.MathUtils.degToRad(-18);
  craftPlane.rotation.z = THREE.MathUtils.degToRad(-32);
  orbitalGroup.add(craftPlane);

  const spacecraft = createSpacecraftModel();
  craftPlane.add(spacecraft.craft);

  // Subtle glowing trail behind the spacecraft
  const trailCount = 42;
  const trailPositions = new Float32Array(trailCount * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  const trailMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const trailLine = new THREE.Line(trailGeo, trailMat);
  craftPlane.add(trailLine);

  const origin = new THREE.Vector3(0, 0, 0);

  function getCraftOrbitPoint(angle) {
    // Slightly elliptical orbit
    const rx = 2.86;
    const rz = 2.52;
    const yWave = Math.sin(angle * 2.0) * 0.14;
    return new THREE.Vector3(Math.cos(angle) * rx, yWave, Math.sin(angle) * rz);
  }

  return {
    orbitalGroup,
    setVisible(visible) {
      orbitalGroup.visible = visible;
    },
    update(elapsed) {
      for (const mat of ringShaders) {
        mat.uniforms.uTime.value = elapsed;
      }

      // Move & orient satellites toward Earth
      satellites.forEach((s, index) => {
        const angle = s.phase + elapsed * s.speed;
        s.sat.position.set(Math.cos(angle) * s.radius, 0, Math.sin(angle) * s.radius);
        s.sat.lookAt(origin);
        // Subtle navigation beacon blink
        const blink = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * 4.2 + index * 1.7), 3.0);
        s.glowSprite.opacity = blink;
      });

      // Move spacecraft & orient along velocity tangent
      const craftAngle = elapsed * 0.42;
      const pos = getCraftOrbitPoint(craftAngle);
      const nextPos = getCraftOrbitPoint(craftAngle + 0.04);
      spacecraft.craft.position.copy(pos);
      spacecraft.craft.lookAt(nextPos);
      // Slight banking roll into turns
      spacecraft.craft.rotateZ(Math.sin(craftAngle) * 0.28);

      // Flicker ion thruster plumes
      const thrustScale = 0.85 + 0.28 * Math.sin(elapsed * 28.0);
      spacecraft.leftPlume.scale.set(1, thrustScale, 1);
      spacecraft.rightPlume.scale.set(1, thrustScale, 1);
      spacecraft.thrusterGlow.material.opacity = 0.65 + 0.25 * Math.sin(elapsed * 22.0);

      // Update spacecraft trajectory trail
      const attr = trailGeo.attributes.position;
      for (let i = 0; i < trailCount; i++) {
        const tAngle = craftAngle - i * 0.022;
        const tp = getCraftOrbitPoint(tAngle);
        attr.setXYZ(i, tp.x, tp.y, tp.z);
      }
      attr.needsUpdate = true;
    },
  };
}
