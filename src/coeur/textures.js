/**
 * Une unique texture de bruit répétable, calculée au chargement et partagée par le sol,
 * l'eau et les nuages. R et G : bruits doux ; B : craquelures (bord de Voronoï) ; A : grain fin.
 */
import * as THREE from 'three';
import { creerHasard } from './hasard.js';

let cache = null;

function bruitPeriodique(alea, periode) {
  const g = new Float32Array(periode * periode).map(() => alea());
  return (u, v) => {
    const x = u * periode, y = v * periode;
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = g[(yi % periode) * periode + (xi % periode)], b = g[(yi % periode) * periode + ((xi + 1) % periode)];
    const c = g[((yi + 1) % periode) * periode + (xi % periode)], d = g[((yi + 1) % periode) * periode + ((xi + 1) % periode)];
    return a + (b - a) * fx + (c - a + (a - b - c + d) * fx) * fy;
  };
}

function voronoiPeriodique(alea, n) {
  const pts = Array.from({ length: n * n }, () => [0.15 + alea() * 0.7, 0.15 + alea() * 0.7]);
  return (u, v) => {
    const x = u * n, y = v * n, xi = Math.floor(x), yi = Math.floor(y);
    let d1 = 9, d2 = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const p = pts[((yi + j + n) % n) * n + ((xi + i + n) % n)];
      const dx = xi + i + p[0] - x, dy = yi + j + p[1] - y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    return d2 - d1;
  };
}

export function textureBruit() {
  if (cache) return cache;
  const T = 256, alea = creerHasard(77);
  const o1 = [4, 8, 16, 32, 64].map((p) => bruitPeriodique(alea, p));
  const o2 = [6, 12, 24, 48].map((p) => bruitPeriodique(alea, p));
  const vor = voronoiPeriodique(alea, 11);
  const d = new Uint8Array(T * T * 4);
  for (let y = 0, k = 0; y < T; y++) for (let x = 0; x < T; x++, k += 4) {
    const u = x / T, v = y / T;
    let a = 0, b = 0, p = 0.5;
    for (const o of o1) { a += o(u, v) * p; p *= 0.5; }
    p = 0.53;
    for (const o of o2) { b += o(u, v) * p; p *= 0.5; }
    d[k] = Math.max(0, Math.min(255, (a / 0.97 - 0.5) * 1.5 * 255 + 127));
    d[k + 1] = Math.max(0, Math.min(255, (b - 0.5) * 1.5 * 255 + 127));
    d[k + 2] = Math.min(255, vor(u, v) * 330);
    d[k + 3] = alea() * 255;
  }
  cache = new THREE.DataTexture(d, T, T, THREE.RGBAFormat, THREE.UnsignedByteType);
  cache.wrapS = cache.wrapT = THREE.RepeatWrapping;
  cache.magFilter = THREE.LinearFilter;
  cache.minFilter = THREE.LinearMipmapLinearFilter;
  cache.generateMipmaps = true;
  cache.anisotropy = 4;
  cache.needsUpdate = true;
  return cache;
}
