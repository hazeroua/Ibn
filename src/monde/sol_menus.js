/**
 * Ce que les gens, les bêtes et le vent laissent par terre, autour de la caméra.
 *
 * Le monde est découpé en cases de 4 m. Une couronne de cases suit la caméra ; chaque case possède ses places dans des
 * réserves, si bien qu'en avançant on ne tire au sort que les cases qui entrent ; seules les cases devant l'œil sont envoyées
 * à la carte graphique. Le tirage dépend de la case : en
 * revenant sur ses pas, on retrouve les mêmes tessons. Tout se pose sur `hauteur`, couché selon la pente.
 */
import * as THREE from 'three';
import { bruit, hacher, lisse } from '../coeur/hasard.js';
import { SOL, EMPRISES, dansRect } from './batiments/plan.js';
import { enVille, distanceMur, usureVille, microVille, voie } from './sol_micro_ville.js';
import { microDehors, piste } from './sol_micro_dehors.js';
import { DEMI, poidsDunes, distanceSebkha, interieur, distanceLac, balaye } from '../coeur/relief.js';
import { CHAUME, LABOUR, OLIVAIE, JARDIN, parcelle, distanceSente, distanceOued, affleurement } from '../coeur/terroir.js';
import { creerMatiere, MATIERES } from '../coeur/matieres.js';
import { FORMES, regard } from './sol_menus_formes.js';

const C = 4, R = 6, W = 2 * R + 1, CASES = W * W, FIN = R * C - 2;
/** Places par case, puis teintes possibles (linéaires). */
const GENRES = {
  paille: [18, [[0.52, 0.37, 0.15], [0.43, 0.31, 0.14], [0.60, 0.46, 0.22]]],
  gravier: [14, [[0.36, 0.30, 0.22], [0.27, 0.22, 0.165], [0.42, 0.29, 0.20]]],
  caillou: [5, [[0.37, 0.31, 0.235], [0.28, 0.235, 0.18], [0.40, 0.28, 0.20]]],
  crottin: [2, [[0.19, 0.13, 0.06], [0.24, 0.17, 0.085]]],
  tesson: [2, [[0.40, 0.17, 0.085], [0.46, 0.25, 0.14], [0.13, 0.19, 0.155], [0.50, 0.42, 0.30]]],
  noyaux: [4, [[0.17, 0.085, 0.04], [0.23, 0.125, 0.06]]],
  pelure: [2, [[0.62, 0.24, 0.03], [0.50, 0.36, 0.06], [0.44, 0.20, 0.09]]],
  feuilles: [7, [[0.20, 0.17, 0.055], [0.30, 0.185, 0.07], [0.13, 0.155, 0.06]]],
  corde: [1, [[0.38, 0.28, 0.155]]],
  chiffon: [1, [[0.09, 0.14, 0.27], [0.33, 0.17, 0.12], [0.42, 0.36, 0.27], [0.40, 0.26, 0.07]]],
  plume: [2, [[0.55, 0.51, 0.45], [0.24, 0.17, 0.12], [0.34, 0.33, 0.33]]],
  brindille: [4, [[0.25, 0.18, 0.115], [0.32, 0.25, 0.17]]],
  platras: [7, [[0.56, 0.49, 0.38], [0.45, 0.33, 0.22]]],
  charbon: [3, [[0.045, 0.04, 0.037], [0.07, 0.06, 0.053], [0.19, 0.18, 0.165]]],
  copeaux: [3, [[0.50, 0.33, 0.17], [0.40, 0.24, 0.12]]],
  grains: [3, [[0.50, 0.33, 0.12], [0.40, 0.11, 0.04], [0.42, 0.30, 0.05], [0.16, 0.14, 0.05]]],
  touffe: [3, [[0.42, 0.33, 0.16], [0.35, 0.29, 0.15]]],
};
const NOMS = Object.keys(GENRES), I = Object.fromEntries(NOMS.map((n, i) => [n, i]));

/** Ce qu'on trouve dans chaque quartier : rectangles, puis poids. Le premier qui contient le point l'emporte. */
const table = (o) => { const t = []; let s = 0; for (const n in o) { s += o[n]; t.push(I[n], s); } for (let i = 1; i < t.length; i += 2) t[i] /= s; return t; };
const QUARTIERS = [
  [EMPRISES.souk, table({ grains: 6, paille: 6, noyaux: 4, pelure: 3, corde: 2, chiffon: 1, tesson: 1, feuilles: 2, copeaux: 1, gravier: 1 })],
  [EMPRISES.place, table({ paille: 7, crottin: 2, noyaux: 5, pelure: 2.5, feuilles: 5, plume: 2, grains: 2, gravier: 3, corde: 0.6 })],
  [[-165, -110, -63, -93], table({ charbon: 9, gravier: 3, platras: 2, tesson: 1, copeaux: 3, paille: 2 })], // forgerons
  [[-165, -77, -58, -44], table({ chiffon: 3, brindille: 3, corde: 2, paille: 4, tesson: 2, plume: 1, gravier: 2, feuilles: 2 })], // teinturiers
  [[-68, -145, -47, -52], table({ copeaux: 3, crottin: 3, paille: 5, gravier: 3, chiffon: 1, platras: 1, plume: 3 })], // tanneurs : raclures, fiente, écorces
];
const RUELLES = [table({ paille: 6, gravier: 4, feuilles: 3, platras: 3, noyaux: 2, pelure: 1, plume: 1.4, brindille: 1, tesson: 1 }), table({ paille: 8, gravier: 4, crottin: 2, grains: 1.5, feuilles: 2, tesson: 1.2, corde: 0.6, noyaux: 1.5, plume: 1 }), table({ copeaux: 2.5, paille: 4, gravier: 4, platras: 4, tesson: 1.4, chiffon: 0.4, brindille: 2, feuilles: 2 })];
const DEHORS = {
  piste: table({ gravier: 8, caillou: 3, paille: 2.5, crottin: 1.8, brindille: 1, tesson: 0.3 }), friche: table({ gravier: 6, caillou: 4, touffe: 5, brindille: 3, paille: 3, crottin: 0.5, feuilles: 1 }),
  chaume: table({ paille: 10, gravier: 3, grains: 1.4, caillou: 1, plume: 0.6 }), labour: table({ platras: 7, caillou: 4, paille: 2, touffe: 1, gravier: 3 }), olivaie: table({ feuilles: 8, brindille: 5, noyaux: 2.5, gravier: 3, caillou: 2, touffe: 1 }),
  jardin: table({ feuilles: 5, paille: 4, brindille: 2, platras: 3, pelure: 0.8, gravier: 1 }), oued: table({ caillou: 10, gravier: 9, brindille: 2 }), sel: table({ platras: 6, plume: 0.4 }), dune: table({ brindille: 3, touffe: 2, gravier: 1 }), roche: table({ caillou: 7, gravier: 8, touffe: 2 }), rive: table({ gravier: 5, tesson: 0.7, brindille: 5, plume: 2, caillou: 3 }),
};

export function creerMenus({ hauteur }) {
  const groupe = new THREE.Group(); groupe.name = 'menus'; groupe.matrixAutoUpdate = false;
  const materiau = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), uMilieu = { value: new THREE.Vector3() };
  materiau.onBeforeCompile = (s) => { // naît et meurt en grandissant, à la lisière : rien n'apparaît d'un coup
    s.uniforms.uMenus = uMilieu;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uMenus;').replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\ntransformed *= 1.0 - smoothstep(${(FIN - 5).toFixed(1)}, ${FIN.toFixed(1)}, distance(instanceMatrix[3].xz, uMenus.xz));\n#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); // brin vu de dessous : même lumière que dessus
  };
  materiau.customProgramCacheKey = () => 'sol-menus';
  const lots = NOMS.map((n) => {
    const o = new THREE.InstancedMesh(FORMES[n](), materiau, CASES * GENRES[n][0]); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(o.count * 3), 3); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.instanceColor.setUsage(THREE.DynamicDrawUsage);
    o.frustumCulled = false; o.matrixAutoUpdate = false; o.receiveShadow = true; o.name = 'menus-' + n; groupe.add(o); const cap = o.count; o.count = 0; o.visible = false; return { o, q: GENRES[n][0], teintes: GENRES[n][1], n: 0, m: new Float32Array(cap * 16), c: new Float32Array(cap * 3), nb: new Uint8Array(CASES) };
  });

  const D = { h: 0, nu: 0, eau: 0, aux: 0 }, etat = new Int32Array(CASES * 2).fill(1e9); let g = 0; const tir = (a, b) => hacher(a, b, ++g) / 4294967296;
  const tirer = (t, u) => { for (let i = 1; i < t.length; i += 2) if (u < t[i]) return t[i - 1]; return t[t.length - 2]; };

  function poser(genre, place, x, z, a, e, eMax, u) {
    const l = lots[genre]; if (l.n >= l.q) return; const k = place * l.q + l.n++, m = l.m, c = l.c, d = 0.09, y = hauteur(x, z);
    let nx = (hauteur(x - d, z) - hauteur(x + d, z)) / (2 * d), nz = (hauteur(x, z - d) - hauteur(x, z + d)) / (2 * d); const ln = Math.hypot(nx, 1, nz), ny = 1 / ln; nx /= ln; nz /= ln;
    // Repère couché sur la pente, tourné de a
    let ux = Math.cos(a), uz = Math.sin(a), uy = -(ux * nx + uz * nz) / ny; const lu = Math.hypot(ux, uy, uz); ux /= lu; uy /= lu; uz /= lu;
    const vx = uy * nz - uz * ny, vy = uz * nx - ux * nz, vz = ux * ny - uy * nx, o = k * 16, h = e * eMax;
    m[o] = ux * h; m[o + 1] = uy * h; m[o + 2] = uz * h; m[o + 4] = nx * e; m[o + 5] = ny * e; m[o + 6] = nz * e; m[o + 8] = vx * h; m[o + 9] = vy * h; m[o + 10] = vz * h; m[o + 12] = x; m[o + 13] = y - 0.002; m[o + 14] = z; m[o + 15] = 1;
    const t = l.teintes[Math.min(l.teintes.length - 1, (u * l.teintes.length) | 0)], f = 0.78 + 0.44 * ((u * 17.3) % 1); c[k * 3] = t[0] * f; c[k * 3 + 1] = t[1] * f; c[k * 3 + 2] = t[2] * f;
  }

  function ville(x, z, t, tas, place, i, k) {
    const mur = distanceMur(x, z); if (mur < 0.05) return;
    let q = null; for (let n = 0; n < QUARTIERS.length; n++) if (dansRect(x, z, QUARTIERS[n][0])) { q = QUARTIERS[n][1]; break; }
    if (!q) { for (const n in EMPRISES) if (dansRect(x, z, EMPRISES[n])) return; }
    const v = voie(x, z); if (!q && (!v.g || v.d > v.g.demi + 1.2)) return;
    // Le balai et les pieds poussent tout vers les murs et dans les creux
    const p = 0.95 * Math.exp(-mur * 1.5) + 1.0 * tas * tas + 0.10 - 0.25 * usureVille(x, z) * (1 - tas); if (t > p) return;
    microVille(x, z, D); if (D.eau > 0) return;
    poser(tirer(q ?? RUELLES[v.g.n % 3], tir(i, k)), place, x, z, tir(i, k) * 6.283, 0.75 + 0.6 * tir(i, k), 1, tir(i, k));
  }
  function campagne(x, z, t, tas, place, i, k) {
    if (Math.abs(x) > DEMI - 4 || Math.abs(z) > DEMI - 4) return; const y = hauteur(x, z); if (y < 0.25) return;
    const dune = poidsDunes(x, z), v = piste(x, z), od = distanceOued(x, z), ro = affleurement(x, z), pr = v.g ? Math.abs(v.d) - v.g.l : 9; let q = DEHORS.friche, dens = 0.5, gros = 1;
    if (distanceSebkha(x, z) < 1.04) { q = DEHORS.sel; dens = 0.12; } else if (dune > 0.4) { q = DEHORS.dune; dens = pr < 0 ? 0.12 : 0.03; } else if (od < 1) { q = DEHORS.oued; dens = 1; gros = 1.5; } else if (pr < 0.8) { q = DEHORS.piste; dens = pr < -0.6 ? 0.42 : 0.95; } // les roues chassent les pierres vers les bords
    else if (interieur(x, z) < 45 || distanceLac(x, z) < 16) { q = DEHORS.rive; dens = 0.4; } else if (ro > 0.3) { q = DEHORS.roche; dens = 0.85; gros = 1.35; } else if (Math.abs(distanceSente(x, z)) < 1) { q = DEHORS.piste; dens = 0.45; }
    else { const c = parcelle(x, z).p.type; q = c === CHAUME ? DEHORS.chaume : c === LABOUR ? DEHORS.labour : c === OLIVAIE ? DEHORS.olivaie : c === JARDIN ? DEHORS.jardin : DEHORS.friche; if (c === LABOUR) gros = 1.3; if (c === CHAUME) dens = 0.7; }
    const net = balaye ? balaye(x, z) : 0; if (net > 0) { dens *= 1 - net; gros = 0.8; if (net > 0.6) q = RUELLES[1]; } // rues et cours d'une autre région
    if (t > dens * (0.4 + 1.1 * tas)) return; if (y < 14) { microDehors(x, z, y, 0, D); if (D.eau > 0) return; }
    const u = tir(i, k); poser(tirer(q, tir(i, k)), place, x, z, tir(i, k) * 6.283, (0.65 + 1.0 * u * u) * gros, 1 + 0.35 * tir(i, k), tir(i, k));
  }

  function remplir(i, k, place) {
    for (const l of lots) l.n = 0;
    g = 200;
    for (let n = 0; n < 120; n++) { const x = (i + tir(i, k)) * C, z = (k + tir(i, k)) * C, t = tir(i, k), tas = lisse(-0.05, 0.5, bruit(x / 1.35 + 11, z / 1.35) + 0.4 * bruit(x / 0.5, z / 0.5 + 7)); (enVille(x, z) ? ville : campagne)(x, z, t, tas, place, i, k); }
    for (const l of lots) l.nb[place] = l.n; neuf = true;
  }

  /** Serre bout à bout les cases visibles. Refait quand on avance, qu'on tourne ou qu'une case vient d'être remplie. */
  let plaques = null, neuf = true, vx = 1e9, vz = 0, va = 0; const avant = new THREE.Vector3(), liste = new Uint8Array(CASES);
  function serrer(camera) {
    const x = camera.position.x, z = camera.position.z; camera.getWorldDirection(avant); const plat = Math.hypot(avant.x, avant.z), a = Math.atan2(avant.x, avant.z), e = Math.abs(Math.atan2(Math.sin(a - va), Math.cos(a - va)));
    if (!neuf && Math.hypot(x - vx, z - vz) < 1 && e < 0.1) return; neuf = false; vx = x; vz = z; va = a;
    const demi = Math.min(1.5, Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect) + 0.16), ax = avant.x / (plat || 1), az = avant.z / (plat || 1), co = Math.cos(demi), si = Math.sin(demi); let n = 0;
    for (let p = 0; p < CASES; p++) { if (etat[p * 2] > 1e8) continue; const dx = (etat[p * 2] + 0.5) * C - x, dz = (etat[p * 2 + 1] + 0.5) * C - z, long = dx * ax + dz * az, cote = Math.abs(dx * az - dz * ax); if (plat < 0.35 || long * si - cote * co > -C) liste[n++] = p; }
    for (const l of lots) {
      const M = l.o.instanceMatrix, K = l.o.instanceColor; let w = 0;
      for (let j = 0; j < n; j++) { const p = liste[j], o = p * l.q, fin = o + l.nb[p]; for (let k = o; k < fin; k++, w++) { for (let b = 0; b < 16; b++) M.array[w * 16 + b] = l.m[k * 16 + b]; for (let b = 0; b < 3; b++) K.array[w * 3 + b] = l.c[k * 3 + b]; } }
      l.o.count = w; l.o.visible = w > 0; if (!w) continue; M.clearUpdateRanges(); M.addUpdateRange(0, w * 16); K.clearUpdateRanges(); K.addUpdateRange(0, w * 3); M.needsUpdate = K.needsUpdate = true;
    }
    if (plaques) { const A = plaques.o.instanceMatrix.array, T = plaques.places; let w = 0; for (let i = 0; i < T.length; i += 16) if ((T[i + 12] - x) ** 2 + (T[i + 14] - z) ** 2 < 3600) { for (let b = 0; b < 16; b++) A[w * 16 + b] = T[i + b]; w++; } plaques.o.count = w; plaques.o.visible = w > 0; plaques.o.instanceMatrix.needsUpdate = true; }
  }

  const mod = (a) => ((a % W) + W) % W;
  function suivre(x, z, budget) {
    const ci = Math.floor(x / C), ck = Math.floor(z / C); uMilieu.value.set(x, 0, z);
    for (let r = 0; r <= R; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { // les plus proches d'abord
      if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const i = ci + a, k = ck + b, p = mod(k) * W + mod(i); if (etat[p * 2] === i && etat[p * 2 + 1] === k) continue;
      etat[p * 2] = i; etat[p * 2 + 1] = k; remplir(i, k, p); if (--budget <= 0) return;
    }
  }
  return {
    groupe,
    /** Regards d'égout au fil des rigoles : [{ x, z, a }]. */
    percer(regards) {
      const o = new THREE.InstancedMesh(regard(), creerMatiere({ matiere: MATIERES.pierre_lisse, color: new THREE.Color(0.33, 0.29, 0.235) }), regards.length), m = new THREE.Matrix4(); o.name = 'regards'; o.receiveShadow = true; o.matrixAutoUpdate = false;
      regards.forEach((r, i) => o.setMatrixAt(i, m.makeRotationY(-r.a + 0.16 * Math.sin(i * 2.4)).setPosition(r.x, SOL + 0.04, r.z))); o.frustumCulled = false; groupe.add(o); plaques = { o, places: o.instanceMatrix.array.slice() }; neuf = true;
    },
    maj(camera) { suivre(camera.position.x, camera.position.z, 2); serrer(camera); },
    preparer(x, z) { suivre(x, z, 1e9); },
    oublier() { etat.fill(1e9); },
    regler(niveau) { groupe.visible = niveau > 0; },
  };
}
