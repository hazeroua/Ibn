/**
 * Terrain de 4 × 4 km. Une grille de hauteurs unique (pas de 3,9 m) sert à la fois au
 * maillage lointain et à `hauteurBase(x, z)` ; `hauteur(x, z)` y ajoute le petit relief (sol_micro.js), que la nappe
 * (sol_nappe.js) affiche autour du joueur : les pieds touchent exactement le sol affiché.
 * Quatre niveaux de détail en arbre (250, 500, 1000, 2000 m), choisis selon l'écart au vrai relief et
 * raccordés par des jupes. La lumière vient d'une texture du relief, pas des triangles.
 */
import * as THREE from 'three';
import { DEMI, LIEUX, PISTES, hauteurHorizon, biome, interieur, distanceLac, poidsDunes } from '../coeur/relief.js';
import { REGION } from '../regions/region.js';
import { remplirRangees } from './terrain_fil.js';
import { teinterSol, creerMateriauSol } from '../coeur/sol.js';
import { ecrireTerroir } from '../coeur/terroir.js';
import { micro, usure } from './sol_micro.js';
import { enraciner } from './sol_micro_dehors.js';
import { enVille } from './sol_micro_ville.js';
import { creerMenus } from './sol_menus.js';
import { creerEmpreintes } from './sol_empreintes.js';
import { creerNappe } from './sol_nappe.js';
import { creerMateriauDehors, trouer } from './sol_dehors.js';
import { lesPierres } from './sol_pierres.js';
import { uniformesEau } from './sol_eau.js';

export { LIEUX, PISTES };

const CASES = 1024, N = CASES + 1, PAS = (2 * DEMI) / CASES;
const Q = 64; // cases par côté de morceau
const H = new Float32Array(N * N);
const P = new Float32Array(N * N).fill(12); // distance au bord de la piste la plus proche
const G = new Float32Array(N * N); // tangente de la pente

/** Hauteur du grand relief, en mètres, sans les creux et les bosses de détail. */
export function hauteurBase(x, z) {
  const fx = (x + DEMI) / PAS, fz = (z + DEMI) / PAS;
  if (!(fx >= 0 && fz >= 0 && fx < CASES && fz < CASES)) return hauteurHorizon(x, z);
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * N + i;
  const a = H[k], b = H[k + 1], c = H[k + N], d = H[k + N + 1];
  if (Math.abs(a - d) <= Math.abs(b - c)) {
    return u > v ? a + (b - a) * u + (d - b) * v : a + (d - c) * u + (c - a) * v;
  }
  return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}

/** Pente du grand relief (tangente), adoucie entre les points de la grille. */
export function pente(x, z) {
  const fx = (x + DEMI) / PAS, fz = (z + DEMI) / PAS; if (!(fx >= 0 && fz >= 0 && fx < CASES && fz < CASES)) return 0;
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * N + i, a = G[k] + (G[k + 1] - G[k]) * u, b = G[k + N] + (G[k + N + 1] - G[k + N]) * u; return a + (b - a) * v;
}

const D = { h: 0, nu: 0, eau: 0, aux: 0 };
/** Hauteur du sol affiché, petit relief compris : là où posent les pieds. */
export function hauteur(x, z) {
  const b = hauteurBase(x, z); return Math.abs(x) < DEMI && Math.abs(z) < DEMI ? b + micro(x, z, b, pente(x, z), D).h : b;
}

/** Le sol garde-t-il l'empreinte d'un pied ? 0 : pierre · 1 : sable ou boue. */
export function molle(x, z) {
  const b = hauteurBase(x, z), d = micro(x, z, b, pente(x, z), D), boue = d.eau > -0.03 && d.eau < 0.012 ? 0.7 : 0; if (d.eau > 0.012) return 0;
  return enVille(x, z) ? (d.nu > 0.3 ? Math.max(boue, d.nu * 0.7) : 0) : Math.min(1, Math.max(boue, 0.34 + 0.4 * d.nu, poidsDunes(x, z))) * (1 - d.aux);
}

/** Normale du sol, un peu lissée (différences sur 3 m) : celle du grand relief, pour que rien ne tremble en marchant. */
export function normale(x, z, cible = new THREE.Vector3()) {
  const e = 1.5;
  return cible.set(hauteurBase(x - e, z) - hauteurBase(x + e, z), 2 * e, hauteurBase(x, z - e) - hauteurBase(x, z + e)).normalize();
}

/** Distance au bord de la piste la plus proche (négative sur la piste, 12 au plus). */
export function distancePiste(x, z) {
  const i = Math.round((x + DEMI) / PAS), j = Math.round((z + DEMI) / PAS);
  return i < 0 || j < 0 || i > CASES || j > CASES ? 12 : P[j * N + i];
}

/** Niveau de l'eau libre à cet endroit, ou null. */
export function niveauEau(x, z) {
  const s = LIEUX.oasis.source;
  if (Math.hypot(x - s.x, z - s.z) < s.r + 6 && hauteur(x, z) < s.y) return s.y;
  const b = hauteurBase(x, z); if (b < 0) return interieur(x, z) < 12 || distanceLac(x, z) < 12 ? 0 : null;
  if (Math.abs(x) >= DEMI || Math.abs(z) >= DEMI) return null;
  micro(x, z, b, pente(x, z), D); return D.eau > 0.012 ? b + D.h + D.eau : null; // flaque
}

function tracerPistes() {
  const portee = 12;
  for (const piste of PISTES) {
    for (let s = 0; s < piste.points.length - 1; s++) {
      const a = piste.points[s], b = piste.points[s + 1], m = portee + piste.largeur;
      const i0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - m + DEMI) / PAS)), i1 = Math.min(CASES, Math.ceil((Math.max(a.x, b.x) + m + DEMI) / PAS));
      const j0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - m + DEMI) / PAS)), j1 = Math.min(CASES, Math.ceil((Math.max(a.z, b.z) + m + DEMI) / PAS));
      const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = i * PAS - DEMI, z = j * PAS - DEMI;
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2));
        const d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t) - piste.largeur;
        if (d < P[j * N + i]) P[j * N + i] = d;
      }
    }
  }
}

/** Remplit la grille : par bandes dans plusieurs fils ; une bande qui échoue se calcule ici. */
async function calculer(progres) {
  const B = 16, bandes = Array.from({ length: B }, (_, b) => [Math.floor(N * b / B), Math.floor(N * (b + 1) / B)]); let faites = 0;
  const ici = async ([j0, j1]) => { for (let j = j0; j < j1; j += 8) { const f = Math.min(j1, j + 8); remplirRangees(H.subarray(j * N, f * N), j, f, N, PAS); await new Promise((r) => setTimeout(r)); } };
  const fil = async () => {
    let w = null; try { w = new Worker(new URL('./terrain_fil.js?region=' + REGION, import.meta.url), { type: 'module' }); } catch { /* sans fil, on calcule ici */ }
    while (bandes.length) {
      const bande = bandes.shift(), [j0, j1] = bande;
      const h = w && await new Promise((ok) => { w.onmessage = ({ data }) => ok(data.H); w.onerror = () => ok(null); w.postMessage({ j0, j1, n: N, pas: PAS }); });
      if (h) H.set(h, j0 * N); else { w = null; await ici(bande); }
      progres?.(++faites / B);
    }
    w?.terminate();
  };
  await Promise.all(Array.from({ length: typeof Worker === 'undefined' ? 1 : 4 }, fil));
  tracerPistes();
  // Les pistes adoucissent les bosses sous les sabots
  const copie = H.slice();
  for (let j = 2; j < N - 2; j++) for (let i = 2; i < N - 2; i++) {
    const k = j * N + i, d = P[k];
    if (d > 5) continue;
    const x = i * PAS - DEMI, z = j * PAS - DEMI;
    if (x * x + z * z < 235 * 235) continue;
    let s = 0;
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) s += copie[k + b * N + a];
    H[k] += (s / 25 - H[k]) * Math.min(1, (5 - d) / 4);
  }
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    const g = i > 0 ? k - 1 : k, d = i < CASES ? k + 1 : k, n = j > 0 ? k - N : k, b = j < CASES ? k + N : k; G[k] = Math.hypot(H[g] - H[d], H[n] - H[b]) / (2 * PAS);
  }
}

/** Couleur et matière d'un point de la grille, pour la nappe. */
function teinter(i, j, couleur, matiere, o) {
  i = Math.max(0, Math.min(CASES, i)); j = Math.max(0, Math.min(CASES, j)); const x = i * PAS - DEMI, z = j * PAS - DEMI, k = j * N + i;
  teinterSol(x, z, H[k], G[k], couleur, matiere, o); matiere[o] = z > 780 && x < -560 && x > -1200 ? 255 : 0;
}

// ─────────────────────────────── Morceaux ───────────────────────────────

const SOMMETS = (Q + 1) * (Q + 1) + 4 * (Q + 1);

/** Construit un morceau rangée par rangée, pour étaler le calcul sur plusieurs images. */
class Morceau {
  constructor(niveau, i0, j0, materiau) {
    this.pas = 1 << niveau; // en cases de la grille
    this.i0 = i0; this.j0 = j0; this.rang = 0; this.pret = false;
    this.position = new Float32Array(SOMMETS * 3);
    this.normale = new Int8Array(SOMMETS * 4);
    this.couleur = new Uint8Array(SOMMETS * 4);
    this.matiere = new Uint8Array(SOMMETS * 4);
    this.materiau = materiau;
    this.maillage = null;
  }

  rangee(j) {
    const s = this.pas, gj = this.j0 + j * s;
    for (let i = 0; i <= Q; i++) {
      const gi = this.i0 + i * s, k = gj * N + gi, v = j * (Q + 1) + i;
      const x = gi * PAS - DEMI, z = gj * PAS - DEMI, h = H[k];
      this.position[v * 3] = x; this.position[v * 3 + 1] = h; this.position[v * 3 + 2] = z;
      const g = gi > 0 ? k - 1 : k, d = gi < CASES ? k + 1 : k, n = gj > 0 ? k - N : k, b = gj < CASES ? k + N : k;
      let nx = H[g] - H[d], nz = H[n] - H[b];
      const ny = 2 * PAS, l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= l; nz *= l;
      this.normale[v * 4] = nx * 127; this.normale[v * 4 + 1] = ny * l * 127; this.normale[v * 4 + 2] = nz * 127;
      const pente = Math.sqrt(nx * nx + nz * nz) / (ny * l);
      teinterSol(x, z, h, pente, this.couleur, this.matiere, v * 4);
      this.matiere[v * 4] = z > 780 && x < -560 && x > -1200 ? 255 : 0; // sentier du djebel
    }
  }

  /** Avance la construction ; renvoie true quand le maillage est prêt. */
  avancer(echeance) {
    while (this.rang <= Q) {
      this.rangee(this.rang++);
      if (performance.now() > echeance) return false;
    }
    this.finir();
    return true;
  }

  finir() {
    const L = Q + 1, idx = new Uint16Array((Q * Q + 4 * Q) * 6), p = this.position;
    let n = 0;
    for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) {
      const a = j * L + i, b = a + 1, c = a + L, d = c + 1;
      if (Math.abs(p[a * 3 + 1] - p[d * 3 + 1]) <= Math.abs(p[b * 3 + 1] - p[c * 3 + 1])) {
        idx[n++] = a; idx[n++] = c; idx[n++] = d; idx[n++] = a; idx[n++] = d; idx[n++] = b;
      } else {
        idx[n++] = a; idx[n++] = c; idx[n++] = b; idx[n++] = b; idx[n++] = c; idx[n++] = d;
      }
    }
    // Jupes : un rideau de même couleur masque les raccords entre niveaux de détail
    const creux = 1.5 + this.pas * 3.5;
    let v = L * L;
    const bords = [(t) => t, (t) => Q * L + Q - t, (t) => (Q - t) * L, (t) => t * L + Q];
    for (const bord of bords) {
      for (let t = 0; t <= Q; t++, v++) {
        const o = bord(t);
        p[v * 3] = p[o * 3]; p[v * 3 + 1] = p[o * 3 + 1] - creux; p[v * 3 + 2] = p[o * 3 + 2];
        for (let e = 0; e < 4; e++) {
          this.normale[v * 4 + e] = this.normale[o * 4 + e];
          this.couleur[v * 4 + e] = this.couleur[o * 4 + e];
          this.matiere[v * 4 + e] = this.matiere[o * 4 + e];
        }
        if (t < Q) {
          const o2 = bord(t + 1);
          idx[n++] = o; idx[n++] = o2; idx[n++] = v; idx[n++] = o2; idx[n++] = v + 1; idx[n++] = v;
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.normale, 4, true));
    g.setAttribute('couleur', new THREE.BufferAttribute(this.couleur, 4, true));
    g.setAttribute('matiere', new THREE.BufferAttribute(this.matiere, 4, true));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, this.materiau);
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    m.visible = false;
    m.renderOrder = 5; // après la nappe et les murs : ce qu'ils cachent ne coûte rien
    this.maillage = m;
    this.pret = true;
  }
}

/** Texture du relief (1025², demi-flottants) : normale x et z, distance à la piste, creux. */
function creerTextureRelief() {
  const d = new Uint16Array(N * N * 4), demi = THREE.DataUtils.toHalfFloat, R = 5, L = 2 * R + 1;
  // Hauteur moyenne alentour (flou en deux passes) : elle dit les creux et les crêtes
  const a = new Float32Array(N * N), m = new Float32Array(N * N), borne = (v) => (v < 0 ? 0 : v > CASES ? CASES : v);
  for (let j = 0; j < N; j++) { let s = 0; for (let e = -R; e <= R; e++) s += H[j * N + borne(e)]; for (let i = 0; i < N; i++) { a[j * N + i] = s / L; s += H[j * N + borne(i + R + 1)] - H[j * N + borne(i - R)]; } }
  for (let i = 0; i < N; i++) { let s = 0; for (let e = -R; e <= R; e++) s += a[borne(e) * N + i]; for (let j = 0; j < N; j++) { m[j * N + i] = s / L; s += a[borne(j + R + 1) * N + i] - a[borne(j - R) * N + i]; } }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, g = i > 0 ? 1 : 0, r = i < CASES ? 1 : 0, n = j > 0 ? N : 0, b = j < CASES ? N : 0;
    // Filtre de Sobel sur le relief : pente mesurée sur trois rangs, donc sans marches d'escalier
    const nx = (H[k - g - n] + 2 * H[k - g] + H[k - g + b] - H[k + r - n] - 2 * H[k + r] - H[k + r + b]) / 4;
    const nz = (H[k - n - g] + 2 * H[k - n] + H[k - n + r] - H[k + b - g] - 2 * H[k + b] - H[k + b + r]) / 4;
    const l = 1 / Math.sqrt(nx * nx + 4 * PAS * PAS + nz * nz), o = k * 4;
    d[o] = demi(nx * l); d[o + 1] = demi(nz * l); d[o + 2] = demi(P[k]); d[o + 3] = demi(Math.max(-1, Math.min(1, (m[k] - H[k]) / 7)));
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** Cartes du terroir (1025²) : usage du sol et tracés, voir ecrireTerroir. */
async function creerTexturesTerroir(progres) {
  const usage = new Uint8Array(N * N * 4), trace = new Uint8Array(N * N * 4); let t0 = performance.now();
  for (let j = 0; j < N; j++) {
    const z = j * PAS - DEMI;
    for (let i = 0; i < N; i++) if (H[j * N + i] > -0.5) ecrireTerroir(i * PAS - DEMI, z, usage, trace, (j * N + i) * 4); else { trace[(j * N + i) * 4 + 1] = trace[(j * N + i) * 4 + 2] = 255; }
    if (performance.now() - t0 > 45) { progres?.(j / N); await new Promise((r) => setTimeout(r)); t0 = performance.now(); }
  }
  return [usage, trace].map((d) => {
    const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    return t;
  });
}

/** Couronne d'horizon, de 2 à 8 km : chaînes de montagnes et houles de dunes, en secteurs. */
function creerHorizon(materiau) {
  const lignes = [];
  const loin = [], BORD = 160;
  for (let d = DEMI, p = 24; d < 8200; p *= 1.075) { d += p; loin.push(d); }
  for (const d of [...loin].reverse()) lignes.push(-d);
  for (let i = 0; i <= BORD; i++) lignes.push(-DEMI + (i * 2 * DEMI) / BORD);
  lignes.push(...loin);
  const n = lignes.length, pos = new Float32Array(n * n * 3);
  const couleur = new Uint8Array(n * n * 4), matiere = new Uint8Array(n * n * 4);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
    const x = lignes[i], z = lignes[j];
    pos[k * 3] = x; pos[k * 3 + 2] = z;
    pos[k * 3 + 1] = Math.max(Math.abs(x), Math.abs(z)) < DEMI ? -60 : hauteurHorizon(x, z) - 0.25;
  }
  const secteurs = Array.from({ length: 16 }, () => []);
  const bas = (k) => pos[k * 3 + 1] < -9;
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    const cx = (lignes[i] + lignes[i + 1]) / 2, cz = (lignes[j] + lignes[j + 1]) / 2;
    if (Math.max(Math.abs(cx), Math.abs(cz)) < DEMI - 25) continue; // un rang plonge sous le terrain : aucun jour au raccord
    if (bas(a) && bas(b) && bas(c) && bas(d)) continue;
    const s = secteurs[Math.min(15, Math.floor(((Math.atan2(cz, cx) + Math.PI) / (2 * Math.PI)) * 16))];
    if (Math.abs(pos[a * 3 + 1] - pos[d * 3 + 1]) <= Math.abs(pos[b * 3 + 1] - pos[c * 3 + 1])) s.push(a, c, d, a, d, b); else s.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  // Normales prises sur le relief lui-même : la lumière se raccorde sans trait au bord du monde
  const nor = new THREE.BufferAttribute(new Float32Array(n * n * 3), 3), v = new THREE.Vector3(), e = 24;
  for (let k = 0; k < n * n; k++) {
    const x = pos[k * 3], z = pos[k * 3 + 2];
    if (Math.max(Math.abs(x), Math.abs(z)) < DEMI) { nor.setXYZ(k, 0, 1, 0); continue; }
    v.set(hauteurHorizon(x - e, z) - hauteurHorizon(x + e, z), 2 * e, hauteurHorizon(x, z - e) - hauteurHorizon(x, z + e)).normalize();
    nor.setXYZ(k, v.x, v.y, v.z);
  }
  g.setAttribute('normal', nor);
  for (let k = 0; k < n * n; k++) {
    const ny = nor.getY(k), pente = ny > 0.05 ? Math.sqrt(1 - ny * ny) / ny : 0;
    if (Math.max(Math.abs(pos[k * 3]), Math.abs(pos[k * 3 + 2])) < DEMI - 50) continue;
    teinterSol(pos[k * 3], pos[k * 3 + 2], pos[k * 3 + 1], pente, couleur, matiere, k * 4);
    matiere[k * 4] = 0;
  }
  g.setAttribute('couleur', new THREE.BufferAttribute(couleur, 4, true));
  g.setAttribute('matiere', new THREE.BufferAttribute(matiere, 4, true));
  const groupe = new THREE.Group(), p = new THREE.Vector3();
  groupe.matrixAutoUpdate = false;
  for (const idx of secteurs) {
    if (!idx.length) continue;
    const s = new THREE.BufferGeometry(), boite = new THREE.Box3();
    for (const nom of ['position', 'normal', 'couleur', 'matiere']) s.setAttribute(nom, g.getAttribute(nom));
    s.setIndex(idx);
    for (const i of idx) boite.expandByPoint(p.fromArray(pos, i * 3));
    s.boundingBox = boite; s.boundingSphere = boite.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(s, materiau);
    m.matrixAutoUpdate = false;
    groupe.add(m);
  }
  return groupe;
}

/** Plus grand écart entre le relief et un morceau simplifié : il décide de la distance d'affichage. */
function mesurerEcart(niveau, i0, j0) {
  const s = 1 << niveau, t = Q << niveau; let pire = 0;
  for (let j = j0; j < j0 + t; j += s) for (let i = i0; i < i0 + t; i += s) {
    const a = H[j * N + i], b = H[j * N + i + s], c = H[(j + s) * N + i], d = H[(j + s) * N + i + s], q = s >> 1;
    const e = Math.max(Math.abs(H[(j + q) * N + i + q] - (Math.abs(a - d) <= Math.abs(b - c) ? a + d : b + c) / 2), Math.abs(H[j * N + i + q] - (a + b) / 2), Math.abs(H[(j + q) * N + i] - (a + c) / 2));
    if (e > pire) pire = e;
  }
  return pire;
}

/** Texture des hauteurs (512²) pour l'eau : profondeur, écume, hauts-fonds. */
function creerTextureHauteurs() {
  const T = 512, d = new Uint8Array(T * T);
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
    const h = H[j * 2 * N + i * 2];
    d[j * T + i] = Math.max(0, Math.min(255, (h + 12) * 16)); // de -12 à +4 m
  }
  const t = new THREE.DataTexture(d, T, T, THREE.RedFormat, THREE.UnsignedByteType);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/**
 * Crée le terrain. `progres(0..1)` est appelé pendant le calcul.
 * @returns {Promise<object>} terrain du contrat, avec PISTES, distancePiste, niveauEau et maj.
 */
export async function creerTerrain(ctx, progres) {
  await calculer((t) => progres?.(t * 0.7));
  const relief = creerTextureRelief(), terroir = await creerTexturesTerroir((t) => progres?.(0.7 + t * 0.3)), materiau = trouer(creerMateriauSol(relief, terroir));
  const nappe = creerNappe({ base: hauteurBase, pente, teinter });
  nappe.habiller(creerMateriauDehors(creerMateriauSol(relief, terroir), nappe.uniformes, lesPierres(ctx.renderer).terre, uniformesEau.uEauAstre.value), 'dehors');
  const groupe = new THREE.Group();
  groupe.name = 'terrain';
  groupe.matrixAutoUpdate = false;
  const menus = creerMenus({ hauteur }), empreintes = creerEmpreintes({ hauteur, molle, evenements: ctx.evenements, astre: uniformesEau.uEauAstre.value, ctx });
  groupe.add(creerHorizon(materiau), nappe.groupe, menus.groupe, empreintes.objet);
  ctx.scene.add(groupe);

  const morceaux = new Map();
  const file = [];
  const visibles = new Set();
  let courants = new Set();

  function obtenir(niveau, i, j) {
    const cle = niveau * 10000 + j * 100 + i;
    let m = morceaux.get(cle);
    if (!m) {
      const t = Q << niveau;
      m = new Morceau(niveau, i * t, j * t, materiau);
      morceaux.set(cle, m);
      file.push(m);
    }
    return m;
  }
  function distance(x, z, niveau, i, j) {
    const t = 250 << niveau, x0 = -DEMI + i * t, z0 = -DEMI + j * t;
    const dx = Math.max(x0 - x, 0, x - x0 - t), dz = Math.max(z0 - z, 0, z - z0 - t);
    return Math.hypot(dx, dz);
  }
  // Un nœud est découpé quand son écart au relief se verrait : environ deux pixels à l'écran
  const seuils = new Map();
  for (const [niveau, n, min, max] of [[1, 8, 120, 480], [2, 4, 290, 950], [3, 2, 1000, 1700]]) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const t = Q << niveau;
    seuils.set(niveau * 10000 + j * 100 + i, Math.min(max, Math.max(min, mesurerEcart(niveau, i * t, j * t) * 160)));
  }

  /** Choisit les morceaux d'un nœud ; renvoie false s'il en manque (le parent reste affiché). */
  function choisir(x, z, niveau, i, j, liste) {
    if (niveau > 0 && distance(x, z, niveau, i, j) < seuils.get(niveau * 10000 + j * 100 + i)) {
      const essai = [];
      let complet = true;
      for (let e = 0; e < 4; e++) {
        if (!choisir(x, z, niveau - 1, i * 2 + (e & 1), j * 2 + (e >> 1), essai)) complet = false;
      }
      if (complet) { liste.push(...essai); return true; }
    }
    const m = obtenir(niveau, i, j);
    if (!m.pret) return false;
    liste.push(m);
    return true;
  }

  let dx = 1e9, dz = 1e9;
  const liste = [];
  function actualiser(x, z) {
    liste.length = 0;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) choisir(x, z, 3, i, j, liste);
    courants = new Set(liste);
    for (const m of visibles) if (!courants.has(m)) { m.maillage.visible = false; visibles.delete(m); }
    for (const m of courants) if (!visibles.has(m)) {
      if (!m.maillage.parent) groupe.add(m.maillage);
      m.maillage.visible = true;
      visibles.add(m);
    }
  }

  const terrain = {
    hauteur, normale, biome, LIEUX, PISTES, distancePiste, niveauEau, interieur,
    limite: DEMI, groupe, nappe, hauteurBase, pente,
    /** 0 : jamais foulé, 1 : poli par les pieds. */
    usure,
    /** Troncs { espece, x, z, e } : la terre se soulève à leur pied. */
    enraciner(troncs) { enraciner(troncs); terrain.oublier(); },
    menus, molle,
    /** Le petit relief a changé : tout se refait autour de la caméra. */
    oublier() { nappe.oublier(); menus.oublier(); },
    textureHauteurs: creerTextureHauteurs(),
    /** Construit tout de suite ce qu'il faut autour d'un point (chargement, téléportation). */
    preparer(x, z) {
      for (let tour = 0; tour < 5; tour++) {
        actualiser(x, z);
        if (!file.length) break;
        while (file.length) file.pop().avancer(Infinity);
      }
      actualiser(x, z);
      nappe.preparer(x, z); menus.preparer(x, z);
      dx = x; dz = z;
    },
    maj() {
      const p = ctx.camera.position;
      let change = Math.abs(p.x - dx) + Math.abs(p.z - dz) > 24;
      if (file.length) {
        const fin = performance.now() + 2.5;
        while (file.length && performance.now() < fin) {
          if (file[0].avancer(fin)) { file.shift(); change = true; }
        }
      }
      if (change) { dx = p.x; dz = p.z; actualiser(p.x, p.z); }
      nappe.maj(ctx.camera); menus.maj(ctx.camera); empreintes.maj(ctx.temps.ecoule);
    },
  };
  return terrain;
}
