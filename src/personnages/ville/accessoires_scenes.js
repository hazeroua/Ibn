// Ce que les petites scènes manipulent : l'enclume, le filet, le blé… Modelés sur l'établi des décors, pour la même matière.
import { MATIERES as m } from '../../coeur/matieres.js';
import { Etabli } from '../../monde/decors/etabli.js';
import { OBJETS } from '../../monde/decors/catalogue.js';
import { DECORS_SPECTACLES } from './spectacles/objets_spectacles.js';

const TAU = Math.PI * 2;
const PROPRES = {
  ...DECORS_SPECTACLES,
  enclume(A) { A.poser(0, 0, 0).taille(0.55, 1, 0.55); OBJETS.souche(A, {}); A.fin(); /* racines resserrées : le forgeron a les pieds sur les pavés */ A.matiere(m.metal).boite(0, 0.42, 0, 0.42, 0.1, 0.15, 0x3a3a3c); A.boite(0, 0.36, 0, 0.18, 0.08, 0.13, 0x333335); },
  fer_rouge(A) { A.matiere(m.metal).tube([[0, 0, -0.18, 0.012], [0, 0, 0.05, 0.012], [0, 0, 0.16, 0.014]], 6, 0xc0501c); },
  poisson(A) { A.matiere(m.cuir); A.nappe(12, 8, (u, v) => { const a = -u * TAU, r = 0.045 * Math.sin(Math.PI * Math.min(1, v * 1.02)) ** 0.7; return [Math.sin(a) * r * 0.45, Math.cos(a) * r, (v - 0.5) * 0.3]; }, 0x6c747a); A.boite(0, 0, 0.17, 0.008, 0.09, 0.05, 0x5a6268); },
  /** Jeu de cases creusées dans le sol, et ses cailloux. [P] */
  cases(A) { A.matiere(m.terre); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) A.masse((i - 2) * 0.1, 0.004, (j - 2) * 0.1, 0.03, 0.006, 0.03, 0x4a3b2a, { n: 7 }); A.matiere(m.pierre_taillee); for (let i = 0; i < 13; i++) A.masse((Math.floor(A.r(0, 5)) - 2) * 0.1, 0.02, (Math.floor(A.r(0, 5)) - 2) * 0.1, 0.02, 0.014, 0.018, i % 2 ? 0x2e2a28 : 0xa89c88, { n: 7 }); },
  planche_ecrire(A) { A.matiere(m.bois).boite(0, 0, 0, 0.34, 0.015, 0.26, 0x5a4029); A.poser(0, 0.02, 0); OBJETS.feuillet(A, {}); A.fin(); },
  /** Filet mouillé étalé dans l'eau, ses lièges et ses deux cordes vers la rive (-x). [P] */
  filet(A) {
    A.matiere(m.cuir); const p = (u, v) => [-1.6 + 3.4 * u, 0.03 + 0.05 * Math.sin(u * 7 + v * 5) * Math.sin(v * 9), (v - 0.5) * (1.2 + 3.2 * Math.sin(u * 1.5))];
    for (let i = 0; i <= 16; i++) { A.tube(Array.from({ length: 13 }, (_, k) => [...p(i / 16, k / 12), 0.006]), 3, 0x5a4c38); A.tube(Array.from({ length: 13 }, (_, k) => [...p(k / 12, i / 16), 0.006]), 3, 0x5a4c38); }
    for (let i = 0; i < 11; i++) { const [x, y, z] = p(1, i / 10); A.masse(x, y + 0.02, z, 0.06, 0.04, 0.06, 0x7a5c3c, { n: 8 }); }
    for (const s of [-1, 1]) A.tube([[-1.6, 0.05, s * 0.6, 0.014], [-3.4, 0.35, s * 1.6, 0.014], [-5.6, 0.95, s * 2.2, 0.014], [-7.6, 1, s * 2.3, 0.014]], 5, 0x6e5c40);
  },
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
