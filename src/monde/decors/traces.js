/**
 * Traces au sol et au mur : ce qui s'est renversé, a coulé, a brûlé, a marché là.
 * Des voiles minces, au bord rongé par le nuanceur, réunis en un seul objet transparent.
 *
 *   const T = new Traces(sol);           sol(x, z) : hauteur (0 par défaut)
 *   T.tache(x, z, rayon, sorte, { force, etire, angle })     sortes : voir SORTES
 *   T.pas([[x, z], …], sorte)            empreintes de part et d'autre d'un trajet
 *   T.trainee([[x, z], …], largeur, sorte)
 *   T.mur(x, y, z, angle, large, haut, sorte)                 angle : direction vers laquelle le mur regarde
 *   scene.add(T.maille())
 */
import * as THREE from 'three';
import { creerHasard } from '../../coeur/hasard.js';
import { MATIERES as m } from '../../coeur/matieres.js';
import { Mailleur, teinte } from '../damas/mailleur.js';
import { matiereTrace } from './matiere.js';

const PI2 = Math.PI * 2;
/** couleur, matière, force */
export const SORTES = {
  vin: [0x1a0c0a, m.laine, 0.8], graisse: [0x120e0a, m.pierre_lisse, 0.75], brulure: [0x080605, m.terre, 0.95], suie: [0x0a0807, m.laine, 0.8], cendre: [0x6a655e, m.sable, 0.75],
  boue: [0x2a2018, m.sable_humide, 0.95], boue_seche: [0x5a4a38, m.terre, 0.75], eau: [0x0e0f10, m.oeil, 0.8], neige: [0xb4c1d2, m.neige, 1], neige_sale: [0x857f7a, m.neige, 1], poussiere: [0x8a785c, m.sable, 0.6],
  mouille: [0x1c1712, m.pierre_lisse, 0.62], orniere: [0x6b5540, m.terre, 0.6], foulee: [0x94835f, m.terre, 0.66],
  sang: [0x240a08, m.pierre_lisse, 0.7], coulure: [0x2e241a, m.chaux, 0.6], chaux: [0xa89c86, m.chaux, 0.8], paille: [0x7a683c, m.poil, 0.7], cire: [0x9a8a64, m.ivoire, 0.85], teinture_bleue: [0x1c2840, m.pierre_lisse, 0.7], teinture_rouge: [0x4a1a14, m.pierre_lisse, 0.7], mousse: [0x2e3420, m.terre, 0.7],
};

export class Traces {
  constructor(sol = () => 0, graine = 5) { this.M = new Mailleur(); this.a = []; this.sol = sol; this.r = creerHasard(graine); this.n = 0; }
  poser(nu, nv, point, sorte, alpha, options) { const [c, mat, f] = SORTES[sorte]; this.M.matiere(mat).nappe(nu, nv, point, teinte(c), options); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) this.a.push(Math.min(1, alpha(i / nu, j / nv) * f)); this.n++; return this; }
  hauteur() { return 0.004 + (this.n % 9) * 0.0007; }
  tache(x, z, k, sorte, { force = 1, etire = 1, angle = this.r() * 6, y = 0 } = {}) {
    const g = this.r() * 9, e = this.hauteur() + y, c = Math.cos(angle), s = Math.sin(angle);
    return this.poser(18, 5, (u, v) => { const a = -u * PI2, q = k * v * (1 + 0.22 * Math.sin(a * 2 + g) + 0.13 * Math.sin(a * 5 + g * 2)), X = Math.cos(a) * q * etire, Z = Math.sin(a) * q, wx = x + X * c - Z * s, wz = z + X * s + Z * c; return [wx, this.sol(wx, wz) + e, wz]; }, sorte, (u, v) => force * (1 - v * v), { envers: true, fermeU: true, uv: (u, v) => [Math.cos(u * PI2) * v * k * etire + x, Math.sin(u * PI2) * v * k + z] });
  }
  trainee(L, large, sorte, { force = 1, y = 0 } = {}) {
    const n = L.length - 1, e = this.hauteur() + y, lire = (t, k) => { const q = Math.min(n - 1, Math.floor(t * n)), f = t * n - q, b = L[q][k], c = L[q + 1][k], a = q ? L[q - 1][k] : 2 * b - c, d = q + 2 <= n ? L[q + 2][k] : 2 * c - b; return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); }; // courbe douce par les points : une roue ne tourne pas à angle vif
    return this.poser(6, Math.max(6, n * 8), (u, v) => { const x = lire(v, 0), z = lire(v, 1), h = 0.01, dx = lire(Math.min(1, v + h), 0) - lire(Math.max(0, v - h), 0), dz = lire(Math.min(1, v + h), 1) - lire(Math.max(0, v - h), 1), l = Math.hypot(dx, dz) || 1, q = (0.5 - u) * large * (1 + 0.3 * Math.sin(v * 17 + x)), wx = x - (dz / l) * q, wz = z + (dx / l) * q; return [wx, this.sol(wx, wz) + e, wz]; }, sorte, (u, v) => force * (1 - (2 * u - 1) ** 2) * Math.min(1, 6 * Math.min(v, 1 - v) + 0.25), { envers: true });
  }
  pas(L, sorte, { force = 1, pas = 0.62, y = 0 } = {}) {
    let reste = 0, cote = 1; for (let i = 0; i < L.length - 1; i++) { const [ax, az] = L[i], [bx, bz] = L[i + 1], l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l; for (let s = reste; s < l; s += pas * (0.85 + 0.3 * this.r())) { cote = -cote; const x = ax + dx * s - dz * 0.12 * cote, z = az + dz * s + dx * 0.12 * cote; this.tache(x, z, 0.075, sorte, { force: force * (0.6 + 0.5 * this.r()), etire: 1.9, angle: Math.atan2(dz, dx) + (this.r() - 0.5) * 0.5, y }); reste = 0.1; } } return this;
  }
  mur(x, y, z, angle, large, haut, sorte, { force = 1, coule = false } = {}) {
    const g = this.r() * 9, e = 0.006 + (this.n % 9) * 0.001, nx = Math.sin(angle), nz = Math.cos(angle);
    return this.poser(12, 8, (u, v) => { const X = (u - 0.5) * large * (1 + 0.15 * Math.sin(v * 5 + g)), Y = (v - 0.5) * haut; return [x + nz * X + nx * e, y + Y, z - nx * X + nz * e]; }, sorte, (u, v) => { const X = 2 * u - 1, Y = 2 * v - 1; return force * (coule ? (1 - X * X) * (0.35 + 0.65 * v) * (0.55 + 0.45 * Math.sin(u * 23 + g)) * Math.min(1, 8 * (1 - v)) : Math.max(0, 1 - X * X - Y * Y * (Y > 0 ? 0.9 : 1))); });
  }
  maille() {
    const g = this.M.geometrie(), n = this.a.length, c = new Float32Array(n * 4), s = g.attributes.color.array; for (let i = 0; i < n; i++) { c[4 * i] = s[3 * i]; c[4 * i + 1] = s[3 * i + 1]; c[4 * i + 2] = s[3 * i + 2]; c[4 * i + 3] = this.a[i]; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 4)); const o = new THREE.Mesh(g, matiereTrace()); o.name = 'traces'; o.receiveShadow = true; o.renderOrder = 6; return o;
  }
}
