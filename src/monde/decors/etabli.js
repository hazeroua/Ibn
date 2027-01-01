/**
 * L'établi : un Mailleur qui sait aussi poser des objets scannés, les vieillir et les déformer.
 *
 *   const A = new Etabli({ finesse: 0 | 1 | 2, graine });        0 : gros plan, 1 : distance de jeu, 2 : loin
 *   A.poser(x, y, z, ry, rx, rz).taille(1.1) … A.fin()
 *   A.scan('jarre', { teinte: 0x9a6a48, clair: 0.9 })            → faux si le modèle manque
 *   A.salir(poussiere, suie, neige)                              0 à 1, pour tout ce qui suit
 *   A.maille(options)                                            un seul objet à afficher (et les plantes à part)
 */
import * as THREE from 'three';
import { creerHasard, fbm } from '../../coeur/hasard.js';
import { MATIERES as m } from '../../coeur/matieres.js';
import { Mailleur, teinte } from '../damas/mailleur.js';
import { SCANS } from './scans.js';
import { matiereDecor } from './matiere.js';

const V = new THREE.Vector3(), NM = new THREE.Matrix3(), S4 = new THREE.Matrix4(), FINESSES = [null, { n: 1, sub: 1 }, { n: 1, sub: 1 }];

export class Etabli extends Mailleur {
  constructor({ finesse = 1, graine = 1 } = {}) {
    super(FINESSES[finesse]); this.finesse = finesse; this.graine(graine); this.o = []; this.sale = [0, 0, 0, 0]; this.plantes = null;
  }
  graine(g) { this.alea = creerHasard(g); return this; }
  r(a = 0, b = 1) { return a + (b - a) * this.alea(); }
  parmi(l) { return l[Math.floor(this.alea() * l.length)]; }
  salir(poussiere = 0, suie = 0, neige = 0) { this.sale = [0, Math.round(poussiere * 255), Math.round(suie * 255), Math.round(neige * 255)]; return this; }
  taille(x, y = x, z = x) { this.M.multiply(S4.makeScale(x, y, z)); return this; }
  /** Range l'état de salissure des sommets ajoutés depuis le dernier appel. */
  suivre(couche = 0) { const [, b, c, d] = this.sale; for (let i = this.o.length / 4, n = this.p.length / 3; i < n; i++) this.o.push(couche, b, c, d); }

  /** Objet tourné : de près, un récipient garde un contour rond (24 côtés) et tout son profil, lèvre comprise ; seul le loin est simplifié. */
  tour(x, y, z, profil, n, ...reste) {
    let R = 0; for (const p of profil) R = Math.max(R, p[0]); this.rond = this.finesse < 2 && n >= 9 && R * this.M.getMaxScaleOnAxis() >= 0.06;
    super.tour(x, y, z, profil, this.rond ? Math.max(24, this.finesse ? Math.round(n * 0.6) : n) : n, ...reste); this.rond = false; return this;
  }
  nappe(nu, nv, ...reste) { if (this.finesse && !this.rond) { const k = this.finesse > 1 ? 0.35 : 0.6; if (nu > 12) nu = Math.max(6, Math.round(nu * k)); if (nv > 8) nv = this.long ? Math.max(this.finesse > 1 ? 6 : 10, Math.round(nv * k)) : Math.max(4, Math.round(nv * k)); } super.nappe(nu, nv, ...reste); this.suivre(); return this; }
  /** Tube : la section maigrit au loin, la courbe reste une courbe. */
  tube(...a) { this.long = true; super.tube(...a); this.long = false; return this; }
  /** Boîte : au loin, douze triangles suffisent. */
  boite(x, y, z, lx, ly, lz, couleur, o = {}) {
    if (this.finesse < 1) { super.boite(x, y, z, lx, ly, lz, couleur, { k: 0.012, ...o }); this.suivre(); return this; }
    const H = [lx / 2, ly / 2, lz / 2], c = typeof couleur === 'function' ? couleur : teinte(couleur), fil = o.fil === 'y' ? 1 : o.fil === 'z' ? 2 : 0; NM.getNormalMatrix(this.M);
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
      const b = (a + 1) % 3, d = (a + 2) % 3, base = this.p.length / 3;
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { let q = [0, 0, 0]; q[a] = s * H[a]; q[b] = i * H[b]; q[d] = j * H[d]; const f = typeof c === 'function' ? c(...q, i, j) : c, t = fil === b ? [q[d], q[b]] : [q[b], q[d]]; if (o.deformer) q = o.deformer(...q); V.set(q[0] + x, q[1] + y + H[1], q[2] + z).applyMatrix4(this.M); this.p.push(V.x, V.y, V.z); V.set(0, 0, 0).setComponent(a, s).applyMatrix3(NM).normalize(); this.n.push(V.x, V.y, V.z); this.c.push(f[0], f[1], f[2]); this.u.push(t[0] + x * 0.7 + s * 0.3, t[1] + z * 0.9); this.m.push(this.mat); }
      if (s > 0) this.i.push(base, base + 1, base + 2, base, base + 2, base + 3); else this.i.push(base, base + 2, base + 1, base, base + 3, base + 2);
    }
    this.suivre(); return this;
  }

  /**
   * Objet scanné, base en y = 0. teinte : couleur multipliée ; clair : force ; niveau : par défaut celui de l'établi ;
   * matiere : remplace l'image du modèle par une matière du jeu (la forme seule sert) ; couper(x, y, z) : vrai si le sommet manque (tesson).
   */
  scan(nom, { teinte: t = 0xffffff, clair = 1, niveau = this.finesse, matiere = null, couper = null } = {}) {
    const s = SCANS.get(nom); if (!s) return false;
    if (s.transparent && !this.vert) { this.plantes ??= Object.assign(new Etabli({ finesse: this.finesse }), { vert: true }); this.plantes.M.copy(this.M); this.plantes.sale = this.sale; return this.plantes.scan(nom, { teinte: t, clair, niveau, matiere, couper }); }
    const L = s.niveaux[Math.min(niveau, 2)], carte = new Map(), k = teinte(t), couche = matiere !== null || !s.couche || niveau >= 2 && !s.transparent ? 0 : s.couche, fond = couche ? null : s.couche && matiere === null; NM.getNormalMatrix(this.M);
    const sommet = (i) => {
      let j = carte.get(i); if (j !== undefined) return j; j = this.p.length / 3; carte.set(i, j);
      V.set(s.p[3 * i], s.p[3 * i + 1], s.p[3 * i + 2]).applyMatrix4(this.M); this.p.push(V.x, V.y, V.z); V.set(s.n[3 * i], s.n[3 * i + 1], s.n[3 * i + 2]).applyMatrix3(NM).normalize(); this.n.push(V.x, V.y, V.z);
      for (let q = 0; q < 3; q++) this.c.push(k[q] * clair * (fond ? (s.c[4 * i + q] / 255) ** 2.2 : 1));
      if (couche) this.u.push(s.u[2 * i], s.u[2 * i + 1]); else this.u.push(s.p[3 * i] + s.p[3 * i + 2], s.p[3 * i + 1] + s.p[3 * i + 2]); this.m.push(matiere ?? m.bois); return j;
    };
    for (let i = 0; i < L.length; i += 3) { if (couper && [0, 1, 2].some((q) => { const v = L[i + q] * 3; return couper(s.p[v], s.p[v + 1], s.p[v + 2]); })) continue; this.i.push(sommet(L[i]), sommet(L[i + 1]), sommet(L[i + 2])); }
    this.suivre(couche); return true;
  }

  /** Petite masse ronde et irrégulière : pain, pierre, crottin, miche, charbon. */
  masse(x, y, z, rx, ry, rz, couleur, { n = 10, bosse = 0.12, plat = 0 } = {}) {
    const g = this.r(0, 50); this.nappe(n, Math.max(4, n >> 1), (u, v) => { const a = -u * 6.2832, b = (v - 0.5) * 3.1416, k = 1 + bosse * 2 * fbm(Math.cos(a) * Math.cos(b) * 1.6 + g, Math.sin(a) * Math.cos(b) * 1.6 + Math.sin(b) * 1.8 + g, 2); let h = Math.sin(b) * ry * k; if (plat && h < 0) h *= 1 - plat; return [x + Math.cos(a) * Math.cos(b) * rx * k, y + ry * (1 - plat) + h, z + Math.sin(a) * Math.cos(b) * rz * k]; }, couleur, { fermeU: true });
    return this;
  }
  /** Tissu ou peau étendu : f(x, z) donne la hauteur de ce qu'il couvre ; plis, bords fripés. */
  drap(x, z, l, p, couleur, { sur = () => 0, plis = 0.03, a = 0, nu = 18, nv = 18, e = 0.008, uv = null } = {}) {
    const g = this.r(0, 90), c = Math.cos(a), s = Math.sin(a);
    this.nappe(nu, nv, (u, v) => { const X = (u - 0.5) * l * (1 + 0.1 * fbm(v * 3 + g, 1, 2)), Z = (v - 0.5) * p * (1 + 0.1 * fbm(u * 3 + g, 7, 2)), wx = x + X * c - Z * s, wz = z + X * s + Z * c, q = fbm(X * 3.1 + g, Z * 2.3, 3), pl = Math.max(0, 1 - Math.abs(fbm(X * 1.7 + Z * 1.1 + g, Z * 0.9, 2)) * 4); return [wx, sur(wx, wz) + e + plis * (0.35 + q * 0.6 + pl * 0.8) * (0.4 + 0.6 * Math.min(1, 8 * Math.min(u, 1 - u, v, 1 - v))), wz]; }, couleur, { envers: true, uv });
    return this;
  }
  /** Cabosse ce qui a été ajouté depuis le sommet `de`. */
  user(de, force, grain = 6) { for (let i = de; i < this.p.length / 3; i++) { const x = this.p[3 * i], y = this.p[3 * i + 1], z = this.p[3 * i + 2], d = force * fbm(x * grain + y * 3.1, z * grain - y * 4.7, 2); for (let k = 0; k < 3; k++) this.p[3 * i + k] += this.n[3 * i + k] * d; } return this; }
  get sommets() { return this.p.length / 3; }

  geometrie() { this.suivre(); const g = super.geometrie(); g.setAttribute('aObj', new THREE.BufferAttribute(new Uint8Array(this.o), 4)); return g; }
  /** @returns {THREE.Object3D} prêt à ajouter ; les plantes, à contours découpés, forment un second objet. */
  maille({ ombre = false, nom = 'decor' } = {}) {
    const un = (A, transparence) => { const o = new THREE.Mesh(A.geometrie(), matiereDecor({ transparence })); o.name = nom; o.castShadow = ombre && !transparence; o.receiveShadow = true; return o; };
    if (!this.plantes) return un(this, false); const G = new THREE.Group(); G.name = nom; if (this.i.length) G.add(un(this, false)); G.add(un(this.plantes, true)); return G;
  }
}
export { m as MAT };
