/**
 * Les gestes des objets : dénouer sa besace, tenir, montrer, donner, ramasser par terre, porter la lanterne.
 * Chacun a sa version « _lampe » : la main droite fait le geste, la gauche garde la lanterne.
 * Ajoutés à la table commune ; on les joue avec humain.geste(nom, options).
 */
import { GESTES, fen, versMain } from '../personnages/corps/gestes.js';
import { I } from '../personnages/corps/squelette.js';

/** La lanterne : bras gauche plié, poing à hauteur des côtes, un peu écarté du corps pour ne pas brûler la robe. */
const lampe = (P, t, c, k = 1) => { versMain(P, 1, k, 0.27, 1.2 + 0.005 * Math.sin(t * 0.8), 0.31 + c.saillie, 0.8, -0.8, -0.4, 0.05, 0.1, 0, 0.95); };
const tenir = (P, t, c, k = 1) => versMain(P, -1, k, 0.15, 1.13 + 0.004 * Math.sin(t * 0.9), 0.31 + c.saillie, 0.6, -0.9, -0.3, 0, 0.75, 0.1, 0.4);

const NEUFS = {
  porter_lampe: { duree: 9, tenu: true, boucle: true, libre: 0.45, prise: { G: 'poing' }, poser(P, u, t, f, c) { lampe(P, t, c); } },
  tenir_objet: { duree: 9, tenu: true, boucle: true, libre: 0.35, poser(P, u, t, f, c) { tenir(P, t, c); } },
  // Les deux mains au nœud de la besace, sur la hanche gauche ; il regarde ce qu'il fait
  denouer: {
    duree: 1.5, libre: 0.2, poser(P, u, t, f, c) {
      const k = fen(u, 0, 0.3, 0.8, 1), tire = Math.sin(Math.min(1, Math.max(0, (u - 0.32) / 0.3)) * Math.PI), z = 0.16 + c.saillie;
      versMain(P, 1, k, 0.21 + 0.05 * tire, 1.0, z, 0.8, -0.5, -0.5, 0.1, 0.3, 0, 0.6); versMain(P, -1, k, -0.13 + 0.08 * tire, 1.03 + 0.05 * tire, z + 0.04, 0.9, -0.6, 0, 0, 0.2, -0.2, 0.7);
      P[I.T] += 0.13 * k; P[I.T + 1] += 0.2 * k; P[I.H] += 0.34 * k; P[I.H + 1] += 0.26 * k; f.regardY -= 0.5 * k;
    },
  },
  // Il avance l'objet vers les yeux de l'autre, le laisse voir, le ramène
  montrer_objet: {
    duree: 2.6, libre: 0.25, poser(P, u, t, f, c) {
      const k = fen(u, 0.05, 0.3, 0.74, 0.97); tenir(P, t, c); versMain(P, -1, k, 0.07, 1.31 + 0.008 * Math.sin(t * 2.1), 0.5, 0.55, -0.9, -0.1, 0, 0.95, 0.12, 0.35);
      P[I.T] += 0.05 * k; P[I.T + 1] += 0.12 * k; P[I.H + 1] -= 0.08 * k; f.sourcils += 0.55 * k;
    },
  },
  // Il tend, attend que l'autre prenne, ouvre les doigts, revient la main vide
  donner_objet: {
    duree: 2, libre: 0.25, poser(P, u, t, f, c) {
      const k = fen(u, 0.02, 0.28, 0.62, 0.95), o = fen(u, 0.46, 0.54, 0.9, 1); if (u < 0.6) tenir(P, t, c); versMain(P, -1, k, 0.06, 1.14, 0.55, 0.6, -0.8, -0.3, 0, 1.15, 0.1, 0.4 - 0.36 * o);
      P[I.BR] += 0.06 * k; P[I.T] += 0.1 * k; P[I.H] += 0.08 * k; f.sourire = Math.max(f.sourire, 0.6 * k);
    },
  },
  // À terre : genoux pliés, buste penché, la main droite descend jusqu'au sol, puis ramène
  ramasser: {
    duree: 1.7, libre: 0.18, poser(P, u, t, f, c) {
      const k = fen(u, 0, 0.42, 0.52, 0.92), r = fen(u, 0.55, 0.8, 0.9, 1);
      versMain(P, -1, k, 0.05, 0.86, 0.47, 0.7, -0.4, -0.5, 0.15, 0.1, 0, u < 0.44 ? 0.12 : 0.75); versMain(P, -1, r, 0.03, 1.1, 0.22, 0.9, -0.6, -0.2, 0, 0.4, -0.2, 0.75); versMain(P, 1, k * 0.8, 0.17, 0.98, 0.2 + c.saillie, 0.9, -0.2, -0.5, 0, 0, 0, 0.3);
      P[I.B + 1] -= 0.36 * k; P[I.B + 2] -= 0.1 * k; P[I.BR] += 0.34 * k; P[I.V] += 0.3 * k; P[I.T] += 0.28 * k; P[I.H] += 0.1 * k; f.regardY -= 0.4 * k;
    },
  },
  // Rallumer ou souffler : la main droite passe devant la flamme
  souffler_lampe: {
    duree: 1.1, libre: 0.2, poser(P, u, t, f, c) {
      const k = fen(u, 0, 0.35, 0.6, 1); lampe(P, t, c); versMain(P, 1, k, 0.15, 1.27, 0.33, 0.8, -0.8, -0.4, 0.05, 0.1, 0, 0.95); versMain(P, -1, k, -0.02, 1.2, 0.36, 0.7, -0.8, -0.2, 0, 0, 0.1, 0.35);
      P[I.T] += 0.08 * k; P[I.T + 1] += 0.16 * k; P[I.H] += 0.3 * k; P[I.H + 1] += 0.2 * k; f.bouche = Math.max(f.bouche, 0.3 * k);
    },
  },
};
for (const nom in NEUFS) GESTES[nom] ??= NEUFS[nom];
for (const nom of ['tenir_objet', 'montrer_objet', 'donner_objet', 'ramasser', 'prendre', 'saluer', 'montrer']) {
  const d = GESTES[nom]; GESTES[`${nom}_lampe`] ??= { ...d, prise: { ...(d.prise ?? {}), G: 'poing' }, poser(P, u, t, f, c) { d.poser(P, u, t, f, c); lampe(P, t, c); } };
}
/** Le nom du geste selon que la main gauche est prise ou non. */
export const avecLampe = (nom, allumee) => (allumee && GESTES[`${nom}_lampe`] ? `${nom}_lampe` : nom);
