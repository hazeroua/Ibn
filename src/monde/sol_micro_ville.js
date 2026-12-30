/**
 * Petit relief des rues de Tunis : rigoles, ornières, nids-de-poule, dalles affaissées, pas-d'âne, flaques.
 * Une fonction pure de (x, z), lue par `hauteur` comme par l'affichage : les pieds touchent donc ce que l'on voit.
 * Au pied des murs, des marches et de tout ce qui est posé, l'écart revient à zéro.
 */
import { bruit, hacher, lisse } from '../coeur/hasard.js';
import { EN_IFRIQIYA } from '../regions/region.js';
import { EMPRISES, RUES, SOL, dansRect } from './batiments/plan.js';

/** Carte des distances aux murs : un point tous les 50 cm. */
export const CARTE = { x0: -176, z0: -156, pas: 0.5, nx: 704, nz: 624, portee: 3 };
const { x0: X0, z0: Z0, pas: PAS, nx: NX, nz: NZ, portee: PORTEE } = CARTE;
/** Le pavé affleure à 3 cm au-dessus du pied des murs. */
export const SOL_VILLE = SOL + 0.03;
export const PAVES = 0, DALLES = 1, TERRE = 2;

const part = (i, j, g) => hacher(i, j, g) / 4294967296;

// ─────────────────────────────── Caractère des rues ───────────────────────────────

/** pose, rigole (m), ornières (m), eau, pas-d'âne (m entre deux marches), part de boue. Le reste est tiré au sort par rue. */
const CARACTERES = {
  'rue de la Mer': { pose: PAVES, rigole: 0.05, orniere: 0.035, eau: 0.4 },
  'rue de Bab Jedid': { pose: PAVES, rigole: 0.055, orniere: 0.035, eau: 0.5 },
  'rue de Bab Souika': { pose: PAVES, rigole: 0.06, orniere: 0.03, eau: 0.8 },
  'montée de la Kasbah': { pose: DALLES, rigole: 0, orniere: 0, eau: 0, marche: 6.5 },
  'chemin de ronde': { pose: TERRE, rigole: 0, orniere: 0.06, eau: 0.3, boue: 0.4 },
  'rue des Libraires': { pose: DALLES, rigole: 0.03, orniere: 0, eau: 0 },
  'rue des Notaires': { pose: DALLES, rigole: 0.03, orniere: 0, eau: 0 },
  'rue du Minaret': { pose: DALLES, rigole: 0, orniere: 0, eau: 0 },
  'rue des Teinturiers': { pose: PAVES, rigole: 0.065, orniere: 0, eau: 1, boue: 0.3 },
  'rue des Tanneurs': { pose: PAVES, rigole: 0.065, orniere: 0, eau: 0.9, boue: 0.5 },
  'ruelle du Bain': { pose: DALLES, rigole: 0.05, orniere: 0, eau: 0.9 },
  'ruelle du Puits': { pose: PAVES, rigole: 0.05, orniere: 0, eau: 0.8, boue: 0.25 },
  'rue des Potiers': { pose: TERRE, rigole: 0.05, orniere: 0.03, eau: 0.4, boue: 0.4 },
  'ruelle des Forgerons': { pose: PAVES, rigole: 0.045, orniere: 0, eau: 0.2 },
  'rue Haute': { pose: PAVES, rigole: 0.045, orniere: 0, eau: 0.3, marche: 8.5 },
  'ruelle du Santal': { pose: DALLES, rigole: 0, orniere: 0, eau: 0, marche: 7 },
  'ruelle du Figuier': { pose: PAVES, rigole: 0.03, orniere: 0, eau: 0, marche: 6 },
  'ruelle du Couchant': { pose: PAVES, rigole: 0.04, orniere: 0, eau: 0.2, marche: 9 },
  souk: { pose: DALLES, rigole: 0.03, orniere: 0, eau: 0.1 },
};
const SEGMENTS = [], CASE = 8, grille = new Map();
[...RUES, { nom: 'souk', l: 4.6, p: [[30, 22], [30, 90]] }].forEach((r, n) => {
  const c = CARACTERES[r.nom] ?? { pose: part(n, 3, 1) < 0.45 ? DALLES : part(n, 3, 1) < 0.85 ? PAVES : TERRE, rigole: part(n, 4, 1) < 0.65 ? 0.045 : 0, orniere: 0, eau: part(n, 5, 1) < 0.4 ? 0.5 : 0, marche: part(n, 6, 1) < 0.25 ? 7 : 0 };
  let s = part(n, 9, 2) * 5;
  for (let i = 0; i < r.p.length - 1; i++) {
    const [ax, az] = r.p[i], [bx, bz] = r.p[i + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), m = r.l / 2 + 1.6;
    const g = { n, nom: r.nom, x: ax, z: az, dx: dx / L, dz: dz / L, L, demi: r.l / 2, s, boue: 0, marche: 0, ...c }; SEGMENTS.push(g); s += L;
    for (let v = Math.floor((Math.min(az, bz) - m) / CASE); v <= (Math.max(az, bz) + m) / CASE; v++) for (let u = Math.floor((Math.min(ax, bx) - m) / CASE); u <= (Math.max(ax, bx) + m) / CASE; u++) {
      const k = (v + 64) * 256 + u + 64; if (!grille.has(k)) grille.set(k, []); grille.get(k).push(g);
    }
  }
});
const VIDE = [];
const casesDe = (x, z) => grille.get((Math.floor(z / CASE) + 64) * 256 + Math.floor(x / CASE) + 64) ?? VIDE;

/** Rue la plus proche : { g, d (distance à l'axe), s (abscisse) } ou g nul. Objet réutilisé. */
const V = { g: null, d: 9, s: 0 };
export function voie(x, z) {
  const l = casesDe(x, z); let m = 1e9; V.g = null;
  for (let i = 0; i < l.length; i++) {
    const g = l[i], u = (x - g.x) * g.dx + (z - g.z) * g.dz, t = u < 0 ? 0 : u > g.L ? g.L : u, d = Math.hypot(x - g.x - t * g.dx, z - g.z - t * g.dz);
    if (d - g.demi < m) { m = d - g.demi; V.g = g; V.d = d; V.s = g.s + t; }
  }
  return V;
}

// ─────────────────────────────── Cartes ───────────────────────────────

let dist = null; export let pave = null, genre = null;
/** Interpole la distance au mur ; 0 tant que la ville n'est pas bâtie. */
export function distanceMur(x, z) {
  if (!dist) return 0;
  const fx = (x - X0) / PAS - 0.5, fz = (z - Z0) / PAS - 0.5, i = Math.floor(fx), k = Math.floor(fz);
  if (i < 0 || k < 0 || i >= NX - 1 || k >= NZ - 1) return PORTEE;
  const u = fx - i, v = fz - k, o = i + k * NX, a = dist[o] + (dist[o + 1] - dist[o]) * u, b = dist[o + NX] + (dist[o + NX + 1] - dist[o + NX]) * u;
  return a + (b - a) * v;
}
export const lesDistances = () => dist;

/** Ce qui est posé à plat sans être un solide : petits objets et voiles des décors. */
const aplats = new Map();
export function aplanir(x, z, r) {
  const m = r + 0.5;
  for (let v = Math.floor((z - m) / 4); v <= (z + m) / 4; v++) for (let u = Math.floor((x - m) / 4); u <= (x + m) / 4; u++) { const k = (v + 128) * 512 + u + 128; if (!aplats.has(k)) aplats.set(k, []); aplats.get(k).push(x, z, r); }
}
function platitude(x, z) {
  const l = aplats.get((Math.floor(z / 4) + 128) * 512 + Math.floor(x / 4) + 128); if (!l) return 1;
  let f = 1;
  for (let i = 0; i < l.length; i += 3) { const d = Math.hypot(x - l[i], z - l[i + 1]) - l[i + 2]; if (d < 0.45) f = Math.min(f, d <= 0 ? 0 : lisse(0, 0.45, d)); }
  return f;
}

/** Mesure la ville : distances aux solides, part et sorte de pavage. À appeler quand tous les murs existent. */
export function brancherVille(solides) {
  dist = new Float32Array(NX * NZ).fill(PORTEE); pave = new Float32Array(NX * NZ); genre = new Uint8Array(NX * NZ);
  for (const s of solides) {
    if (s.y > SOL + 0.35 || s.y + s.ly < SOL + 0.08) continue;
    const c = Math.cos(s.rotY ?? 0), q = Math.sin(s.rotY ?? 0), R = Math.hypot(s.lx, s.lz) / 2 + PORTEE;
    const i0 = Math.max(0, Math.floor((s.x - R - X0) / PAS)), i1 = Math.min(NX - 1, Math.ceil((s.x + R - X0) / PAS)), k0 = Math.max(0, Math.floor((s.z - R - Z0) / PAS)), k1 = Math.min(NZ - 1, Math.ceil((s.z + R - Z0) / PAS));
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      const dx = X0 + (i + 0.5) * PAS - s.x, dz = Z0 + (k + 0.5) * PAS - s.z, u = Math.abs(dx * c - dz * q) - s.lx / 2, v = Math.abs(dx * q + dz * c) - s.lz / 2;
      const d = Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0), o = i + k * NX; if (d < dist[o]) dist[o] = d;
    }
  }
  for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) {
    const x = X0 + (i + 0.5) * PAS, z = Z0 + (k + 0.5) * PAS, o = i + k * NX;
    if (dansRect(x, z, EMPRISES.place)) { pave[o] = 0.86; genre[o] = DALLES; continue; }
    if (dansRect(x, z, EMPRISES.souk)) { pave[o] = 0.92; genre[o] = DALLES; continue; }
    const r = voie(x, z), g = r.g; if (!g) { pave[o] = 0.1; genre[o] = TERRE; continue; }
    pave[o] = (g.pose === TERRE ? 0.34 : 0.95) * Math.max(0.1, Math.min(1, 1 - (r.d - g.demi) / 2)); genre[o] = g.pose === TERRE ? PAVES : g.pose;
  }
}
export const enVille = (x, z) => EN_IFRIQIYA && x > X0 && z > Z0 && x < X0 + NX * PAS && z < Z0 + NZ * PAS;

// ─────────────────────────────── Relief ───────────────────────────────

/** Au sec, l'eau vaut ce niveau, jamais moins : un champ sans saut donne des rives sans dents de scie. */
export const SEC = -0.06;

/** Trou tiré au sort par case de `c` mètres : renvoie sa profondeur (0 à 1) et dit s'il garde l'eau. */
const T = { p: 0, eau: false };
function trou(x, z, c, chance, humide, graine) {
  const i = Math.floor(x / c), k = Math.floor(z / c); T.p = 0; T.eau = false;
  for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
    const a = i + u, b = k + v; if (part(a, b, graine) > chance) continue;
    const r = c * (0.09 + 0.13 * part(a, b, graine + 1)), q = part(a, b, graine + 2) * 3.14, X = x - (a + 0.3 + 0.4 * part(a, b, graine + 3)) * c, Z = z - (b + 0.3 + 0.4 * part(a, b, graine + 4)) * c;
    const e = Math.hypot((X * Math.cos(q) + Z * Math.sin(q)) * 0.72, Z * Math.cos(q) - X * Math.sin(q)) / r + 0.32 * bruit(x * 3.1 + a, z * 3.1); if (e >= 1.25) continue;
    const p = lisse(1.25, 0.35, e); if (p > T.p) { T.p = p; T.eau = part(a, b, graine + 5) < humide; }
  }
  return T;
}

/**
 * Écrit dans D : h (écart au sol plat, m), nu (0 à 1 : le pavé manque), eau (épaisseur d'eau, négative au sec),
 * aux (1 : grande pierre taillée, bord de rigole ou nez de marche).
 */
export function microVille(x, z, D) {
  D.h = 0; D.nu = 0; D.eau = SEC; D.aux = 0;
  const mur = distanceMur(x, z); if (mur <= 0.04) return D;
  const bord = Math.min(x - X0, z - Z0, X0 + NX * PAS - x, Z0 + NZ * PAS - z); // aux portes, la rue rejoint la campagne
  const k = lisse(0.04, 0.62, mur) * lisse(0, 2.5, bord) * (aplats.size ? platitude(x, z) : 1); if (k <= 0) return D;
  const place = dansRect(x, z, EMPRISES.place), souk = dansRect(x, z, EMPRISES.souk);
  if (!place && !souk) for (const nom in EMPRISES) if (dansRect(x, z, EMPRISES[nom])) { D.h = k * 0.008 * bruit(x / 0.9, z / 0.9); return D; }

  let h = 0.016 * bruit(x / 1.9 + 7, z / 1.9) + 0.008 * bruit(x / 0.62, z / 0.62 + 3), nu = 0, eau = SEC, aux = 0;
  const wx = x + 0.2 * bruit(x / 3.3 + 40, z / 3.3), wz = z + 0.2 * bruit(x / 3.3, z / 3.3 + 80), l = casesDe(x, z);
  let creux = 0, humide = 0.12, boue = 0, chance = 0.2, orn = 0;
  for (let i = 0; i < l.length; i++) {
    const g = l[i], u = (wx - g.x) * g.dx + (wz - g.z) * g.dz, t = u < 0 ? 0 : u > g.L ? g.L : u, d = Math.hypot(wx - g.x - t * g.dx, wz - g.z - t * g.dz); if (d > g.demi + 0.4) continue;
    const s = g.s + t, dans = lisse(g.demi + 0.4, g.demi - 0.3, d); humide = Math.max(humide, g.eau * 0.5 * dans); boue = Math.max(boue, g.boue * dans);
    let c = 0;
    if (g.rigole) {
      const e = d + 0.03 * bruit(x / 0.8 + 9, z / 0.8), fond = lisse(0.31, 0.03, e);
      c = -g.rigole * (0.75 * lisse(g.demi, 0.15, d) + 0.62 * fond);
      const b = lisse(0.1, 0.26, e) * lisse(0.56, 0.4, e); if (b > aux) aux = b;
      if (g.eau) { const w = g.eau * (0.75 + 0.6 * bruit(s / 7, g.n * 3.3)) * 0.026 - 0.17 * Math.max(0, e - 0.05); if (w > eau) eau = w; }
    }
    if (g.orniere) { const p = Math.max(0, 0.55 + 0.75 * bruit(s / 11, g.n * 7.1)), o = lisse(0.24, 0.05, Math.abs(d - 0.74)) * p; c -= g.orniere * o; if (o > orn) orn = o; }
    if (g.marche && u > 0.5 && u < g.L - 0.5) {
      const q = s / g.marche, f = q - Math.floor(q), sens = part(Math.floor(q), g.n, 21) < 0.5, m = sens ? f : 1 - f, w = m * g.marche; // une marche franche, puis une rampe
      const monte = lisse(0, 0.13, w) * (1 - m) * 0.105 * dans; h += monte; const nez = lisse(0.02, 0.09, w) * lisse(0.46, 0.4, w) * dans; if (nez > aux) aux = nez;
    }
    if (c < creux) creux = c;
  }
  if (place) { h += 0.022 * bruit(x / 3.6, z / 3.6 + 9); creux += -0.035 * lisse(16, 3, Math.hypot(x - 33, z + 3)); humide = 0.2 + 0.7 * lisse(8, 3, Math.hypot(x - 33.4, z + 12)); chance = 0.3; }
  if (souk) { humide = 0.05; chance = 0.1; }
  h += creux;
  // Dalles affaissées par plaques, puis trous où la pierre a disparu
  h -= 0.034 * lisse(0.3, 0.72, bruit(x / 2.7 + 51, z / 2.7 + 13));
  const n = trou(x, z, 3.4, chance + boue * 0.2, humide, 31), p = n.p * (1 - aux * 0.8);
  if (p > 0) { h -= p * 0.066; nu = Math.max(nu, (n.eau ? 0.72 : 1) * lisse(0.25, 0.75, p)); if (n.eau) { const e = p * 0.066 - 0.024; if (e > eau) eau = e; } }
  nu = Math.max(nu, orn * lisse(0.6, 0.95, orn) * 0.65, boue * lisse(-0.25, 0.35, bruit(x / 1.6, z / 1.6 + 30)));
  D.h = h * k; D.nu = nu * k; D.eau = Math.max(SEC, eau - (1 - k) * 0.08); D.aux = aux * lisse(0.3, 0.8, k);
  return D;
}

/** Regards d'égout, un tous les vingt mètres environ, sur les rues à rigole : { x, z, a }. Le sol s'aplanit autour. */
export function placerRegards() {
  const l = [];
  for (const g of SEGMENTS) {
    if (!g.rigole || g.eau < 0.3) continue;
    for (let s = 5 + 6 * part(g.n, Math.round(g.s), 77); s < g.L - 3; s += 17 + 7 * part(g.n, Math.round(s), 78)) {
      let x = g.x + g.dx * s, z = g.z + g.dz * s; x -= 0.2 * bruit(x / 3.3 + 40, z / 3.3); z -= 0.2 * bruit(x / 3.3, z / 3.3 + 80); // la rigole ondule un peu
      if (distanceMur(x, z) < 0.6 || l.some((r) => Math.hypot(r.x - x, r.z - z) < 9)) continue; l.push({ x, z, a: Math.atan2(g.dz, g.dx) }); aplanir(x, z, 0.36);
    }
  }
  return l;
}

/** 0 : personne ne passe ; 1 : la pierre est polie par les pieds. */
export function usureVille(x, z) {
  const m = distanceMur(x, z); if (m <= 0.05) return 0;
  if (dansRect(x, z, EMPRISES.place)) return 0.45 + 0.25 * bruit(x / 6, z / 6);
  if (dansRect(x, z, EMPRISES.souk)) return lisse(3, 0.6, Math.abs(x - 30));
  const v = voie(x, z); if (!v.g) return 0.1;
  return lisse(v.g.demi + 0.3, 0.35, v.d) * (0.72 + 0.28 * bruit(v.s / 9, v.g.n));
}
