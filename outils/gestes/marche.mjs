// Tire d'une marche filmée un cycle de deux pas qui se répète : 0 = talon gauche posé, 0,5 = talon droit ; chaque pied tient au sol pendant la part APPUI.
// Dans la pose rendue, le pied ne dit plus sa place : JAMBE + 2 est l'avance de la plante, en part de la foulée ; JAMBE + 1, sa hauteur au-dessus du sol.
import { ramener, etaler, retourner, plier, I, D } from './corps.mjs';

const APPUI = 0.62, N = 64, IPS = 120, borner = (x, a, b) => Math.min(b, Math.max(a, x)), lisse = (a, b, x) => { const t = borner((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const PIEDS = [I.JAMBEG, I.JAMBED], BUSTE = [[I.BR, 0.03], [I.V, 0.02], [I.T, 0.03], [I.C, -0.01], [I.H, -0.04]]; // la posture vient du personnage, le film donne le mouvement
/** Avance et hauteur de la cheville quand le pied roule sur le talon (a < 0) ou sur la pointe : les mêmes que dans poses.js. */
export const rouler = (a) => (a >= 0 ? 0.095 + 0.085 * Math.sin(a) - 0.095 * Math.cos(a) : -0.055 + 0.085 * Math.sin(a) + 0.055 * Math.cos(a));
export const lever = (a) => 0.085 * Math.cos(a) + (a >= 0 ? 0.095 : -0.055) * Math.sin(a);
const genou = (P, j, y) => { const s = j === I.JAMBEG ? 1 : -1, h = etaler(P)['cuisse' + (s > 0 ? 'G' : 'D')].p; return plier([h[0], h[1] + y, h[2]], [P[j], P[j + 1], P[j + 2]], [0, 0, 1], D.cuisse, D.tibia); };

/** @returns {{ P: Float64Array[], foulee: number, vitesse: number, genou: number[], appui: number }} genou : l'angle filmé, en radians, pour comparer */
export function cycle(m, { de, a, bascule = 0 }) {
  const { P: L } = ramener(m, { de, a, ips: IPS, bascule, brut: true }), n = L.length - 1, x0 = L[0][0], z0 = L[0][2], x1 = L[n][0], z1 = L[n][2], F = Math.hypot(x1 - x0, z1 - z0), cap = Math.atan2(x1 - x0, z1 - z0), vire = L[n][I.BR + 1] - L[0][I.BR + 1];
  // Le corps vu depuis un point qui avance tout droit, à vitesse égale
  L.forEach((P, k) => {
    const t = k / n, h = cap + vire * (t - 0.5), c = Math.cos(h), s = Math.sin(h), X = x0 + (x1 - x0) * t, Z = z0 + (z1 - z0) * t;
    for (const i of [0, ...PIEDS]) { const x = P[i] - X, z = P[i + 2] - Z; P[i] = x * c - z * s; P[i + 2] = x * s + z * c; }
    P[I.BR + 1] -= h; for (const j of PIEDS) { P[j + 4] -= h; const x = P[j + 6], z = P[j + 8]; P[j + 6] = x * c - z * s; P[j + 8] = x * s + z * c; }
  });
  const fin = L[n].map((x, i) => x - L[0][i]); L.forEach((P, k) => fin.forEach((d, i) => { P[i] -= d * (k / n - 0.5); })); // la fin rejoint le début
  // Les quatre moments du cycle : le pied est le plus en avant quand il se pose, le plus en arrière quand il part
  const extreme = (j, s) => { let b = 0; for (let k = 0; k < n; k++) if (s * (L[k][j + 2] - L[k][2]) > s * (L[b][j + 2] - L[b][2])) b = k; return b / n; }, u = (x) => x - Math.floor(x);
  const g0 = extreme(I.JAMBEG, 1), T = [0, u(extreme(I.JAMBED, -1) - g0), u(extreme(I.JAMBED, 1) - g0), u(extreme(I.JAMBEG, -1) - g0), 1], Q = [0, APPUI - 0.5, 0.5, APPUI, 1];
  const lire = (q) => { q = u(q); let i = 0; while (q > Q[i + 1]) i++; const t = u(g0 + T[i] + ((T[i + 1] - T[i]) * (q - Q[i])) / (Q[i + 1] - Q[i])) * n, P = new Float64Array(I.TAILLE); for (let d = -3; d <= 3; d++) { const k = (((t + d) % n) + n) % n, e = Math.floor(k), f = k - e, w = (4 - Math.abs(d)) / 16; for (let c = 0; c < I.TAILLE; c++) P[c] += w * (L[e][c] * (1 - f) + L[Math.min(n, e + 1)][c] * f); } return P; };
  // Les deux pas se valent : la moyenne du cycle et de son reflet
  const S = []; for (let k = 0; k < N; k++) { const A = lire(k / N), B = retourner(lire(k / N + 0.5)); S.push(A.map((x, i) => (x + B[i]) / 2)); }
  const vrai = S.map((P) => genou(P, I.JAMBEG, 0).flex), moyenne = (i) => S.reduce((t, P) => t + P[i], 0) / N;
  for (const [i, v] of BUSTE) { const d = v - moyenne(i); for (const P of S) P[i] += d; } for (const [i, v] of [[I.BRASG, 0.235], [I.BRASG + 2, 0.08]]) { const d = v - moyenne(i); for (const P of S) { P[i] += d; P[i + 10] += i === I.BRASG ? -d : d; } }
  { const d = 0.012 - moyenne(2); for (const P of S) P[2] += d; }
  // Le pied : à plat au milieu de l'appui, il roule du talon à la pointe sans jamais glisser
  const J = I.JAMBEG, plat = S.filter((_, k) => k / N > 0.18 && k / N < 0.32), a0 = plat.reduce((t, P) => t + P[J + 3], 0) / plat.length, y0 = plat.reduce((t, P) => t + P[J + 1], 0) / plat.length, x0m = moyenne(J), l0 = moyenne(J + 4);
  const tan = S.map((P, k) => { const q = k / N; return borner((P[J + 3] - a0) * (P[J + 3] > a0 ? 1.25 : 1), -0.42, 1.15) * (1 - lisse(0.05, 0.13, q) * (1 - lisse(0.3, 0.42, q))); });
  const c = S.map((P, k) => (P[J + 2] - rouler(tan[k])) / F); let c0 = 0, nb = 0; c.forEach((x, k) => { if (k / N > 0.1 && k / N < 0.5) { c0 += x + k / N; nb++; } }); c0 = borner(c0 / nb, APPUI / 2 - 0.02 / F, APPUI / 2 + 0.03 / F);
  const haut = S.map((P, k) => P[J + 1] - y0 + 0.085 - lever(tan[k])), aQ = (l, q) => { const k = u(q) * N, e = Math.floor(k); return l[e % N] * (1 - (k - e)) + l[(e + 1) % N] * (k - e); }, eG = c0 - APPUI - aQ(c, APPUI), eT = c0 - aQ(c, 0), h0 = aQ(haut, APPUI);
  const pied = S.map((P, k) => { const q = k / N, w = (q - APPUI) / (1 - APPUI), vol = q > APPUI ? lisse(-0.06, 0.12, w) * (1 - lisse(0.86, 1.03, w)) : 0; return [borner(0.082 + (P[J] - x0m), 0.05, 0.12), Math.max(0.018, haut[k] - h0 * (1 - lisse(0.2, 0.8, w))) * vol, q <= APPUI ? c0 - q : c[k] + eG + (eT - eG) * w, tan[k], 0.13 + borner(P[J + 4] - l0, -0.12, 0.12), q < APPUI ? Math.max(0, tan[k]) : Math.max(0, tan[k]) * (1 - lisse(0, 0.35, w)), 0.1, 0, 1]; });
  const pose = (P, k) => { for (let i = 0; i < 9; i++) { P[J + i] = pied[k][i]; P[I.JAMBED + i] = pied[(k + N / 2) % N][i] * (i === 0 || i === 4 || i === 6 ? -1 : 1); } return P; };
  S.forEach(pose);
  // La hauteur du bassin est celle qui rend le genou filmé, sans jamais demander une jambe trop longue
  const vue = (P) => { const R = P.slice(); for (const j of PIEDS) { R[j + 1] += lever(R[j + 3]); R[j + 2] = R[j + 2] * F + rouler(R[j + 3]); } return R; };
  let mieux = 1e9, dy = 0; for (let y = -0.05; y <= 0.05; y += 0.001) { let e = 0; S.forEach((P, k) => { const g = genou(vue(P), J, y); e += (g.flex - Math.max(0.09, vrai[k] - (k / N < APPUI ? 0.16 : 0))) ** 2 + (g.manque > 0 ? 1 + 100 * g.manque : 0); }); if (e < mieux) { mieux = e; dy = y; } }
  for (const P of S) P[1] += dy;
  S.push(S[0].slice()); return { P: S, foulee: F, vitesse: F / (n / IPS), genou: vrai, rendu: S.slice(0, N).map((P) => genou(vue(P), J, 0).flex), appui: T[3], dy, ecart: Math.sqrt(mieux / N) };
}
