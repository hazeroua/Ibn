/**
 * Ce qui porte un feu : bûches rondes ou fendues, noircies et blanchies de cendre, dont les fissures rougeoient ; lit de braises
 * qui respire ; pierres irrégulières, noires du côté du feu ; cendre tout autour.
 * Un seul modèle, tourné et mis à l'échelle pour chaque foyer : trois appels de dessin quel que soit leur nombre.
 *
 *   creerBois(foyers, temps)   foyers : [{ x, y, z, taille, sol? }] ; sol : hauteur du terrain sous la base de la flamme (−0,1 m)
 */
import * as THREE from 'three';
import { creerHasard } from '../hasard.js';

const PI2 = Math.PI * 2, v = new THREE.Vector3();
const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
/** Bruit lissé à trois dimensions, de −1 à 1. */
function bruit(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = x - i, b = y - j, c = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
  const m = (p, q, t) => p + (q - p) * t, l = (dy, dz) => m(h3(i, j + dy, k + dz), h3(i + 1, j + dy, k + dz), a); return m(m(l(0, 0), l(1, 0), b), m(l(0, 1), l(1, 1), b), c) * 2 - 1;
}
const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Réserve de triangles : position, couleur, part de braise, repère de surface (mètres). */
function reserve() {
  const p = [], c = [], b = [], u = [], idx = [];
  return {
    p, c, b, u, idx,
    point(x, y, z, r, g, bl, braise, s, t) { p.push(x, y, z); c.push(r, g, bl); b.push(braise); u.push(s, t); return p.length / 3 - 1; },
    finir() {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('braise', new THREE.Float32BufferAttribute(b, 1)); g.setAttribute('surface', new THREE.Float32BufferAttribute(u, 2));
      g.setIndex(idx); g.computeVertexNormals(); return g;
    },
  };
}

/** Bûche de A à B. fendue : une face plate, au bois clair ; le bout tourné vers le foyer est brûlé. */
function buche(R, A, B, rayon, h, fendue) {
  const d = new THREE.Vector3().subVectors(B, A), l = d.length(); d.divideScalar(l); const n = new THREE.Vector3(0.3, 1, 0.2).cross(d).normalize(), m = new THREE.Vector3().crossVectors(d, n), NL = 15, NR = 20, g = h() * 50, tour = h() * 6, rangs = [], ronge = [A, B].map((p) => lisse(0.5, 0.3, Math.hypot(p.x, p.z)));
  for (let i = 0; i <= NL; i++) {
    const s = i / NL, rang = [], usure = ronge[0] * lisse(0.24, 0, s) ** 2 + ronge[1] * lisse(0.76, 1, s) ** 2; const cx = 0.035 * l * bruit(s * 2 + g, 1, 0), cy = 0.035 * l * bruit(s * 2 + g, 5, 3);
    for (let j = 0; j <= NR; j++) {
      const a = (j / NR) * PI2, ca = Math.cos(a), sa = Math.sin(a), ecorce = bruit(ca * 3.2 + g, sa * 3.2, s * 2.5) * 0.12 + bruit(ca * 8 + g, sa * 8, s * 5) * 0.07;
      let r = rayon * (1 + ecorce + 0.12 * bruit(s * 3, g, 2)); const plat = fendue && Math.cos(a - tour) > 0.28; if (plat) r = Math.min(r, (rayon * (0.28 + 0.05 * bruit(s * 6, sa * 4, g))) / Math.cos(a - tour));
      r *= 1 - usure * (0.80 + 0.09 * bruit(ca * 1.6 + g, sa * 1.6, 4)); const x = ca * r + cx, y = sa * r + cy; v.copy(A).addScaledVector(d, s * l).addScaledVector(n, x).addScaledVector(m, y);
      const centre = Math.hypot(v.x, v.z), brule = lisse(0.52, 0.2, centre + 0.09 * bruit(v.x * 9, v.y * 9, v.z * 9)), vif = lisse(0.34, 0.14, centre + 0.06 * bruit(v.x * 12, v.y * 12 + 7, v.z * 12)), t = 0.8 + 0.35 * bruit(s * 14, a * 4, g);
      const bois = plat ? [0.25, 0.155, 0.085] : [0.105, 0.075, 0.052], noir = 0.012 + 0.01 * t; rang.push(R.point(v.x, v.y, v.z, (bois[0] * (1 - brule) + noir * brule) * t, (bois[1] * (1 - brule) + noir * brule) * t, (bois[2] * (1 - brule) + noir * brule) * t, brule * 0.45 + vif * 0.55, s * l, a * rayon));
    }
    rangs.push(rang);
  }
  for (let i = 0; i < NL; i++) for (let j = 0; j < NR; j++) { const a = rangs[i][j], b = rangs[i][j + 1], c = rangs[i + 1][j], e = rangs[i + 1][j + 1]; R.idx.push(a, b, c, b, e, c); }
  for (const bout of [0, NL]) { // le bout scié : cernes claires, ou charbon s'il touche le feu
    const s = bout / NL, q = rangs[bout], c0 = new THREE.Vector3(); for (let j = 0; j < NR; j++) c0.add(v.fromArray(R.p, q[j] * 3)); c0.divideScalar(NR); const noir = lisse(0.5, 0.3, Math.hypot(c0.x, c0.z)), k = (a, b) => a * (1 - noir) + b * noir;
    c0.addScaledVector(d, bout ? 0.006 : -0.006); const o = R.point(c0.x, c0.y, c0.z, k(0.2, 0.014), k(0.125, 0.013), k(0.07, 0.012), noir * 0.6, g + s, 0), bord = q.map((i) => { v.fromArray(R.p, i * 3).sub(c0); return R.point(R.p[i * 3], R.p[i * 3 + 1], R.p[i * 3 + 2], k(0.27, 0.015), k(0.175, 0.013), k(0.1, 0.012), noir * 0.6, g + s + v.dot(n), v.dot(m)); });
    for (let j = 0; j < NR; j++) if (bout) R.idx.push(o, bord[j], bord[j + 1]); else R.idx.push(o, bord[j + 1], bord[j]);
  }
}

/** Caillou ou charbon : une boule cabossée puis taillée par quelques plans. */
function morceau(R, x, y, z, rx, ry, rz, h, finesse, teinte, taille = 8, garde = 0.52) {
  const base = new THREE.IcosahedronGeometry(1, finesse), q = base.attributes.position, g = h() * 90, plans = Array.from({ length: taille }, () => [new THREE.Vector3(h() - 0.5, h() - 0.35, h() - 0.5).normalize(), garde + 0.25 * h()]), vus = new Map(), tour = h() * 6, ct = Math.cos(tour), st = Math.sin(tour);
  for (let i = 0; i < q.count; i++) {
    v.fromBufferAttribute(q, i); const cle = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`; let n = vus.get(cle);
    if (n === undefined) {
      v.multiplyScalar(1 + 0.16 * bruit(v.x * 1.6 + g, v.y * 1.6, v.z * 1.6) + 0.06 * bruit(v.x * 4 + g, v.y * 4, v.z * 4)); for (const [p, k] of plans) { const e = v.dot(p) - k; if (e > 0) v.addScaledVector(p, -e * 0.9); }
      const px = v.x * rx, pz = v.z * rz, X = x + px * ct - pz * st, Y = y + v.y * ry, Z = z + px * st + pz * ct, [r, gr, b, braise] = teinte(X, Y, Z, v); n = R.point(X, Y, Z, r, gr, b, braise, v.x * rx + v.y * ry * 0.7 + g, v.z * rz + v.y * ry * 0.7); vus.set(cle, n);
    }
    R.idx.push(n);
  }
  base.dispose();
}

function modele() {
  const h = creerHasard(911), R = reserve();
  // Pierres : jamais la même, serrées ou écartées, noires et roussies vers le feu
  const TONS = [[0.24, 0.2, 0.155], [0.19, 0.17, 0.145], [0.27, 0.22, 0.165], [0.165, 0.15, 0.135], [0.23, 0.17, 0.125]];
  for (let a = 0.2; a < PI2 - 0.12;) {
    const t = 0.1 + 0.075 * h(), pas = (t * 2.15) / 0.72, q = 0.7 + 0.07 * h(), x = Math.cos(a + pas / 2) * q, z = Math.sin(a + pas / 2) * q, ton = TONS[(h() * 5) | 0], k = 0.75 + 0.4 * h(); a += pas * (0.95 + 0.22 * h());
    morceau(R, x, t * 0.35, z, t * (1.05 + 0.45 * h()), t * (0.7 + 0.4 * h()), t * (0.85 + 0.35 * h()), h, 2, (X, Y, Z, n) => { const s = lisse(0.05, -0.75, (n.x * 0 + (X - x) * x + (Z - z) * z) / (q * t)) * (0.8 + 0.15 * bruit(X * 14, Y * 14, Z * 14)), g = 0.85 + 0.25 * bruit(X * 22, Y * 22, Z * 22), c = (i) => ton[i] * k * g * (1 - s) + 0.017 * s; return [c(0), c(1), c(2), -1]; });
  }
  // Bûches : quatre penchées qui se rejoignent, deux couchées dessous, une tombée hors du feu
  const P = (a, r, y) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
  buche(R, P(0.3, 0.62, 0.07), P(0.3 + 2.95, 0.3, 0.12), 0.062, h, false); buche(R, P(1.75, 0.6, 0.06), P(1.75 + 3.3, 0.36, 0.09), 0.055, h, true);
  buche(R, P(2.55, 0.56, 0.05), P(5.4, 0.1, 0.31), 0.058, h, true); buche(R, P(4.05, 0.58, 0.05), P(0.9, 0.09, 0.34), 0.05, h, false); buche(R, P(5.35, 0.55, 0.06), P(2.2, 0.1, 0.27), 0.066, h, false); buche(R, P(0.95, 0.5, 0.06), P(4.2, 0.12, 0.24), 0.042, h, true);
  for (let i = 0; i < 7; i++) { const a = h() * PI2; buche(R, P(a, 0.42 + 0.12 * h(), 0.05), P(a + 2.6 + h(), 0.15 * h(), 0.12 + 0.14 * h()), 0.013 + 0.012 * h(), h, false); }
  // Braises : gros charbons au cœur, éclats vers le bord
  for (let i = 0; i < 74; i++) {
    const q = Math.sqrt((i + 0.4) / 74) * 0.46, a = i * 2.39996 + h() * 0.5, t = (i < 40 ? 0.034 : 0.02) * (0.7 + 0.7 * h()), vif = lisse(0.5, 0.12, q); morceau(R, Math.cos(a) * q, 0.03 + 0.055 * (1 - (q / 0.46) ** 2) + 0.012 * h(), Math.sin(a) * q, t * 1.25, t * 0.8, t, h, i > 11 && i < 46 ? 2 : 1, () => [0.02, 0.018, 0.017, 0.45 + 0.75 * vif], 4, 0.74);
  }
  return R.finir();
}

const BRUIT = /* glsl */`
float bfH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float bfN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(bfH(i), bfH(i + vec2(1, 0)), f.x), mix(bfH(i + vec2(0, 1)), bfH(i + vec2(1, 1)), f.x), f.y); }
`;

let commun = null;
const matieres = (temps) => {
  const solide = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 });
  solide.onBeforeCompile = (s) => {
    s.uniforms.tempsFeu = temps;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float braise; attribute vec2 surface; varying float vBraise; varying vec2 vSurf; varying vec3 vLieuF, vLocF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocF = position; vBraise = braise; vSurf = surface; { vec4 w = vec4(position, 1.0);\n#ifdef USE_INSTANCING\nw = instanceMatrix * w;\n#endif\nvLieuF = (modelMatrix * w).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float tempsFeu; varying float vBraise; varying vec2 vSurf; varying vec3 vLieuF, vLocF; ${BRUIT}`)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        float mineral = step(vBraise, -0.5), feuF = max(vBraise, 0.0); vec2 sF = mix(vSurf, vLocF.xz + vLocF.y * vec2(0.83, -0.61), mineral); float grainF = bfN(sF * 60.0) * 0.6 + bfN(sF * 170.0) * 0.4, fibre = mix(bfN(sF * vec2(14.0, 160.0)), bfN(sF * 23.0 + 9.0), mineral); diffuseColor.rgb *= 0.62 + 0.76 * mix(grainF, fibre, 0.4);
        float net = 1.0 - smoothstep(4.0, 11.0, length(vViewPosition)), fissure = mix(0.35, abs(bfN(sF * vec2(9.0, 62.0) + vec2(0.0, grainF * 1.1)) - 0.5) + 0.22 * smoothstep(0.35, 0.65, bfN(sF * vec2(21.0, 30.0) + 3.0)), net), charbon = smoothstep(0.10, 0.42, feuF); vec3 hautF = inverseTransformDirection(normalize(vNormal), viewMatrix);
        // cendre blanche sur ce qui a fini de brûler
        float cendre = charbon * smoothstep(0.35, 0.95, hautF.y) * smoothstep(0.34, 0.62, bfN(vSurf * 17.0 + 4.0) * 0.6 + grainF * 0.4); diffuseColor.rgb = mix(diffuseColor.rgb * mix(1.0, 0.35 + smoothstep(0.02, 0.2, fissure), charbon), vec3(0.23, 0.22, 0.21), cendre * 0.62);`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ float k = grainF * 0.5 + (1.0 - charbon) * (1.0 - mineral) * fibre * 0.5 + charbon * min(fissure * 3.0, 1.0); vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), a = cross(dy, normal), b = cross(normal, dx); float d = dot(dx, a); normal = normalize(abs(d) * normal - sign(d) * mix(0.0017, 0.0012, mineral) * (dFdx(k) * a + dFdy(k) * b) * net); }')
      .replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
        { float tF = mod(tempsFeu, 900.0), souffle = bfN(vLocF.xz * 6.0 + vec2(tF * 0.21, -tF * 0.13)) * 0.6 + bfN(vLocF.zx * 15.0 - tF * 0.4) * 0.4, chaud = feuF * smoothstep(0.34, 0.86, souffle * 0.62 + 0.62 * feuF - 0.08);
          float creux = 1.0 - smoothstep(0.01, 0.09, fissure), dessous = smoothstep(0.35, -0.55, inverseTransformDirection(normal, viewMatrix).y), tache = smoothstep(0.42, 0.72, bfN(sF * 26.0 + 5.0) * 0.6 + grainF * 0.4), f = chaud * (creux * 0.42 + dessous * (0.22 + 0.5 * tache) + 0.10 * tache) * (1.0 - 0.9 * cendre);
          totalEmissiveRadiance += vec3(1.0, 0.13, 0.004) * f * 1.05 + vec3(1.0, 0.36, 0.03) * f * f * f * 1.7; }`);
  };
  solide.customProgramCacheKey = () => 'bois-feu';
  const cendre = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  cendre.onBeforeCompile = (s) => {
    s.uniforms.tempsFeu = temps;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vC; varying vec3 vLieuF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = position.xz; vLieuF = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float tempsFeu; varying vec2 vC; varying vec3 vLieuF; ${BRUIT}`)
      .replace('#include <color_fragment>', /* glsl */`float r = length(vC), n; vec2 pC = vC + 3.0 + (vec2(bfN(vC.yx * 7.0 + 23.0), bfN(vC * 8.0 + 31.0)) - 0.5) * 0.22; /* repère du foyer : loin de l’origine du monde, le bruit casse en carreaux */ n = bfN(mat2(0.80, 0.60, -0.60, 0.80) * pC * 5.0) * 0.5 + bfN(mat2(0.34, 0.94, -0.94, 0.34) * pC * 13.0) * 0.3 + bfN(mat2(0.62, -0.78, 0.78, 0.62) * vC * 31.0) * 0.2; float fin = bfN(mat2(0.91, 0.42, -0.42, 0.91) * vC * 43.0) * 0.6 + bfN(mat2(0.5, 0.87, -0.87, 0.5) * vC * 97.0 + 5.0) * 0.4;
        diffuseColor = vec4(mix(vec3(0.15, 0.145, 0.14), vec3(0.018, 0.015, 0.013), smoothstep(0.22, 0.62, r + (n - 0.5) * 0.65)) * (0.7 + 0.55 * fin), smoothstep(1.22, 0.62, r + (n - 0.5) * 0.75) * 0.93);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(1.0, 0.13, 0.01) * smoothstep(0.4, 0.05, r) * smoothstep(0.42, 0.75, n * 0.6 + 0.4 * bfN(vC * 9.0 + 20.0 + mod(tempsFeu, 900.0) * 0.17)) * 1.3;');
  };
  cendre.customProgramCacheKey = () => 'cendre-feu';
  return { solide, cendre };
};

export function creerBois(foyers, temps) {
  if (!commun) { const R = new THREE.CircleGeometry(1.25, 28).rotateX(-Math.PI / 2), p = R.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0); commun = { bois: modele(), rond: new THREE.RingGeometry(0.001, 1.25, 28, 6).rotateX(-Math.PI / 2) }; const q = commun.rond.attributes.position; for (let i = 0; i < q.count; i++) { const r = Math.hypot(q.getX(i), q.getZ(i)); q.setY(i, 0.045 * Math.max(0, 1 - r / 0.6) + 0.02); } R.dispose(); }
  const { solide, cendre } = matieres(temps), g = new THREE.Group(), n = foyers.length, bois = new THREE.InstancedMesh(commun.bois, solide, n), sol = new THREE.InstancedMesh(commun.rond, cendre, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  foyers.forEach((f, i) => { const e = f.taille ?? 1; M.compose(v.set(f.x, f.y + (f.sol ?? -0.1), f.z), q.setFromAxisAngle(Y, f.x * 3.7 + f.z * 1.9 + i), s.set(e, e * (0.94 + 0.12 * h3(i, 2, 5)), e)); bois.setMatrixAt(i, M); sol.setMatrixAt(i, M); });
  bois.castShadow = false; sol.renderOrder = 6; bois.name = 'bois du feu'; sol.name = 'cendre'; bois.computeBoundingSphere(); sol.computeBoundingSphere(); g.add(bois, sol);
  return g;
}
