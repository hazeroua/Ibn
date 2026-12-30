/**
 * Le pavé de Fès [P] : un ruban de pierre par rue, posé sur la pente, et de grandes dalles sous les édifices.
 * Les assises suivent la rue ; les descentes ont leurs pas-d'âne ; un caniveau court au milieu, rouge chez les teinturiers.
 * Mêmes pierres que Tunis (monde/sol_pierres.js), mais ici le sol n'est jamais plat : un seul maillage, un seul appel de dessin.
 */
import * as THREE from 'three';
import { GLSL_COUCHES, uniformesMatieres } from '../../coeur/matieres.js';
import { COTES, lesPierres } from '../../monde/sol_pierres.js';
import { TERRASSES } from './plan.js';
import { rues } from './maisons.js';

const DALLE = 1, MARCHES = 2, EAU = 4, ROUGE = 8, PAS = 0.75, MARGE = 0.55;
const EN_DALLES = new Set(['attarine', 'ceinture_o', 'est_mosquee', 'p_nord', 'p_ouest', 'p_est', 'talaa_seghira', 'jdid']);
const MOUILLEES = new Set(['talaa_kebira', 'guissa', 'quai_n', 'andalous', 'ftouh', 'nord', 'rive_sud', 'pont_s']);
/** Édifices qui ont gardé la terre de leur chantier, ou celle des bêtes. */
const DE_TERRE = new Set(['bou_inania', 'boujloud']);
/** Épaisseur du parvis, du bord de la terrasse au mur ; les tanneries sont pavées partout. */
const PARVIS = { qarawiyyin: 2.2, fondouk: 0.9, tanneries: 99 };

const PARS = /* glsl */`
varying vec4 vSol; varying vec2 vSens; varying vec3 vOu; uniform sampler2D uPaves; uniform sampler2D uDalles; vec2 solN = vec2(0.0); float solR = 1.0;
${GLSL_COUCHES}
vec4 pierreDe(vec2 q, bool dalle, vec2 a, vec2 b) { return dalle ? textureGrad(uDalles, q / ${COTES.dalles.toFixed(1)}, a / ${COTES.dalles.toFixed(1)}, b / ${COTES.dalles.toFixed(1)}) : textureGrad(uPaves, q / ${COTES.paves.toFixed(1)}, a / ${COTES.paves.toFixed(1)}, b / ${COTES.paves.toFixed(1)}); }`;

const COULEUR = /* glsl */`{
  int code = int(vSol.w + 0.5); bool dalle = (code & ${DALLE}) != 0; vec2 p = vOu.xz, q = vec2(vSol.x, vSol.z), dx = dFdx(p), dy = dFdy(p), a = dFdx(q), b = dFdy(q); float loin = length(vViewPosition);
  float grand = nuance(p * 0.037, 13.0, 3.2, dx * 0.037, dy * 0.037), moyen = nuance(p * 0.19 + 0.3, 11.0, 2.8, dx * 0.19, dy * 0.19), petit = nuance(p * 0.61 + 0.7, 13.0, 3.0, dx * 0.61, dy * 0.61);
  if (vSol.y < 0.12 + (moyen - 0.5) * 0.55 + (petit - 0.5) * 0.4) discard; // le bord s'effiloche dans la terre
  float axe = abs(vSol.x + (moyen - 0.5) * 0.16), usure = smoothstep(0.35, 1.5, vSol.y) * (0.65 + 0.5 * grand), net = 1.0 - smoothstep(14.0, 40.0, loin), e = 0.012 + 0.004 * loin;
  vec4 pi = pierreDe(q, dalle, a, b);
  float hx = pierreDe(q + vec2(e, 0.0), dalle, a, b).r - pierreDe(q - vec2(e, 0.0), dalle, a, b).r, hy = pierreDe(q + vec2(0.0, e), dalle, a, b).r - pierreDe(q - vec2(0.0, e), dalle, a, b).r;
  // Terre tassée dans les joints, haute le long des murs, balayée où l'on marche
  float terreH = 0.27 + 0.55 * exp(-max(vSol.y - 0.35, 0.0) * 2.6) + (moyen - 0.5) * 0.62 + (grand - 0.5) * 0.40 + (petit - 0.5) * 0.14 - usure * 0.14, estTerre = smoothstep(-0.05, 0.04, terreH - pi.r);
  Couche terre = lireCouche(p, 13.0, 2.3, dx, dy), pg = lireCouche(q + pi.g * 9.0, 2.0, 1.9, a, b);
  vec3 ct = vec3(0.285, 0.212, 0.142) * mix(vec3(1.0), terre.c, 1.2) * (0.8 + 0.36 * petit);
  // Galets de l'oued et calcaire du Zalagh : gris chaud, quelques pierres presque noires
  float id2 = fract(pi.g * 7.31 + 0.13); vec3 cp = mix(vec3(0.388, 0.328, 0.240), vec3(0.284, 0.250, 0.198), smoothstep(0.30, 0.75, pi.g)); cp = mix(cp, vec3(0.375, 0.285, 0.212), smoothstep(0.80, 0.9, id2) * net);
  cp *= mix(1.0, 0.72 + 0.52 * id2, net) * mix(vec3(1.0), pg.c, 0.4) * (0.86 + 0.28 * grand) * (1.0 - 0.25 * pi.a); cp *= mix(1.0, 1.16, usure * smoothstep(0.7, 0.95, pi.r)); cp = mix(cp, ct, 0.30 * (1.0 - 0.6 * usure) * (0.4 + petit));
  float nez = 0.0, ombre = 1.0;
  if ((code & ${MARCHES}) != 0) { // pas-d'âne : un rang de grandes pierres, puis l'ombre de la marche
    float f = fract(vSol.z / 1.62 + (moyen - 0.5) * 0.06) * 1.62; nez = smoothstep(0.02, 0.05, f) * smoothstep(0.24, 0.20, f); ombre = 1.0 - 0.55 * smoothstep(0.10, 0.0, abs(f - 0.0)) * (0.6 + 0.4 * net); cp = mix(cp, vec3(0.43, 0.385, 0.31) * mix(vec3(1.0), pg.c, 0.6), nez * 0.75); estTerre *= 1.0 - 0.7 * nez;
  }
  vec3 c = mix(cp, ct, estTerre) * ombre * mix(1.0, 0.5 + 0.5 * smoothstep(0.02, 0.6, max(pi.r, terreH)), net);
  solR = mix(clamp(pg.r * 0.5 + 0.40 - 0.22 * usure, 0.36, 1.0), 0.96, estTerre);
  solN = vec2(-hx, -hy) * 0.052 / (2.0 * e) * net * (1.0 - estTerre) + vec2(pg.n.x, -pg.n.y) * 0.22 + vec2(terre.n.x, -terre.n.y) * 0.6 * estTerre;
  if (code >= ${EAU}) { // caniveau : bordure de pierre, puis l'eau qui descend vers l'oued
    float lit = smoothstep(0.24, 0.15, axe), filet = smoothstep(0.15, 0.09, axe + (petit - 0.5) * 0.07), bordure = smoothstep(0.38, 0.33, axe) * (1.0 - lit); vec3 bain = code >= ${ROUGE} ? vec3(0.235, 0.040, 0.030) : vec3(0.060, 0.062, 0.052);
    c = mix(c, vec3(0.35, 0.31, 0.25) * (0.8 + 0.4 * pg.r), bordure * 0.6); c *= 1.0 - 0.55 * lit; c = mix(c, c * mix(vec3(0.6), bain * 4.0, code >= ${ROUGE} ? 0.7 : 0.0), smoothstep(0.9, 0.2, axe) * smoothstep(0.45, 0.7, moyen) * 0.8); c = mix(c, bain, filet * 0.86);
    solN = mix(solN, vec2(0.05 * sin(vSol.z * 23.0 + petit * 9.0), 0.04 * sin(vSol.z * 31.0)), filet); solR = mix(mix(solR, 0.55, lit), 0.10, filet);
  }
  c *= 1.0 - 0.34 * exp(-max(vSol.y - 0.3, 0.0) * 4.5); // le pied des murs reste à l'ombre
  diffuseColor.rgb = max(c, vec3(0.004));
}`;

function materiau(renderer) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -10 }); if (!renderer) return m;
  const pierres = lesPierres(renderer), u = { ...uniformesMatieres, uPaves: { value: pierres.paves }, uDalles: { value: pierres.dalles } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSol; attribute vec2 aSens; varying vec4 vSol; varying vec2 vSens; varying vec3 vOu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSol = aSol; vSens = aSens; vOu = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <color_fragment>', COULEUR).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = solR;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (matDetail > 0.5) normal = normalize(normal + mat3(viewMatrix) * vec3(-vSens.y * solN.x + vSens.x * solN.y, 0.0, vSens.x * solN.x + vSens.y * solN.y));');
  };
  m.customProgramCacheKey = () => 'sol-fes'; return m;
}

/** `eau(x, z)` : distance à l'axe de l'oued. `ponts` (eaux.js) : le pavé passe sur leur tablier, d'un parapet à l'autre. */
export function creerPavage(H, eau, renderer, ponts = []) {
  /** Ramène un point sur le tablier qui le porte, ou rend null. */
  const tablier = (x, z) => { for (const p of ponts) { const c = Math.cos(p.a), s = Math.sin(p.a), dx = x - p.x, dz = z - p.z, v = dx * s + dz * c, w = Math.min(p.large, 4.4) / 2 + 0.05; let u = dx * c - dz * s; if (Math.abs(v) > p.l * 0.31 - 0.05 || Math.abs(u) > w + 1.6) continue; u = Math.max(-w, Math.min(w, u)); return { x: p.x + u * c + v * s, z: p.z - u * s + v * c, y: p.y + 0.03 }; } return null; }, porte = new Set();
  const P = [], S = [], D = [], I = [], sommet = (x, z, dy, u, b, s, code, dx, dz) => { P.push(x, H(x, z) + dy, z); S.push(u, b, s, code); D.push(dx, dz); };
  /** Une grille de nl × nc sommets rangés ligne à ligne à partir de n0. */
  const coudre = (n0, nl, nc, talus, dedans) => {
    // Une arête du terrain entre deux sommets percerait la pierre : on soulève les deux juste assez pour la couvrir
    const plus = new Float32Array(nl * nc), couvrir = (a, b) => { if (porte.has(n0 + a) || porte.has(n0 + b)) return; const A = 3 * (n0 + a), B = 3 * (n0 + b); for (const t of [0.25, 0.5, 0.75]) { const e = H(P[A] + (P[B] - P[A]) * t, P[A + 2] + (P[B + 2] - P[A + 2]) * t) + 0.01 - (P[A + 1] + (P[B + 1] - P[A + 1]) * t); if (e > plus[a]) plus[a] = e; if (e > plus[b]) plus[b] = e; } };
    for (let j = 0; j < nl; j++) for (let i = 0; i < nc; i++) { const a = j * nc + i; if (i < nc - 1) couvrir(a, a + 1); if (j < nl - 1) { couvrir(a, a + nc); if (i < nc - 1) couvrir(a + 1, a + nc); } }
    for (let a = 0; a < nl * nc; a++) P[3 * (n0 + a) + 1] += Math.min(0.15, plus[a]);
    for (let j = 0; j < nl - 1; j++) for (let i = 0; i < nc - 1; i++) { const a = n0 + j * nc + i, b = a + 1, c = a + nc, d = c + 1, ya = P[3 * a + 1], yb = P[3 * b + 1], yc = P[3 * c + 1], yd = P[3 * d + 1];
      if (Math.max(ya, yb, yc, yd) - Math.min(ya, yb, yc, yd) > talus || dedans?.((P[3 * a] + P[3 * d]) / 2, (P[3 * a + 2] + P[3 * d + 2]) / 2)) continue; // le talus d'une terrasse reste en terre
      const k = porte.has(a) + porte.has(b) + porte.has(c) + porte.has(d); if (k && k < 4) continue;
      if (!k && (eau(P[a * 3], P[a * 3 + 2]) < 7 || eau(P[d * 3], P[d * 3 + 2]) < 7)) continue; I.push(a, b, c, b, d, c); }
  };
  for (const t of TERRASSES) {
    if (DE_TERRE.has(t.id)) continue; const l = t.l + 2.4, p = t.p + 2.4, nl = Math.ceil(p / 1.5) + 1, nc = Math.ceil(l / 1.5) + 1, n0 = P.length / 3;
    for (let j = 0; j < nl; j++) for (let i = 0; i < nc; i++) { const u = l * (i / (nc - 1) - 0.5), v = p * (j / (nl - 1) - 0.5); sommet(t.x - u, t.z + v, 0.008, u, Math.min(l / 2 - Math.abs(u), p / 2 - Math.abs(v)) + 0.4, v, DALLE, 0, 1); }
    const m = PARVIS[t.id] ?? 0.4; coudre(n0, nl, nc, 0.5, (x, z) => Math.abs(x - t.x) < t.l / 2 - m && Math.abs(z - t.z) < t.p / 2 - m);
  }
  rues.forEach((r, k) => {
    const Q = r.ligne.points, L = r.ligne.longueur, nl = Math.ceil(L / PAS) + 1, w = r.l / 2 + MARGE, nc = Math.ceil((2 * w) / PAS) + 1, n0 = P.length / 3; let i = 0, s0 = 0;
    const code = (EN_DALLES.has(r.id) ? DALLE : 0) + (r.raide ? MARCHES : 0) + (r.id === 'teinturiers' ? ROUGE : MOUILLEES.has(r.id) ? EAU : 0);
    for (let j = 0; j < nl; j++) {
      const s = (L * j) / (nl - 1); let g = Math.hypot(Q[i + 1].x - Q[i].x, Q[i + 1].z - Q[i].z); while (s > s0 + g && i < Q.length - 2) { s0 += g; i++; g = Math.hypot(Q[i + 1].x - Q[i].x, Q[i + 1].z - Q[i].z); }
      const t = g > 0 ? (s - s0) / g : 0, x = Q[i].x + (Q[i + 1].x - Q[i].x) * t, z = Q[i].z + (Q[i + 1].z - Q[i].z) * t;
      // Direction adoucie sur deux points : aucun pli dans les tournants
      const A = Q[Math.max(0, i - (t < 0.5 ? 1 : 0))], B = Q[Math.min(Q.length - 1, i + (t < 0.5 ? 1 : 2))], n = Math.hypot(B.x - A.x, B.z - A.z) || 1, dx = (B.x - A.x) / n, dz = (B.z - A.z) / n;
      for (let c = 0; c < nc; c++) { const u = 2 * w * (c / (nc - 1) - 0.5); sommet(x - dz * u, z + dx * u, 0.018 + (k % 5) * 0.004, u, Math.min(w - Math.abs(u), Math.min(s, L - s) + 0.7), s, code, dx, dz); const t = tablier(x - dz * u, z + dx * u); if (t) { const n = P.length / 3 - 1; porte.add(n); P[3 * n] = t.x; P[3 * n + 1] = t.y; P[3 * n + 2] = t.z; S[4 * n + 1] = Math.max(S[4 * n + 1], 0.45); } }
    }
    coudre(n0, nl, nc, 9);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aSol', new THREE.Float32BufferAttribute(S, 4)); g.setAttribute('aSens', new THREE.Float32BufferAttribute(D, 2)); g.setIndex(I); g.computeVertexNormals();
  // Mêmes sommets pour tous, un carreau de 96 m par maillage : seuls ceux qui sont dans le champ se dessinent
  const carreaux = new Map(), groupe = new THREE.Group(), matiere = materiau(renderer); groupe.name = 'pavage';
  for (let t = 0; t < I.length; t += 3) { const c = Math.floor(P[I[t] * 3] / 96) * 1000 + Math.floor(P[I[t] * 3 + 2] / 96); let l = carreaux.get(c); if (!l) carreaux.set(c, (l = [])); l.push(I[t], I[t + 1], I[t + 2]); }
  for (const l of carreaux.values()) {
    const q = new THREE.BufferGeometry(), b = new THREE.Box3(), v = new THREE.Vector3(); for (const nom in g.attributes) q.setAttribute(nom, g.attributes[nom]); q.setIndex(l);
    for (const i of l) b.expandByPoint(v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); q.boundingBox = b; q.boundingSphere = b.getBoundingSphere(new THREE.Sphere());
    const o = new THREE.Mesh(q, matiere); o.name = 'pavage'; o.receiveShadow = true; o.renderOrder = 3; o.matrixAutoUpdate = false; groupe.add(o);
  }
  return groupe;
}
