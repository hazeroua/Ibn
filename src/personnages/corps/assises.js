// Les façons de s'asseoir, bassin et jambes : en tailleur, un genou relevé, les deux genoux relevés, sur les talons, accroupi, sur un siège.
import { I } from './squelette.js';

const pied = (P, s, x, y, z, tangage, lacet, orteils, kx, ky, kz) => { const k = s > 0 ? I.JAMBEG : I.JAMBED; P[k] = s * x; P[k + 1] = y; P[k + 2] = z; P[k + 3] = tangage; P[k + 4] = s * lacet; P[k + 5] = orteils; P[k + 6] = s * kx; P[k + 7] = ky; P[k + 8] = kz; };
const bras = (P, s, x, y, z, px, py, pz, rx, ry, rz, doigts) => { const k = s > 0 ? I.BRASG : I.BRASD; P[k] = s * x; P[k + 1] = y; P[k + 2] = z; P[k + 3] = s * px; P[k + 4] = py; P[k + 5] = pz; P[k + 6] = rx; P[k + 7] = s * ry; P[k + 8] = s * rz; P[k + 9] = doigts; };

/** Façon de s'asseoir par terre d'une personne : la sienne (port.assise), ou tirée de son maintien. */
export function faconDe(c) {
  const q = c.port; if (!q) return 'tailleur'; if (q.assise) return q.assise;
  const k = (q.d * 7.3 + q.b * 3.1) % 1; return k < 0.5 ? 'tailleur' : k < 0.76 ? 'genou' : 'talons';
}

export const FACONS = {
  tailleur(P) {
    P[I.B + 1] = -0.835; P[I.B + 2] = -0.08; P[I.BR] = -0.08; P[I.V] = 0.14;
    pied(P, 1, -0.08, 0.108, 0.245, 0.2, -1.1, 0, 1, 0.3, 0.35); pied(P, -1, -0.1, 0.108, 0.175, 0.2, -1.1, 0, 1, 0.3, 0.35);
    bras(P, 1, 0.23, 1.12, 0.27, 0.42, -0.7, -0.45, 0, 0, 0, 0.35); bras(P, -1, 0.23, 1.12, 0.25, 0.42, -0.7, -0.45, 0, 0, 0, 0.35);
  },
  /** Une jambe repliée au sol, l'autre genou dressé, l'avant-bras posé dessus. */
  genou(P, c) {
    const s = (c.port?.a ?? 1) > 0.5 ? 1 : -1; P[I.B + 1] = -0.835; P[I.B + 2] = -0.1; P[I.BR] = -0.12; P[I.V] = 0.17; P[I.T + 2] = -0.05 * s;
    pied(P, s, 0.17, 0.085, 0.27, 0, 0.3, 0, 0.42, 1, 0.35); pied(P, -s, -0.06, 0.108, 0.2, 0.2, -1.1, 0, 1, 0.25, 0.4);
    bras(P, s, 0.2, 1.26, 0.36, 0.9, -0.1, -0.4, 0.5, 0, 0, 0.45); bras(P, -s, 0.23, 1.12, 0.25, 0.42, -0.7, -0.45, 0, 0, 0, 0.35);
  },
  /** Les deux genoux dressés, les bras autour. */
  genoux(P) {
    P[I.B + 1] = -0.835; P[I.B + 2] = -0.14; P[I.BR] = -0.1; P[I.V] = 0.26; P[I.T] += 0.12; P[I.H] -= 0.12;
    pied(P, 1, 0.115, 0.085, 0.27, 0, 0.15, 0, 0.16, 1, 0.35); pied(P, -1, 0.115, 0.085, 0.24, 0, 0.2, 0, 0.2, 1, 0.35);
    bras(P, 1, 0.0, 1.08, 0.46, 0.9, -0.2, -0.3, 0, 0.5, 0, 0.45); bras(P, -1, -0.03, 1.06, 0.49, 0.9, -0.2, -0.3, 0, 0.5, 0, 0.45);
  },
  /** À genoux, assis sur les talons. */
  talons(P) {
    P[I.B + 1] = -0.662; P[I.B + 2] = -0.185; P[I.BR] = 0.02; P[I.V] = 0.1;
    pied(P, 1, 0.105, 0.068, -0.23, 2.8, 0.02, 0, 0.2, -0.55, 1); pied(P, -1, 0.105, 0.068, -0.23, 2.8, 0.02, 0, 0.16, -0.55, 1); // le cou-de-pied à plat, la semelle au ciel
    bras(P, 1, 0.14, 0.995, 0.27, 0.5, -0.4, -0.6, -0.25, 0.1, 0, 0.15); bras(P, -1, 0.14, 0.995, 0.25, 0.5, -0.4, -0.6, -0.25, 0.1, 0, 0.15);
  },
  /** Accroupi, les avant-bras aux genoux (la pose complète est un geste : gestes_etal.js). */
  accroupi(P) {
    P[I.B + 1] = -0.6; P[I.B + 2] = -0.13; P[I.BR] = 0.3; P[I.V] = 0.28; P[I.T] += 0.1; P[I.H] = -0.32;
    for (const s of [1, -1]) pied(P, s, 0.14, 0.085, 0.06 + 0.04 * s, 0, 0.35, 0, 0.35, 0.55, 1);
    bras(P, 1, 0.17, 1.11, 0.4, 0.8, -0.2, -0.5, 0, 0.1, 0, 0.4); bras(P, -1, 0.14, 1.11, 0.4, 0.8, -0.2, -0.5, 0.2, 0, 0, 0.35);
  },
  siege(P, c, h) {
    P[I.B + 1] = h + 0.105 - 0.96; P[I.B + 2] = -0.06; P[I.BR] = -0.06; P[I.V] = 0.1;
    pied(P, 1, 0.13, 0.085, 0.37, 0, 0.2, 0, 0.25, 0.6, 1); pied(P, -1, 0.13, 0.085, 0.33, 0, 0.25, 0, 0.25, 0.6, 1);
    bras(P, 1, 0.15, 1.06, 0.29, 0.45, -0.6, -0.5, 0, 0.1, 0, 0.3); bras(P, -1, 0.15, 1.06, 0.27, 0.45, -0.6, -0.5, 0, 0.1, 0, 0.3);
  },
};
