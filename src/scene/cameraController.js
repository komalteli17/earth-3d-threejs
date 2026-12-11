import * as THREE from 'three';

const HERO_POSITION = new THREE.Vector3(2.55, 1.15, 5.45);
const INTRO_START_POSITION = new THREE.Vector3(-4.2, 3.8, 12.8);

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuart(t) {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

/**
 * Manages the cinematic camera intro, smooth fly-to hub transitions,
 * and responsive OrbitControls handoff.
 */
export function createCameraController(camera, controls) {
  let activeTransition = null;
  let userInteracting = false;

  camera.position.copy(INTRO_START_POSITION);
  controls.target.set(0, 0, 0);
  controls.update();

  controls.addEventListener('start', () => {
    userInteracting = true;
    activeTransition = null; // Immediately yield to user drag/zoom
  });

  controls.addEventListener('end', () => {
    userInteracting = false;
  });

  function startTransition(toPosOrGetter, duration = 1.8, easing = easeInOutQuart) {
    activeTransition = {
      fromPos: camera.position.clone(),
      getTargetPos:
        typeof toPosOrGetter === 'function' ? toPosOrGetter : () => toPosOrGetter.clone(),
      elapsed: 0,
      duration,
      easing,
    };
  }

  return {
    playIntro() {
      camera.position.copy(INTRO_START_POSITION);
      startTransition(HERO_POSITION, 2.8, easeOutCubic);
    },
    flyToWorldPoint(worldPointOrGetter, distance = 4.35) {
      const resolvePoint =
        typeof worldPointOrGetter === 'function' ? worldPointOrGetter : () => worldPointOrGetter;
      startTransition(() => {
        const targetPos = resolvePoint().clone().normalize().multiplyScalar(distance);
        targetPos.y += 0.2;
        return targetPos;
      }, 1.35, easeInOutQuart);
    },
    resetView() {
      startTransition(HERO_POSITION, 1.4, easeInOutQuart);
    },
    isUserInteracting() {
      return userInteracting;
    },
    update(delta) {
      if (activeTransition) {
        activeTransition.elapsed += delta;
        const t = Math.min(1, activeTransition.elapsed / activeTransition.duration);
        const eased = activeTransition.easing(t);

        // Spherical-ish interpolation so camera glides cleanly around Earth instead of clipping through
        const targetPos = activeTransition.getTargetPos();
        const fromDir = activeTransition.fromPos.clone().normalize();
        const toDir = targetPos.clone().normalize();
        const fromLen = activeTransition.fromPos.length();
        const toLen = targetPos.length();

        const currentDir = fromDir.lerp(toDir, eased).normalize();
        const currentLen = THREE.MathUtils.lerp(fromLen, toLen, eased);
        camera.position.copy(currentDir.multiplyScalar(currentLen));

        if (t >= 1) {
          activeTransition = null;
        }
      }

      controls.update();
    },
  };
}
