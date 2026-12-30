/**
 * Ce qui vole sans se poser : hirondelles au ras des murs, goélands, vautours dans l'air chaud, chauves-souris au crépuscule.
 * Chaque volier a son ciel à lui, toujours au même endroit : on va vers lui, il ne naît pas devant nous. Un oiseau trop petit
 * pour être vu n'est pas dessiné ; quand son heure passe, le volier s'éloigne jusqu'à disparaître.
 */
import { amortir, creerHasard, hacher } from '../coeur/hasard.js';
import { CIEL, dansHeures, enSaison, VOLIERS } from './especes.js';

const CASE = 420, RAYON = 2, COTE = 2 * RAYON + 1, PAR = 24;
const BAT = { hirondelle: 34, martinet: 40, pipistrelle: 62, pigeon: 30, goeland: 13, vautour: 6, aigle: 8, crecerelle: 44 };

export function creerCielVivant(ctx, silhouettes, regard) {
  const h = creerHasard(77), voliers = [], cases = new Map(); let id = 0, tick = 0;
  function peupler(i, j) {
    const l = [], X = (i + 0.5) * CASE, Z = (j + 0.5) * CASE;
    for (let k = 0; k < 3; k++) {
      const r = creerHasard(hacher(i, j, 500 + k)), x = X + (r() - 0.5) * CASE * 0.8, z = Z + (r() - 0.5) * CASE * 0.8, table = CIEL[ctx.terrain.biome(x, z)]; if (!table) continue;
      for (const nom in table) {
        const V = VOLIERS[nom]; if (l.some((v) => v.nom === nom) || r() > table[nom] / 3 || !enSaison(V, ctx.temps.mois ?? 9)) continue;
        const n = V.n[0] + Math.floor(r() * (V.n[1] - V.n[0] + 1));
        l.push({ nom, V, i, j, x, z, x0: x, z0: z, sol: Math.max(0, ctx.terrain.hauteur(x, z)), n, a: r() * 6, sens: r() < 0.5 ? 1 : -1, ecart: 1, voix: r() * 15, oiseaux: Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0, a: r() * 6.283, b: r() * 6.283, r: 0.35 + r() * 0.65, k: 0.85 + r() * 0.3, cap: 0, roulis: 0, phase: r() * 6, bat: 1, ne: false })) });
      }
    }
    return l;
  }
  function parcourir(cx, cz) {
    const ci = Math.floor(cx / CASE), cj = Math.floor(cz / CASE); id = (id + 1) % (COTE * COTE);
    const i = ci + (id % COTE) - RAYON, j = cj + Math.floor(id / COTE) - RAYON, cle = (i + 512) * 1024 + j + 512;
    if (!cases.has(cle)) { const l = peupler(i, j); cases.set(cle, l); for (const v of l) voliers.push(v); }
    if (tick % 60 === 0) for (const [k, l] of cases) { const a = Math.floor(k / 1024) - 512, b = (k % 1024) - 512; if (Math.abs(a - ci) > RAYON + 1 || Math.abs(b - cj) > RAYON + 1) { for (const v of l) voliers.splice(voliers.indexOf(v), 1); cases.delete(k); } }
  }
  function voler(v, o, i, dt, t) {
    const V = v.V, H = V.haut[1] - V.haut[0], R = V.rayon * o.r * v.ecart, w = (V.vitesse * o.k) / Math.max(6, R); let x, y, z;
    if (V.mode === 'chasse') { // virevolte : deux tours qui se croisent, plongeons et remontées
      o.a += w * dt * v.sens * (i & 1 ? 1 : -1); o.b += dt * (0.7 + 0.5 * o.k);
      x = v.x + Math.sin(o.a) * R + Math.sin(o.b * 1.7 + i) * R * 0.32; z = v.z + Math.cos(o.a) * R * 0.8 + Math.cos(o.b * 1.3 + i * 2) * R * 0.32; y = v.sol + V.haut[0] + H * (0.5 + 0.5 * Math.sin(o.b * 0.9 + i * 1.9)) ** 1.6;
    } else if (V.mode === 'ronde') { // un vol serré qui tourne d'un bloc, une aile vers le sol
      const a = v.a * 1 + o.b * 0.09; x = v.x + Math.sin(a) * V.rayon * v.ecart + Math.sin(o.a * 3) * 4.5 * o.r; z = v.z + Math.cos(a) * V.rayon * v.ecart + Math.cos(o.a * 5) * 4.5 * o.r; y = v.sol + V.haut[0] + H * (0.5 + 0.4 * Math.sin(v.a * 0.31)) + Math.sin(o.a * 7) * 2.4;
    } else if (V.mode === 'guet') { // le faucon crécerelle : face au vent, sur place, puis il glisse plus loin
      const e = t * 0.09 + v.a, k = Math.floor(e), u = Math.min(1, (e - k) * 6), q = u * u * (3 - 2 * u), p = (n) => (hacher(n, i, 3) % 1000) / 500 - 1; x = v.x + V.rayon * v.ecart * (p(k - 1) + (p(k) - p(k - 1)) * q); z = v.z + V.rayon * v.ecart * (p(k + 40) + (p(k + 41) - p(k + 40)) * q); y = v.sol + V.haut[0] + H * 0.5 + Math.sin(t * 1.3) * 0.25;
    } else { o.a += w * dt * v.sens; x = v.x + Math.sin(o.a) * R + Math.sin(t * 0.05 + i) * 14; z = v.z + Math.cos(o.a) * R * 0.85; y = v.sol + V.haut[0] + H * o.r + Math.sin(t * 0.21 + i * 2) * 4; }
    if (!o.ne || dt <= 0) { o.ne = true; o.x = x; o.y = y; o.z = z; return 0; }
    const dx = x - o.x, dy = y - o.y, dz = z - o.z, d = Math.hypot(dx, dz); let cap = d > 0.004 ? Math.atan2(dx, dz) : o.cap, vire = cap - o.cap; vire -= 6.28318 * Math.round(vire / 6.28318);
    if (V.mode === 'guet' && d / dt < 1.2) { vire = 0; cap = o.cap; } o.cap += vire * Math.min(1, dt * 9);
    o.roulis = amortir(o.roulis, Math.max(-1.15, Math.min(1.15, (-vire / dt) * (V.mode === 'cercle' ? 1.9 : 0.42))), 5, dt); o.x = x; o.y = y; o.z = z; return Math.atan2(dy, Math.max(0.01, d));
  }
  return {
    voliers,
    maj(dt) {
      tick++; const c = ctx.camera.position, t = ctx.temps.ecoule, heure = ctx.temps.heure; for (let k = 0; k < (tick < 30 ? 4 : 1); k++) parcourir(c.x, c.z);
      for (let q = 0; q < voliers.length; q++) {
        const v = voliers[q], V = v.V, d = Math.hypot(v.x - c.x, v.z - c.z), dehors = dansHeures(heure, V.heures), E = silhouettes.lots[V.silhouette].e, vue = Math.min(620, E * 480);
        // Hors de ses heures, le volier est au loin ; à l'heure dite il revient en volant
        const but = dehors ? 0 : 900; v.fuite = v.fuite === undefined ? but : dehors ? Math.max(0, v.fuite - V.vitesse * dt) : Math.min(900, v.fuite + V.vitesse * dt); if (v.fuite >= 900) continue;
        v.x = v.x0 + v.fuite; v.z = v.z0 + v.fuite * 0.4; v.a += dt * (V.vitesse / V.rayon) * v.sens * (V.mode === 'guet' ? 0 : 1); if (d > vue + V.rayon * 2) continue; if (tick % 40 === q % 40) v.sol = Math.max(0, ctx.terrain.hauteur(v.x, v.z));
        if (V.voix && (v.voix -= dt) < 0) { v.voix = V.voix.chaque * (0.6 + h()); if (d < 170) ctx.son?.jouer('oiseau', { espece: V.voix.espece, distance: Math.hypot(d, V.haut[0]), volume: 0.8, pan: regard.cote(v.x, v.z, d), ambiant: true }); }
        for (let i = 0; i < v.n && i < PAR; i++) {
          const o = v.oiseaux[i], tang = voler(v, o, i, dt, t), e = Math.hypot(o.x - c.x, o.y - c.y, o.z - c.z);
          const plane = V.mode === 'cercle' ? (Math.sin(t * 0.33 * o.k + i * 2.1) > 0.82 ? 0.8 : 0.03) : V.mode === 'guet' ? 0.55 : V.silhouette === 'pipistrelle' ? 1 : Math.sin(t * 1.9 * o.k + i * 1.7) > -0.15 ? 0.75 : 0.08;
          o.bat = amortir(o.bat, plane, 6, dt); o.phase += dt * BAT[V.silhouette] * (0.8 + 0.3 * o.k); if (e < vue) silhouettes.poser(V.silhouette, o.x, o.y, o.z, o.cap, o.roulis, Math.max(-0.7, Math.min(0.7, tang)) * 0.8, o.phase, o.bat * 0.75, o.k);
        }
      }
    },
  };
}
