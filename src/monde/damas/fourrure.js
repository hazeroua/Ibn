/**
 * Peaux de bête : la nappe est répétée en couches de plus en plus hautes, trouées par un semis de poils.
 * Un seul appel de dessin pour toutes les peaux.
 */
import * as THREE from 'three';
import { creerMatiere, MATIERES } from '../../coeur/matieres.js';
import { Mailleur } from './mailleur.js';

const COUCHES = 14;

export class Fourrures {
  constructor() { this.M = new Mailleur().matiere(MATIERES.poil); this.k = []; }
  /**
   * point(u, v) → [x, y, z] dans le repère du décor ; contour(u, v) > 0 à l'intérieur de la peau ;
   * poil : longueur en mètres ; sens : [x, y, z] vers où le poil se couche ; couleur(u, v, h) avec h de 0 (racine) à 1 (pointe).
   */
  peau(nu, nv, point, { longueur = 0.045, sens = [0, -0.4, 0.5], couleur, contour = null }) {
    const M = this.M, e = 1e-3;
    const normale = (u, v) => { const a = point(u, v), b = point(u + e, v), c = point(u, v + e), x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2], n = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2], l = Math.hypot(...n) || 1; return n.map((q) => q / l); };
    const N = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) N.push(normale(i / nu, j / nv));
    for (let k = 0; k < COUCHES; k++) {
      const h = k / (COUCHES - 1), avant = M.p.length / 3;
      M.nappe(nu, nv, (u, v) => { const p = point(u, v), n = N[Math.round(v * nv) * (nu + 1) + Math.round(u * nu)], bord = contour ? Math.min(1, Math.max(0, contour(u, v) * 5)) : 1, l = longueur * h * (0.45 + 0.55 * bord), c = h * h * longueur * 0.8; return [p[0] + n[0] * l + sens[0] * c, p[1] + n[1] * l + sens[1] * c + 0.002, p[2] + n[2] * l + sens[2] * c]; }, (x, y, z, u, v) => { const t = couleur(u, v, h), s = 0.16 + 0.84 * h ** 0.8; return [t[0] * s, t[1] * s, t[2] * s]; });
      for (let i = avant, j = 0; i < M.p.length / 3; i++, j++) { const u = (j % (nu + 1)) / nu, v = Math.floor(j / (nu + 1)) / nv; this.k.push(h, contour ? contour(u, v) : 1); const w = this.monde(N[j]); M.n[i * 3] = w[0]; M.n[i * 3 + 1] = w[1]; M.n[i * 3 + 2] = w[2]; }
    }
    return this;
  }
  monde(n) { const v = new THREE.Vector3(...n).transformDirection(this.M.M); return [v.x, v.y, v.z]; }
  maille() {
    const g = this.M.geometrie(); g.setAttribute('aPoil', new THREE.BufferAttribute(new Float32Array(this.k), 2));
    const mat = creerMatiere({ uv: true, side: THREE.DoubleSide, echelle: 1.6, userData: {} }), avant = mat.onBeforeCompile;
    mat.onBeforeCompile = function (s, r) {
      avant.call(this, s, r);
      s.vertexShader = s.vertexShader.replace('#include <uv_pars_vertex>', '#include <uv_pars_vertex>\nattribute vec2 aPoil; varying vec2 vPoil; varying vec2 vMeche;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvPoil = aPoil; vMeche = uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <uv_pars_fragment>', `#include <uv_pars_fragment>
        varying vec2 vPoil; varying vec2 vMeche;
        float hp(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float poils(vec2 p, float d) { p *= d; vec2 i = floor(p), f = fract(p) - 0.5; vec2 o = (vec2(hp(i), hp(i + 7.0)) - 0.5) * 0.5; return (0.25 + 0.75 * hp(i + 3.0)) * (1.0 - smoothstep(0.1, 0.62, length(f - o))); }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        { vec2 q = vMeche + 0.012 * vec2(sin(vMeche.y * 61.0 + vMeche.x * 20.0), sin(vMeche.x * 53.0)) * vPoil.x; float touffe = 0.75 + 0.5 * hp(floor(q * 38.0)) * 0.6; // les poils se collent en mèches
          float t = max(poils(q * vec2(1.0, 0.45), 420.0), poils(q * vec2(1.0, 0.5) + 3.1, 260.0)) * touffe; if (vPoil.y <= 0.0 || (vPoil.x > 0.001 && t < vPoil.x * 0.92 + 0.05)) discard; }`);
    };
    mat.customProgramCacheKey = () => 'fourrure-damas';
    const o = new THREE.Mesh(g, mat); o.receiveShadow = true; o.castShadow = false; o.name = 'peaux'; return o;
  }
}
