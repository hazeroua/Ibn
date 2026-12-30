// Cour de la Zitouna : marbres antiques, galerie sud (la seule de l'époque [H]), bassin d'ablutions [P], margelle de la citerne, portes sur la place.
import { C, alea, de, melange, ton } from './outils.js';
import * as E from './elements.js';
import { arcFer } from './mosquee_salle.js';
import { COUR, NEFS, SALLE } from './mosquee_plan.js';

const PIED = 0x9c7c55, CLAIR = 0xefd9b0;
/** Bassin où l'on se lave : centre, rayon, et tabourets de pierre tout autour. */
export const BASSIN = { x: -4.6, z: -15.4, r: 1.7, places: 12 };

export function cour(B) {
  const r = alea(311), { x0, x1, z0, z1 } = COUR, fin = SALLE.z0 - 0.8;
  // Dallage : plaques de marbre de toutes provenances, jamais de la même taille ni de la même pierre ; au-dessus du relief de la terre des rues
  const tons = [0xcfc2ab, 0xbfb29c, 0xd9ccb4, 0xb5a78f, 0xc9b7a2, 0xa9a596].map((c) => de(c, 'pierre_lisse')), nz = 15, dz = (fin - z0) / nz;
  for (let j = 0; j < nz; j++) for (let x = x0; x < x1 - 0.05;) {
    let l = 1.1 + r() * 1.9; if (x1 - x - l < 0.9) l = x1 - x; const a = x, b = x + l, za = z0 + j * dz, zb = za + dz, k = ton(tons[Math.floor(r() * 6)], 0.78 + r() * 0.2), J = 0.018;
    B.chez((a + b) / 2, za, () => { B.g.quad([a, 0.058, zb], [b, 0.058, zb], [b, 0.058, za], [a, 0.058, za], ton(k, 0.55)); B.g.quad([a + J, 0.063, zb - J], [b - J, 0.063, zb - J], [b - J, 0.063, za + J], [a + J, 0.063, za + J], k, ton(k, 0.95), ton(k, 1.05), k); });
    x = b;
  }
  galerie(B); bassin(B);
  // Margelle de la citerne : marbre usé par la corde
  B.chez(-28, -12, () => { B.g.tour(-28, 0, -12, [[0.62, 0, C.pierre], [0.6, 0.1, C.pierreClaire], [0.5, 0.2, C.pierreClaire], [0.5, 0.7, C.pierreClaire], [0.58, 0.82, C.blanc], [0.36, 0.84, C.blanc], [0.34, 0.4, C.ombre], [0, 0.3, C.ombre]], 16, C.pierreClaire); B.rond(-28, 0, -12, 0.6, 0.84); B.d.tour(-27.1, 0.03, -11.5, [[0.13, 0, C.cuivre], [0.17, 0.2, C.cuivre], [0.15, 0.26, C.laiton], [0.12, 0.2, C.ombre], [0, 0.18, C.ombre]], 20, C.cuivre); for (let i = 0; i < 9; i++) B.d.poutre([-27.1 + Math.cos(i * 0.7) * 0.24, 0.05 + i * 0.004, -11.5 + Math.sin(i * 0.7) * 0.24], [-27.1 + Math.cos(i * 0.7 + 0.7) * 0.24, 0.054 + i * 0.004, -11.5 + Math.sin(i * 0.7 + 0.7) * 0.24], 0.022, C.paille); });
  // Banc de pierre au pied du mur nord : on y attend l'heure
  for (const x of [-30, -20, -10, 0]) B.chez(x, z0, () => E.banc(B, x, z0 + 0.3, 5.6, C.pierreClaire));
  // Réparation en cours : trois dalles neuves, le sable et la planche de l'ouvrier
  B.chez(-36, -10, () => { for (let i = 0; i < 3; i++) B.d.boite(-36.4 + i * 0.05, 0.03 + i * 0.09, -9 - i * 0.04, 1.1, 0.08, 0.8, tons[i]); B.d.tour(-34.9, 0.02, -9.2, [[0.6, 0, C.sable], [0.42, 0.14, C.sable], [0, 0.32, C.sable]], 9, C.sable); B.d.boite(-35.6, 0.03, -10.4, 1.6, 0.04, 0.22, C.bois, { arr: 0.01 }); });
}

/** Galerie sud : colonnes antiques, arcs blancs, plafond de bois ; on s'y déchausse. */
function galerie(B) {
  const z = COUR.z1, H = 5.2, prof = SALLE.z0 - 0.8 - z;
  for (const n of NEFS) B.chez(n.cx, z, () => {
    const g = B.g; B.pose(n.cx, 0, z);
    B.pose(0, 2.75, 0); arcFer(g, { l: n.l, h: H - 2.75 + (n.axiale ? 1 : 0), e: 0.5, R: n.axiale ? 1.95 : 1.44, coul: ton(C.chaux, 0.8), haut: C.blanc }); B.fin(); if (n.axiale) { g.boite(0, H + 0.9, 0, n.l, 0.12, 0.56, C.blanc, { faces: 'EOSNHB', arr: 0.03 }); for (const s of [-1, 1]) g.boite(s * (n.l / 2 - 0.02), H, 0, 0.04, 0.95, 0.5, C.chaux, { faces: 'EO', arr: 0 }); }
    const m = [0xcfc6b6, 0xb9a898, 0xa9a69c][Math.abs(Math.round(n.cx)) % 3], X = -n.l / 2; g.tour(X, 0, 0, [[0.36, 0, C.pierre], [0.36, 0.12, C.pierreClaire], [0.27, 0.24, C.pierreClaire], [0.25, 0.3, ton(m, 0.8)], [0.24, 1.4, m], [0.215, 2.25, m], [0.26, 2.32, C.pierreClaire], [0.4, 2.62, C.pierreClaire], [0.42, 2.76, C.blanc]], 10, m); B.solide(X, 0, 0, 0.55, H, 0.5);
    g.boite(0, H - 0.02, prof / 2, n.l, 0.3, prof, ton(C.boisSombre, 0.8), { dessus: ton(C.brique, 0.9), faces: 'SNHB', arr: 0 }); for (let k = 0; k < 3; k++) g.boite(-n.l / 2 + (k + 0.5) * n.l / 3, H - 0.2, prof / 2, 0.14, 0.2, prof, C.boisSombre, { faces: 'EOB', arr: 0 });
    B.solide(0, H, prof / 2, n.l, 0.3, prof); if (Math.round(n.cx * 2) % 3 === 0) { B.pose(0, 0, prof, Math.PI); B.fin(); }
    B.fin();
  });
  E.merlons(B, COUR.x0, COUR.x1, H + 0.3, z, 0.4, CLAIR, { l: 0.6, h: 0.42, vide: 0.5 });
}

/** Bassin rond, becs de cuivre et tabourets de pierre, rigole. */
function bassin(B) {
  const { x, z, r, places } = BASSIN;
  B.chez(x, z, () => {
    B.pose(x, 0, z); const g = B.g, p = C.pierreClaire;
    g.tour(0, 0, 0, [[r, 0, ton(p, 0.7)], [r, 0.12, ton(p, 0.8)], [r - 0.12, 0.2, p], [r - 0.12, 0.72, p], [r, 0.8, C.blanc], [r, 0.88, C.blanc], [r - 0.22, 0.9, C.blanc], [r - 0.24, 0.7, C.eau], [0, 0.7, C.eau]], 28, p); B.rond(0, 0, 0, r, 0.9);
    B.d.tour(0, 0.6, 0, [[0.2, 0, C.pierre], [0.13, 0.6, p], [0.5, 0.78, C.blanc], [0.46, 0.74, C.eau], [0, 0.76, C.eau]], 16, p);
    g.tour(0, 0, 0, [[r + 0.62, 0.065, ton(C.pierre, 0.5)], [r + 0.4, 0.067, ton(C.pierre, 0.42)], [r, 0.067, ton(C.pierre, 0.5)]], 28, C.pierre);
    for (let i = 0; i < places; i++) { B.pose(0, 0, 0, (i / places) * Math.PI * 2); B.d.poutre([0, 0.56, r - 0.12], [0, 0.54, r + 0.06], 0.045, C.laiton); g.tour(0, 0, r + 1.02, [[0.2, 0, ton(p, 0.7)], [0.19, 0.3, p], [0.17, 0.34, C.blanc], [0, 0.33, C.blanc]], 9, p); B.rond(0, 0, r + 1.02, 0.2, 0.33); B.fin(); }
    // Un gobelet de cuivre, deux seaux, un linge mouillé
    B.d.tour(1.2, 0.9, 1.0, [[0.045, 0, C.cuivre], [0.055, 0.1, C.cuivre], [0.045, 0.09, C.ombre], [0, 0.02, C.ombre]], 9, C.cuivre); for (const [u, v] of [[2.9, 1.2], [3.2, 0.7]]) B.d.tour(u, 0.03, v, [[0.13, 0, C.bois], [0.17, 0.3, C.boisClair], [0.15, 0.29, C.ombre], [0.13, 0.2, C.eau], [0, 0.2, C.eau]], 20, C.bois);
    B.fin();
  });
}

/** Porte de la place à la cour, vantaux ouverts, seuil de marbre usé et trois marches vers le bas. Repère de la façade : dehors vers +z. */
export function porteOuverte(B, X, h) {
  B.chez(X, 0, () => {
    B.pose(X, 0, -0.4); const g = B.g, l = 4, o = 2, hn = 3;
    g.murArc({ l, h, e: 0.8, ouv: o, hn, n: 8, coul: PIED, haut: CLAIR, dedans: ton(C.pierreClaire, 0.75), brise: 1 }); const w = (l - o) / 2; for (const s of [-1, 1]) B.solide(s * (o / 2 + w / 2), 0, 0, w, h, 0.8); B.solide(0, 4.1, 0, o, h - 4.1, 0.8);
    B.bloc(0, 0, 0, o, 0.72, 0.8, C.pierreClaire, { faces: 'SNH', dessus: melange(C.pierreClaire, C.blanc, 0.6), arr: 0.04 }); B.marches(0, 0, -1.35, 0.72, -0.4, 2.8, C.pierreClaire, true, 0.24);
    E.bandeau(B.d, { hn, R: o / 2, S: o / 2 + 0.34, z: 0.4, ep: 0.09, blocs: 11, brise: 1, coul: (k) => (k % 2 ? ton(C.brique, 0.95) : C.chaux) }); for (const s of [-1, 1]) for (let j = 0; j < 5; j++) B.d.boite(s * 1.17, 0.72 + j * 0.456, 0.45, 0.34, 0.456, 0.1, j % 2 ? ton(C.brique, 0.95) : C.chaux, { faces: 'EOS' });
    // Vantaux de bois clouté, rabattus dans l'épaisseur et le long du mur intérieur
    for (const s of [-1, 1]) { B.d.boite(s * 0.96, 0.74, -0.78, 0.07, 3, 0.96, ton(C.vertPorte, 0.75), { haut: C.vertPorte, arr: 0.012 }); for (let j = 0; j < 5; j++) for (let k = 0; k < 3; k++) E.bille(B.f, s * 0.915, 1.1 + j * 0.55, -1.08 + k * 0.3, 0.028, C.fer, 6); }
    B.fin();
  });
}
