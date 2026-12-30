// Fabrique hors ligne les têtes et les mains du jeu : node outils/fabriquer_corps.mjs <dossier data de MakeHuman>
// Seul ce qui dépasse des vêtements est gardé : tête, cou, mains, avant-bras. Écrit ressources/corps.bin.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ouvrir, composer } from './makehuman.mjs';
import { simplifier } from './simplifier.mjs';
import { TETES, MAINS, EXPRESSIONS } from './morphologies.mjs';

const mh = ouvrir(process.argv[2]), corps = mh.base.faces.filter((f) => f.g === 'body');
const YEUX = [0.034, 1.642, 0.078], POIGNET = [0.176, 0.884, -0.005];
const TRIS_TETE = [3050, 1450, 700, 220], TRIS_MAIN = [660, 290, 150, 60];

const poidsDe = new Map(); // sommet -> [[os, poids]]
for (const [os, l] of Object.entries(mh.poids)) for (const [i, w] of l) { if (!poidsDe.has(i)) poidsDe.set(i, []); poidsDe.get(i).push([os, w]); }

/** Extrait les triangles dont tous les sommets passent le filtre, avec une numérotation locale. */
function extraire(garde) {
  const rang = new Map(), origine = [], tris = [];
  const de = (i) => { if (!rang.has(i)) { rang.set(i, origine.length); origine.push(i); } return rang.get(i); };
  for (const f of corps) {
    if (!f.v.every(garde)) continue;
    const v = f.v.map(de);
    tris.push([v[0], v[1], v[2]]); if (v.length === 4) tris.push([v[0], v[2], v[3]]);
  }
  return { origine, tris: tris.filter((t) => new Set(t).size === 3) };
}

function normales(P, tris) {
  const N = new Float64Array(P.length);
  for (const [a, b, c] of tris) {
    const u = [0, 1, 2].map((k) => P[3 * b + k] - P[3 * a + k]), v = [0, 1, 2].map((k) => P[3 * c + k] - P[3 * a + k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) N[3 * i + k] += n[k];
  }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return N;
}

/** Part de ciel libre vue par chaque sommet (0 à 1), par lancer de rayons sur une version légère. */
function occlusion(P, N, voile, portee) {
  const R = 72, sortie = new Float32Array(P.length / 3), dirs = [];
  for (let k = 0; k < R; k++) { const z = 1 - (2 * (k + 0.5)) / R, a = k * 2.399963, r = Math.sqrt(1 - z * z); dirs.push([r * Math.cos(a), r * Math.sin(a), z]); }
  const T = voile.map((t) => { const a = t[0] * 3, b = t[1] * 3, c = t[2] * 3; return [P[a], P[a + 1], P[a + 2], P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2], P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]]; });
  for (let i = 0; i < sortie.length; i++) {
    const nx = N[3 * i], ny = N[3 * i + 1], nz = N[3 * i + 2], ox = P[3 * i] + nx * 0.0025, oy = P[3 * i + 1] + ny * 0.0025, oz = P[3 * i + 2] + nz * 0.0025;
    let libre = 0, total = 0;
    for (const [dx, dy, dz] of dirs) {
      const c = dx * nx + dy * ny + dz * nz; if (c < 0.05) continue;
      total += c; let touche = false;
      for (const t of T) {
        const px = dy * t[8] - dz * t[7], py = dz * t[6] - dx * t[8], pz = dx * t[7] - dy * t[6], det = t[3] * px + t[4] * py + t[5] * pz;
        if (Math.abs(det) < 1e-12) continue;
        const inv = 1 / det, sx = ox - t[0], sy = oy - t[1], sz = oz - t[2], u = (sx * px + sy * py + sz * pz) * inv; if (u < 0 || u > 1) continue;
        const qx = sy * t[5] - sz * t[4], qy = sz * t[3] - sx * t[5], qz = sx * t[4] - sy * t[3], v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue;
        const d = (t[6] * qx + t[7] * qy + t[8] * qz) * inv; if (d > 1e-4 && d < portee) { touche = true; break; }
      }
      if (!touche) libre += c;
    }
    sortie[i] = libre / (total || 1);
  }
  return sortie;
}

const blocs = []; let octets = 0;
/** Range un tableau typé dans le fichier et renvoie son adresse. */
function ranger(t) {
  const reste = octets % 4; if (reste) { blocs.push(Buffer.alloc(4 - reste)); octets += 4 - reste; }
  const r = { type: t.constructor.name, debut: octets, n: t.length };
  blocs.push(Buffer.from(t.buffer, t.byteOffset, t.byteLength)); octets += t.byteLength;
  return r;
}
/** Positions en entiers 16 bits, avec l'échelle et le décalage de leur boîte. */
function quantifier(P) {
  const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9], q = new Uint16Array(P.length);
  for (let i = 0; i < P.length; i++) { min[i % 3] = Math.min(min[i % 3], P[i]); max[i % 3] = Math.max(max[i % 3], P[i]); }
  for (let i = 0; i < P.length; i++) q[i] = Math.round(((P[i] - min[i % 3]) / (max[i % 3] - min[i % 3])) * 65535);
  return { ...ranger(q), min, max };
}
const octetsSignes = (N) => Int8Array.from(N, (x) => Math.round(x * 127));

/** Réordonne les sommets : ceux du niveau léger d'abord, puis moyen, puis proche. */
function ordonner(niveaux) {
  const rang = new Map(), ordre = [], comptes = [];
  for (const t of [...niveaux].reverse()) { for (const f of t) for (const i of f) if (!rang.has(i)) { rang.set(i, ordre.length); ordre.push(i); } comptes.unshift(ordre.length); }
  return { ordre, comptes, index: niveaux.map((t) => ranger(Uint16Array.from(t.flat(), (i) => rang.get(i)))) };
}
const prendre = (P, ordre) => { const r = new Float64Array(ordre.length * 3); ordre.forEach((i, k) => { for (let q = 0; q < 3; q++) r[3 * k + q] = P[3 * i + q]; }); return r; };
const local = (p, origine, f) => { const r = new Float64Array(origine.length * 3); origine.forEach((i, k) => { const q = f([p[3 * i], p[3 * i + 1], p[3 * i + 2]], i); r[3 * k] = q[0]; r[3 * k + 1] = q[1]; r[3 * k + 2] = q[2]; }); return r; };

// ——— Têtes ———
const NOUS = composer(mh, { age: 1.1, origines: { caucasian: 1 } });
const COU = mh.os(NOUS, 'neck01').tete;
const zoneTete = extraire((i) => NOUS[3 * i + 1] > COU[1] - 0.95 && Math.hypot(NOUS[3 * i], NOUS[3 * i + 2] - COU[2]) < (NOUS[3 * i + 1] < COU[1] - 0.12 ? 1.3 : 9));
const boite = (p, l) => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const i of l) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], p[3 * i + k]); b[k] = Math.max(b[k], p[3 * i + k]); } return [a, b]; };

/** Repère d'une tête : yeux posés à hauteur fixe, échelle tirée de la hauteur voulue du menton au sommet. */
function poserTete(p, taille) {
  const oeil = (g) => { const [a, b] = boite(p, mh.base.groupes.get(g)); return { c: a.map((x, k) => (x + b[k]) / 2), r: (b[1] - a[1]) / 2 }; };
  const G = oeil('helper-l-eye'), D = oeil('helper-r-eye');
  let haut = -1e9, menton = 1e9;
  for (const i of zoneTete.origine) { const y = p[3 * i + 1], z = p[3 * i + 2]; haut = Math.max(haut, y); if (z > G.c[2] - 0.25 && Math.abs(p[3 * i]) < 0.12) menton = Math.min(menton, y); }
  const e = taille / (haut - menton), oy = (G.c[1] + D.c[1]) / 2, oz = (G.c[2] + D.c[2]) / 2;
  const f = (q) => [q[0] * e, YEUX[1] + (q[1] - oy) * e, YEUX[2] + (q[2] - oz) * e];
  return { f, e, yeux: [{ c: f(G.c), r: G.r * e }, { c: f(D.c), r: D.r * e }] };
}

const formesTete = {}, neutre = poserTete(NOUS, 0.234), canon = local(NOUS, zoneTete.origine, neutre.f);
for (const [nom, m] of Object.entries(TETES)) { const p = composer(mh, m), q = poserTete(p, m.taille); formesTete[nom] = { q, P: local(p, zoneTete.origine, q.f) }; }
const rangTete = new Map(zoneTete.origine.map((i, k) => [i, k]));
const deltas = Object.fromEntries(Object.entries(EXPRESSIONS).map(([nom, l]) => {
  const d = new Float64Array(zoneTete.origine.length * 3);
  for (const [c, k] of Object.entries(l)) { const t = mh.cible(c); for (let i = 0; i < t.length; i += 4) { const r = rangTete.get(t[i]); if (r !== undefined) for (let q = 0; q < 3; q++) d[3 * r + q] += t[i + 1 + q] * k * neutre.e; } }
  return [nom, d];
}));
const avec = (P, ...noms) => { const r = Float64Array.from(P); for (const n of noms) for (let i = 0; i < r.length; i++) r[i] += deltas[n][i]; return r; };
const g2 = (d2, r) => Math.exp(-d2 / (r * r));
function importanceTete(i) {
  const x = Math.abs(canon[3 * i]), y = canon[3 * i + 1], z = canon[3 * i + 2];
  let k = 0.25 + 1.2 * Math.max(0, Math.min(1, (z - 0.0) / 0.05));
  if (z > 0.03) k += 34 * g2((x - 0.034) ** 2 + (y - 1.642) ** 2, 0.02) + 10 * g2(x * x * 0.6 + (y - 1.574) ** 2, 0.02) + 7 * g2(x * x + (y - 1.605) ** 2, 0.02);
  if (y < 1.49) k *= 0.35;
  return k;
}
console.time('têtes');
const refs = ['tamerlan', 'vieil_ibn', 'vieux_rachid', 'jeune_ibn', 'homme2'].map((n) => formesTete[n].P);
// Le premier niveau est le maillage d'origine, entier : le jeu le subdivise pour les gros plans.
const nivTete = [zoneTete.tris, ...simplifier(zoneTete.tris, [...refs, avec(refs[0], 'cligner'), avec(refs[1], 'ouvrir')], TRIS_TETE, importanceTete)];
console.timeEnd('têtes');
const ordTete = ordonner(nivTete);
const N0 = normales(canon, zoneTete.tris), aoTete = occlusion(canon, N0, nivTete[3], 0.07);

/** Pesée de la tête sur mon squelette : tete, cou, torse. */
function pesee(i) {
  const s = [0, 0, 0];
  for (const [os, w] of poidsDe.get(i) || []) {
    if (os === 'neck03') { s[0] += w * 0.55; s[1] += w * 0.45; } else if (os === 'neck02') { s[1] += w * 0.9; s[2] += w * 0.1; } else if (os === 'neck01') { s[1] += w * 0.5; s[2] += w * 0.5; } else if (/spine|clavicle|shoulder|breast|upperarm/.test(os)) s[2] += w; else s[0] += w;
  }
  const t = s[0] + s[1] + s[2] || 1; return s.map((x) => Math.round((x / t) * 255));
}
/** Bord des paupières, là où naissent les cils : sommets du corps les plus proches des cils de référence, du nez vers la tempe. */
const cils = Object.fromEntries([['basG', 'helper-l-eyelashes-1'], ['hautG', 'helper-l-eyelashes-2'], ['basD', 'helper-r-eyelashes-1'], ['hautD', 'helper-r-eyelashes-2']].map(([nom, g]) => {
  const rangs = new Set(), rn = new Map(ordTete.ordre.map((k, i) => [k, i])), oeil = neutre.yeux[/G$/.test(nom) ? 0 : 1];
  for (const i of mh.base.groupes.get(g)) {
    const q = neutre.f([NOUS[3 * i], NOUS[3 * i + 1], NOUS[3 * i + 2]]); let m = 1e9, k = -1;
    for (let j = 0; j < canon.length / 3; j++) { const d = Math.hypot(canon[3 * j] - q[0], canon[3 * j + 1] - q[1], canon[3 * j + 2] - q[2]); if (d < m) { m = d; k = j; } }
    if (m < 0.0022 && rn.has(k)) rangs.add(rn.get(k));
  }
  const x = (i) => Math.abs(canon[3 * ordTete.ordre[i]]), l = [...rangs].sort((a, b) => x(a) - x(b));
  console.log(nom, l.length, l.map((i) => [0, 1, 2].map((w) => (canon[3 * ordTete.ordre[i] + w] - oeil.c[w]).toFixed(4)).join(',')).join(' | '));
  return [nom, l];
}));
const tete = { cils, niveaux: TRIS_TETE, sommets: ordTete.comptes, index: ordTete.index, canon: quantifier(prendre(canon, ordTete.ordre)), poids: ranger(Uint8Array.from(ordTete.ordre.flatMap((k) => pesee(zoneTete.origine[k])))), ao: ranger(Uint8Array.from(ordTete.ordre, (k) => aoTete[k] * 255)), formes: {}, expressions: {} };
for (const [nom, { q, P }] of Object.entries(formesTete)) tete.formes[nom] = { positions: quantifier(prendre(P, ordTete.ordre)), normales: ranger(octetsSignes(prendre(normales(P, zoneTete.tris), ordTete.ordre))), yeux: q.yeux, echelle: q.e / neutre.e };
for (const [nom, d] of Object.entries(deltas)) {
  const r = prendre(d, ordTete.ordre), rangs = [], v = [];
  for (let i = 0; i < r.length / 3; i++) if (Math.hypot(r[3 * i], r[3 * i + 1], r[3 * i + 2]) > 8e-5) { rangs.push(i); v.push(r[3 * i], r[3 * i + 1], r[3 * i + 2]); }
  tete.expressions[nom] = { rangs: ranger(Uint16Array.from(rangs)), deltas: ranger(Int16Array.from(v, (x) => Math.round(x * 1e6))) };
}

// ——— Mains : gauche, bras ramené le long du corps, pouce vers l'avant ———
const estBras = (o) => /^(lowerarm|wrist|metacarpal|finger).*\.L$/.test(o);
const partBras = (i) => (poidsDe.get(i) || []).reduce((s, [o, w]) => s + (estBras(o) ? w : 0), 0);
const zoneMain = extraire((i) => partBras(i) > 0.45);
const v3 = { moins: (a, b) => a.map((x, k) => x - b[k]), unite: (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); }, dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], croix: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] };
function poserMain(p) {
  const j = (n) => mh.os(p, n).tete, w = j('wrist.L'), c = j('lowerarm01.L'), bout = mh.os(p, 'finger3-3.L').bout;
  const e = 0.19 / Math.hypot(...v3.moins(bout, w)), avant = v3.moins(j('finger2-1.L'), j('finger5-1.L'));
  const repere = (dir) => { const Y = v3.unite(dir).map((x) => -x), z = v3.unite(avant.map((x, k) => x - Y[k] * v3.dot(avant, Y))); return [v3.croix(Y, z), Y, z]; };
  const M = repere(v3.moins(j('finger3-1.L'), w)), A = repere(v3.moins(w, c));
  const tourner = (R, q) => { const d = v3.moins(q, w); return R.map((a, k) => POIGNET[k] + v3.dot(a, d) * e); };
  const f = (q, i) => {
    let m = 0, t = 0; for (const [o, x] of poidsDe.get(i) || []) { t += x; if (/wrist|metacarpal|finger/.test(o)) m += x; }
    const a = tourner(M, q), b = tourner(A, q); m /= t || 1; return a.map((x, k) => x * m + b[k] * (1 - m));
  };
  const os = {}; for (let d = 1; d <= 5; d++) for (let k = 1; k <= 3; k++) os[`${d}-${k}`] = tourner(M, j(`finger${d}-${k}.L`));
  os.coude = tourner(A, c); os.bout = tourner(M, bout);
  return { f, os };
}
const formesMain = {};
for (const [nom, m] of Object.entries(MAINS)) { const p = composer(mh, m), q = poserMain(p); formesMain[nom] = { P: local(p, zoneMain.origine, q.f), os: q.os }; }
const nivMain = [zoneMain.tris, ...simplifier(zoneMain.tris, [formesMain.adulte.P, formesMain.vieux.P], TRIS_MAIN, (i) => (formesMain.adulte.P[3 * i + 1] > 0.9 ? 0.2 : 1))];
const ordMain = ordonner(nivMain);
// Os de main : 0 avant-bras, 1 main, 2-4 pouce, 5-7 index, 8-10 majeur, 11-13 annulaire, 14-16 auriculaire.
const osMain = (o) => { const m = /^finger(\d)-(\d)/.exec(o); if (m) return 3 * +m[1] - 2 + +m[2]; return /lowerarm/.test(o) ? 0 : 1; };
const si = [], sw = [];
for (const k of ordMain.ordre) {
  const s = new Float64Array(17); for (const [o, w] of poidsDe.get(zoneMain.origine[k])) if (estBras(o)) s[osMain(o)] += w; else s[0] += w;
  const l = [...s].map((w, q) => [q, w]).sort((a, b) => b[1] - a[1]).slice(0, 4), t = l.reduce((a, x) => a + x[1], 0);
  for (const [q, w] of l) { si.push(q); sw.push(Math.round((w / t) * 255)); }
}
const Pm = formesMain.adulte.P, aoMain = occlusion(Pm, normales(Pm, zoneMain.tris), nivMain[2], 0.04);
const mains = { niveaux: TRIS_MAIN, sommets: ordMain.comptes, index: ordMain.index, os: ranger(Uint8Array.from(si)), poids: ranger(Uint8Array.from(sw)), ao: ranger(Uint8Array.from(ordMain.ordre, (k) => aoMain[k] * 255)), formes: {} };
for (const [nom, { P, os }] of Object.entries(formesMain)) mains.formes[nom] = { positions: quantifier(prendre(P, ordMain.ordre)), normales: ranger(octetsSignes(prendre(normales(P, zoneMain.tris), ordMain.ordre))), articulations: os };

const entete = Buffer.from(JSON.stringify({ version: 1, tete, mains }), 'utf8'), long = Math.ceil((entete.length + 4) / 4) * 4;
const tout = Buffer.alloc(long + octets, 32); tout.writeUInt32LE(long - 4, 0); entete.copy(tout, 4); Buffer.concat(blocs).copy(tout, long);
const sortie = path.join(path.dirname(fileURLToPath(import.meta.url)), '../ressources/corps.bin');
fs.writeFileSync(sortie, tout);
console.log('corps.bin', (tout.length / 1024).toFixed(0), 'Ko');
console.log('tête : triangles', nivTete.map((t) => t.length), 'sommets', ordTete.comptes, '| main : triangles', nivMain.map((t) => t.length), 'sommets', ordMain.comptes);
const [a, b] = boite(canon, [...canon.keys()].filter((i) => i % 3 === 0).map((i) => i / 3)); console.log('tête neutre', a.map((x) => x.toFixed(3)), b.map((x) => x.toFixed(3)));
console.log('yeux', JSON.stringify(neutre.yeux.map((y) => [...y.c, y.r].map((x) => +x.toFixed(4)))));
console.log('main', JSON.stringify(Object.fromEntries(Object.entries(formesMain.adulte.os).map(([k, v]) => [k, v.map((x) => +x.toFixed(4))]))));
