// Simplification par quadriques : chaque étape efface un sommet en le ramenant sur un voisin.
// Les sommets gardés sont donc des sommets d'origine : morphologies, poids et expressions restent valables.

const paire = (a, b) => (a < b ? a * 65536 + b : b * 65536 + a);

class Tas {
  constructor() { this.t = []; }
  poser(e) { const t = this.t; let i = t.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (t[p][0] <= t[i][0]) break; [t[p], t[i]] = [t[i], t[p]]; i = p; } }
  prendre() {
    const t = this.t, r = t[0], f = t.pop();
    if (t.length) { t[0] = f; let i = 0; for (;;) { let m = i; const a = 2 * i + 1, b = a + 1; if (a < t.length && t[a][0] < t[m][0]) m = a; if (b < t.length && t[b][0] < t[m][0]) m = b; if (m === i) break; [t[m], t[i]] = [t[i], t[m]]; i = m; } }
    return r;
  }
}

/**
 * @param {number[][]} triangles
 * @param {Float64Array[]} formes positions des mêmes sommets pour plusieurs morphologies : l'erreur est la somme
 * @param {number[]} seuils nombres de triangles voulus, décroissants
 * @param {(i: number) => number} importance facteur d'erreur par sommet
 * @returns {number[][][]} une liste de triangles par seuil
 */
export function simplifier(triangles, formes, seuils, importance = () => 1) {
  let F = triangles.map((t) => [...t]);
  const vf = new Map(), Q = new Map(), nq = formes.length * 10;
  const ajouter = (v, f) => { if (!vf.has(v)) vf.set(v, new Set()); vf.get(v).add(f); };
  F.forEach((t, f) => t.forEach((v) => ajouter(v, f)));
  for (const v of vf.keys()) Q.set(v, new Float64Array(nq));
  const plan = (P, a, b, c) => {
    const ux = P[3 * b] - P[3 * a], uy = P[3 * b + 1] - P[3 * a + 1], uz = P[3 * b + 2] - P[3 * a + 2], vx = P[3 * c] - P[3 * a], vy = P[3 * c + 1] - P[3 * a + 1], vz = P[3 * c + 2] - P[3 * a + 2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...n) || 1;
    return [n[0] / l, n[1] / l, n[2] / l, l / 2];
  };
  const verser = (q, k, [x, y, z], d, w) => { const c = [x * x, x * y, x * z, x * d, y * y, y * z, y * d, z * z, z * d, d * d]; for (let i = 0; i < 10; i++) q[k * 10 + i] += c[i] * w; };
  formes.forEach((P, k) => {
    for (const [a, b, c] of F) { const n = plan(P, a, b, c), d = -(n[0] * P[3 * a] + n[1] * P[3 * a + 1] + n[2] * P[3 * a + 2]); for (const v of [a, b, c]) verser(Q.get(v), k, n, d, n[3] + 1e-4); }
  });
  // Bords ouverts : un plan perpendiculaire les retient.
  const aretes = new Map();
  for (const t of F) for (let i = 0; i < 3; i++) { const e = paire(t[i], t[(i + 1) % 3]); aretes.set(e, (aretes.get(e) || []).concat([t])); }
  const bord = new Set();
  for (const [e, l] of aretes) {
    if (l.length !== 1) continue;
    const a = Math.floor(e / 65536), b = e % 65536; bord.add(a); bord.add(b);
    formes.forEach((P, k) => {
      const n = plan(P, ...l[0]), dx = P[3 * b] - P[3 * a], dy = P[3 * b + 1] - P[3 * a + 1], dz = P[3 * b + 2] - P[3 * a + 2];
      const m = [dy * n[2] - dz * n[1], dz * n[0] - dx * n[2], dx * n[1] - dy * n[0]], q = Math.hypot(...m) || 1; m[0] /= q; m[1] /= q; m[2] /= q;
      const d = -(m[0] * P[3 * a] + m[1] * P[3 * a + 1] + m[2] * P[3 * a + 2]);
      for (const v of [a, b]) verser(Q.get(v), k, m, d, q * q * 8);
    });
  }
  const erreur = (q, r, v) => {
    let s = 0;
    formes.forEach((P, k) => {
      const x = P[3 * v], y = P[3 * v + 1], z = P[3 * v + 2], c = (i) => q[k * 10 + i] + r[k * 10 + i];
      s += c(0) * x * x + 2 * c(1) * x * y + 2 * c(2) * x * z + 2 * c(3) * x + c(4) * y * y + 2 * c(5) * y * z + 2 * c(6) * y + c(7) * z * z + 2 * c(8) * z + c(9);
    });
    return Math.max(0, s);
  };
  const version = new Map(), tas = new Tas(), P0 = formes[0];
  const proposer = (de, vers) => {
    if (bord.has(de) && !bord.has(vers)) return;
    const l = (P0[3 * de] - P0[3 * vers]) ** 2 + (P0[3 * de + 1] - P0[3 * vers + 1]) ** 2 + (P0[3 * de + 2] - P0[3 * vers + 2]) ** 2;
    tas.poser([(erreur(Q.get(de), Q.get(vers), vers) + l * 2e-6) * importance(de), de, vers, version.get(de) || 0, version.get(vers) || 0]);
  };
  const voisins = (v) => { const s = new Set(); for (const f of vf.get(v)) for (const u of F[f]) if (u !== v) s.add(u); return s; };
  for (const v of vf.keys()) for (const u of voisins(v)) proposer(v, u);
  let reste = F.length; const sorties = [];
  for (const seuil of seuils) {
    while (reste > seuil && tas.t.length) {
      const [, de, vers, va, vb] = tas.prendre();
      if (!vf.has(de) || !vf.has(vers) || (version.get(de) || 0) !== va || (version.get(vers) || 0) !== vb) continue;
      const A = voisins(de), B = voisins(vers); if (!A.has(vers)) continue;
      let communs = 0; for (const u of A) if (B.has(u)) communs++;
      const partages = [...vf.get(de)].filter((f) => F[f].includes(vers)).length;
      if (communs > partages) continue;
      // Aucun triangle ne doit se retourner, dans aucune morphologie.
      let bon = true;
      for (const f of vf.get(de)) {
        if (F[f].includes(vers)) continue;
        const t = F[f].map((x) => (x === de ? vers : x));
        for (const P of formes) { const n = plan(P, ...F[f]), m = plan(P, ...t); if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0.35 || m[3] < 1e-7) { bon = false; break; } }
        if (!bon) break;
      }
      if (!bon) continue;
      for (const f of [...vf.get(de)]) {
        if (F[f].includes(vers)) { for (const u of F[f]) vf.get(u).delete(f); F[f] = null; reste--; } else { F[f] = F[f].map((x) => (x === de ? vers : x)); vf.get(vers).add(f); }
      }
      vf.delete(de);
      const q = Q.get(vers), r = Q.get(de); for (let i = 0; i < nq; i++) q[i] += r[i];
      version.set(vers, (version.get(vers) || 0) + 1);
      for (const u of voisins(vers)) { proposer(u, vers); proposer(vers, u); }
    }
    sorties.push(F.filter(Boolean).map((t) => [...t]));
  }
  return sorties;
}
