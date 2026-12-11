import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/**
 * Initializes the core Three.js renderer, scene, camera, lighting, and controls.
 */
export function createScene(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02040a);

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 400);
  camera.position.set(0, 1.5, 11.5);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = false; // Earth uses analytical terminator + shadows in shader for 60fps performance

  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.045;
  controls.enablePan = false;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.75;
  controls.minDistance = 2.95;
  controls.maxDistance = 12.5;
  controls.autoRotate = false;

  // Primary directional sun light (aligned with Earth shader uSunDirection)
  const sunDirection = new THREE.Vector3(5.5, 2.2, 4.2).normalize();
  const sunLight = new THREE.DirectionalLight(0xfff6e8, 2.6);
  sunLight.position.copy(sunDirection).multiplyScalar(25);
  scene.add(sunLight);

  // Subtle cool space fill light for 3D satellites & spacecraft on the shadow side
  const hemiLight = new THREE.HemisphereLight(0x4b7bec, 0x0a1020, 0.45);
  scene.add(hemiLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.7);
  rimLight.position.set(-8, -3, -6);
  scene.add(rimLight);

  function handleResize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
  }

  window.addEventListener('resize', handleResize);

  return {
    scene,
    camera,
    renderer,
    controls,
    sunDirection,
    dispose() {
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
