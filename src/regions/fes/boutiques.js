/**
 * Les échoppes de Fès [P] : une niche surélevée dans le mur, un volet qui sert de comptoir, l'autre d'auvent.
 * Le marchand s'y assied au milieu de tout, sans jamais se lever. Chaque rue a son métier ; la foule lit PLACES pour les occuper.
 */
import { C, ton, melange } from '../../monde/batiments/outils.js';
import * as E from '../../monde/batiments/elements.js';

const CEDRE = 0x6b4a30, CLAIR = 0x8d6844;
/** Rue → métiers qu'on y trouve. */
export const METIERS = {
  attarine: ['epices', 'epices', 'parfums', 'epices', 'cire'], seffarine: ['cuivre', 'cuivre', 'cuivre', 'fer'], teinturiers: ['laine', 'laine', 'soie', 'laine'], ceinture_o: ['livres', 'livres', 'cuir', 'parfums'],
  talaa_kebira: ['soie', 'babouches', 'poterie', 'olives', 'babouches', 'grain', 'laine', 'cuir'], talaa_seghira: ['grain', 'olives', 'poterie', 'babouches'], quai_n: ['cuir', 'cuir', 'babouches'], ouest: ['bois', 'bois'], andalous: ['olives', 'poterie', 'grain'], pont_s: ['grain', 'olives'], est_mosquee: ['cire', 'livres', 'parfums'],
};
const LAINES = [0x8e3b30, 0xb98a3c, 0x35506a, 0x5b7048, 0xd9cbb0, 0x6d3f56, 0xb5633a, 0x2f3d52];
const EPICES = [0xb5762f, 0x8f3324, 0x6b4a2c, 0xc9a13e, 0x7a7a3e, 0x9d5a34, 0xd3c08e, 0x54402e];
export const PLACES = [];

/** Au nu du mur (z = 0), centrée en x ; largeur l. m : la maison ; bas : hauteur du comptoir. */
export function boutique(B, x, l, metier, r, m) {
  const bas = 0.72, h = 1.72, z = 0.02, a = l / 2, bois = r.parmi([CEDRE, CLAIR, 0x5c6a55, 0x6a5038]), fond = 0x2a1f19; B.pose(x, 0, 0);
  // Le creux : un fond noir qui s'éclaire à peine, des flancs, deux étagères
  B.d.quad([-a, bas, z], [a, bas, z], [a, bas + h, z], [-a, bas + h, z], ton(fond, 3.2), ton(fond, 3.2), ton(fond, 1.5), ton(fond, 1.5));
  for (const s of [-1, 1]) B.d.boite(s * (a + 0.06), bas - 0.1, 0.09, 0.15, h + 0.2, 0.2, ton(bois, 0.85), { haut: bois, faces: 'EOSH' });
  B.d.boite(0, bas + h, 0.11, l + 0.4, 0.17, 0.26, bois, { faces: 'EOSHB' }); B.g.boite(0, -2, 0.26, l + 0.1, bas + 1.95, 0.54, ton(m.mur, 0.62), { haut: ton(m.mur, 0.9), faces: 'EOSH' }); B.solide(0, -2, 0.26, l + 0.1, bas + 2, 0.56);
  B.d.boite(0, bas - 0.06, 0.32, l + 0.22, 0.08, 0.74, CLAIR, { haut: ton(CLAIR, 1.05), faces: 'EOSHB' });
  const v = r.entre(0.55, 0.8); B.d.pose(0, bas + h + 0.14, 0.12, 0, r.entre(0.18, 0.42)); B.d.boite(0, 0, v / 2, l + 0.1, 0.055, v, ton(bois, 0.9), { haut: bois, faces: 'EOSNHB' }); B.d.fin(); // le volet du haut
  for (const s of [-1, 1]) B.f.poutre([s * a, bas + h * 0.72, 0.18], [s * (a - 0.05), bas + h + 0.02, v * 0.9], 0.05, CEDRE);
  if (r.chance(0.35)) B.t.tissu([a + 0.1, bas + h + 0.5, 0.05], [-a - 0.1, bas + h + 0.5, 0.05], [-a - 0.2, bas + h - 0.05, 1.35], [a + 0.2, bas + h - 0.05, 1.35], 8, 2, melange(r.parmi(LAINES), 0xb59a72, 0.55), 0.06, (u, w) => w * 0.3);
  for (const y of [0.62, 1.14]) B.d.boite(0, bas + y, 0.1, l - 0.05, 0.035, 0.2, ton(CEDRE, 0.8), { faces: 'SHB' });
  MARCHANDISE[metier](B, a, bas, r); if (r.chance(0.5)) E.corpsLanterne(B, r.entre(-0.4, 0.4) * l, bas + h - 0.42, 0.36, 1);
  const p = B.monde(r.entre(-0.25, 0.25) * l, bas, 0.34); PLACES.push({ ...p, metier, rue: m.rue, l }); B.fin();
}

const rang = (l, n, f) => { for (let i = 0; i < n; i++) f(-l + ((i + 0.5) / n) * 2 * l, i); };
const jatte = (B, x, y, z, k, coul) => B.d.tour(x, y, z, [[k * 0.55, 0, C.terre], [k, k * 0.55, C.terre], [k * 0.94, k * 0.6, ton(coul, 0.85)], [k * 0.5, k * 1.0, coul], [0, k * 1.35, ton(coul, 1.12)]], 10, coul);
const MARCHANDISE = {
  epices(B, a, y, r) { rang(a - 0.05, Math.round(a * 5.2), (x, i) => jatte(B, x, y + 0.03, 0.5 + 0.04 * (i % 2), 0.15, EPICES[(i * 3 + (r() * 3 | 0)) % 8])); for (const h of [0.66, 1.18]) rang(a - 0.1, Math.round(a * 6), (x, i) => E.pot(B, x, y + h, 0.12, 0.07, r.entre(0.12, 0.22), r.parmi([C.terre, 0x8d7a5e, 0x6f8a80]))); for (let i = 0; i < 3; i++) B.d.poutre([-a + 0.3 + i * 0.3, y + 1.68, 0.3], [-a + 0.3 + i * 0.3, y + 1.3, 0.3], 0.09, r.parmi([0x8a5a2c, 0x9a3d28, 0x7a7a4a])); },
  parfums(B, a, y, r) { for (const h of [0.03, 0.66, 1.18]) rang(a - 0.08, Math.round(a * 7), (x, i) => B.d.tour(x, y + h, h < 0.1 ? 0.45 : 0.12, [[0.045, 0, 0x5f7f86], [0.055, 0.07, r.parmi([0x6f8a90, 0x8a7a4c, 0x7d5a48, 0xa9b0a0])], [0.018, 0.12, C.laiton], [0.02, 0.19, C.laiton]], 7, 0x6f8a90)); },
  cire(B, a, y, r) { rang(a, Math.round(a * 11), (x) => B.d.poutre([x, y + 1.62, 0.26], [x + 0.01, y + 1.62 - r.entre(0.4, 0.8), 0.26], 0.045, 0xe2cf9c)); rang(a - 0.1, 5, (x) => B.d.boite(x, y + 0.03, 0.42, 0.24, 0.12, 0.18, 0xc99a45, { faces: 'EOSNH' })); rang(a - 0.1, Math.round(a * 4), (x) => B.d.boite(x, y + 0.66, 0.12, 0.2, r.entre(0.08, 0.2), 0.16, r.parmi([0xc99a45, 0xe2cf9c, 0xb07f38]), { faces: 'EOSNH' })); },
  cuivre(B, a, y, r) { const k = () => ton(r.chance(0.6) ? C.cuivre : C.laiton, r.entre(0.7, 1.05)); rang(a - 0.15, Math.round(a * 2.6), (x) => { const q = k(), R = r.entre(0.17, 0.27); B.d.pose(x, y + 1.32, 0.13, 0, Math.PI / 2 - 0.1); B.d.tour(0, 0, 0, [[R * 0.97, 0, ton(q, 0.6)], [R, 0.03, ton(q, 1.15)], [R * 0.88, 0.035, ton(q, 1.05)], [R * 0.78, 0.012, ton(q, 0.7)], [R * 0.3, 0.012, ton(q, 0.95)], [0, 0.03, ton(q, 1.15)]], 18, q); B.d.fin(); }); rang(a - 0.1, Math.round(a * 4), (x) => { const q = k(), R = r.entre(0.07, 0.1); B.d.tour(x, y + 0.66, 0.13, [[R * 0.6, 0, ton(q, 0.6)], [R, R * 1.1, q], [R * 0.4, R * 2, ton(q, 0.8)], [R * 0.55, R * 2.8, ton(q, 1.1)]], 10, q); }); rang(a - 0.1, Math.round(a * 2.8), (x) => { const q = k(), R = r.entre(0.12, 0.2); B.d.tour(x, y + 0.03, 0.45, [[R * 0.7, 0, ton(q, 0.6)], [R, R * 0.8, q], [R * 0.55, R * 1.5, ton(q, 0.8)], [R * 0.62, R * 1.7, ton(q, 1.1)]], 12, q); }); },
  fer(B, a, y, r) { rang(a - 0.1, Math.round(a * 5), (x) => B.d.poutre([x, y + 1.6, 0.2], [x + r.entre(-0.04, 0.04), y + r.entre(0.8, 1.1), 0.22], r.entre(0.04, 0.07), ton(C.fer, 1.4))); rang(a - 0.2, 3, (x) => B.d.boite(x, y + 0.03, 0.44, 0.22, r.entre(0.1, 0.2), 0.16, ton(C.fer, 1.1))); for (const h of [0.66, 1.18]) rang(a - 0.1, Math.round(a * 4), (x) => { if (r.chance(0.5)) E.pot(B, x, y + h, 0.12, 0.08, r.entre(0.12, 0.2), ton(C.fer, 1.5)); else B.d.boite(x, y + h, 0.12, r.entre(0.14, 0.26), r.entre(0.06, 0.14), 0.15, r.parmi([ton(C.fer, 1.6), ton(C.laiton, 0.7), 0x5a4030]), { faces: 'EOSNH' }); }); },
  laine(B, a, y, r) { rang(a, Math.round(a * 5.5), (x) => { const c = r.parmi(LAINES), L = r.entre(0.6, 0.95); B.d.poutre([x - 0.05, y + 1.64, 0.32], [x - 0.04, y + 1.64 - L, 0.34], 0.1, c, ton(c, 0.8)); B.d.poutre([x + 0.05, y + 1.64, 0.32], [x + 0.03, y + 1.66 - L, 0.36], 0.1, ton(c, 1.1), ton(c, 0.85)); }); rang(a - 0.1, 5, (x) => B.d.coussin(x, y + 0.02, 0.46, 0.17, 0.22, r.parmi(LAINES))); },
  soie(B, a, y, r) { for (const h of [0.02, 0.66, 1.18]) rang(a - 0.12, Math.round(a * 3.4), (x) => { for (let j = 0, n = r.entier(2, 4); j < n; j++) B.d.boite(x, y + h + j * 0.09, h < 0.1 ? 0.42 : 0.12, 0.46, 0.085, h < 0.1 ? 0.3 : 0.18, melange(r.parmi(LAINES), 0xc9b48a, 0.25), { faces: 'EOSNH', arr: 0.03 }); }); },
  babouches(B, a, y, r) { for (const h of [0.6, 1.0, 1.4]) rang(a - 0.08, Math.round(a * 5), (x) => { const c = r.parmi([0xd6a83c, 0xe0c88a, 0x9a3d2c, 0xd9cfb8]); B.f.pose(x, y + h, 0.2, 0, 0.9); for (const s of [-1, 1]) B.f.boite(s * 0.055, 0, 0, 0.085, 0.045, 0.23, c, { haut: ton(c, 1.1), faces: 'EOSNH', arr: 0.02 }); B.f.fin(); }); rang(a - 0.15, 4, (x) => B.d.boite(x, y + 0.03, 0.44, 0.3, 0.06, 0.26, 0xb98a4c)); },
  cuir(B, a, y, r) { rang(a - 0.15, Math.round(a * 2.8), (x) => { const c = r.parmi([0x8a5230, 0xa86f3c, 0x5e3a28, 0xc09a5c]); B.d.quad([x - 0.24, y + 0.75, 0.24], [x + 0.2, y + 0.68, 0.24], [x + 0.17, y + 1.6, 0.2], [x - 0.18, y + 1.62, 0.2], ton(c, 0.75), ton(c, 0.8), c, c); }); rang(a - 0.2, 3, (x) => { for (let j = 0; j < 4; j++) B.d.boite(x + r.entre(-0.03, 0.03), y + 0.02 + j * 0.05, 0.44, 0.44, 0.05, 0.34, r.parmi([0x8a5230, 0xa86f3c, 0x6e4530]), { faces: 'EOSH', arr: 0.02 }); }); },
  livres(B, a, y, r) { for (const h of [0.02, 0.66, 1.18]) rang(a - 0.14, Math.round(a * 3.6), (x) => { for (let j = 0, n = r.entier(2, 5); j < n; j++) B.d.boite(x + r.entre(-0.03, 0.03), y + h + j * 0.062, h < 0.1 ? 0.42 : 0.12, r.entre(0.26, 0.34), 0.058, 0.2, r.parmi([0x6e3a2a, 0x4a3a2c, 0x7d5a34, 0x3f4a44, 0x8c6a44]), { faces: 'EOSNH', arr: 0.012 }); }); },
  poterie(B, a, y, r) { for (const h of [0.02, 0.66, 1.18]) rang(a - 0.12, Math.round(a * 3.4), (x) => E.pot(B, x, y + h, h < 0.1 ? 0.45 : 0.13, r.entre(0.09, h < 0.1 ? 0.18 : 0.12), r.entre(0.16, 0.34), r.parmi([C.terre, 0x52708a, 0x6f8f7a, 0xc9b894, C.brique]))); },
  olives(B, a, y, r) { rang(a - 0.08, Math.round(a * 3.2), (x, i) => jatte(B, x, y + 0.03, 0.47, 0.23, [0x4d5a2c, 0x2c2226, 0x7c6a34, 0x8a3f3a, 0xc9b46a][(i + (r() * 2 | 0)) % 5])); for (const s of [-1, 0.2]) E.jarre(B, s * a * 0.6, y + 0.65, 0.14, 0.4, C.terre); rang(a - 0.1, Math.round(a * 4.5), (x) => E.pot(B, x, y + 1.18, 0.12, 0.08, r.entre(0.14, 0.26), r.parmi([C.terre, 0x6f8f7a, 0x8d7a5e]))); },
  grain(B, a, y, r) { rang(a - 0.15, Math.round(a * 2.8), (x) => E.sac(B, x, y + 0.02, 0.42, 0.42, r.parmi([0xc9a35c, 0xb58a50, 0xd8c69a, 0x8a6a44]))); rang(a - 0.15, 4, (x) => E.pot(B, x, y + 0.66, 0.12, 0.1, 0.24, C.terre)); rang(a - 0.1, Math.round(a * 3.6), (x) => E.panier(B, x, y + 1.18, 0.13, 0.11, 0.13, 0x9a7a4a, r.parmi([0xc9a35c, 0x7a5a34, 0xd8c69a]))); },
  bois(B, a, y, r) { rang(a - 0.05, Math.round(a * 5), (x) => B.d.poutre([x, y + 0.05, 0.3], [x + r.entre(-0.1, 0.1), y + r.entre(1, 1.6), 0.1], r.entre(0.06, 0.12), r.parmi([CLAIR, 0xa07b56, CEDRE]))); rang(a - 0.3, 2, (x) => E.corpsLanterne(B, x, y + 0.7, 0.3, 1)); },
};
