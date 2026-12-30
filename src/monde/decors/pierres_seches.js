/**
 * Pierres de la campagne : enclos de l'oliveraie et maçonnerie du Vieux Puits, montés pierre par pierre. [P]
 *
 *   creerPierresSeches(ctx, { puits: { x, z }, clos: [[x0, z0, x1, z1], …] })   coordonnées du monde → { groupe, maj(oeil) }
 *
 * Les collisions restent celles des lieux (batiments/campagne.js) : ici, on ne fait que montrer.
 */
import { ton } from '../damas/mailleur.js';
import { OBJETS } from './catalogue.js';
import { MAT as m } from './etabli.js';
import { moellon } from './objets_faubourg.js';
import { creerDecors } from './pose.js';

const PI2 = Math.PI * 2, TEINTES = [0x8f8169, 0x857a68, 0x9a8a6c, 0x7a7264, 0x8a7458, 0xa0937c], teinte = (A) => ton(A.parmi(TEINTES), A.r(0.68, 1.1));

/** Margelle : trois assises de pierres dressées à la main, la dernière lustrée et entaillée par des siècles de cordes. */
function margelle(A, { r = 1.55, h = 0.86 } = {}) {
  const rangs = 3, n = A.finesse > 1 ? 11 : 17; A.matiere(m.pierre_lisse);
  for (let j = 0; j < rangs; j++) for (let i = 0; i < n; i++) {
    const a = ((i + (j % 2) * 0.5 + A.r(-0.1, 0.1)) / n) * PI2, H = h / rangs, haut = j === rangs - 1, L = (PI2 * r) / n;
    A.poser(Math.cos(a) * (r + A.r(-0.03, 0.04)), j * H + H * 0.5 - 0.03, Math.sin(a) * (r + A.r(-0.03, 0.04)), Math.PI / 2 - a);
    moellon(A, 0, 0, 0, L * A.r(0.52, 0.6), H * (haut ? 0.5 : A.r(0.52, 0.62)), 0.3, ton(teinte(A), haut ? 1.16 : 1), A.r(0.32, 0.46)); A.fin();
  }
  A.matiere(m.oeil).nappe(24, 1, (u, v) => [Math.cos(-u * PI2) * (r - 0.2) * v, 0.04, Math.sin(-u * PI2) * (r - 0.2) * v], 0x07090a, { envers: true });
}
/** Tour du puits : dalles inégales, enfoncées, disjointes, plus serrées près de la margelle. */
function dallage(A, { r0 = 1.9, r1 = 5 } = {}) {
  A.matiere(m.pierre_lisse);
  for (let q = r0 + 0.3, j = 0; q < r1; j++) { const pas = A.r(0.56, 0.74), n = Math.round((PI2 * q) / A.r(0.72, 0.9)); for (let i = 0; i < n; i++) { if (A.r() < 0.08 + 0.5 * Math.max(0, (q - r1 + 1.1) / 1.1)) continue; const a = ((i + A.r(-0.12, 0.12)) / n) * PI2; A.poser(Math.cos(a) * q, A.r(-0.05, -0.015), Math.sin(a) * q, Math.PI / 2 - a); moellon(A, 0, 0, 0, ((PI2 * q) / n) * A.r(0.46, 0.54), A.r(0.06, 0.085), pas * A.r(0.46, 0.54), ton(teinte(A), A.r(0.8, 1.05)), A.r(0.35, 0.6)); A.fin(); } q += pas; }
}
/** Abreuvoir : blocs dressés, bords usés par les cous des bêtes, eau sombre et trace de débordement. */
function abreuvoir(A, { l = 5, e = 1.1, h = 0.62 } = {}) {
  A.matiere(m.pierre_lisse); A.boite(0, -0.08, 0, e * 0.86, 0.3, l * 0.98, ton(TEINTES[1], 0.8), { k: 0.05, n: 2 });
  for (const s of [-1, 1]) { for (let z = -l / 2; z < l / 2 - 0.1;) { const w = Math.min(l / 2 - z, A.r(0.7, 1.15)); A.poser(s * (e / 2 - 0.12), h * 0.5, z + w / 2, Math.PI / 2 + A.r(-0.03, 0.03)); moellon(A, 0, 0, 0, w * 0.53, h * A.r(0.5, 0.55), 0.13, ton(teinte(A), 1.08), 0.34); A.fin(); z += w; } A.poser(0, h * 0.5, s * (l / 2 - 0.12), 0); moellon(A, 0, 0, 0, e * 0.42, h * 0.52, 0.13, teinte(A), 0.34); A.fin(); }
  A.matiere(m.oeil).nappe(1, 1, (u, v) => [(u - 0.5) * (e - 0.4), h - 0.13, (v - 0.5) * (l - 0.4)], 0x1c2a26, { envers: true });
}
Object.assign(OBJETS, { margelle, dallage, abreuvoir });

export function creerPierresSeches(ctx, { puits, clos }) {
  const scenes = [{ nom: 'le Vieux Puits', x: puits.x, z: puits.z, a: 0, sale: [0.25, 0, 0], ombre: true, objets: [['dallage', 0, 0, { a: 0 }], ['margelle', 0, 0, { a: 0 }], ['abreuvoir', 5.6, 2.6, { a: 0.4 }], ['abreuvoir', 6.4, -3.4, { a: -0.35 }], ['abreuvoir', -6, 3, { a: -0.5 }]] }];
  for (const [x0, z0, x1, z1] of clos) { // morceaux de cinq mètres, dix par scène : les bouts se chevauchent
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 10)), a = Math.atan2(-(z1 - z0), x1 - x0), l = L / n;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; scenes.push({ nom: 'enclos de l’oliveraie', x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, a, sale: [0.2, 0, 0], ombre: true, objets: [-1, 1].map((s) => ['muret_sec', s * l * 0.25, 0, { a: 0, l: l / 2 + 0.12, h: 0.92, ruine: 0.16 + 0.3 * (((i * 7 + s * 3 + L) % 5) / 5) }]) }); }
  }
  const D = creerDecors(scenes, { sol: (x, z) => ctx.terrain.hauteur(x, z), graine: 700, portees: [5, 38, 420] }); D.groupe.name = 'pierres sèches (décors)';
  return { groupe: D.groupe, maj(oeil) { D.avancer(); D.maj(oeil); } };
}
