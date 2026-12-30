/**
 * Calcul de la carte de lumière de la ville, dans un fil séparé : le jeu ne s'arrête jamais pour l'attendre.
 *
 * Reçoit { type: 'batir', grille, solides, lampes } une fois, puis { type: 'soleil', dir } quand le soleil a bougé.
 * Renvoie { type: 'feux', feux }, puis { type: 'ciel', ciel } à chaque demande.
 *
 * Les murs sont des boîtes (celles des collisions) rangées dans une grille. Pour savoir ce qu'un point voit du
 * ciel, on fait descendre la lumière couche par couche dans vingt directions ; le soleil n'en est qu'une de plus.
 */
let G = null, plein = null, ciel = null, haut = null;
const DIRECTIONS = [];
for (const [el, n, poids] of [[78, 3, 0.9], [52, 8, 0.75], [27, 9, 0.38]]) for (let i = 0; i < n; i++) {
  const a = ((i + el * 0.013) / n) * Math.PI * 2, e = (el * Math.PI) / 180;
  DIRECTIONS.push([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e), poids]);
}

/** Part pleine de chaque case (0 à 1). `jour` : ce qu'une boîte ajourée laisse passer. */
function remplir(solides) {
  const { nx, ny, nz, pas, haut: hy, x0, y0, z0 } = G; plein = new Float32Array(nx * ny * nz);
  const S = 3;
  for (const s of solides) {
    const c = Math.cos(s.rotY), q = Math.sin(s.rotY), ex = Math.abs(c) * s.lx + Math.abs(q) * s.lz, ez = Math.abs(q) * s.lx + Math.abs(c) * s.lz;
    // Un mur plus mince qu'une case est épaissi : sans cela la lumière le traverserait
    const a = Math.max(s.lx, pas * 0.75) / 2, b = Math.max(s.lz, pas * 0.75) / 2, e = Math.max(s.ly, hy * 0.6), force = 1 - (s.jour ?? 0);
    const i0 = Math.max(0, Math.floor((s.x - ex / 2 - pas - x0) / pas)), i1 = Math.min(nx - 1, Math.floor((s.x + ex / 2 + pas - x0) / pas));
    const k0 = Math.max(0, Math.floor((s.z - ez / 2 - pas - z0) / pas)), k1 = Math.min(nz - 1, Math.floor((s.z + ez / 2 + pas - z0) / pas));
    const j0 = Math.max(0, Math.floor((s.y - y0) / hy)), j1 = Math.min(ny - 1, Math.floor((s.y + e - y0) / hy));
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      let n = 0;
      for (let u = 0; u < S; u++) for (let v = 0; v < S; v++) {
        const dx = x0 + (i + (u + 0.5) / S) * pas - s.x, dz = z0 + (k + (v + 0.5) / S) * pas - s.z;
        if (Math.abs(dx * c - dz * q) < a && Math.abs(dx * q + dz * c) < b) n++;
      }
      if (!n) continue;
      const f = Math.min(1, (n / (S * S)) * 1.5) * force;
      for (let j = j0; j <= j1; j++) {
        const y = y0 + j * hy, h = Math.min(1, Math.max(0, Math.min(y + hy, s.y + e) - Math.max(y, s.y)) / hy * 1.4), o = i + nx * (j + ny * k);
        plein[o] = Math.min(1, Math.max(plein[o], f * h) + Math.min(plein[o], f * h) * 0.5);
      }
    }
  }
}

/** Fait descendre la lumière le long d'une direction ; `sortie` reçoit la part qui arrive, multipliée par `poids`. */
function balayer([dx, dy, dz], poids, sortie) {
  const { nx, ny, nz, pas, haut: hy } = G, SY = nx, SZ = nx * ny, D = Math.max(Math.abs(dx), Math.abs(dz)) / dy * (hy / pas);
  const sous = Math.max(1, Math.ceil(D)), ux = (dx / dy) * (hy / pas) / sous, uz = (dz / dy) * (hy / pas) / sous;
  let avant = haut.fill(1), ici = new Float32Array(nx * nz), rx = 0, rz = 0;
  for (let j = ny - 1; j >= 0; j--) for (let q = 0; q < sous; q++) {
    // Décalage entier, le reste est reporté : la direction moyenne est exacte
    rx += ux; rz += uz; const sx = Math.round(rx), sz = Math.round(rz); rx -= sx; rz -= sz;
    const dernier = q === sous - 1;
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
      const a = i + sx, b = k + sz, v = a < 0 || b < 0 || a >= nx || b >= nz ? 1 : avant[a + b * nx], o = i + SY * j + SZ * k;
      if (dernier) sortie[o] += v * poids;
      ici[i + k * nx] = v * (1 - plein[o] * (sous > 1 ? 0.92 : 1));
    }
    const t = avant; avant = ici; ici = t;
  }
  haut = avant;
}

/** Une case pleine prend la moyenne de ses voisines libres : aucun mur ne noircit la case d'à côté. */
function deborder(v, voies) {
  const { nx, ny, nz } = G, P = [1, -1, nx, -nx, nx * ny, -nx * ny];
  for (let tour = 0; tour < 2; tour++) {
    const s = v.slice();
    for (let k = 1; k < nz - 1; k++) for (let j = 0; j < ny; j++) for (let i = 1; i < nx - 1; i++) {
      const o = i + nx * (j + ny * k), mur = plein[o]; if (mur < 0.35) continue;
      for (let c = 0; c < voies; c++) {
        let t = 0, w = 0;
        for (let q = 0; q < 6; q++) {
          if ((q === 2 && j === ny - 1) || (q === 3 && j === 0)) continue;
          const n = o + P[q], p = tour ? 1 : 1.001 - plein[n]; t += s[n * voies + c] * p; w += p;
        }
        v[o * voies + c] = s[o * voies + c] * (1 - mur) + (t / Math.max(w, 0.001)) * mur;
      }
    }
  }
}

/** Lanternes : direction moyenne et force, avec les murs qui les cachent. */
function feux(lampes, max) {
  const { nx, ny, nz, pas, haut: hy, x0, y0, z0 } = G, v = new Float32Array(nx * ny * nz * 4), R = 9.5, r = Math.ceil(R / pas), ry = Math.ceil(R / hy);
  const lim = (a, n) => Math.min(n - 1, Math.max(0, a));
  for (const l of lampes) {
    const li = (l.x - x0) / pas - 0.5, lj = (l.y - y0) / hy - 0.5, lk = (l.z - z0) / pas - 0.5;
    for (let k = lim(Math.floor(lk) - r, nz); k <= lim(Math.ceil(lk) + r, nz); k++) for (let j = lim(Math.floor(lj) - ry, ny); j <= lim(Math.ceil(lj) + ry, ny); j++) for (let i = lim(Math.floor(li) - r, nx); i <= lim(Math.ceil(li) + r, nx); i++) {
      const X = l.x - (x0 + (i + 0.5) * pas), Y = l.y - (y0 + (j + 0.5) * hy), Z = l.z - (z0 + (k + 0.5) * pas), d2 = X * X + Y * Y + Z * Z; if (d2 > R * R) continue;
      const n = Math.ceil(Math.sqrt(d2) / (pas * 0.6)); let vu = 1;
      for (let q = 1; q < n && vu > 0.03; q++) {
        const t = q / n, u = 1 - t; if (Math.hypot((li - i) * u, (lj - j) * u, (lk - k) * u) < 1.1) break; // la lampe est accrochée à un mur : sa propre case ne compte pas
        vu *= 1 - plein[lim(Math.round(i + (li - i) * t), nx) + nx * (lim(Math.round(j + (lj - j) * t), ny) + ny * lim(Math.round(k + (lk - k) * t), nz))];
      }
      const fin = 1 - (d2 / (R * R)) ** 2, e = (l.force / (d2 + 0.35)) * vu * fin * fin, d = Math.sqrt(d2 + 0.3), o = (i + nx * (j + ny * k)) * 4;
      v[o] += (X / d) * e; v[o + 1] += (Y / d) * e; v[o + 2] += (Z / d) * e; v[o + 3] += e;
    }
  }
  deborder(v, 4);
  const s = new Uint8Array(v.length);
  for (let o = 0; o < v.length; o += 4) {
    const e = v[o + 3], w = e > 1e-5 ? 1 / e : 0;
    for (let c = 0; c < 3; c++) s[o + c] = 127.5 + 127.5 * v[o + c] * w;
    s[o + 3] = Math.min(255, 255 * Math.sqrt(e / max));
  }
  return s;
}

/** Laisse la lumière `src` rebondir de proche en proche, sur une dizaine de mètres. */
function propager(src) {
  const { nx, ny, nz } = G, SZ = nx * ny; let a = src.slice(), b = new Float32Array(src.length);
  for (let t = 0; t < 7; t++) {
    for (let k = 1; k < nz - 1; k++) for (let j = 0; j < ny; j++) for (let i = 1; i < nx - 1; i++) {
      const o = i + nx * (j + ny * k); if (plein[o] > 0.9) { b[o] = 0; continue; }
      const m = (a[o + 1] + a[o - 1] + a[o + SZ] + a[o - SZ] + (j ? a[o - nx] : a[o]) + (j < ny - 1 ? a[o + nx] : 0)) / 6;
      b[o] = (src[o] * 0.35 + m * 0.93) * (1 - plein[o]);
    }
    const q = a; a = b; b = q;
  }
  return a;
}

/** Le soleil qui touche un mur ou le sol éclaire l'air devant lui, et cette lumière se propage dans les creux. */
function rebond(dir) {
  const { nx, ny, nz } = G, n = nx * ny * nz, S = new Float32Array(n), SZ = nx * ny, src = new Float32Array(n);
  if (dir[1] > 0.03) balayer(dir, 1, S);
  for (let k = 1; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = i + nx * (j + ny * k); if (plein[o] > 0.6 || S[o] < 0.02) continue;
    // Une face ne renvoie que ce qu'elle reçoit : sol selon la hauteur du soleil, murs selon son azimut
    const sol = (j ? plein[o - nx] : 1) * dir[1], murs = plein[dir[0] > 0 ? o - 1 : o + 1] * Math.abs(dir[0]) + plein[dir[2] > 0 ? o - SZ : o + SZ] * Math.abs(dir[2]);
    src[o] = S[o] * (sol + murs);
  }
  const a = propager(src);
  // Hors de la ville, le sol nu a déjà son rebond dans la lumière commune : on ne garde ici que ce que les murs ajoutent
  if (G.dehors) for (let j = 0; j < ny; j++) { const nu = a[3 + nx * (j + ny * 3)] * 1.04; for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const o = i + nx * (j + ny * k); a[o] = Math.max(0, a[o] - nu); } }
  deborder(a, 1);
  return a;
}

/** Soleil tamisé : chaque morceau de toile laisse tomber sa tache le long du rayon, jusqu'au sol ou au premier mur. */
let toiles = null;
function tamiser(dir) {
  const { nx, ny, nz, pas, haut: hy, x0, y0, z0 } = G, T = new Float32Array(nx * ny * nz); if (!toiles || G.dehors || dir[1] < 0.12) return T;
  const dy = hy * 0.5, ux = (dir[0] / dir[1]) * dy, uz = (dir[2] / dir[1]) * dy, Z = nx * ny;
  for (let t = 0; t < toiles.length; t += 4) {
    const part = (toiles[t + 3] / (pas * pas)) * 0.5; let x = toiles[t], y = toiles[t + 1] - dy, z = toiles[t + 2];
    for (; y > y0; y -= dy, x -= ux, z -= uz) {
      const a = (x - x0) / pas - 0.5, b = (z - z0) / pas - 0.5, i = Math.floor(a), k = Math.floor(b), j = Math.floor((y - y0) / hy); if (i < 0 || k < 0 || j < 0 || i >= nx - 1 || k >= nz - 1 || j >= ny) continue;
      const o = i + nx * (j + ny * k), fa = a - i, fb = b - k; if (plein[o] > 0.75) break;
      T[o] += part * (1 - fa) * (1 - fb); T[o + 1] += part * fa * (1 - fb); T[o + Z] += part * (1 - fa) * fb; T[o + 1 + Z] += part * fa * fb;
    }
  }
  return T;
}

onmessage = ({ data: m }) => {
  if (m.type === 'toiles') { toiles = m.liste; return; }
  if (m.type === 'batir') {
    G = m.grille; G.dehors = m.dehors; const n = G.nx * G.ny * G.nz; haut = new Float32Array(G.nx * G.nz);
    remplir(m.solides);
    ciel = new Float32Array(n); let W = 0;
    for (const d of DIRECTIONS) W += d[3];
    for (const d of DIRECTIONS) balayer(d, d[3] / W, ciel);
    const r = propager(ciel); // l'ombre d'une ruelle ou d'une pièce ouverte n'est jamais un trou noir : le ciel y rebondit
    for (let o = 0; o < n; o++) ciel[o] = Math.min(1, ciel[o] * 0.82 + r[o] * 0.13 + 0.012);
    deborder(ciel, 1);
    const f = feux(m.lampes, m.max); postMessage({ type: 'feux', feux: f }, [f.buffer]);
  } else if (m.type === 'soleil') {
    const g = rebond(m.dir), t = tamiser(m.dir), s = new Uint8Array(g.length * 4);
    for (let o = 0; o < g.length; o++) { s[o * 4] = 255 * Math.sqrt(Math.min(1, ciel[o])); s[o * 4 + 1] = 255 * Math.sqrt(Math.min(1, g[o])); s[o * 4 + 2] = 255 * Math.sqrt(Math.min(1, t[o])); s[o * 4 + 3] = 255; }
    postMessage({ type: 'ciel', ciel: s }, [s.buffer]);
  }
};
