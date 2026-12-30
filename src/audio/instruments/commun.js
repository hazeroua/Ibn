/**
 * Outils communs aux instruments : corps résonants, dérives lentes, trajectoires de hauteur.
 *
 * Une « note » reçue par un instrument :
 *   { t, d, hz, v, de?, gl?, x?, tr?, vib?, lie?, voy? }
 *   t, d : début et durée en secondes · hz : hauteur · v : force 0..1
 *   de, gl : hauteur de départ et durée d'un glissé · x : note étouffée · tr : trémolo (coups par seconde)
 *   vib : ampleur du vibrato (0..1) · lie : jouée dans le même souffle, le même coup d'archet que la précédente
 */
import { hasard } from '../dsp.js';

export const TAU = Math.PI * 2;
export const borner = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lisser = (x) => { const k = borner(x, 0, 1); return k * k * (3 - 2 * k); };
export const centieme = (c) => Math.pow(2, c / 1200);

/** Tirage à peu près gaussien, d'écart type 1, jamais au-delà de 3,5. */
export const gauss = (al) => (al() + al() + al() + al() - 2) * 1.732;

/**
 * Bruit lent d'écart type 1, appelé une fois par bloc : souffle, main, menton.
 * @param {number} k rappel vers zéro par bloc (0..1) : petit = lent
 */
export function derive(al, k) {
  let y = 0, z = 0; const force = Math.sqrt((2 - k) / k) * 1.45;
  return () => { y += k * (gauss(al) - y); z += k * (y * force - z); return z; };
}

/**
 * Corps d'instrument : modes propres en parallèle [fréquence, facteur de qualité, gain].
 * Chaque mode est un résonateur à deux pôles, de gain unité à la résonance.
 */
export function corps(entree, sr, modes, direct = 0.4, aigus = 6500) {
  const n = entree.length, s = new Float32Array(n);
  for (const [f, q, g] of modes) {
    if (f > sr * 0.45) continue;
    const w = TAU * f / sr, r = Math.exp(-w / (2 * q)), a1 = 2 * r * Math.cos(w), a2 = -r * r, b = (1 - r * r) * 0.5 * g;
    let y1 = 0, y2 = 0, x1 = 0, x2 = 0;
    for (let i = 0; i < n; i++) { const x = entree[i], y = b * (x - x2) + a1 * y1 + a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; s[i] += y; }
  }
  const k = 1 - Math.exp(-TAU * aigus / sr); let l = 0;
  for (let i = 0; i < n; i++) { l += k * (entree[i] - l); s[i] += direct * l; }
  return s;
}

/** Nombre d'échantillons à rendre pour une suite de notes, queue comprise. */
export const longueur = (notes, sr, queue) => Math.ceil((notes.reduce((m, x) => Math.max(m, x.t + x.d), 0) + queue) * sr);

/** Bruit bref et filtré, posé dans `s` : choc du plectre, du doigt, de la main. */
export function choc(s, sr, t, d, gain, bas, haut, graine) {
  const al = hasard(graine), o = Math.max(0, Math.floor(t * sr)), n = Math.min(s.length - o, Math.floor(d * sr));
  const kb = 1 - Math.exp(-TAU * bas / sr), kh = 1 - Math.exp(-TAU * haut / sr); let a = 0, b = 0;
  for (let i = 0; i < n; i++) {
    a += kb * (al() * 2 - 1 - a); b += kh * (a - b);
    const u = i / n; s[o + i] += (a - b) * gain * Math.min(1, i / (sr * 0.0006)) * (1 - u) * (1 - u);
  }
}

/** Éteint les derniers instants d'un rendu, et ôte toute composante continue. */
export function finir(s, sr, gain = 1, coupe = 35) {
  const k = 1 - Math.exp(-TAU * coupe / sr), m = Math.min(s.length, Math.floor(sr * 0.12)); let b = 0;
  for (let i = 0; i < s.length; i++) { b += k * (s[i] - b); s[i] = (s[i] - b) * gain; }
  for (let i = 0; i < m; i++) s[s.length - 1 - i] *= i / m;
  return s;
}

/** Notes jouées dans un même geste (souffle, archet) : regroupe les notes liées. */
export function gestes(notes) {
  const g = [];
  for (const x of [...notes].sort((a, b) => a.t - b.t)) { if (x.lie && g.length) g[g.length - 1].push(x); else g.push([x]); }
  return g;
}
