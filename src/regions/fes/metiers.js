/**
 * Ce que la ville fabrique dehors : tanneries, écheveaux des teinturiers, souk couvert de lattes, et tout ce qui traîne dans les rues.
 * [H] chaux et fiente de pigeon aux tanneries, teinturiers au bord de l'oued, dinandiers près de la mosquée. [P] pour les scènes.
 */
import { C, ton, melange, alea } from '../../monde/batiments/outils.js';
import * as E from '../../monde/batiments/elements.js';
import { rues } from './maisons.js';
import { BRIQUE, CEDRE, CEDRE_CLAIR, PISE } from './formes.js';

const PI = Math.PI, LAINES = [0x8e2f26, 0xc08a2e, 0x2f4f74, 0x5b7048, 0xd9cbb0, 0x6d3556, 0xb8602f, 0x1f2f4a];
export const rue = (id) => rues.find((u) => u.id === id);

/** Points d'une rue tous les `pas` mètres : { x, z, a (sens de la marche), s }. */
export function leLong(id, pas, debut = 0) {
  const P = rue(id).ligne.points, L = []; let s = 0, but = debut;
  for (let i = 1; i < P.length; i++) { const dx = P[i].x - P[i - 1].x, dz = P[i].z - P[i - 1].z, l = Math.hypot(dx, dz); while (but <= s + l && l > 0) { const t = (but - s) / l; L.push({ x: P[i - 1].x + dx * t, z: P[i - 1].z + dz * t, a: Math.atan2(dx, dz), s: but }); but += pas; } s += l; }
  return L;
}
/** Point au bord d'une rue : à `s` mètres du début, du côté c, à d mètres du mur ; `a` regarde la rue. */
export function bord(id, s, c, d = 0.6) { const u = rue(id), p = leLong(id, 1e6, s)[0] ?? leLong(id, 1e6, 0)[0], nx = Math.cos(p.a) * c, nz = -Math.sin(p.a) * c, e = u.l / 2 - d; return { x: p.x + nx * e, z: p.z + nz * e, a: Math.atan2(-nx, -nz) }; }

/** Les tanneries : un damier de cuves dans un creux, les peaux sur toutes les terrasses. Repère : centre, 26 × 24 m. */
export function tanneries(B, r) {
  const NX = 9, NZ = 8, U = 2.36, V = 2.3, h = 0.72, terre = 0xa68f6e; B.enMatiere('chaux');
  const TEINTES = [0xe9e3d2, 0xe2dac4, 0xcdbf9c, 0xa8946a, 0xa88850, 0x966640, 0x7f4234, 0x6a302a, 0x523426, 0x3a2a22, 0x3c4a3a, 0x2f3b48];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
    const x = (i - (NX - 1) / 2) * U - 1 + r.entre(-0.13, 0.13), z = (j - (NZ - 1) / 2) * V + 0.6 + (i % 2) * 0.16 + r.entre(-0.12, 0.12); if (r.chance(0.07)) continue;
    const g = i + j * 0.6, q = TEINTES[Math.max(0, Math.min(11, Math.floor((g / (NX + NZ * 0.6)) * 12 + r.entre(-1.4, 1.4))))], R = r.entre(0.86, 0.98), k = ton(melange(terre, q, 0.18), r.entre(0.85, 1.05));
    B.g.tour(x, 0, z, [[R + 0.26, 0, ton(k, 0.7)], [R + 0.22, h, k], [R, h + 0.03, ton(k, 1.12)], [R - 0.03, h - 0.08, melange(k, q, 0.7)]], 18, k); B.d.tour(x, h - 0.06, z, [[R, 0, ton(q, 0.72)], [R * 0.7, 0.001, ton(q, 0.95)], [0, 0.002, ton(q, 1.05)]], 18, q);
    if (r.chance(0.5)) { const a = r() * 6, w = r.entre(0.35, 0.6); B.g.quad([x + Math.cos(a) * (R + 0.1), h + 0.005, z + Math.sin(a) * (R + 0.1)], [x + Math.cos(a - w) * (R + 0.55), h - 0.09, z + Math.sin(a - w) * (R + 0.55)], [x + Math.cos(a - w * 0.5) * (R + 0.8), h - 0.09, z + Math.sin(a - w * 0.5) * (R + 0.8)], [x + Math.cos(a) * (R + 0.5), h - 0.09, z + Math.sin(a) * (R + 0.5)], ton(q, 0.6)); } // ce qui a débordé
    if (r.chance(0.3)) { const a = r() * 6; B.d.quad([x + Math.cos(a) * 1.05, h + 0.06, z + Math.sin(a) * 1.05], [x + Math.cos(a + 0.7) * 1.08, h + 0.05, z + Math.sin(a + 0.7) * 1.08], [x + Math.cos(a + 0.8) * 0.5, h - 0.16, z + Math.sin(a + 0.8) * 0.5], [x + Math.cos(a - 0.1) * 0.5, h - 0.16, z + Math.sin(a - 0.1) * 0.5], ton(q, 0.7)); }
  }
  B.g.boite(-1, 0, 0.6, NX * U + 0.3, h - 0.1, NZ * V + 0.3, ton(terre, 0.75), { haut: ton(terre, 0.95), arr: 0.05 }); B.solide(-1, 0, 0.6, NX * U + 0.3, h, NZ * V + 0.3); for (const s of [-1, 1]) B.marches(s * 5, 0, 11, 0.6, 10, 1.6, terre);
  // Appentis des tanneurs au nord, toit plat où sèchent les peaux
  for (let i = 0; i < 6; i++) { B.pose(-10.4 + i * 4.1, 0, -10.6); B.g.murArc({ l: 4.12, h: 3.3, e: 0.5, ouv: 2.9, hn: 1.7, coul: ton(PISE, 0.7), haut: PISE, brise: 0.8, cotes: i % 5 === 0 }); B.fin(); if (i) B.solide(-12.4 + i * 4.1, 0, -10.6, 1.1, 3.3, 0.5); }
  B.bloc(0, 3.3, -11.2, 25, 0.35, 1.8, ton(PISE, 0.8), { haut: PISE, faces: 'EOSNHB' });
  const peau = (x, y, z, a, coul) => { const w = r.entre(0.5, 0.75), l = r.entre(0.8, 1.15); B.pose(x, y, z, a); B.t.tissu([-w / 2, 0, 0], [w / 2, 0.03, 0], [w * 0.62, -l, 0.05], [-w * 0.6, -l * 0.94, 0.05], 2, 3, (i, j) => ton(coul, 0.85 + 0.1 * ((i + j) % 3)), 0.03, (u, v) => v * 0.18); B.fin(); };
  const CUIRS = [0xb9824a, 0xc9a15c, 0x8a5230, 0xd8c6a0, 0x9c4a30, 0xa87038];
  for (const [x0, z0, x1, z1, y] of [[-12.2, -10.9, 12.2, -10.9, 5.1], [12.3, -9, 12.3, 10, 2.5], [-12.4, -8, -12.4, 10, 2.6]]) {
    const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), n = Math.round(L / 4); for (let i = 0; i <= n; i++) { const t = i / n; B.d.poutre([x0 + (x1 - x0) * t, y > 4 ? 3.6 : 0, z0 + (z1 - z0) * t], [x0 + (x1 - x0) * t, y + 0.1, z0 + (z1 - z0) * t], 0.1, CEDRE); }
    B.d.poutre([x0, y, z0], [x1, y, z1], 0.08, CEDRE_CLAIR); for (let s = 0.5; s < L - 0.4; s += r.entre(0.75, 1.1)) peau(x0 + ((x1 - x0) * s) / L, y - 0.02, z0 + ((z1 - z0) * s) / L, a, r.parmi(CUIRS));
  }
}

/** Écheveaux tendus d'un mur à l'autre, encore gouttants : la rue change de ciel. */
export function teinturiers(B, H, r) {
  for (const p of leLong('teinturiers', 3.1, 4)) {
    if (r.chance(0.12)) continue; const l = rue('teinturiers').l + 0.4, y = H(p.x, p.z); B.ici(p.x, p.z).pose(p.x, y, p.z, p.a + r.entre(-0.12, 0.12)); const h = r.entre(3.6, 4.6); B.d.poutre([-l / 2, h + 0.1, 0], [l / 2, h, 0.05], 0.1, CEDRE);
    const c = r.parmi(LAINES), c2 = r.parmi(LAINES); const tombe = r.entre(0.7, 1.05);
    for (let x = -l / 2 + 0.45; x < l / 2 - 0.35; x += r.entre(0.15, 0.24)) {
      if (r.chance(0.07)) { x += 0.3; continue; } const k = melange(c, r.chance(0.85) ? 0xd9cbb0 : c2, r.entre(0, 0.34)), d = tombe * r.entre(0.86, 1.12);
      for (let n = 0; n < 3; n++) { const X = x + (n - 1) * 0.045, w = 0.027, t = ton(k, [0.74, 1.06, 0.86][n]), f = (n - 1) * 0.035, y = h - d + 0.05 * Math.abs(n - 1); B.t.tissu([X - w, h + 0.07, 0.05 + n * 0.02], [X + w, h + 0.07, 0.05 + n * 0.02], [X + w + f, y, 0.03 + n * 0.03], [X - w + f, y, 0.03 + n * 0.03], 1, 3, (i, j) => ton(t, 1.06 - j * 0.1), 0, (u, v) => v * 0.3); }
      B.f.poutre([x - 0.08, h - d * 0.3, 0.08], [x + 0.08, h - d * 0.3 + 0.01, 0.08], 0.03, ton(k, 0.6));
    }
    B.fin();
  }
  for (const [s, c] of [[14, 1], [38, -1], [66, 1], [88, -1]]) { const p = bord('teinturiers', s, c, 1.1), q = r.parmi(LAINES); B.ici(p.x, p.z).pose(p.x, H(p.x, p.z), p.z, p.a); B.g.tour(0, 0, 0, [[0.72, 0, 0x7a6248], [0.8, 0.8, 0x97795a], [0.7, 0.82, 0x97795a], [0.66, 0.66, ton(q, 0.6)]], 14, 0x97795a); B.d.tour(0, 0.68, 0, [[0.7, 0, ton(q, 0.55)], [0, 0.002, ton(q, 0.8)]], 14, q); B.d.poutre([0.1, 0.6, 0], [0.7, 1.7, 0.2], 0.05, CEDRE_CLAIR); B.rond(0, 0, 0, 0.8, 0.85); B.fin(); }
}

/** Couverture de lattes et de roseaux du souk : le soleil tombe en barreaux. */
export function couvert(B, H, id, r, { h = 4.7, pas = 2.5, trous = 0.18 } = {}) {
  const l = rue(id).l + 0.7, P = leLong(id, pas, 1.2);
  P.forEach((p, i) => {
    const y = H(p.x, p.z) + h; B.ici(p.x, p.z).pose(p.x, y, p.z, p.a); B.d.poutre([-l / 2, 0, 0], [l / 2, 0.05, 0], 0.17, CEDRE); if (i % 2 === 0) for (const s of [-1, 1]) B.d.poutre([s * (l / 2 - 0.05), -0.9, 0], [s * (l / 2 - 0.8), -0.06, 0], 0.1, CEDRE);
    if (i % 3 === 1) { B.d.poutre([0, 0, 0], [0, -0.75, 0], 0.03, C.fer); E.corpsLanterne(B, 0, -1.25, 0, 1.7); }
    const q = P[i + 1]; if (q && !r.chance(trous)) { const dy = H(q.x, q.z) + h - y, n = Math.round(l / 0.24); for (let k = 0; k < n; k++) { if (r.chance(0.1)) continue; const x = -l / 2 + (k + 0.5) * (l / n); B.d.poutre([x, 0.12, -0.1], [x + r.entre(-0.05, 0.05), 0.12 + dy, pas + 0.12], 0.055, r.chance(0.3) ? 0xa58f5e : CEDRE_CLAIR); } }
    B.fin();
  });
}
/** Treille sur une placette, bancs au pied. */
export function treille(B, H, x, z, a, l, p, r) { const y = H(x, z); B.ici(x, z).pose(x, y, z, a); E.treille(B, 0, 0, 0, l, p, 3.1, r); B.fin(); }

/** Quatre troncs de cèdre équarris, au sceau du sultan, sous une toile, là où ils n'ont rien à faire. */
export function cedresCaches(B, H, p, r) {
  B.ici(p.x, p.z).pose(p.x, H(p.x, p.z), p.z, p.a); for (let i = 0; i < 4; i++) { const y = 0.16 + (i > 2 ? 0.3 : 0), z = i > 2 ? 0 : (i - 1) * 0.32; B.d.poutre([-2.1 + i * 0.1, y, z], [2.1 + i * 0.13, y, z + 0.03], 0.3, ton(0xa9794c, r.entre(0.85, 1.1))); }
  B.t.tissu([-1.7, 0.7, 0], [1.2, 0.72, 0], [1.3, 0.05, 1.05], [-1.8, 0.04, 1.1], 10, 4, 0x8a7a5c, 0.03, 0); B.t.tissu([1.2, 0.72, 0], [-1.7, 0.7, 0], [-1.75, 0.3, -0.62], [1.25, 0.32, -0.62], 8, 2, 0x7e6f54, 0.03, 0); B.solide(0, 0, 0, 4.2, 0.62, 0.95); B.fin();
}

const S = (id, s, c, d, o) => ({ ...bord(id, s, c, d), ...o });
/** Scènes de rue, même écriture que monde/decors : chacune est une petite histoire interrompue. */
export function scenes() {
  const T = [0.4, 0, 0], F = [0.3, 0.25, 0], U = [0.25, 0, 0];
  return [
    S('talaa_kebira', 14, 1, 0.8, { nom: 'le chargement de menthe', sale: U, objets: [['couffin', 0, 0, { plein: 'olives' }], ['couffin', 0.7, 0.1, {}], ['sac', -0.8, 0, { ouvert: 'orge' }], ['crottin', 0.6, 1.2, {}]] }),
    S('talaa_kebira', 46, -1, 0.7, { nom: 'le porteur parti boire', sale: U, objets: [['ballot', 0, 0, { a: 0.1 }], ['ballot', 0.3, 0.05, { y: 0.48, a: 0.3 }], ['babouches', 1.0, 0.2, {}], ['cruche_haute', -0.9, 0.1, {}]] }),
    S('talaa_kebira', 82, 1, 0.8, { nom: 'les jarres du matin', sale: T, objets: [['pyramide_jarres', 0, 0, {}], ['jarre_cassee', 1.4, 0.4, { h: 0.6 }], ['tessons', 1.6, 0.9, { n: 14 }]] }),
    S('talaa_kebira', 124, -1, 0.7, { nom: 'le barbier absent', sale: U, objets: [['banc_rue', 0, 0, { a: 0 }], ['bassine', 0.9, 0.1, {}], ['aiguiere', 1.2, -0.1, {}], ['natte', 0, 0.7, { a: 0, l: 1.6, p: 0.8 }]] }),
    S('talaa_kebira', 158, 1, 0.8, { nom: 'les sacs du moulin', sale: [0.2, 0, 0.1], objets: [['sac', 0, 0, { ouvert: 'ble' }], ['sac', 0.6, 0.1, {}], ['sac', -0.6, 0.05, {}], ['sac', 0.2, 0.4, { couche: true }], ['pelle', 1.2, 0.1, { rx: -0.3 }]] }),
    S('talaa_seghira', 32, -1, 0.7, { nom: 'le bois du four', sale: F, objets: [['branchages', 0, 0, {}], ['buches', 1.1, 0.1, { n: 10 }], ['hache', 0.6, 0.6, {}]] }),
    S('talaa_seghira', 74, 1, 0.7, { nom: 'la partie laissée', sale: U, objets: [['natte', 0, 0.2, { a: 0, l: 1.8, p: 1 }], ['ecuelle', -0.4, 0.2, { plein: 'olives' }], ['ecuelle', 0.4, 0.3, {}], ['pain', 0.1, 0.1, { entame: true }], ['babouches', 0.9, 0.7, {}]] }),
    S('talaa_seghira', 112, -1, 0.7, { nom: 'les briques du voisin', sale: T, objets: [['treteau', 0, 0, { a: 0, l: 1.6, p: 0.6, garni: [], drape: false }], ['planche', 0.9, 0.3, { l: 1.8 }], ['marteau', 0.2, 0.7, {}], ['seau', -1, 0.2, { plein: 'eau' }]] }),
    S('attarine', 16, 1, 0.6, { nom: 'les sacs d’épices', sale: U, objets: [['sac', 0, 0, { ouvert: 'epice', h: 0.6 }], ['sac', 0.55, 0.05, { ouvert: 'safran', h: 0.55 }], ['sac', -0.55, 0.05, { ouvert: 'noix', h: 0.6 }], ['balance', 1.1, 0.1, {}]] }),
    S('attarine', 44, -1, 0.6, { nom: 'un tapis de roses', sale: [0.1, 0, 0], objets: [['natte', 0, 0, { a: 0.05, l: 1.6, p: 0.7 }], ['couffin', 0, 0, { plein: 'oignon' }], ['couffin', 0.7, 0, {}]] }),
    S('seffarine', 14, 1, 1.0, { nom: 'le chaudron de noces', sale: F, objets: [['tas_cuivres', 0, 0, {}], ['marmite', 1.1, 0.2, { t: 2 }], ['marteau', 0.7, 0.8, {}], ['billot', -0.9, 0.3, {}]] }),
    S('seffarine', 34, -1, 1.0, { nom: 'les plateaux à polir', sale: F, objets: [['plat', 0, 0, { t: 1.6 }], ['plat', 0.2, 0.1, { y: 0.06, t: 1.4 }], ['bassine', 0.9, 0.1, {}], ['billot', -0.8, 0, {}], ['marteau', -0.8, 0, { y: 0.45 }]] }),
    S('seffarine', 50, 1, 1.0, { nom: 'le feu du dinandier', sale: [0.2, 0.6, 0], objets: [['foyer_eteint', 0, 0, { k: 0.8 }], ['marmite', 0.8, 0.3, {}], ['sac', -0.9, 0, { ouvert: 'charbon' }]] }),
    S('ceinture_o', 22, 1, 0.7, { nom: 'les livres au soleil', sale: [0.1, 0, 0], objets: [['treteau', 0, 0, { a: 0, l: 1.7, p: 0.6, garni: [] }], ['tas_livres', -0.4, 0, { y: 0.72 }], ['tas_livres', 0.4, 0, { y: 0.72 }]] }),
    S('teinturiers', 26, -1, 1.0, { nom: 'la garance', sale: T, objets: [['sac', 0, 0, { ouvert: 'epice' }], ['cuve', 1.3, 0, { bain: 0x7c2f22 }], ['fil_echeveaux', -0.8, 0.3, { a: 0 }]] }),
    S('teinturiers', 78, -1, 1.0, { nom: 'la laine à laver', sale: T, objets: [['couffin', 0, 0, { plein: 'laine' }], ['couffin', 0.8, 0.1, { plein: 'laine' }], ['sac', -0.7, 0, { ouvert: 'laine' }], ['seau', 0.4, 0.8, { plein: 'eau' }]] }),
    S('quai_n', 30, 1, 0.7, { nom: 'les peaux qui attendent', sale: T, objets: [['pile_peaux', 0, 0, {}], ['pile_peaux', 1.1, 0.1, {}], ['seau', -0.8, 0.3, {}]] }),
    S('quai_n', 60, -1, 0.7, { nom: 'la chaux renversée', sale: [0.5, 0, 0.3], objets: [['sac', 0, 0, { ouvert: 'sel', couche: true }], ['sac', 0.7, 0.1, {}], ['pelle', -0.6, 0.2, { rx: -0.3 }]] }),
    S('nord', 40, 1, 0.6, { nom: 'le potier rince', sale: T, objets: [['pyramide_jarres', 0, 0, {}], ['ecuelle', 1.0, 0.3, {}], ['ecuelle', 1.2, 0.1, {}]] }), S('nord', 120, -1, 0.6, { nom: 'une échelle oubliée', sale: U, objets: [['echelle', 0, -0.3, { a: 0 }], ['couffin', 0.9, 0.2, {}]] }),
    S('guissa', 30, 1, 0.7, { nom: 'l’olivier de la montée', sale: U, objets: [['couffin', 0, 0, { plein: 'olives' }], ['couffin', 0.7, 0.1, { plein: 'olives' }], ['jarre_cassee', -0.9, 0.2, { h: 0.5 }]] }), S('guissa', 92, -1, 0.7, { nom: 'le banc des vieux', sale: U, objets: [['banc_rue', 0, 0, { a: 0 }], ['cruche_haute', 1.1, 0, {}]] }),
    S('andalous', 24, 1, 0.8, { nom: 'le pain porté au four', sale: U, objets: [['treteau', 0, 0, { a: 0, l: 1.6, p: 0.6, garni: [], couleur: 0xb9ab8c }], ['pain', -0.60, 0.18, { y: 0.71, k: 0.15, entame: false }], ['pain', -0.22, 0.18, { y: 0.71, k: 0.15, entame: false }], ['pain', 0.16, 0.18, { y: 0.71, k: 0.15, entame: false }], ['pain', 0.54, 0.18, { y: 0.71, k: 0.15, entame: false }], ['pain', -0.43, 0.42, { y: 0.71, k: 0.15, entame: false }], ['pain', -0.05, 0.42, { y: 0.71, k: 0.15, entame: false }], ['pain', 0.33, 0.42, { y: 0.71, k: 0.15, entame: false }], ['couffin', 1.1, 0.1, {}]] }), S('ftouh', 40, -1, 0.8, { nom: 'les jarres d’huile', sale: T, objets: [['grande_jarre', 0, 0, {}], ['grande_jarre', 0.9, 0.1, {}], ['outre', -0.7, 0.2, {}]] }),
    S('rive_sud', 30, 1, 0.7, { nom: 'la meule fendue', sale: U, objets: [['roue', 0, 0, { cassee: true, y: 0.1, rx: 0.15 }], ['sac', 0.9, 0.1, { ouvert: 'ble' }], ['sac', 1.4, 0.2, {}]] }), S('jdid', 50, 1, 0.8, { nom: 'le bât du mulet', sale: U, objets: [['selle', 0, 0, {}], ['ballot', 0.9, 0.1, {}], ['crottin', 0, 1.1, {}]] }),
    // Le fondouk : chacun surveille ses marchandises et celles du voisin
    { nom: 'le drap de Flandre', x: -64.2, z: -75.4, a: 0.3, sale: U, portee: 1.6, objets: [['ballot', 0, 0, {}], ['ballot', 0.95, 0.1, { a: 0.2 }], ['ballot', 0.45, 0.05, { y: 0.48, a: -0.1 }], ['ballot', -0.9, 0.5, { a: 0.5 }], ['corde_trainee', 1.6, 1, { l: 2.4 }]] },
    { nom: 'la pesée du safran', x: -51.8, z: -85.2, a: -0.5, sale: [0.1, 0, 0], portee: 1.5, objets: [['treteau', 0, 0, { a: 0, l: 1.6, p: 0.6, garni: [], couleur: 0xb9ab8c }], ['balance', 0, 0, { y: 0.72 }], ['sac', -1.2, 0.1, { ouvert: 'safran', h: 0.55 }], ['sac', 1.2, 0, { ouvert: 'epice', h: 0.6 }]] },
    { nom: 'l’huile du Rif', x: -64, z: -85.6, a: 0.9, sale: T, portee: 1.6, objets: [['grande_jarre', 0, 0, {}], ['grande_jarre', 0.95, 0.1, {}], ['grande_jarre', 0.4, -0.8, {}], ['outre', -0.9, 0.3, {}], ['seau', 1.2, 0.9, {}]] },
    { nom: 'le bât défait', x: -51.6, z: -74.4, a: 2.6, sale: U, portee: 1.4, objets: [['selle', 0, 0, {}], ['natte', 1.4, 0.4, { a: 0.3, l: 1.8, p: 0.9 }], ['cruche_haute', 1.3, 0.3, {}], ['babouches', 1.9, 0.9, {}]] },
    // La place des caravanes, devant Bab Mahrouk
    { nom: 'le marché du matin', x: -249, z: -2, a: -0.5, sale: U, portee: 1.7, objets: [['auvent_ilot', 0, 0, { a: 0, l: 3.6, p: 2.4, h: 2.4, couleur: 0x5e6a5a, raies: 0xb8a078 }], ['pyramide_jarres', -0.8, 0.2, {}], ['couffin', 0.6, 0.3, { plein: 'oignon' }], ['couffin', 1.2, 0.2, { plein: 'olives' }], ['sac', 1.7, -0.2, { ouvert: 'noix' }]] },
    { nom: 'le campement des chameliers', x: -276, z: 22, a: 0.9, sale: [0.3, 0.5, 0], portee: 1.7, objets: [['foyer_eteint', 0, 0, { k: 0.9 }], ['marmite', 0.6, 0.2, {}], ['natte', -1.3, 0.5, { a: 0.2, l: 2, p: 1 }], ['ballot', -1.5, -0.7, {}], ['ballot', -0.6, -1, {}], ['branchages', 1.4, -0.6, {}]] },
    { nom: 'les marchandes de la porte', x: -262, z: 1, a: 0.3, sale: F, portee: 1.6, objets: [['auvent_ilot', 0, 0, { a: 0, l: 3.4, p: 2.3, h: 2.4, couleur: 0x8a5a40, raies: 0xb8a078 }], ['treteau', 0, 0.4, { a: 0, l: 1.8, p: 0.6, garni: [], couleur: 0xb9ab8c }], ['pain', -0.60, 0.58, { y: 0.71, k: 0.15, entame: false }], ['pain', -0.22, 0.58, { y: 0.71, k: 0.15, entame: false }], ['pain', 0.16, 0.58, { y: 0.71, k: 0.15, entame: false }], ['pain', 0.54, 0.58, { y: 0.71, k: 0.15, entame: false }], ['pain', -0.43, 0.82, { y: 0.71, k: 0.15, entame: false }], ['pain', -0.05, 0.82, { y: 0.71, k: 0.15, entame: false }], ['pain', 0.33, 0.82, { y: 0.71, k: 0.15, entame: false }], ['couffin', 1.4, 0.3, { plein: 'olives' }], ['sac', -1.3, 0.2, { ouvert: 'dattes' }]] },
    { nom: 'le grain au soleil', x: -270, z: 26, a: -0.6, sale: U, portee: 1.6, objets: [['auvent_ilot', 0, 0, { a: 0, l: 3, p: 2.2, h: 2.3, couleur: 0x6a6a52, raies: 0xb8a078 }], ['sac', -0.8, 0.2, { ouvert: 'ble' }], ['sac', 0, 0.3, { ouvert: 'orge' }], ['sac', 0.8, 0.2, { ouvert: 'pois' }], ['pelle', 1.5, 0.2, { rx: -0.3 }]] },
    { nom: 'les ballots de Tlemcen', x: -249, z: 31, a: 0.8, sale: T, portee: 1.5, objets: [['ballot', 0, 0, {}], ['ballot', 0.9, 0.1, {}], ['ballot', -0.9, 0.1, {}], ['ballot', 0.4, 0, { y: 0.48 }], ['corde_trainee', 1.5, 0.8, { l: 3 }]] },
  ];
}
