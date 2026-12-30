// Gestes du souk : héler, peser, compter, recoudre, manger, ranger, polir, lire, s'éventer, chasser les mouches, s'adosser, s'accroupir.
// Même contrat que gestes.js, qui les réunit aux siens. Ils ne touchent pas aux jambes, sauf mention : on peut les faire debout ou assis.
import { I, PAUME, D } from './squelette.js';
import { TAU, adoucir, cloche, mixer, onduler } from './maths.js';
import { mettreMain, mettrePied, versMain, fen } from './poses.js';

/** Pose un objet tenu à deux mains : au milieu des paumes, dans le repère du buste. */
function entre(m, P, dy = 0, dz = 0, rx = 0) { m.position.set((P[I.BRASG] + P[I.BRASD]) / 2, (P[I.BRASG + 1] + P[I.BRASD + 1]) / 2 - D.torse + dy, (P[I.BRASG + 2] + P[I.BRASD + 2]) / 2 + dz); m.rotation.set(rx, 0, 0); }
const enMain = (m, y = 0, z = 0.02, rx = 0, rz = 0) => { m.position.set(0.004, PAUME[1] - D.poignet + y, z); m.rotation.set(rx, 0, rz); };
const pencher = (P, k) => { P[I.V] += 0.18 * k; P[I.T] += 0.16 * k; P[I.H] += 0.24 * k; };

export const ETAL = {
  // La main en porte-voix, puis le bras qui invite.
  heler: {
    duree: 7.5, boucle: true, poser(P, u, t, f) {
      const a = fen(u, 0.02, 0.1, 0.36, 0.46), b = fen(u, 0.42, 0.52, 0.68, 0.8), c = Math.sin(t * 7) * b;
      versMain(P, 1, a, 0.075, 1.52, 0.17, 0.6, -0.9, 0, 0, 0.5, 0.2, 0.2); versMain(P, -1, b, 0.3 + 0.05 * c, 1.36 + 0.05 * c, 0.36, 0.6, -0.9, -0.2, 0, 1.1, 0.3, 0.1);
      P[I.T] -= 0.09 * a; P[I.H] -= 0.13 * a; P[I.T + 1] -= 0.16 * b; P[I.H + 1] += 0.18 * a - 0.2 * b; P[I.B + 1] += 0.008 * a;
      f.bouche = Math.max(f.bouche, a * (0.45 + 0.4 * Math.abs(Math.sin(t * 6.2)))); f.sourcils += 0.6 * a; f.sourire = Math.max(f.sourire, 0.5 * b);
    },
  },
  // Les pièces passent d'une paume à l'autre, une à une ; on s'arrête, on recompte.
  compter: {
    duree: 5.2, boucle: true, poser(P, u, t, f, c) {
      const d = fen(u, 0.72, 0.8, 0.9, 1), p = Math.abs(Math.sin(t * 4.6)) * (1 - d);
      mettreMain(P, 1, 0.045, 1.12, 0.27 + c.saillie, 0.85, -0.6, -0.2, 0, 1.25, 0, 0.35); mettreMain(P, -1, 0.02 + 0.03 * p, 1.165 + 0.055 * p + 0.03 * d, 0.29 + c.saillie, 0.85, -0.6, -0.2, 0.3, -0.2, 0.1, 0.72);
      pencher(P, 1 - 0.7 * d); f.regardY -= 0.5 * (1 - d); f.levres = Math.max(f.levres, 0.25 * p); f.plisser = Math.max(f.plisser, 0.35);
    },
  },
  // La balance pend au poing gauche ; la droite ajoute une pincée, retire une pincée.
  peser: {
    duree: 6.4, boucle: true, libre: 0.5, objet: 'balance', attache: 'pendant', poser(P, u, t, f, c) {
      const a = fen(u, 0.05, 0.2, 0.34, 0.5), b = fen(u, 0.55, 0.66, 0.74, 0.86);
      mettreMain(P, 1, 0.14, 1.36 + 0.004 * onduler(t, 2), 0.35 + c.saillie, 0.8, -0.8, -0.3, 0.05, 0.1, 0, 0.9);
      mettreMain(P, -1, mixer(0.24, 0.02, Math.max(a, b)), mixer(0.98, 1.16, Math.max(a, b)) - 0.02 * b, 0.34 + c.saillie, 0.8, -0.6, -0.4, 0.3, 0.2, 0, 0.62);
      P[I.H] += 0.14; P[I.H + 2] -= 0.1; P[I.H + 1] += 0.12; f.plisser = Math.max(f.plisser, 0.6); f.regardY -= 0.2;
    },
    placer(m) { m.position.set(0, 0.0, 0.02); m.rotation.set(0, 0.5, 0); },
  },
  // Le fil passe, on tire haut, on coupe avec les dents de temps en temps.
  recoudre: {
    duree: 2.7, boucle: true, libre: 0.5, objet: 'ouvrage', attache: 'torse', poser(P, u, t, f, c) {
      const p = adoucir(0.05, 0.3, u) * (1 - adoucir(0.8, 1, u)), h = fen(u, 0.2, 0.5, 0.66, 0.95);
      pencher(P, 1.25); mettreMain(P, 1, 0.075, 1.09, 0.25 + c.saillie, 0.85, -0.6, -0.2, 0, 0.3, 0, 0.62);
      mettreMain(P, -1, 0.02 + 0.17 * h, 1.11 + 0.15 * h, 0.27 + 0.04 * p + c.saillie, 0.8, -0.7, -0.3, 0.2, 0.1, 0.2, 0.75);
      f.regardY -= 0.6; f.plisser = Math.max(f.plisser, 0.7);
    },
    placer(m, P, c) { m.position.set(0.035, 1.07 - D.torse, 0.27 + c.saillie); m.rotation.set(0.25, 0, 0.08); },
  },
  // Une bouchée, puis l'on mâche en regardant passer le monde.
  manger: {
    duree: 7, boucle: true, objet: 'pain', attache: 'mainD', poser(P, u, t, f, c) {
      const b = fen(u, 0.06, 0.2, 0.27, 0.42), mache = fen(u, 0.27, 0.34, 0.85, 0.95);
      mettreMain(P, -1, mixer(0.1, 0.015, b), mixer(1.12, 1.485, b), mixer(0.27 + c.saillie, 0.2, b), 0.7, -0.9, -0.2, 0, 0.5 * b, 0, 0.7); mettreMain(P, 1, 0.09, 1.06, 0.25 + c.saillie, 0.85, -0.5, -0.3, 0, 0.8, 0, 0.35);
      P[I.H] += 0.12 * b; f.bouche = Math.max(f.bouche, 0.5 * b + mache * 0.13 * (0.5 + 0.5 * Math.sin(t * 8.5))); f.levres = Math.max(f.levres, 0.2 * mache);
    },
    placer(m) { enMain(m, -0.012, 0.035, 0.4, 0.2); },
  },
  // Les bras en l'air vers l'étagère, l'un après l'autre ; on redescend chercher.
  ranger: {
    duree: 5.8, boucle: true, poser(P, u, t) {
      const a = fen(u, 0.02, 0.18, 0.36, 0.5), b = fen(u, 0.44, 0.58, 0.8, 0.96), e = 0.01 * Math.sin(t * 6);
      versMain(P, -1, a, 0.2, 1.66 + e, 0.4, 0.7, -0.5, -0.3, 0, 0, 0.4, 0.4); versMain(P, 1, a, 0.1, 1.5, 0.38, 0.7, -0.6, -0.3, 0, 0.2, 0.2, 0.4);
      versMain(P, 1, b, 0.24, 1.3 - e, 0.45, 0.7, -0.5, -0.3, 0, 0, 0.3, 0.45); versMain(P, -1, b, 0.06, 1.16, 0.38, 0.7, -0.6, -0.3, 0, 0.2, 0.1, 0.5);
      P[I.T] -= 0.08 * a; P[I.H] -= 0.24 * a; P[I.T + 1] += 0.2 * b - 0.14 * a; P[I.B] += 0.04 * (b - a); P[I.B + 1] += 0.012 * a;
    },
  },
  // Le chiffon tourne sur le plat de cuivre tenu contre soi.
  polir: {
    duree: 1.5, boucle: true, libre: 0.5, objet: 'plat', attache: 'torse', poser(P, u, t, f, c) {
      const x = Math.sin(TAU * u), y = Math.cos(TAU * u); pencher(P, 0.8); P[I.H + 2] += 0.07; P[I.T + 1] += 0.02 * x;
      mettreMain(P, 1, 0.16, 1.09, 0.27 + c.saillie, 0.85, -0.5, -0.4, 0, 0.6, 0, 0.7); mettreMain(P, -1, 0.0 + 0.055 * x, 1.15 + 0.045 * y, 0.31 + c.saillie, 0.8, -0.6, -0.2, 0.3, 0, 0.1, 0.25); f.regardY -= 0.5;
    },
    placer(m, P, c) { m.position.set(0.03, 1.12 - D.torse, 0.25 + c.saillie); m.rotation.set(-0.55, 0, 0); },
  },
  // Le livre tout près des yeux ; un doigt suit la ligne, puis la page tourne.
  lire: {
    duree: 9, boucle: true, libre: 0.7, objet: 'livre', attache: 'torse', poser(P, u, t, f, c) {
      const p = fen(u, 0.84, 0.89, 0.93, 1), x = 0.09 - 0.12 * ((u * 5) % 1) * (1 - p);
      pencher(P, 0.85); mettreMain(P, 1, 0.1, 1.17, 0.27 + c.saillie, 0.85, -0.6, -0.3, 0.1, 0.9, 0, 0.45); mettreMain(P, -1, mixer(x, 0.1, p), 1.2 + 0.05 * cloche(p), 0.3 + c.saillie, 0.8, -0.7, -0.3, 0.3, 0.2, 0, 0.55);
      f.regardY -= 0.65; f.regardX += 0.25 * Math.cos(u * TAU * 5); f.plisser = Math.max(f.plisser, 0.4); f.levres = Math.max(f.levres, 0.1 + 0.1 * Math.sin(t * 5));
    },
    placer(m, P, c) { m.position.set(0.02, 1.185 - D.torse, 0.285 + c.saillie); m.rotation.set(-0.75, 0, 0); },
  },
  // L'éventail de palmier bat mollement, puis s'arrête.
  eventer: {
    duree: 5, boucle: true, objet: 'eventail', attache: 'mainD', poser(P, u, t) {
      const k = 1 - 0.8 * fen(u, 0.7, 0.8, 0.9, 1), a = Math.sin(t * 6.5) * k; mettreMain(P, -1, 0.14 + 0.05 * a, 1.3 + 0.01 * a, 0.29, 0.7, -0.9, -0.2, 0, 0.5 * a, 0.2 + 0.25 * a, 0.85); P[I.H] -= 0.07; P[I.H + 2] += 0.08;
    },
    placer(m) { enMain(m, 0, 0.01, 0, 0); },
  },
  // Les mouches sur la marchandise : un revers de main, on attend, elles reviennent.
  mouches: {
    duree: 6.5, boucle: true, poser(P, u, t, f, c) {
      const k = fen(u, 0.04, 0.1, 0.24, 0.36), v = fen(u, 0.56, 0.61, 0.68, 0.78), s = Math.sin(t * 15);
      versMain(P, -1, k, 0.12 + 0.13 * s, 1.1, 0.42 + c.saillie, 0.7, -0.6, -0.3, 0.2, 0, 0.4 * s, 0.12); versMain(P, 1, v, 0.12 + 0.07 * s, 1.62, 0.2, 0.7, -0.6, -0.2, 0, 0.1, 0.5, 0.15);
      P[I.H] += 0.16 * k; P[I.H + 2] -= 0.12 * v; f.colere += 0.4 * v; f.cligner = Math.max(f.cligner, 0.6 * v);
    },
  },
  // Dos au pilier, une cheville croisée devant l'autre. Touche aux jambes.
  adosse: {
    duree: 9, boucle: true, tenu: true, libre: 0.9, poser(P, u, t, f, c) {
      P[I.B + 2] -= 0.07; P[I.B + 1] -= 0.02; P[I.BR] -= 0.1; P[I.V] += 0.03; P[I.T] += 0.05; P[I.H] += 0.03;
      const s = (c.port?.c ?? 0) > 0.5 ? 1 : -1; mettrePied(P, s, -0.05, 0.1, 0.27, 0.35, 0.25); mettrePied(P, -s, 0.1, 0.085, 0.13, 0, 0.2);
      mettreMain(P, 1, -0.1, 1.2, 0.18 + c.saillie, 1, -0.5, 0.05, 0, 0, 0, 0.35); mettreMain(P, -1, -0.09, 1.225, 0.2 + c.saillie, 1, -0.5, 0.05, 0, 0, 0, 0.35);
    }, cacheMains: true,
  },
  // Accroupi sur les talons, les avant-bras aux genoux. Touche aux jambes.
  accroupi: {
    duree: 8, boucle: true, libre: 0.8, assise: 'accroupi', poser(P, u, t, f, c) {
      const a = fen(u, 0.1, 0.25, 0.55, 0.7);
      P[I.B] = 0; P[I.B + 1] = -0.6; P[I.B + 2] = -0.13; P[I.BR] = 0.3; P[I.BR + 2] = P[I.V + 2] = P[I.T + 2] = 0; P[I.V] = 0.28; P[I.T] = 0.12; P[I.H] = -0.32 + 0.3 * a; P[I.H + 1] = 0.25 * onduler(t * 0.35, c.decalage);
      for (const s of [1, -1]) mettrePied(P, s, 0.14, 0.085, 0.06 + 0.04 * s, 0, 0.35, 0, 0.35, 0.55, 1);
      mettreMain(P, 1, 0.17, 1.08, 0.4, 0.8, -0.2, -0.5, 0, 0.1, 0, 0.4); mettreMain(P, -1, 0.14 - 0.08 * a, 1.08 - 0.2 * a, 0.4 + 0.06 * a, 0.8, -0.2, -0.5, 0.2, 0.2 * Math.sin(t * 2) * a, 0, 0.35);
    },
  },
  // Penché par-dessus l'étal vers la cliente, une main à plat, l'autre qui explique.
  pencher: {
    duree: 5.5, boucle: true, libre: 0.6, poser(P, u, t, f) {
      const a = 0.5 + 0.5 * onduler(t * 1.4, 2); P[I.BR] += 0.26; P[I.V] += 0.22; P[I.T] += 0.08; P[I.H] -= 0.3; P[I.H + 2] += 0.1; P[I.B + 2] -= 0.08;
      mettreMain(P, 1, 0.24, 0.94, 0.42, 0.9, 0, -0.6, -0.7, 0, 0, 0.05); mettreMain(P, -1, 0.12 + 0.08 * a, 1.14 + 0.1 * a, 0.42, 0.6, -0.9, -0.3, 0, 0.9, 0.15, 0.2 + 0.2 * a); f.sourcils += 0.4 * a; f.sourire = Math.max(f.sourire, 0.35);
    },
  },
};

/** Les objets de ces gestes, bâtis comme ceux d'accessoires.js. M : matières ; eclat, virer : retouches de teinte. */
export const OBJETS_ETAL = (M, eclat, virer) => ({
  // L'anneau à l'origine, dans le poing ; le fléau et ses deux plateaux pendent dessous.
  balance(b) {
    b.matiere = M.metal; const C = '#6b5330', F = '#4a3b22';
    b.tige([0, 0.01, 0], [0, -0.075, 0], 0.0022, 0.0022, F, 'x', 5); b.meche([[-0.15, -0.082, 0, 0.003], [-0.07, -0.074, 0, 0.0045], [0, -0.072, 0, 0.0065], [0.07, -0.072, 0, 0.0045], [0.15, -0.07, 0, 0.003]], { n: 6, sub: 2, couleur: C, os: 'x', bouts: true });
    for (const s of [1, -1]) {
      const y = s > 0 ? -0.07 : -0.082, B = y - 0.17;
      for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; b.tige([s * 0.148, y, 0], [s * 0.148 + 0.052 * Math.sin(a), B, 0.052 * Math.cos(a)], 0.0011, 0.0011, F, 'x', 4); }
      b.fuseau([[0.002, 0.056], [-0.004, 0.054], [-0.013, 0.036], [-0.017, 0.004]].map(([q, r]) => ({ c: [s * 0.148, B + q, 0], rx: r, av: r })), { n: 16, sub: 2, couleur: C, os: 'x', haut: false, bas: false });
      if (s > 0) { b.matiere = M.laine; b.fuseau([{ c: [0.148, B - 0.008, 0], rx: 0.04, av: 0.04 }, { c: [0.15, B + 0.014, 0], rx: 0.018, av: 0.018 }, { c: [0.15, B + 0.022, 0], rx: 0.003, av: 0.003 }], { n: 12, sub: 2, couleur: '#8a6a30', os: 'x' }); b.matiere = M.metal; } else b.coussin([-0.148, B + 0.004, 0], 0.03, 0.024, 0.03, F, 'x', { n: 10, m: 4 });
    }
  },
  // Pain rond entamé, croûte farinée.
  pain(b) { b.matiere = M.laine; b.fuseau([[-0.016, 0.03], [-0.008, 0.052], [0.006, 0.055], [0.018, 0.04], [0.023, 0.01]].map(([y, r]) => ({ c: [0, y, 0.03], rx: r, av: r * 0.72, ar: r })), { n: 18, sub: 3, couleur: '#9c7443', os: 'x', nuancer: (r, a, p, c) => { virer(c, '#5d3f22', 0.4 * Math.max(0, Math.sin(a * 5 + p[1] * 90))); virer(c, '#c9b896', 0.35 * Math.max(0, Math.sin(a * 3 + 1))); } }); },
  // Un pan d'étoffe ou de cuir sur les genoux, et l'aiguille.
  ouvrage(b) { b.matiere = M.laine; b.grille(7, 10, (i, j) => { const u = i / 7, v = j / 10 - 0.5; return [v * (0.24 + 0.1 * u), -u * 0.2 + 0.02 * Math.sin(v * 13 + u * 3), 0.03 + 0.05 * u * u + 0.014 * Math.sin(v * 21 + u * 5)]; }, '#7a5b40', 'x', { ferme: false, nuancer: (i, j, p, c) => eclat(c, 0.8 + 0.3 * Math.sin(j * 1.9 + i * 0.7)) }); },
  // Plat de cuivre rouge, terni d'un côté, brillant de l'autre.
  plat(b) { b.matiere = M.metal; b.grille(5, 26, (i, j) => { const a = (j / 26) * TAU, r = [0.004, 0.07, 0.1, 0.125, 0.15, 0.155][i], z = [0, 0, 0.004, 0.02, 0.028, 0.024][i]; return [Math.sin(a) * r, Math.cos(a) * r, z]; }, '#7a4a2c', 'x', { nuancer: (i, j, p, c) => { virer(c, '#2f2118', 0.5 * Math.max(0, Math.sin(j * 0.24 + 1))); if (i === 2) eclat(c, 0.6); } }); },
  // Livre ouvert : deux pages bombées sur une couverture de cuir. Le lecteur est du côté -Z, le haut vers +Y.
  livre(b) {
    b.matiere = M.cuir; b.grille(1, 2, (i, j) => [(j - 1) * 0.118, (i - 0.5) * 0.176, 0.012 - 0.012 * Math.abs(j - 1)], '#4a2a20', 'x', { ferme: false }); b.matiere = M.laine;
    for (const s of [1, -1]) b.grille(6, 6, (i, j) => { const u = j / 6; return [s * (0.002 + 0.108 * u), (i / 6 - 0.5) * 0.16, 0.004 - 0.02 * Math.sin(Math.PI * Math.min(1, u * 1.15)) - 0.004 * u]; }, '#b3a47f', 'x', { ferme: false, nuancer: (i, j, p, c) => virer(c, '#4a3a28', j > 0 && j < 6 && i > 0 && i < 6 ? 0.42 : 0.05) });
  },
  // Éventail carré de palmier tressé, au bout d'un manche.
  eventail(b) { b.matiere = M.bois; b.tige([0, 0, -0.05], [0, 0, 0.3], 0.007, 0.006, '#6a4c2e', 'x', 7); b.matiere = M.laine; b.grille(8, 6, (i, j) => [0.006 + 0.004 * Math.sin(i * 1.6 + j * 1.6), 0.008 + j * 0.026, 0.12 + i * 0.024], '#a08850', 'x', { ferme: false, nuancer: (i, j, p, c) => { if ((i + j) % 2) eclat(c, 0.68); if (i === 0 || i === 8) virer(c, '#5a3a2c', 0.6); } }); },
});
