/**
 * La madrasa Bou Inania en travaux [H : 1350-1355]. Un côté est fini, l'autre attend : on voit comment se fabrique une merveille.
 * Pas encore d'horloge [H : 1357]. Repère : centre de la terrasse (27 × 25 m), y = 0 au sol, le mur de prière au sud (+z).
 */
import { C, de, ton, melange } from '../../monde/batiments/outils.js';
import * as E from '../../monde/batiments/elements.js';
import { eboulis } from '../../monde/batiments/murs.js';
import { BRIQUE, CEDRE, CEDRE_CLAIR, CHAUX, PLATRE, auventPorte, minaret, mur, pavement, platre, toitVert } from './formes.js';

const ECRU = 0xb9a07c, NEUF = 0xa9794c;

/** Échafaudage de perches liées : l le long de x, h de haut, p de profondeur ; planches à chaque étage. */
export function echafaudage(B, l, h, p, r, pas = 2.1) {
  const nx = Math.max(1, Math.round(l / 1.9)), ny = Math.floor(h / pas), c = () => ton(r.parmi([CEDRE_CLAIR, 0x9a7a54, 0x7d5f42]), r.entre(0.85, 1.1));
  for (let i = 0; i <= nx; i++) for (const z of [0, p]) { const x = -l / 2 + (i / nx) * l + r.entre(-0.08, 0.08); B.d.poutre([x, 0, z], [x + r.entre(-0.1, 0.1), h + r.entre(-0.3, 0.9), z + r.entre(-0.06, 0.06)], r.entre(0.085, 0.12), c()); }
  for (let j = 1; j <= ny; j++) {
    const y = j * pas; for (const z of [0, p]) B.d.poutre([-l / 2 - 0.4, y, z + 0.06], [l / 2 + 0.4, y + r.entre(-0.1, 0.1), z + 0.06], 0.085, c()); for (let i = 0; i <= nx; i += 2) B.d.poutre([-l / 2 + (i / nx) * l, y + 0.06, -0.2], [-l / 2 + (i / nx) * l, y + 0.06, p + 0.3], 0.075, c());
    for (let k = 0; k < 3; k++) if (r.chance(0.85)) { const L = l * r.entre(0.55, 0.95), x = r.entre(-1, 1) * (l - L) * 0.5, z = 0.15 + (k * (p - 0.2)) / 3 + 0.12; B.d.boite(x, y + 0.11, z, L, 0.05, 0.26, c(), { faces: 'EOSNHB' }); }
    B.solide(0, y + 0.06, p / 2, l, 0.1, p);
    if (r.chance(0.5)) B.d.poutre([-l / 2, y - pas, p + 0.05], [l / 2, y, p + 0.05], 0.07, c());
  }
}
/** Tas de briques à demi défait. */
function briques(B, x, z, a, r, n = 60) { B.pose(x, 0, z, a); for (let i = 0; i < n; i++) { const k = Math.floor(i / 20), j = i % 20; if (k > 1 && r.chance(0.4)) continue; B.d.boite((j % 5) * 0.31 - 0.62 + r.entre(-0.02, 0.02), k * 0.11, Math.floor(j / 5) * 0.17 - 0.25, 0.28, 0.1, 0.14, ton(BRIQUE, r.entre(0.75, 1.15)), { faces: 'EOSNH', arr: 0.012 }); } B.solide(0, 0, 0, 1.6, 0.35, 0.8); B.fin(); }
/** Poutre de cèdre sur tréteaux, à demi sculptée : les copeaux sont en dessous. */
function etabliCedre(B, x, z, a, r) {
  B.pose(x, 0, z, a); for (const s of [-1, 1]) { for (const q of [-1, 1]) B.d.poutre([s * 1.1 + q * 0.2, 0, q * 0.25], [s * 1.1, 0.72, 0], 0.09, CEDRE); }
  B.d.boite(0, 0.72, 0, 3.4, 0.3, 0.3, NEUF, { haut: ton(NEUF, 1.12), faces: 'EOSNHB' }); for (let i = 0; i < 9; i++) { B.f.boite(-1.5 + i * 0.2, 0.77, 0.155, 0.12, 0.2, 0.03, ton(NEUF, i % 2 ? 1.15 : 0.72), { faces: 'EOSHB' }); B.f.boite(-1.5 + i * 0.2, 1.02, 0, 0.1, 0.02, 0.22, ton(NEUF, i % 2 ? 0.7 : 1.1), { faces: 'EOSNH' }); }
  for (let i = 0; i < 26; i++) B.f.boite(r.entre(-1.5, 0.8), 0.01, r.entre(-0.7, 0.8), r.entre(0.05, 0.14), 0.015, 0.04, ton(NEUF, r.entre(1, 1.4)), { faces: 'EOSNH' }); B.solide(0, 0, 0, 3.4, 1, 0.5); B.fin();
}

export function bouInania(B, r) {
  B.enMatiere('chaux');
  mur(B, 13.2, -12.2, -13.2, -12.2, 7.6, [{ t: 13.2, l: 2.4, noble: true, hn: 2.7 }], { coul: ECRU }); // nord : l'entrée, presque finie
  mur(B, -13.2, -12.2, -13.2, 12.2, 8.2, [], { coul: BRIQUE }); mur(B, -13.2, 12.2, 13.2, 12.2, 7.4, [{ t: 13.2, l: 2.0 }], { coul: BRIQUE });
  mur(B, 13.2, 12.2, 13.2, -1, 6.4, [], { coul: BRIQUE }); mur(B, 13.2, -1, 13.2, -12.2, 3.1, [], { coul: BRIQUE }); // est : le mur monte encore
  for (let i = 0; i < 34; i++) { const z = r.entre(-12, 12), y = z > -1 ? 6.4 : 3.1; B.d.boite(13.2 + r.entre(-0.2, 0.2), y + (r.chance(0.3) ? 0.13 : 0), z, 0.42, 0.13, 0.28, ton(BRIQUE, r.entre(0.8, 1.15)), { faces: 'EOSNH' }); }
  // Cour : marbre posé d'un côté, terre battue de l'autre, le cordeau encore tendu
  pavement(B, -5.4, 0.8, -5.4, 5.4, 0.03, 0xe2ddcf); E.carrelage(B, -5.3, 0.7, -5.3, 5.3, 0.035, 0xe6e1d4, 0.78, r); for (let i = 0; i < 7; i++) B.d.boite(1.6 + (i % 2) * 0.5, 0.02 + Math.floor(i / 2) * 0.07, 2 + (i % 3) * 0.06, 0.76, 0.06, 0.76, ton(0xe6e1d4, r.entre(0.85, 1)), { faces: 'EOSNH', arr: 0.01 });
  B.d.poutre([0.8, 0.16, -5.5], [0.8, 0.16, 5.5], 0.015, 0xd9cda8);
  // Quatre files d'arcs : ouest et nord finies, sud en plâtre frais, est encore sur ses cintres
  const cote = (a, etat) => {
    B.pose(0, 0, 0, a);
    for (let i = -1; i <= 1; i++) {
      const x = i * 3.7, H1 = 4.1, H2 = 7.3; B.pose(x, 0, -5.9); B.g.murArc({ l: 3.72, h: H1, e: 0.7, ouv: 2.5, hn: 2.1, coul: etat ? ton(CHAUX, 0.88) : ton(BRIQUE, 0.9), haut: etat ? CHAUX : BRIQUE, brise: 1.1, cotes: i !== 0 }); B.solide(-1.85, 0, 0, 1.15, H1, 0.7); if (i === 1) B.solide(1.85, 0, 0, 1.15, H1, 0.7);
      if (etat === 2) { // fini : zellige, plâtre ciselé, cèdre
        for (const s of [-1, 1]) E.zellige(B, s > 0 ? 1.27 : -1.85, s > 0 ? 1.85 : -1.27, 0.02, 0.37, 1.25, { tons: [0x3f5f74] }); E.bandeau(B.d, { hn: 2.1, R: 1.25, S: 1.5, z: 0.35, ep: 0.07, blocs: 21, brise: 1.1, coul: (k) => ton(PLATRE, k % 2 ? 1 : 0.86) }); platre(B, 0, 3.65, 0.36, 3.6, 0.5); for (const s of [-1, 1]) platre(B, s * 1.56, 1.35, 0.36, 0.56, 2.2);
        B.g.boite(0, H1, 0, 3.72, H2 - H1 - 0.9, 0.6, ton(CHAUX, 0.9), { haut: CHAUX, faces: 'SNH' }); platre(B, 0, H1 + 0.5, 0.31, 3.5, 1.5); E.fondArc(B.d, 0, H1 + 0.55, 0.8, 0.8, 0.37, C.ombre); auventPorte(B, 3.72, H2 - 0.75, 0.3);
      } else if (etat === 1) { platre(B, 0, 3.65, 0.36, 3.6, 0.42, 0xf0e8d6); B.g.boite(0, H1, 0, 3.72, 2.1, 0.6, ton(CHAUX, 0.95), { haut: 0xf0e8d6, faces: 'SNH' }); if (i < 1) platre(B, 0, H1 + 0.4, 0.31, 3.3, 1.3, 0xf0e8d6); } else {
        for (const z of [-0.2, 0.2]) { for (let k = 0; k < 7; k++) { const u = Math.PI * (k / 7), v = Math.PI * ((k + 1) / 7); B.d.poutre([Math.cos(u) * 1.18, 2.1 + Math.sin(u) * 1.28, z], [Math.cos(v) * 1.18, 2.1 + Math.sin(v) * 1.28, z], 0.09, CEDRE_CLAIR); } for (const s of [-1, 0, 1]) B.d.poutre([s * 1.0, 0, z], [s * 0.9, 2.15, z], 0.11, CEDRE_CLAIR); B.d.poutre([-1.2, 2.12, z], [1.2, 2.12, z], 0.1, CEDRE_CLAIR); } // cintre de bois
        if (i !== 1) for (let j = 0; j < 9; j++) B.d.boite(r.entre(-1.6, 1.6), H1 + (j % 2) * 0.12, 0, 0.4, 0.12, 0.6, ton(BRIQUE, r.entre(0.8, 1.15)), { faces: 'EOSNH' });
      }
      B.fin();
    }
    B.fin();
  };
  cote(Math.PI / 2, 2); cote(0, 2); cote(Math.PI, 1); cote(-Math.PI / 2, 0);
  // Toits : verts à l'ouest, à moitié couverts au sud
  B.pose(-9.6, 0, 0, Math.PI / 2); toitVert(B, 0, 7.3, 0, 23.6, 6.6, 1.9); B.fin(); toitVert(B, 0.9, 7.2, -9.1, 14, 5.6, 1.7); toitVert(B, -3.2, 6.4, 9.1, 6.4, 5.8, 1.8);
  for (let i = 0; i < 9; i++) { const x = 0.6 + i * 0.95; for (const s of [-1, 1]) B.d.poutre([x, 6.35, 9.1 + s * 3], [x, 8.1, 9.1], 0.13, NEUF); } B.d.poutre([0, 8.1, 9.1], [9.4, 8.1, 9.1], 0.16, NEUF); for (let i = 0; i < 3; i++) B.d.poutre([0.3, 6.9 + i * 0.5, 9.1 + 2.2 - i * 0.85], [7 - i * 1.5, 6.9 + i * 0.5, 9.1 + 2.2 - i * 0.85], 0.08, CEDRE_CLAIR);
  // Minaret de brique, à deux tiers, dans ses perches
  B.pose(-10.4, 0, -9.4); minaret(B, { c: 4.4, h: 15.5, coul: BRIQUE, brut: true }); for (let k = 0; k < 4; k++) { B.pose(0, 0, 0, (k * Math.PI) / 2); B.pose(0, k === 1 || k === 2 ? 8 : 0, 2.35); echafaudage(B, 5, k === 1 || k === 2 ? 10 : 17.6, 1.2, r); B.fin(); if (k !== 1) for (let j = 0; j < 5; j++) for (const s of [-1, 0, 1]) B.d.boite(s * 1.15, 6 + j * 0.62, 2.21, 0.5 - 0.2 * (j % 2), 0.5, 0.06, ton(BRIQUE, j % 2 ? 1.15 : 0.72), { faces: 'EOSHB' }); B.fin(); } B.fin();
  B.pose(7.6, 0, -11.2); echafaudage(B, 9, 6.6, 1.3, r); B.fin(); B.pose(11.9, 0, 3, -Math.PI / 2); echafaudage(B, 10, 5.4, 1.2, r); B.fin();
  // Chèvre et palan au bord du vide ; bassins de chaux ; tout ce que des hommes laissent quand on les appelle
  for (const [x, z] of [[-1.2, -0.9], [1.2, -0.9], [0, 1.4]]) B.d.poutre([3.4 + x, 0, -2.2 + z], [3.4, 6.2, -2.2], 0.17, CEDRE_CLAIR); B.d.poutre([3.4, 5.9, -2.2], [3.4, 1.5, -2.2], 0.035, C.paille); B.d.poutre([3.4, 5.9, -2.2], [5.1, 0.4, 0.4], 0.03, C.paille); B.d.boite(3.4, 0.85, -2.2, 1.3, 0.62, 0.7, 0xd8cbb0, { haut: 0xe6dcc6, faces: 'EOSNHB' }); B.solide(3.4, 0, -2.2, 1.4, 1.5, 1.4);
  for (const [x, z, k] of [[9.2, -5.4, 1], [9.4, -8.2, 0.8]]) { B.g.tour(x, 0, z, [[1.3 * k, 0, 0x9b8a70], [1.25 * k, 0.34, 0xd9d0bc], [1.02 * k, 0.36, 0xe8e0d0], [1.0 * k, 0.24, 0xe8e0d0]], 14, 0xd9d0bc); B.d.tour(x, 0.26, z, [[1.02 * k, 0, 0xf2ecdf], [0, 0.001, 0xf2ecdf]], 14, 0xf2ecdf); B.rond(x, 0, z, 1.2 * k, 0.4); B.d.poutre([x, 0.25, z], [x + 0.9, 1.6, z + 0.3], 0.06, CEDRE); }
  briques(B, 10.6, 1.4, 0.3, r); briques(B, 8.4, 0.8, -0.2, r, 44); briques(B, 2.2, -10, 1.4, r, 30); etabliCedre(B, 3.0, 3.4, 0.25, r); etabliCedre(B, -8.6, 4.6, 1.5, r); etabliCedre(B, -8.4, -1.4, 1.62, r);
  for (let i = 0; i < 11; i++) B.d.poutre([6.4 + (i % 4) * 0.34, 0.16 + Math.floor(i / 4) * 0.3, 3.4], [6.5 + (i % 4) * 0.34, 0.16 + Math.floor(i / 4) * 0.3, 8.6], 0.28, ton(NEUF, r.entre(0.8, 1.1))); B.solide(6.9, 0, 6, 1.6, 0.9, 5.2);
  for (let i = 0; i < 4; i++) { B.pose(-4.6 + i * 0.16, 0.05, 5.2 - i * 0.12, 0.05, -0.2); B.pose(0, 0, 0.1 * i); platre(B, 0, 0, 0, 1.1, 1.5, 0xf0e8d6); B.fin(); B.fin(); } // panneaux ciselés à terre, puis hissés
  for (const [x, z] of [[-2.5, -9.2], [6.5, 9.2]]) E.corpsLanterne(B, x, 3, z, 2);
}
