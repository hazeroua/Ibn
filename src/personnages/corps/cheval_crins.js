// Crins des équidés. De près : de vraies mèches (cartes de brins, comme les barbes) qui pendent le long de l'encolure ;
// de loin : une nappe pleine, au même endroit.
import * as THREE from 'three';
import { melerOs, niveau, nuance, teinte, virer } from './batisseur.js';
import { BANDE } from './matiere.js';
import { TAU, adoucir, mixer } from './maths.js';
import { MORCEAUX, degager, pente, peser, poser, surMorceau, surTete } from './cheval_chair.js';

/** Point de la crête, u de 0 (garrot) à 1 (nuque). */
const surCrete = (u, e = 0) => poser(surMorceau(MORCEAUX.cou, 0.15 + 5.3 * u, 0), e, 0.06);
/** Axe du tronçon de queue, puis chute des crins : z selon la hauteur. */
const zQueue = (y) => -0.715 - 0.125 * adoucir(1.31, 1.1, y) - 0.05 * adoucir(1.1, 0.4, y);
const osQueue = (y) => (y > 1.17 ? melerOs('bassin', 'queue1', adoucir(1.32, 1.22, y)) : y > 0.92 ? melerOs('queue1', 'queue2', adoucir(1.17, 0.98, y)) : melerOs('queue2', 'queue3', adoucir(0.9, 0.66, y)));

/** Crins modelés en plein : foule et distance moyenne, et brosse de l'âne à toute distance. */
export function crinsPleins(b, c, r, o, detail) {
  if (detail > 1 && !o.ane) { souche(b, c); return; }
  const noir = c.crins, reflet = nuance(noir, '#a8744a', 0.3), sombre = nuance(noir, '#050304', 0.45);
  const crete = (u) => { const p = surCrete(u); return [p[1], p[2]]; };
  const tenir = (u, t) => { const k = adoucir(0.4, 0.65, u), e = Math.min(1, t); return ['crin1', (1 - k) * e, 'cou1', (1 - k) * (1 - e), 'crin2', k * e, 'cou2', k * (1 - e)]; };
  if (o.ane) {
    // Brosse courte et droite
    const n = niveau(detail, 5, 10, 24), m = niveau(detail, 2, 4, 6), C = Array.from({ length: n + 1 }, (_, i) => crete(i / n));
    b.grille(n, m, (i, j) => { const u = i / n, [y, z] = C[i], a = -1 + (2 * j) / m, h = (0.035 + 0.02 * Math.sin(u * Math.PI)) * (1 + 0.12 * Math.sin(u * 60)); return [a * 0.021 * (1 - 0.35 * (1 - a * a)), y - 0.02 + (1 - Math.abs(a) ** 2.5) * (h + 0.015), z + 0.01 - (1 - a * a) * 0.02]; }, noir, (i) => tenir(i / n, 0), { ferme: false, nuancer: (i, j, p, k) => virer(k, reflet, 0.3 + 0.3 * Math.sin(i * 2.6)) });
  } else {
    // Une seule nappe souple versée à droite, ondulée en grosses mèches, plus un petit revers à gauche.
    const n = niveau(detail, 7, 14, 30), T = niveau(detail, [-0.25, 0, 0.5, 1], [-0.35, 0, 0.35, 0.7, 1], [0, 1]), decal = r() * 6, C = Array.from({ length: n + 1 }, (_, i) => crete(i / n));
    const meche = (u, t) => Math.sin(u * 44 + decal + 1.6 * t + 1.2 * Math.sin(u * 13));
    b.grille(n, T.length - 1, (i, j) => {
      const u = i / n, t = T[j], [y, z] = C[i], w = detail ? meche(u, t) : 0, at = Math.abs(t);
      const lg = (0.24 + 0.12 * Math.sin(u * Math.PI)) * adoucir(-0.12, 0.12, u) * adoucir(1.1, 0.9, u) * (1 + 0.24 * w * at), cote = t < 0 ? 1 : -1;
      const p = [cote * (0.012 + 0.09 * Math.sin(Math.min(1, at * 1.25) * 1.5)), y + 0.014 * (1 - at) - lg * at ** 1.15, z - 0.025 * at + 0.02 * at * Math.cos(u * 22 + decal)];
      return at > 0.1 ? degager(p, 0.012 + 0.01 * w * at) : p;
    }, noir, (i, j) => tenir(i / n, Math.abs(T[j])), { ferme: false, nuancer: (i, j, p, k) => { const w = meche(i / n, T[j]) * Math.min(1, 0.35 + Math.abs(T[j])); virer(k, w > 0 ? reflet : sombre, 0.55 * Math.abs(w)); } });
    // Toupet entre les oreilles
    const P = [[0.0, 0.03, 0.4, 0.014], [0.03, 0.062, 0.7, 0.017], [0.075, 0.078, 1, 0.013], [0.125, 0.079, 1.3, 0.001]];
    b.meche(P.map(([l, v, k, e], i) => [...surTete(l, v, -0.008 * k), e, ['toupet', i / 3, 'tete', 1 - i / 3]]), { n: niveau(detail, 3, 4, 6), sub: 1, couleur: noir, aplat: 0.55, ref: [0, 0.6, 0.8] });
  }
  if (o.ane && detail > 1) { b.fuseau([[1.31, 0.026], [1.2, 0.022], [1.0, 0.018], [0.8, 0.017], [0.7, 0.02], [0.5, 0.004]].map(([y, w], i) => ({ c: [0, y, zQueue(y)], rx: w, av: w, incl: i < 1 ? -0.8 : 0, os: osQueue(y) })), { n: 9, sub: 3, couleur: c.robe, bas: false, haut: false, nuancer: (q, a, p, k) => virer(k, noir, adoucir(0.95, 0.75, p[1])) }); return; }
  // Queue : tronçon étroit, crins qui gonflent en mèches inégales puis s'affinent
  const Q = o.ane ? [[1.31, 0.024], [1.12, 0.018], [0.85, 0.016], [0.72, 0.034], [0.6, 0.03], [0.46, 0.004]] : [[1.31, 0.03], [1.24, 0.034], [1.1, 0.05], [0.9, 0.066], [0.7, 0.07], [0.52, 0.052], [0.4, 0.028], [0.29, 0.004]];
  const onde = (a, y) => Math.sin(a * 3 + y * 9 + 1.4 * Math.sin(y * 7));
  b.fuseau(Q.map(([y, w], i) => ({ c: [0.012 * Math.sin(y * 9), y, zQueue(y)], rx: w, av: w * 0.75, incl: i < 2 ? -0.8 : 0, os: osQueue(y) })), {
    n: niveau(detail, 4, 7, 14), sub: 1, couleur: noir, bas: false, haut: false, forme: (a, q) => 1 + (detail && !o.ane ? 0.2 * adoucir(1.2, 0.9, q.c[1]) * onde(a, q.c[1]) : 0),
    nuancer: (q, a, p, k) => { if (o.ane) virer(k, c.robe, adoucir(0.78, 0.95, p[1])); const w = onde(a, p[1]); virer(k, w > 0 ? reflet : sombre, 0.45 * Math.abs(w)); },
  });
}

/** Pied des crins : une arête basse sur la crête et le tronçon de la queue, pour qu'on ne voie jamais la peau entre deux mèches. */
function souche(b, c) {
  const n = 26, noir = nuance(c.crins, '#050304', 0.25), C = Array.from({ length: n + 1 }, (_, i) => surCrete(i / n, -0.004));
  b.grille(n, 4, (i, j) => { const p = C[i], a = j / 2 - 1; return [a * 0.024, p[1] + 0.02 * (1 - a * a) - 0.012 * a * a, p[2]]; }, noir, (i) => peser(0, C[i][1], C[i][2]), { ferme: false });
  b.fuseau([[1.315, 0.03], [1.26, 0.034], [1.17, 0.034], [1.0, 0.032], [0.85, 0.022], [0.72, 0.004]].map(([y, w], i) => ({ c: [0, y, zQueue(y)], rx: w, av: w * 0.8, incl: i < 2 ? -0.8 : 0, os: osQueue(y) })), { n: 8, sub: 2, couleur: noir, bas: false, haut: false });
}

export class Meches {
  constructor(rang) { this.rang = rang; this.p = []; this.n = []; this.c = []; this.uv = []; this.si = []; this.sw = []; this.f = []; }
  /** pts : chemin [x, y, z] ; cote, face : direction de la largeur et normale, par point ; l : largeur ; os(t, point) : pesée. */
  carte(pts, cote, face, l, bande, racine, pointe, os, miroir) {
    const m = pts.length - 1, base = this.p.length / 3, u0 = (bande + 0.02) / BANDE.total, u1 = (bande + 0.98) / BANDE.total;
    pts.forEach((q, i) => {
      const t = i / m, w = (l / 2) * (0.62 + 1.1 * t - 1.15 * t * t), a = cote[i], N = face[i], o = os(t, q), liste = typeof o === 'string' ? [o, 1] : o; let s = 0; for (let k = 1; k < liste.length; k += 2) s += liste[k];
      for (const e of [-1, 1]) {
        this.p.push(q[0] + a[0] * w * e, q[1] + a[1] * w * e, q[2] + a[2] * w * e); const x = N[0] + 0.4 * e * a[0], y = N[1] + 0.4 * e * a[1] + 0.1, z = N[2] + 0.4 * e * a[2], h = Math.hypot(x, y, z) || 1;
        this.n.push(x / h, y / h, z / h); this.uv.push((e < 0) !== miroir ? u0 : u1, 0.12 + 0.86 * t); for (let k = 0; k < 3; k++) this.c.push(mixer(racine[k], pointe[k], t));
        for (let k = 0; k < 4; k++) { this.si.push(liste[2 * k] ? this.rang.get(liste[2 * k]) : 0); this.sw.push(liste[2 * k] ? liste[2 * k + 1] / s : 0); }
      }
      if (i < m) { const k = base + 2 * i; this.f.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    });
  }
  geometrie() {
    const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('color', F(this.c, 3)); g.setAttribute('uv', F(this.uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(this.si), 4)); g.setAttribute('skinWeight', F(this.sw, 4)); g.setIndex(this.f);
    return g;
  }
}
export const unite = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Crinière versée à droite, toupet, queue, fanons : cartes de brins portées par le squelette. */
export function crinsMeches(rang, c, r, o) {
  const M = new Meches(rang), A = teinte(c.crins), B = teinte(nuance(c.crins, '#8a5c38', 0.3));
  const ton = (k = 1) => { const e = (0.7 + 0.75 * r()) * k, f = r() ** 2; return [A.map((x) => x * e * 0.7), A.map((x, i) => mixer(x, B[i], 0.35 + 0.6 * f) * e * 1.15)]; };
  /** Une mèche qui part de p dans la direction d, tombe et glisse sur la peau sans y entrer. */
  const tomber = (p, d, l, seg, poids, garde, folie) => {
    const q = [...p], P = [[...q]], F = []; let g = pente(q[0], q[1], q[2]); F.push([g[0], g[1], g[2]]);
    for (let i = 0; i < seg; i++) { const pas = l / seg; for (let k = 0; k < 3; k++) q[k] += d[k] * pas; degager(q, garde); d[0] *= 0.55; d[2] *= 0.7; g = pente(q[0], q[1], q[2]); P.push([...q]); F.push([g[0], g[1], g[2]]); d[1] -= poids; d[0] += (r() - 0.5) * folie; d[2] += (r() - 0.5) * folie; d = unite(d); }
    const C = P.map((_, i) => { const a = P[Math.max(0, i - 1)], e = P[Math.min(seg, i + 1)]; return unite(croix(F[i], [e[0] - a[0], e[1] - a[1], e[2] - a[2]])); });
    return [P, C, F];
  };
  if (!o.ane) {
    for (let i = 0; i < 270; i++) {
      const u = 0.02 + 0.97 * ((i * 0.618) % 1), s = r() < 0.86 ? -1 : 1, p = surCrete(u, 0.002), fond = i < 110, l = (0.27 + 0.15 * Math.sin(Math.PI * Math.min(1, u * 1.1))) * (0.7 + 0.5 * r()) * (s > 0 ? 0.6 : 1) * adoucir(-0.1, 0.12, u); p[0] += s * 0.012 * r();
      const base = peser(0, p[1], p[2]), bout = melerOs('crin1', 'crin2', adoucir(0.4, 0.65, u)), [a, b] = ton(fond ? 0.65 : 1), libre = mixer(0.12, 0.8, adoucir(0.04, 0.5, u)); // près du garrot, le vent n'a presque pas de prise
      const [P, C, F] = tomber(p, unite([s * (0.7 + 0.5 * r()), 0.12 + 0.35 * r(), -0.15 + 0.4 * (r() - 0.5)]), l, 6, 0.8, fond ? 0.007 : 0.012 + 0.016 * r(), 0.16);
      M.carte(P, C, F, fond ? 0.09 : 0.045 + 0.035 * r(), fond ? BANDE.fourrure : r() < 0.12 ? BANDE.folles : BANDE.cheveux, a, b, (t) => melerOs(base, bout, libre * Math.min(1, t ** 1.4 * 1.15)), r() < 0.5);
    }
    // Toupet : il tombe entre les yeux, un peu de côté
    for (let i = 0; i < 22; i++) {
      const x = (r() - 0.5) * 0.05, p = poser(surTete(-0.005 + 0.02 * r(), 0.04, x), 0.004, 0.06), [P, C, F] = tomber(p, unite([x * 6 - 0.1, 0.05, 0.6]), 0.15 + 0.09 * r(), 6, 0.75, 0.006 + 0.008 * r(), 0.14), [a, b] = ton();
      M.carte(P, C, F, 0.026 + 0.018 * r(), BANDE.cheveux, a, b, (t) => melerOs('tete', 'toupet', t * 0.9), r() < 0.5);
    }
  }
  // Queue : les crins naissent le long du tronçon, gonflent, puis se resserrent en pointe
  const ane = !!o.ane;
  for (let i = 0; i < (ane ? 34 : 190); i++) {
    const v = r() ** 1.3, y0 = ane ? 0.82 - 0.14 * v : 1.31 - 0.6 * v, y1 = ane ? 0.42 + 0.14 * r() : 0.24 + 0.3 * r() ** 1.2, ph = r() * TAU, large = (0.35 + 0.65 * Math.sqrt(r())) * (ane ? 0.5 : 1), seg = ane ? 3 : 7, P = [], C = [], F = [], onde = r() * 6, [a, b] = ton(large < 0.6 ? 0.7 : 1), sx = Math.sin(ph), cz = Math.cos(ph);
    for (let k = 0; k <= seg; k++) {
      const t = k / seg, y = mixer(y0, y1, t), R = large * (0.022 + 0.062 * adoucir(1.28, 0.85, y)) * (1 - 0.7 * adoucir(0.62, 0.25, y)) * adoucir(-0.25, 0.3, t), w = 0.011 * Math.sin(onde + t * 5) * t;
      P.push([sx * R + w, y, zQueue(y) + (cz * R * 0.85 - 0.012 * t) + w * 0.6]); C.push([cz, 0, -sx]); F.push(unite([sx, 0.15, cz]));
    }
    M.carte(P, C, F, 0.045 + 0.035 * r(), r() < 0.08 ? BANDE.folles : BANDE.cheveux, a, b, (t, q) => osQueue(q[1]), r() < 0.5);
  }
  // Fanons légers derrière les boulets
  const D = teinte(c.membres);
  for (const [n, x, z] of [['bouletAG', 0.145, 0.372], ['bouletAD', -0.145, 0.372], ['bouletPG', 0.14, -0.66], ['bouletPD', -0.14, -0.66]]) for (let i = 0; i < 5; i++) {
    const e = (r() - 0.5) * 0.04, T = c.balzanes?.includes(n.slice(6)) ? teinte('#a89c86') : D, k = 0.8 + 0.5 * r(), [P, C, F] = tomber(poser([x + e, 0.19 + 0.03 * r(), z], 0.001, 0.05), unite([e * 4, -1, -0.3]), 0.018 + 0.012 * r(), 2, 0.3, 0.0015, 0.05);
    M.carte(P, C, F, 0.02, BANDE.fourrure2, T.map((q) => q * k * 0.8), T.map((q) => q * k * 1.2), () => n, r() < 0.5);
  }
  return M.geometrie();
}
