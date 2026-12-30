/**
 * Briques des sons du monde : bruit filtré, résonances amorties, semis de grains, voix.
 * Tout remplit des Float32Array ; `al` est un tirage reproductible (voir `dsp.js`).
 */
import { normaliser } from '../dsp.js';

export const TAU = Math.PI * 2;
export const vide = (sr, d) => new Float32Array(Math.floor(sr * d));
export const entre = (al, a, b) => a + al() * (b - a);
/** Tirage régulier à l'oreille, entre deux fréquences. */
export const hauteurEntre = (al, a, b) => a * Math.pow(b / a, al());

/**
 * Filtre à variable d'état, sur place. `f` : fréquence, ou fonction de l'avancement 0..1.
 * @param {'bas'|'bande'|'haut'} type la bande a un gain de 1 à sa fréquence
 */
export function filtrer(s, sr, type, f, q = 0.7) {
  const vif = typeof f === 'function', k = 1 / q; let a = 0, b = 0, g = 0, h = 0;
  const regler = (x) => { g = Math.tan(Math.PI * Math.min(x, sr * 0.45) / sr); h = 1 / (1 + g * (g + k)); };
  if (!vif) regler(f);
  for (let i = 0; i < s.length; i++) {
    if (vif && i % 16 === 0) regler(f(i / s.length));
    const v3 = s[i] - b, v1 = h * (a + g * v3), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b;
    s[i] = type === 'bas' ? v2 : type === 'bande' ? v1 * k : s[i] - k * v1 - v2;
  }
  return s;
}

/** Bruit blanc de `d` secondes. */
export function souffle(sr, d, al) { const s = vide(sr, d); for (let i = 0; i < s.length; i++) s[i] = al() * 2 - 1; return s; }
/** Multiplie par une enveloppe fonction du temps en secondes. */
export function modeler(s, sr, fn) { for (let i = 0; i < s.length; i++) s[i] *= fn(i / sr); return s; }
/** Naissance en `a` secondes, extinction de constante `c`. */
export const chute = (a, c) => (t) => (t < a ? t / a : Math.exp(-(t - a) / c));
/** Cloche entre 0 et `d`, plus ou moins pointue. */
export const cloche = (d, p = 1) => (t) => (t >= d ? 0 : Math.pow(Math.sin(Math.PI * t / d), p));

export function ajouter(dst, src, sr, t = 0, g = 1) { const o = Math.floor(t * sr), n = Math.min(src.length, dst.length - o); for (let i = Math.max(0, -o); i < n; i++) dst[o + i] += src[i] * g; return dst; }

/** Une résonance frappée : fréquence, durée, force ; `glisse` abaisse la note au fil du choc. */
export function frapper(s, sr, t, f, tau, g, glisse = 0, attaque = 0.0004) {
  const o = Math.floor(t * sr), n = Math.min(s.length - o, Math.floor(tau * 7 * sr)); let ph = 0;
  for (let i = 0; i < n; i++) { const u = i / sr; ph += TAU * f * (1 + glisse * Math.exp(-u / (tau * 0.5))) / sr; s[o + i] += Math.sin(ph) * g * Math.min(1, u / attaque) * Math.exp(-u / tau); }
}

/**
 * Semis de grains : graviers, brindilles, cristaux. Chacun est un petit choc à sa hauteur.
 * @param {object} o n nombre · t départ · d étalement · p tassement vers le début · f [grave, aigu] · tau [court, long] en s · g force
 */
export function semer(s, sr, al, { n, t = 0, d, p = 1, f, tau, g }) {
  for (let k = 0; k < n; k++) { const x = al(); frapper(s, sr, t + d * Math.pow(al(), p), hauteurEntre(al, f[0], f[1]), hauteurEntre(al, tau[0], tau[1]), g * (0.15 + 0.85 * x * x * x), 0, 0.0002); }
  return s;
}

/** Dernière main : crête, et extrémités sans claquement. */
export function finir(s, sr, crete = 0.8, bout = 0.02) {
  let m = 0; for (let i = 0; i < s.length; i++) m += s[i]; m /= s.length; for (let i = 0; i < s.length; i++) s[i] -= m;
  const a = Math.min(24, s.length), b = Math.min(s.length, Math.floor(bout * sr));
  for (let i = 0; i < a; i++) s[i] *= i / a; for (let i = 0; i < b; i++) s[s.length - 1 - i] *= i / b;
  return normaliser(s, crete);
}

const VOYELLES = [[700, 1200, 2500], [480, 1750, 2500], [320, 820, 2300], [560, 980, 2450], [350, 2100, 2800], [620, 1500, 2500]];
/**
 * Une voix d'homme ou de femme qui parle sans mots : la gorge, puis une bouche qui passe de voyelle en voyelle.
 * @param {object} o f0 · d durée · debit syllabes par seconde · chant 0..1 (tient ses voyelles, monte) · ouvert (reste sur des voyelles ouvertes)
 */
export function parler(sr, al, { f0, d, debit = 5, chant = 0, ouvert = false }) {
  const n = Math.floor(sr * d), src = new Float32Array(n), nb = Math.max(2, Math.round(d * debit)), V = [], F = [], P = [];
  for (let k = 0; k <= nb; k++) { V.push(VOYELLES[ouvert ? [0, 3, 5][Math.floor(al() * 3)] : Math.floor(al() * 6)]); F.push(entre(al, 0.35, 1)); P.push(1 + (al() - 0.5) * (chant ? 0.3 : 0.18)); }
  let ph = al(), y = 0, tr = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n, x = u * nb, k = Math.min(nb - 1, x | 0), r = x - k, l = r * r * (3 - 2 * r), cons = Math.pow(Math.sin(Math.PI * Math.min(1, r * 1.02)), chant ? 0.35 : 0.7);
    tr += 0.002 * ((al() - 0.5) * 2 - tr);
    const f = f0 * (P[k] + (P[k + 1] - P[k]) * l) * (chant ? 1 + 0.28 * Math.sin(Math.PI * Math.min(1, u * 1.25)) + 0.012 * Math.sin(TAU * 5.3 * i / sr) : 1.1 - 0.22 * u) * (1 + tr * 0.5);
    ph += f / sr; if (ph >= 1) ph -= 1;
    const imp = ph < 0.62 ? Math.sin(Math.PI * ph / 0.62) ** 2 : 0, ferme = imp - y; y = imp;                      // la glotte : ouverture douce, fermeture nette
    src[i] = (ferme * 7 + (al() * 2 - 1) * (0.05 + 0.3 * Math.exp(-r * nb / d * 0.06 * 60) * (r < 0.12 ? 1 : 0))) * F[k] * cons * Math.min(1, u * 14, (1 - u) * 9);
  }
  const s = new Float32Array(n), lire = (h) => (u) => { const x = u * nb, k = Math.min(nb - 1, x | 0), r = x - k; return V[k][h] + (V[k + 1][h] - V[k][h]) * r * r * (3 - 2 * r); };
  [[0, 6, 1], [1, 9, 0.6], [2, 10, 0.25]].forEach(([h, q, g]) => ajouter(s, filtrer(src.slice(), sr, 'bande', lire(h), q), sr, 0, g));
  return s;
}
