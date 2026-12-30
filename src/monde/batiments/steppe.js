// Steppe et désert : campement des Awlad Mhalhal, ksar de l'oasis, sebkha, sommet.
import { C, ton, melange } from './outils.js';
import * as E from './elements.js';
import { tenteNomade } from './tente_nomade.js';
import { chevre } from './campagne.js';
import { eboulis, pise } from './murs.js';

const PISE = 0xb68562, PISE_PIED = 0x795541, PISE_CLAIR = 0xd09d70;

export { tenteNomade } from './tente_nomade.js';

/** Campement des Awlad Mhalhal. `libre(x, z)` : vrai si l'endroit est hors de la piste. Renvoie les ancres locales et le feu. */
export function campement(B, r, libre) {
  const tentes = [[0, -10, 0, 15, 7.4, 3.5], [-24, 4, 1.35, 11, 5.6, 2.9], [24, 5, -1.3, 11, 5.6, 2.9], [-26, -19, 0.75, 10, 5.2, 2.8], [27, -20, -0.7, 10, 5.2, 2.8], [-12, 31, 2.75, 10, 5.4, 2.8], [15, 33, -2.75, 10, 5.4, 2.8], [2, -36, 0.1, 11, 5.6, 2.9], [-46, -4, 1.4, 9, 5, 2.6], [48, -4, -1.5, 9, 5, 2.6], [-44, 24, 2, 9, 5, 2.6], [44, 28, -2.1, 9, 5, 2.6]];
  let n = 0;
  for (const [x, z, a, l, p, h] of tentes) { if (!libre(x, z, 8)) continue; B.pose(x, 0, z, a); tenteNomade(B, l, p, h, r, { bandes: [[C.grenat, C.sable], [C.terre, C.blanc], [C.safran, C.grenat]][n++ % 3] }); B.fin(); }
  // Foyer central, chaudron, tapis des hôtes
  // (pierres, bûches et braises viennent avec le feu : coeur/rendu/bois_feu.js)
  B.rond(0, 0, 4, 1, 0.5); B.lampe(0, 0.95, 4, 11); for (const [x, z, a, c] of [[-3.6, 4, 1.57, C.grenat], [3.6, 4, 1.57, C.bleu], [0, 8, 0, C.safran]]) E.tapis(B, x, 0.02, z, 3.4, 1.8, c, C.sable, a);
  for (const [x, z, c] of [[-3.8, 3, C.safran], [-3.7, 5, C.turquoise], [3.8, 3, C.terre], [3.7, 5, C.grenat], [-1, 8.2, C.bleu], [1, 8.1, C.blanc]]) B.d.coussin(x, 0.04, z, 0.4, 0.27, c);
  // Bât, outres, moulin à bras, bois, corral d'épineux et chèvres, mât au crin
  for (let i = 0; i < 5; i++) { B.pose(9 + i * 1.6, 0, -2 - (i % 2), i * 0.4); B.d.poutre([-0.5, 0, 0.4], [0, 0.9, 0], 0.1, C.bois); B.d.poutre([0.5, 0, 0.4], [0, 0.9, 0], 0.1, C.bois); B.d.poutre([-0.5, 0, -0.4], [0, 0.9, 0], 0.1, C.bois); B.d.poutre([0.5, 0, -0.4], [0, 0.9, 0], 0.1, C.bois); B.d.boite(0, 0.35, 0, 0.8, 0.25, 0.7, r.parmi(E.COULEURS_TISSUS)); B.fin(); }
  for (let i = 0; i < 20; i++) { const a = i * 0.314; if (i === 5 || i === 6) continue; for (let k = 0; k < 2; k++) E.feuillage(B, 38 + Math.cos(a) * 7.5 + r.entre(-0.4, 0.4), 0.35 + k * 0.45, -34 + Math.sin(a) * 7.5 + r.entre(-0.4, 0.4), 0.8, r, 0.8, r.parmi([0x8a7650, 0x6f6040, 0x9a8a5c])); B.rond(38 + Math.cos(a) * 7.5, 0, -34 + Math.sin(a) * 7.5, 0.9, 1); }
  for (let i = 0; i < 11; i++) chevre(B, 38 + r.entre(-4.8, 4.8), 0, -34 + r.entre(-4.8, 4.8), r() * 6, r, false); for (let i = 0; i < 5; i++) chevre(B, -34 + r.entre(-4, 4), 0, 38 + r.entre(-4, 4), r() * 6, r);
  for (const [x, z, c, h] of [[-8.6, -4.5, C.grenat, 9], [8.6, -4.5, 0x8a7556, 9]]) { B.rond(x, 0, z, 0.18, h); B.d.poutre([x, 0, z], [x, h, z], 0.13, C.bois); B.t.tissu([x, h, z], [x + 2.8, h - 0.2, z], [x + 2.2, h - 1.6, z], [x, h - 1.4, z], 5, 2, (i, j) => (j ? C.blanc : c), 0, u => u * 2); }
  for (let i = 0; i < 9; i++) B.d.poutre([-9 + (i % 4) * 0.2, 0.1 + Math.floor(i / 4) * 0.17, 6], [-9.4 + (i % 4) * 0.2, 0.1 + Math.floor(i / 4) * 0.17, 8], 0.15, i % 2 ? C.bois : C.boisSombre); for (let i = 0; i < 4; i++) E.jarre(B, 6.2 + i * 0.6, 0, -6.4, 0.9);
  return { chef: { x: 0, z: 1.2, angle: 0 }, feu: { x: 0, y: 0.25, z: 4 }, dromadaires: [[-16, 16, 1], [-19, 19, 1.3], [-15, 21, 0.6], [18, 18, -1], [21, 15, -1.4], [30, 14, 2.4], [-34, 12, 0.3]] };
}

/** Ksar en ruine de l'oasis : pisé rouge, tours fuselées, cour, escalier vers la tour de guet. Entrée vers -z. */
export function ksar(B, r) {
  const g = B.g, opt = { haut: PISE_CLAIR, dessus: PISE_CLAIR };
  const tourK = (x, z, h, casse) => {
    g.tronc(x, 0, z, 7.4, h, 7.4, 0.74, PISE_PIED, casse ? PISE : PISE_CLAIR); B.solide(x, 0, z, 6.4, h, 6.4);
    if (casse) { for (let i = 0; i < 6; i++) g.boite(x + r.entre(-2, 2), h - 0.2, z + r.entre(-2, 2), 1.6, r.entre(0.5, 2), 1.6, PISE, opt); return; }
    for (const s of [-1, 1]) for (const t of [-1, 1]) { g.boite(x + s * 2.2, h, z + t * 2.2, 1, 1.1, 1, PISE, opt); g.tronc(x + s * 2.2, h + 1.1, z + t * 2.2, 1, 0.8, 1, 0, PISE_CLAIR); }
    for (let k = 0; k < 4; k++) { B.pose(x, 0, z, k * Math.PI / 2); for (let j = 0; j < 3; j++) for (let i = -2; i <= 2; i++) { if ((i + j) % 2) continue; const y = h * 0.66 + j * 0.8, R = 3.7 * (1 - 0.26 * y / h) + 0.02; B.d.tri([i * 0.72 - 0.28, y, R], [i * 0.72 + 0.28, y, R], [i * 0.72, y + 0.6, R - 0.03], C.ombre); } B.d.boite(0, h * 0.42, 3.7 * (1 - 0.26 * 0.42) - 0.02, 0.35, 1.1, 0.1, C.ombre, { faces: 'S' }); B.fin(); }
  };
  tourK(-20, -16, 13, false); tourK(20, -16, 14.5, false); tourK(20, 16, 7, true); tourK(-20, 16, 11, false);
  const mur = (x0, z0, x1, z1, h, ruine) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 2.2), a = Math.atan2(x1 - x0, z1 - z0) - Math.PI / 2, crete = []; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, k = ruine ? h * (0.3 + 0.7 * Math.abs(Math.cos(t * 4.2 + 0.4))) * r.entre(0.86, 1.06) : h; B.pose(x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t, a); crete.push(k); if (!ruine && i % 2) g.tronc(0, k, 0, 1.2, 0.8, 1, 0.3, PISE, PISE_CLAIR); B.solide(0, 0, 0, L / n + 0.03, k, 1.5); B.fin(); }
    B.pose((x0 + x1) / 2, 0, (z0 + z1) / 2, a); pise(B, L, 1.5, t => { const u = Math.min(n - 1, Math.max(0, t * n - 0.5)), i = Math.floor(u), j = Math.min(n - 1, i + 1); return crete[i] + (crete[j] - crete[i]) * (u - i); }, PISE_PIED, PISE_CLAIR, { graine: x0 + z1 }); B.fin(); };
  mur(-17, -16, -5, -16, 7.5, false); mur(5, -16, 17, -16, 7.5, false); mur(20, -13, 20, 13, 7, true); mur(17, 16, -17, 16, 7, true); mur(-20, 13, -20, -13, 7.5, false);
  // Porche
  B.pose(0, 0, -16.4, Math.PI); g.murArc({ l: 10.4, h: 9.4, e: 3.4, ouv: 4, hn: 3.4, coul: PISE_PIED, haut: PISE_CLAIR, cotes: true }); for (const s of [-1, 1]) B.solide(s * 3.6, 0, 0, 3.2, 9.4, 3.4); B.solide(0, 6, 0, 4, 3.4, 3.4); B.pose(0, 0, 1.72); for (let j = 0; j < 2; j++) for (let i = -5; i <= 5; i++) B.d.tri([i * 0.86 - 0.32, 6.7 + j * 1.1, 0], [i * 0.86 + 0.32, 6.7 + j * 1.1, 0], [i * 0.86, 7.5 + j * 1.1, 0], j ? C.ombre : C.chaux); E.merlons(B, -5, 5, 9.4, -0.4, 0.8, PISE_CLAIR, { l: 0.9, h: 0.7, vide: 0.7 }); B.fin().fin();
  // Corps d'habitation à arcades, demi-ruiné ; escalier vers le chemin de ronde ouest
  B.bloc(-8, 0, 11, 20, 5, 7, PISE_PIED, opt); for (let i = 0; i < 4; i++) { B.pose(-15.4 + i * 4.8, 0, 6.2, Math.PI); g.murArc({ l: 4.8, h: 4.4 - (i === 3 ? 1.1 : 0), e: 0.8, ouv: 3, hn: 1.7, coul: ton(PISE_PIED, 1.1), haut: PISE_CLAIR, cotes: true }); B.fin(); B.solide(-17.8 + i * 4.8, 0, 6.2, 1.8, 4, 0.8); B.pose(-15.4 + i * 4.8, 0, 7.48, Math.PI); if (i < 3) E.porte(B, 0, r, { l: 1.2, h: 1.7, coul: 0x684e38, cadre: PISE_CLAIR }); B.fin(); }
  B.pose(-17.2, 0, 0); B.marches(0, 0, 4.5, 6.6, -8.5, 1.8, PISE); B.bloc(0, 0, -10.4, 1.8, 6.6, 3.8, PISE_PIED, opt); B.fin();
  // Puits de cour, palmier abattu, gravats, jarres
  g.tour(6, 0, -2, [[1.3, 0, PISE_PIED], [1.3, 0.8, PISE_CLAIR], [0.95, 0.8, PISE_CLAIR], [0.95, 0.2, 0x16262a], [0, 0.2, 0x16262a]], 9, PISE); B.rond(6, 0, -2, 1.3, 0.8);
  for (let i = 0; i < 26; i++) { const x = r.entre(4, 24), z = r.entre(4, 21), e = r.entre(0.4, 1.4); B.pose(x, -0.15, z, r() * 6, r.entre(-0.3, 0.3)); eboulis(B, e, PISE_PIED, PISE_CLAIR); B.fin(); if (e > 0.9) B.solide(x, 0, z, e, e * 0.5, e); }
  B.d.poutre([8, 0.3, 4], [15, 0.4, -4], 0.45, C.bois, C.boisClair); for (let i = 0; i < 5; i++) E.jarre(B, -11 + i * 0.8, 0, -13.6, r.entre(0.8, 1.3)); E.palmier(B, 12, 0, -9, 8, r);
}

/** Jardins irrigués et bord de la source, autour du point d'eau de rayon `R`. */
export function jardinsOasis(B, H, y0, R, r) {
  const y = (x, z) => H(x, z) - y0;
  for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.283 + r.entre(-0.05, 0.05); if (i > 6 && i < 10) continue; const d = R + 2.6 + r.entre(-0.4, 0.8), x = Math.cos(a) * d, z = Math.sin(a) * d, e = r.entre(0.5, 1.15); B.pose(x, y(x, z) - 0.25, z, r() * 6); B.g.tour(0, 0, 0, [[e, 0, ton(C.pierre, 0.6)], [e * 0.9, e * 0.55, C.pierre], [0, e * 0.8, C.pierreClaire]], 6, C.pierre); B.fin(); if (e > 0.8) B.rond(x, y(x, z), z, e * 0.8, e * 0.6); }
  for (const [x, z, a] of [[-34, -10, 0.3], [-30, 22, -0.5], [6, -40, 1.2], [4, 40, 1.6]]) {
    B.pose(x, y(x, z), z, a); B.d.boite(-5.2, 0, 0, 0.8, 0.14, 12, C.pierre); B.d.quad([-5.45, 0.15, 6], [-4.95, 0.15, 6], [-4.95, 0.15, -6], [-5.45, 0.15, -6], C.eau);
    for (let j = 0; j < 5; j++) { const c = r.parmi([C.feuille, 0x598347, 0x8ba056]); B.d.boite(0, 0, -5 + j * 2.4, 8.6, 0.13, 1.1, 0x775940); for (let i = 0; i < 8; i++) B.d.tronc(-3.7 + i * 1.05, 0.1, -5 + j * 2.4, 0.6, r.entre(0.35, 0.7), 0.6, 0.25, ton(c, 0.7), ton(c, 1.25)); }
    for (let i = 0; i < 3; i++) E.arbre(B, 5.6, 0, -4.6 + i * 4.4, r.entre(3, 4), r, 'oranger'); B.fin();
  }
  // Passerelle de troncs et abri au bord de l'eau
  B.pose(-R - 7, y(-R - 7, 6), 6, 0.4); for (const x of [-2, 2]) for (const z of [-1.6, 1.6]) B.d.boite(x, -0.2, z, 0.16, 2.8, 0.16, C.bois); for (let i = 0; i < 11; i++) B.d.boite(-2.3 + i * 0.46, 2.6 + (i % 2) * 0.05, 0, 0.42, 0.1, 4.1, ton(C.paille, 0.75 + (i % 3) * 0.14), { faces: 'EOSNHB' }); E.tapis(B, 0, 0.04, 0, 3, 2.4, C.bleu, C.safran); for (let i = 0; i < 3; i++) E.jarre(B, 1.8, 0, -1 + i * 0.7, 0.9, i % 2 ? C.turquoise : C.terre); B.fin();
}

/** Tas de sel et traîneau, au bord de la sebkha. */
export function salines(B, H, r) {
  for (let i = 0; i < 14; i++) { const x = r.entre(-14, 14), z = r.entre(-12, 12), e = r.entre(0.8, 1.9); B.g.tour(x, H(x, z) - 0.1, z, [[e, 0, 0xd9cfc4], [e * 0.55, e * 0.55, 0xf3ece2], [0, e * 0.95, 0xffffff]], 8, C.blanc); B.rond(x, H(x, z), z, e * 0.7, e * 0.6); }
  B.pose(4, H(4, -15), -15, 0.6); for (const s of [-0.5, 0.5]) B.d.poutre([s, 0.1, -1.4], [s, 0.25, 1.6], 0.14, C.bois); for (let i = 0; i < 5; i++) B.d.boite(0, 0.2, -1.1 + i * 0.5, 1.3, 0.07, 0.36, C.boisClair, { faces: 'EOSNHB' }); for (let i = 0; i < 3; i++) E.sac(B, 0, 0.26, -0.8 + i * 0.7, 1.1, 0xffffff); B.fin();
}

/** Cairn du sommet du djebel, banc de pierre. */
export function cairn(B, r) {
  let y = -0.3; for (let i = 0; i < 9; i++) { const e = 1.7 * (1 - i / 10); B.pose(r.entre(-0.1, 0.1), y, r.entre(-0.1, 0.1), i * 1.1); B.g.tour(0, 0, 0, [[e * 0.9, 0, ton(C.pierreSombre, 0.7)], [e, 0.18, C.pierreSombre], [e * 0.86, 0.4, melange(C.pierre, C.pierreClaire, i / 9)], [0, 0.44, C.pierreClaire]], 7, C.pierre); B.fin(); y += 0.4; }
  B.rond(0, -0.3, 0, 1.4, 3.6); B.d.poutre([0, y - 0.5, 0], [0.1, y + 2.6, 0], 0.09, C.bois); for (const [k, c] of [[0, C.grenat], [1, 0xa3906e], [2, C.sable]]) B.t.tissu([0.08, y + 2.5 - k * 0.4, 0], [1.6 - k * 0.3, y + 2.4 - k * 0.45, 0], [1.5 - k * 0.3, y + 2.15 - k * 0.45, 0], [0.08, y + 2.15 - k * 0.4, 0], 4, 1, c, 0, u => u * 2);
  B.pose(0, 0, -4.6); B.bloc(0, -0.3, 0, 2.6, 0.75, 0.8, C.pierreSombre, { haut: C.pierreClaire }); B.fin();
}
