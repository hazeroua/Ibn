// La robe longue de qui s'assied jambes croisées : des mailles plus fines sur la jupe, pour qu'elle s'arrondisse sur le genou et retombe en plis.
// Le modèle debout ne change pas : on en fait une géométrie soeur, plus fine, qui ne sert qu'à cette personne assise (etoffes_assis.js).
import * as THREE from 'three';

const ROBE = 1, HAUT = 0.88, BAS = 0.16;

/** Coupe en deux, trois fois au plus, les côtés trop longs de la jupe. La règle ne dépend que des deux bouts : deux morceaux cousus se coupent au même endroit. */
export function affiner(g, long = 0.05) {
  const A = g.attributes, H0 = g.userData.habits, n0 = A.position.count, vus = g.userData.visibles ?? g.index.count, source = g.index.array, ombre = source.subarray(vus), autres = [], paires = []; let I = [], n = n0;
  const P = new Float32Array(6 * n0), H = new Uint8Array(2 * n0), jupe = (i) => (H[i] & 15) === ROBE; P.set(A.position.array.subarray(0, 3 * n0)); H.set(H0);
  for (let f = 0; f < vus; f += 3) (jupe(source[f]) + jupe(source[f + 1]) + jupe(source[f + 2]) > 1 ? I : autres).push(source[f], source[f + 1], source[f + 2]);
  for (let passe = 0; passe < 3; passe++) {
    const cle = new Map(), J = [];
    const milieu = (a, b) => {
      const k = a < b ? a * 1048576 + b : b * 1048576 + a; let m = cle.get(k); if (m !== undefined) return m; m = -1;
      const y = (P[3 * a + 1] + P[3 * b + 1]) / 2, dx = P[3 * a] - P[3 * b], dy = P[3 * a + 1] - P[3 * b + 1], dz = P[3 * a + 2] - P[3 * b + 2];
      if (n < 2 * n0 && jupe(a) && jupe(b) && y < HAUT && y > BAS && dx * dx + dy * dy + dz * dz > long * long) { m = n++; paires.push(a, b); for (let l = 0; l < 3; l++) P[3 * m + l] = (P[3 * a + l] + P[3 * b + l]) / 2; H[m] = H[a] === H[b] ? H[a] : H[a] & 15; }
      cle.set(k, m); return m;
    };
    for (let f = 0; f < I.length; f += 3) {
      const a = I[f], b = I[f + 1], c = I[f + 2];
      const x = milieu(a, b), y = milieu(b, c), z = milieu(c, a), nb = (x >= 0) + (y >= 0) + (z >= 0);
      if (nb === 3) J.push(a, x, z, x, b, y, z, y, c, x, y, z); else if (!nb) J.push(a, b, c); else if (nb === 1) { if (x >= 0) J.push(a, x, c, x, b, c); else if (y >= 0) J.push(b, y, a, y, c, a); else J.push(c, z, b, z, a, b); } else if (x < 0) J.push(c, z, y, z, a, y, a, b, y); else if (y < 0) J.push(a, x, z, x, b, z, b, c, z); else J.push(b, y, x, y, c, x, c, a, x);
    }
    if (J.length === I.length) break; I = J;
  }
  const q = new THREE.BufferGeometry(), S = A.skinIndex, W = A.skinWeight, os = new Map();
  for (const nom in A) {
    if (nom === 'aAssisP' || nom === 'aAssisN') continue; const s = A[nom], k = s.itemSize, T = new s.array.constructor(n * k); T.set(s.array.subarray(0, n0 * k));
    if (nom === 'skinWeight') continue; // cousu avec skinIndex
    if (nom === 'skinIndex') {
      const w = new W.array.constructor(4 * n); w.set(W.array.subarray(0, 4 * n0)); const plein = W.normalized ? (W.array instanceof Uint8Array ? 255 : 65535) : 1;
      for (let i = n0; i < n; i++) {
        os.clear(); for (let e = 0; e < 2; e++) { const v = paires[2 * (i - n0) + e]; for (let u = 0; u < 4; u++) if (w[4 * v + u] > 0) os.set(T[4 * v + u], (os.get(T[4 * v + u]) || 0) + w[4 * v + u]); }
        const l = [...os].sort((a, b) => b[1] - a[1]).slice(0, 4), t = l.reduce((x, o) => x + o[1], 0) || 1; l.forEach(([o, v], u) => { T[4 * i + u] = o; w[4 * i + u] = (v / t) * plein; });
      }
      q.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, W.normalized));
    } else for (let i = n0; i < n; i++) { // aMat, et les codes d'étoffe (aTissu.x et .w), ne se mélangent pas
      const a = paires[2 * (i - n0)], b = paires[2 * (i - n0) + 1]; for (let u = 0; u < k; u++) T[k * i + u] = nom === 'aMat' || (nom === 'aTissu' && (u === 0 || u === 3)) ? T[k * a + u] : (T[k * a + u] + T[k * b + u]) / 2;
      if (nom === 'normal') { const l = Math.hypot(T[3 * i], T[3 * i + 1], T[3 * i + 2]) || 1; for (let u = 0; u < 3; u++) T[3 * i + u] /= l; }
    }
    q.setAttribute(nom, new THREE.BufferAttribute(T, k, s.normalized));
  }
  for (const nom in g.morphAttributes) q.morphAttributes[nom] = g.morphAttributes[nom].map((s) => { const T = new s.array.constructor(n * s.itemSize); T.set(s.array.subarray(0, n0 * s.itemSize)); return new THREE.BufferAttribute(T, s.itemSize, s.normalized); }); // le visage : rien à ajouter sur la jupe
  q.morphTargetsRelative = g.morphTargetsRelative;
  const fin = autres.length + I.length, index = new (n > 65535 ? Uint32Array : Uint16Array)(fin + ombre.length); index.set(autres); index.set(I, autres.length); index.set(ombre, fin); q.setIndex(new THREE.BufferAttribute(index, 1)); if (ombre.length) q.setDrawRange(0, fin);
  q.userData = { triangles: fin / 3, visibles: ombre.length ? fin : undefined, habits: H.slice(0, n), debout: g }; return q;
}
