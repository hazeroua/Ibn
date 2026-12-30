/**
 * Tapis noués : quatre dessins calculés nœud par nœud, petits motifs en miroir, jamais deux rangs pareils,
 * bandes de teinture inégales, usure jusqu'à la trame. Une seule image de 2048 x 1024 pour les quatre.
 */
import * as THREE from 'three';
import { creerHasard } from '../../coeur/hasard.js';
import { creerMatiere, MATIERES } from '../../coeur/matieres.js';
import { Mailleur } from './mailleur.js';

const L = 512, H = 1024, NB = 4;
const TRAME = [96, 84, 70];
/** fond, second, trait, clair, accent ; bordure */
const PALETTES = [
  { fond: [66, 33, 27], second: [38, 42, 52], trait: [28, 20, 17], clair: [140, 122, 92], accent: [112, 80, 42], bord: [36, 36, 44] },
  { fond: [36, 40, 50], second: [70, 36, 29], trait: [22, 20, 22], clair: [132, 116, 90], accent: [84, 72, 46], bord: [62, 33, 27] },
  { fond: [78, 58, 38], second: [52, 30, 24], trait: [30, 22, 18], clair: [146, 128, 98], accent: [50, 58, 50], bord: [44, 30, 25] },
  { fond: [50, 30, 25], second: [62, 50, 36], trait: [24, 18, 16], clair: [120, 104, 80], accent: [44, 50, 56], bord: [30, 28, 30] },
];

/** Petit motif tiré au sort puis replié en miroir : on dirait un signe tissé, jamais une figure géométrique nette. */
function motif(alea, l, h, plein) {
  const m = new Uint8Array(l * h), ml = Math.ceil(l / 2), mh = Math.ceil(h / 2);
  for (let j = 0; j < mh; j++) for (let i = 0; i < ml; i++) {
    const x = 1 - i / ml, y = 1 - j / mh, dedans = x * x + y * y < 0.95 - 0.25 * alea(), v = dedans ? (x + y < 0.35 ? 3 : alea() < plein ? 1 + Math.floor(alea() * 3.2) : x * x + y * y > 0.62 ? 4 : 0) : 0;
    for (const a of [i, l - 1 - i]) for (const b of [j, h - 1 - j]) m[b * l + a] = v;
  }
  return m;
}

let image = null;
function dessiner() {
  if (image) return image;
  const W = L * NB, d = new Uint8Array(W * H * 4), G = 128;
  for (let k = 0; k < NB; k++) {
    const r = creerHasard(1370 + k * 17), P = PALETTES[k], coul = [P.fond, P.trait, P.accent, P.clair, P.second], g = new Float32Array(G * G).map(() => r());
    const bruit = (x, y) => { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (i, j) => g[((j % G + G) % G) * G + ((i % G + G) % G)]; return (q(a, b) * (1 - u) + q(a + 1, b) * u) * (1 - v) + (q(a, b + 1) * (1 - u) + q(a + 1, b + 1) * u) * v; };
    const c = 3, ml = 17, mh = 21, motifs = Array.from({ length: 6 }, () => motif(r, ml, mh, 0.42)), semis = Array.from({ length: 5 }, () => motif(r, 7, 9, 0.5)), frise = Array.from({ length: 4 }, () => motif(r, 11, 13, 0.55));
    const B1 = 14, B2 = 62, B3 = 78;
    for (let y = 0; y < H; y++) {
      const bain = 0.86 + 0.26 * bruit(3.3, y / 34) + 0.1 * bruit(9.1, y / 7), glisse = (bruit(y / 60, 2.2) - 0.5) * 9;
      for (let x = 0; x < L; x++) {
        const xx = x + glisse + (bruit(x / 40, y / 40) - 0.5) * 5, yy = y + (bruit(x / 55 + 40, y / 70) - 0.5) * 9, bord = Math.min(xx, L - xx, yy, H - yy); let t = P.fond;
        if (bord < B1) t = bord > 9 && bord < 12 ? P.accent : P.trait;
        else if (bord < B2) { // frise : un signe après l'autre le long du bord
          const long = Math.min(yy, H - yy) < Math.min(xx, L - xx) ? xx : yy, i = Math.floor((bord - B1 - 4) / c), s = long / c, n = Math.floor(s / 15), j = Math.floor(s) - n * 15 - 1; t = P.bord;
          if (i >= 0 && i < 13 && j >= 0 && j < 11) { const v = frise[(n * 7 + k) % 4][i * 11 + j]; if (v) t = coul[v]; }
        } else if (bord < B3) { const w = (Math.floor((xx + yy) / 7) + Math.floor(bord / 4)) & 3; t = bord < B2 + 3 || bord > B3 - 3 ? P.trait : w === 0 ? P.clair : w === 2 ? P.second : P.accent; }
        else { // champ : grands signes en quinconce, semis entre eux
          const X = (xx - B3) / c, Y = (yy - B3) / c, j = Math.floor(Y / 27), dx = (j & 1) * 11.5, i = Math.floor((X + dx) / 23), a = Math.floor(X + dx - i * 23 - 3), b = Math.floor(Y - j * 27 - 3); let v = 0;
          if (a >= 0 && a < ml && b >= 0 && b < mh) v = motifs[(i * 5 + j * 3 + ((i * j) % 3) + 60) % 6][b * ml + a];
          if (!v) { const e = X + dx + 11.5, n = Math.floor(e / 23), a2 = Math.floor(e - n * 23 - 8), b2 = Math.floor(Y - j * 27 - 9 + 13); if (a2 >= 0 && a2 < 7 && b2 >= 0 && b2 < 9) v = semis[(n * 3 + j + 50) % 5][b2 * 7 + a2]; }
          if (v) t = coul[v];
        }
        // Usure : le milieu et le passage montrent la trame ; taches sombres ; nœuds irréguliers
        const u = bruit(x / 46 + 7, y / 46) * 0.55 + bruit(x / 13, y / 13) * 0.3 + bruit(x / 4, y / 4) * 0.25, use = Math.min(1, Math.max(0, (u - 0.56) * 3.2)) * 0.75, tache = 1 - 0.45 * Math.min(1, Math.max(0, (bruit(x / 70 + 20, y / 90 + 9) - 0.62) * 5)), f = bain * tache * (0.82 + 0.36 * r()), o = (y * W + k * L + x) * 4;
        for (let q = 0; q < 3; q++) d[o + q] = Math.min(255, (t[q] * (1 - use) + TRAME[q] * use) * f); d[o + 3] = 255;
      }
    }
  }
  image = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); image.colorSpace = THREE.SRGBColorSpace; image.magFilter = THREE.LinearFilter; image.minFilter = THREE.LinearMipmapLinearFilter; image.generateMipmaps = true; image.anisotropy = 8; image.channel = 1; image.needsUpdate = true;
  return image;
}

/** Tapis à poser les uns sur les autres. */
export class Tapis {
  constructor() { this.M = new Mailleur().matiere(MATIERES.tapis); this.u2 = []; }
  /**
   * Centre (x, z), hauteur y, largeur l, longueur p, angle, dessin 0..3. plis : hauteur des vagues.
   * coin : [côté x, côté z, longueur] un coin retourné, envers visible · faux : [place 0 à 1, hauteur] un pli que personne n'a tiré.
   * chute : longueur qui pend devant (côté -z) en passant le bord de l'estrade, de `haut` mètres.
   */
  poser(x, y, z, l, p, angle, dessin, { plis = 0.012, chute = 0, haut = 0, clair = 1, coin = null, faux = null } = {}) {
    const repli = (X, Z) => (coin ? Math.max(0, coin[2] - (l / 2 - X * coin[0]) - (p / 2 - Z * coin[1])) : 0);
    const nu = 30, nv = Math.max(24, Math.round(p * 9)), g = x * 3.1 + z * 1.7;
    this.M.poser(x, y, z, angle);
    this.M.nappe(nu, nv, (u, v) => {
      const X = (u - 0.5) * l * (1 + 0.012 * Math.sin(v * 9 + g)), s = v * p, bord = Math.min(u * l, (1 - u) * l, s, p - s), e = Math.min(1, bord / 0.014);
      const vague = Math.max(0, Math.sin(X * 2.1 + s * 1.3 + g) * Math.sin(s * 2.7 - X * 0.7 + g * 2)) ** 2 * plis + Math.max(0, Math.sin(g + s * 5.3 + X * 1.1)) ** 14 * plis * 1.4;
      let Y = 0.011 * e + vague * e, Z = -p / 2 + s + 0.02 * Math.sin(X * 2.3 + g);
      if (chute && s < chute) { const q = chute - s, r = 0.04, t = Math.min(q, r * 1.57); Z = -p / 2 + chute - r * Math.sin(t / r) - 0.012 * (1 - Math.cos(X * 13 + g)) * Math.min(1, q * 5); Y = 0.011 - r * (1 - Math.cos(t / r)) - Math.max(0, q - r * 1.57); if (Y < -haut) { Z -= -haut - Y; Y = -haut + 0.006 * e; } }
      if (faux) Y += faux[1] * Math.exp(-(((s - faux[0] * p - 0.22 * X) / 0.12) ** 2)) * (0.6 + 0.4 * Math.sin(X * 2.6 + g)) * e;
      const d = repli(X, Z); if (d > 0) return [X - coin[0] * d, Y + 0.012 + 0.05 * Math.exp(-d * 5) * Math.min(1, d * 12), Z - coin[1] * d];
      return [X, Y, Z];
    }, coin ? (x, y, z, u, v) => (repli((u - 0.5) * l, -p / 2 + v * p) > 0.01 ? [clair * 0.42, clair * 0.38, clair * 0.34] : [clair, clair, clair]) : [clair, clair, clair], { envers: true, uv: [l, p] });
    this.M.fin();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) this.u2.push((dessin + 0.004 + (i / nu) * 0.992) / NB, j / nv);
    return this;
  }
  maille() {
    const g = this.M.geometrie(); g.setAttribute('uv1', new THREE.BufferAttribute(new Float32Array(this.u2), 2));
    const m = new THREE.Mesh(g, creerMatiere({ uv: true, map: dessiner() })); m.receiveShadow = true; m.castShadow = false; m.name = 'tapis'; return m;
  }
}
