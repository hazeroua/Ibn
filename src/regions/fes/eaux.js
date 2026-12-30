/**
 * L'eau de Fès : l'oued qui dévale la ville, ses ponts, ses moulins, et la grande roue des jardins royaux [H : 26 m, 1287].
 * L'eau est un ruban qui suit le tracé du relief ; elle court plus vite et blanchit où la pente se raidit.
 */
import * as THREE from 'three';
import { uBrume, GLSL_BRUME_PARS } from '../../coeur/brume.js';
import { textureBruit } from '../../coeur/textures.js';
import { C, ton, alea } from '../../monde/batiments/outils.js';
import * as E from '../../monde/batiments/elements.js';
import { Chantier } from '../../monde/batiments/chantier.js';
import { auFil, CHUTES, MOULINS, niveau, OUED } from './relief.js';
import { rues } from './maisons.js';
import { BRIQUE, CEDRE, CEDRE_CLAIR, PISE, PISE_BAS } from './formes.js';

const PIERRE = 0xa99272, SOMBRE = 0x75644e, LARGE = 6.4;

const VERT = /* glsl */`
attribute vec3 cours; attribute float eau; varying vec3 vMonde, vCours, vBrume; varying float vFogDepth, vEau;
void main() { vEau = eau; vec4 w = modelMatrix * vec4(position, 1.0), v = viewMatrix * w; vMonde = w.xyz; vCours = cours; vFogDepth = -v.z; vBrume = v.xyz; gl_Position = projectionMatrix * v; }`;
const FRAG = /* glsl */`
#define USE_FOG
#define FOG_EXP2
uniform sampler2D uBruit; uniform float temps, force; uniform vec3 zenith, horizon, lumiere, dirLumiere;
varying vec3 vMonde, vCours; varying float vEau;
${GLSL_BRUME_PARS}
void main() {
  vec3 v = normalize(cameraPosition - vMonde), teinte; float s = vCours.x, c = vCours.y, vif = vCours.z, loin = distance(cameraPosition, vMonde);
  float t = temps * mix(0.5, 2.6, vif);
  vec4 a = texture2D(uBruit, vec2(s * 0.09 - t * 0.10, c * 0.30)), b = texture2D(uBruit, vec2(s * 0.27 - t * 0.26, c * 0.62 + 0.3)), g = texture2D(uBruit, vec2(s * 0.021 - t * 0.02, c * 0.07)), f2 = texture2D(uBruit, vec2(s * 0.055 - t * 0.11, c * 0.85 + g.r * 0.35));
  float amp = mix(0.26, 0.8, vif) / (1.0 + loin * 0.012); vec3 n = normalize(vec3((a.r + b.g - 1.0) * amp, 1.0, (a.g + b.r - 1.0) * amp));
  float fres = 0.04 + 0.78 * pow(1.0 - max(dot(normalize(vec3(n.x * 0.4, n.y, n.z * 0.4)), v), 0.0), 4.0); vec3 r = reflect(-v, n); r.y = abs(r.y);
  float jour = clamp(dot(horizon, vec3(0.42)) + 0.004, 0.0, 1.0);
  vec3 fond = mix(vec3(0.088, 0.072, 0.042), vec3(0.014, 0.026, 0.021), smoothstep(0.08, 0.72, vEau + (g.g - 0.5) * 0.3)) * (0.7 + 0.5 * g.r);
  vec3 col = mix(fond * jour * mix(vec3(1.0), lumiere, 0.25), mix(horizon * vec3(0.115, 0.095, 0.066), mix(horizon, zenith, 0.75) * 0.52, smoothstep(0.24, 0.80, r.y + (b.r - 0.5) * 0.4)), min(fres, 0.5)); // les murs et les berges cachent le bas du ciel
  col += lumiere * min(force, 3.0) * pow(max(dot(n, normalize(v + dirLumiere)), 0.0), 220.0) * 0.26;
  vec4 fil = texture2D(uBruit, vec2(c * 0.55 + g.r * 0.2, s * 0.05 - t * 0.35)); // la nappe d'une chute : des filets, jamais un drap
  float ecume = smoothstep(0.86 - 0.40 * vif, 1.0 - 0.24 * vif, f2.r * 0.40 + b.g * 0.36 + fil.r * 0.34) * smoothstep(0.10, 0.6, vif);
  float raide = smoothstep(0.55, 0.85, 1.0 - abs(normalize(cross(dFdx(vMonde), dFdy(vMonde))).y)), y = vMonde.y + temps * 2.1; // la chute : des fils qui tombent droit, l'eau noire entre eux
  float f1 = texture2D(uBruit, vec2(c * 0.23 + s * 0.071, y * 0.030)).r, f3 = texture2D(uBruit, vec2(c * 1.37 + s * 0.13, y * 0.085)).g, large = texture2D(uBruit, vec2(c * 0.061 + s * 0.037, y * 0.010)).b;
  ecume = mix(ecume, smoothstep(0.42, 0.74, f1 * 0.34 + f3 * 0.42 + large * 0.30) * 0.9, raide);
  col = mix(col, vec3(0.50, 0.53, 0.50) * jour, clamp(ecume, 0.0, 0.74));
  float f = facteurBrume(teinte); gl_FragColor = vec4(mix(col, teinte, f), smoothstep(0.02, 0.22, vEau + (b.g - 0.5) * 0.12) * max(mix(0.58, 0.94, smoothstep(0.15, 0.75, vEau)), max(fres * 0.9, ecume))); // mince sur la berge : on voit les galets
}`;

/** Ruban d'eau : une section tous les quelques mètres, et deux de plus à chaque chute. `eau` : profondeur, pour que le bord se fonde dans la berge. */
function ruban(ctx, H) {
  const T = [-6.4, -5.5, -4.7, -3.2, 0, 3.2, 4.7, 5.5, 6.4], N = T.length, S = [], L = OUED.longueur; let s = 0;
  const jusqua = (fin) => { while (s < fin - 0.6) { S.push([s, niveau(s), 0.12]); s += Math.abs(auFil(s).x) < 330 ? 2.6 : 12; } };
  for (const c of CHUTES) { jusqua(c.s); S.push([c.s, c.haut, 0.55], [c.s + 0.5, c.bas, 1], [c.s + 1.4, c.bas - 0.004, 0.7], [c.s + 3, c.bas - 0.008, 0.26]); s = c.s + 6; } jusqua(L);
  const n = S.length, pos = new Float32Array(n * N * 3), cours = new Float32Array(n * N * 3), eau = new Float32Array(n * N), idx = [];
  for (let i = 0; i < n; i++) {
    const [u, y, vif] = S[i], a = auFil(Math.max(0, u - 4)), b = auFil(Math.min(L, u + 4)), p = auFil(u), l = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l;
    for (let k = 0; k < N; k++) { const q = i * N + k, x = p.x - dz * T[k], z = p.z + dx * T[k]; pos.set([x, y, z], q * 3); cours.set([u, T[k], vif], q * 3); eau[q] = y - H(x, z); if (i && k) idx.push(q - N - 1, q - N, q - 1, q - N, q, q - 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('cours', new THREE.BufferAttribute(cours, 3)); g.setAttribute('eau', new THREE.BufferAttribute(eau, 1)); g.setIndex(idx); g.computeBoundingSphere();
  const pal = ctx.ciel.palette, u = { ...uBrume, fogColor: { value: pal.horizon }, fogDensity: { value: 0.0003 }, fogNear: { value: 0 }, fogFar: { value: 1 }, uBruit: { value: textureBruit() }, temps: { value: 0 }, force: { value: 1 }, zenith: { value: pal.milieu }, horizon: { value: pal.horizon }, lumiere: { value: pal.lumiere }, dirLumiere: { value: ctx.ciel.directionSoleil.clone() } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true, toneMapped: false, fog: false })); m.name = 'oued'; m.renderOrder = 4; m.matrixAutoUpdate = false;
  return { objet: m, maj(dt) { u.temps.value += dt; u.force.value = pal.force * (ctx.ciel.nuit > 0.9 ? 0.45 : 0.55); u.fogDensity.value = ctx.scene.fog.density; u.dirLumiere.value.copy(ctx.ciel.nuit > 0.9 ? ctx.ciel.directionLune : ctx.ciel.directionSoleil); } };
}
/** La terre mouillée au ras de l'eau, dans la ville : un voile sombre qui remonte la berge et s'efface. */
function rivesMouillees(H) {
  const T = [3.6, 4.6, 5.3, 6, 6.8, 7.8], N = T.length, P = [], K = [], I = [], L = OUED.longueur;
  for (const c of [-1, 1]) { let av = -1; for (let s = 0; s < L; s += 1.6) {
    const p = auFil(s); if (Math.abs(p.x) > 330) { av = -1; continue; } const a = auFil(s - 4 < 0 ? 0 : s - 4), b = auFil(Math.min(L, s + 4)), l = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l, y = niveau(s), n0 = P.length / 3;
    for (const d of T) { const x = p.x - dz * c * d, z = p.z + dx * c * d, h = H(x, z), e = h - y; P.push(x, h + 0.04, z); K.push(0.030, 0.026, 0.020, d > 7.5 ? 0 : 0.66 * Math.min(1, Math.max(0, (0.72 - e) / 0.6))); }
    if (av >= 0) for (let k = 1; k < N; k++) { const q = av + k, w = n0 + k; if (c > 0) I.push(q - 1, q, w - 1, q, w, w - 1); else I.push(q - 1, w - 1, q, q, w - 1, w); } av = n0;
  } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 4)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.34, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -10 })); m.name = 'rives mouillées'; m.receiveShadow = true; m.renderOrder = 3; m.matrixAutoUpdate = false; return m;
}
/** Les seuils : un mur de blocs usés en travers du courant, et ce que l'eau a roulé à son pied. Repère du monde. */
function seuils(B) {
  const r = alea(859);
  for (const c of CHUTES) {
    const p = auFil(c.s), h = c.haut - c.bas; if (Math.abs(p.x) > 640) continue; B.ici(p.x, p.z).pose(p.x, c.haut, p.z, Math.atan2(p.dx, p.dz));
    for (let i = -6; i <= 6; i++) { const bord = Math.abs(i) > 4, haut = bord ? r.entre(0.15, 0.5) : r.chance(0.16) ? r.entre(0.06, 0.2) : r.entre(-0.16, -0.05), k = ton(SOMBRE, r.entre(0.62, 0.86)); B.g.boite(i + r.entre(-0.08, 0.08), -h - 1.3, -0.56 + r.entre(-0.1, 0.04), 1.06, h + 1.3 + haut, r.entre(0.6, 0.85), ton(k, 0.55), { haut: k, dessus: ton(k, bord ? 1.25 : 0.95), arr: 0.09 }); }
    for (let i = 0; i < 7; i++) bloc(B, r.entre(-4.6, 4.6), -h - 0.2, r.entre(1.1, 3), r.entre(0.28, 0.66), r); B.fin();
  }
}
/** Un bloc roulé, sombre en bas là où l'eau le mouille. */
export function bloc(B, x, y, z, e, r, sec = 1) { const k = ton(0x7d705c, r.entre(0.7, 1) * sec); B.d.tour(x, y, z, [[e * 0.9, 0, ton(k, 0.3)], [e * r.entre(1, 1.2), e * 0.24, ton(k, 0.42)], [e * r.entre(0.78, 0.98), e * 0.5, ton(k, 0.9)], [e * r.entre(0.4, 0.55), e * 0.66, k], [0, e * 0.7, ton(k, 1.08)]], 8, k); }

/** Où les rues franchissent l'oued : milieu, direction, bouts sur la terre ferme. */
export function ponts(H) {
  const L = [];
  for (const u of rues) {
    const P = u.ligne.points; let m = -1, d = 2.6; for (let i = 0; i < P.length; i++) { const q = OUED.pres(P[i].x, P[i].z).d; if (q < d) { d = q; m = i; } } if (m < 0) continue;
    let i = m, j = m; while (i > 0 && OUED.pres(P[i].x, P[i].z).d < 10) i--; while (j < P.length - 1 && OUED.pres(P[j].x, P[j].z).d < 10) j++;
    const a = P[i], b = P[j], l = Math.hypot(b.x - a.x, b.z - a.z), f = OUED.pres(P[m].x, P[m].z), vallee = f.y, o = niveau(f.s), ya = H(a.x, a.z), yb = H(b.x, b.z);
    L.push({ id: u.id, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, a: Math.atan2(b.x - a.x, b.z - a.z), l, large: u.l, eau: o, ya, yb, y: Math.max(vallee + 2.9, Math.max(ya, yb) + 0.3) });
  }
  return L;
}
/** Une maison voisine d'un pont ouvre sa porte à la hauteur de la rampe, et n'y tient pas boutique. */
export function seuilsDesPonts(maisons, P) {
  for (const m of maisons) for (const p of P) {
    if (!m.facade) continue; const x = m.x + (Math.sin(m.a) * m.p) / 2 - p.x, z = m.z + (Math.cos(m.a) * m.p) / 2 - p.z, s = x * Math.sin(p.a) + z * Math.cos(p.a), u = x * Math.cos(p.a) - z * Math.sin(p.a); if (Math.abs(s) > p.l / 2 + 2 || Math.abs(u) > p.large / 2 + 2) continue;
    const L = p.l * 0.62, k = Math.min(1, Math.max(0, (Math.abs(s) - L / 2) / ((p.l - L) / 2))), y = p.y + ((s < 0 ? p.ya : p.yb) - p.y) * k; m.pont = true; if (Math.abs(s) < L / 2 + 0.8) m.sansPorte = true; if (y > m.porte) m.porte = y;
  }
}
/** Repère : milieu du pont, y = 0 au tablier, la rue suit z. Le tablier descend vers chaque rive par une rampe. */
function pont(B, p, r) {
  const w = Math.min(p.large, 4.4), prof = p.y - p.eau + 1.2, L = p.l * 0.62, coul = ton(PIERRE, 0.72);
  B.pose(0, -prof, 0, Math.PI / 2); B.g.murArc({ l: L, h: prof, e: w + 0.7, ouv: Math.min(8.4, L - 3), hn: Math.max(0.7, prof - 4.9), coul: SOMBRE, haut: PIERRE, brise: Math.min(1, (prof - 1.1) / 4.6), cotes: true });
  for (const s of [0, Math.PI]) { B.pose(0, 0, 0, s); E.bandeau(B.d, { hn: Math.max(0.7, prof - 4.9), R: Math.min(4.2, L / 2 - 1.5), S: Math.min(4.2, L / 2 - 1.5) + 0.5, z: (w + 0.7) / 2, ep: 0.08, blocs: 19, brise: Math.min(1, (prof - 1.1) / 4.6), coul: (k) => ton(k % 2 ? PIERRE : SOMBRE, 1) }); B.fin(); } B.fin();
  B.solide(0, -0.9, 0, w + 0.7, 0.92, L); B.g.quad([-w / 2, 0.02, L / 2], [w / 2, 0.02, L / 2], [w / 2, 0.02, -L / 2], [-w / 2, 0.02, -L / 2], ton(PIERRE, 0.92));
  for (const s of [-1, 1]) {
    const y = (s < 0 ? p.ya : p.yb) - p.y, z0 = (s * L) / 2, z1 = (s * p.l) / 2 + s * Math.max(-1.6, -y / 0.42 - (p.l - L) / 2), n = Math.max(3, Math.ceil(Math.abs(z1 - z0) / 0.55)), larg = w + 0.7;
    B.g.boite(0, -1.6, z0 - s * 0.14, w, 1.61, 0.34, coul, { haut: PIERRE, dessus: ton(PIERRE, 0.95), faces: 'SNH' }); // le bout du tablier : aucun jour sous la première marche
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, z = z0 + (z1 - z0) * t, h = y * t, e = Math.abs(z1 - z0) / n; B.g.boite(0, h - 2.2, z, larg, 2.22, e + 0.02, coul, { haut: PIERRE, dessus: ton(PIERRE, 0.9 + 0.08 * (i % 3)), faces: 'EOSNH', arr: 0.03 }); B.solide(0, h - 2.2, z, larg, 2.22, e + 0.02); }
    B.g.boite(s * (w / 2 + 0.2), 0, 0, 0.4, 0.95, L, coul, { haut: PIERRE, arr: 0.08 }); B.solide(s * (w / 2 + 0.2), 0, 0, 0.4, 0.95, L);
    for (const q of [-1, 1]) { B.g.boite(s * (w / 2 + 0.22), -0.1, (q * L) / 2, 0.62, 1.3, 0.62, coul, { haut: ton(PIERRE, 1.08) }); B.solide(s * (w / 2 + 0.22), 0, (q * L) / 2, 0.6, 1.2, 0.6); }
  }
}

/** Une roue : rayon R, largeur l, n pales. Axe selon x ; elle tourne autour. */
function roue(R, l, n, godets) {
  const B = new Chantier({ x0: -R, z0: -R, lx: 2 * R, lz: 2 * R }), e = Math.max(0.09, R * 0.03), P = (a, q, x) => [x, Math.cos(a) * q, Math.sin(a) * q];
  B.d.poutre([-l / 2 - 0.5, 0, 0], [l / 2 + 0.5, 0, 0], e * 3, CEDRE);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832;
    for (const x of [-l / 2, l / 2]) { B.d.poutre(P(a, R, x), P(b, R, x), e * 1.3, CEDRE_CLAIR); if (R > 6) B.d.poutre(P(a, R * 0.72, x), P(b, R * 0.72, x), e, CEDRE); if (i % Math.max(1, Math.round(n / (R > 6 ? 16 : 8))) === 0) B.d.poutre([x, 0, 0], P(a, R, x), e * 1.4, CEDRE); }
    const q = R * (R > 6 ? 0.93 : 0.74); B.d.quad(P(a, R * 1.03, -l / 2), P(a, R * 1.03, l / 2), P(a, q, l / 2), P(a, q, -l / 2), ton(CEDRE_CLAIR, 0.8)); B.d.quad(P(a + 0.004, R * 1.03, l / 2), P(a + 0.004, R * 1.03, -l / 2), P(a + 0.004, q, -l / 2), P(a + 0.004, q, l / 2), ton(CEDRE_CLAIR, 0.6));
    if (godets) B.d.tour(...[l / 2 + 0.22, Math.cos(a) * R * 0.98, Math.sin(a) * R * 0.98], [[0.14, -0.2, C.terre], [0.2, 0.05, C.terre], [0.12, 0.22, C.brique]], 6, C.terre);
  }
  const F = B.finaliser('roue', 99).groupe, g = new THREE.Group(); g.add(F);
  return g;
}
/** Un moulin : la maison de pierre et de brique, la passerelle, la meule qu'on devine. Repère : la rivière vers +z. */
function moulin(B, r) {
  B.g.boite(0, -2.6, -1.2, 6.4, 6.4, 5.2, ton(SOMBRE, 0.9), { haut: ton(PISE, r.entre(0.85, 1)), dessus: PISE }); B.solide(0, -2.6, -1.2, 6.4, 6.4, 5.2); B.pose(0, 0, 1.4); E.fenetre(B, -1.7, 1.7, { l: 0.5, h: 0.6, coul: CEDRE, allumee: true }); E.fondArc(B.d, 1.5, 0.3, 0.9, 1, 0.03, C.ombre); B.fin();
  B.pose(0, 0, -3.8, Math.PI); E.porte(B, 0.8, r, { l: 1.2, h: 1.8, coul: CEDRE, cadre: BRIQUE }); E.fenetre(B, -1.7, 1.6, { l: 0.5, h: 0.6, coul: CEDRE }); B.fin();
  B.g.boite(0, 3.75, -1.2, 6.7, 0.3, 5.5, ton(BRIQUE, 0.9), { haut: BRIQUE }); for (const s of [-1, 1]) { B.g.boite(s * 1.2, -2.8, 3.4, 0.5, 3.3, 0.7, ton(SOMBRE, 0.8), { haut: PIERRE }); }
  B.d.boite(0, 0.35, 2.9, 4.2, 0.12, 0.9, CEDRE_CLAIR, { faces: 'EOSNHB' });
}

/** Position au bord de l'oued : le long du tracé (au plus près de x, z), à d mètres du côté c. */
function rive(x, z, c, d) { const o = OUED.pres(x, z), nx = -o.dz * c, nz = o.dx * c; return { x: o.x + nx * d, z: o.z + nz * d, y: niveau(o.s), a: Math.atan2(-nx, -nz), fx: o.x + nx * 4.3, fz: o.z + nz * 4.3, dx: o.dx, dz: o.dz }; }
export { MOULINS };

export function creerEaux(A) {
  const { H } = A, R = ruban(A.ctx, H), r = alea(26), P = ponts(H), M = []; A.groupe.add(rivesMouillees(H), R.objet);
  A.lieu('seuils', 0, 0, 640, seuils, { monde: true, y: 0, loin: 9e9, moyen: 30, pres: 90, cache: 420, chantier: { nx: 6, nz: 3 } });
  for (const p of P) A.lieu('pont ' + p.id, p.x, p.z, 14, (B) => pont(B, p, r), { angle: p.a, y: p.y, loin: 700 });
  MOULINS.forEach(([x, z, c], i) => {
    const q = rive(x, z, c, 9.6), y = Math.max(q.y + 0.9, H(q.x, q.z) - 0.4); A.lieu('moulin', q.x, q.z, 6, (B) => moulin(B, r), { angle: q.a, y, loin: 700 }); M.push({ ...q, l: 7, p: 7 });
    const g = roue(2.35, 1.1, 14), sens = 0.5 + r() * 0.35; A.animer({ objet: g, maj(t) { g.children[0].rotation.x = t * sens; } }, q.fx, q.y + 1.55, q.fz, Math.atan2(q.dx, q.dz), 420);
  });
  // La grande roue, au pied de Fès la Neuve, et son aqueduc
  const q = rive(-560, 185, -1, 5), g = roue(13, 1.9, 48, true), y = q.y + 12.1; A.animer({ objet: g, maj(t) { g.children[0].rotation.x = t * 0.16; } }, q.fx, y, q.fz, Math.atan2(q.dx, q.dz), 1800);
  A.lieu('grande roue', q.x, q.z, 40, (B) => {
    for (const s of [-1, 1]) { B.g.tronc(s * 0, -4, s * 2.1 + (4.3 - 5) * -1, 5.2, 16.6, 1.5, 0.55, ton(PISE_BAS, 0.9), PISE); B.solide(0, -4, s * 2.1 + 0.7, 5, 16, 1.4); }
    for (let i = 0; i < 6; i++) { const z = -7.2 - i * 9.2, sol = H(...(({ x, z }) => [x, z])(B.monde(0, 0, z))) - q.y; B.pose(0, sol - 1, z, Math.PI / 2); B.g.murArc({ l: 9.2, h: 25.4 - sol, e: 1.6, ouv: 6.2, hn: Math.max(2, 18 - sol), coul: PISE_BAS, haut: PISE, brise: 1.1, cotes: true }); B.fin(); B.solide(0, sol - 1, z - 4.6, 1.6, 25, 2.6); }
  }, { angle: q.a, y: q.y, loin: 9e9 });
  return { ponts: P, moulins: M, maj: R.maj };
}
