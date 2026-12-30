/**
 * Atelier de formes végétales : troncs ronds, masses lisses, touffes de feuilles découpées.
 * Chaque sommet porte une couleur, une coordonnée dans la planche de feuilles et une
 * `souplesse` (déplacement au vent, en mètres). Toutes les normales sont lisses.
 */
import * as THREE from 'three';
import { creerHasard } from './hasard.js';
import { CASES } from './feuillage.js';

const lin = new THREE.Color();
export const versLin = (hex) => { lin.set(hex); return [lin.r, lin.g, lin.b]; };
export const mel = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const unite = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const borne = (v) => Math.min(1, Math.max(0, v));
const centreCase = (nom) => { const c = CASES[nom]; return [c[0] + (c[2] - c[0]) * 0.75, c[1] + (c[3] - c[1]) * 0.25]; };
const grain = (d) => { const c = CASES.bois; return [c[0] + (c[2] - c[0]) * (0.75 + (d[0] * 0.8 + d[2] * 0.6) * 0.21), c[1] + (c[3] - c[1]) * (0.75 - (d[1] * 0.8 + (d[0] * 0.6 - d[2] * 0.8) * 0.45) * 0.2)]; };
/** Écorce : repliée en miroir autour du tronc, donc sans couture. */
const ecorce = (k, cotes, v) => { const c = CASES.bois, u = Math.abs(((k / cotes) % 1) * 2 - 1); return [c[0] + (c[2] - c[0]) * (0.02 + u * 0.44), c[1] + (c[3] - c[1]) * borne(v)]; };

/** Dégradé peint : bas sombre, corps, sommet doré. */
export const degrade = (sombre, clair, or) => (t) => (t < 0.62 ? mel(sombre, clair, borne(t / 0.62)) : mel(clair, or, borne((t - 0.62) / 0.38)));

const spheres = new Map();
/** Sphère indexée (sommets partagés) : { pts, tris }. */
function sphere(detail) {
  if (spheres.has(detail)) return spheres.get(detail);
  const a = new THREE.IcosahedronGeometry(1, detail).attributes.position, cles = new Map(), pts = [], tris = [];
  for (let i = 0; i < a.count; i++) {
    const p = [a.getX(i), a.getY(i), a.getZ(i)], c = p.map((v) => v.toFixed(3)).join();
    if (!cles.has(c)) { cles.set(c, pts.length); pts.push(p); }
    tris.push(cles.get(c));
  }
  const s = { pts, tris };
  spheres.set(detail, s);
  return s;
}

/** Courbe douce passant par les points : `sub` tronçons entre deux points. */
function arrondir(p, sub) {
  if (sub < 2) return p;
  const r = [], f = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < sub; k++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], t = k / sub;
    r.push({ x: f(a.x, b.x, c.x, d.x, t), y: f(a.y, b.y, c.y, d.y, t), z: f(a.z, b.z, c.z, d.z, t), r: f(a.r, b.r, c.r, d.r, t) });
  }
  r.push(p[p.length - 1]);
  return r;
}

export class Atelier {
  constructor(graine) { this.p = []; this.n = []; this.c = []; this.s = []; this.t = []; this.h = creerHasard(graine); this.finOmbre = 0; }
  get compte() { return this.p.length / 3; }
  sommet(p, n, c, s, uv) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c[0], c[1], c[2]); this.s.push(s); this.t.push(uv[0], uv[1]); }
  /** Tout ce qui précède projette une ombre ; la suite seulement se voit. */
  ombre() { this.finOmbre = this.compte; }

  /** Peau lisse tendue sur des anneaux de points (tableaux de même longueur). */
  peau(anneaux, couleur, souple, nom = 'bois', dessin = null) {
    const m = anneaux.length, k = anneaux[0].length, uv = centreCase(nom);
    const normale = (i, j) => {
      const A = anneaux[Math.max(0, i - 1)][j], B = anneaux[Math.min(m - 1, i + 1)][j], C = anneaux[i][(j + k - 1) % k], D = anneaux[i][(j + 1) % k];
      return unite(croix([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [D[0] - C[0], D[1] - C[1], D[2] - C[2]]));
    };
    const N = anneaux.map((a, i) => a.map((_, j) => normale(i, j)));
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < k; j++) {
      for (const [a, b0] of [[i, j], [i + 1, j], [i, j + 1], [i, j + 1], [i + 1, j], [i + 1, j + 1]]) { const b = b0 % k, P = anneaux[a][b]; this.sommet(P, N[a][b], couleur(P, a, b), souple(P), dessin ? dessin(P, b0) : uv); }
    }
  }

  /** Tronc ou branche le long de points {x, y, z, r} ; `noeud` : profondeur des cannelures torsadées. */
  tube(points, cotes, bas, haut, { souple = 0, noeud = 0, torsion = 1.6, sub = 1, ton = 0 } = {}) {
    const pts = arrondir(points, sub);
    const f1 = this.h() * 6.28, f2 = this.h() * 6.28, H = pts[pts.length - 1].y || 1, teinte = ton || H, creux = [];
    const anneaux = pts.map((q, i) => Array.from({ length: cotes }, (_, k) => {
      const t = (k / cotes) * Math.PI * 2, o = 0.6 * Math.sin(2 * t + q.y * torsion + f1) + 0.4 * Math.sin(3 * t - q.y * torsion * 1.4 + f2);
      (creux[i] ??= [])[k] = o;
      const r = q.r * (1 + noeud * o);
      return [q.x + Math.cos(t) * r, q.y, q.z + Math.sin(t) * r];
    }));
    this.peau(anneaux, (P, i, k) => mel(bas, haut, borne(P[1] / teinte)).map((v) => v * (1 + noeud * 1.7 * creux[i][k])), (P) => souple * borne(P[1] / H) ** 2, 'bois', (P, k) => ecorce(k, cotes, 1 - P[1] / teinte));
  }

  /** Corps d'une masse de feuillage : ellipsoïde lisse, sous les touffes. */
  masse(M, detail, couleur, souple, echelle = 0.8) {
    const { pts, tris } = sphere(detail), c = CASES.masse;
    for (const i of tris) {
      const d = pts[i], P = [M.x + d[0] * M.rx * echelle, M.y + d[1] * M.ry * echelle, M.z + d[2] * M.rz * echelle];
      const uv = [c[0] + (c[2] - c[0]) * borne(0.5 + (d[0] + d[2] * 0.3) * 0.38), c[1] + (c[3] - c[1]) * borne(0.5 - (d[1] + d[2] * 0.3) * 0.38)];
      this.sommet(P, unite([d[0] / M.rx, d[1] / M.ry + 0.12, d[2] / M.rz]), couleur(P).map((v) => v * 0.55), souple, uv);
    }
  }

  /** Carte : quadrilatère centré, axes a et b (demi-tailles), dessin `nom`. */
  carte(P, a, b, nom, normale, couleur, souple) {
    const [u0, v0, u1, v1] = CASES[nom];
    const S = [[-1, -1, u0, v1], [1, -1, u1, v1], [1, 1, u1, v0], [-1, 1, u0, v0]].map(([i, j, u, v]) => ({ p: [P[0] + a[0] * i + b[0] * j, P[1] + a[1] * i + b[1] * j, P[2] + a[2] * i + b[2] * j], uv: [u, v] }));
    for (const i of [0, 1, 2, 0, 2, 3]) { const { p, uv } = S[i]; this.sommet(p, normale(p), couleur(p), typeof souple === 'function' ? souple(p) : souple, uv); }
  }

  /**
   * Touffes de feuilles réparties sur une masse. Leurs normales sont celles de la masse,
   * adoucies vers celles de la couronne entière (`coeur`), pour un modelé rond et sans cassure.
   */
  touffes(M, n, taille, nom, couleur, souple, coeur = M) {
    const h = this.h;
    const normale = (p) => {
      const a = unite([(p[0] - M.x) / M.rx, (p[1] - M.y) / M.ry, (p[2] - M.z) / M.rz]), b = unite([p[0] - coeur.x, p[1] - coeur.y, p[2] - coeur.z]);
      return unite([a[0] + b[0] * 0.6, a[1] + b[1] * 0.6 + 0.22, a[2] + b[2] * 0.6]);
    };
    const d0 = h() * 6.28;
    for (let i = 0; i < n; i++) {
      const y = 1 - ((i + 0.5) / n) * 1.84, r = Math.sqrt(Math.max(0, 1 - y * y)), t = d0 + i * 2.39996, d = [Math.cos(t) * r, y, Math.sin(t) * r];
      const P = [M.x + d[0] * M.rx * 0.86, M.y + d[1] * M.ry * 0.86, M.z + d[2] * M.rz * 0.86];
      let e1 = unite(croix(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), e2 = croix(d, e1);
      const g = h() * 6.283, cg = Math.cos(g), sg = Math.sin(g);
      [e1, e2] = [e1.map((v, k) => v * cg + e2[k] * sg), e2.map((v, k) => v * cg - e1[k] * sg)];
      // La carte se redresse plus ou moins : couchée elle habille, dressée elle découpe le contour
      const penche = 0.35 + h() * 1.0, b = unite(e2.map((v, k) => v * Math.cos(penche) + d[k] * Math.sin(penche)));
      const q = taille * (0.8 + h() * 0.45), j = 0.9 + h() * 0.2;
      this.carte(P, e1.map((v) => v * q), b.map((v) => v * q), nom, normale, (p) => couleur(p).map((v) => v * j), souple);
    }
  }

  /** Quelques cartes verticales croisées partant du sol (herbes, fleurs, roseaux, arbres lointains). */
  croisee(n, demiL, haut, nom, couleur, souple, { bas = 0, normale = () => [0, 1, 0], ouvre = 0 } = {}) {
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI + 0.3, c = Math.cos(t), s = Math.sin(t), o = ouvre * (i % 2 ? 1 : -1);
      this.carte([-s * o * 0.5, bas + haut / 2, c * o * 0.5], [c * demiL, 0, s * demiL], [-s * o, haut / 2, c * o], nom, normale, couleur, (p) => souple * borne((p[1] - bas) / haut) ** 1.5);
    }
  }

  /** Galet ou rocher : sphère creusée par de larges ondulations, posée à plat, normales continues. */
  galet(detail, rx, ry, rz, bosse, couleur) {
    const { pts, tris } = sphere(detail), h = this.h, ondes = Array.from({ length: 5 }, () => ({ d: unite([h() - 0.5, (h() - 0.5) * 0.7, h() - 0.5]), f: 1.0 + h() * 1.15, p: h() * 6.28 }));
    const facettes = bosse > 0.4 ? Array.from({ length: 11 }, (_, i) => { const y = 1 - (i + 0.5) / 5.5, r = Math.sqrt(Math.max(0, 1 - y * y)), t = i * 2.4 + h() * 0.8; return [...unite([Math.cos(t) * r + (h() - 0.5) * 0.3, y, Math.sin(t) * r + (h() - 0.5) * 0.3]), 0.55 + h() * 0.3]; }) : [];
    const P = pts.map((d) => {
      // Quelques pans doucement aplatis donnent l'assise d'une vraie pierre, sans arête
      let b = 1, plat = 0;
      for (const o of ondes) { const q = d[0] * o.d[0] + d[1] * o.d[1] + d[2] * o.d[2]; b += bosse * 0.24 * Math.sin(q * o.f * 1.6 + o.p); plat = Math.max(plat, q - 0.55); }
      b -= Math.min(0.42, bosse * 1.7 * plat); // un seul pan à la fois : cumulés, ils creuseraient un ombilic
      if (bosse > 0.4) for (const o of facettes) { const q = d[0] * o[0] + d[1] * o[1] + d[2] * o[2]; if (q * b > o[3]) b = o[3] / q; } // roche cassée : de vrais pans, arêtes à peine émoussées
      return [d[0] * rx * b, ry * 0.42 + Math.max(-0.5, d[1]) * ry * b, d[2] * rz * b];
    });
    const N = P.map(() => [0, 0, 0]);
    for (let i = 0; i < tris.length; i += 3) {
      const [a, b, c] = [P[tris[i]], P[tris[i + 1]], P[tris[i + 2]]], n = croix([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
      for (let k = 0; k < 3; k++) for (let e = 0; e < 3; e++) N[tris[i + k]][e] += n[e];
    }
    // Peinture : pied sombre, dessus clair, veines et plaques de lichen
    const veine = (p) => 0.92 + 0.07 * Math.sin(p[1] / ry * 7 + p[0] / rx * 2.3 + ondes[0].p) + 0.06 * Math.sin(p[0] / rx * 5.1 + p[2] / rz * 4.3 + ondes[1].p);
    if (bosse > 0.4) { // roche cassée : chaque pan garde sa face, l'arête s'adoucit à peine
      for (let i = 0; i < tris.length; i += 3) {
        const [a, b, c] = [P[tris[i]], P[tris[i + 1]], P[tris[i + 2]]], f = unite(croix([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
        for (let k = 0; k < 3; k++) { const j = tris[i + k], l = unite(N[j]); this.sommet(P[j], unite([f[0] + l[0] * 0.45, f[1] + l[1] * 0.45, f[2] + l[2] * 0.45]), couleur(borne(P[j][1] / (ry * 1.3) + 0.08)).map((v) => v * 1.0 * veine(P[j])), 0, grain(pts[j])); }
      }
      return;
    }
    for (const i of tris) this.sommet(P[i], unite(N[i]), couleur(borne(P[i][1] / (ry * 1.3) + 0.08)).map((v) => v * 1.12 * veine(P[i])), 0, grain(pts[i]));
  }

  /** Coordonnée dans le dessin de la palme : u le long de la nervure, v en travers. */
  palme(u, v) { const c = CASES.palme; return [c[0] + (c[2] - c[0]) * u, c[1] + (c[3] - c[1]) * v]; }

  /** Petit fruit ou bourgeon rond. */
  galetEn(x, y, z, r, ry, peinture, souple) {
    const { pts, tris } = sphere(1), uv = centreCase('bois');
    for (const i of tris) { const d = pts[i]; this.sommet([x + d[0] * r, y + d[1] * ry, z + d[2] * r], d, peinture(d[1] * 0.5 + 0.5), souple, uv); }
  }

  fini() {
    const g = new THREE.BufferGeometry();
    for (const [nom, v, t] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.t, 2], ['souplesse', this.s, 1]]) g.setAttribute(nom, new THREE.Float32BufferAttribute(v, t));
    g.normalizeNormals();
    g.userData.ombre = this.finOmbre || this.compte;
    return g;
  }
}
