/**
 * Couverture du sol : dit à la prairie (coeur/prairie.js), pour chaque point, ce qui y pousse et comment.
 * L'herbe suit l'eau, la pente, l'usage du champ et l'usure : jamais un tapis d'un bord à l'autre.
 */
import * as THREE from 'three';
import { bruit, lisse, borner } from '../coeur/hasard.js';
import { LIEUX, interieur, distanceLac, distanceSebkha, poidsDunes } from '../coeur/relief.js';
import { CHAUME, LABOUR, JACHERE, OLIVAIE, JARDIN, parcelle, distanceOued, distanceSente, affleurement } from '../coeur/terroir.js';
import { teinterSol } from '../coeur/sol.js';

const nor = new THREE.Vector3(), coul = [0, 0, 0, 0], poids = [0, 0, 0, 0];

/** usure(x, z) : 0 jamais foulé, 1 poli par les pieds. libre(x, z) : faux là où rien ne pousse (bâtiments, aires). */
export function creerCouvert({ terrain, libre, usure }) {
  const { hauteur, distancePiste } = terrain, village = LIEUX.village, oasis = LIEUX.oasis;
  /** Distance à la piste, lissée entre les points de sa grille (3,9 m). */
  const versPiste = (x, z) => {
    const p = 4000 / 1024, u = (x + 2000) / p, v = (z + 2000) / p, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, d = (m, n) => distancePiste(m * p - 2000, n * p - 2000);
    return (d(i, j) * (1 - a) + d(i + 1, j) * a) * (1 - b) + (d(i, j + 1) * (1 - a) + d(i + 1, j + 1) * a) * b;
  };
  return function lire(x, z, s) {
    const y = hauteur(x, z);
    s[0] = y; s[1] = s[2] = 0; s[3] = 0.7; s[7] = 0;
    terrain.normale(x, z, nor);
    const pente = Math.sqrt(1 - nor.y * nor.y) / nor.y;
    teinterSol(x, z, y, pente, coul, poids, 0);
    s[4] = coul[0] / 255; s[5] = coul[1] / 255; s[6] = coul[2] / 255;
    const it = interieur(x, z), se = distanceSebkha(x, z);
    if (y < 0.4 || it < 22 || se < 1.05 || nor.y < 0.72 || !libre(x, z)) return;
    const dp = versPiste(x, z), du = poidsDunes(x, z), lac = distanceLac(x, z), od = distanceOued(x, z);
    const verdure = lisse(95, 70, Math.hypot(x - oasis.x, z - oasis.z) + bruit(x / 9, z / 9) * 24);
    if (du > 0.35 && verdure < 0.05) return;
    const { p, bord } = parcelle(x, z), type = p.type, champ = verdure < 0.1 && du < 0.1 && bord > 1.1 && od > 6;
    const sente = Math.abs(distanceSente(x, z)), roche = affleurement(x, z);
    // L'eau reverdit : bords du lac, des oueds, creux ; le reste est sec en septembre
    const vert = Math.max(verdure, lisse(130, 35, lac), od > 0 ? lisse(16, 2, od) * 0.9 : 0, it < 420 ? 0.42 : 0, 0.16 + 0.5 * lisse(-0.1, 0.5, bruit(x / 47, z / 47 + 90) + 0.5 * bruit(x / 11, z / 11 + 40)));
    const large = bruit(x / 29 + 9, z / 29), moyen = bruit(x / 7.5, z / 7.5 + 20), fin = bruit(x / 2.3 + 4, z / 2.3), plaque = moyen * 0.55 + large * 0.42 + fin * 0.24;
    let part = 0.84 + plaque * 0.85, haut = 0.27 + 0.16 * lisse(-0.2, 0.6, large) + 0.10 * moyen, sec = 1 - vert * 0.85 + fin * 0.12;
    if (champ && type === CHAUME) { part = 0.86 - lisse(0.35, 0.6, bruit(x / 14, z / 14 + 5)) * 0.7; haut = 0.15 + 0.05 * moyen; sec = p.angle / Math.PI; s[7] = 0.5; }
    else if (champ && type === LABOUR) { part = 0.05 + 0.10 * lisse(0.2, 0.6, plaque); haut = 0.13; }
    else if (champ && type === JARDIN) { part = 0.26 + 0.2 * moyen; haut = 0.12; sec = 0.15; }
    else if (type === OLIVAIE && bord > 1.1) { part = 0.66 + plaque * 0.9; haut *= 0.78; }
    else if (type === JACHERE) { part += 0.12; haut *= 1.25; }
    if (bord < 1.6 && type !== 0) { part = Math.max(part, 0.62 + 0.3 * moyen); haut = Math.max(haut, 0.34 + 0.12 * fin); if (s[7] > 0) { s[7] = 0; sec = 0.8; } }
    haut *= 1 + (s[7] ? 0 : vert * 0.5); part *= 1 - roche * 0.55;
    if (od < 0.5) { part = 0.08 + 0.1 * fin; haut = 0.2; } // le lit reste de cailloux
    // Pieds, sabots, roues : la terre paraît d'abord, puis l'herbe reste rase
    const use = borner(usure(x, z), 0, 1), k = lisse(-1.3, 0.5, dp + fin * 0.8 + moyen * 0.5) * lisse(0.25, 1.15, sente + fin * 0.25) * (1 - lisse(0.45, 1, use) * 0.9);
    part *= 0.14 + 0.86 * k; haut *= 0.42 + 0.58 * lisse(-0.5, 3, dp + moyen) * (1 - use * 0.6);
    const v = Math.hypot(x - village.x, z - village.z), t = Math.hypot(x, z);
    part *= lisse(38, 66, v) * 0.94 + 0.06;
    if (t < 240) { part *= 0.45 + 0.55 * lisse(205, 240, t); haut *= 0.8; }
    part *= lisse(22, 46, it) * lisse(1.05, 1.3, se) * lisse(0.72, 0.86, nor.y) * (1 - lisse(0.05, 0.35, du) * (1 - verdure));
    s[1] = borner(part, 0, 1); s[2] = borner(haut, 0.05, 0.75); s[3] = borner(sec, 0, 1);
  };
}
