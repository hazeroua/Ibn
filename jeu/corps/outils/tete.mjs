// La tête : peau (avec la maille du corps), vrais yeux, barbe et cheveux en couches fines, turban enroulé.
import { adoucir, borner, mixer } from './maths.mjs';
import { barbeEn, cheveuxEn, normales, quatre } from './chair.mjs';
import { PARTS, Piece, TAU, ZONES, envelopper, part, rayon } from './habits.mjs';
import { RANG } from './squelette.mjs';

/** Natures d'un sommet de chair, lues par le nuanceur. */
export const NATURE = { peau: 0, oeil: 1, barbe: 2, cheveux: 3 };

/** Un morceau de chair. Par sommet : c (place sur le visage de référence), ao, poil, et les écarts des expressions. */
export class Chair extends Piece {
  constructor(nature) { super(0); this.nature = nature; this.c = []; this.poil = []; this.n0 = []; this.x = []; }
  ajouter(p, n, w, c, ao, poil, x) { const i = this.sommet(...p, w, ao); this.n0.push(...n); this.c.push(...c); this.poil.push(poil); this.x.push(x); return i; }
}

/** Peau gardée : garde(i, x, y, z, w). Tout tient dans une seule maille. noms : expressions portées par chaque sommet. */
export function peau(c, corps, N, ao, noms, garde) {
  const X = new Chair(NATURE.peau), P = corps.P, rang = new Map();
  const de = (i) => {
    let r = rang.get(i); if (r !== undefined) return r; const q = [0, 1, 2].map((k) => c.canon[3 * i + k]), visage = q[1] > 1.48 && part(c.poids[i], PARTS.tete) > 0.4;
    r = X.ajouter([P[3 * i], P[3 * i + 1], P[3 * i + 2]], [N[3 * i], N[3 * i + 1], N[3 * i + 2]], c.poids[i], q, ao[i], visage ? barbeEn(...q) : 0, noms.map((n) => [0, 1, 2].map((k) => corps.expr[n][3 * i + k]))); rang.set(i, r); return r;
  };
  const oui = (i) => c.poids[i] && garde(i, P[3 * i], P[3 * i + 1], P[3 * i + 2], c.poids[i]); for (const t of c.tris) if (t.every(oui)) X.t.push(t.map(de));
  X.origine = [...rang.keys()]; return X;
}

/** Part de ciel libre par sommet, sur un corps de référence : creux des yeux, narines, dessous du menton, entre les doigts. */
export function ombrer(c, P, N, voile, portee = 0.07, rayons = 40) {
  const s = new Float32Array(P.length / 3).fill(1), D = []; for (let k = 0; k < rayons; k++) { const z = 1 - (2 * (k + 0.5)) / rayons, a = k * 2.399963, r = Math.sqrt(1 - z * z); D.push([r * Math.cos(a), r * Math.sin(a), z]); }
  const T = voile.map(([a, b, d]) => { const o = [P[3 * a], P[3 * a + 1], P[3 * a + 2]]; return [...o, ...[0, 1, 2].map((k) => P[3 * b + k] - o[k]), ...[0, 1, 2].map((k) => P[3 * d + k] - o[k])]; });
  for (const i of c.corps) {
    if (part(c.poids[i], PARTS.tete) < 0.3 && !(P[3 * i + 1] < 0.88 && part(c.poids[i], PARTS.bras) > 0.5)) continue;
    const n = [N[3 * i], N[3 * i + 1], N[3 * i + 2]], ox = P[3 * i] + n[0] * 0.0025, oy = P[3 * i + 1] + n[1] * 0.0025, oz = P[3 * i + 2] + n[2] * 0.0025, pres = T.filter((t) => Math.abs(t[0] - ox) < 0.12 && Math.abs(t[1] - oy) < 0.12 && Math.abs(t[2] - oz) < 0.12); let libre = 0, total = 0;
    for (const [dx, dy, dz] of D) {
      const w = dx * n[0] + dy * n[1] + dz * n[2]; if (w < 0.05) continue; total += w; let touche = false;
      for (const t of pres) {
        const px = dy * t[8] - dz * t[7], py = dz * t[6] - dx * t[8], pz = dx * t[7] - dy * t[6], det = t[3] * px + t[4] * py + t[5] * pz; if (Math.abs(det) < 1e-12) continue;
        const v = 1 / det, sx = ox - t[0], sy = oy - t[1], sz = oz - t[2], a = (sx * px + sy * py + sz * pz) * v; if (a < 0 || a > 1) continue;
        const qx = sy * t[5] - sz * t[4], qy = sz * t[3] - sx * t[5], qz = sx * t[4] - sy * t[3], b = (dx * qx + dy * qy + dz * qz) * v; if (b < 0 || a + b > 1) continue;
        const d = (t[6] * qx + t[7] * qy + t[8] * qz) * v; if (d > 1e-4 && d < portee) { touche = true; break; }
      }
      if (!touche) libre += w;
    }
    s[i] = libre / (total || 1);
  }
  return s;
}

/** Les deux yeux : demi-globes tournés vers l'avant, la cornée un peu bombée. c = place sur l'iris (rayon de l'œil = 1). */
export function yeux(corps, noms, na = 16, nr = 7) {
  const X = new Chair(NATURE.oeil), rien = noms.map(() => [0, 0, 0]);
  corps.yeux.forEach(({ c, r }, e) => {
    const w = [[RANG[e ? 'oeilD' : 'oeilG'], 1]], s = e ? -1 : 1, R = r * 0.985, rond = (a, t) => { const st = Math.sin(t), x = st * Math.cos(a), y = st * Math.sin(a), z = Math.cos(t), k = 1 + 0.045 * adoucir(0.52, 0.1, t); return X.ajouter([c[0] + x * R * k, c[1] + y * R * k, c[2] + z * R * k], [x, y, z], w, [x, y, s], 1, 0, rien); };
    const pole = rond(0, 0); let av = null;
    for (let q = 1; q <= nr; q++) { const l = []; for (let k = 0; k < na; k++) l.push(rond((k / na) * TAU, 1.75 * (q / nr) ** 0.9)); if (av) X.coudre(av, l, true); else for (let k = 0; k < na; k++) X.t.push([pole, l[k], l[(k + 1) % na]]); av = l; }
  });
  return X;
}

/**
 * Barbe ou cheveux : la peau recopiée en couches de plus en plus hautes ; le nuanceur n'y garde que des brins.
 * densite(x, y, z) de 0 à 1 sur le visage de référence ; long : longueur en mètres ; chute : part qui tombe.
 */
export function poils(peauDe, nature, densite, long, couches, chute = 0.35) {
  const X = new Chair(nature), d = peauDe.poil.map((_, i) => densite(peauDe.c[3 * i], peauDe.c[3 * i + 1], peauDe.c[3 * i + 2])), T = peauDe.t.filter((t) => t.some((i) => d[i] > 0.25) && t.every((i) => peauDe.c[3 * i + 1] > 1.47 && part(peauDe.w[i], PARTS.tete) > 0.5));
  for (let k = 1; k <= couches; k++) {
    const h = k / couches, rang = new Map(), de = (i) => {
      let r = rang.get(i); if (r !== undefined) return r; const L = long * h * (0.25 + 0.75 * d[i]), n = [0, 1, 2].map((q) => peauDe.n0[3 * i + q]);
      r = X.ajouter([peauDe.p[3 * i] + n[0] * L, peauDe.p[3 * i + 1] + n[1] * L - chute * L * h * (nature === NATURE.barbe ? 2 : 1), peauDe.p[3 * i + 2] + n[2] * L], n, peauDe.w[i], [peauDe.c[3 * i], peauDe.c[3 * i + 1], peauDe.c[3 * i + 2]], mixer(0.55, 1, h), d[i], peauDe.x[i]); X.pli[r] = h; rang.set(i, r); return r;
    };
    for (const t of T) X.t.push(t.map(de));
  }
  return X;
}
export const barbePleine = (x, y, z) => barbeEn(x, y, z);
export const moustache = (x, y, z) => (y > 1.578 && Math.abs(x) < 0.036 ? barbeEn(x, y, z) : 0);
export const collier = (x, y, z) => barbeEn(x, y, z) * (Math.abs(x) > 0.05 || y < 1.562 ? 1 : 0) + 0.6 * moustache(x, y, z);
export { cheveuxEn };

/** Mesure du crâne, vu de son propre centre. */
export function mesurerTete(c, corps) {
  const zc = 0.03, P = Float64Array.from(corps.P, (x, i) => (i % 3 === 2 ? x - zc : x)), ye = corps.yeux[0].c[1];
  const E = envelopper(P, c.tris, (i) => c.poids[i] && part(c.poids[i], PARTS.tete) > 0.6 && P[3 * i + 1] > ye + 0.012, { y0: ye - 0.06, y1: ye + 0.16, pas: 0.01, n: 48 });
  let haut = -9; for (const i of c.corps) haut = Math.max(haut, P[3 * i + 1]); return { E, zc, ye, haut };
}
/** Bas du turban dans la direction a : haut sur le front, plus bas sur la nuque, au-dessus des oreilles. */
export const lisiere = (m, a) => m.ye + mixer(0.014, 0.05, adoucir(-0.9, 0.9, Math.cos(a)));
/** Turban : cinq tours d'étoffe qui se croisent, et une calotte plissée. */
export function turban(m, o = {}) {
  const X = new Piece(ZONES.coiffe), tours = o.tours ?? 5, n = o.n ?? 28, k0 = o.m ?? 8, gros = o.gros ?? 1, g = o.graine ?? 1, w = [[RANG.tete, 1]];
  const R = (y, a) => rayon(m.E, Math.min(y, m.haut - 0.045), a);
  for (let t = 0; t < tours; t++) {
    let av = null, un = null;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, y = lisiere(m, a) + 0.016 + 0.0165 * gros * t + 0.009 * Math.sin(a + t * 2.4 + g), e = (0.019 - 0.0012 * t) * gros * (1 + 0.16 * Math.sin(3 * a + t * 1.7 + g)), C = (R(y, a) + 0.4 * e + 0.004) * (1 - 0.035 * Math.max(0, t - 2)), l = [];
      for (let k = 0; k < k0; k++) { const b = (k / k0) * TAU, p = 1 + 0.1 * Math.sin(4 * b + 3 * a + t); l.push(X.sommet(Math.sin(a) * (C + e * Math.cos(b) * p), y + 0.86 * e * Math.sin(b) * p, Math.cos(a) * (C + e * Math.cos(b) * p) + m.zc, w, mixer(0.45, 1, adoucir(-0.6, 0.5, Math.cos(b))), 0, 0.7)); }
      if (av) X.coudre(av, l, true); else un = l; av = l;
    }
    X.coudre(av, un, true);
  }
  let av = null; const y1 = m.ye + 0.05 + 0.0165 * gros * tours, sommet = Math.max(m.haut + 0.012, y1 + 0.02);
  for (let r = 0; r < 5; r++) { const f = r / 5, l = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, C = (R(m.ye + 0.07, a) + 0.004) * Math.cos(f * 1.45) * (1 + 0.025 * Math.sin(8 * a + 5 * f + g)); l.push(X.sommet(Math.sin(a) * C, mixer(y1 - 0.02, sommet, Math.sin(f * 1.5)), Math.cos(a) * C + m.zc, w, mixer(0.6, 1, f), 0, 0.8)); } if (av) X.coudre(av, l, true); av = l; }
  const q = X.sommet(0, sommet, m.zc, w); for (let i = 0; i < n; i++) X.t.push([av[i], q, av[(i + 1) % n]]);
  return X;
}

/** Tourne vers l'extérieur les faces d'une pièce fabriquée, morceau par morceau : chaque île a son sens. */
export function orienter(X) {
  const chef = Array.from({ length: X.n }, (_, i) => i), tete = (i) => { while (chef[i] !== i) i = chef[i] = chef[chef[i]]; return i; }, S = new Map(); for (const [a, b, c] of X.t) { chef[tete(a)] = tete(b); chef[tete(b)] = tete(c); }
  for (const [i, t] of X.t.entries()) { const r = tete(t[0]); let q = S.get(r); if (!q) S.set(r, (q = { f: [], v: new Set(), s: 0 })); q.f.push(i); for (const x of t) q.v.add(x); }
  for (const q of S.values()) {
    let mx = 0, my = 0, mz = 0; for (const i of q.v) { mx += X.p[3 * i] / q.v.size; my += X.p[3 * i + 1] / q.v.size; mz += X.p[3 * i + 2] / q.v.size; }
    // Volume signé vu du milieu : positif quand les faces regardent dehors
    for (const f of q.f) { const [a, b, c] = X.t[f].map((i) => [X.p[3 * i] - mx, X.p[3 * i + 1] - my, X.p[3 * i + 2] - mz]); q.s += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]); }
    if (q.s < 0) for (const f of q.f) X.t[f].reverse();
  }
  return X;
}
export { normales, borner };
