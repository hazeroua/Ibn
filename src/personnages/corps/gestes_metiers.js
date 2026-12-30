// Gestes des métiers et des rues : pousser, étendre, raser, écrire, faucher, tirer, puiser, somnoler, se fâcher, courir après un chat.
// Même contrat que gestes.js, qui les réunit aux siens.
import { I, PAUME, D } from './squelette.js';
import { TAU, adoucir, cloche, onduler } from './maths.js';
import { mettreMain } from './poses.js';
import { versMain, fen } from './gestes.js';

/** Penche tout le dos de k. */
const plier = (P, k) => { P[I.BR] += 0.4 * k; P[I.V] += 0.35 * k; P[I.T] += 0.25 * k; P[I.B + 2] -= 0.12 * k; };

export const METIERS = {
  // Arc-bouté contre une charrette : bras tendus, tête entre les épaules, à-coups.
  pousser: {
    duree: 1.6, boucle: true, libre: 0.4, poser(P, u, t, f) {
      const e = 0.5 + 0.5 * Math.sin(TAU * u), h = 0.03 * e;
      plier(P, 0.75 + 0.2 * e); P[I.H] -= 0.25; P[I.B + 1] -= 0.09 + 0.02 * e; P[I.B + 2] += 0.16;
      mettreMain(P, 1, 0.2, 1.3 + h, 0.42, 0.7, -0.6, -0.4, 0, 0.1, 1.0, 0.08); mettreMain(P, -1, 0.2, 1.28 + h, 0.42, 0.7, -0.6, -0.4, 0, 0.1, 1.0, 0.08);
      P[I.JAMBEG + 2] += 0.12; P[I.JAMBED + 2] -= 0.42; P[I.JAMBED + 1] += 0.05; P[I.JAMBED + 3] += 0.6;
      f.plisser = Math.max(f.plisser, 0.5 + 0.4 * e); f.colere += 0.25;
    },
  },
  // Le linge : on se baisse au panier, on se redresse, on accroche à bout de bras.
  etendre: {
    duree: 4.2, boucle: true, poser(P, u, t) {
      const b = fen(u, 0, 0.16, 0.26, 0.42), h = fen(u, 0.34, 0.52, 0.86, 1), g = 0.05 * Math.sin(t * 5) * h;
      plier(P, 1.9 * b); P[I.B + 1] -= 0.16 * b; P[I.H] += 0.2 * b - 0.3 * h; P[I.T] -= 0.08 * h;
      for (const s of [1, -1]) { versMain(P, s, b, 0.13, 0.98, 0.42, 0.6, -0.8, -0.3, 0, 0, 0, 0.7); versMain(P, s, h, 0.22 + s * g, 1.76 + 0.02 * s, 0.26, 0.8, -0.5, -0.3, 0, 0.1, 0.3, 0.75); }
      P[I.EG] += 0.05 * h; P[I.ED] += 0.05 * h;
    },
  },
  // Le barbier : la lame va et vient à hauteur de joue, l'autre main tient la tête du client.
  raser: {
    duree: 2.6, boucle: true, libre: 0.5, poser(P, u, t, f) {
      const a = fen(u, 0, 0.3, 0.55, 0.75), e = adoucir(0.72, 0.95, u) * (1 - adoucir(0.95, 1, u));
      plier(P, 0.42); P[I.H] += 0.3; P[I.H + 2] += 0.12;
      mettreMain(P, -1, 0.1 + 0.14 * e, 1.2 - 0.1 * a + 0.1 * e, 0.45 - 0.05 * e, 0.8, -0.5, -0.3, 0.2 + 0.3 * a, 0.2, 0.3, 0.7);
      mettreMain(P, 1, 0.07, 1.3, 0.42, 0.9, -0.5, -0.2, 0, 0, 0.3, 0.2);
      f.plisser = Math.max(f.plisser, 0.5); f.sourcils -= 0.1;
    },
  },
  // Assis ou debout, le menton tombe, on sursaute, on repart.
  somnoler: {
    duree: 11, boucle: true, libre: 1.4, poser(P, u, t, f) {
      const s = fen(u, 0.86, 0.885, 0.92, 1), k = adoucir(0, 0.55, u) * (1 - s), r = 0.02 * Math.sin(t * 1.1);
      P[I.H] += 0.52 * k - 0.12 * s + r; P[I.C] += 0.2 * k; P[I.T] += 0.12 * k + r; P[I.H + 2] += 0.2 * k; P[I.T + 2] += 0.07 * k;
      mettreMain(P, 1, 0.05, 1.08, 0.2, 0.9, -0.5, -0.2, 0, 0, -0.2, 0.35); mettreMain(P, -1, 0.06, 1.06, 0.22, 0.9, -0.5, -0.2, 0, 0, -0.2, 0.35);
      f.cligner = Math.max(f.cligner, 1 - 0.95 * s); f.sourcils += 0.7 * s; f.bouche = Math.max(f.bouche, 0.16 * k * (0.5 + 0.5 * Math.sin(t * 1.1)));
    },
  },
  // Le calame court sur la feuille posée au genou, revient à l'encrier.
  ecrire: {
    duree: 5.4, boucle: true, libre: 0.6, objet: 'calame', attache: 'mainD', poser(P, u, t, f, c) {
      const e = fen(u, 0.8, 0.87, 0.92, 1), x = 0.12 - 0.16 * Math.min(1, u / 0.8);
      P[I.T] += 0.16; P[I.C] += 0.1; P[I.H] += 0.3 - 0.1 * e; P[I.H + 1] += 0.1 * x - 0.3 * e;
      mettreMain(P, -1, x + 0.16 * e + 0.004 * Math.sin(t * 21), 1.05 + 0.004 * Math.sin(t * 17) + 0.05 * cloche(e), 0.31 + c.saillie, 0.8, -0.5, -0.4, 0.3, 0.1, -0.2, 0.62);
      mettreMain(P, 1, 0.12, 1.03, 0.28 + c.saillie, 0.8, -0.5, -0.4, 0, 0.3, -0.4, 0.2);
      f.regardY -= 0.5;
    },
    placer(m) { m.position.set(0.004, PAUME[1] - D.poignet - 0.02, 0.03); m.rotation.set(0.5, 0, 0.3); },
  },
  // Faucille : une poignée saisie, un coup bas, la gerbe jetée de côté.
  faucher: {
    duree: 2.4, boucle: true, objet: 'faucille', attache: 'mainD', poser(P, u) {
      const c = fen(u, 0.12, 0.3, 0.42, 0.62), j = fen(u, 0.55, 0.7, 0.82, 1);
      plier(P, 1.75 - 0.35 * j); P[I.B + 1] -= 0.2; P[I.H] -= 0.1; P[I.T + 1] += 0.25 * j - 0.15 * c;
      mettreMain(P, -1, 0.34 - 0.36 * c, 1.0, 0.36 + 0.1 * c, 0.8, -0.4, -0.5, 0.1, 0.5 - 0.7 * c, 0, 0.95);
      mettreMain(P, 1, 0.04 + 0.34 * j, 1.02 + 0.1 * j, 0.46 - 0.12 * j, 0.8, -0.4, -0.5, 0, 0, 0, 0.85);
      P[I.JAMBEG + 2] += 0.16; P[I.JAMBED + 2] -= 0.18;
    },
    placer(m) { m.position.set(0.002, PAUME[1] - D.poignet, 0.01); m.rotation.set(0.6, 0, 1.2); },
  },
  // Porter à deux un long fardeau contre la hanche.
  soutenir_long: { duree: 3, boucle: true, tenu: true, libre: 0.5, poser(P) { P[I.T] += 0.08; P[I.H] -= 0.1; P[I.H + 1] -= 0.16; for (const s of [1, -1]) mettreMain(P, s, 0.17, 0.98 + 0.02 * s, 0.33, 0.5, -0.6, -0.5, 0, 0, 0, 0.7); } },
  porter_long: { duree: 3, boucle: true, tenu: true, libre: 0.5, poser(P) { P[I.T] += 0.1; P[I.H] -= 0.08; for (const s of [1, -1]) mettreMain(P, s, 0.17, 0.98, -0.24, 0.7, 0.2, -0.7, 0, 0.3, 0, 0.7); } },
  // Un plateau sur la tête, une main pour le tenir, l'autre pour l'équilibre.
  porter_tete: { duree: 3, boucle: true, tenu: true, libre: 0.5, poser(P, u, t) { P[I.H] = 0; P[I.H + 2] *= 0.2; mettreMain(P, -1, 0.24, 1.83, 0.06, 0.7, 0.2, -0.6, 0, 0, 0.3, 0.3); mettreMain(P, 1, 0.34 + 0.03 * onduler(t * 1.3, 2), 1.0, 0.1, 0.5, -0.5, -0.6, 0, 0.2, 0.2, 0.2); } },
  // Montrer une étoffe déployée entre ses deux mains.
  etaler: { duree: 3, boucle: true, tenu: true, libre: 0.4, poser(P, u, t) { const e = 0.015 * onduler(t * 1.1, 3); mettreMain(P, 1, 0.42, 1.38 + e, 0.34, 0.5, -0.9, -0.2, 0, 0.1, 0.2, 0.8); mettreMain(P, -1, 0.42, 1.38 - e, 0.34, 0.5, -0.9, -0.2, 0, 0.1, 0.2, 0.8); P[I.H] += 0.06; } },
  // Les deux mains lancent et rattrapent, le nez en l'air.
  jongler: { duree: 0.72, boucle: true, libre: 0.3, poser(P, u, t, f) { for (const s of [1, -1]) { const a = Math.sin(TAU * (u + (s > 0 ? 0 : 0.5))); mettreMain(P, s, 0.19 + 0.05 * Math.cos(TAU * (u + (s > 0 ? 0 : 0.5))), 1.1 + 0.09 * a, 0.35, 0.8, -0.7, -0.2, 0, 1.2, 0.1, 0.3); } P[I.H] -= 0.2; P[I.B + 1] -= 0.02 + 0.01 * Math.sin(TAU * u * 2); f.sourcils += 0.4; f.regardY += 0.3; } },
  // Haler une corde ou un filet : mains l'une devant l'autre, tout le poids en arrière.
  tirer: {
    duree: 1.9, boucle: true, libre: 0.4, poser(P, u, t, f) {
      const a = Math.sin(TAU * u), e = 0.5 - 0.5 * Math.cos(TAU * u);
      P[I.BR] -= 0.14 * e; P[I.V] += 0.12 - 0.2 * e; P[I.B + 2] -= 0.1 + 0.1 * e; P[I.B + 1] -= 0.1; P[I.H] += 0.1 * e; P[I.T + 1] += 0.1 * a;
      mettreMain(P, 1, 0.03, 1.15, 0.5 - 0.22 * e, 0.8, -0.5, -0.4, 0, 0, 0, 0.95); mettreMain(P, -1, 0.05, 1.1, 0.36 - 0.18 * e, 0.8, -0.5, -0.4, 0, 0, 0, 0.95);
      P[I.JAMBEG + 2] += 0.34; P[I.JAMBED + 2] -= 0.2; P[I.JAMBEG + 3] -= 0.12;
      f.plisser = Math.max(f.plisser, 0.5 * e);
    },
  },
  // Au puits : une main après l'autre remonte la corde.
  puiser: {
    duree: 1.7, boucle: true, libre: 0.4, poser(P, u) {
      const a = Math.sin(TAU * u), b = -a, l = Math.cos(TAU * u);
      plier(P, 0.55); P[I.H] += 0.15; P[I.T + 1] += 0.08 * a;
      mettreMain(P, 1, 0.04, 1.2 + 0.16 * a, 0.36 + 0.05 * Math.max(0, l), 0.9, -0.5, -0.3, 0, 0, 0, a > -0.6 ? 0.95 : 0.4);
      mettreMain(P, -1, 0.04, 1.2 + 0.16 * b, 0.36 + 0.05 * Math.max(0, -l), 0.9, -0.5, -0.3, 0, 0, 0, b > -0.6 ? 0.95 : 0.4);
    },
  },
  // Les bras moulinent : « Ouste ! »
  chasser: {
    duree: 1.9, poser(P, u, t, f) {
      const k = fen(u, 0, 0.12, 0.8, 1), a = Math.sin(t * 13) * k;
      versMain(P, -1, k, 0.26 + 0.12 * a, 1.5 + 0.1 * a, 0.36, 0.6, -0.8, -0.2, 0, 0.1, 0.6, 0.1); versMain(P, 1, k * 0.7, 0.28 - 0.08 * a, 1.24, 0.3, 0.6, -0.8, -0.2, 0, 0.1, 0.4, 0.15);
      plier(P, 0.35 * k); P[I.H] -= 0.1 * k; f.colere += 0.9 * k; f.bouche = Math.max(f.bouche, 0.5 * k); P[I.JAMBEG + 2] += 0.16 * k;
    },
  },
  // Marchander fort : les doigts comptent, la main part au ciel, tout le corps prend le marché à témoin.
  disputer: {
    duree: 3.4, boucle: true, poser(P, u, t, f) {
      const c = fen(u, 0, 0.1, 0.4, 0.5), v = fen(u, 0.46, 0.58, 0.88, 1), b = Math.sin(t * 9);
      versMain(P, -1, c, 0.06, 1.24 + 0.05 * b, 0.36, 0.7, -0.8, -0.2, 0, 0.6, 0.2, 0.25); versMain(P, 1, c, 0.05, 1.18, 0.33, 0.8, -0.6, -0.2, 0, 1.2, 0, 0.05);
      versMain(P, -1, v, 0.36, 1.5, 0.22, 0.6, -0.9, -0.2, 0, 1.2, 0.5, 0.05); versMain(P, 1, v, 0.36, 1.46, 0.2, 0.6, -0.9, -0.2, 0, 1.2, 0.5, 0.05);
      P[I.BR] += 0.07 * c - 0.05 * v; P[I.H] += 0.06 * c * b - 0.2 * v; P[I.H + 2] += 0.12 * v; P[I.EG] += 0.05 * v; P[I.ED] += 0.05 * v;
      f.colere += 0.5 * c; f.sourcils += 0.9 * v; f.bouche = Math.max(f.bouche, 0.25 * v);
    },
  },
  // Écoute, bras croisés sur la poitrine, le menton qui juge.
  juger: {
    duree: 9, tenu: true, boucle: true, libre: 0.8, cacheMains: true, poser(P, u, t, f, c) {
      const y = 1.2 + 0.003 * onduler(t * 0.6, 1), z = 0.19 + c.saillie; mettreMain(P, 1, -0.1, y, z, 1, -0.5, 0.05, 0, 0, 0, 0.35); mettreMain(P, -1, -0.1, y + 0.012, z + 0.012, 1, -0.5, 0.05, 0, 0, 0, 0.35);
      P[I.T] -= 0.04; P[I.H] += 0.03 + 0.05 * onduler(t * 0.8, 3); P[I.H + 2] += 0.08;
    },
  },
  // Le bâton du berger ou du guide, planté à côté de soi.
  baton: {
    duree: 9, tenu: true, boucle: true, libre: 0.6, objet: 'baton', attache: 'outil', poser(P, u, t) { mettreMain(P, -1, 0.3, 1.14 + 0.004 * onduler(t * 0.7, 2), 0.24, 0.8, -0.6, -0.5, 0, 0, 0, 0.95); },
    placer(m) { m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); }, // l'os « outil » reste vertical dans la paume
  },
};
