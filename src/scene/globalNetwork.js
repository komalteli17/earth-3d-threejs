import * as THREE from 'three';
import { EARTH_RADIUS } from './earth.js';
import { createGreatCircleCurve, latLonToVector3 } from '../utils/math.js';
import { createGlowSpriteTexture } from '../utils/textureLoader.js';

export const GLOBAL_HUBS = [
  {
    id: 'india',
    name: 'India',
    country: 'India',
    displayName: 'India (National Hub)',
    code: 'IND-00',
    role: 'Subcontinent Core Mesh',
    lat: 20.59,
    lon: 78.96,
    latency: '9 ms',
    isCountry: true,
    focusDistance: 3.72,
  },
  {
    id: 'del',
    name: 'New Delhi',
    country: 'India',
    code: 'DEL-01',
    role: 'National Capital Gateway',
    lat: 28.61,
    lon: 77.21,
    latency: '11 ms',
    focusDistance: 3.55,
  },
  {
    id: 'bom',
    name: 'Mumbai',
    country: 'India',
    code: 'BOM-02',
    role: 'Subsea Cable & FinTech',
    lat: 19.08,
    lon: 72.88,
    latency: '10 ms',
    focusDistance: 3.55,
  },
  {
    id: 'pnq',
    name: 'Pune',
    country: 'India',
    code: 'PNQ-03',
    role: 'Cloud & Deep-Tech Hub',
    lat: 18.52,
    lon: 73.86,
    latency: '12 ms',
    focusDistance: 3.55,
  },
  {
    id: 'blr',
    name: 'Bengaluru',
    country: 'India',
    code: 'BLR-09',
    role: 'Developer & Space Nexus',
    lat: 12.97,
    lon: 77.59,
    latency: '11 ms',
    focusDistance: 3.55,
  },
  {
    id: 'hyd',
    name: 'Hyderabad',
    country: 'India',
    code: 'HYD-04',
    role: 'AI & Hyperscale Region',
    lat: 17.39,
    lon: 78.49,
    latency: '12 ms',
    focusDistance: 3.55,
  },
  {
    id: 'maa',
    name: 'Chennai',
    country: 'India',
    code: 'MAA-05',
    role: 'Bay of Bengal Landing',
    lat: 13.08,
    lon: 80.27,
    latency: '13 ms',
    focusDistance: 3.55,
  },
  {
    id: 'ccu',
    name: 'Kolkata',
    country: 'India',
    code: 'CCU-06',
    role: 'Eastern Corridor Relay',
    lat: 22.57,
    lon: 88.36,
    latency: '14 ms',
    focusDistance: 3.55,
  },
  {
    id: 'sf',
    name: 'San Francisco',
    country: 'United States',
    code: 'SFO-01',
    role: 'AI Compute Core',
    lat: 37.77,
    lon: -122.42,
    latency: '14 ms',
    focusDistance: 4.25,
  },
  {
    id: 'ny',
    name: 'New York',
    country: 'United States',
    code: 'NYC-04',
    role: 'Global Mesh Edge',
    lat: 40.71,
    lon: -74.01,
    latency: '11 ms',
    focusDistance: 4.25,
  },
  {
    id: 'lon',
    name: 'London',
    country: 'United Kingdom',
    code: 'LHR-02',
    role: 'Quantum Relay',
    lat: 51.51,
    lon: -0.13,
    latency: '16 ms',
    focusDistance: 4.25,
  },
  {
    id: 'zrh',
    name: 'Zurich',
    country: 'Switzerland',
    code: 'ZRH-07',
    role: 'Orbital Telemetry',
    lat: 47.37,
    lon: 8.54,
    latency: '18 ms',
    focusDistance: 4.25,
  },
  {
    id: 'dxb',
    name: 'Dubai',
    country: 'UAE',
    code: 'DXB-03',
    role: 'MENA Uplink',
    lat: 25.20,
    lon: 55.27,
    latency: '22 ms',
    focusDistance: 4.25,
  },
  {
    id: 'sgp',
    name: 'Singapore',
    country: 'Singapore',
    code: 'SIN-05',
    role: 'APAC Backbone',
    lat: 1.35,
    lon: 103.82,
    latency: '13 ms',
    focusDistance: 4.25,
  },
  {
    id: 'tyo',
    name: 'Tokyo',
    country: 'Japan',
    code: 'HND-08',
    role: 'Robotics Gateway',
    lat: 35.68,
    lon: 139.69,
    latency: '12 ms',
    focusDistance: 4.25,
  },
  {
    id: 'syd',
    name: 'Sydney',
    country: 'Australia',
    code: 'SYD-06',
    role: 'Deep Space Dish',
    lat: -33.87,
    lon: 151.21,
    latency: '24 ms',
    focusDistance: 4.25,
  },
  {
    id: 'gru',
    name: 'São Paulo',
    country: 'Brazil',
    code: 'GRU-10',
    role: 'LatAm Relay',
    lat: -23.55,
    lon: -46.63,
    latency: '27 ms',
    focusDistance: 4.25,
  },
];

const ROUTE_PAIRS = [
  // India Domestic & National Hub Mesh
  ['india', 'del'],
  ['india', 'bom'],
  ['india', 'blr'],
  ['india', 'hyd'],
  ['india', 'maa'],
  ['india', 'ccu'],
  ['bom', 'pnq'],
  ['pnq', 'blr'],
  ['del', 'ccu'],
  ['hyd', 'maa'],

  // Indian Cities to International Locations
  ['bom', 'dxb'],
  ['bom', 'lon'],
  ['del', 'lon'],
  ['del', 'zrh'],
  ['blr', 'sf'],
  ['blr', 'sgp'],
  ['hyd', 'ny'],
  ['hyd', 'dxb'],
  ['maa', 'sgp'],
  ['maa', 'syd'],
  ['pnq', 'zrh'],
  ['ccu', 'tyo'],
  ['india', 'sgp'],
  ['india', 'lon'],

  // Existing International Backbone
  ['sf', 'ny'],
  ['sf', 'tyo'],
  ['ny', 'lon'],
  ['ny', 'gru'],
  ['lon', 'zrh'],
  ['lon', 'dxb'],
  ['sgp', 'tyo'],
  ['sgp', 'syd'],
  ['tyo', 'syd'],
  ['gru', 'lon'],
];

const arcVertexShader = /* glsl */ `
  attribute float aProgress;
  varying float vProgress;

  void main() {
    vProgress = aProgress;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const arcFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uOffset;
  uniform vec3 uColorStart;
  uniform vec3 uColorEnd;

  varying float vProgress;

  void main() {
    float wave = fract(vProgress - uTime * 0.28 + uOffset);
    float pulse = smoothstep(0.0, 0.14, wave) * (1.0 - smoothstep(0.14, 0.36, wave));

    vec3 baseCol = mix(uColorStart, uColorEnd, vProgress);
    vec3 finalCol = baseCol * (0.45 + 1.45 * pulse);
    float alpha = 0.22 + 0.65 * pulse;

    gl_FragColor = vec4(finalCol, alpha);
  }
`;

const indiaGlowVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const indiaGlowFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uBoost;
  varying vec2 vUv;

  void main() {
    // Centered in patch UV (India roughly tapers southward in latitude)
    vec2 p = (vUv - vec2(0.47, 0.50)) * vec2(1.45, 1.15);
    float taper = mix(1.22, 0.85, clamp(vUv.y, 0.0, 1.0));
    p.x *= taper;

    float d = length(p);
    float coreGlow = exp(-d * d * 7.2);
    float ringDist = abs(d - 0.36);
    float scanRing = exp(-ringDist * ringDist * 220.0) * (0.55 + 0.45 * sin(uTime * 1.8));

    float pulse = 0.82 + 0.18 * sin(uTime * 1.6);
    vec3 glowColor = mix(vec3(0.08, 0.55, 0.98), vec3(0.22, 0.88, 1.0), coreGlow);

    float alpha = (coreGlow * 0.32 * pulse + scanRing * 0.24) * (1.0 + uBoost * 0.65);
    alpha *= smoothstep(0.62, 0.28, d);

    if (alpha < 0.004) discard;
    gl_FragColor = vec4(glowColor, alpha);
  }
`;

/**
 * Builds a conformal curved spherical patch over India to provide a subtle,
 * luminous regional highlight that rotates seamlessly with Earth.
 */
function createIndiaHighlight(radius) {
  const latMin = 6.0;
  const latMax = 36.5;
  const lonMin = 66.5;
  const lonMax = 98.5;
  const segs = 24;

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= segs; iy++) {
    const v = iy / segs;
    const lat = latMin + v * (latMax - latMin);
    for (let ix = 0; ix <= segs; ix++) {
      const u = ix / segs;
      const lon = lonMin + u * (lonMax - lonMin);
      const pt = latLonToVector3(lat, lon, radius);
      positions.push(pt.x, pt.y, pt.z);
      uvs.push(u, v);
    }
  }

  for (let iy = 0; iy < segs; iy++) {
    for (let ix = 0; ix < segs; ix++) {
      const a = iy * (segs + 1) + ix;
      const b = a + 1;
      const c = a + (segs + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 0 },
    },
    vertexShader: indiaGlowVertexShader,
    fragmentShader: indiaGlowFragmentShader,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'IndiaRegionalHighlight';
  return { mesh, mat };
}

/**
 * Creates glowing location markers, India regional highlight, curved great-circle
 * network routes, animated data packets, and raycasting hover/selection support.
 */
export function createGlobalNetwork(globePivot) {
  const networkGroup = new THREE.Group();
  networkGroup.name = 'GlobalNetwork';
  globePivot.add(networkGroup);

  const hubMap = new Map();
  const markerObjects = [];
  const hitTargets = [];

  const surfaceRadius = EARTH_RADIUS * 1.015;
  const glowTex = createGlowSpriteTexture('rgba(255,255,255,1)', 'rgba(34,211,238,0.65)');

  // 0. Subtle glowing highlight over India
  const indiaHighlight = createIndiaHighlight(EARTH_RADIUS * 1.007);
  networkGroup.add(indiaHighlight.mesh);

  // 1. Location Markers
  GLOBAL_HUBS.forEach((hub, idx) => {
    const pos = latLonToVector3(hub.lat, hub.lon, surfaceRadius);
    const normal = pos.clone().normalize();
    const isCountry = Boolean(hub.isCountry);
    const isIndiaCity = hub.country === 'India' && !isCountry;

    const markerGroup = new THREE.Group();
    markerGroup.position.copy(pos);
    // Align local +Z along the outward surface normal
    markerGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    networkGroup.add(markerGroup);

    // Distinct proportions: country hub stands out, Indian cities stay crisp without crowding
    const coreRadius = isCountry ? 0.026 : isIndiaCity ? 0.0155 : 0.02;
    const baseColor = isCountry ? 0x67e8f9 : 0x38bdf8;
    const coreMat = new THREE.MeshBasicMaterial({ color: baseColor });
    const core = new THREE.Mesh(new THREE.SphereGeometry(coreRadius, 12, 12), coreMat);
    markerGroup.add(core);

    // Expanding surface pulse ring
    const ringInner = isCountry ? 0.038 : isIndiaCity ? 0.02 : 0.026;
    const ringOuter = isCountry ? 0.054 : isIndiaCity ? 0.03 : 0.038;
    const ringGeo = new THREE.RingGeometry(ringInner, ringOuter, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: isCountry ? 0x38bdf8 : 0x22d3ee,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pulseRing = new THREE.Mesh(ringGeo, ringMat);
    pulseRing.position.z = 0.002;
    markerGroup.add(pulseRing);

    // Extra static outer halo ring for India country-level marker
    let countryOuterRing = null;
    if (isCountry) {
      const outerGeo = new THREE.RingGeometry(0.088, 0.098, 36);
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      countryOuterRing = new THREE.Mesh(outerGeo, outerMat);
      countryOuterRing.position.z = 0.003;
      markerGroup.add(countryOuterRing);
    }

    // Subtle vertical beacon beam
    const beamLen = isCountry ? 0.15 : isIndiaCity ? 0.082 : 0.105;
    const beamGeo = new THREE.CylinderGeometry(0.002, isCountry ? 0.007 : 0.0045, beamLen, 8);
    beamGeo.rotateX(Math.PI / 2);
    const beamMat = new THREE.MeshBasicMaterial({
      color: baseColor,
      transparent: true,
      opacity: isCountry ? 0.62 : 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.z = beamLen * 0.5;
    markerGroup.add(beam);

    // Halo sprite
    const baseHaloScale = isCountry ? 0.16 : isIndiaCity ? 0.085 : 0.105;
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: baseColor,
        transparent: true,
        opacity: isCountry ? 0.85 : 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.scale.set(baseHaloScale, baseHaloScale, 1);
    markerGroup.add(halo);

    // Compact hit-sphere so adjacent Indian cities (Mumbai/Pune) can be selected individually
    const hitRadius = isCountry ? 0.052 : isIndiaCity ? 0.036 : 0.065;
    const hitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(hitRadius, 8, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.userData = { hub, markerIndex: idx };
    markerGroup.add(hitMesh);
    hitTargets.push(hitMesh);

    const record = {
      hub,
      baseColor,
      baseHaloScale,
      markerGroup,
      core,
      pulseRing,
      countryOuterRing,
      beam,
      halo,
      phase: idx * 0.55,
      hoverMix: 0,
      worldPos: new THREE.Vector3(),
    };
    markerObjects.push(record);
    hubMap.set(hub.id, { ...hub, position: pos, normal });
  });

  // 2. Curved Great-Circle Connection Lines & Data Packets
  const arcMaterials = [];
  const routes = [];

  ROUTE_PAIRS.forEach(([fromId, toId], idx) => {
    const startHub = hubMap.get(fromId);
    const endHub = hubMap.get(toId);
    if (!startHub || !endHub) return;

    const isDomesticIndia = startHub.country === 'India' && endHub.country === 'India';
    const curve = createGreatCircleCurve(
      startHub.position,
      endHub.position,
      surfaceRadius,
      isDomesticIndia ? 0.24 : 0.34
    );
    const segments = 64;
    const points = curve.getPoints(segments);

    const positions = new Float32Array((segments + 1) * 3);
    const progress = new Float32Array(segments + 1);
    for (let i = 0; i <= segments; i++) {
      positions[i * 3] = points[i].x;
      positions[i * 3 + 1] = points[i].y;
      positions[i * 3 + 2] = points[i].z;
      progress[i] = i / segments;
    }

    const arcGeo = new THREE.BufferGeometry();
    arcGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    arcGeo.setAttribute('aProgress', new THREE.BufferAttribute(progress, 1));

    const arcMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOffset: { value: idx * 0.23 },
        uColorStart: { value: new THREE.Color(isDomesticIndia ? 0x38bdf8 : 0x22d3ee) },
        uColorEnd: { value: new THREE.Color(isDomesticIndia ? 0x67e8f9 : 0x818cf8) },
      },
      vertexShader: arcVertexShader,
      fragmentShader: arcFragmentShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const arcLine = new THREE.Line(arcGeo, arcMat);
    networkGroup.add(arcLine);
    arcMaterials.push(arcMat);

    const packetsPerRoute = isDomesticIndia ? 1 : 2;
    for (let p = 0; p < packetsPerRoute; p++) {
      routes.push({
        curve,
        speed: (isDomesticIndia ? 0.26 : 0.19) + (idx % 4) * 0.04,
        offset: idx * 0.17 + p * 0.5,
      });
    }
  });

  // Render all moving data packets efficiently in a single Points draw call
  const packetPositions = new Float32Array(routes.length * 3);
  const packetColors = new Float32Array(routes.length * 3);
  const c1 = new THREE.Color(0x7dd3fc);
  const c2 = new THREE.Color(0xc4b5fd);

  routes.forEach((_, i) => {
    const c = i % 2 === 0 ? c1 : c2;
    packetColors[i * 3] = c.r;
    packetColors[i * 3 + 1] = c.g;
    packetColors[i * 3 + 2] = c.b;
  });

  const packetGeo = new THREE.BufferGeometry();
  packetGeo.setAttribute('position', new THREE.BufferAttribute(packetPositions, 3));
  packetGeo.setAttribute('color', new THREE.BufferAttribute(packetColors, 3));

  const packetMat = new THREE.PointsMaterial({
    size: 0.068,
    map: createGlowSpriteTexture('rgba(255,255,255,1)', 'rgba(125,211,252,0.75)'),
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const packetPoints = new THREE.Points(packetGeo, packetMat);
  networkGroup.add(packetPoints);

  let hoveredIndex = -1;
  let selectedIndex = -1;
  const tempVec = new THREE.Vector3();
  const hitCenterVec = new THREE.Vector3();

  return {
    networkGroup,
    hitTargets,
    hubs: GLOBAL_HUBS,
    setVisible(visible) {
      networkGroup.visible = visible;
    },
    setHovered(index) {
      hoveredIndex = index;
    },
    setSelected(index) {
      selectedIndex = index;
    },
    getHubWorldPosition(index, target = new THREE.Vector3()) {
      const m = markerObjects[index];
      if (!m) return target;
      return m.markerGroup.getWorldPosition(target);
    },
    pickFrontFacingMarker(hits, camera) {
      let bestIndex = -1;
      let bestScore = Infinity;

      for (const hit of hits) {
        const idx = hit.object.userData.markerIndex;
        const m = markerObjects[idx];
        if (!m) continue;

        m.markerGroup.getWorldPosition(hitCenterVec);
        const camDir = camera.position.clone().sub(hitCenterVec).normalize();
        const surfNorm = hitCenterVec.clone().normalize();
        if (surfNorm.dot(camDir) <= 0.05) continue;

        const centerDist = hit.point.distanceTo(hitCenterVec);
        const priorityBias = m.hub.isCountry ? 0.008 : 0;
        const score = centerDist + priorityBias;
        if (score < bestScore) {
          bestScore = score;
          bestIndex = idx;
        }
      }

      return bestIndex;
    },
    isMarkerFacingCamera(index, camera) {
      const m = markerObjects[index];
      if (!m) return false;
      m.markerGroup.getWorldPosition(tempVec);
      const camDir = camera.position.clone().sub(tempVec).normalize();
      const surfNorm = tempVec.clone().normalize();
      return surfNorm.dot(camDir) > 0.06;
    },
    update(elapsed, delta) {
      indiaHighlight.mat.uniforms.uTime.value = elapsed;
      const indiaFocused =
        selectedIndex !== -1 && markerObjects[selectedIndex]?.hub?.country === 'India';
      const targetBoost = indiaFocused ? 1.0 : 0.0;
      indiaHighlight.mat.uniforms.uBoost.value +=
        (targetBoost - indiaHighlight.mat.uniforms.uBoost.value) * Math.min(1, delta * 5);

      for (const mat of arcMaterials) {
        mat.uniforms.uTime.value = elapsed;
      }

      // Animate data packets along curves
      const posAttr = packetGeo.attributes.position;
      for (let i = 0; i < routes.length; i++) {
        const r = routes[i];
        const t = (elapsed * r.speed + r.offset) % 1;
        r.curve.getPointAt(t, tempVec);
        posAttr.setXYZ(i, tempVec.x, tempVec.y, tempVec.z);
      }
      posAttr.needsUpdate = true;

      // Animate marker rings & hover/selection emphasis
      markerObjects.forEach((m, idx) => {
        const isHighlighted = idx === hoveredIndex || idx === selectedIndex;
        const targetMix = isHighlighted ? 1 : 0;
        m.hoverMix += (targetMix - m.hoverMix) * Math.min(1, delta * 10);

        const wave = (elapsed * 0.85 + m.phase) % 1;
        const ringScale = 1 + wave * (1.2 + m.hoverMix * 0.7);
        m.pulseRing.scale.setScalar(ringScale);
        m.pulseRing.material.opacity = (1 - wave) * (0.65 + m.hoverMix * 0.35);

        if (m.countryOuterRing) {
          m.countryOuterRing.material.opacity = 0.38 + 0.16 * Math.sin(elapsed * 2.0) + m.hoverMix * 0.25;
        }

        const coreScale = 1 + m.hoverMix * 0.65;
        m.core.scale.setScalar(coreScale);
        m.core.material.color.setHex(isHighlighted ? 0xfef08a : m.baseColor);

        m.beam.scale.z = 1 + m.hoverMix * 0.75;
        m.beam.material.opacity = (m.hub.isCountry ? 0.6 : 0.4) + m.hoverMix * 0.4;
        m.halo.scale.setScalar(m.baseHaloScale + m.hoverMix * 0.08);
      });
    },
  };
}
