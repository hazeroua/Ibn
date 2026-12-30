// Visages d'enfants. Un enfant n'est pas un adulte en petit : le crâne est presque fini, le bas du visage ne l'est pas.
// Grands yeux, front haut et bombé, joues pleines, nez court sans arête, petit menton rentré.
import { adoucir } from './maths.js';

const g = (x, y, rx, ry) => Math.exp(-((x / rx) ** 2) - (y / ry) ** 2);
/** Part d'enfance d'après la taille : 1 vers cinq ans, 0,35 vers quatorze ans, 0 chez l'adulte. */
export const enfance = (taille) => (taille >= 1.6 ? 0 : Math.min(1, 0.35 + Math.max(0, 1.5 - taille) * 1.55));
/** Grosseur de la tête d'un petit corps : à six ans, elle a déjà presque sa taille d'adulte. */
export const teteEnfant = (taille) => 1.03 * (taille / 1.75) ** -0.6;

/**
 * Rajeunit un visage sur place. p : sommets ; canon : les mêmes sur le visage de référence ; yeux : [{ c, r }] ; k : part d'enfance.
 * Tout est mesuré sur la référence : les couleurs, les cils et la barbe suivent sans rien savoir d'ici.
 */
export function rajeunir(p, canon, yeux, k) {
  const loupe = 0.29 * k;
  for (let i = 0; i < p.length; i += 3) {
    const x = canon[i], y = canon[i + 1], z = canon[i + 2], a = Math.abs(x), s = Math.sign(x), f = adoucir(0.02, 0.05, z);
    // L'œil grandit d'un bloc, paupières comprises, autour de son centre
    const e = yeux[x > 0 === yeux[0].c[0] > 0 ? 0 : 1], w = loupe * adoucir(0.036, 0.019, Math.hypot(a - 0.0298, y - 1.642, z - 0.078));
    if (w > 0) for (let q = 0; q < 3; q++) p[i + q] += (p[i + q] - e.c[q]) * w;
    // Le bas du visage remonte : nez, bouche et menton se serrent sous les yeux ; le cou rattrape
    p[i + 1] += k * (0.0105 * adoucir(1.634, 1.588, y) + 0.006 * adoucir(1.565, 1.545, y)) * (y < 1.535 ? adoucir(1.46, 1.535, y) : 1) * adoucir(-0.05, 0.03, z);
    // Nez : court, sans arête, le bout rond et un peu levé
    const nez = g(a, y - 1.606, 0.013, 0.016) * (z > 0.092 ? 1 : 0.25), arete = g(a, y - 1.632, 0.0095, 0.015) * (z > 0.085 ? 1 : 0);
    p[i + 2] -= k * (0.0062 * nez + 0.0042 * arete); p[i + 1] += k * 0.0026 * nez; p[i] -= s * k * 0.0012 * g(a - 0.0125, y - 1.603, 0.006, 0.01) * f;
    // Menton petit et rentré, mâchoire fine
    p[i + 2] -= k * 0.0055 * g(a, y - 1.54, 0.03, 0.018) * f;
    p[i] -= s * k * (0.0052 * g(a - 0.054, y - 1.548, 0.022, 0.024) + 0.0035 * g(a - 0.02, y - 1.541, 0.014, 0.014) * f);
    // Joues pleines, plus basses que les pommettes d'un adulte ; pommettes effacées
    const joue = k * g(a - 0.05, y - 1.587, 0.024, 0.027) * adoucir(0.0, 0.04, z); p[i] += s * 0.0046 * joue; p[i + 2] += 0.0044 * joue;
    p[i] -= s * k * 0.0025 * g(a - 0.06, y - 1.622, 0.014, 0.012) * adoucir(0, 0.03, z);
    // Front haut et bombé, arcades lisses, crâne large en haut
    p[i + 2] += k * (0.0072 * g(a, y - 1.698, 0.058, 0.026) - 0.0026 * g(a - 0.024, y - 1.664, 0.028, 0.007)) * f;
    p[i + 1] += k * 0.0055 * adoucir(1.675, 1.75, y);
    p[i] += s * k * 0.0045 * adoucir(0.02, 0.06, a) * g(0, y - 1.705, 1, 0.034);
    // Bouche petite
    const bouche = k * f * g(a - 0.02, y - 1.575, 0.014, 0.009); p[i] -= s * 0.003 * bouche; p[i + 1] += k * f * 0.0052 * g(a - 0.027, y - 1.573, 0.011, 0.01); // coins à peine relevés : un visage au repos
    p[i + 2] += k * f * (0.0036 * g(a - 0.031, y - 1.567, 0.011, 0.013) + 0.0028 * g(a, y - 1.559, 0.02, 0.006)); // les plis du coin et du menton s'effacent
    // Les lèvres rentrent, celle du bas surtout : en avant, elles faisaient une moue
    p[i + 2] -= k * f * (0.0036 * g(a, y - 1.576, 0.024, 0.012) + 0.0022 * g(a, y - 1.567, 0.017, 0.006));
  }
  for (const e of yeux) e.r *= 1 + loupe;
  return 1 + loupe; // les paupières ont plus de chemin à faire pour se fermer
}
