import * as THREE from 'three';
import './styles/main.css';
import { loadEarthTextures } from './utils/textureLoader.js';
import { createScene } from './scene/createScene.js';
import { createEarthSystem } from './scene/earth.js';
import { createSpaceEnvironment } from './scene/spaceEnvironment.js';
import { createOrbitalSystem } from './scene/orbitalSystem.js';
import { createGlobalNetwork } from './scene/globalNetwork.js';
import { createCameraController } from './scene/cameraController.js';
import { createHUD } from './ui/hud.js';

async function init() {
  const container = document.getElementById('webgl-container');
  const { scene, camera, renderer, controls, sunDirection } = createScene(container);

  // Space environment renders immediately behind the loader fade
  const spaceEnv = createSpaceEnvironment(scene);
  const orbitalSystem = createOrbitalSystem(scene);
  const cameraController = createCameraController(camera, controls);

  // Placeholder until Earth & network mount
  let earthSystem = null;
  let globalNetwork = null;
  let hud = null;

  let autoRotate = true;
  let hoveredHubIndex = -1;
  let pointerDownPos = { x: 0, y: 0 };

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(-99, -99);
  const projVec = new THREE.Vector3();
  const flyTargetVec = new THREE.Vector3();
  let projectedMarkers = [];

  // Temporarily initialize progress listener via DOM directly before HUD mounts
  const loaderBar = document.getElementById('loader-progress-bar');
  const loaderStatus = document.getElementById('loader-status');

  const textures = await loadEarthTextures((progress, label) => {
    const pct = Math.round(progress * 100);
    if (loaderBar) loaderBar.style.width = `${pct}%`;
    if (loaderStatus) {
      loaderStatus.textContent = `CALIBRATING PLANETARY LAYERS // ${label.toUpperCase()} (${pct}%)`;
    }
  });

  earthSystem = createEarthSystem(textures, sunDirection);
  scene.add(earthSystem.earthGroup);

  globalNetwork = createGlobalNetwork(earthSystem.globePivot);
  projectedMarkers = globalNetwork.hubs.map((hub, index) => ({
    index,
    hub,
    sx: 0,
    sy: 0,
    centerDist: 0,
    visible: false,
  }));

  function focusHub(index) {
    const hub = globalNetwork.hubs[index];
    if (!hub) return;
    globalNetwork.setSelected(index);
    hud.setSelectedHub(index);
    cameraController.flyToWorldPoint(
      () => globalNetwork.getHubWorldPosition(index, flyTargetVec),
      hub.focusDistance ?? 4.25
    );
  }

  hud = createHUD({
    hubs: globalNetwork.hubs,
    onToggleAutoRotate: (enabled) => {
      autoRotate = enabled;
    },
    onToggleNetwork: (enabled) => {
      globalNetwork.setVisible(enabled);
      if (!enabled) {
        hoveredHubIndex = -1;
        globalNetwork.setHovered(-1);
        hud.updateTooltip(null, 0, 0, false);
        hud.updateLabels(projectedMarkers, -1, false);
      }
    },
    onToggleOrbits: (enabled) => {
      orbitalSystem.setVisible(enabled);
    },
    onResetCamera: () => {
      globalNetwork.setSelected(-1);
      cameraController.resetView();
    },
    onSelectHub: (index) => {
      focusHub(index);
    },
    onClearSelection: () => {
      globalNetwork.setSelected(-1);
    },
  });

  // Pointer interactions for marker hover and click-to-focus
  const domEl = renderer.domElement;

  domEl.addEventListener('pointermove', (e) => {
    const rect = domEl.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  });

  domEl.addEventListener('pointerleave', () => {
    pointer.set(-99, -99);
    hoveredHubIndex = -1;
    globalNetwork?.setHovered(-1);
    container.classList.remove('is-hovering-marker');
    hud?.updateTooltip(null, 0, 0, false);
  });

  domEl.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  });

  domEl.addEventListener('pointerup', (e) => {
    const dx = e.clientX - pointerDownPos.x;
    const dy = e.clientY - pointerDownPos.y;
    if (Math.hypot(dx, dy) >= 6 || !globalNetwork || !globalNetwork.networkGroup.visible) return;

    let targetIndex = hoveredHubIndex;
    if (targetIndex === -1) {
      const rect = domEl.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(globalNetwork.hitTargets, false);
      targetIndex = globalNetwork.pickFrontFacingMarker(hits, camera);
    }

    if (targetIndex !== -1) {
      focusHub(targetIndex);
    }
  });

  // Pre-render one frame so shaders compile before fading out the loading screen
  renderer.render(scene, camera);
  hud.hideLoader();
  cameraController.playIntro();

  const clock = new THREE.Clock();
  let telemetryTimer = 0;

  function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    cameraController.update(delta);
    spaceEnv.update(elapsed, delta);
    orbitalSystem.update(elapsed);

    if (earthSystem) {
      const shouldRotate = autoRotate && hoveredHubIndex === -1 && !cameraController.isUserInteracting();
      earthSystem.update(delta, shouldRotate);
    }

    if (globalNetwork) {
      globalNetwork.update(elapsed, delta);

      const networkVisible = globalNetwork.networkGroup.visible;

      // Raycast against network markers when layer is visible
      if (networkVisible && pointer.x > -2) {
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(globalNetwork.hitTargets, false);
        const foundIndex = globalNetwork.pickFrontFacingMarker(hits, camera);

        hoveredHubIndex = foundIndex;
        globalNetwork.setHovered(foundIndex);
        container.classList.toggle('is-hovering-marker', foundIndex !== -1);

        if (foundIndex !== -1) {
          const worldPos = globalNetwork.getHubWorldPosition(foundIndex, projVec);
          worldPos.project(camera);
          const sx = (worldPos.x * 0.5 + 0.5) * window.innerWidth;
          const sy = (-worldPos.y * 0.5 + 0.5) * window.innerHeight;
          hud.updateTooltip(globalNetwork.hubs[foundIndex], sx, sy, true);
        } else {
          hud.updateTooltip(null, 0, 0, false);
        }
      }

      // Project front-facing markers for non-overlapping labels as Earth rotates
      if (hud) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        for (let i = 0; i < projectedMarkers.length; i++) {
          const item = projectedMarkers[i];
          if (!networkVisible || !globalNetwork.isMarkerFacingCamera(i, camera)) {
            item.visible = false;
            continue;
          }
          globalNetwork.getHubWorldPosition(i, projVec);
          projVec.project(camera);
          if (projVec.z > 1) {
            item.visible = false;
            continue;
          }
          item.sx = (projVec.x * 0.5 + 0.5) * vw;
          item.sy = (-projVec.y * 0.5 + 0.5) * vh;
          item.centerDist = Math.hypot(projVec.x, projVec.y);
          item.visible = true;
        }
        hud.updateLabels(projectedMarkers, hoveredHubIndex, networkVisible);
      }
    }

    telemetryTimer += delta;
    if (telemetryTimer >= 0.12 && earthSystem && hud) {
      telemetryTimer = 0;
      hud.updateTelemetry(camera, earthSystem.globePivot);
    }

    renderer.render(scene, camera);
  }

  animate();
}

init().catch((err) => {
  console.error('[ThreeJS-Earth] Initialization error:', err);
  const statusEl = document.getElementById('loader-status');
  if (statusEl) {
    statusEl.textContent = 'RENDER INITIALIZATION ERROR — CHECK CONSOLE';
  }
});
