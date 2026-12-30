/**
 * Prairie : des centaines de milliers de brins autour de la caméra, posés par la carte graphique.
 *
 * Une carte de 256 x 256 points suit le joueur. `lire(x, z, s)` la remplit (monde/couvert.js) : hauteur du sol, part couverte,
 * hauteur de l'herbe, sécheresse, couleur de la terre. Le nuanceur sème, plie, teinte et efface chaque brin d'après elle.
 * Les brins se font plus rares et plus larges avec la distance, puis prennent la couleur du sol : on ne voit pas où ils s'arrêtent.
 */
import * as THREE from 'three';
import { uVent } from './brume.js';
import { creerHasard } from './hasard.js';
import { GLSL_SOUFFLE, uPas, uContreJour } from './flore_matiere.js';

const N = 256, PAS = 0.6, TUILE = 3, PORTEE = [40, 58, 74];
const TRACE = 128, PAS_TRACE = 0.25;
const BRINS = 2100;
/** Une tuile par distance : [brins, segments, tuiles au plus, jusqu'à (m)]. Les brins sont rangés par rang, les premiers tiennent le plus loin. */
const NIVEAUX = [[BRINS, 3, 70, 13], [1600, 2, 60, 19], [820, 2, 110, 27], [430, 1, 260, 42], [195, 1, 800, 1e9]];

const PARS = /* glsl */`#include <common>
attribute vec4 aBrin; attribute vec4 aTuile; uniform highp sampler2D prSol; uniform sampler2D prTeinte; uniform sampler2D prTrace; uniform vec4 prCarte; uniform float prPortee;
varying vec3 vBCoul; varying vec3 vBQuoi;
${GLSL_SOUFFLE}
vec4 lireSol(vec2 p) { return textureLod(prSol, p / ${(N * PAS).toFixed(1)}, 0.0); }`;
const CORPS = /* glsl */`
  // Tuile tournée d'un quart de tour au hasard : le même semis ne se reconnaît pas
  vec2 o = aBrin.xy - 0.5; float q = aTuile.z; o = q < 0.5 ? o : q < 1.5 ? vec2(-o.y, o.x) : q < 2.5 ? -o : vec2(o.y, -o.x);
  vec2 pb = aTuile.xy + (o + 0.5) * ${TUILE.toFixed(1)}; vec3 h3 = fract(vec3(aBrin.z * 17.13 + aTuile.w, aBrin.w * 23.71 + aTuile.w * 3.0, aBrin.z * 41.3 + aBrin.w * 7.0 + aTuile.w * 5.0));
  float rang = aBrin.w, dp2 = distance(pb, cameraPosition.xz), garde = dp2 < 9.0 ? 1.0 : max(0.055, 1.0 / (1.0 + (dp2 - 9.0) * 0.16 + (dp2 - 9.0) * (dp2 - 9.0) * 0.006));
  if (rang > garde || dp2 > prPortee) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; } // brin trop fin pour cette distance : rien d'autre à calculer
  vec4 S = lireSol(pb); ivec2 it = ivec2(mod(floor(pb / ${PAS.toFixed(2)} + 0.5), ${N}.0)); vec4 T = texelFetch(prTeinte, it, 0); vec3 terreB = T.rgb * T.rgb; float chaume = step(0.4, T.a) * step(T.a, 0.6);
  if (chaume > 0.5) { // la faucille a laissé des rangs : on s'y cale
    vec4 S1 = texelFetch(prSol, it, 0); S.yzw = S1.yzw; float an = S.w * 3.14159265; vec2 le = vec2(cos(an), sin(an)), tr = vec2(-le.y, le.x); float u = dot(pb, tr); u = floor(u / 0.31 + 0.5) * 0.31 + (h3.x - 0.5) * 0.09; pb = le * dot(pb, le) + tr * u; S.x = lireSol(pb).x; S.w = 1.0;
  }
  float d = distance(vec3(pb.x, S.x, pb.y), cameraPosition);
  float la = 1.0 / sqrt(max(garde, 0.10)), present = smoothstep(garde, garde * 0.8, rang) * smoothstep(prPortee, prPortee * 0.72, d + h3.y * 9.0);
  // Touffes : les brins se serrent autour de pieds irréguliers, la terre paraît entre eux
  vec2 g = pb * 2.1 + vec2(sin(pb.y * 0.7), cos(pb.x * 0.6)); vec2 gi = floor(g), gf = fract(g) - 0.5; float hg = fract(sin(dot(gi, vec2(12.9898, 78.233))) * 43758.5453), hg2 = fract(hg * 57.31); vec2 ce = (vec2(hg, hg2) - 0.5) * 0.5; float touffe = 1.0 - smoothstep(0.12, 0.62, length(gf - ce));
  float couvre = S.y * (0.55 + 0.9 * touffe) * mix(0.6 + 0.8 * hg2, 1.0, chaume); present *= step(h3.y, couvre) * step(0.02, S.y);
  float genreB = h3.z, epi = step(0.80, genreB) * (1.0 - chaume) * step(0.12, S.z), largeB = step(genreB, 0.10) * (1.0 - chaume);
  float H = S.z * (0.45 + 0.75 * h3.x) * (0.65 + 0.6 * touffe * hg) * (1.0 + epi * 0.55 - largeB * 0.45) * present; if (chaume > 0.5) H = S.z * (0.6 + 0.6 * h3.x) * present;
  float foule = textureLod(prTrace, pb / ${(TRACE * PAS_TRACE).toFixed(1)}, 0.0).r * step(max(abs(pb.x - prCarte.x), abs(pb.y - prCarte.y)), ${(TRACE * PAS_TRACE / 2 - 0.5).toFixed(1)}); H *= 1.0 - 0.55 * foule;
  float t = position.y, s = position.x, a = h3.z * 61.0 + aBrin.z * 40.0; vec2 dir = vec2(cos(a), sin(a)); vec3 vu = normalize(vec3(cameraPosition.x - pb.x, 0.0, cameraPosition.z - pb.y));
  float cou = chaume > 0.5 ? 0.12 + 1.5 * step(0.86, genreB) : (0.25 + 0.75 * h3.y * h3.y) * (1.0 + S.w * 0.5) + foule * 1.8 + largeB * 0.6; // le chaume garde quelques pailles couchées
  float lB = mix(mix(0.0024, 0.0020, S.w), 0.0045, largeB) * (0.7 + 0.7 * h3.x); if (chaume > 0.5) lB = 0.0024;
  float effile = chaume > 0.5 ? 1.0 : (1.0 - t * t * 0.92); effile = mix(effile, 0.45 + 2.6 * smoothstep(0.62, 0.78, t) * (1.0 - smoothstep(0.86, 1.0, t)), epi);
  float demiL = max(lB * la, d * 0.00042) * effile;
  vec3 transversal = normalize(vec3(-dir.y, 0.0, dir.x) + vec3(-vu.z, 0.0, vu.x) * (dot(vec2(-dir.y, dir.x), vec2(-vu.z, vu.x)) < 0.0 ? -0.8 : 0.8));
  float co = cou * t * t; vec3 pB = vec3(pb.x, S.x - 0.015, pb.y) + vec3(dir.x * co * H * 0.75, H * t / sqrt(1.0 + co * co * 0.9), dir.y * co * H * 0.75) + transversal * (demiL * s);
  vec3 pied = vec3(pb.x, S.x, pb.y); if (chaume < 0.5) pB += souffle(pied, t, H * t * t * 0.42 * (1.0 - foule), h3.y); pB += ecarter(pied, H * t); if (present < 0.02) pB = pied - vec3(0.0, 1.0, 0.0);
  // Teinte : verte près de l'eau, paille en septembre, chaque pied un peu différent
  vec3 vertB = mix(vec3(0.085, 0.115, 0.030), vec3(0.17, 0.19, 0.060), h3.x), secB = mix(vec3(0.36, 0.265, 0.125), vec3(0.62, 0.50, 0.27), h3.x * 0.7 + 0.3 * hg);
  float se = clamp(S.w + (hg - 0.5) * 0.45 + (h3.y - 0.5) * 0.35 - largeB * 0.35 + epi * 0.4, 0.0, 1.0); vec3 cB = mix(vertB, secB, se); cB = mix(cB, vec3(0.30, 0.225, 0.15), step(0.9, h3.y) * 0.6);
  cB = mix(cB, vertB * 1.25, (1.0 - smoothstep(0.05, 0.75, t)) * (0.75 - 0.35 * S.w) * (1.0 - chaume)); // il a plu : le pied reverdit
  cB = mix(cB, terreB * 1.12, clamp(smoothstep(prPortee * 0.30, prPortee * 0.85, d) * 0.72 + 0.14, 0.0, 1.0));
  vBCoul = cB * (0.88 + 0.24 * hg2); vBQuoi = vec3(mix(0.30, 1.0, smoothstep(0.0, 0.75, t)) , 1.0 - se * 0.45, 0.0); vBQuoi.x = mix(vBQuoi.x, 1.0, 1.0 - clamp(S.y * 1.3, 0.25, 1.0));
  vec3 transformed = pB; vec3 nB = normalize(vec3(dir.x * 0.42, 1.0, dir.y * 0.42) + transversal * s * 0.35);`;

export class Prairie {
  /** lire(x, z, s) : remplit s = [sol, part couverte 0-1, hauteur d'herbe (m), sécheresse 0-1 (angle/π pour le chaume), r, v, b (racines carrées), genre (0 herbe, 0,5 chaume)] */
  constructor(groupe, lire) {
    this.lire = lire; this.sol = new Float32Array(N * N * 4); this.teinte = new Uint8Array(N * N * 4); this.trace = new Uint8Array(TRACE * TRACE); this.s = new Float32Array(8); this.ci = this.cj = null; this.file = []; this.foulees = 0;
    const tex = (d, c, format, type, filtre) => { const t = new THREE.DataTexture(d, c, c, format, type); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = filtre; t.generateMipmaps = false; t.needsUpdate = true; return t; };
    this.tSol = tex(this.sol, N, THREE.RGBAFormat, THREE.FloatType, THREE.LinearFilter); this.tTeinte = tex(this.teinte, N, THREE.RGBAFormat, THREE.UnsignedByteType, THREE.NearestFilter); this.tTrace = tex(this.trace, TRACE, THREE.RedFormat, THREE.UnsignedByteType, THREE.LinearFilter);
    this.uniformes = { prSol: { value: this.tSol }, prTeinte: { value: this.tTeinte }, prTrace: { value: this.tTrace }, prCarte: { value: new THREE.Vector4() }, prPortee: { value: PORTEE[2] } };
    const mat = this.materiau(), h = creerHasard(4021), alea = Array.from({ length: BRINS }, () => [h(), h(), h()]);
    // Beaucoup de brins fins de près, peu de brins larges au loin. Un brin garde sa place d'une tuile à l'autre.
    this.tuiles = NIVEAUX.map(([n, seg, max], rang) => {
      const p = [], b = [], idx = []; for (let i = 0; i < n; i++) { const o = p.length / 3, [x, z, r] = alea[i]; for (let k = 0; k <= seg; k++) { const t = k / seg; for (const s of k === seg ? [0] : [-1, 1]) { p.push(s, t, 0); b.push(x, z, r, i / BRINS); } if (k < seg - 1) idx.push(o + 2 * k, o + 2 * k + 1, o + 2 * k + 3, o + 2 * k, o + 2 * k + 3, o + 2 * k + 2); else if (k === seg - 1) idx.push(o + 2 * k, o + 2 * k + 1, o + 2 * k + 2); } }
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(p.length), 3)); g.setAttribute('aBrin', new THREE.Float32BufferAttribute(b, 4)); g.setIndex(idx); const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aTuile', a); g.instanceCount = 0;
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.receiveShadow = true; m.renderOrder = -19 + 2 * rang; groupe.add(m); return { m, a, max, n: 0 };
    });
    this.pas = Array.from({ length: 6 }, () => ({ x: 1e9, z: 0 }));
  }
  materiau() {
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), u = this.uniformes;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uVent, uPas, uContreJour, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', PARS).replace('#include <beginnormal_vertex>', CORPS + '\n vec3 objectNormal = nB;').replace('#include <begin_vertex>', '').replace('#include <project_vertex>', 'vec4 mvPosition = viewMatrix * vec4(transformed, 1.0); gl_Position = projectionMatrix * mvPosition;').replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4(transformed, 1.0);').replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = mat3(viewMatrix) * objectNormal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBCoul; varying vec3 vBQuoi; uniform float uContreJour;').replace('#include <color_fragment>', 'diffuseColor.rgb = vBCoul;').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS > 0
            { vec3 vue = normalize(vViewPosition); float dos = max(dot(-vue, directionalLights[0].direction), 0.0); reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * vec3(1.1, 1.12, 0.7) * ((0.10 + dos * dos * dos) * uContreJour * 0.75 * vBQuoi.y); }
          #endif
          reflectedLight.indirectDiffuse *= vBQuoi.x; reflectedLight.directDiffuse *= mix(0.45, 1.0, vBQuoi.x);`);
    };
    m.customProgramCacheKey = () => 'prairie'; m.name = 'prairie'; return m;
  }
  point(i, j) { // case du monde (i, j) → sa place dans la carte
    const s = this.s, k = (((j % N) + N) % N) * N + (((i % N) + N) % N); this.lire(i * PAS, j * PAS, s); const o = k * 4; for (let e = 0; e < 4; e++) { this.sol[o + e] = s[e]; this.teinte[o + e] = Math.max(0, Math.min(255, s[4 + e] * 255)); }
  }
  /** Refait la carte autour d'un point : tout d'un coup après un saut, par bandes en marchant. */
  suivre(x, z, tout = false) {
    const ci = Math.round(x / PAS), cj = Math.round(z / PAS), D = N / 2; let change = false;
    if (tout || this.ci === null || Math.abs(ci - this.ci) > 60 || Math.abs(cj - this.cj) > 60) { for (let j = cj - D; j < cj + D; j++) for (let i = ci - D; i < ci + D; i++) this.point(i, j); this.ci = ci; this.cj = cj; change = true; } else if (Math.abs(ci - this.ci) + Math.abs(cj - this.cj) > 4) {
      let budget = 5; while (budget-- > 0 && (this.ci !== ci || this.cj !== cj)) { if (this.ci !== ci) { const e = Math.sign(ci - this.ci); this.ci += e; const i = e > 0 ? this.ci + D - 1 : this.ci - D; for (let j = this.cj - D; j < this.cj + D; j++) this.point(i, j); } if (this.cj !== cj) { const e = Math.sign(cj - this.cj); this.cj += e; const j = e > 0 ? this.cj + D - 1 : this.cj - D; for (let i = this.ci - D; i < this.ci + D; i++) this.point(i, j); } } change = true;
    }
    if (change) this.tSol.needsUpdate = this.tTeinte.needsUpdate = true; return change;
  }
  /** Range les tuiles visibles par distance. visible(x, z, rayon) */
  remplir(cx, cz, niveau, visible) {
    const P = PORTEE[niveau]; this.uniformes.prPortee.value = P; for (const t of this.tuiles) t.n = 0; const r = Math.ceil(P / TUILE), ti = Math.floor(cx / TUILE), tj = Math.floor(cz / TUILE);
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const x = (ti + i) * TUILE, z = (tj + j) * TUILE, mx = x + TUILE / 2, mz = z + TUILE / 2, d = Math.hypot(mx - cx, mz - cz); if (d > P + 2 || !visible(mx, mz, 2.6)) continue;
      const k = (((Math.floor(mz / PAS) % N) + N) % N) * N + (((Math.floor(mx / PAS) % N) + N) % N); let y = 0; for (const e of [0, 2, -2, 2 * N, -2 * N]) y = Math.max(y, this.sol[(((k + e) + N * N) % (N * N)) * 4 + 1]); if (y < 0.02) continue; // rien ne pousse là
      const t = this.tuiles[NIVEAUX.findIndex((v) => d < v[3])]; if (t.n >= t.max) continue; const h = Math.abs(Math.sin((ti + i) * 12.9898 + (tj + j) * 78.233) * 43758.5453) % 1; t.a.array.set([x, z, Math.floor(h * 4), h], t.n * 4); t.n++;
    }
    for (const t of this.tuiles) { t.m.geometry.instanceCount = t.n; t.m.visible = t.n > 0; t.a.clearUpdateRanges(); t.a.addUpdateRange(0, t.n * 4); t.a.needsUpdate = true; }
  }
  /** corps : [{ x, y, z, r }] qui foulent l'herbe ; elle met une vingtaine de secondes à se relever. */
  fouler(corps, dt, cx, cz) {
    const U = uPas.uPas.value; this.uniformes.prCarte.value.set(cx, cz, 0, 0); let ecrit = false;
    for (let i = 0; i < U.length; i++) { const c = corps[i]; if (!c) { U[i].w = 0; continue; } U[i].set(c.x, c.y, c.z, c.r); const p = this.pas[i]; if ((c.x - p.x) ** 2 + (c.z - p.z) ** 2 < 0.02) continue; p.x = c.x; p.z = c.z; const R = c.r * 0.7, n = Math.ceil(R / PAS_TRACE); for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) { const f = 1 - Math.hypot(a, b) * PAS_TRACE / R; if (f <= 0) continue; const k = (((Math.round(c.z / PAS_TRACE) + b) % TRACE + TRACE) % TRACE) * TRACE + ((Math.round(c.x / PAS_TRACE) + a) % TRACE + TRACE) % TRACE; this.trace[k] = Math.max(this.trace[k], Math.min(255, f * 420)); } ecrit = true; }
    if ((this.foulees += dt) > 0.4) { this.foulees = 0; const t = this.trace; for (let k = 0; k < t.length; k++) if (t[k]) { t[k] = Math.max(0, t[k] - 5); ecrit = true; } }
    if (ecrit) this.tTrace.needsUpdate = true;
  }
}
