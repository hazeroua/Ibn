/**
 * La campagne entre les lieux : des lignes qui mènent l'œil et des choses qui bougent, le long des pistes. [P]
 * Séguia et son eau, roue à eau et son âne, champs de couleurs que le vent couche, linge, épouvantails, fours qui fument, meules.
 *
 *   const C = creerCampagneVive(ctx, { PISTES });   parent.add(C.groupe);   C.maj(oeil, dt)
 *
 * STATIONS : [piste, mètres depuis son début, côté (1 à droite en partant, -1 à gauche), écart à l'axe, genre, options].
 * Chaque station cherche autour d'elle un sol assez plat, libre, à l'écart des pistes ; si elle n'en trouve pas, elle s'efface.
 */
import * as THREE from 'three';
import { uVent } from '../../coeur/brume.js';
import { creerHasard, fbm } from '../../coeur/hasard.js';
import { habiller, MATIERES } from '../../coeur/matieres.js';
import { ton } from '../damas/mailleur.js';
import { Etabli } from './etabli.js';
import { noria_bati, noria_manege, noria_roue } from './objets_campagne.js';
import { creerDecors } from './pose.js';
import { creerEtoffes, creerFumees } from './vent.js';

export const STATIONS = [
  // Vers le Vieux Puits, puis le bivouac : la grande chevauchée de la mission 2
  ['puits', 300, 1, 20, 'champ', { sorte: 'sorgho' }], ['puits', 392, -1, 17, 'epouvantail'], ['puits', 418, -1, 24, 'champ', { sorte: 'carthame' }], ['puits', 500, 1, 48, 'four'], ['puits', 560, -1, 15, 'linge'], ['puits', 640, 1, 16, 'champ', { sorte: 'feves' }], ['puits', 660, 1, 11, 'meules'],
  ['puits', 770, -1, 18, 'champ', { sorte: 'sorgho' }], ['puits', 800, -1, 13, 'epouvantail'], ['puits', 850, 1, 70, 'four'], ['puits', 905, 1, 14, 'meules'], ['puits', 965, -1, 20, 'champ', { sorte: 'carthame' }],
  // Vers l'oasis : les jardins du lac, leur roue et leur canal
  ['oasis', 118, 1, 20, 'champ', { sorte: 'feves' }], ['oasis', 150, 1, 27, 'noria'], ['oasis', 205, 1, 19, 'champ', { sorte: 'sorgho' }], ['oasis', 262, -1, 15, 'epouvantail'], ['oasis', 330, -1, 46, 'four'], ['oasis', 385, 1, 14, 'meules'], ['oasis', 470, -1, 19, 'champ', { sorte: 'carthame' }],
  // Vers le village de l'Ariana
  ['ariana', 130, 1, 18, 'champ', { sorte: 'feves' }], ['ariana', 175, -1, 14, 'linge'], ['ariana', 235, -1, 19, 'champ', { sorte: 'sorgho' }], ['ariana', 290, 1, 13, 'epouvantail'], ['ariana', 340, 1, 42, 'four'],
  // Vers Carthage, vers les oliviers
  ['carthage', 150, -1, 19, 'champ', { sorte: 'carthame' }], ['carthage', 235, 1, 14, 'meules'], ['carthage', 330, -1, 40, 'four'], ['oliveraie', 95, 1, 13, 'linge'],
];
/** couleur basse, haute, tête ; hauteur, écart entre rangs, entre plants, largeur des feuilles. */
const CULTURES = {
  sorgho: { bas: 0x6e6434, haut: 0xa8954a, tete: 0x8a3c1a, h: 1.3, rang: 1.05, pas: 0.7, l: 0.44, k: 0.36 },
  carthame: { bas: 0x6a6a38, haut: 0x9a8a44, tete: 0xc9701c, h: 0.78, rang: 1.0, pas: 0.72, l: 0.36, k: 0.34 },
  feves: { bas: 0x3f5232, haut: 0x6c8250, tete: 0x7e9260, h: 0.56, rang: 1.0, pas: 0.72, l: 0.46, k: 0.5 },
};

/** Un pied : trois feuilles arquées et une tête. Neuf à dix triangles, couleurs aux sommets. */
function plant(C) {
  const p = [], c = [], f = (a, b, d, ca, cb, cd) => { p.push(...a, ...b, ...d); for (const q of [ca, cb, cd]) c.push(...ton(q, 1)); };
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4, x = Math.cos(a), z = Math.sin(a), w = C.l * 0.085, h = C.h * (0.72 + 0.12 * i), b1 = [-z * w, 0, x * w], b2 = [z * w, 0, -x * w], m1 = [x * C.l * 0.55 - z * w, h * 0.72, z * C.l * 0.55 + x * w], m2 = [x * C.l * 0.55 + z * w, h * 0.72, z * C.l * 0.55 - x * w], t = [x * C.l * 1.3, h * 0.55, z * C.l * 1.3]; f(b1, b2, m1, C.bas, C.bas, C.haut); f(m1, b2, m2, C.haut, C.bas, C.haut); f(m1, m2, t, C.haut, C.haut, C.haut); }
  const k = C.h * C.k * 0.42, y = C.h * 0.86; f([-k * 0.5, y, 0], [k * 0.5, y, 0], [0, y + k * 1.5, 0], C.tete, C.tete, C.tete); f([0, y, -k * 0.5], [0, y, k * 0.5], [0, y + k * 1.5, 0], C.tete, C.tete, C.tete);
  const g = new THREE.BufferGeometry(), n = new Float32Array(p.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c), 3)); return g;
}
let tige = null;
/** Les rangs plient sous la rafale : on voit le vent traverser le champ. */
function matiereChamp() {
  if (tige) return tige; tige = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  tige.onBeforeCompile = (s) => { s.uniforms.uVent = uVent.uVent; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uVent;').replace('#include <begin_vertex>', `#include <begin_vertex>
    { vec3 b = instanceMatrix[3].xyz; float t = uVent.z, o = dot(b.xz, uVent.xy) * 0.16 - t * 1.5, r = 0.5 + 0.5 * sin(o + 0.8 * sin(b.x * 0.09 + t * 0.2)), a = position.y * (0.10 + 0.26 * r * r + 0.05 * sin(t * 4.0 + b.x * 3.0 + b.z)) * min(uVent.w, 2.2); vec2 v = uVent.xy * a; float c = instanceMatrix[0][0], e = instanceMatrix[2][0], q = c * c + e * e; transformed.xz += vec2(v.x * c - v.y * e, v.x * e + v.y * c) / q; transformed.y -= a * a * 0.4; }`); };
  tige.customProgramCacheKey = () => 'champ-au-vent'; tige.name = 'champ'; tige.userData.partage = true; return tige;
}

let eau = null;
/** Eau de séguia : sombre, lisse, des rides qui filent dans le sens du courant (uv.y en mètres). */
export function matiereEauVive() {
  if (eau) return eau; eau = new THREE.MeshStandardMaterial({ color: 0x33443c, roughness: 0.09, metalness: 0 }); eau.defines = { USE_UV: '' };
  eau.onBeforeCompile = (s) => { s.uniforms.uVent = uVent.uVent; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uVent;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    { float t = uVent.z * 1.4, a = vUv.y * 5.0 - t * 5.0, b = vUv.x * 9.0; vec3 r = vec3(sin(a + sin(b * 1.3 + t) * 1.2) * 0.035 + sin(a * 2.7 + b * 1.7) * 0.03 + sin(a * 5.3 - b * 2.9) * 0.022, 0.0, sin(b * 2.0 + a * 0.6) * 0.035 + sin(b * 4.1 - a * 1.9) * 0.025); normal = normalize(normal + (viewMatrix * vec4(r, 0.0)).xyz); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>\n    { float e = smoothstep(0.32, 0.5, abs(vUv.x - 0.5)), m = sin(vUv.y * 9.0 - uVent.z * 8.0 + vUv.x * 5.0) * sin(vUv.y * 3.7 - uVent.z * 3.1 - vUv.x * 17.0) * sin(vUv.x * 31.0 + vUv.y * 1.3); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.17, 0.12), e * 0.7) + vec3(0.035) * smoothstep(0.45, 1.0, m) * (1.0 - e); }`); };
  eau.customProgramCacheKey = () => 'eau-vive'; eau.name = 'eau vive'; eau.userData.partage = true; return eau;
}

export function creerCampagneVive(ctx, { PISTES }) {
  const H = (x, z) => ctx.terrain.hauteur(x, z), groupe = new THREE.Group(), r = creerHasard(1410), scenes = [], etoffes = [], feux = [], lots = [], animes = [], prises = [], manquees = []; groupe.name = 'campagne vive';
  const long = (id, s) => { const P = PISTES.find((p) => p.id === id)?.points; if (!P) return null; for (let i = 0; i < P.length - 1; i++) { const dx = P[i + 1].x - P[i].x, dz = P[i + 1].z - P[i].z, l = Math.hypot(dx, dz); if (s <= l || i === P.length - 2) return { x: P[i].x + (dx / l) * s, z: P[i].z + (dz / l) * s, dx: dx / l, dz: dz / l }; s -= l; } };
  const piste = (x, z) => { let m = 1e9; for (const p of PISTES) for (const q of p.points) { const d = Math.hypot(q.x - x, q.z - z) - p.largeur; if (d < m) m = d; } return m; };
  /** Sol assez plat et libre pour un rectangle l × p tourné de a. Renvoie sa pente, ou null. */
  function convient(x, z, a, l, p, marge) {
    const c = Math.cos(a), s = Math.sin(a); let bas = 1e9, haut = -1e9; for (const u of [-0.5, 0, 0.5]) for (const v of [-0.5, 0, 0.5]) { const X = x + u * l * c + v * p * s, Z = z - u * l * s + v * p * c, y = H(X, Z); if (y < 0.7 || piste(X, Z) < marge || !(ctx.collisions?.libre?.(X, y + 0.25, Z, 0.5, 1) ?? true)) return null; bas = Math.min(bas, y); haut = Math.max(haut, y); }
    if (prises.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + Math.max(l, p) * 0.5)) return null; const pente = (haut - bas) / Math.max(l, p); return pente < 0.17 ? pente : null;
  }
  function chercher(q, c, d, l, p, marge = 4.5) {
    let m = null, pm = 1; for (const e of [0, 9, -9, 18, -18, 28, -28]) for (const k of [0, 5, 11]) { const x = q.x + q.dx * e - q.dz * c * (d + k), z = q.z + q.dz * e + q.dx * c * (d + k), a = Math.atan2(-q.dz, q.dx) + (r() - 0.5) * 0.14, w = convient(x, z, a, l, p, marge); if (w !== null && w + 0.002 * (Math.abs(e) + k) < pm) { pm = w + 0.002 * (Math.abs(e) + k); m = { x, z, a }; } }
    if (m) prises.push({ x: m.x, z: m.z, r: Math.max(l, p) * 0.5 }); return m;
  }
  const scene = (nom, x, z, a, objets, o = {}) => scenes.push({ nom, x, z, a, sale: [0.15, 0, 0], objets, traces: [], ombre: true, portee: 1.6, ...o });

  const GENRES = {
    champ(q, c, d, { sorte }) {
      const C = CULTURES[sorte], l = 26 + r() * 8, p = 13 + r() * 5, e = chercher(q, c, d, l, p); if (!e) return false; const M = [], m = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), co = Math.cos(e.a), si = Math.sin(e.a);
      for (let v = -p / 2; v < p / 2; v += C.rang) for (let u = -l / 2; u < l / 2; u += C.pas) { const U = u + (r() - 0.5) * 0.2, V = v + (r() - 0.5) * 0.14 + 0.3 * Math.sin(u * 0.2 + 1), bord = Math.min(l / 2 - Math.abs(U), p / 2 - Math.abs(V)) + 1.3 * fbm(U * 0.4 + e.x, V * 0.4, 2); if (bord < 0.2 || fbm(U * 0.22 + e.z, V * 0.3, 2) > 0.44) continue; const X = e.x + U * co + V * si, Z = e.z - U * si + V * co, k = 0.72 + r() * 0.5; M.push(m.compose(P.set(X, H(X, Z) - 0.02, Z), Q.setFromAxisAngle(Y, r() * 6.28), S.set(k, k * (0.85 + r() * 0.3), k)).toArray()); }
      for (let i = M.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = M[i]; M[i] = M[j]; M[j] = t; } // mêlés : on peut n'en montrer qu'une part au loin
      const I = new THREE.InstancedMesh(plant(C), matiereChamp(), M.length); M.forEach((a, i) => I.setMatrixAt(i, m.fromArray(a))); I.computeBoundingSphere(); I.receiveShadow = true; I.castShadow = false; I.name = 'champ de ' + sorte; I.visible = false; groupe.add(I); lots.push({ o: I, x: e.x, z: e.z, portee: 270, pieds: M.length });
      for (let u = -l / 2 + 4; u < l / 2; u += 7) for (const v of [-p / 4, p / 4]) ctx.vegetation?.exclure?.(e.x + u * co + v * si, e.z - u * si + v * co, 4.4); return true;
    },
    epouvantail(q, c, d) { const e = chercher(q, c, d, 3, 3); if (!e) return false; const a = r() * 6.28, y = H(e.x, e.z), ca = Math.cos(a), sa = Math.sin(a); scene('l’épouvantail', e.x, e.z, a, [['epouvantail', 0, 0, { a: 0 }], ['roche', 0.3, 0.2, { t: 1.6 }]]); for (const [u, h, l, k] of [[-0.8, 1.55, 0.75, 0x7a5a3a], [0.8, 1.6, 0.85, 0x6a3a2c], [0.05, 1.5, 1.05, 0x8a7a58]]) etoffes.push({ x: e.x + u * ca, y: y + h, z: e.z - u * sa, l, h: 0.34 + 0.2 * r(), couleur: k, dechire: 0.7 }); return true; },
    linge(q, c, d) {
      const e = chercher(q, c, d, 8, 4); if (!e) return false; const y = H(e.x, e.z), co = Math.cos(e.a), si = Math.sin(e.a), l = 6.4; ctx.vegetation?.exclure?.(e.x, e.z, 3.6);
      scene('le linge du gourbi', e.x, e.z, e.a, [['piquet', -l / 2, 0, { h: 2.1 }], ['piquet', l / 2, 0, { h: 2.0 }], ['fil_tendu', 0, 0, { a: 0, l, h: 1.95 }], ['couffin', 1.2, 0.8, { plein: null }], ['baquet', -1.6, 0.9, {}], ['roche', -2.2, 1.0, { t: 2.4 }], ['abri_roseaux', 0.6, -2.4, { a: 0.1 }], ['cruche_haute', 2.0, -1.4, {}], ['branchages', -1.9, -2, { n: 8, t: 1.2 }]], { solides: [[0.6, -2.4, 1, 0.8, 1.4]] });
      for (const [u, w, h, k, raie] of [[-2.3, 1.3, 1.25, 0xb8a888, 0], [-0.8, 1.0, 0.95, 0x6a3a2c, 0xb09a6a], [0.5, 1.35, 1.35, 0xc4b698, 0], [2.0, 1.1, 1.05, 0x3c4c66, 0xa89a7c]]) etoffes.push({ sorte: 'linge', x: e.x + u * co, y: y + 1.9 - 0.12 * Math.cos((u / l) * Math.PI), z: e.z - u * si, a: e.a, l: w, h, couleur: k, raie: raie || null }); return true;
    },
    meules(q, c, d) { const e = chercher(q, c, d, 12, 7); if (!e) return false; scene('les meules', e.x, e.z, e.a, [['meulon', -2.6, 0, { k: 1.6, h: 2.5 }], ['meulon', 1.5, 1.1, { k: 1.3, h: 1.9 }], ['meulon', 4.6, -0.7, { k: 1.45, h: 2.2 }], ['pelle', -0.7, 0.4, { fourche: true, rx: -0.25 }], ['brins', 0, 0.8, { k: 3, n: 80 }], ['corde_lovee', 0.2, 1.6, {}]], { solides: [[-2.6, 0, 1.2, 1.2, 1.8], [1.5, 1.1, 1, 1, 1.4], [4.6, -0.7, 1.1, 1.1, 1.6]] }); ctx.vegetation?.exclure?.(e.x + 1, e.z, 4); return true; },
    four(q, c, d) { const e = chercher(q, c, d, 9, 9, 8); if (!e) return false; scene('le four à chaux', e.x, e.z, e.a, [['four_chaux', 0, 0, { a: 0 }], ['branchages', -3.4, 1.6, { n: 18, k: 1, t: 1.7 }], ['branchages', -3.1, 2.7, { n: 12, k: 0.8, t: 1.5 }], ['pelle', -1.6, 2.6, { rx: -0.3 }], ['couffin', 1.2, 3.1, { couche: true }]], { portee: 2.6, solides: [[0, 0, 1.6, 1.6, 2.4]] }); ctx.vegetation?.exclure?.(e.x, e.z, 5); feux.push({ x: e.x, y: H(e.x, e.z) + 2.4, z: e.z, force: 1.5 + r() * 0.5 }); return true; },
    noria(q, c, d) { const e = chercher(q, c, d, 14, 10); if (!e) return false; monterNoria(e, q); return true; },
  };

  /** La roue tourne au pas de l'âne ; l'eau tombe de l'auge dans la séguia, qui file le long de la piste. */
  function monterNoria(e, q) {
    const y = H(e.x, e.z), co = Math.cos(e.a), si = Math.sin(e.a), W = (x, z) => [e.x + x * co + z * si, e.z - x * si + z * co], g = new THREE.Group(), faire = (f, finesse) => { const A = new Etabli({ finesse, graine: 5 }); A.salir(0.2, 0, 0); f(A); return A.maille({ ombre: true, nom: 'roue à eau' }); };
    g.position.set(e.x, y, e.z); g.rotation.y = e.a; const roue = faire(noria_roue, 1), manege = faire(noria_manege, 1); roue.position.set(0, 1.95, 0); manege.position.set(5.2, 0, 0); g.add(faire(noria_bati, 1), roue, manege); groupe.add(g);
    ctx.collisions?.ajouterBoite({ x: e.x, y, z: e.z, lx: 3, ly: 2.4, lz: 3, rotY: e.a }); { const [x, z] = W(5.2, 0); ctx.collisions?.ajouterBoite({ x, y, z, lx: 0.4, ly: 2.4, lz: 0.4, rotY: e.a }); }
    for (const [x, z, R] of [[0, 0, 3.4], [5.2, 0, 4.8]]) { const [X, Z] = W(x, z); ctx.vegetation?.exclure?.(X, Z, R); }
    const chute = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 2.15, 1, 1).translate(0, 1.22, 0), matiereEauVive()); chute.position.set(-2.76, 0, 0.95); chute.rotation.y = Math.PI / 2; chute.material.side = THREE.DoubleSide; g.add(chute);
    // La séguia : deux levées de terre, l'eau entre elles, de la roue vers l'aval, puis le long de la piste
    const [x0, z0] = W(-2.8, 0.95), s = H(e.x + q.dx * 60, e.z + q.dz * 60) < H(e.x - q.dx * 60, e.z - q.dz * 60) ? 1 : -1, L = [[x0, z0]]; let cx = x0 - si * 0 - co * 3, cz = z0 + si * 3; L.push([cx, cz]);
    for (let k = 0; k < 22; k++) { const u = (s * q.dx * 4.5), v = (s * q.dz * 4.5); let bx = 0, bz = 0, bm = 1e9; for (const t of [-0.32, -0.16, 0, 0.16, 0.32]) { const X = cx + u * Math.cos(t) - v * Math.sin(t), Z = cz + u * Math.sin(t) + v * Math.cos(t), n = Math.abs(H(X, Z) - H(cx, cz)) * 2 + Math.abs(t) * 0.5 + (piste(X, Z) < 5 ? 9 : 0) + (prises.some((P) => P.x !== e.x && Math.hypot(P.x - X, P.z - Z) < P.r + 1) ? 5 : 0) + 0.25 * Math.sin(k * 1.1 + t * 6); if (n < bm) { bm = n; bx = X; bz = Z; } } if (bm > 4) break; cx = bx; cz = bz; L.push([cx, cz]); }
    seguia(L); animes.push({ e, y, roue, manege, W, ane: null, a: 0 }); lots.push({ o: g, x: e.x, z: e.z, portee: 420 });
    if (typeof document !== 'undefined') import('../../personnages/animaux.js').then(({ creerAne }) => { const b = creerAne({ graine: 33, charge: false, detail: 1 }); b.groupe.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); groupe.add(b.groupe); animes[0].ane = b; }).catch((x) => console.warn('Décors : âne de la noria', x.message));
  }
  function seguia(L) {
    const courbe = new THREE.CatmullRomCurve3(L.map(([x, z]) => new THREE.Vector3(x, 0, z))), n = L.length * 5, A = new Etabli({ finesse: 1, graine: 8 }), P = courbe.getSpacedPoints(n), total = courbe.getLength(), N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [-(b.z - a.z) / l, (b.x - a.x) / l]; }), y = P.map((p) => H(p.x, p.z)); for (let k = 0; k < 3; k++) for (let i = 1; i < n; i++) y[i] = (y[i - 1] + y[i] * 2 + y[i + 1]) / 4;
    // Profil : talus, crête, bord mouillé, lit, puis l'autre côté
    const profil = [[-2.0, -0.2], [-0.86, 0.24], [-0.52, 0.27], [-0.34, 0.08], [0.34, 0.08], [0.52, 0.28], [0.88, 0.23], [2.05, -0.2]];
    A.matiere(MATIERES.terre).nappe(n, 7, (u, v) => { const i = Math.round(u * n), k = Math.round(v * 7), [w, h] = profil[k], t = fbm(i * 0.35 + k * 5, k * 3, 2); return [P[i].x + N[i][0] * (w + 0.14 * t), y[i] + h * (1 + 0.35 * t), P[i].z + N[i][1] * (w + 0.14 * t)]; }, (x, Y, z, u, v) => ton(v > 0.3 && v < 0.7 ? 0x453827 : 0x7c6646, 0.8 + 0.35 * fbm(x * 0.8, z * 0.8, 3)), { envers: true });
    const terre = A.maille({ ombre: false, nom: 'séguia' }); terre.traverse((o) => { if (o.isMesh) o.receiveShadow = true; }); groupe.add(terre); lots.push({ o: terre, x: P[n >> 1].x, z: P[n >> 1].z, portee: 330 });
    const p = [], uv = [], no = [], id = []; for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { p.push(P[i].x + N[i][0] * 0.47 * s, y[i] + 0.19, P[i].z + N[i][1] * 0.47 * s); uv.push(s * 0.5 + 0.5, (i / n) * total); no.push(0, 1, 0); if (i < n && s < 0) { const k = i * 2; id.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); G.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); G.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(no), 3)); G.setIndex(id); const m = new THREE.Mesh(G, matiereEauVive()); m.name = 'eau de la séguia'; m.receiveShadow = true; groupe.add(m); lots.push({ o: m, x: P[n >> 1].x, z: P[n >> 1].z, portee: 330 });
    for (let i = 0; i <= n; i += 4) { prises.push({ x: P[i].x, z: P[i].z, r: 1.6 }); ctx.vegetation?.exclure?.(P[i].x, P[i].z, 1.5); }
  }

  // La roue d'abord : son canal choisit sa route, les champs se rangent autour
  for (const S of [...STATIONS].sort((a, b) => (b[4] === 'noria') - (a[4] === 'noria'))) { const [id, s, c, d, genre, o = {}] = S, q = long(id, s); if (!q || !GENRES[genre](q, c, d, o)) manquees.push(`${genre} ${id} ${s}`); }
  const decors = creerDecors(scenes, { sol: H, collisions: ctx.collisions, graine: 1411, portees: [0, 15, 170] }); groupe.add(decors.groupe);
  if (etoffes.length) { const parZone = new Map(); for (const E of etoffes) { const k = Math.round(E.x / 260) + ':' + Math.round(E.z / 260); if (!parZone.has(k)) parZone.set(k, []); parZone.get(k).push(E); } for (const L of parZone.values()) { const m = creerEtoffes(L, { nom: 'étoffes de la campagne', graine: L.length + 3 }); groupe.add(m); lots.push({ o: m, x: m.geometry.boundingSphere.center.x, z: m.geometry.boundingSphere.center.z, portee: 330 }); } }
  const fumees = feux.length ? creerFumees(feux, { couleur: 0xcac5bd, clarte: 1.6, opacite: 0.36, bouffees: 28, monte: 11, file: 24, taille: 1.6, vitesse: 0.032, nom: 'fumée des fours' }) : null; if (fumees) groupe.add(fumees);

  const pas = { vitesse: 0.85, tourne: -0.31, auSol: true, vy: 0 };
  return {
    groupe, decors, fumees: feux, manquees, stations: STATIONS.length - manquees.length, prises,
    maj(oeil, dt = 0) {
      decors.maj(oeil); for (let i = 0; i < lots.length; i++) { const l = lots[i], d2 = (l.x - oeil.x) ** 2 + (l.z - oeil.z) ** 2, v = d2 < l.portee * l.portee; if (l.o.visible !== v) l.o.visible = v; if (v && l.pieds) l.o.count = Math.ceil(l.pieds * Math.max(0.35, Math.min(1, 1.25 - Math.sqrt(d2) / 160))); }
      for (let i = 0; i < animes.length; i++) {
        const N = animes[i], d = Math.hypot(oeil.x - N.e.x, oeil.z - N.e.z); if (d > 420 || !(dt > 0)) { if (N.ane) N.ane.groupe.visible = d < 200; continue; }
        N.a += dt * 0.31; N.manege.rotation.y = -N.a; N.roue.rotation.x = -N.a * 1.9; if (!N.ane) continue; const v = d < 160; if (N.ane.groupe.visible !== v) N.ane.groupe.visible = v; if (!v) continue;
        const X = 5.2 + Math.cos(N.a) * 2.75, Z = Math.sin(N.a) * 2.75, c = Math.cos(N.e.a), s = Math.sin(N.e.a), x = N.e.x + X * c + Z * s, z = N.e.z - X * s + Z * c; N.ane.groupe.position.set(x, H(x, z), z); N.ane.groupe.rotation.y = N.e.a - N.a; N.ane.maj(Math.min(dt, 0.1), pas);
      }
    },
  };
}
