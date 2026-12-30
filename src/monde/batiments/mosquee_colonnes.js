// Colonnes antiques remployées, instanciées : base, fût, chapiteau, chacun de sa pierre et de son atelier. [H] le remploi, [P] chaque pièce.
//   choisirColonne(c, voisines) → { x, z, r, y0, y1, base, fut, chap, pierres, teinte, graine }   creerColonnes(liste) → { groupe, maj(position) }
import * as THREE from 'three';
import { NOMS_PIECES, PIECES, volume } from './mosquee_sculpture.js';
import { MQ, creerMatiereMosquee } from './mosquee_matieres.js';

const PRES = 8.5, FINESSE = { corinthien: [128, 52], composite: [128, 52], corbeille: [128, 44], lisse: [96, 40], coussin: [64, 30], fut: [40, 30], fut_casse: [48, 60], cannele: [160, 40], torse: [112, 72], attique: [64, 26], usee: [64, 18] };
const LOIN = { corinthien: [48, 20], composite: [48, 20], corbeille: [40, 12], lisse: [40, 14], coussin: [32, 12], fut: [20, 6], fut_casse: [20, 10], cannele: [24, 6], torse: [24, 6], attique: [32, 10], usee: [32, 6] };
const PIERRES = [['marbre', 0.36], ['granit', 0.5], ['cipolin', 0.66], ['breche', 0.78], ['travertin', 0.9], ['sombre', 1]], CHAPITEAUX = [['corinthien', 0.34], ['composite', 0.55], ['corbeille', 0.7], ['lisse', 0.88], ['coussin', 1]], FUTS = [['fut', 0.5], ['cannele', 0.7], ['fut_casse', 0.88], ['torse', 1]];
const tirer = (L, v) => L.find((q) => v < q[1])[0], h = (a, b) => { const v = Math.sin(a * 91.7 + b * 47.3) * 43758.5453; return v - Math.floor(v); };

/** Donne à une colonne ses trois pièces ; ni la pierre, ni le chapiteau de ses voisines. */
export function choisirColonne(c, y0, y1, voisines = []) {
  let pierre, chap, fut, k = 0; const g = c.t * 53 + c.u * 17;
  do { pierre = tirer(PIERRES, h(g, k)); k++; } while (k < 9 && voisines.some((v) => v.pierre === pierre));
  do { chap = tirer(CHAPITEAUX, h(g + 3, k)); k++; } while (k < 20 && voisines.some((v) => v.chap === chap));
  do { fut = pierre === 'granit' ? (h(g, 31 + k) < 0.7 ? 'fut' : 'fut_casse') : tirer(FUTS, h(g + 5, k)); k++; } while (k < 30 && fut !== 'fut' && voisines.some((v) => v.fut === fut));
  const s = h(g, 61); return { x: c.x, z: c.z, r: c.r, y0, y1, pierre, fut, chap, base: h(g, 62) < 0.6 ? 'attique' : 'usee', pChap: h(g, 63) < 0.72 ? 'marbre' : 'travertin', pBase: h(g, 64) < 0.5 ? 'marbre' : h(g, 65) < 0.6 ? 'travertin' : 'granit', graine: s, clair: 0.86 + 0.26 * h(g, 66), poli: 0.35 + 0.65 * h(g, 67), hBase: 0.8 + 0.5 * h(g, 68), hChap: 0.94 + 0.14 * h(g, 69), quart: Math.floor(h(g, 70) * 4), penche: (h(g, 71) - 0.5) * 0.012 };
}

export function creerColonnes(liste) {
  const groupe = new THREE.Group(), mat = creerMatiereMosquee('piece'), lots = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
  const poser = (nom, c, y, r, haut, pierre, k, poli, tourne) => { if (!lots.has(nom)) lots.set(nom, []); M.compose(V.set(c.x, y, c.z), Q.setFromEuler(E.set(c.penche ?? 0, tourne, c.penche ?? 0)), S.set(r, haut, r)); lots.get(nom).push({ x: c.x, z: c.z, m: M.toArray(), k: [k, k * (0.97 + 0.03 * c.graine), k * (0.9 + 0.1 * c.graine)], p: [MQ[pierre], c.graine, NOMS_PIECES.indexOf(nom), poli] }); };
  for (const c of liste) {
    const hb = PIECES[c.base].h * c.r * c.hBase, hc = PIECES[c.chap].h * c.r * c.hChap, a = c.quart * Math.PI / 2;
    poser(c.base, c, c.y0, c.r, hb, c.pBase, c.clair * 0.86, 0.5, a); poser(c.fut, c, c.y0 + hb, c.r, c.y1 - hc - c.y0 - hb, c.pierre, c.clair, c.poli, c.graine * 6.28); poser(c.chap, c, c.y1 - hc, c.r * 1.0, hc, c.pChap, 0.92 + 0.12 * c.graine, 0, a);
  }
  const L = [];
  for (const [nom, I] of lots) for (const pres of [true, false]) {
    const f = (pres ? FINESSE : LOIN)[nom], v = volume(PIECES[nom], f[0], f[1]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(v.U, 2)); g.setIndex(v.I);
    const p = new THREE.InstancedBufferAttribute(new Float32Array(I.length * 4), 4), o = new THREE.InstancedMesh(g, mat, I.length); g.setAttribute('aPierre', p); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(I.length * 3), 3); o.castShadow = !pres || nom.startsWith('fut') || nom === 'cannele' || nom === 'torse'; o.receiveShadow = true; o.frustumCulled = false; o.matrixAutoUpdate = false; groupe.add(o); L.push({ o, p, I, pres });
  }
  let ax = 1e9, az = 1e9;
  return { groupe, maj(q) {
    if ((q.x - ax) ** 2 + (q.z - az) ** 2 < 0.36) return; ax = q.x; az = q.z;
    for (let i = 0; i < L.length; i++) { const { o, p, I, pres } = L[i]; let n = 0; for (let k = 0; k < I.length; k++) { const c = I[k], d = (c.x - ax) ** 2 + (c.z - az) ** 2 < PRES * PRES; if (d !== pres) continue; o.instanceMatrix.array.set(c.m, n * 16); o.instanceColor.array.set(c.k, n * 3); p.array.set(c.p, n * 4); n++; } o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = p.needsUpdate = true; }
  } };
}
