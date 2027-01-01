/**
 * Sort la Tunis de Three.js pour Godot : node jeu/ville/outils/three/exporter.mjs
 * Écrit `.moteur/export/tunis.json` (l'inventaire) et `tunis.bin` (les nombres), que lit ensuite importer_three.gd.
 *
 * Couleurs : racine(c / 3) sur huit bits, assez fine dans les ombres ; alpha : matière, plus 128 pour un mur qui vieillit.
 */
import { existsSync, statSync, closeSync, mkdirSync, openSync, writeFileSync, writeSync } from 'node:fs';
import { boites, cylindres, messages, monter, plan, RACINE, THREE } from './monter.mjs';

// Après monter.mjs, qui apprend à Node où trouver Three.js
const { installerInterieurs } = await import('../../../../src/monde/batiments/mosquee_atelier.js'), { lesUniformes } = await import('../../../../src/monde/batiments/mosquee_matieres.js');
const { GENRES_E, GENRES_O } = await import('../../../../src/monde/batiments/souk.js'), { placerVendeur, VENDEURS } = await import('../../../../src/personnages/ville/vendeurs.js');
import { execFileSync } from 'node:child_process';
const carte = RACINE + '/jeu/ville/.banc/relief.bin';
if (!existsSync(carte) || statSync(carte).mtimeMs < statSync(RACINE+'/jeu/terre/donnees/relief.res').mtimeMs)
  execFileSync(process.execPath, ['outils/godot.mjs','script','res://ville/outils/three/relief.gd'], { cwd: RACINE, stdio: 'inherit' });
const OU = RACINE + (process.argv.includes('--formes') ? '/jeu/ville/.banc' : '/.moteur/export'); mkdirSync(OU, { recursive: true });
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
// Tissage : RG = coordonnées normalisées, B = dessin et largeur en dm.
// La longueur en dm + 32 remplace le numéro de matière (0..31).
function lecteur(g, centre, brut) {
  const p = g.attributes.position.array, n = g.attributes.normal, c = g.attributes.color, m = g.attributes.aMat, v = g.attributes.vent, w = new THREE.Vector3();
  return (i) => {
    w.fromBufferAttribute(n, i).normalize();
    const tisse = g.userData.metier?.get(i);
    if (tisse) return [p[3*i]-centre[0],p[3*i+1],p[3*i+2]-centre[1],w.x,w.y,w.z,
      tisse[0],tisse[1],tisse[2]/255,brut?1:tisse[3]/255,v?v.array[i]:0,brut?tisse[3]:0];
    const r = c.getX(i), t = c.getY(i), b = c.getZ(i), s = brut ? 1 / 3 : 1;
    return [p[3 * i] - centre[0], p[3 * i + 1], p[3 * i + 2] - centre[1], w.x, w.y, w.z, oct(r * s), oct(t * s), oct(b * s), brut ? 1 : (m.array[i] + (c.getW(i) > 0.5 ? 128 : 0)) / 255, v ? v.array[i] : 0, 0];
  };
}

const depart = Date.now(), { tunis, scene, ctx } = monter();
const sortie = { sol: plan.SOL, morceaux: [], series: [], decors: [], formes: [], poses: [], arbres: [], vendeurs: [], solides: [], cylindres: [], lampes: [], mosquees: [], pieces: [] };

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
  const forme = souder([[0, g.attributes.position.count]], (i) => { w.fromBufferAttribute(g.attributes.normal, i).normalize();
    const tisse = g.userData.metier?.get(i);
    if (tisse) return [p[3*i],p[3*i+1],p[3*i+2],w.x,w.y,w.z,tisse[0],tisse[1],tisse[2]/255,tisse[3],0,0];
    return [p[3 * i], p[3 * i + 1], p[3 * i + 2], w.x, w.y, w.z, c[4 * i], c[4 * i + 1], c[4 * i + 2], nom.startsWith('jarre ') ? 27 : m[i], q[2 * i], q[2 * i + 1]]; }, { uv: true, brut: true });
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

// Ce qui jonche les rues (paille, gravier, crottin, noyaux…) : le semeur de Three.js, promené sur toute la ville
{
  const { creerMenus } = await import('../../../../src/monde/sol_menus.js'), menus = creerMenus(ctx.terrain);
  const vus = new Set(), genres = new Map(), BOUT = 16, ou = new THREE.Vector3();
  const oeilDroit = { position: ou, fov: 60, aspect: 1.6, getWorldDirection: (v) => v.set(0, -1, 0) };
  for (let x = -168; x <= 192; x += 48) for (let z = -144; z <= 176; z += 48) {
    ou.set(x, 20, z); menus.oublier(); menus.preparer(x, z); menus.maj(oeilDroit);
    const neuves = new Set();
    for (const o of menus.groupe.children) {
      const nom = o.name.slice(6), M = o.instanceMatrix.array, K = o.instanceColor.array;
      for (let i = 0; i < o.count; i++) {
        const px = M[16 * i + 12], pz = M[16 * i + 14], c = Math.floor(px / 4) + ',' + Math.floor(pz / 4);
        if (vus.has(c) || Math.abs(px) > 174 || Math.abs(pz) > 154) continue; neuves.add(c);
        if (!genres.has(nom)) genres.set(nom, { g: o.geometry, cases: new Map() }); const C = genres.get(nom).cases, cle = Math.floor(px / BOUT) + ',' + Math.floor(pz / BOUT);
        if (!C.has(cle)) C.set(cle, []); C.get(cle).push([M.slice(16 * i, 16 * i + 16), K.slice(3 * i, 3 * i + 3)]);
      }
    }
    for (const c of neuves) vus.add(c);
  }
  let combien = 0;
  for (const [nom, { g, cases }] of genres) {
    // ruban() pose chaque rive à une largeur du centre. Pour la paille, garder cette mesure
    // (2,4 à 4,2 mm) sur le brin entier. Les deux triangles partagent deux sommets.
    if (nom === 'paille') {
      const p = g.attributes.position.array;
      for (let i = 0; i < p.length; i += 18) for (let axe = 0; axe < 3; axe++) {
        const j = i + axe, a = (p[j + 6] - p[j]) / 4, b = (p[j + 15] - p[j + 3]) / 4;
        p[j] += a; p[j + 6] -= a; p[j + 9] -= a;
        p[j + 3] += b; p[j + 12] += b; p[j + 15] -= b;
      }
    }
    const A = g.attributes, f = souder([[0, g.index ? g.index.count : A.position.count, g.index?.array]], (i) => [A.position.getX(i), A.position.getY(i), A.position.getZ(i), A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i), oct(A.color.getX(i) / 3), oct(A.color.getY(i) / 3), oct(A.color.getZ(i) / 3), 1]);
    if (!f) continue; const k = sortie.formes.push({ nom, genre: 'menu', f }) - 1;
    for (const [cle, l] of cases) {
      const [a, b] = cle.split(',').map((v) => (Number(v) + 0.5) * BOUT), t = new Float32Array(l.length * 16);
      l.forEach(([m, c], i) => { enLignes(t, 16 * i, m, a, b); t.set([Math.sqrt(c[0]), Math.sqrt(c[1]), Math.sqrt(c[2]), 1], 16 * i + 12); });
      sortie.poses.push({ f: k, pres: 1, menu: 1, court: 1, x: a, z: b, n: l.length, places: ranger(t) }); combien += l.length;
    }
  }
  console.log('menus', combien, 'en', genres.size, 'sortes');
}

// Ce que manient les petites scènes de la ville (écrivain, forgeron, barbier…) : posé par la vie de Three.js, pas par la ville
const { SCENES_VILLE } = await import('../../../../src/personnages/ville/scenes_ville.js'), { fabriquerDecor } = await import('../../../../src/personnages/ville/accessoires_scenes.js');
let de_scenes = 0;
for (const S of SCENES_VILLE) {
  if (!S.decor || !Array.isArray(S.lieu) || S.pente) continue;
  const [x, z] = S.lieu, g = fabriquerDecor(S.decor, { x, y: plan.SOL, z }), A = g.geometry.attributes; if (!A.uv || !(A.aMat || A.color?.itemSize > 3)) continue;
  const f = souder([[0, g.geometry.index ? g.geometry.index.count : A.position.count, g.geometry.index?.array]], lireDecor(g, [0, 0, 0]), { uv: true, extra: true }); if (!f) continue;
  g.geometry.computeBoundingSphere(); sortie.decors.push({ nom: 'scène ' + S.id, genre: 'decor', pres: 1, loin: 1, menu: 0, r: g.geometry.boundingSphere.radius, portee: 48, x, y: plan.SOL, z, ombre: true, f }); de_scenes++;
}
console.log('scènes', de_scenes, 'sur', SCENES_VILLE.length);

// L'intérieur des mosquées : dans Three.js c'est la prière qui le pose. Murs, arcs, plafonds, nattes, puis les colonnes, pièce par pièce
const interieurs = installerInterieurs(ctx), oeil = new THREE.Vector3(), pieces = new Map(); interieurs.groupe.updateMatrixWorld(true);
for (const lot of interieurs.groupe.children) {
  const maisons = lot.children.filter((o) => o.isMesh && !o.isInstancedMesh), boite = new THREE.Box3(); for (const o of maisons) { o.geometry.computeBoundingBox(); boite.union(o.geometry.boundingBox); } boite.getCenter(oeil);
  for (const o of maisons) {
    const A = o.geometry.attributes, b = o.geometry.boundingBox, c = [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2], uv = !!A.uv, w = new THREE.Vector3();
    const f = souder([[0, A.position.count]], (i) => { w.fromBufferAttribute(A.normal, i).normalize(); return [A.position.getX(i) - c[0], A.position.getY(i) - plan.SOL, A.position.getZ(i) - c[1], w.x, w.y, w.z, oct(A.color.getX(i) / 3), oct(A.color.getY(i) / 3), oct(A.color.getZ(i) / 3), A.aMat.getX(i) / 255, uv ? A.uv.getX(i) : 0, uv ? A.uv.getY(i) : 0]; }, { uv });
    if (f) sortie.mosquees.push({ genre: uv ? 'mosquee_uv' : 'mosquee', x: c[0], z: c[1], r: Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2, ombre: o.castShadow, f });
  }
  // Chaque pièce est soit près soit loin de l'œil : en lisant les deux listes, on les a toutes
  interieurs.maj({ position: oeil }); const L = lot.children.flatMap((o) => (o.isInstancedMesh ? [o] : o.isGroup ? o.children : []));
  for (let k = 0; k + 1 < L.length; k += 2) {
    const cle = Math.round(L[k].geometry.attributes.aPierre.array[2]); if (!pieces.has(cle)) pieces.set(cle, { formes: [L[k].geometry, L[k + 1].geometry], l: [] });
    for (const o of [L[k], L[k + 1]]) for (let i = 0; i < o.count; i++) { const p = o.geometry.attributes.aPierre.array.slice(4 * i, 4 * i + 4); pieces.get(cle).l.push([o.instanceMatrix.array.slice(16 * i, 16 * i + 16), o.instanceColor.array.slice(3 * i, 3 * i + 3), p]); }
  }
}
for (const { formes: G, l } of pieces.values()) {
  const f = G.map((g) => { const A = g.attributes; return souder([[0, g.index.count, g.index.array]], (i) => [A.position.getX(i), A.position.getY(i), A.position.getZ(i), A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i), 1, 1, 1, 1, A.uv.getX(i), A.uv.getY(i)], { uv: true }); });
  const cases = new Map(), PAS = 8; for (const e of l) { const cle = Math.floor(e[0][12] / PAS) + ',' + Math.floor(e[0][14] / PAS); if (!cases.has(cle)) cases.set(cle, []); cases.get(cle).push(e); }
  const lots = []; for (const [cle, q] of cases) { const [a, b] = cle.split(',').map((v) => (Number(v) + 0.5) * PAS), t = new Float32Array(q.length * 20); q.forEach(([m, k, p], i) => { enLignes(t, 20 * i, m, a, b); t.set([oct(k[0] / 3), oct(k[1] / 3), oct(k[2] / 3), 1, ...p], 20 * i + 12); }); lots.push({ x: a, z: b, n: q.length, places: ranger(t) }); }
  sortie.pieces.push({ pres: f[0], loin: f[1], lots });
}
{ const u = lesUniformes(); for (const [nom, t] of [['suie', u.mqSuie.value], ['nuage', u.mqNuage_.value]]) { const i = t.image; writeFileSync(`${OU}/mosquee_${nom}.bin`, i.data); sortie['mosquee_' + nom] = [i.width, i.height, i.data.length / i.width / i.height]; } }
console.log('mosquées', sortie.mosquees.length, 'morceaux', sortie.mosquees.reduce((a, m) => a + m.f.tri, 0), 'triangles,', sortie.pieces.length, 'pièces de colonne', sortie.pieces.reduce((a, p) => a + p.lots.reduce((c, q) => c + q.n, 0), 0), sortie.mosquee_suie, sortie.mosquee_nuage);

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
