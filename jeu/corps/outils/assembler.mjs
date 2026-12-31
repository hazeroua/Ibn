// Réunit les morceaux d'un corps en deux surfaces, la chair et l'habit, avec leurs niveaux de détail, et les range pour Godot.
import fs from 'node:fs';
import { simplifier } from '../../../outils/simplifier.mjs';
import { croix, point, unite } from './maths.mjs';
import { normales } from './chair.mjs';
import { NATURE } from './tete.mjs';

const demiF = new Float32Array(1), demiI = new Uint32Array(demiF.buffer);
/** Nombre à virgule sur 16 bits. */
function demi(x) { demiF[0] = x; const i = demiI[0], s = (i >>> 16) & 0x8000, e = ((i >>> 23) & 255) - 112, m = i & 0x7fffff; if (e <= 0) return e < -10 ? s : s | (((m | 0x800000) >> (14 - e)) + 1 >> 1); return e >= 31 ? s | 0x7bff : s | (e << 10) | (m >> 13); }
const octet = (x) => Math.max(0, Math.min(255, Math.round(x * 255)));
/** Hors d'atteinte des écrans, les niveaux changent vers 10, 26 et 45 m (taille d'erreur admise, en mètres). */
const ERREURS = [0.0146, 0.038, 0.066];

/** N, T, B d'un sommet : les expressions sont rangées dans ce repère, qui tourne avec les os. */
function tangente(n) { return unite(croix(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n)); }

/**
 * pieces : Piece[] ou Chair[]. chair : vrai pour la peau, les yeux et les poils. seuils : triangles voulus par niveau de détail.
 * Repère retourné vers -Z, faces dans le sens de Godot.
 */
export function surface(pieces, chair, seuils, importance = () => 1, { erreurs = ERREURS, brins: maxi = 0 } = {}) {
  const n = pieces.reduce((s, p) => s + p.n, 0), nx = chair ? pieces[0].x[0].length : 0;
  const S = { p: new Float32Array(3 * n), n: new Float32Array(3 * n), tan: new Float32Array(4 * n), c: new Uint8Array(4 * n), uv: new Float32Array(2 * n), uv2: new Float32Array(2 * n), os: new Int32Array(4 * n), w: new Float32Array(4 * n), x: Array.from({ length: nx }, () => new Uint16Array(4 * n)) };
  const T = [], fins = []; let d = 0;
  for (const X of pieces) {
    const N = chair ? X.n0 : normales(Float64Array.from(X.p), X.t), brins = chair && X.nature >= NATURE.barbe;
    for (let i = 0; i < X.n; i++) {
      const o = d + i, q = [X.p[3 * i], X.p[3 * i + 1], X.p[3 * i + 2]], nn = [N[3 * i], N[3 * i + 1], N[3 * i + 2]], nj = [-nn[0], nn[1], -nn[2]], t = tangente(nj), b = croix(nj, t);
      S.p.set([-q[0], q[1], -q[2]], 3 * o); S.n.set(nj, 3 * o); S.tan.set([...t, 1], 4 * o);
      if (chair) { const c = [X.c[3 * i], X.c[3 * i + 1], X.c[3 * i + 2]]; S.uv.set([c[0], c[1]], 2 * o); S.uv2.set([c[2], 0], 2 * o); S.c.set([octet(X.ao[i]), octet(X.poil[i]), octet(brins ? X.pli[i] : 0), X.nature * 64], 4 * o); X.x[i].forEach((v, k) => { const e = [-v[0], v[1], -v[2]]; S.x[k].set([demi(point(e, t) * 100), demi(point(e, b) * 100), demi(point(e, nj) * 100), 0], 4 * o); }); } // écarts en centimètres
      else { S.uv.set([q[0], q[1]], 2 * o); S.uv2.set([q[2], 0], 2 * o); S.c.set([octet(X.ao[i]), X.zone * 32, octet(X.bord[i]), octet(X.pli[i])], 4 * o); }
      X.w[i].forEach(([r, w], k) => { S.os[4 * o + k] = r; S.w[4 * o + k] = w; });
    }
    for (const t of X.t) (brins ? fins : T).push(t.map((i) => i + d)); d += X.n;
  }
  const P = Float64Array.from(S.p), poil = maxi && fins.length > maxi ? simplifier(fins, [P], [maxi])[0] : fins;
  const base = T.length, buts = maxi ? [seuils[0] - poil.length, ...seuils.slice(1)] : seuils, niveaux = simplifier(T, [P], buts.map((s) => Math.min(base, s)), (i) => importance(S, i)), plat = (l) => Int32Array.from(l.flatMap(([a, b, c]) => [a, c, b]));
  // Les poils en couches ne servent que de près
  S.index = plat([...niveaux[0], ...poil]); S.lods = niveaux.slice(1).map((l, k) => [erreurs[k], plat(l)]);
  S.triangles = [niveaux[0].length + poil.length, ...niveaux.slice(1).map((l) => l.length)]; return tasser(S);
}
/** Ne garde que les sommets employés : la carte graphique plie tous ceux qu'on lui donne, même inutiles. */
function tasser(S) {
  const rang = new Map(); for (const l of [S.index, ...S.lods.map((x) => x[1])]) for (let i = 0; i < l.length; i++) { let r = rang.get(l[i]); if (r === undefined) rang.set(l[i], (r = rang.size)); l[i] = r; }
  const ordre = [...rang.keys()], trier = (t, k) => { const r = new t.constructor(k * ordre.length); ordre.forEach((o, i) => { for (let j = 0; j < k; j++) r[k * i + j] = t[k * o + j]; }); return r; };
  for (const [n, k] of [['p', 3], ['n', 3], ['tan', 4], ['c', 4], ['uv', 2], ['uv2', 2], ['os', 4], ['w', 4]]) S[n] = trier(S[n], k);
  S.x = S.x.map((x) => trier(x, 4)); return S;
}

/** Fichier de passage : longueur de l'entête, entête JSON, tableaux. Lu une fois par fabriquer_ressources.gd. */
export class Colis {
  constructor() { this.b = []; this.o = 0; this.tete = { maillages: {}, clips: {}, gens: {} }; }
  ranger(t) { const reste = this.o % 4; if (reste) { this.b.push(Buffer.alloc(4 - reste)); this.o += 4 - reste; } const r = [t.constructor.name, this.o, t.byteLength]; this.b.push(Buffer.from(t.buffer, t.byteOffset, t.byteLength)); this.o += t.byteLength; return r; }
  maillage(nom, S) { this.tete.maillages[nom] = { ...Object.fromEntries(['p', 'n', 'tan', 'c', 'uv', 'uv2', 'os', 'w', 'index'].map((k) => [k, this.ranger(S[k])])), x: S.x.map((x) => this.ranger(x)), lods: S.lods.map(([e, l]) => [e, this.ranger(l)]), triangles: S.triangles }; }
  ecrire(fichier) { const j = Buffer.from(JSON.stringify(this.tete)), l = Math.ceil(j.length / 4) * 4, h = Buffer.alloc(4 + l, 32); h.writeUInt32LE(l, 0); j.copy(h, 4); fs.writeFileSync(fichier, Buffer.concat([h, ...this.b])); return (4 + l + this.o) / 1024; }
}
