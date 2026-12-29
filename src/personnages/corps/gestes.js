// Gestes : chacun retouche la pose courante. poser(P, u, t, f, c) reçoit la pose P,
// l'avancement u (0..1 sur la durée), le temps t du geste, le visage f et le caractère c.
// `libre` : le fondu d'entrée et de sortie, en secondes. `objet` : accessoire montré.
import { I, PAUME, D } from './squelette.js';
import { TAU, adoucir, cloche, mixer, onduler } from './maths.js';
import { mettreMain, mettrePied, assis as poseAssis } from './poses.js';

/** Fenêtre : monte entre a et b, redescend entre c et d. */
const fen = (u, a, b, c, d) => adoucir(a, b, u) * (1 - adoucir(c, d, u));
const main2 = (P, ...v) => { mettreMain(P, 1, ...v); mettreMain(P, -1, ...v); };
/** Déplace une cible de main d'une position à une autre selon k. */
function versMain(P, s, k, x, y, z, px, py, pz, rx, ry, rz, doigts) {
  const b = s > 0 ? I.BRASG : I.BRASD;
  P[b] = mixer(P[b], s * x, k); P[b + 1] = mixer(P[b + 1], y, k); P[b + 2] = mixer(P[b + 2], z, k);
  P[b + 3] = mixer(P[b + 3], s * px, k); P[b + 4] = mixer(P[b + 4], py, k); P[b + 5] = mixer(P[b + 5], pz, k);
  P[b + 6] = mixer(P[b + 6], rx, k); P[b + 7] = mixer(P[b + 7], s * ry, k); P[b + 8] = mixer(P[b + 8], s * rz, k); P[b + 9] = mixer(P[b + 9], doigts, k);
}

export const GESTES = {
  // Main droite sur le cœur, légère inclinaison.
  saluer: {
    duree: 2.2, poser(P, u, t, f) {
      const k = fen(u, 0, 0.28, 0.74, 1), i = fen(u, 0.2, 0.42, 0.55, 0.85);
      versMain(P, -1, k, -0.045, 1.29, 0.165, 0.9, -0.5, 0.1, 0, 0, -0.1, 0.1);
      P[I.BR] += 0.08 * i; P[I.V] += 0.14 * i; P[I.T] += 0.1 * i; P[I.H] += 0.2 * i; P[I.B + 2] -= 0.03 * i;
      f.sourcils += 0.4 * k; f.sourire = k;
    },
  },
  // Discours : les mains dessinent la pensée, paumes ouvertes.
  parler: {
    duree: 4.4, boucle: true, poser(P, u, t, f) {
      const a = 0.5 + 0.5 * onduler(t * 1.5, 1), b = 0.5 + 0.5 * onduler(t * 1.3, 4), k = 0.55 + 0.45 * onduler(t * 0.7, 2);
      versMain(P, -1, 1, 0.16 + 0.1 * a, 1.12 + 0.14 * a, 0.29 + 0.05 * b, 0.6, -0.9, -0.3, 0, 0.9 + 0.5 * a, 0.15, 0.15 + 0.2 * b);
      versMain(P, 1, 0.55 + 0.45 * k, 0.14 + 0.1 * b, 1.06 + 0.12 * b, 0.27, 0.6, -0.9, -0.3, 0, 0.9 + 0.4 * b, 0.1, 0.3);
      P[I.T + 1] += 0.09 * onduler(t, 3); P[I.H] += 0.05 * onduler(t * 2, 5); P[I.H + 2] += 0.05 * onduler(t * 0.9, 7);
      f.sourcils += 0.35 * a;
    },
  },
  // Bras droit tendu vers l'horizon.
  montrer: {
    duree: 2.6, poser(P, u, t, f) {
      const k = fen(u, 0, 0.24, 0.78, 1), e = 0.02 * onduler(t * 2, 1);
      versMain(P, -1, k, 0.2, 1.46 + e, 0.5, 0.5, -0.9, 0, 0, -0.3, 0, 0.05);
      P[I.T + 1] += 0.16 * k; P[I.V + 1] += 0.06 * k; P[I.H + 1] -= 0.14 * k; P[I.H] -= 0.05 * k; P[I.ED] += 0.02 * k;
      f.sourcils += 0.5 * k; f.index = k;
    },
  },
  // Se penche, saisit devant soi, ramène contre soi.
  prendre: {
    duree: 1.5, poser(P, u) {
      const k = fen(u, 0, 0.36, 0.5, 0.95), r = fen(u, 0.42, 0.68, 0.84, 1);
      versMain(P, -1, k, 0.12, 1.1, 0.47, 0.6, -0.7, -0.4, 0, 0.5, 0, u < 0.4 ? 0.05 : 0.8);
      versMain(P, -1, r, 0.03, 1.1, 0.21, 0.9, -0.6, -0.2, 0, 0.4, -0.2, 0.8);
      P[I.BR] += 0.12 * k; P[I.V] += 0.18 * k; P[I.T] += 0.18 * k; P[I.T + 1] += 0.18 * k; P[I.H] += 0.1 * k; P[I.B + 2] -= 0.05 * k; P[I.B + 1] -= 0.03 * k;
    },
  },
  assis: { duree: 6, boucle: true, tenu: true, libre: 0.7, poser(P, u, t, f, c) { poseAssis(P, t, 0, c); } },
  // « Non » poli : paume levée, tête qui dit non.
  prier_non: {
    duree: 2, poser(P, u, t, f) {
      const k = fen(u, 0, 0.2, 0.78, 1), n = Math.sin(u * TAU * 2.5) * k;
      versMain(P, -1, k, 0.2 + 0.05 * n, 1.32, 0.34, 0.7, -0.9, -0.2, 0, 0.1, 0.9, 0.02);
      versMain(P, 1, k, 0.0, 1.27, 0.165, 0.9, -0.5, 0.1, 0, 0, -0.1, 0.1);
      P[I.H + 1] += 0.26 * n; P[I.T] -= 0.05 * k; P[I.H] += 0.06 * k; f.sourcils += 0.7 * k;
    },
  },
  applaudir: {
    duree: 2.4, boucle: true, poser(P, u, t, f) {
      const o = Math.abs(Math.sin(t * 9.2)) ** 0.8, x = 0.018 + 0.14 * o;
      versMain(P, 1, 1, x, 1.27 + 0.02 * o, 0.34, 0.9, -0.8, -0.1, 0.35, 0.05, 0.2, 0.05);
      versMain(P, -1, 1, x, 1.25, 0.34, 0.9, -0.8, -0.1, 0.35, 0.05, 0.2, 0.05);
      P[I.H] += 0.04 * Math.sin(t * 9.2); f.sourire = 1; f.sourcils += 0.4;
    },
  },
  // Descente à la corde : mains alternées, chevilles croisées autour de la corde.
  corde: {
    duree: 2.4, boucle: true, objet: 'corde', poser(P, u, t, f, c) {
      const a = TAU * u, s1 = Math.sin(a), q = Math.cos(a);
      P.fill(0);
      P[I.B + 1] = -0.02 + 0.02 * q; P[I.B + 2] = -0.22; P[I.BR] = -0.02; P[I.BR + 2] = 0.05 * s1; P[I.T] = 0.03; P[I.T + 2] = -0.05 * s1; P[I.C] = 0.12 + c.voute * 0.2; P[I.H] = 0.22 * q; P[I.H + 1] = 0.25 * onduler(t * 0.6, 1);
      P[I.EG] = 0.05; P[I.ED] = 0.05;
      const g = Math.max(0, Math.cos(a)) * 0.05, d = Math.max(0, -Math.cos(a)) * 0.05;
      mettreMain(P, 1, 0.02, 1.7 + 0.13 * s1, 0.37 + g, 1, -0.9, -0.1, 0.3, 0, 0.1, 0.95);
      mettreMain(P, -1, 0.02, 1.7 - 0.13 * s1, 0.37 + d, 1, -0.9, -0.1, 0.3, 0, 0.1, 0.95);
      mettrePied(P, 1, 0.035, 0.24 + 0.07 * q, 0.14, 0.65, -0.35, 0, 0.6, 0.2, 1); mettrePied(P, -1, 0.035, 0.18 + 0.07 * q, 0.03, 0.75, -0.35, 0, 0.6, 0.2, 1);
    },
    placer(m) { m.position.set(0, 1.7 - D.torse, 0.39); m.rotation.set(0.03, 0, 0); },
  },
  // Balai tenu à deux mains, larges coups latéraux.
  balayer: {
    duree: 1.9, boucle: true, objet: 'balai', poser(P, u) {
      const a = Math.sin(TAU * u), l = Math.cos(TAU * u);
      P[I.BR] += 0.12; P[I.V] += 0.16; P[I.T] += 0.12; P[I.H] += 0.16; P[I.V + 1] += 0.14 * a; P[I.T + 1] += 0.2 * a; P[I.B] += 0.025 * a; P[I.B + 1] -= 0.03; P[I.B + 2] -= 0.04;
      mettreMain(P, 1, 0.02 - 0.04 * a, 1.24, 0.25, 0.9, -0.5, -0.3, 0.2, 0, -0.1, 0.95);
      mettreMain(P, -1, 0.07 - 0.1 * a, 0.955 + 0.012 * l, 0.31, 0.9, -0.2, -0.4, -0.2, 0, -0.1, 0.95);
    },
    placer(m, P) { entreMains(m, P); },
  },
  // Le marteau monte lentement, tombe vite, rebondit.
  marteler: {
    duree: 1.15, boucle: true, objet: 'marteau', attache: 'mainD', poser(P, u, t, f) {
      const h = u < 0.55 ? adoucir(0, 0.55, u) : 1 - adoucir(0.55, 0.7, u) + 0.12 * cloche((u - 0.7) / 0.2);
      P[I.BR] += 0.12; P[I.V] += 0.2 - 0.1 * h; P[I.T] += 0.2 - 0.14 * h; P[I.H] += 0.2; P[I.T + 1] += 0.12 * h; P[I.B + 1] -= 0.04; P[I.B + 2] -= 0.05; P[I.ED] += 0.05 * h;
      mettreMain(P, -1, 0.17 + 0.1 * h, 1.05 + 0.5 * h, 0.36 - 0.13 * h, 0.8, -0.5, -0.5, 0.15 + 0.5 * h, 0, 0, 0.95);
      mettreMain(P, 1, 0.1, 1.0, 0.36, 0.8, -0.4, -0.5, 0, 0.2, 0, 0.6);
      f.colere += 0.35;
    },
    placer(m) { m.position.set(0.002, PAUME[1] - D.poignet, 0.01); m.rotation.set(0.95, 0, 0); },
  },
  // Corbeille tenue à deux bras contre le ventre.
  porter: {
    duree: 3, boucle: true, tenu: true, objet: 'caisse', poser(P, u, t, f, c) {
      const z = c.saillie;
      P[I.BR] -= 0.03; P[I.V] -= 0.07; P[I.T] -= 0.03; P[I.H] += 0.03; P[I.B + 2] += 0.02;
      main2(P, 0.2, 1.045, 0.25 + z, 0.7, -0.5, -0.8, 0.1, 0.35, -0.25, 0.55);
    },
    placer(m, P, c) { m.position.set(0, 1.09 - D.torse, 0.25 + c.saillie); m.rotation.set(0, 0, 0); },
  },
  // Recul, bras levés devant le visage.
  peur: {
    duree: 2.4, tenu: true, poser(P, u, t, f) {
      const k = u < 0.12 ? adoucir(0, 0.1, u) : 1 - adoucir(0.8, 1, u), v = 0.008 * Math.sin(t * 34);
      versMain(P, 1, k, 0.13 + v, 1.5, 0.3, 0.9, -0.6, -0.1, 0, 0.1, 0.7, 0.12); versMain(P, -1, k, 0.16 - v, 1.4, 0.34, 0.9, -0.6, -0.1, 0, 0.1, 0.8, 0.12);
      P[I.B + 1] -= 0.09 * k; P[I.B + 2] -= 0.1 * k; P[I.BR] += 0.06 * k; P[I.V] += 0.08 * k; P[I.V + 1] += 0.2 * k; P[I.T] += 0.06 * k; P[I.H] -= 0.05 * k; P[I.H + 1] += 0.1 * k; P[I.EG] += 0.045 * k; P[I.ED] += 0.045 * k;
      P[I.JAMBED + 2] -= 0.2 * k; P[I.JAMBEG + 2] += 0.05 * k;
      f.sourcils += 1.3 * k; f.bouche = Math.max(f.bouche, 0.75 * k); f.cligner *= 1 - k;
    },
  },
  // Rire franc : épaules secouées, main sur le ventre, tête en arrière.
  rire: {
    duree: 2.6, poser(P, u, t, f, c) {
      const k = fen(u, 0, 0.16, 0.8, 1), s = Math.sin(t * 19) * k;
      versMain(P, -1, k, 0.0, 1.13, 0.18 + c.saillie, 0.9, -0.4, -0.1, 0, 0, -0.1, 0.15);
      P[I.V] -= 0.1 * k; P[I.T] -= 0.08 * k + 0.02 * s; P[I.C] -= 0.1 * k; P[I.H] -= 0.16 * k; P[I.H + 2] += 0.08 * k; P[I.EG] += 0.014 * s; P[I.ED] += 0.014 * s; P[I.B + 1] += 0.004 * s;
      f.bouche = Math.max(f.bouche, k * (0.75 + 0.2 * Math.sin(t * 19))); f.plisser = Math.max(f.plisser, k); f.sourire = k; f.sourcils += 0.5 * k;
    },
  },
  // Main au menton, coude soutenu.
  reflechir: {
    duree: 3.6, tenu: true, poser(P, u, t, f, c) {
      const k = fen(u, 0, 0.18, 0.84, 1), b = c.barbeLongue ? 0.05 : 0;
      versMain(P, -1, k, 0.015, 1.455 - b, 0.175 + b * 0.5, 0.45, -1, 0.1, 0, 0.5, -0.25, 0.7);
      versMain(P, 1, k, -0.09, 1.13, 0.19 + c.saillie, 0.9, -0.5, 0, 0, 0, -0.1, 0.3);
      P[I.H] += 0.1 * k; P[I.H + 2] += 0.1 * k; P[I.H + 1] += 0.12 * k; P[I.T + 1] += 0.05 * k;
      f.sourcils += 0.35 * k; f.regardY -= 0.35 * k; f.regardX += 0.4 * k; f.plisser = Math.max(f.plisser, 0.45 * k);
    },
  },
  // Baiser de respect sur l'épaule de l'aîné.
  embrasser_epaule: {
    duree: 2.4, poser(P, u, t, f) {
      const k = fen(u, 0, 0.32, 0.66, 1);
      versMain(P, -1, k, 0.2, 1.36, 0.43, 0.7, -0.8, -0.2, 0, 0.2, 0.2, 0.25); versMain(P, 1, k, 0.22, 1.2, 0.41, 0.7, -0.8, -0.2, 0, 0.3, 0.1, 0.25);
      P[I.BR] += 0.24 * k; P[I.V] += 0.24 * k; P[I.T] += 0.16 * k; P[I.H] += 0.22 * k; P[I.H + 1] += 0.4 * k; P[I.H + 2] -= 0.18 * k; P[I.B + 2] -= 0.05 * k;
      f.cligner = Math.max(f.cligner, fen(u, 0.3, 0.4, 0.58, 0.68));
    },
  },
  // Franchit un muret : mains à plat, genou haut (hors contrat, utile au joueur).
  grimper: {
    duree: 0.85, libre: 0.1, poser(P, u) {
      const k = fen(u, 0, 0.18, 0.78, 1), m = adoucir(0.05, 0.75, u);
      const h = 1.62 - 0.72 * m;
      versMain(P, 1, k, 0.21, h, 0.36, 0.8, -0.2, -0.7, 0, 0.2, 1.2 * m, 0.1); versMain(P, -1, k, 0.21, h, 0.36, 0.8, -0.2, -0.7, 0, 0.2, 1.2 * m, 0.1);
      P[I.BR] += (0.15 + 0.35 * cloche(u)) * k; P[I.V] += 0.25 * k * m; P[I.H] -= 0.3 * k;
      const g = cloche(Math.min(1, u * 1.15));
      P[I.JAMBEG + 1] += 0.5 * g; P[I.JAMBEG + 2] += 0.22 * g; P[I.JAMBEG + 3] += 0.35 * g;
      P[I.JAMBED + 1] += 0.12 * g; P[I.JAMBED + 2] -= 0.22 * g; P[I.JAMBED + 3] += 0.8 * g;
    },
  },
};

/** Aligne un objet long de la main gauche (haute) vers la main droite (basse), dans le repère du buste. */
function entreMains(m, P) {
  const g = I.BRASG, d = I.BRASD;
  const x = P[d] - P[g], y = P[d + 1] - P[g + 1], z = P[d + 2] - P[g + 2], n = Math.hypot(x, y, z) || 1;
  m.position.set(P[g] + (x / n) * 0.05, P[g + 1] - D.torse + (y / n) * 0.05, P[g + 2] + (z / n) * 0.05 + 0.02);
  // -Y de l'objet vers (x, y, z)
  m.rotation.set(-Math.asin(z / n), 0, Math.atan2(x, -y), 'ZXY');
}
export const NOMS_GESTES = Object.keys(GESTES);
