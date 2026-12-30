/**
 * Hasard et bruit à graine : tout le monde généré est identique d'une partie à l'autre.
 */

/** Générateur pseudo-aléatoire (mulberry32). Renvoie une fonction () -> [0, 1[. */
export function creerHasard(graine = 1) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Entier de hachage stable pour une case (i, j) et une graine. */
export function hacher(i, j, graine = 0) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(graine, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

const TAILLE = 256;
const MASQUE = TAILLE - 1;
const valeurs = new Float32Array(TAILLE * TAILLE);
{
  const h = creerHasard(1332); // année de naissance d'Ibn Khaldoun
  for (let i = 0; i < valeurs.length; i++) valeurs[i] = h() * 2 - 1;
}

/** Bruit de valeur lissé, environ [-1, 1]. Rapide : quatre lectures de tableau. */
export function bruit(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z);
  let fx = x - xi, fz = z - zi;
  fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  fz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const x0 = xi & MASQUE, x1 = (xi + 1) & MASQUE;
  const z0 = (zi & MASQUE) * TAILLE, z1 = ((zi + 1) & MASQUE) * TAILLE;
  const a = valeurs[z0 + x0], b = valeurs[z0 + x1], c = valeurs[z1 + x0], d = valeurs[z1 + x1];
  const ab = a + (b - a) * fx;
  return ab + (c + (d - c) * fx - ab) * fz;
}

/** Bruit fractal, environ [-1, 1]. Les octaves sont tournées pour casser l'alignement. */
export function fbm(x, z, octaves = 3) {
  let s = 0, a = 0.55, n = 0;
  for (let o = 0; o < octaves; o++) {
    s += bruit(x, z) * a;
    n += a;
    a *= 0.5;
    const nx = x * 1.62 - z * 1.18 + 17.3;
    z = x * 1.18 + z * 1.62 - 9.7;
    x = nx;
  }
  return s / n;
}

/** Bruit de crêtes, [0, 1] : arêtes vives, pour les montagnes. */
export function cretes(x, z, octaves = 3) {
  let s = 0, a = 0.55, n = 0;
  for (let o = 0; o < octaves; o++) {
    const v = 1 - Math.abs(bruit(x, z)) * 1.6;
    s += (v < 0 ? 0 : v) * a;
    n += a;
    a *= 0.5;
    const nx = x * 1.62 - z * 1.18 + 5.1;
    z = x * 1.18 + z * 1.62 + 31.7;
    x = nx;
  }
  return s / n;
}

export const borner = (v, a, b) => (v < a ? a : v > b ? b : v);
export const melanger = (a, b, t) => a + (b - a) * t;
/** Transition douce de 0 (en a) à 1 (en b) ; accepte a > b. */
export function lisse(a, b, v) {
  const t = borner((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
/** Rapproche une valeur de sa cible, indépendamment du nombre d'images par seconde. */
export const amortir = (v, cible, force, dt) => cible + (v - cible) * Math.exp(-force * dt);
/** Différence d'angles ramenée dans [-PI, PI]. */
export function ecartAngle(de, vers) {
  let d = (vers - de) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
export const amortirAngle = (a, cible, force, dt) => a + ecartAngle(a, cible) * (1 - Math.exp(-force * dt));
