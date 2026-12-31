/**
 * Sort la Tunis de Three.js pour Godot : node jeu/ville/outils/three/exporter.mjs
 * Écrit `.moteur/export/tunis.json` (l'inventaire) et `tunis.bin` (les nombres), que lit ensuite importer_three.gd.
 *
 * Couleurs : racine(c / 3) sur huit bits, assez fine dans les ombres ; alpha : matière, plus 128 pour un mur qui vieillit.
 */
import { closeSync, mkdirSync, openSync, writeFileSync, writeSync } from 'node:fs';
import { boites, cylindres, messages, monter, plan, RACINE, THREE } from './monter.mjs';

// Après monter.mjs, qui apprend à Node où trouver Three.js
const { GENRES_E, GENRES_O } = await import('../../../../src/monde/batiments/souk.js'), { placerVendeur, VENDEURS } = await import('../../../../src/personnages/ville/vendeurs.js');
const OU = RACINE + '/.moteur/export'; mkdirSync(OU, { recursive: true });
const bin = openSync(OU + '/tunis.bin', 'w'); let place = 0;
const ranger = (t) => { const b = Buffer.from(t.buffer, t.byteOffset, t.byteLength); writeSync(bin, b); const r = [place, b.length]; place += b.length; return r; };
const oct = (v) => Math.round(Math.sqrt(Math.min(1, Math.max(0, v))) * 255) / 255;

/**
 * Soude les sommets pareils de quelques plages et les range. `lire(i)` : [x, y, z, nx, ny, nz, r, v, b, a, u?, v?, extra?].
 * Three.js tourne dans un sens, Godot dans l'autre.
 */
function souder(plages, lire, options = {}) {
  const vus = new Map(), P = [], N = [], C = [], U = [], X = [], I = [];
  for (const [a, b, index] of plages) for (let i = a; i < b; i += 3) {
    const t = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      const s = lire(index ? index[i + k] : i + k), cle = `${s[0].toFixed(3)},${s[1].toFixed(3)},${s[2].toFixed(3)},${s[3].toFixed(2)},${s[4].toFixed(2)},${s[5].toFixed(2)},${s[6].toFixed(3)},${s[7].toFixed(3)},${s[8].toFixed(3)},${s[9]}${options.uv ? `,${s[10].toFixed(4)},${s[11].toFixed(4)}` : ''}${options.extra ? ',' + s[12] : ''}`;
      let j = vus.get(cle);
      if (j === undefined) { j = P.length / 3; vus.set(cle, j); P.push(s[0], s[1], s[2]); N.push(s[3], s[4], s[5]); C.push(s[6], s[7], s[8], s[9]); if (options.uv) U.push(s[10], s[11]); if (options.extra) X.push(...s[12]); }
      t[k] = j;
    }
    if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) I.push(t[0], t[2], t[1]);
  }
  if (!I.length) return null;
  const f = { n: P.length / 3, tri: I.length / 3, pos: ranger(Float32Array.from(P)), nor: ranger(Float32Array.from(N)), [options.brut ? 'propre' : 'cou']: ranger(Float32Array.from(C)), ind: ranger(Int32Array.from(I)) };
  if (options.uv) f.uv = ranger(Float32Array.from(U)); if (options.extra) f.extra = ranger(Uint8Array.from(X));
  return f;
}
/** Lecteur d'une géométrie de la ville, à partir de `centre`. */
function lecteur(g, centre, brut) {
  const p = g.attributes.position.array, n = g.attributes.normal, c = g.attributes.color, m = g.attributes.aMat, v = g.attributes.vent, w = new THREE.Vector3();
  return (i) => {
    w.fromBufferAttribute(n, i).normalize();
    const r = c.getX(i), t = c.getY(i), b = c.getZ(i), s = brut ? 1 / 3 : 1;
    return [p[3 * i] - centre[0], p[3 * i + 1], p[3 * i + 2] - centre[1], w.x, w.y, w.z, oct(r * s), oct(t * s), oct(b * s), brut ? 1 : (m.array[i] + (c.getW(i) > 0.5 ? 128 : 0)) / 255, v ? v.array[i] : 0, 0];
  };
}

const depart = Date.now(), { tunis, scene } = monter();
for (let i = 0; i < 6; i++) tunis.decors.maj(new THREE.Vector3(20, 14, 0), 0.1);
const sortie = { sol: plan.SOL, morceaux: [], series: [], decors: [], formes: [], poses: [], arbres: [], vendeurs: [], solides: [], cylindres: [], lampes: [] };

// Les quartiers : par tranche, ce qui se voit de près, les objets simples, les murs seuls
let n = 0;
for (const M of tunis.morceaux) {
  const T = M.o.material, genre = T.type === 'MeshBasicMaterial' ? 'lueur' : T.defines?.MAT_BATI ? 'bati' : 'toile', brut = genre !== 'bati';
  for (let k = 0; k < M.K; k++) {
    const b = M.boites[k]; if (!isFinite(b[0])) continue;
    const centre = [(b[0] + b[3]) / 2, (b[2] + b[5]) / 2], lire = lecteur(M.g, centre, brut), o = { uv: brut }, fin = (L, i, f) => (i + 1 < M.K ? L[i + 1] : f);
    const e = { genre, x: centre[0], z: centre[1], pres: souder([[M.P[k], fin(M.P, k, M.objets)]], lire, o), objets: souder([[M.O[k], fin(M.O, k, M.murs)]], lire, o), murs: souder([[M.W[k], k > 0 ? M.W[k - 1] : M.n]], lire, o) };
    if (e.pres || e.objets || e.murs) sortie.morceaux.push(e); n++;
  }
}
console.log('quartiers', sortie.morceaux.length, Date.now() - depart, 'ms');

// Les objets en série : une forme, ses places rangées par cases, au format du MultiMesh de Godot (matrice par lignes, teinte 1, teinte 2)
const CASE = 24;
/** Matrice de Three.js (par colonnes) vers douze nombres par lignes, à partir du coin de la case. */
const enLignes = (t, o, e, a, b) => { for (let r = 0; r < 3; r++) { for (let k = 0; k < 3; k++) t[o + 4 * r + k] = e[4 * k + r]; t[o + 4 * r + 3] = e[12 + r] - (r === 0 ? a : r === 2 ? b : plan.SOL); } };
const caseDe = (x, z) => Math.floor(x / CASE) + ',' + Math.floor(z / CASE), centreDe = (cle) => cle.split(',').map((v) => (Number(v) + 0.5) * CASE);
for (const [nom, L] of tunis.morceaux.series.lots) {
  const g = L.geo, p = g.attributes.position.array, w = new THREE.Vector3(), c = g.attributes.color.array, m = g.attributes.aMat.array, q = g.attributes.aPart.array;
  const forme = souder([[0, g.attributes.position.count]], (i) => { w.fromBufferAttribute(g.attributes.normal, i).normalize(); return [p[3 * i], p[3 * i + 1], p[3 * i + 2], w.x, w.y, w.z, c[4 * i], c[4 * i + 1], c[4 * i + 2], m[i], q[2 * i], q[2 * i + 1]]; }, { uv: true, brut: true });
  if (!forme) continue; const cases = new Map();
  for (let i = 0; i < L.n; i++) { const cle = caseDe(L.M[16 * i + 12], L.M[16 * i + 14]); if (!cases.has(cle)) cases.set(cle, []); cases.get(cle).push(i); }
  const lots = [];
  for (const [cle, l] of cases) {
    const [a, b] = centreDe(cle), t = new Float32Array(l.length * 20);
    l.forEach((i, j) => { const o = 20 * j; enLignes(t, o, L.M.subarray(16 * i, 16 * i + 16), a, b); for (let k = 0; k < 4; k++) { t[o + 12 + k] = L.C1[4 * i + k]; t[o + 16 + k] = L.C2[4 * i + k]; } });
    lots.push({ x: a, z: b, n: l.length, places: ranger(t) });
  }
  sortie.series.push({ nom, loin: L.loin, forme, lots });
}
console.log('séries', sortie.series.length, 'lots', sortie.series.reduce((a, s) => a + s.lots.length, 0));

// Les décors : objets posés, scannés ou fabriqués
const V = new THREE.Vector3(), K = new THREE.Color(), MM = new THREE.Matrix4(), NM = new THREE.Matrix3();
const genreDe = (lot) => (lot.material.name === 'trace' ? 'trace' : lot.material.defines?.OBJ_ALPHA !== undefined ? 'plante' : 'decor');
function lireDecor(lot, centre, matrice) {
  const A = lot.geometry.attributes, p = A.position, no = A.normal, c = A.color, u = A.uv, m = A.aMat, ob = A.aObj; if (matrice) NM.getNormalMatrix(matrice);
  return (i) => {
    V.fromBufferAttribute(p, i); if (matrice) V.applyMatrix4(matrice); const x = V.x - centre[0], y = V.y - centre[1], z = V.z - centre[2];
    V.fromBufferAttribute(no, i); if (matrice) V.applyMatrix3(NM); V.normalize();
    return [x, y, z, V.x, V.y, V.z, oct(c.getX(i) / 3), oct(c.getY(i) / 3), oct(c.getZ(i) / 3), c.itemSize > 3 ? c.getW(i) : m.array[i] / 255, u.getX(i), u.getY(i), ob ? [ob.array[4 * i], ob.array[4 * i + 1], ob.array[4 * i + 2], ob.array[4 * i + 3]] : [m.array[i], 0, 0, 0]];
  };
}
for (const quartier of [tunis.decors.ville, tunis.decors.abords]) for (const l of quartier.lots) {
  const tas = new Map(); for (const e of l.pieces) { if (e.i < 0) continue; const cle = [genreDe(e.lot.maille), +e.pres, +e.loin, +e.menu].join(); if (!tas.has(cle)) tas.set(cle, []); tas.get(cle).push(e); }
  for (const [cle, l2] of tas) for (const e of l2) {
    const [genre, pres, loin, menu] = cle.split(','), lot = e.lot.maille, r = lot.getGeometryRangeAt(lot.getGeometryIdAt(e.i)), c = [l.x, l.y, l.z], d = r.indexStart ?? r.start, k = r.indexCount ?? r.count;
    const f = souder([[d, d + k, lot.geometry.index.array]], lireDecor(lot, c), { uv: true, extra: true });
    if (f) sortie.decors.push({ nom: l.S.nom ?? '', genre, pres: +pres, loin: +loin, menu: +menu, r: l.r, portee: (quartier === tunis.decors.ville ? 48 : 98) * (l.S.portee ?? 1), x: l.x, y: l.y, z: l.z, ombre: l.S.ombre !== false, f });
  }
}
console.log('décors', sortie.decors.length, sortie.decors.reduce((a, d) => a + d.f.tri, 0), 'triangles');

// Ce qui déborde sur la rue : une forme, plusieurs places
const formes = new Map(), debord = tunis.decors.debord, tas = new Map();
for (const p of debord?.poses ?? []) for (const e of p.pieces) {
  if (e.i < 0) continue; const lot = e.lot.maille, id = lot.getGeometryIdAt(e.i), cle = lot.uuid + id;
  if (!formes.has(cle)) { const r = lot.getGeometryRangeAt(id), d = r.indexStart ?? r.start, k = r.indexCount ?? r.count, f = souder([[d, d + k, lot.geometry.index.array]], lireDecor(lot, [0, 0, 0]), { uv: true, extra: true }); formes.set(cle, f ? sortie.formes.push({ nom: p.nom, genre: genreDe(lot), f }) - 1 : -1); }
  const k = formes.get(cle); if (k < 0) continue; lot.getMatrixAt(e.i, MM); if (lot._colorsTexture) lot.getColorAt(e.i, K); else K.setRGB(1, 1, 1);
  const ou = [k, +!!e.pres, +!!e.menu, caseDe(MM.elements[12], MM.elements[14])].join('|'); if (!tas.has(ou)) tas.set(ou, []); tas.get(ou).push([MM.elements.slice(), K.r, K.g, K.b]);
}
for (const [cle, l] of tas) {
  const [f, pres, menu, c] = cle.split('|'), [a, b] = centreDe(c), t = new Float32Array(l.length * 16); // la teinte multiplie une couleur rangée en racine : racine aussi
  l.forEach(([m, R, G, B], i) => { enLignes(t, 16 * i, m, a, b); t.set([Math.sqrt(R), Math.sqrt(G), Math.sqrt(B), 1], 16 * i + 12); });
  sortie.poses.push({ f: +f, pres: +pres, menu: +menu, x: a, z: b, n: l.length, places: ranger(t) });
}
console.log('débord', sortie.formes.length, 'formes', sortie.poses.length, 'lots');

for (const [genre, l] of tunis.arbres.listes) sortie.arbres.push({ genre, l: l.map((a) => ({ m: Array.from(a.m, (v) => +v.toFixed(4)), c: a.c.map((v) => +v.toFixed(3)) })) });
const batir = messages.find((m) => m.type === 'batir');
sortie.solides = boites.map((b) => [b.x, b.y, b.z, b.lx, b.ly, b.lz, b.rotY ?? 0].map((v) => +v.toFixed(3))); sortie.cylindres = cylindres.map((c) => [c.x, c.y, c.z, c.r, c.h].map((v) => +v.toFixed(3)));
sortie.lampes = batir?.lampes.map((l) => [l.x, l.y, l.z, l.force].map((v) => +v.toFixed(2))) ?? [];
sortie.clarte = batir ? { grille: batir.grille, max: batir.max } : null; if (batir) writeFileSync(OU + '/clarte.json', JSON.stringify(batir));
// Les marchands, chacun à sa place. Dans Godot ils se tiennent tous debout sur la rue : ceux du comptoir et du fond de la boutique passent devant.
const DE_LA_PLACE = ['pain', 'menthe', 'parfums', 'cuir', 'fruits'];
sortie.vendeurs = VENDEURS.filter((v) => !v.aide).map((v) => { const p = placerVendeur(v.cote !== 'P' && (v.sur || v.rue < -1) ? { ...v, sur: false, assis: false, rue: 0.55, tourne: 0 } : v);
  return { x: +p.x.toFixed(2), z: +p.z.toFixed(2), a: +p.angle.toFixed(3), assis: !!p.siege, metier: (v.cote === 'P' ? DE_LA_PLACE : v.cote === 'O' ? GENRES_O : GENRES_E)[v.rang] ?? 'epices' }; });
writeFileSync(OU + '/tunis.json', JSON.stringify(sortie)); closeSync(bin);
const tri = (l, k) => l.reduce((a, e) => a + (e[k]?.tri ?? 0), 0);
console.log('triangles près', tri(sortie.morceaux, 'pres'), 'objets', tri(sortie.morceaux, 'objets'), 'murs', tri(sortie.morceaux, 'murs'), '; solides', sortie.solides.length, 'lampes', sortie.lampes.length, 'arbres', sortie.arbres.map((a) => a.genre + ' ' + a.l.length).join(', '), '; Mo', (place / 1e6).toFixed(0), ';', Date.now() - depart, 'ms'); process.exit(0);
