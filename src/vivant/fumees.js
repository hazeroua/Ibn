/**
 * Les fumées des toits disent l'heure : le four du pain s'allume avant l'aube puis refroidit, les cuisines suivent aux repas,
 * chaque maison à son moment. La nuit, plus rien ne monte. [P]
 * Les fumées elles-mêmes sont celles de monde/tunis.js : on ne règle ici que leur force.
 */
import { creerHasard } from '../coeur/hasard.js';
import { BOUFFEES as PAR_SOURCE } from '../monde/batiments/chantier.js';

const FOURS = 2; // les deux dernières sources sont les fours (monde/tunis.js)
/** Monte de a à b, tient, puis redescend de c à d. */
const plage = (h, a, b, c, d) => Math.max(0, Math.min(1, (h - a) / (b - a), (d - h) / (d - c)));

export function creerFumeesVille(ctx) {
  const toile = ctx.tunis?.groupe?.children.find((o) => o.geometry?.attributes?.depart), depart = toile?.geometry.attributes.depart, h = creerHasard(5150);
  if (!depart) return { maj() {} };
  const n = depart.count / PAR_SOURCE, sources = Array.from({ length: n }, (_, i) => ({ force: depart.getW(i * PAR_SOURCE), ecart: (h() - 0.5) * 1.3, midi: h() < 0.45 ? 1 : 0, k: -1 }));
  const vise = (s, i, H) => {
    if (i >= n - FOURS) { const e = i === n - 1 ? 0.4 : 0; return Math.max(plage(H, 3.6 + e, 4.6 + e, 8.4, 12), 0.7 * plage(H, 15.4 + e, 16.4 + e, 17.4, 19.6)); }
    const t = H - s.ecart; return Math.max(plage(t, 5, 5.7, 6.8, 8.4), s.midi * 0.6 * plage(t, 10.8, 11.5, 12, 13.2), plage(t, 16.8, 17.6, 18.9, 20.4));
  };
  let tic = 0, heure = ctx.temps.heure;
  return {
    sources,
    maj(dt) {
      const H = ctx.temps.heure, saut = Math.abs(H - heure) > 0.2; heure = H; if ((tic -= dt) > 0 && !saut) return; tic = 0.4;
      const mouille = 1 - 0.55 * ctx.meteo.pluie; let change = false;
      for (let i = 0; i < n; i++) {
        const s = sources[i], v = vise(s, i, H) * mouille; if (Math.abs(v - s.k) < 0.004 && (v > 0 || s.k === 0)) continue;
        s.k = v; change = true; for (let j = 0; j < PAR_SOURCE; j++) depart.setW(i * PAR_SOURCE + j, s.force * v);
      }
      if (change) depart.needsUpdate = true;
    },
  };
}
