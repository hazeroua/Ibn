import {tombe} from '../tombe.js';
// Mailles modelées : formes arrondies à normales lisses, doublées au besoin d'une version simple pour le lointain.
import * as THREE from 'three';
import { melange, rvb, ton } from './outils.js';
import { MATIERES } from '../../coeur/matieres.js';

const PLI = 0.62; // cosinus au-delà duquel deux facettes voisines se fondent
const borne = (v, a, b) => Math.min(b, Math.max(a, v));
const mel3 = (a, b, t) => { const s = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; s.m = a.m; return s; };
const unite = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/**
 * Pile de transformations partagée par toutes les couches d'un chantier. `matieres` : matière que prend, dans chaque
 * couche, une couleur qui n'en porte pas (g : murs, d : objets, f : finitions, t : tissus, l : lueurs).
 */
export class Repere {
  constructor() { this.pile = []; this.m = new THREE.Matrix4(); this.e = this.m.elements; this.matieres = { g: MATIERES.chaux, d: MATIERES.laine, f: MATIERES.chaux_lisse, t: MATIERES.laine, l: 0 }; }
  pose(x, y, z, ry = 0, rx = 0, rz = 0, ech = 1) {
    this.pile.push(this.m);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
    const l = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(ech, ech, ech));
    this.m = this.m.clone().multiply(l); this.e = this.m.elements;
  }
  fin() { this.m = this.pile.pop(); this.e = this.m.elements; }
}

/** Galbe un profil [[rayon, y, couleur?], …] : la courbe passe par les points et s'arrondit entre eux. */
function galber(profil, coul, sub) {
  const p = profil.map(([r, y, k = coul]) => [r, y, rvb(k)]), s = [];
  const f = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < sub; k++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], t = k / sub;
    s.push([Math.max(0, f(a[0], b[0], c[0], d[0], t)), f(a[1], b[1], c[1], d[1], t), mel3(b[2], c[2], t)]);
  }
  s.push(p[p.length - 1]);
  return s;
}

/**
 * Triangles indépendants, une couleur et une normale par sommet, poids de vent facultatif.
 * `double` : chaque forme est aussi écrite, en version simple, dans `loin`.
 */
export class Maille {
  constructor(repere = new Repere(), { double = false, vent = false, couche = 'd' } = {}) {
    this.repere = repere; this.couche = couche; this.mat = null; this.n = 0; this.place = 0; this.pos = this.nor = this.cou = null; this.ven = null; this.vent = vent;
    this.simple = false; this.loin = null;
    if (double) { this.loin = new Maille(repere, { vent, couche }); this.loin.simple = true; }
  }
  get triangles() { return this.n / 3; }
  pose(...a) { this.repere.pose(...a); return this; }
  fin() { this.repere.fin(); return this; }
  /** Dessine `f` de près seulement. */
  seul(f) { const l = this.loin; this.loin = null; f(this); this.loin = l; return this; }
  /** Dessine `f` de loin seulement. */
  lointain(f) { if (this.loin) f(this.loin); return this; }

  agrandir(n) {
    if (n <= this.place) return;
    const p = Math.max(n, this.place * 2, 192), copie = (T, a, k) => { const b = new T(p * k); if (a) b.set(a); return b; };
    this.pos = copie(Float32Array, this.pos, 3); this.nor = copie(Int8Array, this.nor, 3); this.cou = copie(Float32Array, this.cou, 3); this.mat = copie(Uint8Array, this.mat, 1);
    if (this.vent) this.ven = copie(Float32Array, this.ven, 1);
    this.place = p;
  }
  /** Ajoute les triangles d'une autre maille, tels quels. */
  joindre(m) {
    if (!m.n) return this;
    this.agrandir(this.n + m.n);
    this.pos.set(m.pos.subarray(0, m.n * 3), this.n * 3); this.nor.set(m.nor.subarray(0, m.n * 3), this.n * 3); this.cou.set(m.cou.subarray(0, m.n * 3), this.n * 3); this.mat.set(m.mat.subarray(0, m.n), this.n);
    if (this.vent) this.ven.set(m.ven.subarray(0, m.n), this.n);
    if (m.metier) for (const [i,t] of m.metier) (this.metier ??= new Map()).set(this.n+i,t);
    this.n += m.n;
    return this;
  }
  /** Triangle à normales données (repère local) : il se retourne seul pour leur faire face. `c` : triplets. */
  facette(a, b, c, na, nb, nc, ca, cb, cc) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (x * x + y * y + z * z < 1e-14) return;
    if (x * (na[0] + nb[0] + nc[0]) + y * (na[1] + nb[1] + nc[1]) + z * (na[2] + nb[2] + nc[2]) < 0) { this.poser(a, na, ca); this.poser(c, nc, cc); this.poser(b, nb, cb); } else { this.poser(a, na, ca); this.poser(b, nb, cb); this.poser(c, nc, cc); }
  }
  /** Quadrilatère à normales données. */
  pan(a, b, c, d, na, nb, nc, nd, ca, cb = ca, cc = ca, cd = ca) { this.facette(a, b, c, na, nb, nc, ca, cb, cc); this.facette(a, c, d, na, nc, nd, ca, cc, cd); return this; }
  poser(p, n, c) {
    if (this.n >= this.place) this.agrandir(this.n + 1);
    const e = this.repere.e, i = this.n * 3, x = p[0], y = p[1], z = p[2], u = n[0], v = n[1], w = n[2];
    this.pos[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; this.pos[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; this.pos[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    const nx = e[0] * u + e[4] * v + e[8] * w, ny = e[1] * u + e[5] * v + e[9] * w, nz = e[2] * u + e[6] * v + e[10] * w, l = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    this.nor[i] = nx * l; this.nor[i + 1] = ny * l; this.nor[i + 2] = nz * l;
    this.cou[i] = c[0]; this.cou[i + 1] = c[1]; this.cou[i + 2] = c[2]; this.mat[this.n] = c.m ?? this.repere.matieres[this.couche];
    if (this.vent) this.ven[this.n] = p[3] || 0;
    // Les coordonnées de tissage suivent chaque sommet, y compris si facette inverse le triangle.
    if (p.tissage) (this.metier ??= new Map()).set(this.n,p.tissage);
    this.n++;
  }
  /** Triangle plan, sommets dans le sens direct vu de l'extérieur. */
  tri(a, b, c, ca, cb = ca, cc = ca) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    ca = rvb(ca); cb = rvb(cb); cc = rvb(cc);
    this.poser(a, n, ca); this.poser(b, n, cb); this.poser(c, n, cc);
    this.loin?.tri(a, b, c, ca, cb, cc);
    return this;
  }
  /** Quadrilatère plan, sommets dans le sens direct vu de l'extérieur. */
  quad(a, b, c, d, ca, cb = ca, cc = ca, cd = ca) { return this.tri(a, b, c, ca, cb, cc).tri(a, c, d, ca, cc, cd); }

  /**
   * Boîte centrée en x, z et posée sur y, arêtes usées. `haut` : couleur du sommet (dégradé). `faces` parmi E O S N H B.
   * `arr` : rayon d'usure ; par défaut, selon la taille.
   */
  boite(x, y, z, lx, ly, lz, coul, { haut = coul, dessus = haut, faces = 'EOSNH', arr, plein = false, parement = false } = {}) {
    this.loin?.boite(x, y, z, lx, ly, lz, coul, { haut, dessus, faces, plein, parement });
    const m = Math.min(lx, ly, lz), b = this.simple ? 0 : arr ?? Math.min(0.13, m * 0.17), c0 = rvb(coul), c1 = rvb(haut), cd = rvb(dessus);
    const X = [x - lx / 2, x + lx / 2], Y = [y, y + ly], Z = [z - lz / 2, z + lz / 2], f = { x: [faces.includes('O'), faces.includes('E')], y: [faces.includes('B'), faces.includes('H')], z: [faces.includes('N'), faces.includes('S')] };
    // Sur le gros œuvre, « faces » choisit les arêtes exposées à l'usure.
    // Les tranches non usées doivent se raccorder au profil exact du biseau.
    // Un parement est adossé au mur plein de la seconde matière.
    const fermer = plein || (!parement && this.couche === 'g') ||
      (!this.simple && this.couche === 'd' && Math.max(lx, lz) >= .9 && ly >= .04 && faces === 'EOSNH');
    if (b < 0.013) {
      if (fermer) for (const masque of Object.values(f)) masque.fill(true);
      const [a, B] = X, [g, d] = Z, h = Y[1];
      const q = (p1, p2, p3, p4, n, k0, k1) => this.pan(p1, p2, p3, p4, n, n, n, n, k0, k0, k1, k1);
      if (f.z[1]) q([a, y, d], [B, y, d], [B, h, d], [a, h, d], [0, 0, 1], c0, c1); if (f.z[0]) q([B, y, g], [a, y, g], [a, h, g], [B, h, g], [0, 0, -1], c0, c1);
      if (f.x[1]) q([B, y, d], [B, y, g], [B, h, g], [B, h, d], [1, 0, 0], c0, c1); if (f.x[0]) q([a, y, g], [a, y, d], [a, h, d], [a, h, g], [-1, 0, 0], c0, c1);
      if (f.y[1]) q([a, h, d], [B, h, d], [B, h, g], [a, h, g], [0, 1, 0], cd, cd); if (f.y[0]) q([a, y, g], [B, y, g], [B, y, d], [a, y, d], [0, -1, 0], c0, c0);
      return this;
    }
    // Trois points par coin, un par face qui s'y rencontre ; les chanfreins relient ces points avec les normales des faces
    const P = [], bord = ton(haut, 1.07);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
      const u = f.x[i] ? b * (i ? -1 : 1) : 0, v = f.y[j] ? b * (j ? -1 : 1) : 0, w = f.z[k] ? b * (k ? -1 : 1) : 0;
      P[i * 4 + j * 2 + k] = [[X[i], Y[j] + v, Z[k] + w], [X[i] + u, Y[j], Z[k] + w], [X[i] + u, Y[j] + v, Z[k]]];
    }
    const N = [[-1, 0, 0], [1, 0, 0]], M = [[0, -1, 0], [0, 1, 0]], O = [[0, 0, -1], [0, 0, 1]], K = [c0, c1], p = (i, j, k) => P[i * 4 + j * 2 + k];
    for (let s = 0; s < 2; s++) {
      if (f.x[s]) { const n = N[s]; this.pan(p(s, 0, 0)[0], p(s, 0, 1)[0], p(s, 1, 1)[0], p(s, 1, 0)[0], n, n, n, n, c0, c0, c1, c1); }
      if (f.z[s]) { const n = O[s]; this.pan(p(0, 0, s)[2], p(1, 0, s)[2], p(1, 1, s)[2], p(0, 1, s)[2], n, n, n, n, c0, c0, c1, c1); }
      if (f.y[s]) { const n = M[s], c = s ? cd : c0; this.pan(p(0, s, 0)[1], p(1, s, 0)[1], p(1, s, 1)[1], p(0, s, 1)[1], n, n, n, n, c); }
      for (let t = 0; t < 2; t++) {
        if (f.x[s] && f.z[t]) this.pan(p(s, 0, t)[0], p(s, 1, t)[0], p(s, 1, t)[2], p(s, 0, t)[2], N[s], N[s], O[t], O[t], c0, c1, c1, c0);
        if (f.x[s] && f.y[t]) { const c = t ? bord : c0; this.pan(p(s, t, 0)[0], p(s, t, 1)[0], p(s, t, 1)[1], p(s, t, 0)[1], N[s], N[s], M[t], M[t], K[t], K[t], c, c); }
        if (f.z[s] && f.y[t]) { const c = t ? bord : c0; this.pan(p(0, t, s)[2], p(1, t, s)[2], p(1, t, s)[1], p(0, t, s)[1], O[s], O[s], M[t], M[t], K[t], K[t], c, c); }
        for (let q = 0; q < 2; q++) if (f.x[s] && f.y[q] && f.z[t]) { const e = p(s, q, t); this.facette(e[0], e[1], e[2], N[s], M[q], O[t], K[q], q ? bord : c0, K[q]); }
      }
    }
    if (fermer) {
      const axes = [f.x,f.y,f.z], normales = [N,M,O];
      for (let d=0; d<3; d++) for (let s=0; s<2; s++) {
        if (axes[d][s]) continue;
        const a=(d+1)%3, z=(d+2)%3, n=normales[d][s], contour=[];
        for (const [i,j] of [[0,0],[1,0],[1,1],[0,1]]) {
          const t=[]; t[d]=s; t[a]=i; t[z]=j;
          const coin = p(...t);
          if (axes[a][i] && axes[z][j]) {
            if (i===j) contour.push(coin[a],coin[z]);
            else contour.push(coin[z],coin[a]);
          } else contour.push(coin[axes[a][i] ? a : z]);
        }
        const teinte = u => u[1] > y + ly*.5 ? c1 : c0;
        for (let i=2;i<contour.length;i++) {
          const [u,v,w]=[contour[0],contour[i-1],contour[i]];
          this.facette(u,v,w,n,n,n,teinte(u),teinte(v),teinte(w));
        }
      }
    }
    return this;
  }

  /** Tronc de pyramide droit : base lx × lz, sommet réduit du facteur k (0 = pointe). De près : coins ronds et flancs bombés. */
  tronc(x, y, z, lx, ly, lz, k, coul, haut = coul) {
    this.loin?.tronc(x, y, z, lx, ly, lz, k, coul, haut);
    const c0 = rvb(coul), c1 = rvb(haut);
    if (this.simple) {
      const b = [[-lx / 2, lz / 2], [lx / 2, lz / 2], [lx / 2, -lz / 2], [-lx / 2, -lz / 2]], q = (p, s, h) => [x + p[0] * s, y + h, z + p[1] * s];
      for (let i = 0; i < 4; i++) { const p = b[i], w = b[(i + 1) % 4]; if (k < 0.01) this.tri(q(p, 1, 0), q(w, 1, 0), [x, y + ly, z], c0, c0, c1); else this.quad(q(p, 1, 0), q(w, 1, 0), q(w, k, ly), q(p, k, ly), c0, c0, c1, c1); }
      if (k >= 0.01) this.quad(...b.map(p => q(p, k, ly)), c1);
      return this;
    }
    const petit = Math.min(lx, lz) < 1.3 && ly < 1.4, m = Math.min(lx, lz), r = petit ? m * 0.42 : Math.min(0.4, m * 0.12);
    const etages = k < 0.01 ? [[0, 1], [0.3, 0.86], [0.62, 0.55], [0.86, 0.24], [1, 0]] : petit ? [[0, 1], [0.45, 1 + (k - 1) * 0.32], [0.8, 1 + (k - 1) * 0.75], [0.95, k * 0.86], [1, k * 0.5], [1, 0]] : [[0, 1], [1 - Math.min(0.1, 0.15 / ly), 1 + (k - 1) * 0.95], [1, k * (1 - 0.3 / Math.max(1, m))], [1, 0]];
    return this.empiler(etages.map(([t, s]) => ({ y: y + t * ly, lx: lx * s, lz: lz * s, r: r * Math.max(s, 0.001), c: mel3(c0, c1, t) })), x, z, petit ? 1 : 2);
  }
  /** Empile des rectangles à coins ronds [{ y, lx, lz, r, c }] et les relie d'une peau lisse (arêtes vives si le profil casse). */
  empiler(rangs, x = 0, z = 0, sub = 2) {
    const n = 4 * (sub + 1), pts = rangs.map(e => { const a = []; for (let q = 0; q < 4; q++) for (let s = 0; s <= sub; s++) { const t = (q + s / sub) * Math.PI / 2, u = Math.cos(t), v = Math.sin(t), sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1; a.push([x + sx * (e.lx / 2 - e.r) + u * e.r, e.y, z + sz * (e.lz / 2 - e.r) + v * e.r, u, v]); } return a; });
    // Le premier rang est ouvert si le profil ne part pas de l'axe.
    // Une assise en surplomb laisse voir cette face depuis la rue.
    if (!this.simple && this.couche === 'g' && rangs[0].lx > .001 && rangs[0].lz > .001) {
      const N = [0,-1,0], c = rangs[0].c;
      for (let j = 1; j < n-1; j++)
        this.facette(pts[0][0],pts[0][j],pts[0][j+1],N,N,N,c,c,c);
    }
    const pente = []; // normale dans le plan du profil : [horizontale, verticale]
    for (let i = 0; i < rangs.length - 1; i++) { const a = rangs[i], b = rangs[i + 1], dy = b.y - a.y, dr = ((b.lx + b.lz) - (a.lx + a.lz)) / 4, l = Math.hypot(dy, dr) || 1; pente.push([dy / l, -dr / l]); }
    const joint = (i, j) => { const a = pente[i], b = pente[j]; if (!b || a[0] * b[0] + a[1] * b[1] < PLI) return a; return [a[0] + b[0], a[1] + b[1]]; };
    for (let i = 0; i < rangs.length - 1; i++) {
      const bas = joint(i, i - 1), som = joint(i, i + 1), A = pts[i], B = pts[i + 1], ca = rangs[i].c, cb = rangs[i + 1].c, N = (p, q) => [p[3] * q[0], q[1], p[4] * q[0]];
      for (let j = 0; j < n; j++) { const k = (j + 1) % n; this.pan(A[j], A[k], B[k], B[j], N(A[j], bas), N(A[k], bas), N(B[k], som), N(B[j], som), ca, ca, cb, cb); }
    }
    return this;
  }

  /**
   * Solide de révolution. `profil` : [[rayon, y, couleur?], …] de bas en haut. `galbe` : arrondit le profil entre ses points ;
   * 0 = prisme à pans vifs (fontaine octogonale). De près, le nombre de côtés suit la taille.
   */
  tour(x, y, z, profil, n, coul, depart = 0, galbe = 1) {
    this.loin?.tour(x, y, z, profil, n, coul, depart, galbe && 1);
    let R = 0; for (const p of profil) R = Math.max(R, p[0]);
    const vif = galbe === 0, N = this.simple || vif ? n : Math.max(n, borne(Math.round(3 + 8.4 * Math.sqrt(R)), 6, 28)), p = galbe > 1 ? galber(profil, coul, galbe) : profil.map(([r, h, k = coul]) => [r, h, rvb(k)]);
    const pente = []; for (let j = 0; j < p.length - 1; j++) { const dy = p[j + 1][1] - p[j][1], dr = p[j + 1][0] - p[j][0], l = Math.hypot(dy, dr) || 1; pente.push([dy / l, -dr / l]); }
    const joint = (i, j) => { const a = pente[i], b = pente[j]; if (!b || a[0] * b[0] + a[1] * b[1] < PLI) return a; return [a[0] + b[0], a[1] + b[1]]; };
    const cs = []; for (let i = 0; i <= N; i++) { const a = depart + (i / N) * Math.PI * 2; cs.push([Math.cos(a), Math.sin(a)]); }
    for (let j = 0; j < p.length - 1; j++) {
      const [r, h, k] = p[j], [q, H, K] = p[j + 1]; if (r < 1e-3 && q < 1e-3) continue;
      const bas = joint(j, j - 1), som = joint(j, j + 1);
      for (let i = 0; i < N; i++) {
        let [c0, s0] = cs[i], [c1, s1] = cs[i + 1]; const A = [x + c1 * r, y + h, z + s1 * r], B = [x + c0 * r, y + h, z + s0 * r], D = [x + c0 * q, y + H, z + s0 * q], E = [x + c1 * q, y + H, z + s1 * q];
        if (vif) { c0 = c1 = (c0 + c1) / 2; s0 = s1 = (s0 + s1) / 2; }
        const nA = [c1 * bas[0], bas[1], s1 * bas[0]], nB = [c0 * bas[0], bas[1], s0 * bas[0]], nD = [c0 * som[0], som[1], s0 * som[0]], nE = [c1 * som[0], som[1], s1 * som[0]];
        if (r < 1e-3) this.facette(A, D, E, nA, nD, nE, k, K, K); else if (q < 1e-3) this.facette(A, B, D, nA, nB, nD, k, k, K); else this.pan(A, B, D, E, nA, nB, nD, nE, k, k, K, K);
      }
    }
    return this;
  }
  cylindre(x, y, z, r, h, n, coul, r2 = r, haut = coul, ferme = true) {
    const b = Math.min(0.09, h * 0.2, r * 0.2); // arête haute adoucie
    return this.tour(x, y, z, ferme ? [...(this.couche === 'g' || r > .08 ? [[0, 0, coul]] : []), [r, 0, coul], [r + (r2 - r) * (1 - b / h), h - b, haut], [r2 - b, h, haut], [0, h, haut]] : [[r, 0, coul], [r2, h, haut]], n, coul, Math.PI / n);
  }
  /** Coupole : rayon r, hauteur h, n côtés, m rangs (au moins huit de près). */
  coupole(x, y, z, r, h, n, m, coul, haut = coul) {
    const profil = q => { const p = [[0, 0, coul]]; for (let j = 0; j <= q; j++) { const a = (j / q) * Math.PI / 2; p.push([j === q ? 0 : Math.cos(a) * r, Math.sin(a) * h, melange(coul, haut, j / q)]); } return p; };
    this.lointain(l => l.tour(x, y, z, profil(m), n, coul));
    return this.seul(p => p.tour(x, y, z, profil(this.simple ? m : Math.max(m, r > 1 ? 9 : 6)), n, coul));
  }
  /** Perche ronde entre deux points ; les bouts épais sont fermés. */
  poutre(a, b, e, coul, coul2 = coul) {
    this.loin?.poutre(a, b, e, coul, coul2);
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]);
    if (L < 1e-6) return this;
    const n = this.simple ? (e < 0.1 ? 3 : 4) : e < 0.047 ? 3 : borne(Math.round(4 + e * 11), 4, 12), R = e * (n < 5 ? 0.64 : 0.55), u = Math.abs(d[1]) / L > 0.9 ? [1, 0, 0] : [0, 1, 0], c0 = rvb(coul), c1 = rvb(coul2);
    const s = unite([u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]]), t = unite([d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]]), N = [];
    for (let i = 0; i <= n; i++) { const q = ((i + 0.5) / n) * Math.PI * 2, c = Math.cos(q), w = Math.sin(q); N.push([s[0] * c + t[0] * w, s[1] * c + t[1] * w, s[2] * c + t[2] * w]); }
    const P = (p, m) => [p[0] + m[0] * R, p[1] + m[1] * R, p[2] + m[2] * R], av = [d[0] / L, d[1] / L, d[2] / L], ar = [-av[0], -av[1], -av[2]], bout = !this.simple && (e >= 0.1 || (e >= .055 && L >= 1.25));
    for (let i = 0; i < n; i++) {
      const m = N[i], k = N[i + 1]; this.pan(P(a, m), P(a, k), P(b, k), P(b, m), m, k, k, m, c0, c0, c1, c1);
      if (bout && i > 0 && i < n-1) {
        this.facette(P(a,N[0]), P(a,m), P(a,k), ar, ar, ar, c0, c0, c0);
        this.facette(P(b,N[0]), P(b,m), P(b,k), av, av, av, c1, c1, c1);
      }
    }
    return this;
  }

  /** Pan de mur percé d'un arc, centré en x = 0, posé sur y = 0, d'épaisseur e selon z. De près : courbe fine et arêtes usées. */
  murArc({ l, h, e, ouv, hn, n = 8, coul, haut = coul, dedans = ton(coul, 0.78), brise = 1.1, cotes = false, retrait = [0, 0] }) {
    this.loin?.murArc({ l, h, e, ouv, hn, n: Math.min(n, 8), coul, haut, dedans, brise, cotes, retrait });
    const N = this.simple ? n : borne(Math.round(8 + ouv * 2.4), 11, 26), R = ouv / 2, f = e / 2, A = l / 2, c0 = rvb(coul), ch = rvb(haut), cd = rvb(dedans), k = y => mel3(c0, ch, borne(y / h, 0, 1));
    const b = this.simple ? 0 : Math.max(0, Math.min(0.07, e * 0.2, (l - ouv) * 0.2, ouv * 0.04)), H = h - b, A2 = cotes ? A - b : A;
    // Un bout peut s'arrêter contre une pile commune sans décentrer l'ouverture.
    const gauche = -A2 + retrait[0], droite = A2 - retrait[1];
    const sommet = h - Math.max(.06, 2.2 * b);
    // Contour de l'ouverture : pied gauche, courbe, pied droit ; [x, y, normale vers le vide]
    const bordure = [[-R, 0, 1, 0]];
    for (let i = 0; i <= N; i++) { const a = Math.PI - (i / N) * Math.PI, c = Math.cos(a), s = Math.sin(a), m = Math.hypot(c * brise, s) || 1; bordure.push([c * R, Math.min(sommet, hn + s * R * brise), -c * brise / m, -s / m]); }
    bordure.push([R, 0, -1, 0]);
    // Un même contour pour les deux rives, sans fente entre le pan
    // et l'intrados. L'usure s'éteint au pied et à la naissance.
    if (b) {
      const e0 = this.repere.e, phase = e0[12]*3.7+e0[14]*1.3;
      for(let i=2;i<=N;i++) {
        const p=bordure[i], usure=.143*b*Math.sin(i*8.6+phase);
        p[0]+=p[2]*usure;
        p[1]+=p[3]*usure;
      }
      for(const s of [-1,1]){
        const pied=Array.from({length:5},(_,i)=>[s*(R-.013*Math.abs(Math.sin(8*i+phase+s))),hn*(i+1)/6,-s,0]);
        if(s<0)bordure.splice(1,0,...pied);
        else bordure.splice(-1,0,...pied.reverse());
      }
    }
    const recul = p => [p[0] - p[2] * b, p[1] - p[3] * b];
    for (let i = 0; i < bordure.length - 1; i++) { // intrados et jambages
      const p = bordure[i], q = bordure[i + 1], u = [p[2], p[3], 0], v = [q[2], q[3], 0], g = f - b; if (Math.abs(p[1] - q[1]) + Math.abs(p[0] - q[0]) < 1e-5) continue;
      this.pan([p[0], p[1], -g], [q[0], q[1], -g], [q[0], q[1], g], [p[0], p[1], g], u, v, v, u, cd);
      if (b) for (const s of [1, -1]) { const w = [0, 0, s], [a, c] = recul(p), [d, o] = recul(q), t = ton(k(p[1]), 1.06), t2 = ton(k(q[1]), 1.06); this.pan([p[0], p[1], s * g], [q[0], q[1], s * g], [d, o, s * f], [a, c, s * f], u, v, w, w, cd, cd, t2, t); }
    }
    for (const s of [1, -1]) {
      const w = [0, 0, s], Q = (x0, y0, x1, y1, x2, y2, x3, y3) => this.pan([x0, y0, s * f], [x1, y1, s * f], [x2, y2, s * f], [x3, y3, s * f], w, w, w, w, k(y0), k(y1), k(y2), k(y3)), r = R + b;
      if (l > ouv + 0.01) {
        Q(gauche, 0, -r, 0, -r, H, gauche, H);
        Q(r, 0, droite, 0, droite, H, r, H);
      }
      for (let i = b ? 0 : 1; i < bordure.length - (b ? 1 : 2); i++) {
        if (b && (i<6 || i>=bordure.length-7)) {
          const p=bordure[i],q=bordure[i+1];
          const x=p[0]<0?-r:r;
          Q(x,p[1],recul(p)[0],p[1],recul(q)[0],q[1],x,q[1]);
          continue;
        }
        const [a, c] = recul(bordure[i]), [d, o] = recul(bordure[i + 1]); Q(a, Math.min(c, H), d, Math.min(o, H), d, H, a, H); }
      if (b) this.pan([gauche, H, s * f], [droite, H, s * f], [droite, h, s * (f - b)], [gauche, h, s * (f - b)], w, w, [0, 1, 0], [0, 1, 0], ch, ch, ton(ch, 1.06), ton(ch, 1.06));
      if (b && cotes) for (const q of [-1, 1]) this.pan([q * A2, 0, s * f], [q * A2, H, s * f], [q * A, H, s * (f - b)], [q * A, 0, s * (f - b)], w, w, [q, 0, 0], [q, 0, 0], c0, ch, ch, c0);
    }
    const g = f - b, V = [0, 1, 0];
    this.pan([gauche,h,g], [droite,h,g], [droite,h,-g], [gauche,h,-g], V,V,V,V,ch);
    const bas = [0,-1,0];
    for (const q of [-1,1]) {
      const W = [q,0,0], x = q < 0 ? gauche : droite, u = cotes ? q*A : x;
      // Tranche, socle et deux coins du chanfrein. Même profil à distance.
      this.pan([u,0,g],[u,0,-g],[u,H,-g],[u,H,g],W,W,W,W,c0,c0,ch,ch);
      this.pan([u,0,g],[u,0,-g],[q*R,0,-g],[q*R,0,g],bas,bas,bas,bas,c0);
      if (!b) continue;
      this.pan([u,H,g],[u,H,-g],[x,h,-g],[x,h,g],W,W,cotes?V:W,cotes?V:W,ch);
      for (const s of [-1,1]) {
        const Z = cotes ? [0,0,s] : W;
        this.facette([u,H,s*g],[x,h,s*g],[x,H,s*f],W,cotes?V:W,Z,ch,ch,ch);
        if (!cotes) this.pan([u,0,s*g],[u,H,s*g],[x,H,s*f],[x,0,s*f],W,W,W,W,c0,ch,ch,c0);
        this.pan([u,0,s*g],[x,0,s*f],[q*(R+b),0,s*f],[q*R,0,s*g],bas,bas,bas,bas,c0);
      }
    }
    return this;
  }

  /**
   * Tissu tendu entre quatre coins a b (haut) c d (bas). `creux` : affaissement ; `vent(u, v)` : poids 0..1 ; `coul(i, j)` pour les
   * rayures ; `pli` : profondeur des plis, qui s'ouvrent vers le bord libre (0 = tendu).
   */
  tissu(a, b, c, d, nu, nv, coul, creux = 0, vent = null, pli = null, tissage = null, perche = null) {
    this.loin?.tissu(a, b, c, d, nu, nv, coul, creux, vent, 0, tissage);
    const largeur = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), chute = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    const drapeau = !!vent && vent(1, 0.5) - vent(0, 0.5) > 0.5, P = this.simple ? 0 : pli ?? (drapeau ? 0.1 * Math.min(1.4, largeur * 0.5) : 0);
    const pend = !this.simple && !drapeau && (a[1]-d[1])>.30 && (a[1]-d[1])>.8*chute;
    const su = this.simple ? 1 : Math.max(1, Math.ceil((P ? borne(largeur / (drapeau ? 0.3 : 0.17), 5, 13) : creux || vent ? borne(largeur / 0.45, 2, 10) : 1) / nu)), sv = this.simple ? 1 : Math.max(1, Math.ceil((P || creux || vent ? borne(chute / 0.6, 2, 6) : 1) / nv)), NU = drapeau && !this.simple ? nu * 6 : pend ? (perche?22:Math.max(7,nu*su)) : nu*su;
    const avant=pend?Math.max(nv,perche?7:3):0, dos=pend?(perche?4:1):0,pliure=perche?4:2;
    const NV = pend?avant+dos+pliure:drapeau && !this.simple ? nv * 12 : nv * sv;
    const linge = !!vent && !drapeau && !tissage && Math.abs(vent(.5,1))>.5 && Math.abs(a[1]-d[1])>.35;
    const n0 = unite([(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])]), phase = a[0] * 3.1 + a[2] * 1.7;
    const pts = [], nor = [];
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      // Deux rangs resserrés sur les lisières pour le repli de couture.
      const bord = (i,n) => i===0 ? 0 : i===n ? 1 : .014 + .972*(i-1)/(n-2);
      const ourlet = !this.simple && drapeau;
      const u = ourlet ? bord(i,NU) : i/NU, v = ourlet ? bord(j,NV) : j/NV, m = q => (a[q] * (1 - u) + b[q] * u) * (1 - v) + (d[q] * (1 - u) + c[q] * u) * v;
      if(pend){
        const cote=j<dos?-1:j>dos+pliure?1:0;
        const t=cote<0?1-j/dos:cote>0?(j-dos-pliure)/avant:0;
        const angle=Math.PI*(borne(j-dos,0,pliure)/pliure-.5);
        const r=perche?.046:.018;
        const p=tombe(u,t,phase,largeur,r,perche?13:10),h=cote<0?t*(perche?.5+.33*Math.sin(phase):.18):t;
        const base=k=>(a[k]*(1-u)+b[k]*u)*(1-h)+(d[k]*(1-u)+c[k]*u)*h;
        const dx=(b[0]-a[0])/largeur,dz=(b[2]-a[2])/largeur;
        const section=Math.sin(angle)*p.ep+p.z*(perche?.63:.45);
        const biais=p.x*(perche?.59:.31);
        pts.push([base(0)+dx*biais-dz*section,
          base(1)+p.y*(perche?.76:.53)+r*Math.cos(angle)-creux*4*u*(1-u)*t,
          base(2)+dz*biais+dx*section,vent?.(u,t)*.43||0]);
        continue;
      }
      const o = P ? P * (drapeau ? u * Math.sin(u * largeur * 2.6 + v * 1.1 + phase) : (0.25 + 0.75 * v) * (Math.sin(u * largeur * 9 + phase) + 0.4 * Math.sin(u * largeur * 15.7 + v * 2 + phase * 2))) : 0;
      const coin = Math.pow(Math.abs(2*v-1),12) * Math.pow(u,42);
      const use = drapeau ? (.008 + .009*Math.sin(5*v+phase) + .034*coin) * u**25 : 0;
      const revers = ourlet && (j===1 || j===NV-1 || i===NU-1) ? .005*u : 0;
      const poids = (tissage ? .048*Math.sin(Math.PI*u) : 0)
        + (tissage || linge ? v*(.032*Math.sin(u*11+phase)+.018*Math.cos(u*7)) : 0);
      const chuteLibre = drapeau ? .13*u*u + .045*u*Math.sin(6*u+phase+v) + .03*coin*(1-2*v) : 0;
      pts.push([m(0) + n0[0] * o - use, m(1) + n0[1] * o - creux * 4 * u * (1 - u) - chuteLibre - poids,
        m(2) + n0[2] * o + revers, drapeau ? -1-u : vent ? vent(u, v) : 0]);
    }
    if (tissage) {
      const code=64*tissage.dessin+Math.round(largeur*10), long=32+Math.round(chute*10);
      pts.forEach((p,k)=>{p.tissage=[(k%(NU+1))/NU,pend?Math.abs(Math.floor(k/(NU+1))-dos-pliure)/avant:Math.floor(k/(NU+1))/NV,code,long];});
    }
    const L = NU + 1, pt = (i, j) => pts[borne(j, 0, NV) * L + borne(i, 0, NU)];
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      const p = pt(i - 1, j), q = pt(i + 1, j), r = pt(i, j - 1), s = pt(i, j + 1), x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], X = s[0] - r[0], Y = s[1] - r[1], Z = s[2] - r[2], k = [Y * z - Z * y, Z * x - X * z, X * y - Y * x];
      nor.push(Math.abs(k[0]) + Math.abs(k[1]) + Math.abs(k[2]) < 1e-9 ? [-n0[0], -n0[1], -n0[2]] : k);
    }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const couture = (drapeau || (linge||pend) && (j===0||j===NV-1)) && !this.simple && (i===0 || j===0 || j===NV-1 || i===NU-1);
      const couleur = typeof coul === 'function' ? coul(Math.floor(i*nu/NU), Math.floor((pend?Math.max(0,j-dos-pliure)/avant:j/NV)*nv)) : coul;
      const K = ton(couleur, pend && !tissage ? (j===NV-1||j===0?.97:1)*(1+.045*Math.sin(i*1.63+phase)) : couture ? (i===0 ? .6 : 1.28) : 1), q0 = ton(K, 1.08 - 0.12 * j / NV), q1 = ton(K, 1.08 - 0.12 * (j + 1) / NV), A = j * L + i, D = A + L;
      this.pan(pts[D], pts[D + 1], pts[A + 1], pts[A], nor[D], nor[D + 1], nor[A + 1], nor[A], q1, q1, q0, q0);
    }
    if (tissage && !this.simple) {
      const couleur=ton(tissage.frange,.93);
      for(let i=0;i<NU;i++) for(let j=0;j<6;j++){
        const pied=(t)=>pt(i,NV).map((a,k)=>a+(pt(i+1,NV)[k]-a)*(j+t)/6);
        const a=pied(.07),b=pied(.93),d=pied(.52);
        d[1]-=.078+.018*Math.sin(i*1.6+j*4.1); d[0]+=.009*Math.sin(i+phase);
        this.facette(a,b,d,nor[NV*L+i],nor[NV*L+i],nor[NV*L+i],couleur,couleur,couleur);
      }
    }
    if (drapeau && !this.simple) {
      // Trois brides sans poids de vent, fermées sur la hampe.
      for (const t of [.055,.51,.944]) {
        const y = a[1]*(1-t)+d[1]*t, x = a[0], z = a[2];
        const boucle = (i,h) => [x+.019+.094*Math.cos(i*Math.PI/6),y+h,z+.078*Math.sin(i*Math.PI/6)];
        for (let i=0;i<12;i++)
          this.quad(boucle(i,0),boucle(i+1,0),boucle(i+1,.022),boucle(i,.022),0xab8657);
      }
    }
    return this;
  }

  /** Deux pans bombés, pincés sous un passepoil. La piqûre centrale tire le dessus. */
  coussin(x, y, z, r, h, coul, clair = 1.12) {
    const n=24, phase=x*1.7+z*2.7;
    const c=ton(coul,.85); c.m=MATIERES.laine;
    this.lointain(m => m.tour(x,y,z,[[r*.73,0],[r,h*.47],[r*.75,h*.9],[0,h*.84]],8,c));
    const profil=[[.04,0,.54],[.66,0,.63],[.87,.13,.8],[.97,.35,.92],
      [.96,.445,.69],[1.01,.46,1.21],[1.01,.5,1.31],[.953,.52,.78],
      [.924,.67,1],[.79,.86,clair],[.56,.975,clair],[.32,.975,1.04],
      [.15,.89,.93],[.056,.76,.62],[.035,.8,1.1],[0,.8,1.05]];
    const rangs = profil.map(([k,t,f])=>Array.from({length:n},(_,i)=>{
      const a=i*2*Math.PI/n,u=Math.cos(a),v=Math.sin(a);
      const coin=4*u*u*v*v, pli=Math.sin(9*a+phase+4*t)+.47*Math.sin(11*a-phase);
      const rayon=k*r*(1+.275*coin**2+.023*Math.sin(3*a+phase)+.014*pli*k);
      const creux=k*(.055*coin+.034*pli+.035*Math.sin(a+phase));
      return {p:[x+u*rayon,y+h*t*(1-creux),z+v*rayon*.94],c:ton(c,f*(1-.055*k*pli))};
    }));
    const point=(i,j)=>rangs[borne(j,0,rangs.length-1)][(i+n)%n];
    for(let j=0;j<rangs.length;j++)for(let i=0;i<n;i++){
      const u=point(i+1,j).p.map((v,k)=>v-point(i-1,j).p[k]);
      const v=point(i,j+1).p.map((v,k)=>v-point(i,j-1).p[k]);
      point(i,j).n=j===rangs.length-1?[0,1,0]:unite([v[1]*u[2]-v[2]*u[1],v[2]*u[0]-v[0]*u[2],v[0]*u[1]-v[1]*u[0]]);
    }
    for(let j=1;j<rangs.length;j++)for(let i=0;i<n;i++){
      const t=[point(i,j-1),point(i,j),point(i+1,j),point(i+1,j-1)];
      this.pan(...t.map(o=>o.p),...t.map(o=>o.n),...t.map(o=>o.c));
    }
    return this;
  }

  /** Géométrie prête à dessiner, couleurs à trois composantes. */
  geometrie() {
    const g = new THREE.BufferGeometry(), n = this.n, nor = new Int8Array(n * 4);
    for (let i = 0; i < n; i++) { nor[i * 4] = this.nor[i * 3]; nor[i * 4 + 1] = this.nor[i * 3 + 1]; nor[i * 4 + 2] = this.nor[i * 3 + 2]; }
    g.setAttribute('position', new THREE.BufferAttribute(n ? this.pos.slice(0, n * 3) : new Float32Array(0), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
    g.setAttribute('color', new THREE.BufferAttribute(n ? this.cou.slice(0, n * 3) : new Float32Array(0), 3));
    g.setAttribute('aMat', new THREE.BufferAttribute(n ? this.mat.slice(0, n) : new Uint8Array(0), 1));
    if (this.vent) g.setAttribute('vent', new THREE.BufferAttribute(n ? this.ven.slice(0, n) : new Float32Array(0), 1));
    g.computeBoundingSphere();
    return g;
  }
}
