import * as THREE from 'three';

/**
 * Procedural fallback textures ensure the experience remains visually rich
 * even if external or static texture assets fail to load.
 */
function createFallbackDayTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Deep ocean gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  oceanGrad.addColorStop(0, '#0c2342');
  oceanGrad.addColorStop(0.5, '#093566');
  oceanGrad.addColorStop(1, '#0c2342');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Stylized landmass silhouettes (equirectangular approximation)
  ctx.fillStyle = '#1f5e3b';
  const blobs = [
    [220, 140, 110, 55], [290, 290, 55, 85], // Americas
    [510, 130, 95, 45], [530, 235, 65, 80],  // Europe / Africa
    [680, 145, 145, 70], [810, 325, 55, 40], // Asia / Australia
  ];
  for (const [cx, cy, rx, ry] of blobs) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Polar ice caps
  ctx.fillStyle = '#dce9f5';
  ctx.fillRect(0, 0, canvas.width, 28);
  ctx.fillRect(0, canvas.height - 28, canvas.width, 28);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFallbackNightTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const hubs = [
    [230, 140], [260, 150], [310, 300], [500, 125],
    [540, 210], [640, 175], [710, 185], [790, 155], [820, 330],
  ];
  for (const [hx, hy] of hubs) {
    for (let i = 0; i < 45; i++) {
      const px = hx + (Math.random() - 0.5) * 70;
      const py = hy + (Math.random() - 0.5) * 40;
      const alpha = 0.25 + Math.random() * 0.7;
      ctx.fillStyle = `rgba(255, 195, 95, ${alpha})`;
      ctx.beginPath();
      ctx.arc(px, py, 0.8 + Math.random() * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFallbackCloudsTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    const r = 10 + Math.random() * 35;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return new THREE.CanvasTexture(canvas);
}

function createFallbackSpecularTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#555555';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return new THREE.CanvasTexture(canvas);
}

function createFallbackNormalTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgb(128, 128, 255)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Generates a soft radial glow texture for particles and beacons.
 */
export function createGlowSpriteTexture(innerColor = 'rgba(255,255,255,1)', midColor = 'rgba(100,200,255,0.45)') {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.28, midColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const TEXTURE_MANIFEST = [
  {
    key: 'day',
    url: '/textures/earth_atmos_2048.jpg',
    colorSpace: THREE.SRGBColorSpace,
    fallback: createFallbackDayTexture,
  },
  {
    key: 'night',
    url: '/textures/earth_lights_2048.png',
    colorSpace: THREE.SRGBColorSpace,
    fallback: createFallbackNightTexture,
  },
  {
    key: 'normal',
    url: '/textures/earth_normal_2048.jpg',
    colorSpace: THREE.NoColorSpace,
    fallback: createFallbackNormalTexture,
  },
  {
    key: 'specular',
    url: '/textures/earth_specular_2048.jpg',
    colorSpace: THREE.NoColorSpace,
    fallback: createFallbackSpecularTexture,
  },
  {
    key: 'clouds',
    url: '/textures/earth_clouds_1024.png',
    colorSpace: THREE.NoColorSpace,
    fallback: createFallbackCloudsTexture,
  },
];

/**
 * Loads all Earth textures concurrently with per-asset fallback protection.
 */
export async function loadEarthTextures(onProgress) {
  const loader = new THREE.TextureLoader();
  const textures = {};
  let completed = 0;
  const total = TEXTURE_MANIFEST.length;

  await Promise.all(
    TEXTURE_MANIFEST.map(
      (item) =>
        new Promise((resolve) => {
          loader.load(
            item.url,
            (tex) => {
              tex.colorSpace = item.colorSpace;
              tex.anisotropy = 8;
              tex.wrapS = THREE.RepeatWrapping;
              tex.wrapT = THREE.ClampToEdgeWrapping;
              textures[item.key] = tex;
              completed += 1;
              onProgress?.(completed / total, item.key);
              resolve();
            },
            undefined,
            () => {
              console.warn(`[EarthTextures] Failed to load ${item.url}; using procedural fallback.`);
              const fallbackTex = item.fallback();
              fallbackTex.wrapS = THREE.RepeatWrapping;
              fallbackTex.wrapT = THREE.ClampToEdgeWrapping;
              textures[item.key] = fallbackTex;
              completed += 1;
              onProgress?.(completed / total, `${item.key} (fallback)`);
              resolve();
            }
          );
        })
    )
  );

  return textures;
}
