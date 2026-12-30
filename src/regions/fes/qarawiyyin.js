/**
 * La Qarawiyyin [H] : des nefs parallèles au mur de prière sous des toits de tuiles vertes, une cour claire, un minaret carré blanchi.
 * Simplifiée [P] : douze nefs au lieu de vingt, et pas les deux pavillons de la cour, bien plus récents.
 * Repère local : centre de la terrasse, y = 0 au sol ; le mur de prière est au sud (+z).
 */
import { C, de, ton } from '../../monde/batiments/outils.js';
import * as E from '../../monde/batiments/elements.js';
import { boutique } from './boutiques.js';
import { tuiles } from './maisons.js';
import { TUILE, CEDRE, CHAUX, PLATRE, VERT, VERT_USE, auventPorte, minaret, mur, nattes, pavement, platre, toitPyramide, toitVert } from './formes.js';

/** Emprise, cour et rythme des nefs : la prière et la foule lisent ces mêmes nombres. */
export const Q = { x0: -31, x1: 31, z0: -25, z1: 25.2, cx: 17, cz0: -21, cz1: 2.1, nef: 3.85, travee: 62 / 14, minaret: { x: -20.4, z: -12.6, c: 5.2, h: 25.5 } };
const H = 5.5, GRIS = 0xcfc4ae;

export function qarawiyyin(B, r) {
  const { x0, x1, z0, z1, cx, cz0, cz1, nef, travee } = Q;
  B.enMatiere('chaux');
  mur(B, x0, z1, x1, z1, H + 0.7, [], {}); // sud
  mur(B, x1, z1, x1, z0, H + 0.7, [{ t: 16, l: 2.3, noble: true }, { t: 38, l: 2.1 }]); // est
  mur(B, x1, z0, x0, z0, H + 0.7, [{ t: 12, l: 2.1 }, { t: 31, l: 2.8, noble: true }, { t: 52, l: 2.1 }]); // nord
  mur(B, x0, z0, x0, z1, H + 0.7, [{ t: 24, l: 2.3, noble: true }, { t: 41, l: 2.1 }]); // ouest
  adossees(B, r); B.enMatiere('pierre_lisse'); // dedans, l'enduit est refait chaque année

  /** Une file d'arcs le long de x ; de loin, celles qu'on ne voit pas du dehors disparaissent. */
  const file = (z, i0, i1, caché) => {
    for (let i = i0; i < i1; i++) {
      const x = x0 + (i + 0.5) * travee;
      B.chez(x, z, () => {
        const arc = (g) => g.murArc({ l: travee, h: H, e: 0.6, ouv: 3.25, hn: 2.35, coul: ton(CHAUX, 0.9), haut: ton(CHAUX, 0.98), brise: 1.04, cotes: i === i0 || i === i1 - 1 });
        B.pose(x, 0, z); if (caché) B.g.seul(arc); else arc(B.g); if (!caché) for (const s of [0, Math.PI]) { B.pose(0, 0, 0, s); E.bandeau(B.d, { hn: 2.35, R: 1.62, S: 1.86, z: 0.3, ep: 0.05, blocs: 15, brise: 1.04, coul: () => PLATRE }); B.fin(); } B.fin();
      });
    }
    for (let i = i0; i <= i1; i++) { const x = x0 + i * travee; if (Math.abs(x) > 30.8) continue; B.chez(x, z, () => { B.d.boite(x, 0, z, 1.22, 1.35, 0.66, 0x9b8252, { haut: 0xb0955f, faces: 'EOSNH' }); }); B.solide(x, 0, z, 1.18, H, 0.62); } // piliers gainés de natte
  };
  for (let k = -6; k <= 5; k++) {
    const z = cz1 + k * nef; if (k >= 0) { file(z, 0, 14, k > 0); } else { file(z, 0, 3, k > -6); file(z, 11, 14, k > -6); if (k === -6) file(z, 3, 11, false); }
    const zc = z + nef / 2, y = H - 0.05;
    const toit = (a, b) => { for (let u = a; u < b - 0.1; u += (b - a) / Math.round((b - a) / 10.4)) { const l = (b - a) / Math.round((b - a) / 10.4); B.chez(u + l / 2, zc, () => toitVert(B, u + l / 2, y, zc, l + 0.02, nef + 0.1, 1.55, { coul: (k * 3 + Math.round(u)) % 4 ? VERT : VERT_USE })); } };
    if (k >= 0) { toit(x0, -2.9); toit(2.9, x1); nattes(B, x0 + 0.4, x1 - 0.4, z, Math.min(z + nef, z1 - 0.35), 0.03); } else { toit(x0, -cx + 0.3); toit(cx - 0.3, x1); nattes(B, x0 + 0.4, -cx - 0.3, z, z + nef, 0.03); nattes(B, cx + 0.3, x1 - 0.4, z, z + nef, 0.03); }
  }
  { const zc = (z0 + cz0) / 2; for (let i = 0; i < 6; i++) { const l = 62 / 6, x = x0 + (i + 0.5) * l; B.chez(x, zc, () => toitVert(B, x, H - 0.05, zc, l + 0.02, 4.2, 1.55)); } nattes(B, x0 + 0.4, x1 - 0.4, z0 + 0.4, cz0 - 0.3, 0.03); } // galerie nord
  // Côtés de la cour : arcs le long de z
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = cz0 + (i + 0.5) * nef; B.chez(s * cx, z, () => { B.pose(s * cx, 0, z, -s * Math.PI / 2); B.g.murArc({ l: nef, h: H, e: 0.6, ouv: 2.75, hn: 2.35, coul: ton(CHAUX, 0.9), haut: CHAUX, brise: 1.08 }); E.bandeau(B.d, { hn: 2.35, R: 1.37, S: 1.6, z: 0.3, ep: 0.05, blocs: 13, brise: 1.08, coul: () => PLATRE }); B.fin(); }); if (i) B.solide(s * cx, 0, cz0 + i * nef, 0.62, H, 1.1); }
  // Corniche de cèdre et auvent de tuiles tout autour de la cour
  for (const [x, z, a, l] of [[0, cz0 + 0.3, 0, 34], [0, cz1 - 0.3, Math.PI, 34], [-cx + 0.3, (cz0 + cz1) / 2, Math.PI / 2, 22.6], [cx - 0.3, (cz0 + cz1) / 2, -Math.PI / 2, 22.6]]) { const n = Math.round(l / 8.5), u = l / n; for (let i = 0; i < n; i++) { B.pose(x, 0, z, a); B.pose(-l / 2 + (i + 0.5) * u, 0, 0); const p = B.monde(0, 0, 0), q = B.q; B.ici(p.x, p.z); auventPorte(B, u - 0.18, H + 0.1, 0); B.entrer(q); B.fin(); B.fin(); } }

  cour(B, r); nefAxiale(B, r); mihrab(B, r);
  const m = Q.minaret; B.chez(m.x, m.z, () => { B.pose(m.x, 0, m.z); minaret(B, { c: m.c, h: m.h, coul: 0xf0e8d8 }); mat(B, m); B.fin(); });
  // Coupole blanche au-dessus de la porte du nord [H : la coupole de Bab al-Ward]
  B.chez(0, z0 + 2, () => { B.g.boite(0, H + 0.4, z0 + 2.1, 4.4, 2.4, 4.4, ton(CHAUX, 0.9), { haut: CHAUX }); B.g.coupole(0, H + 2.75, z0 + 2.1, 2, 1.9, 20, 6, CHAUX, ton(CHAUX, 1.06)); for (let k = 0; k < 4; k++) { B.pose(0, H + 0.4, z0 + 2.1, (k * Math.PI) / 2); E.merlons(B, -2.1, 2.1, 2.36, 2.0, 0.26, CHAUX, { l: 0.4, h: 0.4, vide: 0.26 }); for (const s of [-1, 0, 1]) E.fondArc(B.d, s * 1.2, 0.55, 0.42, 0.8, 2.22, C.ombre); B.fin(); } });
}

/** Contre le mur du sud, la place Seffarine a poussé [P] : une file d'échoppes basses, puis des contreforts et des bancs. */
function adossees(B, r) {
  const z = Q.z1 + 0.4, p = 2.1;
  for (let i = 0; i < 6; i++) {
    const l = 4.05, x = -25.6 + i * (l + 0.1), h = r.entre(2.75, 3.15), coul = r.parmi([0xc9ab82, 0xd5cbb6, 0xbf9d75, 0xdcd2be]); if (i === 3) { E.banc(B, x, z + 0.3, 3, 0xb9a888); continue; }
    B.chez(x, z, () => {
      B.g.boite(x, -1, z + p / 2, l, h + 1, p, ton(coul, 0.72), { haut: coul, faces: 'EOSN', arr: 0.02 }); B.solide(x, -1, z + p / 2, l, h + 1.2, p);
      B.pose(0, 0, z); tuiles(B, x, l + 0.1, p + 0.55, h - 0.05, h + 0.75, TUILE, 0.26); B.fin();
      B.pose(0, 0, z + p); boutique(B, x, 2.5, i === 4 ? 'fer' : 'cuivre', r, { mur: coul, rue: 'seffarine' });
      for (const s of [-1, 1]) { B.d.pose(x + s * 1.72, r.entre(1.5, 1.8), 0.05, 0, Math.PI / 2 - 0.08); B.d.tour(0, 0, 0, [[0, 0, ton(C.cuivre, 0.6)], [0.25, 0.02, ton(C.cuivre, 0.8)], [0.32, 0.06, C.cuivre]], 16, C.cuivre); B.d.fin(); }
      B.fin();
    });
  }
  for (const x of [-29.6, 1.5, 7.6, 13.7, 19.8, 25.9]) B.chez(x, z, () => { B.g.tronc(x, -1.2, z + 0.4, 1.15, 5.6, 0.95, 0.62, ton(CHAUX, 0.66), ton(CHAUX, 0.98)); B.solide(x, -1.2, z + 0.4, 1.1, 5.6, 0.9); });
  for (const x of [4.5, 16.7]) E.banc(B, x, z + 0.3, 2.6, 0xb9a888);
  // L'arbre de la place, dans son muret
  B.planter('oranger', -20.4, 0, z + 4.4, 2.3, 1.2, [0.85, 0.95, 0.8]); B.g.tour(-20.4, -0.6, z + 4.4, [[1.05, 0, 0x9c8a6a], [1.0, 1.0, 0xbfae8c], [0.62, 1.02, 0x6b5238]], 10, 0xb9a888); B.rond(-20.4, 0, z + 4.4, 1, 0.5);
}

/** Le mât du minaret : drapeau blanc le jour, lanterne la nuit [une seule étude le dit : probable]. */
function mat(B, m) {
  const y = m.h, a = m.c / 2 - 0.5; B.d.poutre([a, y, -a], [a, y + 7.4, -a], 0.13, CEDRE);
  B.t.tissu([a, y + 7.2, -a], [a + 2.6, y + 7.1, -a], [a + 2.5, y + 5.6, -a], [a, y + 5.5, -a], 6, 3, 0xefe8d8, 0, (u) => u * 2.4);
  E.corpsLanterne(B, a - 0.25, y + 4.6, -a, 2.2);
}

function cour(B, r) {
  const { cx, cz0, cz1 } = Q; pavement(B, -cx, cx, cz0, cz1, 0.02, 0xd8d2be);
  E.carrelage(B, -cx + 0.6, cx - 0.6, cz0 + 0.6, cz1 - 0.6, 0.028, 0xcfc6ae, 1.15, r);
  for (const [z, s] of [[-9.4, 1], [-1.6, 0.6], [-17.4, 0.6]]) { // le grand bassin et ses deux petits frères
    B.g.tour(0, 0, z, [[2.5 * s, 0, ton(GRIS, 0.8)], [2.45 * s, 0.34, GRIS], [2.1 * s, 0.38, ton(GRIS, 1.05)], [2.05 * s, 0.2, ton(0x3f6f5b, 0.9)]], 16, GRIS, 0, 0);
    B.d.tour(0, 0.27, z, [[2.08 * s, 0, de(0x55706a, 'oeil')], [0, 0.001, de(0x55706a, 'oeil')]], 16, C.eau); B.rond(0, 0, z, 2.5 * s, 0.4);
    if (s === 1) { B.d.tour(0, 0.2, z, [[0.3, 0, GRIS], [0.16, 0.4, GRIS], [0.16, 0.8, GRIS], [0.8, 0.98, ton(GRIS, 1.05)], [0.74, 1.04, GRIS], [0, 0.94, C.eau]], 16, GRIS); B.d.poutre([0, 1.1, z], [0, 1.5, z], 0.05, 0xd8e6e2); }
  }
}

/** La nef qui mène au mihrab, plus haute que les autres. */
function nefAxiale(B, r) {
  const { cz1, z1, nef } = Q;
  for (let k = 0; k < 6; k++) {
    const z = cz1 + (k + 0.5) * nef; B.chez(0, z, () => {
      for (const s of [-1, 1]) { B.g.boite(s * 2.72, H - 0.05, z, 0.4, 2.1, nef + 0.02, ton(CHAUX, 0.88), { haut: CHAUX, faces: 'EO' }); for (const d of [-0.9, 0.9]) { B.pose(s * 2.92, H, z + d, s * Math.PI / 2); E.fondArc(B.d, 0, 0.5, 0.5, 0.7, 0.01, C.ombre); B.fin(); B.pose(s * 2.5, H, z + d, -s * Math.PI / 2); platre(B, 0, 0.4, 0, 1.3, 1.3); B.fin(); } }
      B.pose(0, 0, z, Math.PI / 2); toitVert(B, 0, H + 2, 0, nef + 0.04, 6.1, 1.9); B.fin();
      if (k % 2 === 0) lustre(B, 0, 3.5, z);
    });
  }
  B.g.boite(0, H - 0.05, cz1, 5.8, 2.1, 0.5, ton(CHAUX, 0.9), { haut: CHAUX, faces: 'SN' }); B.pose(0, 0, cz1 - 0.25, Math.PI); platre(B, 0, H + 0.5, 0, 4.6, 1.2); B.fin();
}
/** Lustre de bronze : trois couronnes de lampes. */
function lustre(B, x, y, z) {
  B.d.poutre([x, y + 0.9, z], [x, y + 4, z], 0.035, C.fer); const k = ton(C.laiton, 0.55);
  for (const [R, h] of [[0.85, 0], [0.58, 0.34], [0.3, 0.66]]) {
    B.d.tour(x, y + h, z, [[R, 0, k], [R * 1.03, 0.05, C.laiton], [R * 0.93, 0.07, k], [R * 0.93, 0, k]], 14, k); const n = Math.round(R * 11);
    B.l.seul((l) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, X = x + Math.cos(a) * R * 0.97, Z = z + Math.sin(a) * R * 0.97; l.tour(X, y + h + 0.06, Z, [[0.02, 0, ton(0xffb45a, 0.5)], [0.045, 0.07, ton(0xffb45a, 2.2)], [0.02, 0.15, ton(0xffb45a, 0.7)]], 4, 0xffb45a); } });
  }
  B.d.tour(x, y + 0.7, z, [[0.3, 0, k], [0.12, 0.2, C.laiton], [0, 0.3, k]], 10, k); B.lampe(x, y + 0.2, z, 9);
}

function mihrab(B, r) {
  const { z1 } = Q; B.pose(0, 0, z1 - 0.42, Math.PI);
  E.fondArc(B.d, 0, 0.02, 1.7, 2.2, 0.03, 0x6d5a45, 0x3e3228); B.lampe(0, 1.7, 1.1, 6);
  E.bandeau(B.d, { hn: 2.2, R: 0.86, S: 1.38, z: 0.03, ep: 0.1, blocs: 17, brise: 1.12, coul: (k) => (k % 2 ? 0xd9c69a : PLATRE) }); E.bandeau(B.d, { hn: 2.2, R: 1.42, S: 1.52, z: 0.03, ep: 0.14, blocs: 21, brise: 1.12, coul: () => 0x4d6a78 });
  for (const s of [-1, 1]) { B.d.tour(s * 1.0, 0, 0.16, [[0.13, 0, 0xd8d0c0], [0.1, 0.14, 0xb8b0a0], [0.09, 1.9, 0xc8c0b0], [0.15, 2.2, 0xe2d6bc]], 10, 0xc8c0b0); platre(B, s * 2.35, 0.95, 0.02, 1.1, 3.1); E.zellige(B, s > 0 ? 1.55 : -4.2, s > 0 ? 4.2 : -1.55, 0.02, 0.04, 0.85, { tons: [0x3f5f70] }); platre(B, s * 3.6, 0.95, 0.02, 1.1, 3.1); }
  platre(B, 0, 4.15, 0.02, 8.3, 0.95); B.fin();
  // Chaire de cèdre incrusté, à droite du mihrab
  const n = 8; for (let i = 0; i < n; i++) B.d.boite(-2.55, 0, z1 - 3.4 + i * 0.3, 0.85, 0.3 + i * 0.27, 0.31, ton(CEDRE, 0.8), { haut: CEDRE, dessus: 0x8d6844 });
  for (const s of [-1, 1]) B.d.poutre([-2.55 + s * 0.42, 0.95, z1 - 3.5], [-2.55 + s * 0.42, 3.1, z1 - 1.1], 0.09, 0x8d6844); B.d.boite(-2.55, 0, z1 - 3.6, 0.95, 2.4, 0.12, CEDRE, { haut: 0x8d6844, faces: 'EO' }); B.solide(-2.55, 0, z1 - 2.1, 0.9, 1.6, 2.7);
  // Toit vert à quatre pentes au-dessus du mihrab
  B.chez(0, z1 - 2, () => { B.g.boite(0, H + 1.2, z1 - 2.2, 5.6, 3.1, 4.6, ton(CHAUX, 0.9), { haut: CHAUX, faces: 'EOSN' }); toitPyramide(B, 0, H + 4.25, z1 - 2.2, 6.1, 2.6); });
}
