/**
 * Synthèse « hors ligne » : chaque fonction remplit un Float32Array.
 * Aucun WebAudio ici, donc tout est testable et reproductible.
 */

/** Petit générateur pseudo-aléatoire (mulberry32). */
export function hasard(graine = 1) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ramène la crête d'un signal à `crete`. */
export function normaliser(s, crete = 0.9) {
  let m = 0;
  for (let i = 0; i < s.length; i++) m = Math.max(m, Math.abs(s[i]));
  if (m > 0) { const k = crete / m; for (let i = 0; i < s.length; i++) s[i] *= k; }
  return s;
}

/** Adoucit les deux extrémités pour éviter tout claquement. */
export function adoucir(s, sr, debut = 0.001, fin = 0.03) {
  const a = Math.floor(debut * sr), b = Math.min(s.length, Math.floor(fin * sr));
  for (let i = 0; i < a; i++) s[i] *= i / a;
  for (let i = 0; i < b; i++) s[s.length - 1 - i] *= i / b;
  return s;
}

