// Attendre debout : tout le poids sur une jambe, l'autre pied avancé, l'épaule qui tombe du côté chargé, une main posée quelque part.
// Une attente se tient ; en passer une autre fait changer de jambe, avec un vrai petit pas. Cela doit se lire de dos, dans la cape.
import { I } from './squelette.js';
import { adoucir, onduler } from './maths.js';
import { fen, mettreMain, mettrePied, versMain } from './poses.js';

/** Tout le corps sur la jambe s (+1 gauche, -1 droite). k : dosage ; t : temps depuis qu'on s'y est mis. */
function peser(P, s, t, c, k = 1) {
  const w = k * (c.libre ?? 1), lourd = s > 0 ? I.JAMBEG : I.JAMBED, libre = s > 0 ? I.JAMBED : I.JAMBEG;
  const m = (i, v) => { P[i] += (v - P[i]) * w; }, souffle = 0.006 * onduler(t * 0.5, 2);
  m(I.B, s * (0.066 + souffle)); m(I.B + 1, -0.02); m(I.BR + 2, s * 0.12); m(I.V + 2, -s * 0.16); m(I.T + 2, -s * 0.1); m(I.H + 2, s * 0.07);
  P[I.T + 1] -= s * 0.09 * w; P[I.BR + 1] -= s * 0.07 * w;
  // Le pied déchargé avance et s'ouvre ; il se lève pour y aller, il ne glisse pas
  m(libre, -s * 0.125); m(libre + 2, 0.115); m(libre + 4, -s * 0.42); m(lourd, s * 0.085); m(lourd + 2, -0.02);
  P[libre + 1] += 0.05 * w * Math.sin(Math.PI * adoucir(0.35, 0.95, t)); P[lourd + 1] += 0.03 * w * Math.sin(Math.PI * adoucir(0, 0.4, t));
}
const tenue = { duree: 9, tenu: true, boucle: true, libre: 0.85 };

/** Quelqu'un passe à le frôler du côté s : le poids part de l'autre côté, l'épaule recule, le buste s'ouvre vers lui. */
const effacer = (s) => ({ duree: 1.9, libre: 0.2, poser(P, u, t, f, c) {
  const k = fen(u, 0, 0.22, 0.55, 1); P[I.B] -= s * 0.055 * k * (c.libre ?? 1); P[I.T + 1] += s * 0.3 * k; P[I.V + 1] += s * 0.14 * k; P[I.T + 2] += s * 0.07 * k; P[I.T] -= 0.03 * k; P[s > 0 ? I.EG : I.ED] += 0.03 * k;
  versMain(P, s, k, 0.17, 0.98, 0.13 + c.saillie, 0.8, -0.2, -0.6, 0, 0.1, -0.1, 0.45); f.sourcils += 0.2 * k; } });

export const ATTENTES = {
  // Une main à la ceinture, l'autre pend
  attente_ceinture: { ...tenue, poser(P, u, t, f, c) { peser(P, 1, t, c); versMain(P, -1, 1, 0.125, 1.045 + 0.003 * onduler(t * 0.6, 1), 0.165 + c.saillie, 0.95, -0.15, -0.5, 0, 0.1, -0.25, 0.55); } },
  // La main gauche tient le poignet droit, bas devant soi
  attente_poignet: { ...tenue, poser(P, u, t, f, c) { const y = 0.985 + 0.004 * onduler(t * 0.5, 3), z = 0.19 + c.saillie; peser(P, -1, t, c); versMain(P, -1, 1, 0.02, y - 0.035, z, 0.8, -0.6, -0.3, 0, 0.1, -0.3, 0.4); versMain(P, 1, 1, 0.07, y + 0.02, z + 0.035, 0.8, -0.6, -0.3, 0, 0, -0.35, 0.62); } },
  // La main gauche accrochée à la sangle de la sacoche, sur la poitrine
  attente_sangle: { ...tenue, poser(P, u, t, f, c) { peser(P, -1, t, c); versMain(P, 1, 1, 0.055, 1.255 + 0.003 * onduler(t * 0.55, 5), 0.165 + c.saillie, 0.75, -0.8, -0.2, 0, 0.15, -0.15, 0.8); } },
  // Rien dans les mains : les bras pendent, le corps seul attend
  attente_libre: { ...tenue, poser(P, u, t, f, c) { peser(P, 1, t, c); P[I.BRASD] -= 0.02; P[I.BRASD + 2] += 0.05; P[I.BRASG + 2] -= 0.02; } },
  // Accroupi devant un enfant, le dos droit, à la hauteur de ses yeux : une main tendue vers lui, l'autre sur le genou. La tête reste au regard.
  a_sa_hauteur: { duree: 9, tenu: true, boucle: true, libre: 0.7, assise: 'accroupi', poser(P, u, t) {
    const r = onduler(t * 0.6, 2); P[I.B] = 0.02; P[I.B + 1] = -0.55; P[I.B + 2] = -0.12; P[I.BR] = 0.16; P[I.BR + 2] = P[I.V + 2] = 0; P[I.T + 2] = -0.04; P[I.V] = 0.12; P[I.T] = 0.05 + 0.01 * r; P[I.T + 1] = 0.1; P[I.H] = -0.05; P[I.H + 1] = 0; P[I.H + 2] = 0.08;
    for (const s of [1, -1]) mettrePied(P, s, 0.13, 0.085, 0.05 - 0.07 * s, 0, 0.3, 0, 0.3, 0.55, 1);
    mettreMain(P, 1, 0.17, 1.02, 0.36, 0.8, -0.2, -0.5, 0, 0.1, 0, 0.35); mettreMain(P, -1, 0.1, 1.17 + 0.008 * r, 0.44, 0.7, -0.8, -0.2, 0, 1.3, 0.1, 0.12);
  } },
  effacer_g: effacer(1), effacer_d: effacer(-1),
  // Une charge sur la tête, quelqu'un tout près : les deux mains la tiennent le temps de passer
  stabiliser: { duree: 1.8, libre: 0.22, poser(P, u, t, f) { const k = fen(u, 0, 0.2, 0.66, 1), b = 0.008 * Math.sin(t * 7) * k; for (const s of [1, -1]) versMain(P, s, k, 0.215, 1.765 + s * b, 0.03, 0.95, -0.15, 0.1, 0, 0.1, 0.25, 0.4); P[I.V + 2] += b * 2; P[I.EG] += 0.03 * k; P[I.ED] += 0.03 * k; f.sourcils += 0.3 * k; } },
};
