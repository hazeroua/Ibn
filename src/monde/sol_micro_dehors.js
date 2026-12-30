/**
 * Petit relief de la campagne : ornières, sillons, planches de jardin, sentes, ravines, lits d'oued, croûte de sel,
 * rides, terriers, fourmilières, racines. Même principe qu'en ville : une fonction pure de (x, z).
 */
import { bruit, hacher, lisse } from '../coeur/hasard.js';
import { DEMI, LIEUX, PISTES, distanceSebkha, poidsDunes, distanceLac, interieur } from '../coeur/relief.js';
import { CHAUME, LABOUR, OLIVAIE, JARDIN, JACHERE, parcelle, distanceSente, distanceOued, affleurement } from '../coeur/terroir.js';

const part = (i, j, g) => hacher(i, j, g) / 4294967296;
/** Fonction douce mais lente à calculer : gardée aux nœuds d'une grille de 4 m, remplie au passage, puis interpolée. */
function memoire(f) {
  const n = 1003, g = new Float32Array(n * n).fill(NaN), lire = (i, k) => { const o = k * n + i; let v = g[o]; if (v !== v) v = g[o] = f((i - 1) * 4 - DEMI, (k - 1) * 4 - DEMI); return v; };
  return (x, z) => { const X = Math.min(1001.9, Math.max(0, (x + DEMI) / 4 + 1)), Z = Math.min(1001.9, Math.max(0, (z + DEMI) / 4 + 1)), i = X | 0, k = Z | 0, u = X - i, v = Z - k, a = lire(i, k), b = lire(i, k + 1); return (a + (lire(i + 1, k) - a) * u) * (1 - v) + (b + (lire(i + 1, k + 1) - b) * u) * v; };
}
const roche = memoire(affleurement), oued = memoire(distanceOued);
const LIEUX_PLATS = Object.values(LIEUX).filter((l) => l.plat && l.id !== 'tunis');

// ─────────────────────────────── Pistes ───────────────────────────────

const CASE = 32, PORTEE = 9, grille = new Map();
PISTES.forEach((p, n) => {
  let s = 0;
  for (let i = 0; i < p.points.length - 1; i++) {
    const a = p.points[i], b = p.points[i + 1], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, m = PORTEE + p.largeur, g = { n, id: p.id, l: p.largeur, x: a.x, z: a.z, dx: dx / L, dz: dz / L, L, s }; s += L;
    for (let v = Math.floor((Math.min(a.z, b.z) - m) / CASE); v <= (Math.max(a.z, b.z) + m) / CASE; v++) for (let u = Math.floor((Math.min(a.x, b.x) - m) / CASE); u <= (Math.max(a.x, b.x) + m) / CASE; u++) { const k = v * 1024 + u; if (!grille.has(k)) grille.set(k, []); grille.get(k).push(g); }
  }
});
/** Piste la plus proche : g (nul si loin), d (distance signée à l'axe), s (abscisse). Objet réutilisé. */
const V = { g: null, d: 99, s: 0 };
export function piste(x, z) {
  const l = grille.get(Math.floor(z / CASE) * 1024 + Math.floor(x / CASE)); V.g = null; V.d = 99; if (!l) return V;
  let m = 1e9;
  for (let i = 0; i < l.length; i++) {
    const g = l[i], u = (x - g.x) * g.dx + (z - g.z) * g.dz, t = u < 0 ? 0 : u > g.L ? g.L : u, X = x - g.x - t * g.dx, Z = z - g.z - t * g.dz, d = Math.hypot(X, Z);
    if (d < m) { m = d; V.g = g; V.d = g.dx * Z - g.dz * X < 0 ? -d : d; V.s = g.s + t; }
  }
  if (m > PORTEE + 3) V.g = null;
  return V;
}

// ─────────────────────────────── Racines ───────────────────────────────

const arbres = new Map();
/** Troncs { x, z, e } : la terre se soulève à leur pied et les racines affleurent. */
export function enraciner(troncs) {
  arbres.clear();
  for (const a of troncs) {
    if (/palmier|cypres/.test(a.espece)) continue; const R = 1.75 * a.e;
    for (let v = Math.floor((a.z - R) / 8); v <= (a.z + R) / 8; v++) for (let u = Math.floor((a.x - R) / 8); u <= (a.x + R) / 8; u++) { const k = v * 2048 + u; if (!arbres.has(k)) arbres.set(k, []); arbres.get(k).push(a.x, a.z, R); }
  }
}

/** Phase des sillons, écrite à l'identique dans le nuanceur (sol_dehors.js) : le trait clair tombe sur la crête. */
export const ondeSillon = (long, u) => 0.55 * Math.sin(long * 0.031 + u * 0.011) + 0.16 * Math.sin(long * 0.137 + u * 0.05);

const FEATURE = 9.5;
/**
 * Écrit dans D : h (m), nu (terre remuée ou tassée, 0 à 1), eau (épaisseur, négative au sec), aux (pierre ou racine).
 * base : hauteur du grand relief · pente : tangente de la pente.
 */
export function microDehors(x, z, base, pente, D) {
  D.h = 0; D.nu = 0; D.eau = -0.06; D.aux = 0;
  const rive = lisse(0.15, 1.1, base); if (rive <= 0) return D;
  let h = 0.04 * bruit(x / 1.35, z / 1.35 + 5) + 0.017 * bruit(x / 0.5 + 3, z / 0.5), nu = 0, eau = -0.06, aux = 0, ampleur = 1;
  for (let i = 0; i < LIEUX_PLATS.length; i++) { const l = LIEUX_PLATS[i], d2 = (x - l.x) * (x - l.x) + (z - l.z) * (z - l.z); if (d2 < l.plat * l.plat) ampleur = Math.min(ampleur, 0.25 + 0.75 * lisse(l.plat * 0.86, l.plat, Math.sqrt(d2))); }

  const dune = poidsDunes(x, z), sel = distanceSebkha(x, z);
  if (sel < 1.03) { const s = lisse(1.03, 0.97, sel); croute(x, z); h = h * (1 - s) + s * (0.01 * bruit(x / 3, z / 3) + 0.026 * C.arete - 0.012 * C.creux); aux = Math.max(aux, C.arete * s); D.h = h * rive; D.aux = aux; D.nu = C.creux * s; return D; }
  const v = piste(x + 0.35 * bruit(x / 9 + 60, z / 9), z + 0.35 * bruit(x / 9, z / 9 + 33)), sur = v.g ? lisse(v.g.l + 0.7, v.g.l - 0.6, Math.abs(v.d)) : 0;
  if (dune > 0.05) {
    const ax = x * 0.86 + z * 0.51, az = z * 0.86 - x * 0.51, w = bruit(az / 5 + 3, ax / 14) * 1.5 + 0.5 * bruit(az / 1.7, ax / 4), f = Math.sin((ax / 1.25 + w) * 6.283), g = Math.sin((ax / 0.52 + w * 1.7) * 6.283);
    h = h * (1 - dune) + dune * (1 - sur) * (0.024 * (f + 0.35 * f * f) + 0.0095 * g) * (0.45 + 0.75 * lisse(-0.4, 0.4, bruit(x / 17, z / 17))) * lisse(0.75, 0.3, pente);
  }
  const libre = 1 - dune;
  if (libre > 0.4 && sur < 1) {
    const hors = (1 - sur) * libre, od = oued(x, z), { p, bord } = parcelle(x, z), w = lisse(0.6, 3.2, bord) * hors * lisse(1, 6, od), t = p.type;
    if (w > 0 && t !== JACHERE && t !== 0) {
      const an = (Math.floor((p.angle / Math.PI) * 255) / 255) * Math.PI, c = Math.cos(an), s = Math.sin(an), long = x * c + z * s, u = z * c - x * s;
      if (t === LABOUR || t === OLIVAIE) {
        const f = t === LABOUR ? 1 : 0.4, y = Math.cos(((u + ondeSillon(long, u)) / 0.78) * 6.2832), motte = bruit(x / 0.31 + 17, z / 0.31);
        h += w * f * (0.062 * y + 0.012 * y * y + 0.034 * motte * Math.abs(motte)); nu = Math.max(nu, w * f * 0.8);
      } else if (t === CHAUME) h += w * 0.02 * Math.cos((u / 0.62) * 6.2832);
      else if (t === JARDIN) {
        const pl = u / 3.2, f = Math.abs(pl - Math.floor(pl) - 0.5) * 3.2, rig = lisse(0.34, 0.12, f), tal = lisse(0.16, 0.36, f) * lisse(0.85, 0.45, f), paire = (pl * 0.5) - Math.floor(pl * 0.5) >= 0.5;
        h += w * (0.03 * tal - 0.1 * rig + 0.025 * lisse(0.4, 0.9, f)); nu = Math.max(nu, w * 0.6); if (paire) eau = Math.max(eau, 0.055 - 0.115 * (1 - rig) - 0.12 * (1 - w));
      }
    } else if (t === JACHERE || t === 0) h += hors * (0.03 * lisse(0.05, 0.6, bruit(x / 0.85 + 70, z / 0.85)) + 0.014 * bruit(x / 0.33, z / 0.33 + 8)); // touradons
    if (od < 9) { // lit : galets par bancs, chenal qui serpente, berge rongée
      const lit = lisse(1.2, -1, od) * hors, ch = lisse(0.16, 0, Math.abs(bruit(x / 7 + 3, z / 7 + 44)));
      h += lit * (0.055 * bruit(x / 0.55, z / 0.55 + 90) + 0.02 * bruit(x / 0.27, z / 0.27) - 0.1 * ch) + hors * lisse(9, 2, od) * lisse(-0.5, 2, od) * -0.14 * Math.max(0, 1 - 4 * Math.abs(bruit(x / 2.6 + 5, z / 2.6)));
      nu = Math.max(nu, lit * 0.4);
    }
    const st = Math.abs(distanceSente(x, z)); // la sente se creuse à force de sabots
    if (st < 1.2 && w < 0.5) { const f = lisse(0.55, 0.12, st) * hors; h -= 0.055 * f - 0.018 * lisse(0.5, 0.7, st) * lisse(1.1, 0.75, st) * hors; nu = Math.max(nu, f); }
    if (pente > 0.14) { const r = Math.max(0, 1 - 6.5 * Math.abs(bruit(x / 5.5 + 21, z / 5.5) + 0.35 * bruit(x / 1.9, z / 1.9 + 7))), f = r * r * lisse(0.14, 0.42, pente) * hors; h -= 0.24 * f; nu = Math.max(nu, f); } // ravines
    if (w < 0.6) singularite(x, z, hors * (1 - w), D), h += S.h, nu = Math.max(nu, S.nu);
    const ro = roche(x, z) * (t === LABOUR || t === JARDIN ? 1 - w : 1); if (ro > 0.2) { const b = bruit((x * 0.82 + z * 0.57) / 1.6, (z * 0.82 - x * 0.57) / 0.55); h += hors * lisse(0.2, 0.7, ro) * 0.07 * lisse(-0.1, 0.25, b); aux = Math.max(aux, lisse(0.4, 0.8, ro) * lisse(-0.1, 0.2, b)); }
  }
  if (v.g) { // ornières jumelles, échine, bourrelets ; une seconde trace double la première quand elle devient mauvaise
    const a = Math.abs(v.d), pied = v.g.id === 'montagne' || v.g.id === 'cote', n = v.g.n * 5.3, p = pied ? 0 : 0.55 + 0.7 * bruit(v.s / 13, n), q = pied ? 0 : Math.max(0, 0.9 * bruit(v.s / 19 + 8, n) + 0.25), e = 1.55 + 0.4 * bruit(v.s / 15, n + 3);
    const r1 = lisse(0.23, 0.05, Math.abs(a - 0.76)) * Math.max(0, p), r2 = Math.max(lisse(0.21, 0.05, Math.abs(v.d - e + 0.7)), lisse(0.21, 0.05, Math.abs(v.d - e - 0.75))) * q, r = Math.max(r1, r2);
    const levre = lisse(0.2, 0.3, Math.abs(a - 0.76)) * lisse(0.5, 0.32, Math.abs(a - 0.76)) * Math.max(0, p);
    // Sabots et larges pieds de dromadaires, un pas après l'autre
    const pas = v.g.id === 'oasis' ? 0.95 : 0.62, i = Math.floor(v.s / pas), cote = i & 1 ? 0.2 : -0.24, X = (v.s / pas - i - 0.3 - 0.4 * part(i, v.g.n, 5)) * pas, Z = v.d - cote - 0.3 * bruit(v.s / 6, n) - 0.12 * part(i, v.g.n, 6), ra = v.g.id === 'oasis' ? 0.14 : 0.1, creux = lisse(ra, ra * 0.45, Math.hypot(X, Z));
    h += sur * (0.016 * bruit(x / 0.36, z / 0.36 + 2) + 0.025 * lisse(0.55, 0.1, a) - 0.03 * creux) - sur * (1 - 0.5 * dune) * (0.1 * r - 0.034 * levre) + 0.035 * lisse(v.g.l - 0.4, v.g.l + 0.3, a) * lisse(v.g.l + 1.4, v.g.l + 0.4, a) * libre;
    nu = Math.max(nu, sur * r, sur * creux * 0.7);
    const mouille = bruit(v.s / 8 + 2, n + 9); if (dune < 0.1) eau = Math.max(eau, 0.1 * r - 0.062 + 0.02 * mouille - 0.35 * Math.max(0, 0.3 - mouille) - 0.1 * (1 - sur)); // il a plu l'autre jour : l'eau dort dans l'ornière
  }
  const l = arbres.get(Math.floor(z / 8) * 2048 + Math.floor(x / 8));
  if (l) for (let i = 0; i < l.length; i += 3) {
    const X = x - l[i], Z = z - l[i + 1], d = Math.hypot(X, Z) / l[i + 2]; if (d >= 1) continue;
    const a = Math.atan2(Z, X), q = Math.max(0, Math.cos(a * 5 + l[i] * 3 + 1.3 * Math.sin(a * 2 + l[i + 1]) + d * 1.6)), f = (1 - d) * (1 - d), rac = q * q * q * (1 - d) * lisse(0.08, 0.25, d);
    h += 0.07 * f + 0.1 * rac; aux = Math.max(aux, lisse(0.2, 0.5, rac)); nu = Math.max(nu, f * 0.6);
  }
  D.h = h * rive * ampleur; D.nu = Math.min(1, nu); D.eau = eau > 0 ? eau * ampleur : eau; D.aux = Math.min(1, aux);
  return D;
}

/** Croûte de sel : arêtes relevées entre de grandes plaques, à peu près hexagonales. */
const C = { arete: 0, creux: 0 };
function croute(x, z) {
  const c = 1.7, X = x / c + 0.18 * bruit(x / 0.9, z / 0.9), Z = z / c + 0.18 * bruit(x / 0.9 + 9, z / 0.9), i = Math.floor(X), k = Math.floor(Z); let a = 9, b = 9;
  for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const d = Math.hypot(i + u + 0.15 + 0.7 * part(i + u, k + v, 71) - X, k + v + 0.15 + 0.7 * part(i + u, k + v, 72) - Z); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  C.arete = lisse(0.105, 0.01, b - a); C.creux = lisse(0.3, 0.7, b - a);
}

/** Terrier et ses déblais, cratère de fourmilière, pierre arrachée : une petite chose par case, ou rien. */
const S = { h: 0, nu: 0 };
function singularite(x, z, poids) {
  S.h = S.nu = 0; const i = Math.floor(x / FEATURE), k = Math.floor(z / FEATURE), t = part(i, k, 61); if (t > 0.62) return S;
  const X = x - (i + 0.2 + 0.6 * part(i, k, 62)) * FEATURE, Z = z - (k + 0.2 + 0.6 * part(i, k, 63)) * FEATURE, d = Math.hypot(X, Z); if (d > 1.3) return S;
  if (t < 0.24) { const a = part(i, k, 64) * 6.28, e = Math.hypot(X - Math.cos(a) * 0.42, (Z - Math.sin(a) * 0.42) * 1.2); S.h = 0.11 * lisse(0.62, 0.1, e) - 0.2 * lisse(0.2, 0.08, d); S.nu = Math.max(lisse(0.7, 0.3, e), lisse(0.3, 0.15, d)); }
  else if (t < 0.46) { S.h = 0.05 * lisse(0.45, 0.2, d) - 0.075 * lisse(0.16, 0.02, d) + 0.004; S.nu = lisse(0.95, 0.5, d + 0.2 * bruit(x * 3, z * 3)); }
  else { S.h = -0.07 * lisse(0.34, 0.18, d + 0.08 * bruit(x * 4, z * 4)) + 0.02 * lisse(0.3, 0.42, d) * lisse(0.65, 0.48, d); S.nu = lisse(0.5, 0.25, d); }
  S.h *= poids; S.nu *= poids; return S;
}
/** Fourmilières et terriers autour d'un point, pour y poser bêtes ou brindilles : même tirage que le relief. */
export function singulariteDe(i, k) { const t = part(i, k, 61); return t > 0.62 ? null : { genre: t < 0.24 ? 'terrier' : t < 0.46 ? 'fourmiliere' : 'pierre', x: (i + 0.2 + 0.6 * part(i, k, 62)) * FEATURE, z: (k + 0.2 + 0.6 * part(i, k, 63)) * FEATURE }; }

/** Usure de la campagne : pistes et sentes piétinées. */
export function usureDehors(x, z) {
  if (Math.abs(x) > DEMI || Math.abs(z) > DEMI || interieur(x, z) < 0 || distanceLac(x, z) < 0) return 0;
  const v = piste(x, z), p = v.g ? lisse(v.g.l + 1.4, 0.4, Math.abs(v.d)) : 0;
  return Math.max(p, 0.6 * lisse(1, 0.2, Math.abs(distanceSente(x, z))));
}
