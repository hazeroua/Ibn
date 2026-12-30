// Outils de construction : hasard reproductible et couleurs. Les mailles viennent de maille.js.
import * as THREE from 'three';
import { MATIERES as M } from '../../coeur/matieres.js';

/** Générateur pseudo-aléatoire à graine fixe (mulberry32), avec quelques raccourcis. */
export function alea(graine) {
  let a = graine >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.entre = (min, max) => min + (max - min) * r();
  r.entier = (min, max) => Math.floor(r.entre(min, max + 1));
  r.parmi = liste => liste[Math.floor(r() * liste.length)];
  r.chance = p => r() < p;
  /** Avance de n tirages : garde la suite (donc le plan de la ville) quand un dessin en consomme moins. */
  r.passer = n => { for (let i = 0; i < n; i++) r(); };
  return r;
}

/** Palette commune (section 2 de la conception). */
export const C = {
  ocre: 0xcea66f, sable: 0xe8c98f, chaux: 0xe4d7bf, terre: 0xac765d, olive: 0x7c8450, bleu: 0x48606e,
  turquoise: 0x5f7f75, indigo: 0x242943, safran: 0xb08d56, grenat: 0x74403a,
  bois: 0x74563f, boisSombre: 0x463226, boisClair: 0xa07b56, pierre: 0xc9ab7c, pierreClaire: 0xdcc598, pierreSombre: 0x9a7d58,
  brique: 0xaf7f5e, tuile: 0x4b6253, cuivre: 0xc69b6b, laiton: 0xb0925c, fer: 0x3a3438, ombre: 0x33262a, paille: 0xceb46f,
  vertPorte: 0x4d6558, cendre: 0x4b4541, eau: 0x3a4f48, feuille: 0x688347, feuilleSombre: 0x4c6b3a, blanc: 0xece1cc,
};

/** Matière de chaque couleur de la palette. Elle suit la couleur dans `ton` et `melange` ; une couleur absente prend celle de sa couche (voir Repere). */
const MATIERE_DE = {
  sable: M.chaux, chaux: M.chaux, blanc: M.chaux, terre: M.chaux_lisse, brique: M.chaux_lisse, tuile: M.chaux_lisse, turquoise: M.chaux_lisse,
  bleu: M.bois, vertPorte: M.bois, bois: M.bois, boisClair: M.bois, boisSombre: M.bois_fonce, ombre: M.bois_fonce, pierre: M.pierre_lisse, pierreClaire: M.pierre_lisse, pierreSombre: M.pierre_lisse,
  cuivre: M.metal, laiton: M.metal, fer: M.metal, safran: M.laine, grenat: M.laine, indigo: M.laine, paille: M.tapis, cendre: M.terre, eau: M.oeil, olive: M.laine, feuille: M.laine, feuilleSombre: M.laine,
};
const matiereHex = new Map(Object.entries(MATIERE_DE).map(([n, m]) => [C[n], m]));
/** Donne une matière à une couleur : `de(0xc59b6a, 'terre')`. */
export const de = (c, matiere) => { const v = [...rvb(c)]; v.m = M[matiere]; return v; };
/** Terre du sol, amassée au pied des murs (valeurs linéaires, celles de sol_ville.js). */
export const BOUE = [0.235, 0.172, 0.115]; BOUE.m = M.terre;
const cacheCouleurs = new Map();
const couleurTemp = new THREE.Color();
/** Convertit une couleur hexadécimale en triplet linéaire (les tableaux passent tels quels). */
export function rvb(c) {
  if (typeof c !== 'number') return c;
  let v = cacheCouleurs.get(c);
  if (!v) { couleurTemp.set(c); v = [couleurTemp.r, couleurTemp.g, couleurTemp.b]; v.m = matiereHex.get(c); cacheCouleurs.set(c, v); }
  return v;
}
/** Éclaircit (f > 1) ou assombrit (f < 1) une couleur. */
export const ton = (c, f) => { const v = rvb(c), s = [v[0] * f, v[1] * f, v[2] * f]; s.m = v.m; return s; };
/** Mélange de deux couleurs. */
export const melange = (a, b, t) => {
  const u = rvb(a), v = rvb(b), s = [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t, u[2] + (v[2] - u[2]) * t];
  s.m = u.m; return s;
};

export { Maille, Repere } from './maille.js';
