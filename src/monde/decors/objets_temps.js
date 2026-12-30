/**
 * Décors à états : la même chose à plusieurs moments. Chaque objet : (A, options), base en y = 0, dos au mur en z = 0. Statut [P].
 *
 *   etal_reste    { reste: 1 plein | 0.5 à moitié | 0 vide, garni }     un tréteau et ses couffins, qui se vident
 *   toile_etal    { etat: 'tendue' | 'relevee' | 'pliee' }              la même bâche, ses quatre perches
 *   volets        { ouvert: 0 à 1, l, h }                               deux battants de bois au mur
 *   charge_versee { quoi }                                              un bât a versé : couffins, grain, corde coupée
 *   plaie_mur     { stade: 1 ouvert | 2 à moitié | 3 enduit frais }     un mur qu'on répare
 *   balles        { ouvertes: 0 à 3 }                                   marchandises qu'on ouvre devant le douanier
 *   louche, jarre_eau                                                   l'eau vendue à la louche
 */
import { fbm } from '../../coeur/hasard.js';
import { lisse, meler, ton } from '../damas/mailleur.js';
import { MAT as m } from './etabli.js';
import { OBJETS as O } from './catalogue.js';

const PI2 = Math.PI * 2, BOIS = 0x5e4a36, TOILE = 0x9a7a50, met = (A, nom, x, y, z, a, o = {}) => { A.poser(x, y, z, a ?? A.r(0, 6)); O[nom](A, o); A.fin(); };

export function etal_reste(A, { reste = 1, l = 1.8, p = 0.75, h = 0.68, garni = ['dattes', 'olives', 'oignon', 'noix', 'pois', 'navet'], couleur = 0x6a3a2c } = {}) {
  O.treteau(A, { l, p, h, couleur, garni: (B, L, P) => {
    const n = Math.ceil(garni.length / 2);
    garni.forEach((q, i) => {
      const x = ((i % n) + 0.5) / n - 0.5, z = (i < n ? -0.2 : 0.19) * P, k = (L / n) * 0.4, part = reste >= 1 ? 1 : reste <= 0 ? 0 : [0.75, 0, 0.3, 0.45, 0.9, 0][i % 6]; B.poser(x * L * 0.92, 0, z, B.r(0, 6));
      if (part === 0 && i % 3 === 0) { B.poser(0, 0.02, 0, 0, 0, 0); O.couffin(B, { k, h: 0.16, couche: true }); B.fin(); } // vide : retourné sur le flanc
      else { O.couffin(B, { k, h: 0.16 }); if (part > 0) { B.poser(0, 0.03 + 0.09 * part, 0); O.contenu(B, { quoi: q, k: k * (0.72 + 0.26 * part), h: 0.02 + 0.08 * part }); B.fin(); } }
      B.fin();
    });
  } });
  if (reste <= 0) { met(A, 'tissu_jete', l * 0.3, h + 0.02, p * 0.5, 0.4, { l: 0.5, p: 0.4 }); met(A, 'balai', -l * 0.56, 0, 0.2, 0.2, { rx: -0.1 }); } else if (reste < 1) met(A, 'couffin', l * 0.62, 0, p * 0.7, 0.3, { k: 0.2, h: 0.2 });
}

/** Quatre perches, une toile. Tendue : à l'ombre. Relevée : roulée sur sa perche de devant. Pliée : au pied, ficelée, les perches en faisceau. */
export function toile_etal(A, { etat = 'tendue', l = 3, p = 2.1, h = 2.4, couleur = TOILE, raies = 0x6a3a2c } = {}) {
  if (etat === 'tendue') { O.auvent_ilot(A, { l, p, h, couleur, raies }); return; }
  const c = (x, y, z) => ton(Math.sin((z + x * 0.2) * 22) > 0.55 ? raies : couleur, 0.62 + 0.4 * fbm(x * 5, z * 7 + y * 3, 2));
  if (etat === 'relevee') {
    A.matiere(m.bois); for (const x of [-1, 1]) for (const z of [-1, 1]) A.tube([[x * l * 0.48, -0.1, z * p * 0.46, 0.036], [x * l * 0.47, h + (z < 0 ? 0.1 : -0.12), z * p * 0.45, 0.028]], 6, ton(BOIS, A.r(0.8, 1.2)));
    A.matiere(m.laine).tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [(t - 0.5) * l * 1.04, h + 0.06 - 0.16 * Math.sin(t * Math.PI), -p * 0.45, 0.12 * (0.8 + 0.3 * fbm(t * 6, 3, 2))]; }), A.finesse > 1 ? 6 : 11, c); return;
  }
  A.matiere(m.laine).tube(Array.from({ length: 8 }, (_, i) => { const t = i / 7; return [(t - 0.5) * l * 0.62, 0.13, -p * 0.36 + 0.03 * Math.sin(t * 9), 0.13 * (0.75 + 0.35 * Math.sin(t * Math.PI))]; }), A.finesse > 1 ? 7 : 12, c); A.matiere(m.cuir); for (const x of [-0.28, 0.3]) A.tube(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * PI2; return [x * l * 0.6, 0.13 + Math.sin(a) * 0.145, -p * 0.36 + Math.cos(a) * 0.145, 0.011]; }), 4, 0x7d6a48);
  A.matiere(m.bois); for (let i = 0; i < 4; i++) A.tube([[-l * 0.34 + i * 0.05, 0.28 + (i % 2) * 0.05, -p * 0.36 - 0.08 + i * 0.03, 0.034], [l * 0.42 - i * 0.06, 0.3 + (i % 3) * 0.04, -p * 0.36 + 0.06 - i * 0.04, 0.027]], 6, ton(BOIS, A.r(0.8, 1.2)));
}

/** Deux battants d'ais cloués, un peu de guingois. Fermés, une barre les tient ; ouverts, on voit le noir de la boutique. */
export function volets(A, { ouvert = 1, l = 1.3, h = 1.2, y = 0.95, couleur = 0x4a5a5a } = {}) {
  A.matiere(m.bois); if (ouvert > 0.05) A.matiere(m.laine).nappe(1, 1, (u, v) => [(u - 0.5) * l, y + v * h, 0.012], 0x0b0908); A.matiere(m.bois);
  for (const [Y, H] of [[y - 0.09, 0.1], [y + h, 0.11]]) A.boite(0, Y, 0.04, l + 0.2, H, 0.1, BOIS, { k: 0.02 });
  for (const s of [-1, 1]) { A.poser((s * l) / 2, y, 0.05, -s * ouvert * (s < 0 ? 2.75 : 2.5), 0, s * 0.008); const w = l / 2; for (let i = 0; i < 3; i++) A.boite(-s * w * ((i + 0.5) / 3), 0.01 + A.r(0, 0.02), 0, w / 3 - 0.008, h - 0.03, 0.035, ton(couleur, A.r(0.72, 1.2)), { fil: 'y', k: 0.008 }); for (const q of [0.18, 0.78]) A.boite(-s * w * 0.5, h * q, 0.026, w * 0.94, 0.09, 0.03, ton(couleur, 0.8), { k: 0.008 }); A.fin(); }
  if (ouvert < 0.05) A.boite(0, y + h * 0.5, 0.1, l * 0.92, 0.07, 0.05, ton(BOIS, 1.2), { k: 0.01 });
}

/** Le bât a tourné : un couffin crevé, l'autre debout, le grain qui file, la corde. */
export function charge_versee(A, { quoi = 'ble' } = {}) {
  met(A, 'selle', -0.9, 0.05, 0.4, 0.6, {}); met(A, 'couffin', 0.1, 0, 0.6, 1.1, { k: 0.34, h: 0.4, couche: true }); met(A, 'couffin', -0.35, 0, 1.15, 0, { k: 0.34, h: 0.4, plein: quoi }); met(A, 'contenu', 0.75, 0, 0.72, 0.2, { quoi, k: 0.5, h: 0.17 }); met(A, 'contenu', 1.35, 0, 0.95, 0.9, { quoi, k: 0.34, h: 0.06 }); met(A, 'contenu', 1.85, 0, 1.0, 0.2, { quoi, k: 0.2, h: 0.03 });
  met(A, 'corde_trainee', -0.2, 0, 1.7, 0.3, { l: 2.2 }); met(A, 'tessons', 1.1, 0, 0.25, 0, { n: 9 });
}

/** Une plaie dans un mur, aux bords rongés : moellons à nu, puis à demi rebouchée, puis l'enduit encore humide et les traces de main. */
export function plaie_mur(A, { stade = 1, l = 2.2, h = 1.9, y = 0.35 } = {}) {
  const g = A.r(0, 60), b = (a) => 1 + 0.34 * fbm(Math.cos(a) * 1.5 + g, Math.sin(a) * 1.5, 3), Y0 = y + h / 2, pt = (u, v, e) => { const a = u * PI2, q = v * b(a); return [Math.cos(a) * (l / 2) * q, Y0 + Math.sin(a) * (h / 2) * q, e]; }, n = A.finesse > 1 ? 16 : 34;
  if (stade >= 3) { A.matiere(m.chaux).nappe(n, 8, (u, v) => pt(u, v, 0.034 * (1 - v ** 6) + 0.004 * fbm(u * 30, v * 9 + g, 2)), (x, Y, z, u, v) => ton(0xa99678, 0.62 + 0.22 * fbm(x * 3 + g, Y * 9, 3) + 0.2 * v)); met(A, 'baquet', l * 0.5, 0, 0.5, 0.4, {}); met(A, 'balai', -l * 0.52, 0, 0.14, 0, { rx: -0.1 }); return; }
  A.matiere(m.terre).nappe(n, 5, (u, v) => pt(u, v, 0.014 + 0.05 * v ** 5), (x, Y, z, u, v) => meler(0x2e241a, 0x9a8260, lisse(0.62, 1, v)));
  for (let i = 0, k = A.finesse > 1 ? 12 : 30; i < k; i++) { const a = A.r(0, PI2), q = Math.sqrt(A.r()) * 0.84, X = Math.cos(a) * (l / 2) * q, Y = Y0 + Math.sin(a) * (h / 2) * q; if (stade === 2 && Y < Y0 + 0.12) continue; A.matiere(m.pierre).masse(X, Y, 0.025, A.r(0.08, 0.17), A.r(0.06, 0.11), 0.05, ton(A.parmi([0x8f8169, 0x857a68, 0x8a7458]), A.r(0.5, 0.95)), { n: 7, bosse: 0.3 }); }
  if (stade === 2) { for (let j = 0; j * 0.075 < h * 0.52; j++) for (let i = -5; i <= 5; i++) { const X = (i + (j % 2) * 0.5) * 0.24, Y = y + 0.06 + j * 0.075, k = Math.hypot(X / (l / 2), (Y - Y0) / (h / 2)); if (k > 0.86) continue; A.matiere(m.pierre_taillee).boite(X, Y, 0.045, 0.225, 0.058, 0.09, ton(0x9a6a4c, A.r(0.7, 1.15)), { k: 0.008 }); } met(A, 'brique', l * 0.42, 0, 0.75, 0.2, { n: 18 }); met(A, 'baquet', -l * 0.3, 0, 0.7, 0, { plein: false }); met(A, 'planche', 0.1, 0.02, 1.1, 0.1, { l: 1.5 }); } else { met(A, 'eboulis', 0.1, 0, 0.5, 0, { k: 0.85, h: 0.45, n: 18 }); met(A, 'gravats', -l * 0.4, 0, 0.7, 0, { k: 0.45, h: 0.2 }); }
}

/** Balles de marchandise devant la douane : fermées, puis ouvertes l'une après l'autre, la laine et l'étoffe dehors. */
export function balles(A, { ouvertes = 1 } = {}) {
  [[-0.75, 0, 0.1, 0], [0.35, 0.15, -0.2, 1], [-0.2, 0.95, 0.5, 2]].forEach(([x, z, a, i]) => {
    if (i >= ouvertes) { met(A, 'ballot', x, 0, z, a, { l: 0.95, h: 0.55, p: 0.55 }); return; } const g = i * 5;
    A.poser(x, 0, z, a); A.matiere(m.laine).nappe(14, 10, (u, v) => { const X = (u - 0.5) * 1.5, Z = (v - 0.5) * 1.15, d = Math.max(Math.abs(X) / 0.42, Math.abs(Z) / 0.26); return [X, 0.02 + 0.24 * Math.exp(-((d - 1) ** 2) * 3.5) * (0.8 + 0.4 * fbm(u * 5 + g, v * 5, 2)) + 0.012 * Math.sin(X * 21 + Z * 9), Z]; }, (X, Y, Z) => ton(0x7a6848, 0.7 + 0.4 * fbm(X * 4 + g, Z * 4, 2)), { envers: true });
    if (i === 0) met(A, 'pile_tissus', 0, 0.06, 0, 0.1, { n: 5 }); else if (i === 1) { A.matiere(m.poil).masse(0, 0.2, 0, 0.36, 0.24, 0.22, 0xc9bda2, { n: 12, bosse: 0.5 }); A.masse(0.5, 0.07, 0.3, 0.13, 0.08, 0.11, 0xc0b498, { n: 8, bosse: 0.5 }); } else { met(A, 'tapis_roule', 0, 0.1, 0, 1.5, { l: 0.9 }); met(A, 'babouches', 0.4, 0.03, 0.3, 0.4, {}); }
    met(A, 'corde_lovee', 0.72, 0.01, -0.35, 0, { k: 0.12, n: 3 }); A.fin();
  });
}

/** Louche de cuivre à long manche, accrochée au bord d'une jarre. */
export function louche(A) { A.matiere(m.metal); A.tour(0, 0, 0, [[0, 0], [0.05, 0.01], [0.072, 0.045], [0.07, 0.05]], 12, 0x9a6436); A.tube([[0.066, 0.045, 0, 0.007], [0.14, 0.16, 0, 0.006], [0.17, 0.42, 0, 0.006], [0.13, 0.46, 0, 0.006]], 5, 0x8a5a30); }
/** Grande jarre suante dans son trépied, l'eau à ras bord, la louche dedans et trois écuelles : on boit debout, on paie, on repart. */
export function jarre_eau(A) {
  A.matiere(m.bois); for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.4; A.tube([[Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42, 0.03], [Math.cos(a) * 0.3, 0.6, Math.sin(a) * 0.3, 0.026]], 6, BOIS); }
  A.matiere(m.terre).tour(0, 0.12, 0, [[0.06, 0], [0.2, 0.12], [0.36, 0.42], [0.35, 0.66], [0.22, 0.88], [0.24, 0.94], [0.2, 0.94], [0.19, 0.86]], 22, (x, y) => meler(0x5a3e2c, 0xb07a52, lisse(0.25, 0.75, y)), { sub: 2 }); A.matiere(m.oeil).nappe(14, 1, (u, v) => { const a = -u * PI2; return [Math.cos(a) * 0.19 * v, 1.0, Math.sin(a) * 0.19 * v]; }, 0x182022, {});
  met(A, 'louche', 0.1, 0.93, 0.05, 0.6, {}); met(A, 'treteau', 0.95, 0, -0.2, 0, { l: 0.9, p: 0.45, h: 0.62, garni: () => {} }); for (const [x, z] of [[0.72, 0], [0.95, 0.08], [1.18, -0.03]]) met(A, 'ecuelle', x, 0.64, z, 0, { plein: 'eau' });
}
