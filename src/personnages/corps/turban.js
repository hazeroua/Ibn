// Turban : une longue étoffe fine, enroulée en bandes qui se croisent en biais, plissées dans leur longueur,
// de largeurs inégales, par-dessus une calotte fermée. Le bout est rentré sous un tour.
import { niveau, virer, eclat } from './batisseur.js';
import { RELIEFS } from './reliefs.js';
import { YT } from './crane.js';
import { neiger } from './vetements.js';
import { adoucir, hasard, mixer } from './maths.js';

const TAU = Math.PI * 2, OMBRE = '#120d11';

export function enrouler(b, c, detail) {
  const v = c.volume ?? 1, tres = detail > 2, sommet = 0.096 + 0.066 * v * (c.haut ?? 1), r = hasard(17 + Math.round(v * 40) + (tres ? 0 : (b.graine || 0) * 3)); // chacun noue le sien
  const bas = (a) => 0.052 + 0.016 * Math.cos(a) + 0.003 * Math.sin(a * 2 + 0.6);
  /** Point de la coiffe : angle a, montée u (0 au front, 1 au sommet), écart e vers l'extérieur. */
  const point = (a, u, e) => {
    const w = Math.max(0, Math.min(1, u)), R = Math.sqrt(Math.max(0, 1 - w ** 2.6)) * (1 + 0.15 * v * Math.sin(Math.min(1, w * 1.5) * Math.PI * 0.62)), t = (Math.PI / 2) * w ** 2.1, y0 = bas(a), k = Math.cos(t) * e;
    return [Math.sin(a) * (0.0845 * R + k), YT + y0 + (sommet - y0) * w + Math.min(0, u) * 0.09 + Math.sin(t) * e, -0.01 + Math.cos(a) * (0.1055 * R + k)];
  };
  // Calotte : elle ferme tout, jusqu'au sommet.
  const nc = niveau(detail, 8, 12, tres ? 40 : 18), mc = tres ? 12 : b.fin ? 5 : 4;
  b.tissu = { couche: RELIEFS.froisse, force: 0.5, ku: 3, kv: 1, long: true };
  b.grille(mc, nc, (i, j) => point((j / nc) * TAU, 0.02 + 0.98 * (i / mc), 0.001 + 0.007 * v * adoucir(0.7, 0.9, i / mc)), c.couleur, 'tete', { nuancer: (i, j, p, k) => eclat(k, 0.6 + 0.3 * adoucir(0.5, 0.9, i / mc)) });
  // Bandes, de bas en haut ; chacune penche à l'inverse de la précédente et monte sur elle d'un côté.
  const K = tres ? 9 : 6 + ((b.graine || 0) % 2), n = tres ? 54 : b.fin ? 34 : 26, m = tres ? 10 : b.fin ? 5 : 4; // un passant se contente de moins
  for (let k = 0; k < K; k++) {
    const t = k / (K - 1), u0 = mixer(0.075, 0.86, t ** 0.92), sens = k % 2 ? 1 : -1, pente = sens * mixer(0.11, 0.05, t) * (0.7 + 0.6 * r()), ph = 0.5 + (r() - 0.5) * 1.1, large = mixer(0.27, 0.2, t) * (0.8 + 0.45 * r()) * (7.6 / K) ** 0.5, e0 = 0.0035 + 0.0022 * ((k * 2) % 3), g1 = r() * 6, g2 = r() * 6, nb = 2.4 + 1.6 * r();
    b.tissu = { couche: RELIEFS.froisse, force: 0.55, ku: 5, kv: 0.35, long: true };
    b.grille(m, n, (i, j) => {
      const a = (j / n) * TAU, s = (2 * i) / m - 1, w = large * (0.82 + 0.2 * Math.sin(a * 2 + g1) + 0.1 * Math.sin(a * 5 + g2)), u = u0 + pente * Math.sin(a + ph) + (s * w) / 2;
      // Dos bombé, plis serrés qui glissent en long, bords repliés dessous.
      const dos = (1 - Math.abs(s) ** 2.6), pli = detail > 1 ? 0.0011 * Math.sin(s * nb * 3 + 1.2 * Math.sin(a * 2 + g1) + 0.7 * Math.sin(a * 5 + g2) + g2) + 0.0005 * Math.sin(s * nb * 8 + 2 * Math.sin(a * 3 + g2)) : 0;
      return point(a, u, e0 * v + 0.0068 * v * dos * (0.85 + 0.2 * Math.sin(a * 3 + g2)) - 0.0042 * Math.abs(s) ** 6 + pli * dos);
    }, c.couleur, 'tete', {
      nuancer(i, j, p, q) {
        const a = (j / n) * TAU, s = (2 * i) / m - 1, creux = detail > 1 ? 0.5 - 0.5 * Math.sin(s * nb * 3 + 1.2 * Math.sin(a * 2 + g1) + 0.7 * Math.sin(a * 5 + g2) + g2) : 0;
        virer(q, OMBRE, 0.66 * Math.abs(s) ** 5 + 0.2 * creux ** 2); eclat(q, 0.94 + 0.1 * Math.sin(k * 2.3 + 1) + 0.05 * Math.sin(a * 3 + g1)); virer(q, '#6e5a42', 0.1 + 0.1 * Math.sin(a * 2 + k)); // laine portée, un peu jaunie
        neiger(q, b.neige, adoucir(0.2, 0.75, u0) * (1 - Math.abs(s) ** 3) * 0.95, ...p);
      },
    });
  }
  // Le bout de l'étoffe, rentré en biais sous un tour, du côté gauche.
  const N = tres ? 18 : 7, M = tres ? 8 : 3;
  b.grille(N, M, (i, j) => { const t = i / N, s = (2 * j) / M - 1, a = 0.75 + 0.62 * t, u = 0.24 + 0.4 * t + s * 0.1; return point(a, u, (0.0105 + 0.0035 * (1 - s * s) + 0.0012 * Math.sin(s * 7 + t * 2)) * v * (1 - 1.5 * Math.abs(2 * t - 1) ** 4)); }, c.couleur, 'tete', { ferme: false, nuancer: (i, j, p, q) => virer(q, OMBRE, 0.4 * Math.abs((2 * j) / M - 1) ** 4 + 0.5 * Math.abs((2 * i) / N - 1) ** 8) });
  b.tissu = null;
}
