/**
 * Grande tente de poil de chèvre. Une seule toile : elle pend entre ses mâts, descend au ras du sol derrière et sur les côtés,
 * et s'ouvre vers +z. Les laizes sont cousues dans la longueur : leurs bandes suivent donc la toile jusqu'à terre.
 */
import { C, de, melange, rvb, ton } from './outils.js';
import * as E from './elements.js';
import { grain, noeud, ourlet, peau, piece } from './toiles.js';

const PI = Math.PI, S = Math.sin, POIL = de(0x382c26, 'poil'), POIL2 = de(0x4a3a30, 'poil'), CORDE = 0x9a8258;
const BORD = 0.82; // part de la pente où la toile rejoint les cordes ; au-delà, la jupe tombe au sol
/** Laizes d'une pente, du faîte (0) au sol (1) : [fin, couleur]. */
const LAIZES = [[0.17, 0], [0.25, 2], [0.45, 1], [0.51, 3], [0.7, 0], [BORD, 1], [1, 0]];

export function tenteNomade(B, l, p, h, r, { ouverte = true, bandes = [C.grenat, C.sable] } = {}) {
  const n = Math.max(2, Math.round(l / 3.4)), a = l / 2, b = p / 2, g = grain(B, 0, 0, 0, 7), k = grain(B, 0, 0, 0, 8), g6 = g * 6, bas = ouverte ? h * 0.62 : 0.45;
  const T = [POIL, POIL2, de(melange(bandes[0], 0x4a3a30, 0.25), 'poil'), de(melange(bandes[1], 0x6a5a48, 0.35), 'poil')];
  /** 0 au pied d'un mât, 1 à mi-chemin du suivant. */
  const creux = (u) => { const q = u * n - 0.5; return Math.abs(q - Math.round(q)) * 2; }, faite = (u) => h * (1 - 0.18 * (1 - (1 - Math.min(1, creux(u))) ** 2));
  const f = (u, v) => { // u : d'un bout à l'autre ; v : 0 derrière au sol, 0,5 au faîte, 1 devant
    const s = v < 0.5 ? -1 : 1, q = Math.abs(v - 0.5) * 2, H = faite(u), libre = s > 0 && ouverte, Zb = s > 0 && !ouverte ? b * 1.1 : s > 0 ? b : b * 1.1, yb = s > 0 ? bas : 0.45, X = -a + u * l, c = Math.min(1, creux(u));
    const pan = libre ? q : Math.min(1, q / BORD), d = Math.hypot(c * l / n / 2, pan * Zb), pli = 0.05 * S(Math.atan2(c * l / n / 2, pan * Zb + 0.02) * 9 + g6 + Math.round(u * n)) * Math.exp(-d * 0.7) * Math.min(1, d * 3), ondes = 0.035 * S(u * l * 2.1 + g6) * pan;
    let y = H + (yb - H) * pan - S(pan * PI) * (0.17 + 0.09 * c) + pli + ondes * 0.6, z = s * Zb * pan;
    if (libre) y -= 0.13 * pan ** 3 * S(((u * n) % 1) * PI); // entre deux perches, le bord de devant fléchit
    else { const t = Math.max(0, (q - BORD) / (1 - BORD)); if (t > 0) { y = yb * (1 - t) + ondes * 0.6 * (1 - t) - 0.05 * t + 0.045 * t * Math.max(0, S(u * l * 1.3 + g6 * 2)); z = s * (Zb + 0.16 * t + 0.1 * t * S(u * l * 2.7 + g6) + 0.05 * t * S(u * l * 6.1 + k * 9)); } }
    return [X, y, z];
  };
  /** Bouts : la même toile, rabattue jusqu'à terre. e : 0 au bord du toit, 1 au sol. */
  const bout = (s) => (u, v) => { const e = s > 0 ? u : 1 - u, [, y, z] = f(s > 0 ? 1 : 0, v), arr = 1 - 0.35 * (2 * Math.abs(v - 0.5)) ** 3; return [s * (a + 1.15 * e * arr + 0.09 * e * S(z * 2.6 + g6 + s)), y * (1 - e) - 0.05 * e - 0.16 * S(PI * e) * Math.min(1, y) + 0.05 * e * Math.max(0, S(z * 1.7 + g6 * 3)), z * (1 - 0.05 * e) + 0.03 * e * S(z * 5 + s)]; };
  const vent = (u, v) => { const q = Math.abs(v - 0.5) * 2; return v > 0.5 && ouverte ? 0.05 + 0.16 * q * q * S(((u * n) % 1) * PI) : q > BORD ? 0.1 * (1 - q) / (1 - BORD) : 0.05 * Math.min(1, creux(u)) + 0.03 * q; }, ventBout = (u, v) => 0.05 * S(PI * u);
  const laize = (v) => { const q = Math.abs(v - 0.5) * 2 / (v > 0.5 && ouverte ? 1 / BORD : 1); for (let i = 0; i < LAIZES.length; i++) if (q < LAIZES[i][0]) return i; return LAIZES.length - 1; };
  /** Poil passé au soleil sur le faîte, brûlé par la poussière en bas, un peu différent d'une laize à l'autre. */
  const coul = (u, v) => { const i = laize(v), q = Math.abs(v - 0.5) * 2; return ton(T[LAIZES[i][1]], 0.92 + 0.22 * S(i * 3.7 + g * 9) ** 2 + 0.16 * (1 - q) + 0.12 * S(u * l * 1.9 + i * 2 + g6) * S(u * l * 0.7 + i) + (q > 0.93 && !(v > 0.5 && ouverte) ? 0.35 : 0)); };
  const lignes = (fin) => { const L = [0.5]; for (const [s, o] of [[-1, false], [1, ouverte]]) { let q0 = 0; for (const [q1] of LAIZES) { const m = o ? 1 / BORD : 1; if (q0 * m >= 1) break; const e = Math.min(1, q1 * m), d = q0 * m; if (fin && e - d > 0.12) L.push(0.5 + s * (d + e) / 4); L.push(0.5 + s * e / 2); q0 = q1; } } return [...new Set(L.map((v) => +v.toFixed(5)))].sort((x, y) => x - y); };
  const pas = (m) => Array.from({ length: m + 1 }, (_, i) => i / m), dess = (m, nu, ne, vs) => { peau(m, pas(nu), vs, f, vent, coul); for (const s of [-1, 1]) peau(m, pas(ne), vs, bout(s), ventBout, (u, v) => ton(coul(s > 0 ? 1 : 0, v), 0.9 + 0.12 * S(u * 5 + v * 20))); };
  B.t.seul((m) => {
    dess(m, n * 10, 5, lignes(true)); const L = (F, w, u0, u1, v0, v1, q) => pas(q).map((e) => { const u = u0 + (u1 - u0) * e, v = v0 + (v1 - v0) * e; return [...F(u, v), w(u, v)]; });
    ourlet(m, L(f, vent, 0, 1, 1, 1, n * 6), 0.022, 0x5a4838); for (const s of [-1, 1]) ourlet(m, L(bout(s), ventBout, s > 0 ? 0 : 1, s > 0 ? 1 : 0, 1, 1, 5), 0.02, 0x5a4838);
    for (const v of lignes(false)) if (v > 0.02 && v < 0.98 && v !== 0.5) ourlet(m, L((x, y) => { const q = f(x, y); q[1] += 0.004; return q; }, vent, 0, 1, v, v, n * 5), 0.009, 0x2a201b); // les coutures
    const du = 0.5 / l, u = 0.12 + 0.6 * k; piece(m, f, vent, u, u + du, 0.2, 0.26, 0x6a5644); piece(m, f, vent, (u + 0.37) % 0.9, (u + 0.37) % 0.9 + du * 0.8, 0.33, 0.38, bandes[0]);
  });
  B.t.lointain((m) => dess(m, n * 4, 2, lignes(false)));
  // Le rideau des femmes, tendu sous le toit : il ne le touche pas
  { const Y = (z) => { const q = Math.min(1, -z / (b * 1.1)); return faite(0.5 + 0.2 / l) + (0.45 - faite(0.5 + 0.2 / l)) * q - S(q * PI) * 0.26; }, z0 = -0.1, z1 = -b * 0.62; B.t.tissu([0.2, Y(z0) - 0.4, z0], [0.2, Y(z1) - 0.3, z1], [0.2, 0.08, z1], [0.2, 0.08, z0], 3, 4, (i, j) => [C.grenat, C.safran, C.indigo, C.blanc][j], 0, () => 0.05); }
  // Mâts, perches de devant, cordes tendues et piquets plantés de biais
  for (let i = 1; i < n * 2; i += 2) B.d.poutre([-a + (i / (n * 2)) * l, 0, 0], [-a + (i / (n * 2)) * l + 0.04 * S(i * 3 + g6), h + 0.22 + 0.1 * S(i * 5 + g6) ** 2, 0], 0.12, C.bois);
  if (ouverte) for (let i = 0; i <= n; i++) B.d.poutre([-a + (i / n) * l + 0.07 * S(i * 4 + g6), 0, b + 0.05], [-a + (i / n) * l, bas + 0.05, b - 0.02], 0.09, C.boisClair);
  const hauban = (x, y, z, X, Z) => { const q = grain(B, X, 0, Z), dx = X - x, dz = Z - z, L = Math.hypot(dx, dz) || 1, m = [x + dx * 0.5, y * 0.5 - 0.03, z + dz * 0.5]; B.d.poutre([x, y, z], m, 0.032, CORDE); B.d.poutre(m, [X, 0.16, Z], 0.032, CORDE); B.d.poutre([X - dx / L * 0.1, -0.15, Z - dz / L * 0.1], [X + dx / L * 0.09, 0.3 + 0.12 * q, Z + dz / L * 0.09], 0.075, C.boisSombre, C.boisClair); noeud(B, x, y, z, 1.8, 0.16 + 0.2 * q); noeud(B, X, 0.16, Z, 1.6, 0); };
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const x = -a + (i / n) * l, y = s > 0 ? bas : 0.45, z = s * (s > 0 && ouverte ? b : b * 1.1), e = 0.3 * (grain(B, x, 0, z) - 0.5); hauban(x, y, z, x * 1.08 + e, z + s * (2.1 + e)); }
  for (const s of [-1, 1]) hauban(s * a, faite(s > 0 ? 1 : 0), 0, s * (a + 3.1), 0.3 * (g - 0.5));
  // Intérieur : tapis, coffres, selles, outres
  E.tapis(B, -l * 0.24, 0.02, 0.4, l * 0.4, p * 0.62, C.grenat, C.safran, 0); E.tapis(B, l * 0.25, 0.02, 0.2, l * 0.36, p * 0.55, r.parmi([C.bleu, 0x5a3f6b, C.terre]), C.sable, 0);
  for (let i = 0; i < 5; i++) { const c = r.parmi(E.COULEURS_TISSUS); B.pose(-a + 1 + i * (l - 2) / 4.4, 0, -b * 0.72); E.coffre(B, 0.9, 0.5, 0.6, i % 2 ? C.bois : ton(c, 0.8), C.fer); B.fin(); }
  B.solide(0, 0, -b * 0.95, l, 1.6, 0.6); for (let i = 1; i < n * 2; i += 2) B.solide(-a + (i / (n * 2)) * l, 0, 0, 0.18, h, 0.18);
}
