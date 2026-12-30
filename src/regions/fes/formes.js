/** Formes propres à Fès : toits de tuiles vertes à deux pentes, minarets carrés, murs percés de portes, décors de plâtre et de cèdre. */
import { C, de, ton, melange } from '../../monde/batiments/outils.js';
import * as E from '../../monde/batiments/elements.js';
import { tuiles } from './maisons.js';

export const VERT = 0x3c7a57, VERT_USE = 0x568360, TUILE = 0x8c6246, CHAUX = 0xe6dcc8, PLATRE = 0xe9dfca, CEDRE = 0x6b4a30, CEDRE_CLAIR = 0x8d6844, PISE = 0xcdb591, PISE_BAS = 0x9d8361, BRIQUE = 0xa8764f;

/** Toit à deux pentes, faîte le long de x, égouts à y0 et à ±p/2, faîte à y0 + h. Dessous fermé par une charpente sombre. */
export function toitVert(B, x, y0, z, l, p, h, { coul = VERT, pas = 0.36, dessous = true } = {}) {
  for (const s of [0, Math.PI]) { B.pose(x, 0, z, s); tuiles(B, 0, l, p / 2, y0, y0 + h, coul, pas); B.fin(); }
  B.g.boite(x, y0 + h - 0.02, z, l, 0.2, 0.26, ton(coul, 0.9), { haut: ton(coul, 1.15), faces: 'EOSNH' }); // faîtière
  for (const s of [-1, 1]) { const a = [x + s * l / 2, y0, z + p / 2], b = [x + s * l / 2, y0, z - p / 2], c = [x + s * l / 2, y0 + h, z]; if (s > 0) B.g.tri(a, b, c, CHAUX); else B.g.tri(b, a, c, CHAUX); }
  if (dessous) { const k = ton(CEDRE, 0.62), k2 = ton(CEDRE, 0.95); B.g.seul((g) => { g.quad([x - l / 2, y0, z], [x + l / 2, y0, z], [x + l / 2, y0 - 0.02, z + p / 2], [x - l / 2, y0 - 0.02, z + p / 2], k, k, k2, k2); g.quad([x + l / 2, y0, z], [x - l / 2, y0, z], [x - l / 2, y0 - 0.02, z - p / 2], [x + l / 2, y0 - 0.02, z - p / 2], k, k, k2, k2); }); }
}
/** Toit vert à quatre pentes : pavillons, coupoles couvertes. */
export function toitPyramide(B, x, y, z, c, h, coul = VERT) {
  B.g.lointain((g) => g.tronc(x, y, z, c, h, c, 0, ton(coul, 0.85), coul));
  for (let k = 0; k < 4; k++) {
    B.pose(x, y, z, (k * Math.PI) / 2);
    B.g.seul((g) => { const n = Math.max(4, Math.round(c / 0.34)); for (let i = 0; i < n; i++) { const u0 = -0.5 + i / n, u1 = u0 + 1 / n, um = (u0 + u1) / 2, t = ton(coul, 0.84 + ((i * 5) % 4) * 0.07), f = (u) => 1 - Math.abs(u) * 2, P = (u, q, o) => [u * c, q * h + o, (c / 2) * (1 - q)]; const a = f(u0), b = f(u1), m = f(um); g.quad(P(u0, 0, 0), P(um, 0, 0.1), P(um, m, 0.1), P(u0, a, 0), ton(t, 0.8), t, t, t); g.quad(P(um, 0, 0.1), P(u1, 0, 0), P(u1, b, 0), P(um, m, 0.1), t, ton(t, 0.8), t, t); } });
    B.fin();
  }
  B.d.tour(x, y + h - 0.1, z, [[0.1, 0, C.laiton], [0.22, 0.25, C.laiton], [0.06, 0.5, C.laiton], [0.15, 0.7, C.laiton], [0, 1.1, C.laiton]], 7, C.laiton);
}

/** Minaret carré : fût, arcs aveugles, frise de zellige, merlons, lanternon à coupole. Renvoie la hauteur de sa terrasse. */
export function minaret(B, { c = 5, h = 24, coul = CHAUX, zellige = [0x3f6f5b], brut = false, dome = true } = {}) {
  const a = c / 2, bas = ton(coul, 0.8);
  B.g.boite(0, -1.5, 0, c, h + 1.5, c, bas, { haut: coul, faces: 'EOSNH', arr: 0.1 }); B.solide(0, -1.5, 0, c, h + 1.5, c);
  for (let k = 0; k < 4; k++) {
    B.pose(0, 0, 0, (k * Math.PI) / 2);
    for (const [y, l] of [[h * 0.34, 0.42], [h * 0.56, 0.5]]) { E.fondArc(B.d, 0, y, l, 1.0, a + 0.02, C.ombre); E.bandeau(B.d, { x: 0, hn: y + 1.0, R: l / 2, S: l / 2 + 0.22, z: a, ep: 0.08, blocs: 9, coul: () => ton(coul, 0.92) }); }
    if (!brut) {
      for (const s of [-1, 1]) { E.bandeau(B.d, { x: s * c * 0.24, hn: h * 0.76, R: c * 0.13, S: c * 0.2, z: a, ep: 0.09, blocs: 9, brise: 1.2, coul: () => ton(coul, 0.96) }); E.fondArc(B.d, s * c * 0.24, h * 0.76 - 1.3, c * 0.25, 1.3, a + 0.015, ton(coul, 0.7)); }
      E.zellige(B, -a + 0.15, a - 0.15, h - 1.5, a + 0.02, 0.95, { tons: zellige });
      B.d.boite(0, h - 1.68, a, c, 0.14, 0.14, ton(coul, 1.02), { faces: 'EOSHB' }); B.d.boite(0, h - 0.5, a, c, 0.16, 0.18, ton(coul, 1.02), { faces: 'EOSHB' });
    }
    E.merlons(B, -a + 0.05, a - 0.05, h - 0.02, a - 0.22, 0.42, coul, { l: 0.62, h: 0.72, vide: 0.32 }); B.solide(0, h, a - 0.2, c, 0.8, 0.4);
    B.fin();
  }
  if (brut) return h;
  const d = c * 0.46, H = 3.7; B.g.boite(0, h, 0, d, H, d, ton(coul, 0.88), { haut: coul, arr: 0.06 }); B.solide(0, h, 0, d, H, d);
  for (let k = 0; k < 4; k++) { B.pose(0, h, 0, (k * Math.PI) / 2); E.fondArc(B.d, 0, 0.1, d * 0.4, 1.7, d / 2 + 0.02, C.ombre); E.merlons(B, -d / 2, d / 2, H - 0.02, d / 2 - 0.12, 0.24, coul, { l: 0.34, h: 0.36, vide: 0.2 }); B.fin(); }
  if (dome) B.g.coupole(0, h + H - 0.05, 0, d * 0.44, d * 0.5, 14, 5, ton(coul, 0.95), ton(coul, 1.05));
  const Y = h + H + d * 0.42; B.d.poutre([0, Y, 0], [0, Y + 2.1, 0], 0.07, C.fer);
  for (const [y, r] of [[0.35, 0.3], [0.95, 0.22], [1.45, 0.14]]) E.bille(B.d, 0, Y + y, 0, r, C.laiton, 9);
  return h;
}

/**
 * Mur droit de (x0, z0) à (x1, z1), percé de portes : [{ t (mètres depuis le début), l, noble? }]. L'extérieur est à main droite en avançant.
 */
export function mur(B, x0, z0, x1, z1, h, portes = [], { e = 0.8, coul = CHAUX, socle = 0.68, bas = -1.6, merlons = false } = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), clair = ton(coul, 1.02), pied = ton(coul, socle);
  B.pose((x0 + x1) / 2, 0, (z0 + z1) / 2, a); let t = 0; const l = [...portes].sort((p, q) => p.t - q.t);
  const plein = (u, v) => { for (let s = u; s < v - 0.05;) { const f = Math.min(v, s + 9), x = -L / 2 + (s + f) / 2; B.chez(x, 0, () => { B.g.boite(x, bas, 0, f - s, h - bas, e, pied, { haut: clair, faces: 'SNH' + (f >= v ? 'E' : '') + (s <= u ? 'O' : ''), arr: 0.02 }); }); s = f; } if (v > u + 0.05) B.solide(-L / 2 + (u + v) / 2, bas, 0, v - u, h - bas, e); };
  for (const p of l) {
    const m = p.l + 2.2; plein(t, p.t - m / 2); t = p.t + m / 2; const x = -L / 2 + p.t;
    B.chez(x, 0, () => {
      B.pose(x, 0, 0); B.g.murArc({ l: m, h, e, ouv: p.l, hn: p.hn ?? 2.5, coul: pied, haut: clair, brise: 1.18 }); for (const s of [-1, 1]) B.solide(s * (p.l / 2 + 0.55), 0, 0, 1.1, h, e); B.solide(0, (p.hn ?? 2.5) + p.l * 0.55, 0, p.l, h - (p.hn ?? 2.5) - p.l * 0.55, e);
      E.bandeau(B.d, { hn: p.hn ?? 2.5, R: p.l / 2, S: p.l / 2 + 0.34, z: e / 2, ep: 0.1, blocs: 15, brise: 1.18, coul: (k) => (k % 2 ? ton(PLATRE, 0.9) : 0xa9835a) });
      if (p.noble) { E.zellige(B, -m / 2, m / 2, 0.05, e / 2 + 0.02, 0.01, { tons: [0x3f6f5b] }); auventPorte(B, m + 0.5, h - 1.15, e / 2, p.tuile); }
      for (const s of [-1, 1]) { B.pose(s * (p.l / 2 - 0.04), 0.02, -e / 2, s * 1.42); B.d.boite(-s * p.l * 0.24, 0, 0, p.l * 0.48, (p.hn ?? 2.5) + p.l * 0.3, 0.1, ton(CEDRE, 0.85), { haut: CEDRE, faces: 'EOSNH' }); B.fin(); }
      B.fin();
    });
  }
  plein(t, L); if (merlons) E.merlons(B, -L / 2 + 0.2, L / 2 - 0.2, h - 0.04, 0, e * 0.7, coul, { l: 0.7, h: 0.6, vide: 0.45 });
  B.fin();
}
/** Grand auvent de cèdre sculpté à deux rangs de consoles, tuiles vertes. y : dessous de l'auvent ; z : nu du mur. */
export function auventPorte(B, l, y, z, coul = VERT) {
  const n = Math.round(l / 0.34);
  for (let i = 0; i <= n; i++) { const x = -l / 2 + (i / n) * l; B.f.boite(x, y - 0.5, z + 0.16, 0.13, 0.3, 0.32, ton(CEDRE, 0.9), { faces: 'EOSB' }); B.f.boite(x, y - 0.24, z + 0.34, 0.11, 0.24, 0.68, CEDRE, { faces: 'EOSB' }); }
  B.d.boite(0, y - 0.62, z + 0.05, l, 0.62, 0.1, ton(CEDRE, 0.7), { haut: CEDRE, faces: 'EOS' }); B.d.boite(0, y, z + 0.44, l + 0.1, 0.12, 0.88, ton(CEDRE_CLAIR, 0.85), { faces: 'EOSB' });
  B.pose(0, 0, z); tuiles(B, 0, l + 0.2, 1.0, y + 0.12, y + 0.72, coul, 0.26); B.fin();
}

/** Panneau de plâtre ciselé : un réseau de losanges en relief sur fond ombré. */
export function platre(B, x, y, z, l, h, coul = PLATRE) {
  B.d.quad([x - l / 2, y, z + 0.01], [x + l / 2, y, z + 0.01], [x + l / 2, y + h, z + 0.01], [x - l / 2, y + h, z + 0.01], ton(coul, 0.6), ton(coul, 0.6), ton(coul, 0.72), ton(coul, 0.72));
  const pas = 0.34, nx = Math.max(1, Math.round(l / pas)), ny = Math.max(1, Math.round(h / pas)), u = l / nx, v = h / ny;
  B.f.seul((f) => {
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const cx = x - l / 2 + (i + 0.5) * u, cy = y + (j + 0.5) * v, k = 0.92 + ((i * 3 + j * 5) % 4) * 0.035;
      for (let q = 0; q < 4; q++) { const s = q & 1 ? 1 : -1, w = q & 2 ? 1 : -1, a = [cx + s * u * 0.5, cy, z + 0.035], b = [cx, cy + w * v * 0.5, z + 0.035], a2 = [cx + s * u * 0.34, cy, z + 0.035], b2 = [cx, cy + w * v * 0.34, z + 0.035], c = ton(coul, k); if (s * w > 0) f.quad(a, b, b2, a2, c); else f.quad(b, a, a2, b2, c); }
      f.tour(cx, cy, z + 0.02, [[u * 0.12, 0, coul], [0, 0.02, coul]], 5, coul);
    }
  });
  for (const [X, Y, L, H] of [[x, y - 0.05, l + 0.1, 0.07], [x, y + h - 0.02, l + 0.1, 0.07]]) B.d.boite(X, Y, z + 0.03, L, H, 0.08, ton(coul, 0.98), { faces: 'EOSHB' });
}
/** Teinte d'un sol de zellige posé à plat. */
export const pavement = (B, x0, x1, z0, z1, y, coul) => B.g.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], de(coul, 'zellige'));
/** Nattes d'alfa sur toute une nef. */
export const nattes = (B, x0, x1, z0, z1, y) => { const n = Math.max(1, Math.round((x1 - x0) / 5.2)), l = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * l, k = melange(0xb69b62, 0xa07f4c, ((i * 7) % 5) / 5); B.chez(x, (z0 + z1) / 2, () => { B.d.quad([x - l / 2, y, z1], [x + l / 2, y, z1], [x + l / 2, y, z0], [x - l / 2, y, z0], k, ton(k, 0.94), ton(k, 1.04), k); for (const s of [0.12, 0.88]) { const z = z0 + (z1 - z0) * s; B.d.quad([x - l / 2 + 0.05, y + 0.004, z + 0.1], [x + l / 2 - 0.05, y + 0.004, z + 0.1], [x + l / 2 - 0.05, y + 0.004, z - 0.1], [x - l / 2 + 0.05, y + 0.004, z - 0.1], ton(k, 0.62)); } }); } };
