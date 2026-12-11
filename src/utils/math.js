import * as THREE from 'three';

const DEG2RAD = Math.PI / 180;

/**
 * Converts geographic latitude/longitude (in degrees) to 3D Cartesian coordinates
 * aligned with Three.js SphereGeometry UV mapping.
 */
export function latLonToVector3(lat, lon, radius = 1) {
  const phi = (90 - lat) * DEG2RAD;
  const theta = (lon + 180) * DEG2RAD;

  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);

  return new THREE.Vector3(x, y, z);
}

/**
 * Converts a 3D point on/around Earth to approximate latitude and longitude in degrees.
 */
export function vector3ToLatLon(vec) {
  const normalized = vec.clone().normalize();
  const lat = 90 - Math.acos(THREE.MathUtils.clamp(normalized.y, -1, 1)) / DEG2RAD;
  const lon = (Math.atan2(normalized.z, -normalized.x) / DEG2RAD) - 180;
  const wrappedLon = ((lon + 540) % 360) - 180;
  return { lat, lon: wrappedLon };
}

/**
 * Creates a smooth elevated 3D great-circle cubic Bezier curve between two surface points.
 */
export function createGreatCircleCurve(startVec, endVec, radius, altitudeScale = 0.35) {
  const startNorm = startVec.clone().normalize();
  const endNorm = endVec.clone().normalize();
  const angle = startNorm.angleTo(endNorm);

  // Higher arc for longer intercontinental routes, graceful lift for short domestic hops
  const peakAltitude = radius * (1 + Math.max(0.032, Math.sin(angle * 0.5) * altitudeScale));

  const mid1 = startNorm.clone().lerp(endNorm, 0.33).normalize().multiplyScalar(peakAltitude);
  const mid2 = startNorm.clone().lerp(endNorm, 0.67).normalize().multiplyScalar(peakAltitude);

  return new THREE.CubicBezierCurve3(
    startNorm.multiplyScalar(radius),
    mid1,
    mid2,
    endNorm.multiplyScalar(radius)
  );
}

/**
 * Formats decimal degrees to DMS-style telemetry string (e.g., 37.77° N).
 */
export function formatCoord(value, posLabel, negLabel) {
  const hemi = value >= 0 ? posLabel : negLabel;
  return `${Math.abs(value).toFixed(2)}° ${hemi}`;
}
