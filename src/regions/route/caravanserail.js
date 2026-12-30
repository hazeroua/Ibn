/**
 * Le caravansérail de la route de Fès [P] : pisé et pierre, une seule porte, une cour où l'on dort avec ses bêtes.
 * Repère local : la porte regarde +z (la route), y = 0 au sol de la cour. Emprise 45 × 36 m, centrée en (0, -2,4).
 */
import { C, ton, melange, de, alea } from '../../monde/batiments/outils.js';
import * as E from '../../monde/batiments/elements.js';
import { eboulis, pise } from '../../monde/batiments/murs.js';

const PIED = 0x8a6445, TERRE = 0xb58a5e, CLAIR = 0xcfa677, PIERRE = 0xbfa078, SOMBRE = 0x7d6246;
export const X = 22.4, N = -20.4, S = 15.6; // faces extérieures
const CX = 15.4, CN = -13.4, CS = 8.6, H1 = 4.5, H2 = 8.1, PAS = 4.4;

/** Pan de mur extérieur, de (x0, z0) à (x1, z1), couronné de merlons usés. */
function rempart(B, x0, z0, x1, z1, h, graine) {
  const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0);
  B.pose((x0 + x1) / 2, 0, (z0 + z1) / 2, a);
  pise(B, L, 1.2, (t) => h + 0.12 * Math.sin(t * 17 + graine) + 0.08 * Math.sin(t * 41 + graine * 2), PIED, CLAIR, { graine });
  B.solide(0, 0, 0, L, h, 1.3);
  B.g.boite(0, 0, 0, L, 0.9, 1.72, ton(PIERRE, 0.72), { haut: PIERRE, arr: 0.09 }); // soubassement de pierre, contre les pluies
  // Trous de banches laissés par les maçons, un peu au hasard des rangs
  for (let i = 0; i < L / 2.1; i++) for (let j = 0; j < 3; j++) if ((i * 7 + j * 3 + graine) % 5) for (const s of [-1, 1]) B.f.boite(-L / 2 + 1 + i * 2.1 + 0.2 * Math.sin(i * 3 + j), 1.7 + j * 1.35, s * (0.72 - j * 0.03), 0.12, 0.12, 0.06, C.ombre, { faces: s > 0 ? 'S' : 'N' });
  E.merlons(B, -L / 2 + 0.4, L / 2 - 0.4, h - 0.05, 0.25, 0.55, CLAIR, { l: 1.05, h: 0.75, vide: 0.85, pointe: false });
  B.fin();
}

/** Tour d'angle fuselée ; l'une a perdu sa tête. */
function tour(B, x, z, h, cassee, r) {
  B.g.tronc(x, 0, z, 6.6, h, 6.6, 0.84, PIED, CLAIR); B.solide(x, 0, z, 6, h, 6);
  for (let k = 0; k < 4; k++) {
    B.pose(x, 0, z, (k * Math.PI) / 2); const R = 3.3 * (1 - 0.16 * 0.72);
    B.d.boite(0, h * 0.62, R - 0.03, 0.3, 0.95, 0.12, C.ombre, { faces: 'S' });
    if (!cassee) for (let i = -2; i <= 2; i++) B.d.boite(i * 0.86, h * 0.84, 3.3 * (1 - 0.16 * 0.84) + 0.02, 0.5, 0.5, 0.07, ton(PIERRE, i % 2 ? 1.05 : 0.8), { faces: 'EOSHB' });
    B.fin();
  }
  if (cassee) { for (let i = 0; i < 9; i++) { B.pose(x + r.entre(-2.1, 2.1), h - 0.25, z + r.entre(-2.1, 2.1), r() * 6); eboulis(B, r.entre(0.8, 1.7), TERRE, CLAIR); B.fin(); } return; }
  for (let k = 0; k < 4; k++) { B.pose(x, 0, z, (k * Math.PI) / 2); E.merlons(B, -2.6, 2.6, h - 0.05, 2.45, 0.55, CLAIR, { l: 0.95, h: 0.8, vide: 0.55 }); B.fin(); }
}

/** Une galerie de n travées : arcs sur la cour, toit de terre où l'on marche. Repère : milieu de la file, la cour vers +z. */
function galerie(B, n, r, { libre = -1, etage = false, plein = [] } = {}) {
  const L = n * PAS;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * PAS;
    B.pose(x, 0, 0);
    B.g.murArc({ l: PAS, h: H1, e: 0.95, ouv: 3.1, hn: 1.95, coul: ton(PIERRE, 0.86), haut: CLAIR, brise: 1.18, cotes: i === 0 || i === n - 1 });
    E.bandeau(B.d, { hn: 1.95, R: 1.55, S: 1.92, z: 0.475, ep: 0.05, blocs: 11, brise: 1.18, coul: (k) => (k % 2 ? ton(C.brique, 0.92) : ton(C.pierreClaire, 0.98)) });
    for (const s of [-1, 1]) B.g.boite(s * (PAS / 2 - 0.33), 1.78, 0, 0.72, 0.17, 1.12, ton(C.pierreClaire, 0.9), { faces: 'EOSNHB' }); // imposte
    if (i !== libre) {
      // Fond de travée : une porte de magasin, une niche, ou rien que de l'ombre
      B.pose(0, 0, -5.78); if (plein.includes(i)) E.porte(B, 0, r, { l: 1.25, h: 1.75, coul: r.parmi([0x5d4a36, 0x64705f, 0x54443a]), cadre: PIERRE }); else for (const s of [-0.7, 0.75]) E.fondArc(B.d, s, 0.95, 0.62, 0.5, 0.03, C.ombre); B.fin();
      B.g.boite(0, 0, -5.1, PAS - 0.1, 0.42, 1.5, ton(TERRE, 0.75), { haut: TERRE, faces: 'EOSH' }); B.solide(0, 0, -5.1, PAS - 0.1, 0.42, 1.5); // banquette de terre
    }
    B.fin();
    for (const s of i === 0 ? [-1, 1] : [1]) B.solide(x + s * (PAS / 2), 0, 0, 1.3, H1, 0.95);
    if (i && i % 2 === 0 && i !== libre && i !== libre + 1) B.bloc(x - PAS / 2, 0, -3.3, 0.45, H1 - 0.2, 5, ton(TERRE, 0.8), { haut: TERRE }); // refend entre deux magasins
  }
  // Solives, puis terrasse
  for (let i = 0; i < L / 0.8; i++) B.d.poutre([-L / 2 + 0.4 + i * 0.8, H1 - 0.16, 0.2], [-L / 2 + 0.4 + i * 0.8, H1 - 0.12, -5.9], 0.17, ton(C.boisSombre, 0.9 + 0.2 * r()));
  B.bloc(0, H1 - 0.04, -2.75, L, 0.42, 6.5, ton(TERRE, 0.7), { haut: ton(CLAIR, 0.95), faces: 'EOSNHB' });
  if (etage) return;
  B.g.boite(0, H1 + 0.38, 0.3, L, 0.42, 0.3, ton(CLAIR, 0.9), { haut: CLAIR }); B.solide(0, H1 + 0.38, 0.3, L, 0.42, 0.3); // garde-corps bas, côté cour
}

/** Les chambres des marchands, au nord, derrière une petite galerie. */
function etage(B, r) {
  const y = H1 + 0.38, h = H2 - y;
  B.pose(0, y, CN); const L = 5 * PAS;
  B.g.boite(0, 0, -4.6, L, h, 3, ton(TERRE, 0.9), { haut: CLAIR, dessus: ton(CLAIR, 0.9) }); B.solide(0, 0, -4.6, L, h, 3);
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * PAS; B.pose(x, 0, -3.1); E.porte(B, -0.6, r, { l: 0.95, h: 1.55, coul: [0x64705f, 0x5d4a36, 0x566b73, 0x5d4a36, 0x64705f][i], cadre: PIERRE }); if (i !== 1) E.fenetre(B, 0.95, 1.1, { l: 0.5, h: 0.65, coul: C.bois, allumee: i === 0 || i === 3 }); B.fin();
    B.pose(x, 0, -0.1); B.g.murArc({ l: PAS, h: h - 0.15, e: 0.42, ouv: 3.5, hn: 1.35, coul: ton(PIERRE, 0.95), haut: CLAIR, brise: 1.08, cotes: i === 0 || i === 4 }); B.fin(); B.solide(x + PAS / 2, 0, -0.1, 0.8, h, 0.42);
  }
  B.solide(-L / 2, 0, -0.1, 0.8, h, 0.42);
  for (let i = -5; i < 5; i++) if (i % 2) { B.d.boite((i + 0.5) * PAS / 2, 0.75, -0.1, PAS / 2 - 0.5, 0.09, 0.1, C.boisSombre, { faces: 'EOSNHB' }); for (let k = 0; k < 9; k++) B.f.boite((i + 0.5) * PAS / 2 - 0.8 + k * 0.2, 0, -0.1, 0.05, 0.75, 0.05, C.bois); }
  B.bloc(0, h - 0.1, -2.9, L + 0.5, 0.36, 6.4, ton(TERRE, 0.72), { haut: CLAIR, faces: 'EOSNHB' });
  for (let i = 0; i < 28; i++) B.d.poutre([-L / 2 + 0.4 + i * 0.8, h - 0.17, 0.35], [-L / 2 + 0.4 + i * 0.8, h - 0.14, -3], 0.13, C.boisSombre);
  E.linge(B, [-6.4, 2.05, 0.2], [-2.6, 2.0, 0.2], r, 4);
  B.fin();
}

/** Le porche : on le voit d'une lieue. */
function porche(B, r) {
  const h = 9.4, l = 10.4, e = 4.2, z = S + 1.5;
  B.pose(0, 0, z);
  B.g.murArc({ l, h, e, ouv: 4.3, hn: 3.1, coul: ton(PIERRE, 0.82), haut: ton(CLAIR, 1.02), brise: 1.25, cotes: true });
  for (const s of [-1, 1]) B.solide(s * 3.68, 0, 0, 3.05, h, e); B.solide(0, 6.2, 0, 4.3, h - 6.2, e);
  const f = e / 2;
  // Encadrement : deux rangs de voussoirs, un grand rectangle de brique, un bandeau de terre émaillée verte
  E.bandeau(B.d, { hn: 3.1, R: 2.15, S: 2.72, z: f, ep: 0.1, blocs: 19, brise: 1.25, coul: (k) => (k % 2 ? ton(C.brique, 0.85) : ton(C.pierreClaire, 1.02)) });
  E.bandeau(B.d, { hn: 3.1, R: 2.78, S: 2.98, z: f, ep: 0.15, blocs: 25, brise: 1.23, coul: () => ton(C.brique, 0.7) });
  for (const s of [-1, 1]) { B.d.boite(s * 3.55, 0, f + 0.04, 0.42, 7.5, 0.2, ton(C.brique, 0.72), { haut: ton(C.brique, 0.95), faces: 'EOS' }); B.g.boite(s * 4.35, 0, f + 0.42, 1.4, 0.5, 0.85, ton(PIERRE, 0.8), { haut: PIERRE }); B.solide(s * 4.35, 0, f + 0.42, 1.4, 0.5, 0.85); }
  B.d.boite(0, 7.25, f + 0.04, 7.5, 0.36, 0.2, ton(C.brique, 0.95), { faces: 'EOSHB' });
  E.zellige(B, -3.3, 3.3, 7.72, f + 0.03, 0.55, { tons: [0x3e6350] });
  for (let i = -4; i <= 4; i++) B.d.boite(i * 1.02, 8.55, f + 0.05, 0.26, 0.5, 0.2, ton(PIERRE, 0.92), { faces: 'EOSHB' }); // corbeaux
  B.d.boite(0, 9.02, f + 0.1, l, 0.16, 0.36, ton(PIERRE, 1.05), { faces: 'EOSHB' });
  E.merlons(B, -l / 2 + 0.2, l / 2 - 0.2, h - 0.04, f - 0.4, 0.6, CLAIR, { l: 0.85, h: 0.75, vide: 0.6 });
  // Vantaux ouverts, cloutés, un peu de travers sur leurs gonds
  for (const s of [-1, 1]) { B.pose(s * 2.05, 0.06, -f + 0.3, s * (Math.PI / 2 - 0.08)); B.d.boite(s * -1.05, 0, 0, 2.05, 3.9, 0.13, ton(C.boisSombre, 0.9), { haut: C.bois, faces: 'EOSNH' }); for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) for (const q of [-1, 1]) B.f.boite(s * -1.05 + (i - 2) * 0.4, 0.4 + j * 0.6, q * 0.08, 0.07, 0.07, 0.05, C.fer); B.fin(); B.solide(s * 1.98, 0, -f - 0.7, 0.2, 3.9, 2.05); }
  E.lanterne(B, -2.95, 3.0, f + 0.55); E.lanterne(B, 2.95, 3.0, f + 0.55);
  B.fin();
  // Passage voûté jusqu'à la cour
  for (const s of [-1, 1]) B.bloc(s * 2.6, 0, (CS + S) / 2 - 0.4, 0.6, H1, S - CS - 1.2, ton(TERRE, 0.8), { haut: CLAIR });
  E.carrelage(B, -2.2, 2.2, CS - 1, S + 4.4, 0.02, 0x9c8463, 0.62, r);
}

/** Puits, abreuvoir et plate-forme de prière, au milieu de tout. */
function cour(B, r) {
  const P = ton(PIERRE, 0.95);
  B.pose(4.4, 0, -4.6);
  B.g.tour(0, 0, 0, [[2.5, 0, ton(PIERRE, 0.7)], [2.45, 0.24, P], [1.42, 0.25, ton(P, 0.92)], [1.4, 0.95, P], [1.02, 1.0, ton(P, 1.1)], [0.98, 0.1, 0x2c2a26], [0, 0.08, 0x141a1c]], 12, P); B.rond(0, 0, 0, 1.42, 1); B.solide(0, 0, 0, 4.2, 0.24, 4.2);
  for (const s of [-1, 1]) B.g.tronc(s * 1.25, 0.2, 0, 0.55, 2.7, 0.62, 0.72, ton(PIERRE, 0.82), PIERRE); B.d.poutre([-1.5, 2.75, 0], [1.5, 2.78, 0], 0.2, C.boisSombre);
  B.d.tour(0, 2.52, -0.09, [[0.26, 0, C.bois], [0.18, 0.06, C.boisSombre], [0.26, 0.17, C.bois]], 10, C.bois); B.d.poutre([0.06, 2.5, 0.05], [0.06, 1.2, 0.05], 0.035, C.paille); B.d.poutre([0.2, 2.5, 0.05], [0.95, 1.02, 0.4], 0.035, C.paille);
  B.d.tour(0.06, 0.92, 0.05, [[0.13, 0, C.boisSombre], [0.18, 0.3, C.bois], [0.15, 0.3, 0x2b3a3c], [0, 0.28, 0x2b3a3c]], 8, C.bois);
  for (const [x, z, a, l] of [[-0.4, 3.4, 0.05, 4.6], [-3.7, 0.2, 1.52, 3.6]]) { // abreuvoirs de pierre
    B.pose(x, 0, z, a); B.g.boite(0, 0, 0, l, 0.2, 1.05, ton(PIERRE, 0.6), { haut: ton(PIERRE, 0.75) }); for (const s of [-1, 1]) { B.g.boite(0, 0.15, s * 0.42, l, 0.5, 0.2, ton(PIERRE, 0.7), { haut: P }); B.g.boite(s * (l / 2 - 0.1), 0.15, 0, 0.2, 0.5, 0.66, ton(PIERRE, 0.7), { haut: P }); }
    B.d.quad([-l / 2 + 0.2, 0.5, 0.33], [l / 2 - 0.2, 0.5, 0.33], [l / 2 - 0.2, 0.5, -0.33], [-l / 2 + 0.2, 0.5, -0.33], de(0x4a5f5c, 'oeil')); B.solide(0, 0, 0, l, 0.65, 1.05); B.fin();
  }
  B.fin();
  // La prière se fait sur une estrade basse, tournée vers l'est-sud-est ; trois marches, des nattes
  B.pose(-8.2, 0, -5.6, -0.42); B.bloc(0, 0, 0, 5.6, 0.62, 5, ton(PIERRE, 0.72), { haut: P, dessus: ton(C.chaux, 0.92) }); B.g.boite(0, 0, 3, 1.8, 0.3, 0.9, ton(PIERRE, 0.8), { haut: P }); B.solide(0, 0, 3, 1.8, 0.31, 0.9);
  B.g.boite(2.7, 0.6, 0, 0.3, 0.9, 5, ton(C.chaux, 0.85), { haut: C.chaux }); B.solide(2.7, 0.6, 0, 0.3, 0.9, 5); B.fin();
  // Escalier de la terrasse, à l'ouest, le long des arcs
  B.pose(-CX + 1.35, 0, 0); B.marches(0, 0, CS - 0.9, H1 + 0.36, -0.2, 1.5, PIERRE); B.bloc(0, 0, -0.95, 1.5, H1 + 0.36, 1.5, ton(PIERRE, 0.8), { haut: PIERRE }); B.fin();
  // Un vieux figuier contre le mur, deux palmiers dehors
  E.arbre(B, 11.4, 0, 5.2, 4.7, r, 'figuier'); B.rond(11.4, 0, 5.2, 0.32, 4);
  for (const [x, z, h] of [[28.5, 11, 9.5], [30.4, 6.5, 7.6], [27.6, 5, 11]]) { E.palmier(B, x, -0.15, z, h, r); B.rond(x, 0, z, 0.3, 5); }
}

export function caravanserail(B) {
  const r = alea(1354); B.enMatiere('pise');
  // Remparts, tours
  rempart(B, -X + 3, S - 0.6, -5, S - 0.6, 6.3, 1); rempart(B, 5, S - 0.6, X - 3, S - 0.6, 6.3, 2); rempart(B, X - 3, N + 0.6, -X + 3, N + 0.6, 6.5, 3);
  rempart(B, X - 0.6, S - 3, X - 0.6, N + 3, 6.3, 4); rempart(B, -X + 0.6, N + 3, -X + 0.6, S - 3, 6.3, 5);
  tour(B, -X + 0.7, S - 0.7, 8.6, false, r); tour(B, X - 0.7, S - 0.7, 8.3, false, r); tour(B, X - 0.7, N + 0.7, 6.9, true, r); tour(B, -X + 0.7, N + 0.7, 9.6, false, r);
  // Quatre galeries autour de la cour, et leurs angles
  B.pose(0, 0, CN, 0); galerie(B, 7, r, { etage: true, plein: [0, 2, 4, 6] }); B.fin();
  B.pose(0, 0, CS, Math.PI); galerie(B, 7, r, { libre: 3, plein: [1, 5] }); B.fin();
  B.pose(CX, 0, (CN + CS) / 2, -Math.PI / 2); galerie(B, 5, r, { plein: [0, 3] }); B.fin();
  B.pose(-CX, 0, (CN + CS) / 2, Math.PI / 2); galerie(B, 5, r, { plein: [2, 4] }); B.fin();
  for (const sx of [-1, 1]) for (const z of [CN - 3, CS + 3]) B.bloc(sx * (CX + 3), H1 - 0.04, z, 6.3, 0.42, 6.3, ton(TERRE, 0.7), { haut: ton(CLAIR, 0.95), faces: 'EOSNHB' });
  etage(B, r); porche(B, r); cour(B, r);
  // Un pan du mur est a coulé : on l'a rebouché de pierres et d'épines
  for (let i = 0; i < 12; i++) { B.pose(X + r.entre(0.6, 3), -0.12, -8 + r.entre(-3, 3), r() * 6, r.entre(-0.3, 0.3)); eboulis(B, r.entre(0.35, 1.2), TERRE, melange(TERRE, CLAIR, r())); B.fin(); }
  // Lampes de la cour : peu, et basses
  for (const [x, z] of [[-CX + 0.9, -9], [CX - 0.9, -9], [CX - 0.9, 4.2]]) { B.pose(x, 0, z, x < 0 ? Math.PI / 2 : -Math.PI / 2); E.lanterne(B, 0, 2.5, 0.5); B.fin(); }
  for (const x of [-PAS * 2, PAS]) { B.pose(x + PAS / 2, 0, CN + 0.48); E.lanterne(B, 0, 2.6, 0.5); B.fin(); }
  B.lampe(-1.4, 1.15, 1.6, 12); // un feu de camp éclaire les visages, il ne les brûle pas
  // Sol battu, taché, pavé seulement là où l'eau tombe
  E.carrelage(B, 0.6, 8.4, -8.2, 0, 0.015, 0x8f7a5c, 0.7, r);
}
/** Le feu de la cour, au milieu des dormeurs. */
export const FEU = { x: -1.4, z: 1.6 };
export const TERRASSE = { x: -18.2, y: H1 + 0.4, z: -8 };
