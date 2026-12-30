/**
 * Ce qui pousse au sol, selon le terroir : haies, colonies de chardons, lits d'oued, bancs de roche, chaumes en rangs,
 * planches de légumes, herbes par plaques. Rien n'est semé au hasard d'un bout à l'autre : chaque plante a sa raison.
 */
import * as THREE from 'three';
import { bruit, fbm, hacher, lisse } from '../coeur/hasard.js';
import { LIEUX, interieur, distanceLac, distanceSebkha, poidsDunes, poidsMassifs, profilDjebel } from '../coeur/relief.js';
import { CHAUME, LABOUR, JACHERE, OLIVAIE, JARDIN, FRICHE, HAIE, TALUS, parcelle, lesLimites, distanceOued, distanceSente, affleurement } from '../coeur/terroir.js';
import { teinterSol } from '../coeur/sol.js';

const nor = new THREE.Vector3(), coul = [0, 0, 0, 0], poids = [0, 0, 0, 0];
const enLin = (v) => Math.pow(v / 255, 2.2);
export const COTE_BUISSONS = 40, COTE_HERBES = 12;

/** Haies et talus rangés par case de 40 m : [x, z, angle, genre, tirage] tous les 1,2 m. */
function rangerLimites() {
  const cases = new Map();
  for (const l of lesLimites()) {
    if (l.genre !== HAIE && l.genre !== TALUS) continue;
    const dx = l.x1 - l.x0, dz = l.z1 - l.z0, L = Math.hypot(dx, dz), n = Math.floor(L / 1.25), a = Math.atan2(-dz, dx);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = l.x0 + dx * t, z = l.z0 + dz * t, c = Math.floor(z / COTE_BUISSONS) * 4096 + Math.floor(x / COTE_BUISSONS);
      if (!cases.has(c)) cases.set(c, []);
      cases.get(c).push([x, z, a, l.genre, l.h]);
    }
  }
  return cases;
}

/** @param {object} o { terrain, interdit(x, z, part, marge) } */
export function creerSemis({ terrain, interdit }) {
  const { hauteur } = terrain, limites = rangerLimites();

  /** Pierres de bord, posées à la main le long du sentier du djebel. */
  const BORDURE = [];
  {
    const pts = terrain.PISTES.find((p) => p.id === 'montagne'), h = (() => { let k = 0; return () => hacher(k++, 281, 7) / 4294967296; })();
    for (let i = 24; i < pts.points.length - 1; i++) {
      const a = pts.points[i], b = pts.points[i + 1], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
      for (let k = 0; k < 6; k++) {
        const t = (k + h() * 0.7) / 6, c = k & 1 ? 1 : -1, e = pts.largeur + 1.1 + h() * 0.5;
        if (h() < 0.86) BORDURE.push({ x: a.x + dx * t - (dz / l) * e * c, z: a.z + dz * t + (dx / l) * e * c, e: 0.22 + h() * 0.22, a: h() * 6.283 });
      }
    }
  }

  /** Pierres groupées en banc : une grosse, des moyennes dans le même sens, une plante à l'abri. */
  function banc(x, z, h, s, taille) {
    const n = 2 + h() * 4 | 0;
    for (let i = 0; i < n; i++) {
      const t = (i - n / 2) * taille * 1.25 + h() * 0.8, X = x + 0.82 * t + (h() - 0.5) * taille, Z = z + 0.57 * t + (h() - 0.5) * taille, e = Math.min(0.42, taille * (i ? 0.35 + h() * 0.55 : 1)), g = 0.84 + h() * 0.24;
      if (interdit(X, Z, 0.95, 1.4)) continue;
      terrain.normale(X, Z, nor); s.planter('rocher', X, hauteur(X, Z) - e * (0.12 + h() * 0.18), Z, -0.6 + (h() - 0.5) * 0.5, e, g, g * 0.97, g * 0.93, nor, 0.6 + h() * 0.4);
    }
    if (h() < 0.7) { const X = x - 0.57 * taille * 1.1, Z = z + 0.82 * taille * 1.1; if (!interdit(X, Z, 0.95, 1.4)) s.planter(h() < 0.5 ? 'epineux' : 'buisson', X, hauteur(X, Z) - 0.05, Z, h() * 6.283, 0.6 + h() * 0.6, 1.0, 1, 0.8); }
  }
  /** Colonie : `n` plantes serrées au centre, éparses au bord, de tailles inégales. */
  function colonie(espece, x, z, rayon, n, h, s, taille, r, v, b, marge = 1) {
    for (let i = 0; i < n; i++) {
      const a = h() * 6.283, d = rayon * h() * Math.sqrt(h()), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d * 0.7, k = 0.86 + h() * 0.26;
      if (interdit(X, Z, 0.92, marge)) continue;
      const y = hauteur(X, Z); if (y < 0.12) continue;
      s.planter(espece, X, y - 0.02, Z, h() * 6.283, taille * (1.15 - 0.55 * d / rayon) * (0.75 + h() * 0.5), r * k, v * k, b * k);
    }
  }

  /** Une chose à voir par carré de 20 m, choisie selon l'endroit. */
  function composer(x, z, h, s) {
    if (interdit(x, z, 0.92, 1.6)) return;
    const y = hauteur(x, z), lac = distanceLac(x, z), du = poidsDunes(x, z), se = distanceSebkha(x, z), it = interieur(x, z), od = distanceOued(x, z), tir = h();
    if (se < 1.02) return;
    if (lac < 20 && lac > -7) { if (tir < 0.72) for (let q = 0; q < 14; q++) { const X = x + (h() - 0.5) * 11, Z = z + (h() - 0.5) * 11, Y = hauteur(X, Z), g = 0.8 + h() * 0.3; if (Y > -0.45 && Y < 0.9) s.planter('roseau', X, Y - 0.05, Z, h() * 6, 0.65 + h() * 0.65, g, g, g * 0.9); } return; }
    if (y < 0.15) return;
    const so = LIEUX.oasis.source, ds = Math.hypot(x - so.x, z - so.z);
    if (ds < 110) { if (tir < 0.8) colonie(tir < 0.3 ? 'laurier' : tir < 0.55 ? 'roseau' : 'buisson', x, z, 4, 4, h, s, 0.8, 0.9, 1, 0.9); return; }
    if (du > 0.4) { // le désert reste nu : un buisson sec tous les cinquante mètres, parfois un arbre mort de vent
      if (tir < 0.16) colonie('brindilles', x, z, 3, 3, h, s, 0.9, 0.62, 0.5, 0.36); else if (tir < 0.24) colonie('buisson', x, z, 3, 2, h, s, 0.6, 1.2, 1.0, 0.7);
      return;
    }
    if (od < 6) { // lit d'oued : lauriers-roses sur les berges, blocs roulés, bois mort échoué
      if (tir < 0.5) colonie('laurier', x, z, 6, 3 + h() * 3 | 0, h, s, 0.85, 0.95, 1, 0.95); else if (tir < 0.66) banc(x, z, h, s, 0.5 + h() * 0.7); else if (tir < 0.82) colonie('brindilles', x, z, 3, 3, h, s, 1.1, 0.5, 0.45, 0.38); else colonie('roseau', x, z, 3.5, 8, h, s, 0.8, 0.85, 0.85, 0.75);
      return;
    }
    if (it < 45) { if (tir < 0.4) banc(x, z, h, s, 0.5 + h() * h() * 0.5); else if (tir < 0.6) colonie('buisson', x, z, 4, 4, h, s, 0.6, 0.95, 1, 0.9); return; }
    const mont = Math.max(profilDjebel(x, z), poidsMassifs(x, z)), roche = affleurement(x, z);
    terrain.normale(x, z, nor);
    if (tir < roche * 1.1 + mont * 0.55 + (nor.y < 0.88 ? 0.3 : 0)) { banc(x, z, h, s, (mont > 0.1 ? 0.55 + h() * h() * 0.6 : 0.45 + h() * h() * 0.5)); return; }
    const { p, bord } = parcelle(x, z), t = p.type;
    if (t === CHAUME || t === LABOUR || t === JARDIN) { if (t !== JARDIN && tir > 0.93) banc(x, z, h, s, 0.5); return; }
    if (t === OLIVAIE) { if (tir < 0.14) colonie('fenouil', x, z, 3, 4, h, s, 0.75, 0.8, 0.8, 0.62); else if (tir < 0.30) colonie('epineux', x, z, 4, 3, h, s, 0.8, 1, 1, 1); else if (tir < 0.42) banc(x, z, h, s, 0.3 + h() * 0.3); else if (tir < 0.56) colonie('folle', x, z, 6, 12, h, s, 0.8, 1, 1, 1); return; }
    if (t === JACHERE) {
      if (tir < 0.42) colonie('chardon', x, z, 7, 9 + h() * 9 | 0, h, s, 0.95, 0.72, 0.62, 0.44); else if (tir > 0.86) { colonie('buisson', x, z, 4, 3, h, s, 0.7, 1.05, 1, 0.76); if (h() < 0.5) banc(x + 4, z + 2, h, s, 0.4 + h() * 0.4); } else if (tir < 0.6) colonie('fenouil', x, z, 5, 6, h, s, 0.85, 0.85, 0.85, 0.66); else if (tir < 0.76) colonie('epineux', x, z, 3, 2, h, s, 0.8, 1.1, 1, 0.75);
      return;
    }
    // Friche : garrigue par îlots, jamais deux îlots pareils ; entre eux, l'herbe et la terre
    const dense = fbm(x / 60, z / 60 + 50, 2) + (it < 420 ? 0.18 : 0);
    if (tir > 0.95 + dense * 0.6) { if (h() < 0.5) banc(x, z, h, s, 0.35 + h() * 0.4); return; }
    const v = h(), vert = it < 420 || lac < 140 || mont > 0.05;
    if (v < 0.34) { colonie('buisson', x, z, 5, 5 + h() * 7 | 0, h, s, 1.05, vert ? 0.86 : 1.1, 1, 0.78); if (h() < 0.4) colonie('alfa', x, z, 7, 5, h, s, 0.8, 0.52, 0.42, 0.2); }
    else if (v < 0.56) { colonie('epineux', x, z, 6, 5 + h() * 7 | 0, h, s, 1.15, 1.05, 1, 0.76); if (h() < 0.5) banc(x + 3, z - 2, h, s, 0.5 + h() * 0.4); }
    else if (v < 0.72) colonie('chardon', x, z, 6, 7 + h() * 8 | 0, h, s, 0.95, 0.72, 0.62, 0.44);
    else if (v < 0.82) colonie('fenouil', x, z, 5, 5 + h() * 5 | 0, h, s, 0.9, 0.85, 0.85, 0.66);
    else if (v < 0.91) colonie('brindilles', x, z, 4, 3, h, s, 1.1, 0.55, 0.48, 0.38);
    else banc(x, z, h, s, 0.5 + h() * h() * 1.3);
    if (bord < 0) return;
  }

  /** Le bord des pistes : ce que la charrue et les bêtes laissent, serré par endroits, absent à d'autres. */
  function lisiere(x0, z0, t, h, s) {
    for (let k = 0; k < 150; k++) {
      const x = x0 + h() * t, z = z0 + h() * t, tir = h(), v = h(), a = h() * 6.283, d = terrain.distancePiste(x, z);
      if (d < 0.5 || d > 6 || interdit(x, z, 0.92, 0.5) || bruit(x / 9 + 3, z / 9 + 60) + v * 0.5 < -0.05 + d * 0.06) continue;
      const y = hauteur(x, z), g = 0.88 + v * 0.24;
      if (tir < 0.30) s.planter('folle', x, y - 0.03, z, a, 0.5 + v * 0.5, g, g, g);
      else if (tir < 0.42) s.planter('chardon', x, y - 0.03, z, a, 0.5 + v * 0.55, g, g, g);
      else if (tir < 0.52) s.planter('fenouil', x, y - 0.02, z, a, 0.5 + v * 0.5, g, g, g);
      else if (tir < 0.66) s.planter('epineux', x, y - 0.06, z, a, 0.5 + v * 0.7, g, g, g);
      else if (tir < 0.74 && d > 1.4) s.planter('buisson', x, y - 0.05, z, a, 0.55 + v * 0.7, g, g, g);
      else if (tir < 0.92) s.planter('caillou', x, y - 0.03, z, a, 0.08 + v * v * 0.3, 1, 1, 1);
      else s.planter('brindilles', x, y, z, a, 0.7 + v * 0.5, 1, 1, 1);
    }
  }

  function semerBuissons(x0, z0, t, h, s) {
    lisiere(x0, z0, t, h, s);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) composer(x0 + (i + 0.12 + h() * 0.76) * t / 2, z0 + (j + 0.12 + h() * 0.76) * t / 2, h, s);
    const l = limites.get(Math.round(z0 / COTE_BUISSONS) * 4096 + Math.round(x0 / COTE_BUISSONS));
    if (l) for (const [x, z, a, genre, tirage] of l) {
      if (interdit(x, z, 0.95, 1.1) || distanceOued(x, z) < 1 || Math.abs(distanceSente(x, z)) < 1.3) { h(); continue; } // la sente a ouvert son passage
      const trou = bruit(x / 6 + tirage * 50, z / 6), g = 0.86 + h() * 0.28, X = x + (h() - 0.5) * 0.7, Z = z + (h() - 0.5) * 0.7, y = hauteur(X, Z);
      if (genre === HAIE) {
        if (trou > 0.46) continue;
        const v = h();
        if (v < 0.8) s.planter('epineux', X, y - 0.08, Z, a + (h() - 0.5) * 0.7, 0.75 + h() * 0.55 - trou * 0.25, g, g * 0.98, g * 0.76); else if (v < 0.9) s.planter('buisson', X, y - 0.05, Z, a, 0.9 + h() * 0.5, g, g, g * 0.8); else s.planter('fenouil', X, y, Z, a, 0.8 + h() * 0.4, 0.85, 0.85, 0.66);
      } else if (trou < 0.12) s.planter(h() < 0.45 ? 'chardon' : h() < 0.5 ? 'fenouil' : 'epineux', X, y - 0.03, Z, a, 0.55 + h() * 0.5, 0.78 * g, 0.72 * g, 0.5 * g);
    }
  }

  /** Herbes, chaumes, légumes et cailloux du premier plan. */
  function semerHerbes(x0, z0, t, h, s) {
    if (x0 < -650 && z0 > 850) for (const p of BORDURE) if (p.x >= x0 && p.z >= z0 && p.x < x0 + t && p.z < z0 + t) s.planter('caillou', p.x, hauteur(p.x, p.z) - p.e * 0.1, p.z, p.a, p.e, 1.1, 1.08, 1.04);
    for (let k = 0; k < 170; k++) {
      let x = x0 + h() * t, z = z0 + h() * t; const tir = h(), a = h() * 6.283, v = h();
      if (Math.hypot(x - LIEUX.village.x, z - LIEUX.village.z) < 60 && (tir < 0.86 || v < 0.3)) continue; // place piétinée : quelques brins au pied des murs
      const du = poidsDunes(x, z), oa = Math.hypot(x - LIEUX.oasis.x, z - LIEUX.oasis.z) + bruit(x / 9, z / 9) * 30, verdure = oa < 88;
      const { p, bord } = parcelle(x, z), type = p.type, od = distanceOued(x, z), champ = !verdure && du < 0.1 && bord > 1.1 && od > 6;
      if (champ && (type === CHAUME || type === JARDIN)) { // on se cale sur les rangs du nuanceur
        const c = Math.cos(p.angle), q = Math.sin(p.angle), pas = type === CHAUME ? 0.62 : 0.8, u = -q * x + c * z, w = c * x + q * z, U = Math.round(u / pas) * pas + (h() - 0.5) * 0.12;
        x = c * w - q * U; z = q * w + c * U;
        if (interdit(x, z, 0.3, 0.6 + h())) continue;
        const y = hauteur(x, z), g = 0.85 + h() * 0.3;
        if (type === CHAUME) { if (bruit(x / 14, z / 14 + 5) > 0.5 && v < 0.7) continue; s.planter('chaume', x, y - 0.02, z, -p.angle + (h() - 0.5) * 0.5, 0.75 + h() * 0.5, 0.66 * g, 0.50 * g, 0.26 * g); continue; }
        const planche = Math.floor(U / 3.2), l = ((U / 3.2) % 1 + 1) % 1, sorte = hacher(planche, p.id, 3) % 6;
        if (Math.abs(l - 0.5) < 0.14 || sorte === 0) continue;
        if (sorte < 3) s.planter('legume', x, y, z, a, 0.8 + h() * 0.7, 0.9 * g, g, 0.8 * g); else if (sorte === 3) s.planter('fenouil', x, y, z, a, 0.42 + h() * 0.15, 0.6 * g, 0.85 * g, 0.5 * g); else s.planter('herbe', x, y, z, a, 0.6 + h() * 0.35, 0.28 * g, 0.40 * g, 0.12 * g);
        continue;
      }
      if (interdit(x, z, 0.3, 0.35 + h())) continue;
      const y = hauteur(x, z);
      if (y < 0.55 || distanceSebkha(x, z) < 1.09) continue;
      terrain.normale(x, z, nor);
      if (du > 0.3 && !verdure) { if (tir < 0.03 && nor.y > 0.9) s.planter(v < 0.7 ? 'alfa' : 'brindilles', x, y, z, a, 0.4 + h() * 0.5, 0.62, 0.47, 0.24); else if (tir > 0.985) s.planter('caillou', x, y - 0.02, z, a, 0.04 + h() * 0.12, 0.95, 0.85, 0.72); continue; }
      const it = interieur(x, z);
      if (it < 26 || nor.y < 0.74) continue;
      const sente = Math.abs(distanceSente(x, z));
      if (sente < 0.45) { if (tir < 0.1) s.planter('caillou', x, y - 0.02, z, a, 0.03 + h() * 0.08, 0.95, 0.9, 0.84); continue; }
      const lit = od < 0.5, roche = affleurement(x, z);
      if (lit) { if (tir < 0.34) s.planter('caillou', x, y - 0.04, z, a, 0.08 + h() * h() * 0.42, 1.0, 0.97, 0.92); else if (tir > 0.93) s.planter('herbe', x, y, z, a, 0.6 + h() * 0.5, 0.40, 0.42, 0.16); continue; }
      if (champ && type === LABOUR) { if (tir < 0.2) s.planter('caillou', x, y - 0.03, z, a, 0.05 + h() * h() * 0.14, 0.62, 0.45, 0.33); else if (tir > 0.985) s.planter('chardon', x, y, z, a, 0.4 + h() * 0.3, 0.7, 0.68, 0.44); continue; }
      // Plaques d'herbe : serrées au milieu, rases au bord, terre nue entre elles
      const plaque = bruit(x / 7.5, z / 7.5 + 20) * 0.55 + bruit(x / 29 + 9, z / 29) * 0.42 + (type === JACHERE ? 0.2 : 0.12) - roche * 0.4 + (bord < 1.6 && type !== FRICHE ? 0.5 : 0) - 0.02;
      if (tir < 0.055 + roche * 0.2 || (plaque < -0.1 && tir < 0.12)) { s.planter('caillou', x, y - 0.03, z, a, 0.03 + h() * h() * (0.2 + roche * 0.5), 0.98, 0.92, 0.84); continue; }
      if (plaque < 0) { // entre les plaques, la terre n'est jamais propre : brins secs, tiges cassées, chardon rabougri
        const touffu = bruit(x / 3.1 + 7, z / 3.1); if (tir > 0.68 - touffu * 0.34) { const g = 0.75 + h() * 0.45, sec = h() < 0.6; s.planter(v < 0.4 ? 'herbe' : v < 0.6 ? 'folle' : v < 0.72 ? 'chaume' : v < 0.92 ? 'alfa' : 'caillou', x, y - 0.03, z, a, v >= 0.92 ? 0.06 + h() * 0.16 : 0.34 + h() * h() * 0.6, (sec ? 0.78 : 0.36) * g, (sec ? 0.62 : 0.37) * g, (sec ? 0.32 : 0.17) * g); }
        continue;
      }
      const pente = Math.sqrt(1 - nor.y * nor.y) / nor.y, plein = lisse(0, 0.32, plaque);
      teinterSol(x, z, y, pente, coul, poids, 0);
      const vert = verdure || distanceLac(x, z) < 110 || (od < 14 && od > 0) ? 0.75 : it < 420 ? 0.45 : 0.08 + 0.3 * lisse(0, 0.4, bruit(x / 47, z / 47 + 90));
      const j = 0.8 + h() * 0.36, r = (enLin(coul[0]) * 0.5 + (0.62 - 0.36 * vert) * 0.5) * j, g = (enLin(coul[1]) * 0.55 + (0.45 - 0.05 * vert) * 0.5) * j, b = (enLin(coul[2]) * 0.5 + (0.17 - 0.07 * vert) * 0.5) * j;
      const sorte = bruit(x / 21 + 60, z / 21 + 13) + (h() - 0.5) * 0.3, taille = (0.42 + 0.62 * plein) * (0.75 + h() * 0.5);
      // Septembre : presque plus rien ne fleurit, sauf là où l'eau reste
      const fleur = bruit(x / 6 + 60, z / 6) + bruit(x / 70, z / 70 + 11) * 0.6;
      if (vert > 0.4 && fleur > 0.78 && tir > 0.6) { const c = hacher(Math.floor(x / 9), Math.floor(z / 9), 5) % 4; s.planter(c ? 'marguerite' : 'coquelicot', x, y, z, a, 0.55 + h() * 0.5, c === 1 ? 0.95 : c === 2 ? 0.66 : 1, c === 1 ? 0.9 : c === 2 ? 0.5 : 0.8, c === 1 ? 0.8 : c === 2 ? 0.85 : 0.34); }
      else if (sorte > 0.2 && plein > 0.25 && v < 0.75) s.planter('folle', x, y - 0.03, z, a, taille * 0.95, r * 1.06, g, b * 0.95);
      else if (sorte < -0.32 && vert < 0.6 && v < 0.55) s.planter('alfa', x, y, z, a, 0.35 + h() * 0.55 * (0.4 + plein), r, g, b);
      else s.planter('herbe', x, y - 0.02, z, a, taille * (0.8 + v * 0.5), r, g, b);
    }
  }
  return { semerBuissons, semerHerbes };
}
