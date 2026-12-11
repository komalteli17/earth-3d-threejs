import { EARTH_RADIUS } from '../scene/earth.js';
import { formatCoord, vector3ToLatLon } from '../utils/math.js';

/**
 * Manages the futuristic HUD, loading screen, live telemetry readout,
 * hub tooltip, hub selector dock, and presentation/fullscreen modes.
 */
export function createHUD({
  hubs,
  onToggleAutoRotate,
  onToggleNetwork,
  onToggleOrbits,
  onResetCamera,
  onSelectHub,
  onClearSelection,
}) {
  const loaderEl = document.getElementById('loading-screen');
  const loaderBar = document.getElementById('loader-progress-bar');
  const loaderStatus = document.getElementById('loader-status');

  const latEl = document.getElementById('telemetry-lat');
  const lonEl = document.getElementById('telemetry-lon');
  const altEl = document.getElementById('telemetry-alt');
  const utcEl = document.getElementById('telemetry-utc');
  const nodesEl = document.getElementById('telemetry-nodes');
  if (nodesEl) {
    nodesEl.textContent = `${hubs.length} NODES LIVE`;
  }

  const tooltipEl = document.getElementById('marker-tooltip');
  const tooltipTitle = document.getElementById('tooltip-title');
  const tooltipCountry = document.getElementById('tooltip-country');
  const tooltipCode = document.getElementById('tooltip-code');
  const tooltipRole = document.getElementById('tooltip-role');
  const tooltipCoords = document.getElementById('tooltip-coords');
  const tooltipLatency = document.getElementById('tooltip-latency');

  const selectedCallout = document.getElementById('selected-callout');
  const selectedCountry = document.getElementById('selected-country');
  const selectedCity = document.getElementById('selected-city');
  const selectedRole = document.getElementById('selected-role');
  const selectedCode = document.getElementById('selected-code');
  const selectedCoords = document.getElementById('selected-coords');
  const selectedLatency = document.getElementById('selected-latency');
  const selectedClose = document.getElementById('selected-close');

  const labelsLayer = document.getElementById('marker-labels-layer');

  const hubDock = document.getElementById('hub-dock');
  const hubDockScroll = document.getElementById('hub-dock-scroll');
  const hubCountEl = document.getElementById('hub-count');
  const btnDockPrev = document.getElementById('btn-dock-prev');
  const btnDockNext = document.getElementById('btn-dock-next');
  const btnAutoRotate = document.getElementById('btn-autorotate');
  const btnNetwork = document.getElementById('btn-network');
  const btnOrbits = document.getElementById('btn-orbits');
  const btnReset = document.getElementById('btn-reset');
  const btnPresent = document.getElementById('btn-present');
  const btnExitPresent = document.getElementById('btn-exit-present');
  const btnFullscreen = document.getElementById('btn-fullscreen');

  let autoRotateEnabled = true;
  let networkEnabled = true;
  let orbitsEnabled = true;
  let presentationMode = false;
  let activeHubIndex = -1;
  let activeTooltipRect = null;

  // Pre-create floating 3D label elements (zero per-frame DOM allocations)
  const labelNodes = hubs.map((hub) => {
    const el = document.createElement('div');
    el.className = `geo-label${hub.isCountry ? ' is-country' : ''}`;
    if (hub.isCountry) {
      el.innerHTML = `<span>INDIA</span><span class="geo-label-country">NATIONAL HUB</span>`;
    } else {
      el.innerHTML = `<span>${hub.name}</span><span class="geo-label-country">${hub.country}</span>`;
    }
    labelsLayer?.appendChild(el);
    return { el, hub, estWidth: hub.isCountry ? 128 : Math.max(92, (hub.name.length + hub.country.length) * 6.8 + 26), estHeight: 24 };
  });

  if (hubCountEl) {
    hubCountEl.textContent = String(hubs.length);
  }

  // Populate quick-jump hub pills
  const hubButtons = [];
  hubs.forEach((hub, index) => {
    const btn = document.createElement('button');
    btn.className = `hub-pill${hub.isCountry ? ' is-country' : ''}`;
    btn.type = 'button';
    btn.innerHTML = `<span class="hub-dot"></span><span>${hub.name}</span>`;
    btn.addEventListener('click', () => {
      setSelectedHub(index);
      onSelectHub?.(index);
    });
    hubDock.appendChild(btn);
    hubButtons.push(btn);
  });

  function updateDockScrollState() {
    if (!hubDockScroll) return;
    const maxScroll = Math.max(0, hubDockScroll.scrollWidth - hubDockScroll.clientWidth);
    if (btnDockPrev) btnDockPrev.disabled = hubDockScroll.scrollLeft <= 2;
    if (btnDockNext) btnDockNext.disabled = hubDockScroll.scrollLeft >= maxScroll - 2;
  }

  btnDockPrev?.addEventListener('click', () => {
    hubDockScroll?.scrollBy({ left: -220, behavior: 'smooth' });
  });

  btnDockNext?.addEventListener('click', () => {
    hubDockScroll?.scrollBy({ left: 220, behavior: 'smooth' });
  });

  hubDockScroll?.addEventListener(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        hubDockScroll.scrollLeft += e.deltaY;
      }
    },
    { passive: false }
  );

  hubDockScroll?.addEventListener('scroll', updateDockScrollState, { passive: true });
  window.addEventListener('resize', updateDockScrollState);
  requestAnimationFrame(updateDockScrollState);

  function updateSelectedCallout(index) {
    if (!selectedCallout) return;
    if (index < 0 || !hubs[index]) {
      selectedCallout.classList.remove('is-visible');
      return;
    }
    const hub = hubs[index];
    selectedCountry.textContent = hub.isCountry ? 'COUNTRY HIGHLIGHT // SOUTH ASIA' : `${hub.country.toUpperCase()} // NETWORK NODE`;
    selectedCity.textContent = hub.isCountry ? 'India' : `${hub.name}, ${hub.country}`;
    selectedRole.textContent = hub.role;
    selectedCode.textContent = hub.code;
    selectedCoords.textContent = `${formatCoord(hub.lat, 'N', 'S')} · ${formatCoord(hub.lon, 'E', 'W')}`;
    selectedLatency.textContent = hub.latency;
    selectedCallout.classList.add('is-visible');
  }

  function setSelectedHub(index) {
    activeHubIndex = index;
    hubButtons.forEach((btn, i) => {
      const isActive = i === index;
      btn.classList.toggle('is-active', isActive);
      if (isActive) {
        btn.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      }
    });
    updateSelectedCallout(index);
  }

  selectedClose?.addEventListener('click', () => {
    setSelectedHub(-1);
    onClearSelection?.();
  });

  function setPresentationMode(enabled) {
    presentationMode = enabled;
    document.body.classList.toggle('presentation-mode', enabled);
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  document.addEventListener('fullscreenchange', () => {
    btnFullscreen?.classList.toggle('is-active', Boolean(document.fullscreenElement));
  });

  btnAutoRotate.addEventListener('click', () => {
    autoRotateEnabled = !autoRotateEnabled;
    btnAutoRotate.classList.toggle('is-active', autoRotateEnabled);
    onToggleAutoRotate?.(autoRotateEnabled);
  });

  btnNetwork.addEventListener('click', () => {
    networkEnabled = !networkEnabled;
    btnNetwork.classList.toggle('is-active', networkEnabled);
    onToggleNetwork?.(networkEnabled);
  });

  btnOrbits.addEventListener('click', () => {
    orbitsEnabled = !orbitsEnabled;
    btnOrbits.classList.toggle('is-active', orbitsEnabled);
    onToggleOrbits?.(orbitsEnabled);
  });

  btnReset.addEventListener('click', () => {
    setSelectedHub(-1);
    onResetCamera?.();
  });

  btnPresent.addEventListener('click', () => {
    setPresentationMode(true);
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  });

  btnExitPresent.addEventListener('click', () => {
    setPresentationMode(false);
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  btnFullscreen.addEventListener('click', toggleFullscreen);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'p' || e.key === 'P') {
      setPresentationMode(!presentationMode);
    } else if (e.key === 'Escape' && presentationMode) {
      setPresentationMode(false);
    } else if (e.key === 'r' || e.key === 'R') {
      setSelectedHub(-1);
      onResetCamera?.();
    }
  });

  return {
    setLoadingProgress(progress, label) {
      const pct = Math.round(progress * 100);
      if (loaderBar) loaderBar.style.width = `${pct}%`;
      if (loaderStatus && label) {
        loaderStatus.textContent = `CALIBRATING PLANETARY LAYERS // ${label.toUpperCase()} (${pct}%)`;
      }
    },
    hideLoader() {
      if (!loaderEl) return;
      loaderEl.classList.add('is-hidden');
      setTimeout(() => {
        loaderEl.style.display = 'none';
      }, 750);
    },
    setSelectedHub,
    updateTooltip(hub, screenX, screenY, visible) {
      if (!tooltipEl) return;
      if (!visible || !hub || presentationMode) {
        tooltipEl.classList.remove('is-visible');
        activeTooltipRect = null;
        return;
      }

      tooltipTitle.textContent = hub.name;
      if (tooltipCountry) {
        tooltipCountry.textContent = hub.isCountry ? 'National Hub · South Asia' : hub.country;
      }
      tooltipCode.textContent = hub.code;
      tooltipRole.textContent = hub.role;
      tooltipCoords.textContent = `${formatCoord(hub.lat, 'N', 'S')} · ${formatCoord(hub.lon, 'E', 'W')}`;
      tooltipLatency.textContent = hub.latency;

      const tipW = 228;
      const tipH = 98;
      const tx = Math.min(window.innerWidth - tipW - 14, Math.max(14, Math.round(screenX + 16)));
      const ty = Math.min(window.innerHeight - tipH - 14, Math.max(14, Math.round(screenY - 24)));
      activeTooltipRect = { x: tx - 8, y: ty - 8, w: tipW + 16, h: tipH + 16 };

      tooltipEl.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      tooltipEl.classList.add('is-visible');
    },
    /**
     * Projects visible 3D markers into 2D screen labels with greedy AABB
     * collision avoidance so no labels ever overlap on screen.
     */
    updateLabels(projectedMarkers, hoveredIndex, networkVisible) {
      if (!labelsLayer) return;
      if (presentationMode || !networkVisible) {
        labelNodes.forEach((n) => n.el.classList.remove('is-visible'));
        return;
      }

      const placedRects = [];
      if (activeTooltipRect) {
        placedRects.push(activeTooltipRect);
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const marginX = 16;
      const topSafe = 118;
      const bottomSafe = vw <= 640 ? 172 : vw <= 1180 ? 138 : 96;

      // Sort priority: selected node > hovered-adjacent > India country hub > center proximity
      const ordered = projectedMarkers
        .filter((item) => item.visible && item.index !== hoveredIndex)
        .sort((a, b) => {
          if (a.index === activeHubIndex) return -1;
          if (b.index === activeHubIndex) return 1;
          if (a.hub.isCountry !== b.hub.isCountry) return a.hub.isCountry ? -1 : 1;
          return a.centerDist - b.centerDist;
        });

      const visibleSet = new Set();
      const pad = 10;

      for (const item of ordered) {
        const node = labelNodes[item.index];
        if (!node) continue;

        const w = node.estWidth;
        const h = node.estHeight;
        // Candidate offsets (right, left, above, below) to resolve tight clusters like Mumbai/Pune
        const offsets = [
          [12, -12],
          [-w - 12, -12],
          [-w * 0.5, -h - 14],
          [-w * 0.5, 14],
        ];

        let placed = null;
        for (const [ox, oy] of offsets) {
          const rx = Math.round(item.sx + ox);
          const ry = Math.round(item.sy + oy);

          if (rx < marginX || rx + w > vw - marginX || ry < topSafe || ry + h > vh - bottomSafe) {
            continue;
          }

          let collides = false;
          for (const pr of placedRects) {
            if (
              rx < pr.x + pr.w + pad &&
              rx + w + pad > pr.x &&
              ry < pr.y + pr.h + pad &&
              ry + h + pad > pr.y
            ) {
              collides = true;
              break;
            }
          }

          if (!collides) {
            placed = { x: rx, y: ry, w, h };
            break;
          }
        }

        if (placed) {
          placedRects.push(placed);
          visibleSet.add(item.index);
          node.el.classList.toggle('is-selected', item.index === activeHubIndex);
          node.el.style.transform = `translate3d(${placed.x}px, ${placed.y}px, 0)`;
          node.el.classList.add('is-visible');
        }
      }

      labelNodes.forEach((n, idx) => {
        if (!visibleSet.has(idx)) {
          n.el.classList.remove('is-visible');
        }
      });
    },
    updateTelemetry(camera, globePivot) {
      if (presentationMode) return;

      // Convert camera world direction into Earth's local frame for realistic sub-orbital coordinates
      const localCam = globePivot.worldToLocal(camera.position.clone());
      const { lat, lon } = vector3ToLatLon(localCam);
      const dist = camera.position.length();
      const altKm = Math.max(180, Math.round((dist - EARTH_RADIUS) * 3200));

      latEl.textContent = formatCoord(lat, 'N', 'S');
      lonEl.textContent = formatCoord(lon, 'E', 'W');
      altEl.textContent = `${altKm.toLocaleString()} KM`;

      const now = new Date();
      utcEl.textContent = now.toISOString().slice(11, 19) + ' UTC';
    },
  };
}
