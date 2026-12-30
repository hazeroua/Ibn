// Range les plantes et les pierres scannées (Poly Haven, CC0) pour le jeu : node outils/fabriquer_vegetation.mjs <dossier des glTF> [formes | images | nom de couche…]
//
// Sorties, dans ressources/vegetation/ :
//   formes.bin    u32 longueur de l'en-tête, en-tête JSON { couches: [noms], formes: { nom: [{ min, max, sommets, indices, large }] } }, puis par niveau :
//                 positions u16 x3 (dans la boîte), normales i8 x3 et jour u8, image u16 x2, [couche, souplesse, genre, nuance] u8 x4, indices u16 ou u32
//   <couche>.webp couleur, relief x, relief y, rugosité ou épaisseur, transparence ou creux (1024 x 5120, voir vegetation/cuisson.mjs)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { COUCHES, ARBRES, HERBES, PIERRES, SECHES } from './vegetation/catalogue.mjs'; import { arbre, herbe, pierre, cypres, palmier, seche } from './vegetation/plantes.mjs'; import { modeler } from './vegetation/brins.mjs'; import { ouvrir } from './vegetation/lire.mjs';

function fabriquer(source, [genre, nom]) {
  if (genre === 'arbre') return arbre(source, nom); if (genre === 'herbe') return herbe(source, nom); if (genre === 'pierre') return pierre(source, nom);
  return { cypres: () => cypres('cypres', 5), palmier_a: () => palmier('palmier_a', 11, 0.9), palmier_b: () => palmier('palmier_b', 23, 0.25), chardon: () => seche('chardon', SECHES.chardon, 0.85, 3), fenouil: () => seche('fenouil', SECHES.fenouil, 1.25, 4), folle: () => seche('folle', SECHES.folle, 0.78, 6), ferule: () => seche('ferule', SECHES.ferule, 1.5, 8) }[nom]();
}

if (!isMainThread) {
  parentPort.on('message', (t) => {
    const t0 = Date.now(), R = fabriquer(workerData, t);
    const niveaux = R.niveaux.map((f) => { // compactage
      const n = f.sommets, min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9]; for (let i = 0; i < f.p.length; i++) { min[i % 3] = Math.min(min[i % 3], f.p[i]); max[i % 3] = Math.max(max[i % 3], f.p[i]); }
      const p = new Uint16Array(n * 3), nn = new Uint8Array(n * 4), u = new Uint16Array(n * 2), x = new Uint8Array(n * 4), large = n > 65535, idx = large ? Uint32Array.from(f.i) : Uint16Array.from(f.i), i8 = (v) => Math.round(Math.max(-1, Math.min(1, v)) * 127) & 255;
      for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { p[3 * i + k] = Math.round(((f.p[3 * i + k] - min[k]) / Math.max(1e-9, max[k] - min[k])) * 65535); nn[4 * i + k] = i8(f.n[4 * i + k]); } nn[4 * i + 3] = Math.max(0, Math.min(255, f.n[4 * i + 3] * 255)); u[2 * i] = Math.max(0, Math.min(1, f.u[2 * i])) * 65535; u[2 * i + 1] = Math.max(0, Math.min(1, f.u[2 * i + 1])) * 65535; for (let k = 0; k < 4; k++) x[4 * i + k] = Math.max(0, Math.min(255, f.x[4 * i + k])); }
      return { min, max, sommets: n, indices: idx.length, large, blocs: [p, nn, u, x, idx].map((a) => new Uint8Array(a.buffer)) };
    });
    parentPort.postMessage({ nom: R.nom, niveaux, photos: R.photos, ms: Date.now() - t0 });
  });
} else {
  const [, , source, ...choix] = process.argv, sortie = path.join(path.dirname(fileURLToPath(import.meta.url)), '../ressources/vegetation'), { cuire } = await import('./vegetation/cuisson.mjs'); fs.mkdirSync(sortie, { recursive: true });
  const formesAussi = !choix.length || choix.includes('formes'), taches = [...Object.keys(ARBRES).map((n) => ['arbre', n]), ...(formesAussi ? [...Object.keys(PIERRES).map((n) => ['pierre', n]), ...Object.keys(HERBES).map((n) => ['herbe', n]), ...['cypres', 'palmier_a', 'palmier_b', ...Object.keys(SECHES)].map((n) => ['modele', n])] : [])], faits = new Map(), attente = [...taches];
  await Promise.all(Array.from({ length: Math.min(5, Math.max(2, os.cpus().length >> 1)) }, () => new Promise((ok, non) => { const f = new Worker(fileURLToPath(import.meta.url), { workerData: source, resourceLimits: { maxOldGenerationSizeMb: 4096 } }), suite = () => { const t = attente.shift(); if (!t) { f.terminate(); ok(); } else f.postMessage(t); }; f.on('message', (m) => { faits.set(m.nom, m); console.log(m.nom.padEnd(13), m.niveaux.map((n) => `${n.indices / 3} t`).join(' / '), `${m.photos.length} photos`, m.ms + ' ms'); suite(); }); f.on('error', non); suite(); })));

  if (formesAussi) {
    const tete = { couches: COUCHES.map((c) => c.nom), formes: {} }, blocs = [], noms = taches.map((t) => t[1]); for (const n of noms) { const m = faits.get(n); tete.formes[n] = m.niveaux.map(({ blocs: b, ...r }) => { for (const x of b) blocs.push(Buffer.from(x), Buffer.alloc((4 - (x.length % 4)) % 4)); r.min = r.min.map((v) => +v.toFixed(5)); r.max = r.max.map((v) => +v.toFixed(5)); return r; }); }
    let t = Buffer.from(JSON.stringify(tete)); t = Buffer.concat([t, Buffer.alloc((4 - (t.length % 4)) % 4, 32)]); const l = Buffer.alloc(4); l.writeUInt32LE(t.length); const tout = Buffer.concat([l, t, ...blocs]); fs.writeFileSync(path.join(sortie, 'formes.bin'), tout); console.log('formes.bin', (tout.length / 1048576).toFixed(1), 'Mo');
  }

  const voulues = choix.filter((c) => c !== 'formes' && c !== 'images'), couches = [], photos = [...faits.values()].flatMap((m) => m.photos);
  if (!choix.length || choix.includes('images') || voulues.length) {
    for (const C of COUCHES) {
      if (voulues.length && !voulues.includes(C.nom)) continue; const c = { nom: C.nom, regle: C.regle, images: [], cellules: [] }, tas = []; let n = 0;
      const ajouter = (x, y, l, h, d, lots) => { c.cellules.push({ x, y, l, h, lots: lots.map((k) => ({ ...k, de: k.de + n })) }); tas.push(d); n += d.length / 11; };
      for (const i of C.images ?? []) { const m = ouvrir(source, i.modele).materiaux[i.materiau]; c.images.push({ couleur: m.couleur, relief: m.relief, arm: m.arm, x: i.x, y: i.y, t: i.t, ajoure: !!i.ajoure, regle: i.regle }); }
      for (const p of photos) if (p.couche === C.nom) { const m = ouvrir(source, p.modele).materiaux; ajouter(p.case[0] * 256, p.case[1] * 256, 256, 256, p.d, p.lots.map((l) => ({ image: m[l.m].couleur, relief: m[l.m].relief, ajoure: !l.plein && !!m[l.m].ajoure, de: l.de, n: l.n }))); }
      const brin = (genre, graine, x, y, l = 256, h = 256) => { const d = Float32Array.from(modeler(genre, graine)); ajouter(x, y, l, h, d, [{ image: null, relief: null, de: 0, n: d.length / 11 }]); };
      if (C.nom === 'resineux') for (let k = 0; k < 16; k++) brin(k < 8 ? 'pin' : 'cypres', 40 + k, (k % 4) * 256, (k >> 2) * 256);
      if (C.nom === 'grands') { brin('palme', 9, 0, 0, 1024, 256); for (let k = 0; k < 4; k++) { brin('figuier', 60 + k, k * 256, 256); brin('tamaris', 70 + k, k * 256, 512); } }
      if (C.nom === 'silhouettes') for (const [g, l] of Object.entries(SECHES)) l.forEach(([x, y], k) => brin(g, 90 + k * 7, x * 256, y * 256));
      c.sommets = new Float32Array(n * 11); let o = 0; for (const d of tas) { c.sommets.set(d, o); o += d.length; } couches.push(c);
    }
    const images = await cuire(couches); let total = 0; for (const [n, b] of Object.entries(images)) { fs.writeFileSync(path.join(sortie, n + '.webp'), b); total += b.length; } console.log(Object.entries(images).map(([n, b]) => `${n} ${(b.length / 1024) | 0}k`).join(' · '), '\ntotal images', (total / 1048576).toFixed(1), 'Mo');
  }
  process.exit(0);
}
