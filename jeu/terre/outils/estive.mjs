// Les mêmes bêtes que sur la route de src/regions, et trois poses de leur vrai squelette.
// node jeu/terre/outils/estive.mjs puis node outils/godot.mjs script res://terre/outils/estive.gd
import { registerHooks } from 'node:module';
import { writeFileSync, readFileSync } from 'node:fs';
import { simplifier } from '../../../outils/simplifier.mjs';

const racine = new URL('../../../', import.meta.url);
globalThis.fetch = async url => new Response(readFileSync(new URL(url)));
globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });
// Seule la géométrie nous intéresse, pas les atlas peints dans le navigateur.
const contexte = new Proxy(function () {}, {
  get: (_, cle) => ['getImageData','createImageData'].includes(cle) ?
    (x,y,w,h) => ({ data: new Uint8ClampedArray((w || x)*(h || y)*4) }) : contexte,
  apply: () => contexte, set: () => true
});
globalThis.OffscreenCanvas = class { getContext() { return contexte; } };
globalThis.document = { createElement: () => new OffscreenCanvas() };
registerHooks({ resolve(nom, contexte, suite) {
  if (nom === 'three') return { url: new URL('vendor/three/three.module.js', racine).href, format: 'module', shortCircuit: true };
  const r = suite(nom, contexte);
  return r.url.startsWith(racine.href) && r.url.endsWith('.js') ? { ...r, format: 'module' } : r;
} });
const { creerMouton, creerChevre } = await import('../../../src/personnages/animaux.js');
const { creerChien } = await import('../../../src/personnages/campagne_betes.js');
const { Vector3 } = await import('three');
const morceaux = [];
const ajouter = t => morceaux.push(Buffer.from(t.buffer, t.byteOffset, t.byteLength));
function pose(b) {
  b.groupe.updateMatrixWorld(true);
  const m = b.maille, p = new Vector3(), n = new Vector3();
  const a = m.geometry.attributes, points = [], normales = [];
  for (let i = 0; i < a.position.count; i++) {
    p.fromBufferAttribute(a.position,i);
    n.fromBufferAttribute(a.normal,i).add(p);
    m.applyBoneTransform(i,p);
    m.applyBoneTransform(i,n).sub(p).normalize();
    points.push(...p.toArray());
    normales.push(...n.toArray());
  }
  return { p: new Float64Array(points), n: new Float32Array(normales) };
}
for (const creer of [creerMouton, creerChevre, creerChien]) {
  const b = creer({ graine: 60, taille: 1, detail: 1 });
  const g = b.maille.geometry, haut = pose(b);
  b.brouter();
  for (let i=0; i<8; ++i) b.maj(1/30);
  const milieu = pose(b);
  for (let i=0; i<54; ++i) b.maj(1/30);
  const bas = pose(b);
  const triangles = [];
  for (let i=0; i<g.index.count; i+=3) {
    const [a,c,d] = g.index.array.subarray(i,i+3);
    triangles.push([a,d,c]); // Godot voit l'avant dans le sens horaire
  }
  const niveaux = [triangles,...simplifier(triangles,[haut.p, bas.p],[390,106])];
  console.log(b.groupe.name, niveaux.map(t => t.length));
  ajouter(new Uint32Array([g.attributes.position.count]));
  for (const t of [haut.p, haut.n, g.attributes.color.array, milieu.p, bas.p, bas.n]) ajouter(new Float32Array(t));
  for (const t of niveaux) {
    ajouter(new Uint32Array([t.length*3]));
    ajouter(new Uint32Array(t.flat()));
  }
}
writeFileSync(new URL('estive.bin',import.meta.url),Buffer.concat(morceaux));
