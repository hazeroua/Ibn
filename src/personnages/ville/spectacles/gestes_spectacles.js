// Les gestes des spectacles de la place. Même contrat que corps/gestes.js ; ils s'y ajoutent d'eux-mêmes, au chargement.
import { I } from '../../corps/squelette.js';
import { TAU, adoucir, cloche, onduler } from '../../corps/maths.js';
import { mettreMain, versMain, fen } from '../../corps/poses.js';
import { GESTES } from '../../corps/gestes.js';

const plier = (P, k) => { P[I.BR] += 0.4 * k; P[I.V] += 0.35 * k; P[I.T] += 0.25 * k; };

const DANSE = {
  // Les rênes à gauche, la lance droite, le menton haut : un prince, sur quatre planches.
  sp_cavalier: {
    duree: 2.4, boucle: true, libre: 0.35, prise: { D: 'poing', G: 'renes' }, poser(P, u, t, f) {
      const b = 0.02 * Math.sin(t * 7);
      P[I.V] -= 0.05; P[I.T] -= 0.05; P[I.H] -= 0.08;
      mettreMain(P, 1, 0.05, 1.16 + b, 0.36, 0.8, -0.5, -0.4, 0, 0, 0, 0.95);
      mettreMain(P, -1, 0.33, 1.27 - b, 0.24, 0.8, -0.5, -0.4, 0, 0, 0, 0.95);
      f.sourcils += 0.35;
    },
  },
  // La lance couchée, le buste sur l'encolure.
  sp_charge: {
    duree: 0.8, boucle: true, libre: 0.25, prise: { D: 'poing', G: 'renes' }, poser(P, u, t, f) {
      const b = 0.025 * Math.sin(TAU * u);
      plier(P, 0.42); P[I.H] -= 0.3; P[I.T + 1] += 0.22;
      mettreMain(P, 1, 0.05, 1.2 + b, 0.44, 0.8, -0.5, -0.4, 0, 0, 0, 0.95);
      mettreMain(P, -1, 0.3, 1.18 + b, 0.2, 0.9, -0.1, -0.6, -1.25, 0, 0, 0.95);
      f.colere += 0.6; f.bouche = Math.max(f.bouche, 0.45);
    },
  },
  // La fuite : on fouette, on se retourne, on refouette.
  sp_fuite: {
    duree: 1.5, boucle: true, libre: 0.2, prise: { D: 'poing', G: 'renes' }, poser(P, u, t, f) {
      const r = fen(u, 0.1, 0.3, 0.6, 0.8), c = Math.sin(TAU * u * 2);
      plier(P, 0.5); P[I.H] -= 0.25; P[I.T + 1] -= 0.35 * r; P[I.C + 1] -= 0.4 * r; P[I.H + 1] -= 0.55 * r;
      mettreMain(P, 1, 0.04, 1.24 + 0.05 * c, 0.46, 0.8, -0.5, -0.4, 0, 0, 0, 0.95);
      mettreMain(P, -1, 0.34, 1.12 + 0.16 * c, -0.1 + 0.08 * c, 0.9, -0.2, -0.6, 0.5, 0, 0, 0.95);
      f.sourcils += 1; f.bouche = Math.max(f.bouche, 0.5);
    },
  },
  // Le cheval se dresse : tout le corps part en arrière, un bras cherche le ciel.
  sp_cabrer: {
    duree: 1.7, libre: 0.2, prise: { D: 'poing', G: 'renes' }, poser(P, u, t, f) {
      const k = fen(u, 0.02, 0.24, 0.52, 0.86);
      P[I.BR] -= 0.2 * k; P[I.V] -= 0.2 * k; P[I.H] += 0.16 * k; P[I.B + 2] += 0.08 * k;
      mettreMain(P, 1, 0.05, 1.16 + 0.2 * k, 0.36 - 0.05 * k, 0.8, -0.5, -0.4, 0, 0, 0, 0.95);
      mettreMain(P, -1, 0.33 + 0.06 * k, 1.27 + 0.5 * k, 0.24 - 0.12 * k, 0.8, -0.3, -0.5, 0, 0, 0, 0.95);
      f.sourcils += 0.8 * k; f.bouche = Math.max(f.bouche, 0.6 * k);
    },
  },
  // Blessé à mort : la main au cœur, un tour de tête au public, on vérifie qu'il regarde.
  sp_mourir: {
    duree: 3.4, libre: 0.25, poser(P, u, t, f) {
      const k = adoucir(0, 0.12, u), o = fen(u, 0.42, 0.5, 0.62, 0.7), v = 0.09 * Math.sin(t * 5) * (1 - u);
      P[I.BR + 2] += v; P[I.V] -= 0.22 * k; P[I.H] -= 0.3 * k; P[I.H + 1] += 0.7 * o; P[I.H + 2] += 0.16 * k;
      versMain(P, 1, k, -0.02, 1.27, 0.19, 0.9, -0.5, -0.2, 0, 0, 0.2, 0.3); versMain(P, -1, k, 0.42, 1.5 + v, 0.12, 0.6, -0.6, -0.5, 0, 0, 0.4, 0.15);
      f.plisser = Math.max(f.plisser, k * (1 - o)); f.bouche = Math.max(f.bouche, 0.4 * k * (1 - o)); f.sourcils += o;
    },
  },
  // Le tambour de terre cuite sous le bras : un coup grave, deux clairs.
  sp_tambour: {
    duree: 1.32, boucle: true, libre: 0.35, poser(P, u, t, f) {
      const g = cloche(Math.min(1, u / 0.22)), a = cloche(Math.min(1, Math.max(0, (u - 0.38) / 0.16))), b = cloche(Math.min(1, Math.max(0, (u - 0.66) / 0.16)));
      P[I.H] += 0.06 * (1 - g) + 0.03 * Math.sin(TAU * u); P[I.T + 2] += 0.05; P[I.H + 2] += 0.07 * onduler(t * 0.7, 2);
      mettreMain(P, 1, 0.13, 1.13 + 0.03 * a + 0.03 * b, 0.27, 0.95, -0.4, -0.1, 0.2, 0.4, 0.2, 0.18);
      mettreMain(P, -1, 0.05 + 0.05 * g, 1.13 + 0.1 * g + 0.05 * b, 0.32, 0.8, -0.5, -0.4, 0.1, 0.5, 0.1, 0.15);
      f.sourire = Math.max(f.sourire, 0.4);
    },
  },
  // Tendre une coupe au public, en la faisant sonner.
  sp_quete: {
    duree: 1.8, boucle: true, libre: 0.35, poser(P, u, t, f) {
      const s = 0.02 * Math.sin(TAU * u * 4) * fen(u, 0, 0.1, 0.4, 0.55);
      plier(P, 0.22); P[I.H] -= 0.1; P[I.H + 1] += 0.35 * onduler(t * 0.6, 1);
      mettreMain(P, -1, 0.1, 1.12 + s, 0.45, 0.7, -0.7, -0.2, 0, 1.3, 0, 0.45); mettreMain(P, 1, 0.12, 1.3, 0.14, 0.9, -0.5, -0.2, 0, 0, 0.3, 0.25);
      f.sourire = Math.max(f.sourire, 0.8);
    },
  },
  // La flûte de roseau, tenue un peu de côté ; le buste suit la phrase, et le serpent suit le buste.
  sp_flute: {
    duree: 3.2, boucle: true, libre: 0.4, poser(P, u, t, f) {
      const s = 0.07 * onduler(t * 0.8, 1), d = 0.006 * Math.sin(t * 9);
      P[I.T] += 0.1; P[I.T + 2] += s; P[I.V + 2] += s * 0.6; P[I.H] += 0.14; P[I.H + 2] += s * 0.7;
      mettreMain(P, 1, 0.045, 1.5 + d, 0.31, 0.8, -0.5, -0.4, 0.2, 1.1, 0.2, 0.6); mettreMain(P, -1, 0.045, 1.43 - d, 0.41, 0.8, -0.5, -0.4, 0.2, 1.1, 0.2, 0.6);
      f.bouche = 0; f.levres = Math.max(f.levres ?? 0, 0.9); f.plisser = Math.max(f.plisser, 0.35); f.sourcils += 0.25 + 2 * s;
    },
  },
  // La cithare sur les genoux : deux mains qui pincent, l'une après l'autre, le nez sur les cordes.
  sp_cithare: {
    duree: 1.9, boucle: true, libre: 0.4, poser(P, u, t, f) {
      P[I.T] += 0.16; P[I.C] += 0.08; P[I.H] += 0.2; P[I.T + 2] += 0.03 * onduler(t * 0.7, 3);
      for (const s of [1, -1]) { const a = t * 6.1 + (s > 0 ? 0 : 1.9), b = Math.max(0, Math.sin(a)); mettreMain(P, s, 0.09 + 0.07 * onduler(t * 1.3, s), 1.09 + 0.035 * b, 0.33 + 0.03 * onduler(t * 0.9, 2 * s), 0.8, -0.5, -0.4, 0.25, 0.1, 0.1, 0.4 + 0.2 * b); }
      f.plisser = Math.max(f.plisser, 0.25); f.regardY -= 0.5;
    },
  },
  // Taper dans ses mains, avec plus de cœur que de mesure.
  sp_mains: {
    duree: 0.71, boucle: true, libre: 0.25, poser(P, u, t, f) {
      const e = 0.02 + 0.13 * Math.abs(Math.sin(Math.PI * u + 0.25 * Math.sin(t * 1.7)));
      P[I.T + 2] += 0.05 * Math.sin(t * 4.4); P[I.H + 2] += 0.09 * Math.sin(t * 4.4 + 0.6); P[I.H] -= 0.06;
      mettreMain(P, 1, e, 1.26, 0.33, 0.8, -0.5, -0.3, -0.35, 0.15, 0, 0.12); mettreMain(P, -1, e, 1.25, 0.33, 0.8, -0.5, -0.3, -0.35, 0.15, 0, 0.12); f.sourire = Math.max(f.sourire, 0.8);
    },
  },
  // Pleurer sans se cacher : la manche au coin de l'œil, les épaules qui sautent.
  sp_pleurer: {
    duree: 5.2, boucle: true, libre: 0.8, poser(P, u, t, f) {
      const m = fen(u, 0.08, 0.24, 0.5, 0.66), s = 0.02 * Math.max(0, Math.sin(t * 6.3)) * (0.4 + 0.6 * Math.sin(t * 0.9) ** 2);
      P[I.H] += 0.3 - 0.08 * m; P[I.C] += 0.1; P[I.T] += 0.1; P[I.EG] += s; P[I.ED] += s; P[I.H + 2] += 0.1 * m;
      versMain(P, -1, m, 0.03, 1.55, 0.15, 0.9, -0.4, -0.2, -0.2, 0.2, 0.5, 0.75);
      f.peine = Math.max(f.peine, 0.9); f.plisser = Math.max(f.plisser, 0.3 + 0.4 * m); f.regardY -= 0.4;
    },
  },
  // La pâte serrée dans le poing : une boule sort entre pouce et index, l'autre main la cueille, la perce, la jette.
  sp_petrir: {
    duree: 3.4, boucle: true, libre: 0.4, poser(P, u, t, f) {
      const s = fen(u, 0.02, 0.14, 0.24, 0.34), c = fen(u, 0.3, 0.4, 0.48, 0.56), j = fen(u, 0.6, 0.7, 0.8, 0.95);
      plier(P, 0.35 + 0.1 * j); P[I.H] += 0.16; P[I.H + 1] += 0.2 - 0.3 * j; P[I.T + 1] += 0.12 - 0.2 * j;
      mettreMain(P, 1, 0.26 - 0.1 * c, 1.1 + 0.09 * s, 0.34, 0.8, -0.5, -0.3, 0.2, 0.2, 0.1, 0.55 + 0.4 * s); mettreMain(P, -1, 0.14 - 0.16 * c, 1.12 + 0.06 * c - 0.05 * j, 0.32 + 0.16 * j, 0.8, -0.5, -0.3, 0.2, 0.2, 0.1, 0.7 - 0.5 * j);
      f.regardY -= 0.5; f.plisser = Math.max(f.plisser, 0.3 * j);
    },
  },
  // La longue tige cherche le beignet doré, l'égoutte, le tend.
  sp_repecher: {
    duree: 3.6, libre: 0.35, boucle: true, poser(P, u, t, f) {
      const g = fen(u, 0.05, 0.2, 0.36, 0.5), e = fen(u, 0.45, 0.55, 0.62, 0.7), d = fen(u, 0.66, 0.78, 0.92, 1);
      plier(P, 0.5 * g + 0.2); P[I.H] += 0.2 * (1 - d); mettreMain(P, -1, 0.1 + 0.05 * Math.sin(t * 3) * g, 1.1 + 0.12 * e + 0.14 * d, 0.36 + 0.12 * g + 0.12 * d, 0.8, -0.4, -0.4, -0.2, 0.1, 0, 0.85); mettreMain(P, 1, 0.16, 1.12, 0.22, 0.9, -0.5, -0.2, 0, 0.2, 0.1, 0.5);
      f.plisser = Math.max(f.plisser, 0.6 * g); f.regardY -= 0.4 * g; f.sourire = Math.max(f.sourire, 0.6 * d);
    },
  },
  // La demi-grenade écrasée à deux mains au-dessus de la coupe : tout le poids des épaules.
  sp_presser: {
    duree: 2.6, boucle: true, libre: 0.4, poser(P, u, t, f) {
      const k = fen(u, 0.08, 0.3, 0.56, 0.78), v = 0.004 * Math.sin(t * 31) * k;
      plier(P, 0.28 + 0.24 * k); P[I.EG] += 0.03 * k; P[I.ED] += 0.03 * k; P[I.H] += 0.14; P[I.H + 2] += 0.1 * k;
      mettreMain(P, 1, 0.045 - 0.02 * k + v, 1.17 - 0.05 * k, 0.36, 0.9, -0.3, -0.3, 0, 0.3, 0.1, 0.55 + 0.3 * k); mettreMain(P, -1, 0.045 - 0.02 * k + v, 1.19 - 0.06 * k, 0.36, 0.9, -0.3, -0.3, 0, 0.3, 0.1, 0.55 + 0.3 * k); f.plisser = Math.max(f.plisser, 0.7 * k); f.regardY -= 0.4;
    },
  },
  // Boire à petites gorgées, les yeux par-dessus la coupe.
  sp_boire: {
    duree: 3, boucle: true, libre: 0.4, poser(P, u, t, f) {
      const b = fen(u, 0.02, 0.2, 0.6, 0.8); P[I.H] -= 0.14 * b; P[I.C] -= 0.05 * b;
      mettreMain(P, -1, 0.12 - 0.1 * b, 1.18 + 0.29 * b, 0.28 - 0.08 * b, 0.8, -0.7, -0.2, -0.25 * b, 0.6, 0, 0.72); f.bouche = Math.max(f.bouche, 0.22 * b); f.sourcils += 0.3 * b;
    },
  },
  // Un linge passé sur le front et la nuque.
  sp_eponger: { duree: 3.2, boucle: true, libre: 0.4, poser(P, u, t, f) { const a = fen(u, 0.02, 0.18, 0.4, 0.52), b = fen(u, 0.5, 0.62, 0.82, 0.96), s = 0.03 * Math.sin(t * 7); versMain(P, -1, a, 0.02 + s, 1.66, 0.13, 0.8, -0.4, -0.2, -0.3, 0.2, 0.4, 0.5); versMain(P, -1, b, 0.05, 1.52 + s, -0.09, 1, 0, -0.3, -0.6, 0, 0.8, 0.5); P[I.H] += 0.12 * a + 0.28 * b; P[I.T] += 0.1 * b; f.plisser = Math.max(f.plisser, 0.6 * a); f.bouche = Math.max(f.bouche, 0.2 * b); } },
  // Reculer d'un pas, les mains devant soi.
  sp_recul: {
    duree: 1.6, libre: 0.16, poser(P, u, t, f) {
      const k = fen(u, 0, 0.12, 0.5, 1);
      P[I.V] -= 0.16 * k; P[I.T] -= 0.1 * k; P[I.B + 2] -= 0.1 * k; P[I.H] += 0.14 * k; P[I.EG] += 0.05 * k; P[I.ED] += 0.05 * k;
      for (const s of [1, -1]) versMain(P, s, k, 0.17, 1.33, 0.3, 0.8, -0.6, -0.2, -0.5, 0.2, 0.1, 0.12);
      f.sourcils += 0.9 * k; f.bouche = Math.max(f.bouche, 0.4 * k);
    },
  },
};
for (const n in DANSE) GESTES[n] ??= DANSE[n];
