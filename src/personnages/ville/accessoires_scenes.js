// Ce que les petites scènes manipulent : la balle de chiffon, le drap, la charrette… Modelés sur l'établi des décors, pour la même matière.
import { MATIERES as m } from '../../coeur/matieres.js';
import { Etabli } from '../../monde/decors/etabli.js';
import { OBJETS } from '../../monde/decors/catalogue.js';
import { DECORS_SPECTACLES } from './spectacles/objets_spectacles.js';

const TAU = Math.PI * 2;
const PROPRES = {
  ...DECORS_SPECTACLES,
  /** Chiffons noués en boule, ficelés. */
  balle(A) { A.matiere(m.laine).masse(0, 0, 0, 0.11, 0.105, 0.11, 0x8a6a48, { n: 14, bosse: 0.1 }); A.matiere(m.cuir); for (const a of [0, 1.1, 2.2]) A.tube(Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * TAU; return [Math.sin(t) * 0.112 * Math.cos(a), Math.cos(t) * 0.108, Math.sin(t) * 0.112 * Math.sin(a), 0.006]; }), 4, 0x4a3a28); },
  /** Orange amère, pastèque, tout ce qui roule. */
  orange(A, { r = 0.045, couleur = 0xa8642a } = {}) { A.matiere(m.cuir).masse(0, 0, 0, r, r, r, couleur, { n: 10, bosse: 0.04 }); },
  pasteque(A) { A.matiere(m.cuir).masse(0, 0, 0, 0.17, 0.15, 0.15, 0x3c4a2a, { n: 14, bosse: 0.04 }); },
  /** Drap mouillé, pendu par le haut : l'origine est au fil. */
  drap(A, { l = 1.25, h = 1.35, couleur = 0xa89c84 } = {}) {
    for (const s of [0, 0.008]) A.matiere(m.laine).nappe(16, 10, (u, v) => { const x = (s ? 0.5 - u : u - 0.5) * l, y = -v * h; return [x * (1 - 0.05 * v), y - 0.03 * Math.sin(u * 9) * v, 0.05 * Math.sin(x * 9 + v * 2) * (0.25 + v) + s - 0.004]; }, couleur);
  },
  /** Le drap sur la tête d'un enfant : un petit fantôme. */
  fantome(A) { A.matiere(m.laine).nappe(26, 12, (u, v) => { const a = -u * TAU, r = 0.03 + 0.34 * Math.sin(Math.min(1, v * 1.25) * 1.45) ** 0.8 + 0.05 * v * Math.sin(a * 7), y = 1.27 - 1.02 * v ** 1.5; return [Math.sin(a) * r, y + 0.03 * v * Math.sin(a * 5), Math.cos(a) * r]; }, 0xa89c84); },
  /** Charrette à deux roues, brancards vers +z, chargée à ras. */
  charrette(A) {
    OBJETS.charrette(A, { brisee: false });
    for (const [x, y, z, o] of [[-0.3, 0.72, -0.3, {}], [0.32, 0.72, -0.25, { l: 0.7 }], [0, 0.72, 0.3, { l: 0.9 }], [0.05, 1.18, -0.1, { l: 0.75 }]]) { A.poser(x, y, z, 0.1 * x); OBJETS.ballot(A, o); A.fin(); }
  },
  /** Un tapis roulé, long de deux mètres, à porter à deux. */
  tapis(A) { A.poser(0, 0, 0, Math.PI / 2); OBJETS.tapis_roule(A, { l: 2.2, k: 0.17, couleur: 0x6a2a20 }); A.fin(); },
  enclume(A) { A.poser(0, 0, 0).taille(0.55, 1, 0.55); OBJETS.souche(A, {}); A.fin(); /* racines resserrées : le forgeron a les pieds sur les pavés */ A.matiere(m.metal).boite(0, 0.42, 0, 0.42, 0.1, 0.15, 0x3a3a3c); A.boite(0, 0.36, 0, 0.18, 0.08, 0.13, 0x333335); },
  fer_rouge(A) { A.matiere(m.metal).tube([[0, 0, -0.18, 0.012], [0, 0, 0.05, 0.012], [0, 0, 0.16, 0.014]], 6, 0xc0501c); },
  poisson(A) { A.matiere(m.cuir); A.nappe(12, 8, (u, v) => { const a = -u * TAU, r = 0.045 * Math.sin(Math.PI * Math.min(1, v * 1.02)) ** 0.7; return [Math.sin(a) * r * 0.45, Math.cos(a) * r, (v - 0.5) * 0.3]; }, 0x6c747a); A.boite(0, 0, 0.17, 0.008, 0.09, 0.05, 0x5a6268); },
  corde_linge(A, { l = 4 } = {}) { A.matiere(m.cuir).tube(Array.from({ length: 11 }, (_, i) => [(i / 10 - 0.5) * l, 1.98 - 0.12 * Math.sin((i / 10) * Math.PI), 0, 0.007]), 4, 0x7a6a4c); A.matiere(m.bois); for (const s of [-1, 1]) A.tube([[s * l * 0.5, 0, 0, 0.035], [s * l * 0.5 + 0.02, 1, 0, 0.03], [s * l * 0.5, 2.05, 0, 0.026]], 7, 0x5a4632); },
  /** Jeu de cases creusées dans le sol, et ses cailloux. [P] */
  cases(A) { A.matiere(m.terre); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) A.masse((i - 2) * 0.1, 0.004, (j - 2) * 0.1, 0.03, 0.006, 0.03, 0x4a3b2a, { n: 7 }); A.matiere(m.pierre_taillee); for (let i = 0; i < 13; i++) A.masse((Math.floor(A.r(0, 5)) - 2) * 0.1, 0.02, (Math.floor(A.r(0, 5)) - 2) * 0.1, 0.02, 0.014, 0.018, i % 2 ? 0x2e2a28 : 0xa89c88, { n: 7 }); },
  planche_ecrire(A) { A.matiere(m.bois).boite(0, 0, 0, 0.34, 0.015, 0.26, 0x5a4029); A.poser(0, 0.02, 0); OBJETS.feuillet(A, {}); A.fin(); },
  plateau_pain(A) { A.matiere(m.bois).boite(0, 0, 0, 0.62, 0.025, 0.46, 0x6a4e32); for (let i = 0; i < 6; i++) { A.poser((i % 3 - 1) * 0.19, 0.03 + (i > 2 ? 0.01 : 0), (i > 2 ? 0.11 : -0.11), i); OBJETS.pain(A, { entame: false }); A.fin(); } },
  /** Filet mouillé étalé dans l'eau, ses lièges et ses deux cordes vers la rive (-x). [P] */
  filet(A) {
    A.matiere(m.cuir); const p = (u, v) => [-1.6 + 3.4 * u, 0.03 + 0.05 * Math.sin(u * 7 + v * 5) * Math.sin(v * 9), (v - 0.5) * (1.2 + 3.2 * Math.sin(u * 1.5))];
    for (let i = 0; i <= 16; i++) { A.tube(Array.from({ length: 13 }, (_, k) => [...p(i / 16, k / 12), 0.006]), 3, 0x5a4c38); A.tube(Array.from({ length: 13 }, (_, k) => [...p(k / 12, i / 16), 0.006]), 3, 0x5a4c38); }
    for (let i = 0; i < 11; i++) { const [x, y, z] = p(1, i / 10); A.masse(x, y + 0.02, z, 0.06, 0.04, 0.06, 0x7a5c3c, { n: 8 }); }
    for (const s of [-1, 1]) A.tube([[-1.6, 0.05, s * 0.6, 0.014], [-3.4, 0.35, s * 1.6, 0.014], [-5.6, 0.95, s * 2.2, 0.014], [-7.6, 1, s * 2.3, 0.014]], 5, 0x6e5c40);
  },
  babouche_mouillee(A) { A.poser(0, 0, 0, 0.4, 0, 0.3); A.matiere(m.cuir).nappe(12, 8, (u, v) => { const a = -u * TAU, r = 0.05 * Math.sin(Math.PI * (0.1 + 0.86 * v)) ** 0.6; return [Math.sin(a) * r, Math.cos(a) * r * 0.6 + 0.05 * v ** 5, (v - 0.5) * 0.27]; }, 0x5a3422); A.fin(); },
  /** Gerbe ou meule basse de blé coupé. */
  foin(A, { k = 0.45, h = 0.7 } = {}) {
    A.matiere(m.sable); const H = h * 1.35, taille = 0.44; // des tiges serrées par un lien, évasées en haut et en bas, un peu penchées
    for (let i = 0; i < 150; i++) {
      const c = A.r(0, TAU), q = k * 0.62 * Math.sqrt(A.r()), x = Math.sin(c), z = Math.cos(c), l = H * A.r(0.82, 1.08), p = 0.07 * H, n = i % 4 ? 0xa58c54 : 0x84693a;
      A.tube([[x * q * 0.95, 0, z * q * 0.95, 0.006], [x * q * 0.42 + p * taille, H * taille, z * q * 0.42, 0.006], [x * q * 0.95 + p, l * 0.82, z * q * 0.95, 0.006], [x * q * 1.5 + p * 1.4, l * 0.97, z * q * 1.5, 0.013], [x * q * 1.75 + p * 1.6, l, z * q * 1.75, 0.003]], 4, n);
    }
    for (const y of [-0.012, 0.012]) A.tube(Array.from({ length: 13 }, (_, i) => { const c = (i / 12) * TAU; return [Math.sin(c) * k * 0.29 + 0.031 * H, H * taille + y, Math.cos(c) * k * 0.29, 0.012]; }), 4, 0x7a6234);
  },
  /** Blé sur pied. */
  touffe(A, { k = 0.24, h = 0.85, n = 34, couleur = 0xa8904c } = {}) { A.matiere(m.paille ?? m.sable); for (let i = 0; i < n; i++) { const a = A.r(0, TAU), q = k * Math.sqrt(A.r()) * 1.5, x = Math.sin(a) * q, z = Math.cos(a) * q, l = h * A.r(0.75, 1.1), p = A.r(-0.1, 0.1), w = A.r(-0.1, 0.1); A.tube([[x, -0.05, z, 0.004], [x + p * 0.4, l * 0.6, z + w * 0.4, 0.0035], [x + p, l * 0.88, z + w, 0.011], [x + p * 1.3, l, z + w * 1.3, 0.004]], 3, couleur); } },
  brique_seule(A) { A.matiere(m.pierre_taillee).boite(0, 0, 0, 0.24, 0.07, 0.12, 0x745844); },
};
const FORMES = new Map();
function poserObjet(A, nom, o) { (PROPRES[nom] ?? OBJETS[nom])?.(A, o ?? {}) ?? null; if (!PROPRES[nom] && !OBJETS[nom]) console.warn('Scènes : objet inconnu', nom); }

/** Objet mobile ; la forme est partagée quand deux scènes emploient le même. */
export function fabriquerObjet(nom, o) {
  const cle = nom + JSON.stringify(o ?? {}); let g = FORMES.get(cle);
  if (!g) { const A = new Etabli({ finesse: 1, graine: 5 }); poserObjet(A, nom, o); FORMES.set(cle, (g = A.maille({ ombre: true, nom: 'scene:' + nom }))); return g; }
  return g.clone();
}
/** Tout ce qui ne bouge pas dans une scène, fondu en un seul objet : [nom, x, z, { y, a, … }]. */
export function fabriquerDecor(liste, S, sol = null) {
  const A = new Etabli({ finesse: 1, graine: 11 + Math.round(Math.abs(S.x * 3 + S.z)) }); A.salir(0.2, 0, 0);
  for (const [nom, x, z, o = {}] of liste) { A.poser(x, (o.y ?? 0) + (sol ? sol(S.x + x, S.z + z) - S.y : 0), z, o.a ?? A.r(0, 6), o.rx ?? 0, o.rz ?? 0); poserObjet(A, nom, o); A.fin(); }
  const g = A.maille({ ombre: true, nom: 'scene' }); g.position.set(S.x, S.y, S.z); return g;
}
