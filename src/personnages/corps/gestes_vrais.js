// Les gestes joués par de vraies personnes, au même format que les autres : poser(P, u, t, f, c), duree, libre, boucle.
// Debout et immobile, tout le corps joue ; en marchant, assis ou à cheval, le buste et les bras seulement (c.libre, tenu par humain.js).
// Chaque nom existe aussi en « _haut » : jamais les jambes. Le regard, posé ensuite par humain.js, garde la main sur la tête.
import { I } from './squelette.js';
import { adoucir, borner, frac } from './maths.js';
import { CLIPS, lireClip, rebaser } from './gestes_donnees.js';

export { jouerADeux, peutJouerADeux } from './gestes_a_deux.js';

const E = new Float32Array(I.TAILLE), M = new Float32Array(I.TAILLE);
const SIGNES = [0, 4, 5, 7, 8, 10, 11, 13, 14, 16, 17], NEGB = [0, 3, 7, 8], NEGJ = [0, 4, 6];
/** Gauche et droite échangées, sur place. */
function retourner(P) {
  M.set(P); for (let i = 0; i < SIGNES.length; i++) P[SIGNES[i]] = -M[SIGNES[i]];
  P[I.EG] = M[I.ED]; P[I.ED] = M[I.EG];
  for (let i = 0; i < 10; i++) { const s = NEGB.includes(i) ? -1 : 1; P[I.BRASG + i] = s * M[I.BRASD + i]; P[I.BRASD + i] = s * M[I.BRASG + i]; }
  for (let i = 0; i < 9; i++) { const s = NEGJ.includes(i) ? -1 : 1; P[I.JAMBEG + i] = s * M[I.JAMBED + i]; P[I.JAMBED + i] = s * M[I.JAMBEG + i]; }
}

/** Le visage qui va avec, léger : la bouche et les yeux finissent ce que le corps commence. */
const VISAGES = {
  rire(f, k, t) { const s = 0.5 + 0.5 * Math.sin(t * 21); f.bouche = Math.max(f.bouche, k * (0.4 + 0.3 * s)); f.sourire = Math.max(f.sourire, k * 1.3); f.plisser = Math.max(f.plisser, 0.9 * k); f.sourcils += 0.35 * k; },
  parler(f, k) { f.sourcils += 0.25 * k; },
  ecouter(f, k) { f.sourcils += 0.2 * k; f.sourire = Math.max(f.sourire, 0.25 * k); },
  sourire(f, k) { f.sourire = Math.max(f.sourire, 0.9 * k); f.plisser = Math.max(f.plisser, 0.3 * k); },
  tendre(f, k) { f.sourire = Math.max(f.sourire, 0.35 * k); f.peine += 0.25 * k; f.sourcils += 0.3 * k; },
  triste(f, k) { f.peine += 0.8 * k; f.plisser = Math.max(f.plisser, 0.3 * k); f.regardY -= 0.35 * k; },
  songe(f, k) { f.regardY -= 0.2 * k; f.plisser = Math.max(f.plisser, 0.15 * k); },
  froid(f, k) { f.plisser = Math.max(f.plisser, 0.4 * k); f.levres = Math.max(f.levres, 0.6 * k); f.peine += 0.3 * k; },
  colere(f, k) { f.colere += 0.9 * k; f.plisser = Math.max(f.plisser, 0.35 * k); },
  effort(f, k) { f.colere += 0.35 * k; f.levres = Math.max(f.levres, 0.5 * k); },
  surprise(f, k) { f.sourcils += 0.9 * k; f.bouche = Math.max(f.bouche, 0.2 * k); },
  bailler(f, k, t, u) { const b = k * adoucir(0.15, 0.35, u) * (1 - adoucir(0.6, 0.78, u)); f.bouche = Math.max(f.bouche, 1.3 * b); f.cligner = Math.max(f.cligner, 0.85 * b); },
};

/** Une boucle commence à l'image la plus proche de la pose en cours (mains et pieds) ; un geste qui n'a pas de boucle peut sauter ses premières images. */
function entrer(clip, haut, c) {
  if (clip.duo || c.duo || !c.inertie?.vu) return 0;
  const h = (c.decalage ?? 0) * 0.137, vite = 0.92 + 0.16 * frac(h * 7.3), miroir = clip.miroir && frac(h * 5.7) > 0.5, A = c.inertie.avant, jambes = haut || clip.haut ? 0 : c.libre ?? 1; let mieux = Infinity, ou = 0;
  for (let x = 0; x < (clip.boucle ? clip.duree : 0.35); x += 0.1) {
    lireClip(clip, x, E); if (miroir) retourner(E); let s = clip.boucle ? 0 : x * 0.05;
    for (let i = 0; i < 3; i++) { for (const b of MAINS) s += (E[b + i] - A[b + i]) ** 2; if (jambes) s += jambes * (3 * ((E[I.JAMBEG + i] - A[I.JAMBEG + i]) ** 2 + (E[I.JAMBED + i] - A[I.JAMBED + i]) ** 2) + (E[i] - A[i]) ** 2); }
    if (s < mieux) { mieux = s; ou = x; }
  }
  return ou / vite;
}

/** dose : part gardée du film, pour le buste, la tête et les bras (1 partout si absente). */
export function jouer(clip, haut, P, u, t, f, c, dose) {
  const duo = c.duo && c.duo.clip === clip ? c.duo : null, h = (c.decalage ?? 0) * 0.137, d = clip.duree;
  // Deux personnes ne font jamais le même geste à l'identique : vitesse, ampleur, côté, et le moment où l'on entre dans une boucle
  const seul = !duo && !clip.duo, vite = seul ? 0.92 + 0.16 * frac(h * 7.3) : 1, ampleur = seul ? 0.86 + 0.26 * frac(h * 3.1) : 1;
  let x = duo ? duo.lire(t) : t * vite; x = clip.boucle ? x % d : Math.min(x, d);
  lireClip(clip, x, E);
  if (ampleur !== 1) { for (let i = I.V; i < I.EG; i++) E[i] += (ampleur - 1) * (E[i] - clip.moy[i]); for (const k of MAINS) for (let i = 0; i < 3; i++) E[k + i] += (ampleur - 1) * (E[k + i] - clip.moy[k + i]); }
  if (seul && clip.miroir && frac(h * 5.7) > 0.5) retourner(E);
  if (duo?.base) rebaser(E, duo.base);
  if (dose) { for (let i = I.V; i < I.C; i++) E[i] *= dose.corps; for (let i = I.C; i < I.EG; i++) E[i] *= dose.tete; for (let i = I.BR; i < I.V; i++) E[i] *= 0.4 + 0.6 * dose.corps; }
  const w = haut || clip.haut ? 0 : c.libre ?? 1, r = 1 - w, k = c.carrure ? 1 + (c.carrure - 1) * 0.6 : 1;
  const assis = adoucir(-0.25, -0.45, P[I.B + 1]);
  // Sans les jambes, l'élan du bassin passe dans le ventre ; le souffle, le dos rond et le balancement de la personne restent dessous
  for (let i = 0; i < 3; i++) { const b = E[I.BR + i], g = i === 1 ? 0.6 : 0.85; P[I.V + i] = E[I.V + i] + 0.6 * P[I.V + i] + r * g * b; P[I.T + i] = E[I.T + i] + 0.6 * P[I.T + i]; P[I.C + i] = E[I.C + i] + 0.6 * P[I.C + i]; P[I.H + i] = E[I.H + i] + 0.6 * P[I.H + i]; }
  P[I.V] = borner(P[I.V], -0.5, 0.75);
  P[I.EG] += E[I.EG]; P[I.ED] += E[I.ED];
  if (w > 0) { for (let i = 0; i < I.V; i++) P[i] += (E[i] - P[i]) * w; for (let i = I.JAMBEG; i < I.TAILLE; i++) P[i] += (E[i] - P[i]) * w; }
  for (const b of MAINS) {
    // Assis, une main qui pendait reste posée où elle était
    const g = (1 - assis * adoucir(1.04, 0.95, E[b + 1])) * (dose ? dose.bras : 1);
    P[b] += (E[b] * k - P[b]) * g; for (let i = 1; i < 9; i++) P[b + i] += (E[b + i] - P[b + i]) * g;
    // Doigts : plus la main se lève, plus elle s'ouvre
    P[b + 9] += (0.42 - 0.3 * adoucir(0.95, 1.25, E[b + 1]) + 0.05 * Math.sin(t * 1.9 + b) - P[b + 9]) * g;
  }
  const v = VISAGES[clip.visage]; if (v) v(f, clip.boucle ? adoucir(0, 0.35, c.inertie?.age ?? 1) : adoucir(0, 0.5, x) * (1 - adoucir(d - 0.7, d, x)), t, x / d);
}
const MAINS = [I.BRASG, I.BRASD];

/** Table des gestes venus de l'enregistrement, versée dans GESTES (gestes.js). */
export const VRAIS = {};
for (const nom in CLIPS) {
  const c = CLIPS[nom], commun = { duree: c.duree, boucle: c.boucle, libre: c.duo ? 0.3 : 0.45, vrai: true };
  VRAIS[nom] = { ...commun, entrer: (k) => entrer(c, false, k), poser(P, u, t, f, k) { jouer(c, false, P, u, t, f, k); } };
  VRAIS[nom + '_haut'] = { ...commun, entrer: (k) => entrer(c, true, k), poser(P, u, t, f, k) { jouer(c, true, P, u, t, f, k); } };
}
