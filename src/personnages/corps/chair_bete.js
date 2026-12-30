// Chair d'une bête quelconque : des morceaux (tronc, cou, tête, membres) fondus en une seule peau, creusée et gonflée par les muscles.
// Même principe que cheval_chair.js, réglé par une fiche. Les mailles posées dessus partagent surface, normale et pesée : aucune couture.
import { TAU, adoucir, borner, bosse } from './maths.js';

function lire(T, u, r = [0, 0, 0, 0, 0, 0]) {
  const n = T.length - 1, i = Math.min(n - 1, Math.max(0, Math.floor(u))), t = u - i, a = T[Math.max(0, i - 1)], b = T[i], c = T[i + 1], d = T[Math.min(n, i + 2)];
  for (let k = 0; k < 6; k++) r[k] = b[k] + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * b[k] - a[k] - 3 * c[k] + d[k])));
  return r;
}
function troncons(T, sub) {
  const S = [], n = (T.length - 1) * sub; let p = lire(T, 0);
  for (let i = 1; i <= n; i++) {
    const q = lire(T, i / sub), l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(p[4], p[5], q[4], q[5]);
    S.push([p[0], p[1], (q[0] - p[0]) / l, (q[1] - p[1]) / l, l, p[2], q[2], p[3], q[3], p[4], q[4], p[5], q[5], Math.min(p[0], q[0]) - m, Math.max(p[0], q[0]) + m]); p = q;
  }
  return S;
}
let place = 0; // tronçon le plus proche trouvé par la dernière mesure, en numéros d'anneaux
function distance(P, x, y, z) {
  let m = 9; const S = P.S;
  for (let i = 0; i < S.length; i++) {
    const s = S[i]; if (y < s[13] - m || y > s[14] + m) continue;
    const dy = y - s[0], dz = z - s[1], w = dy * s[2] + dz * s[3]; let t = w / s[4], e = 0;
    if (t < 0) { e = w; t = 0; } else if (t > 1) { e = w - s[4]; t = 1; }
    const X = x - (s[5] + (s[6] - s[5]) * t), v = dy * s[3] - dz * s[2], rx = s[7] + (s[8] - s[7]) * t, rv = v > 0 ? s[9] + (s[10] - s[9]) * t : s[11] + (s[12] - s[11]) * t, re = Math.min(rx, rv);
    const a = X / rx, b = v / rv, c = e / re, k1 = Math.sqrt(a * a + b * b + c * c), a2 = a / rx, b2 = b / rv, c2 = c / re, k2 = Math.sqrt(a2 * a2 + b2 * b2 + c2 * c2), d = k2 > 1e-6 ? (k1 * (k1 - 1)) / k2 : -re;
    if (d < m) { m = d; place = (i + t) / P.sub; }
  }
  return m;
}
const fondre = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

/**
 * f : { m : mesures du squelette, nuque : [y, z], axe : [y, z] du crâne au nez,
 *       tronc, bosse?, cou, tete (en longueurs l, demi-largeur, dessus, dessous), ant, post : anneaux [y, z, x, demi-largeur, v+, v-],
 *       muscles : [[x, y, z], [rx, long, court], degrés, relief], fusion : { cou, tete, ant, post, bosse }, cou1, cou2, crane : [début, fin] en numéros d'anneaux du cou }
 * v+ : à droite de la marche le long de l'axe (dos, nuque, dessus de la tête, avant des membres).
 */
export function creerChair(f) {
  const { m, nuque, axe } = f, H = m.hanche[1], surTete = (l, v, x = 0) => [x, nuque[0] + axe[0] * l + axe[1] * v, nuque[1] + axe[1] * l - axe[0] * v];
  const longTete = (y, z) => (y - nuque[0]) * axe[0] + (z - nuque[1]) * axe[1], hautTete = (y, z) => (y - nuque[0]) * axe[1] - (z - nuque[1]) * axe[0];
  const T = { tronc: f.tronc, cou: f.cou, tete: f.tete.map(([l, rx, a, b]) => { const p = surTete(l, 0); return [p[1], p[2], 0, rx, a, b]; }), ant: f.ant, post: f.post, ...(f.bosse ? { bosse: f.bosse } : {}) };
  const P = {}, F = { cou: 0.07 * H, tete: 0.03 * H, ant: 0.05 * H, post: 0.06 * H, bosse: 0.1 * H, ...f.fusion };
  for (const n in T) { const sub = n === 'cou' ? 3 : 2, S = troncons(T[n], sub), r = Math.max(...T[n].map((a) => Math.max(a[4], a[5]))); P[n] = { S, sub, y0: Math.min(...T[n].map((a) => a[0])) - r - 0.1 * H, y1: Math.max(...T[n].map((a) => a[0])) + r + 0.1 * H, z0: Math.min(...T[n].map((a) => a[1])) - r - 0.1 * H, z1: Math.max(...T[n].map((a) => a[1])) + r + 0.1 * H, k: F[n] || 0.05 }; }
  const M = f.muscles.map(([c, r, a, h]) => { const t = (a * Math.PI) / 180; return [...c, 1 / r[0], 1 / r[1], 1 / r[2], Math.cos(t), Math.sin(t), h, 2.7 * Math.max(r[1], r[2])]; });
  const autres = ['bosse', 'cou', 'tete', 'ant', 'post'].filter((n) => P[n]).map((n) => [n, P[n], n === 'ant' || n === 'post']);

  function muscle(x, y, z) {
    x = Math.abs(x); let s = 0;
    for (let i = 0; i < M.length; i++) {
      const q = M[i], dy = y - q[1], dz = z - q[2]; if (dy > q[9] || dy < -q[9] || dz > q[9] || dz < -q[9]) continue;
      const a = (x - q[0]) * q[3], b = (dy * q[6] + dz * q[7]) * q[4], c = (dz * q[6] - dy * q[7]) * q[5], d = a * a + b * b + c * c; if (d < 7) s += q[8] * Math.exp(-d);
    }
    return s;
  }
  function champ(x, y, z, torse = false) {
    x = Math.abs(x); let d = y > P.tronc.y0 ? distance(P.tronc, x, y, z) : 9;
    for (let i = 0; i < autres.length; i++) { const p = autres[i][1]; if ((torse && autres[i][2]) || y < p.y0 || y > p.y1 || z < p.z0 || z > p.z1) continue; d = fondre(d, distance(p, x, y, z), p.k); }
    return d - muscle(x, y, z);
  }
  const E = 0.0016 * H, G = [0, 0, 0, 0];
  function pente(x, y, z, torse = false) {
    const a = champ(x + E, y - E, z - E, torse), b = champ(x - E, y - E, z + E, torse), c = champ(x - E, y + E, z - E, torse), d = champ(x + E, y + E, z + E, torse), gx = a - b - c + d, gy = -a - b + c + d, gz = -a + b - c + d, l = Math.hypot(gx, gy, gz) || 1;
    G[0] = gx / l; G[1] = gy / l; G[2] = gz / l; G[3] = (a + b + c + d) / 4; return G;
  }
  function poser(p, e = 0, max = 0.06 * H, torse = false) {
    let reste = max;
    for (let k = 0; k < 3; k++) { const g = pente(p[0], p[1], p[2], torse), d = borner(e - g[3], -reste, reste); if (Math.abs(d) < 0.0003 * H) break; p[0] += g[0] * d; p[1] += g[1] * d; p[2] += g[2] * d; reste -= Math.abs(d); if (reste < 1e-4) break; }
    return p;
  }
  function degager(p, e, torse = false) { for (let k = 0; k < 4; k++) { const g = pente(p[0], p[1], p[2], torse), d = e - g[3]; if (d < 0.0004) break; for (let i = 0; i < 3; i++) p[i] += g[i] * d; } return p; }
  /** Point d'un morceau avant pose : u en numéros d'anneaux, a = 0 du côté v+. */
  function surMorceau(nom, u, a, s = 1, k = 1) {
    const A = T[nom], r = lire(A, u), p = lire(A, Math.max(0, u - 0.25)), q = lire(A, Math.min(A.length - 1, u + 0.25)), l = Math.hypot(q[0] - p[0], q[1] - p[1]), dy = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, c = Math.cos(a), v = c * (c > 0 ? r[4] : r[5]) * k;
    return [s * (r[2] + Math.sin(a) * r[3] * k), r[0] + dz * v, r[1] - dy * v];
  }

  const verser = (Q, n, k) => { if (k <= 0) return; for (const o in Q) Q[o] *= 1 - k; Q[n] = (Q[n] || 0) + k; };
  /** Pesée d'un point sur les os, quatre au plus ; ne dépend que de sa place. */
  function peser(x, y, z) {
    const Q = {}, ax = Math.abs(x), c = x > 0 ? 'G' : 'D', a = m.hanche[2], t = (z - a) / (m.epaule[2] - a);
    if (t < 0.1) Q.bassin = 1; else if (t < 0.4) { Q.tronc = (t - 0.1) / 0.3; Q.bassin = 1 - Q.tronc; } else if (t < 0.6) Q.tronc = 1; else if (t < 0.9) { Q.poitrail = (t - 0.6) / 0.3; Q.tronc = 1 - Q.poitrail; } else Q.poitrail = 1;
    if (z > m.epaule[2] - 0.05 * H) {
      const d = distance(P.cou, ax, y, z), u = place, k = adoucir(0.05 * H, 0.005 * H, d); verser(Q, 'cou1', k * adoucir(...f.cou1, u)); verser(Q, 'cou2', k * adoucir(...f.cou2, u));
      const e = distance(P.tete, ax, y, z), l = longTete(y, z); verser(Q, 'tete', Math.max(k * adoucir(...f.crane, u), adoucir(0.03 * H, 0.004 * H, e) * adoucir(-0.015 * H, 0.035 * H, l)));
    }
    const av = z > (m.hanche[2] + m.epaule[2]) / 2, L = av ? m.ant : m.post, d = y < L.y[0] + 0.12 * H ? distance(av ? P.ant : P.post, ax, y, z) : 9, k = adoucir(0.036 * H, 0.004 * H, d) * adoucir(0, 0.03 * H, ax), A = (av ? 'A' : 'P') + c, e = 0.045 * H;
    if (k > 0) {
      const n = L.y.length; verser(Q, 'haut' + A, k * adoucir(L.y[0] + 0.1 * H, L.y[0] - 0.09 * H, y)); verser(Q, 'milieu' + A, k * adoucir(L.y[1] + e * (av ? 1 : 1.5), L.y[1] - e * (av ? 1 : 1.5), y));
      if (!av) verser(Q, 'canon' + A, k * adoucir(L.y[2] + e, L.y[2] - e, y)); verser(Q, 'boulet' + A, k * adoucir(L.y[n - 2] + 0.6 * e, L.y[n - 2] - 0.4 * e, y)); verser(Q, 'sabot' + A, k * adoucir(L.y[n - 1] + 0.3 * e, L.y[n - 1] - 0.1 * e, y));
    }
    return Object.entries(Q).filter((q) => q[1] > 0.004).sort((q, w) => w[1] - q[1]).slice(0, 4).flat();
  }

  /** Du dos, on monte jusqu'à sortir de la bosse. */
  function gravir(p) { if (p[1] < P.bosse.S[0][0] - 0.1 * H) return; for (let k = 0; k < 24; k++) { const d = champ(p[0], p[1], p[2], true); if (d > -0.004) break; p[0] *= 1 - 0.25 * d; p[1] -= Math.max(-0.09, d) * 0.9; } }
  /** Point du tronc à l'abscisse z et à l'angle a (0 = dos), écarté de e, sans les membres. */
  const surface = (z, a, e = 0) => {
    let u = 0; const A = T.tronc; while (u < A.length - 2 && A[u + 1][1] < z) u++; const p = surMorceau('tronc', u + borner((z - A[u][1]) / (A[u + 1][1] - A[u][1]), 0, 1), a);
    if (Math.cos(a) > 0.2 && P.bosse) gravir(p);
    return poser(p, e, 0.08 * H, true);
  };

  /** monter : la peau du tronc épouse aussi la bosse ; prise : distance de pose, en part de la hauteur ; tout : garde les faces cachées, pour que rien ne s'ouvre quand la bête se couche.
   * Pose une maille le long d'un morceau. anneaux : [place, resserrement, avancée] ; robe(x, y, z, nx, ny, nz) -> triplet. */
  function peau(b, nom, anneaux, n, robe, matiere, { s = 1, fin = false, debut = false, monter = false, tout = false, prise = 0.06 } = {}) {
    const p = [], no = [], c = [], si = [], sw = [], v = [], index = [], q = [0, 0, 0], haut = T[nom].length - 1, seuil = -0.008 * H;
    const sommet = (O) => {
      if (monter && P.bosse) gravir(O); poser(O, 0, prise * H); if (O[1] < 0) O[1] = 0; const g = pente(O[0], O[1], O[2]), os = peser(O[0], O[1], O[2]); let w = 0; p.push(O[0], O[1], O[2]); no.push(g[0], g[1], g[2]); v.push(g[3]); const k = robe(O[0], O[1], O[2], g[0], g[1], g[2]); c.push(k[0], k[1], k[2]);
      for (let i = 1; i < os.length; i += 2) w += os[i]; for (let i = 0; i < 4; i++) { si.push(os[2 * i] ? b.rang.get(os[2 * i]) : 0); sw.push(os[2 * i] ? os[2 * i + 1] / w : 0); }
    };
    const vers = (u, d) => { const x = surMorceau(nom, Math.max(0, u - 0.3), 0, s, 0), y = surMorceau(nom, Math.min(haut, u + 0.3), 0, s, 0), l = Math.hypot(y[1] - x[1], y[2] - x[2]); q[1] = ((y[1] - x[1]) / l) * d; q[2] = ((y[2] - x[2]) / l) * d; };
    for (const [u, k = 1, d = 0] of anneaux) { vers(u, d); for (let j = 0; j < n; j++) { const O = surMorceau(nom, u, (j / n) * TAU, s, k); O[1] += q[1]; O[2] += q[2]; sommet(O); } }
    const face = (a, d, e) => {
      if (!tout && v[a] < seuil && v[d] < seuil && v[e] < seuil) return;
      const A = 3 * a, D = 3 * d, I = 3 * e, x1 = p[D] - p[A], y1 = p[D + 1] - p[A + 1], z1 = p[D + 2] - p[A + 2], x2 = p[I] - p[A], y2 = p[I + 1] - p[A + 1], z2 = p[I + 2] - p[A + 2], X = y1 * z2 - z1 * y2, Y = z1 * x2 - x1 * z2, Z = x1 * y2 - y1 * x2; if (X * X + Y * Y + Z * Z < 1e-15) return;
      if (X * (no[A] + no[D] + no[I]) + Y * (no[A + 1] + no[D + 1] + no[I + 1]) + Z * (no[A + 2] + no[D + 2] + no[I + 2]) > 0) index.push(a, d, e); else index.push(a, e, d);
    };
    const N = anneaux.length;
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, d = i * n + ((j + 1) % n), e = a + n, g = d + n; face(a, d, g); face(a, g, e); }
    for (const [oui, i, sens] of [[debut, 0, -1], [fin, N - 1, 1]]) if (oui) { const [u, , d = 0] = anneaux[i], O = surMorceau(nom, u, 0, s, 0); vers(u, d + sens * 0.01 * H); O[1] += q[1]; O[2] += q[2]; sommet(O); const k = p.length / 3 - 1; for (let j = 0; j < n; j++) face(k, i * n + j, i * n + ((j + 1) % n)); }
    const V = p.length / 3; b.brut({ n: V, p, no, c, si, sw, m: new Float32Array(V).fill(matiere), index });
  }
  return { f, T, surTete, longTete, hautTete, muscle, champ, pente, poser, degager, surMorceau, peser, surface, peau };
}

/** Suite serrée de places, de a à b, `pas` par anneau. */
export const suite = (a, b, pas) => { const n = Math.max(1, Math.round((b - a) * pas)); return Array.from({ length: n + 1 }, (_, i) => [a + ((b - a) * i) / n]); };
export const places = (l) => l.map((u) => [u]);
export { bosse };
