// Les gestes qu'on voit partout (rire, parler, montrer, réfléchir, saluer) : mêmes noms qu'avant, mais le corps est celui d'une vraie personne.
// Rire et parler sont filmés, et chacun a sa manière. Pour montrer et réfléchir, seule la main est visée : dessous, le poids, le dos et l'autre bras sont filmés.
import { I } from './squelette.js';
import { adoucir, frac } from './maths.js';
import { versMain } from './poses.js';
import { CLIPS } from './gestes_donnees.js';
import { VRAIS, jouer } from './gestes_vrais.js';

/** Un tirage propre à la personne, toujours le même. */
const sort = (c, k) => frac((c.decalage ?? 0) * k);

/** Le corps filmé de `clip`, retouché par `main` (l'ancien geste). Chacun entre dans le film à son moment. */
const surCorps = (clip, ancien, dose, debut = false) => ({
  ...ancien, vrai: true, libre: 0.4,
  poser(P, u, t, f, c) { jouer(clip, false, P, u, debut ? t : t + clip.duree * sort(c, 0.619), f, c, dose); ancien.poser(P, u, t, f, c); },
});

/** On parle avec les mains, sans faire le conteur (parler_vrai et parler_vif, entiers, sont pour lui). */
const MESURE = { corps: 0.85, tete: 0.8, bras: 0.8 }, BRAS = [I.BRASG, I.BRASD], avant = new Float32Array(20);
/** Entre la ceinture et la poitrine : au-delà, la main ralentit et ne passe pas. */
const retenir = (x, a, m) => (x > a ? a + m * (1 - Math.exp((a - x) / m)) : x);
function parler(clip, P, u, t, f, c) {
  for (let i = 0; i < 20; i++) avant[i] = P[BRAS[0] + i];
  jouer(clip, false, P, u, t, f, c, MESURE);
  const premiere = sort(c, 0.853) > 0.3 ? 1 : 0, autre = 0.75 * adoucir(0.25, 0.75, 0.5 + 0.5 * Math.sin(t * 0.8 + (c.decalage ?? 0))); // le plus souvent, une seule main parle
  for (let b = 0; b < 2; b++) {
    const k = BRAS[b], s = b ? -1 : 1, q = adoucir(1.1, 1.3, P[k + 1]); P[k + 3] += (0.45 * s - P[k + 3]) * q; P[k + 4] += (-0.9 - P[k + 4]) * q; // le coude reste bas
    P[k + 1] = retenir(P[k + 1], 1.12, 0.08); P[k] = s * retenir(s * P[k], 0.25, 0.08); P[k + 2] = -retenir(-P[k + 2], 0, 0.06);
    if (b !== premiere) for (let i = 0; i < 10; i++) P[k + i] = avant[10 * b + i] + (P[k + i] - avant[10 * b + i]) * autre;
  }
}
/** Une main sur le ventre, les épaules secouées, puis le souffle revient. */
function ventre(P, u, t, f, c) {
  const k = adoucir(0.03, 0.2, u) * (1 - adoucir(0.74, 0.98, u)), s = Math.sin(t * 19) * k * (1 - 0.6 * adoucir(0.4, 0.8, u));
  versMain(P, -1, k, 0.0, 1.13, 0.18 + c.saillie, 0.9, -0.4, -0.1, 0, 0, -0.1, 0.15);
  P[I.T] -= 0.02 * s; P[I.EG] += 0.014 * s; P[I.ED] += 0.014 * s; P[I.B + 1] += 0.004 * s;
}

/** La main sur le cœur : elle part la première, le buste suit, la tête descend la dernière et remonte la dernière. */
const saluer = {
  duree: 2.4, libre: 0.3, poser(P, u, t, f, c) {
    const k = adoucir(0, 0.24, u) * (1 - adoucir(0.72, 0.97, u)), b = adoucir(0.12, 0.38, u) * (1 - adoucir(0.52, 0.86, u)), h = adoucir(0.18, 0.44, u) * (1 - adoucir(0.6, 0.96, u));
    versMain(P, -1, k, -0.03, 1.315 + 0.02 * Math.sin(Math.PI * k), 0.135 + 0.4 * c.saillie + 0.07 * Math.sin(Math.PI * k), 0.9, -0.5, 0.1, 0, 0, -0.1, 0.12);
    P[I.BR] += 0.09 * b; P[I.V] += 0.13 * b; P[I.T] += 0.1 * b; P[I.T + 1] += 0.07 * k; P[I.T + 2] -= 0.03 * k; P[I.H] += 0.2 * h; P[I.H + 2] -= 0.05 * h; P[I.B + 2] -= 0.035 * b; P[I.B + 1] -= 0.012 * b; P[I.B] += 0.015 * k; P[I.ED] += 0.012 * k;
    f.sourcils += 0.4 * k; f.sourire = Math.max(f.sourire, k); f.plisser = Math.max(f.plisser, 0.25 * k); f.regardY -= 0.25 * h;
  },
};

/** Remplace dans la table les gestes courants. Sans gestes.bin, les anciens restent. */
export function animerCourants(GESTES) {
  GESTES.saluer = saluer;
  if (!CLIPS.parler_vif) return;
  // Un rire de tous les jours : le dos et la tête du vrai rieur, en plus petit, une main sur le ventre. Pour rire à en perdre l'équilibre : rire_plie, rire_recule.
  const R = [CLIPS.rire_court, CLIPS.rire_tete].map((q) => ({ ...surCorps(q, { duree: q.duree, poser: ventre }, { corps: 0.42, tete: 0.4, bras: 0 }, true) }));
  GESTES.rire = { ...R[0], choisir: (c) => R[sort(c, 0.731) > 0.5 ? 0 : 1] };
  const parle = (nom) => ({ ...VRAIS[nom], poser(P, u, t, f, c) { parler(CLIPS[nom], P, u, t, f, c); } }), A = [parle('parler_vif'), parle('parler_vrai')];
  GESTES.parler = { ...A[0], choisir: (c) => A[sort(c, 0.419) > 0.5 ? 0 : 1] };
  GESTES.montrer = surCorps(CLIPS.parler_vif, GESTES.montrer, { corps: 0.7, tete: 0.5, bras: 0 });
  GESTES.reflechir = surCorps(CLIPS.attendre_vrai, GESTES.reflechir, { corps: 0.6, tete: 0.15, bras: 0 });
  GESTES.prier_non = surCorps(CLIPS.ecouter_vrai, GESTES.prier_non, { corps: 0.8, tete: 0.5, bras: 0 });
}
