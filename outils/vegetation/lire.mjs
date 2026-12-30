// Lecture des modèles glTF (des données : rien n'y est exécuté) et découpe en morceaux d'un seul tenant.
import fs from 'node:fs'; import path from 'node:path';

const TYPES = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }, PAR = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

export function ouvrir(source, nom) {
  const d = path.join(source, nom), g = JSON.parse(fs.readFileSync(path.join(d, fs.readdirSync(d).find((f) => f.endsWith('.gltf'))), 'utf8'));
  const B = g.buffers.map((b) => fs.readFileSync(path.join(d, path.basename(b.uri))));
  const acces = (k) => { const a = g.accessors[k], v = g.bufferViews[a.bufferView], n = a.count * PAR[a.type], T = TYPES[a.componentType], b = B[v.buffer], o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0); return new T(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + n * T.BYTES_PER_ELEMENT)); };
  const image = (t) => (t ? path.join(d, 'textures', path.basename(g.images[g.textures[t.index].source].uri)) : null);
  const materiaux = g.materials.map((m) => ({ nom: m.name, ajoure: m.alphaMode && m.alphaMode !== 'OPAQUE', couleur: image(m.pbrMetallicRoughness?.baseColorTexture), relief: image(m.normalTexture), arm: image(m.pbrMetallicRoughness?.metallicRoughnessTexture) }));
  return { g, acces, materiaux };
}

/** Triangles d'un matériau, tous nœuds choisis réunis : { P, N, U, T }, tableaux typés, repère du modèle (positions des nœuds ôtées). */
export function rassembler(modele, noeud, materiaux) {
  const { g, acces } = modele, L = [];
  for (const o of g.nodes) if (o.mesh !== undefined && noeud.test(o.name)) for (const p of g.meshes[o.mesh].primitives) if (materiaux.includes(p.material)) L.push({ p: acces(p.attributes.POSITION), n: acces(p.attributes.NORMAL), u: acces(p.attributes.TEXCOORD_0), i: acces(p.indices), r: o.rotation, s: o.scale });
  const nv = L.reduce((a, l) => a + l.p.length / 3, 0), nt = L.reduce((a, l) => a + l.i.length, 0), P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), T = new Uint32Array(nt);
  let v = 0, t = 0;
  for (const l of L) {
    if (l.r || l.s) { // rare : on applique la rotation et l'échelle du nœud
      const [x, y, z, w] = l.r ?? [0, 0, 0, 1], s = l.s ?? [1, 1, 1];
      for (const [A, e] of [[l.p, s], [l.n, [1, 1, 1]]]) for (let k = 0; k < A.length; k += 3) { const a0 = A[k] * e[0], a1 = A[k + 1] * e[1], a2 = A[k + 2] * e[2], a = 2 * (y * a2 - z * a1), b = 2 * (z * a0 - x * a2), c = 2 * (x * a1 - y * a0); A[k] = a0 + w * a + y * c - z * b; A[k + 1] = a1 + w * b + z * a - x * c; A[k + 2] = a2 + w * c + x * b - y * a; }
    }
    P.set(l.p, v * 3); N.set(l.n, v * 3); U.set(l.u, v * 2); for (let k = 0; k < l.i.length; k++) T[t + k] = l.i[k] + v; v += l.p.length / 3; t += l.i.length;
  }
  return { P, N, U, T };
}

/**
 * Morceaux d'un seul tenant (sommets soudés par position). Renvoie { n, de, tris, aire, c, min, max } :
 * les triangles du morceau m sont tris[de[m] .. de[m + 1]].
 */
export function morceaux({ P, T }) {
  const nv = P.length / 3, pere = new Int32Array(nv); for (let i = 0; i < nv; i++) pere[i] = i;
  const racine = (a) => { while (pere[a] !== a) { pere[a] = pere[pere[a]]; a = pere[a]; } return a; }, unir = (a, b) => { a = racine(a); b = racine(b); if (a !== b) pere[b] = a; };
  const cles = new Map(); for (let i = 0; i < nv; i++) { const k = Math.round(P[3 * i] * 2e4) * 4398046511 + Math.round(P[3 * i + 1] * 2e4) * 262147 + Math.round(P[3 * i + 2] * 2e4), a = cles.get(k); if (a === undefined) cles.set(k, i); else unir(a, i); }
  for (let t = 0; t < T.length; t += 3) { unir(T[t], T[t + 1]); unir(T[t], T[t + 2]); }
  const num = new Int32Array(nv).fill(-1), nt = T.length / 3, dans = new Int32Array(nt); let n = 0;
  for (let t = 0; t < nt; t++) { const r = racine(T[3 * t]); if (num[r] < 0) num[r] = n++; dans[t] = num[r]; }
  const de = new Int32Array(n + 1); for (let t = 0; t < nt; t++) de[dans[t] + 1]++; for (let m = 0; m < n; m++) de[m + 1] += de[m];
  const tete = de.slice(), tris = new Int32Array(nt); for (let t = 0; t < nt; t++) tris[tete[dans[t]]++] = t;
  const aire = new Float32Array(n), c = new Float32Array(n * 3), min = new Float32Array(n * 3).fill(1e9), max = new Float32Array(n * 3).fill(-1e9);
  for (let t = 0; t < nt; t++) {
    const m = dans[t], [i, j, k] = [T[3 * t] * 3, T[3 * t + 1] * 3, T[3 * t + 2] * 3], ux = P[j] - P[i], uy = P[j + 1] - P[i + 1], uz = P[j + 2] - P[i + 2], vx = P[k] - P[i], vy = P[k + 1] - P[i + 1], vz = P[k + 2] - P[i + 2];
    const a = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; aire[m] += a;
    for (let e = 0; e < 3; e++) { c[3 * m + e] += a * (P[i + e] + P[j + e] + P[k + e]) / 3; for (const s of [i, j, k]) { if (P[s + e] < min[3 * m + e]) min[3 * m + e] = P[s + e]; if (P[s + e] > max[3 * m + e]) max[3 * m + e] = P[s + e]; } }
  }
  for (let m = 0; m < n; m++) for (let e = 0; e < 3; e++) c[3 * m + e] = aire[m] > 0 ? c[3 * m + e] / aire[m] : (min[3 * m + e] + max[3 * m + e]) / 2;
  return { n, de, tris, aire, c, min, max };
}
