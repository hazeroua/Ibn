/**
 * Lignes du paysage (rivière, route) : tracé lissé, puis recherche rapide du point le plus proche.
 * Fonctions pures, sans dépendance : le relief les appelle un million de fois au chargement.
 */

/** Catmull-Rom : points [x, z, y?] espacés d'environ `pas` mètres. Même calcul que les pistes d'Ifriqiya. */
export function lisser(points, pas = 10) {
  const r = [], n = points.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(n - 1, i + 2)];
    const k = Math.max(2, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / pas));
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t, f = (a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3);
      r.push({ x: f(0), z: f(1), y: p1.length > 2 ? p1[2] + (p2[2] - p1[2]) * t : 0 });
    }
  }
  const d = points[n - 1]; r.push({ x: d[0], z: d[1], y: d[2] ?? 0 });
  return r;
}

/** Ligne interrogeable : `pres(x, z)` écrit la distance d, l'altitude y, l'abscisse s et le côté (+1 à droite en avançant). */
export function creerLigne(points, pas = 14) {
  const P = lisser(points, pas), PRES = 64, LOIN = 512, cases = new Map(), R = { d: 0, y: 0, s: 0, cote: 1, x: 0, z: 0, dx: 1, dz: 0 };
  const seg = []; let L = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
    seg.push({ x: a.x, z: a.z, y: a.y, dy: b.y - a.y, dx, dz, l2: l * l, l, s: L }); L += l;
  }
  const distance = (g, x, z) => { const t = Math.max(0, Math.min(1, ((x - g.x) * g.dx + (z - g.z) * g.dz) / g.l2)); return Math.hypot(x - g.x - t * g.dx, z - g.z - t * g.dz); };
  /** Segments qui peuvent être les plus proches d'un point de la case. Loin du monde jouable, les cases sont bien plus grandes. */
  function candidats(x, z) {
    const C = Math.abs(x) > 2176 || Math.abs(z) > 2176 ? LOIN : PRES, i = Math.floor(x / C), j = Math.floor(z / C);
    const k = ((j + 4096) * 8192 + i + 4096) * 2 + (C === LOIN ? 1 : 0); let l = cases.get(k);
    if (!l) {
      const cx = (i + 0.5) * C, cz = (j + 0.5) * C; let m = 1e9;
      for (const g of seg) m = Math.min(m, distance(g, cx, cz));
      cases.set(k, (l = seg.filter((g) => distance(g, cx, cz) <= m + C * 1.42)));
    }
    return l;
  }
  return {
    points: P, longueur: L,
    pres(x, z) {
      const l = candidats(x, z); let m = 1e18;
      for (let i = 0; i < l.length; i++) {
        const g = l[i], u = ((x - g.x) * g.dx + (z - g.z) * g.dz) / g.l2, t = u < 0 ? 0 : u > 1 ? 1 : u, X = x - g.x - t * g.dx, Z = z - g.z - t * g.dz, d = X * X + Z * Z;
        if (d < m) { m = d; R.y = g.y + g.dy * t; R.s = g.s + g.l * t; R.cote = g.dx * Z - g.dz * X >= 0 ? 1 : -1; R.x = g.x + t * g.dx; R.z = g.z + t * g.dz; R.dx = g.dx / g.l; R.dz = g.dz / g.l; }
      }
      R.d = Math.sqrt(m); return R;
    },
  };
}

/**
 * Un champ lent rendu rapide : ses valeurs sont prises sur une grille, à la demande, et reliées par une surface lisse (B-spline
 * cubique). Pour les grandes formes seulement : ce qui est plus petit que deux ou trois mailles disparaît. Hors de ±demi, calcul direct.
 */
export function creerChamp(f, pas = 10, demi = 2080) {
  const n = Math.ceil((2 * demi) / pas) + 4, G = new Float32Array(n * n).fill(NaN);
  const lire = (i, j) => { const k = j * n + i; let v = G[k]; if (v !== v) v = G[k] = f((i - 1) * pas - demi, (j - 1) * pas - demi); return v; };
  const rang = (i, j, p, q, r, s) => p * lire(i, j) + q * lire(i + 1, j) + r * lire(i + 2, j) + s * lire(i + 3, j);
  return (x, z) => {
    if (x < -demi || z < -demi || x > demi || z > demi) return f(x, z);
    const u = (x + demi) / pas, v = (z + demi) / pas, i = u | 0, j = v | 0, a = u - i, b = v - j, a2 = a * a, a3 = a2 * a, b2 = b * b, b3 = b2 * b, c = 1 - a, d = 1 - b;
    const p = (c * c * c) / 6, q = (3 * a3 - 6 * a2 + 4) / 6, s = a3 / 6, r = 1 - p - q - s, P = (d * d * d) / 6, Q = (3 * b3 - 6 * b2 + 4) / 6, S = b3 / 6;
    return P * rang(i, j, p, q, r, s) + Q * rang(i, j + 1, p, q, r, s) + (1 - P - Q - S) * rang(i, j + 2, p, q, r, s) + S * rang(i, j + 3, p, q, r, s);
  };
}

/** Lieux d'Ifriqiya que des modules partagés lisent toujours : ailleurs, ils existent au loin, sans être énumérés. */
export function lieuxAbsents(lieux) {
  const loin = (id, plus = {}) => { if (!lieux[id]) Object.defineProperty(lieux, id, { value: { id, nom: '', x: 90000, z: 90000, y: -500, rayon: 1, ...plus }, enumerable: false }); };
  for (const id of ['tunis', 'lac', 'carthage', 'sebkha', 'oliveraie', 'village', 'puits', 'aqueduc', 'montagne', 'campement_armee', 'marabout', 'nomades', 'caravane']) loin(id);
  loin('oasis', { source: { x: 90000, z: 90000, r: 1, y: -500 } });
  return lieux;
}
/** Le semis du sol cherche la piste du djebel par son nom : ailleurs, elle est hors du monde. */
export const PISTE_ABSENTE = { id: 'montagne', largeur: 1, points: [{ x: 90000, z: 90000 }, { x: 90010, z: 90000 }] };
