/**
 * Soude les sommets identiques des géométries écrites triangle par triangle (la ville, les lieux) : trois fois moins de
 * sommets à garder et à calculer, sans changer un pixel. Les plages de dessin (setDrawRange) gardent le même sens.
 *
 *   await souderMonde([groupe, …])   dans d'autres fils ; à attendre avant la première image, rien ne doit relire ces formes entre-temps
 */
import * as THREE from 'three';
import { souderTableaux } from './souder_calcul.js';

const FILS = 3, PETIT = 300;
const soudable = (a) => a.isBufferAttribute && !a.isInstancedBufferAttribute && a.usage === THREE.StaticDrawUsage && a.array.byteLength === a.array.buffer.byteLength;

/** Géométries sans index, regroupées quand elles partagent leurs tampons. Renvoie [{ geometries, noms, attributs, n }]. */
function ramasser(racines) {
  const lots = new Map();
  const visiter = (o) => {
    const g = o.geometry, p = g?.attributes?.position;
    if (p && !g.index && p.count >= PETIT && !o.isSkinnedMesh && !Object.keys(g.morphAttributes).length && o.isMesh) {
      const noms = Object.keys(g.attributes), attributs = noms.map((k) => g.attributes[k]);
      if (attributs.every((a) => soudable(a) && a.count === p.count)) {
        const l = lots.get(p); if (!l) lots.set(p, { geometries: new Set([g]), noms, attributs, n: p.count }); else if (l.noms.join() === noms.join() && l.attributs.every((a, i) => a === attributs[i])) l.geometries.add(g); else l.exclu = true;
      }
    }
    for (const e of o.children) visiter(e);
  };
  for (const r of racines) if (r) visiter(r);
  return [...lots.values()].filter((l) => !l.exclu).sort((a, b) => b.n - a.n);
}

function poser(lot, { tableaux, index }) {
  const nouveaux = lot.attributs.map((a, i) => { const b = new THREE.BufferAttribute(tableaux[i], a.itemSize, a.normalized); b.name = a.name; b.gpuType = a.gpuType; return b; }), I = new THREE.BufferAttribute(index, 1);
  for (const g of lot.geometries) { lot.noms.forEach((k, i) => g.setAttribute(k, nouveaux[i])); g.setIndex(I); }
}

export async function souderMonde(racines) {
  const lots = ramasser(racines), entree = (l) => l.attributs.map((a) => ({ a: a.array, t: a.itemSize })); if (!lots.length) return 0;
  for (const l of lots) for (const g of l.geometries) if (!g.boundingSphere) g.computeBoundingSphere();
  if (typeof Worker === 'undefined') { for (const l of lots) poser(l, souderTableaux(entree(l), l.n)); return lots.length; }
  let k = 0;
  /** Chaque fil prend le lot suivant ; s'il échoue, on finit ici : ses tableaux lui ont été copiés, jamais cédés. */
  await Promise.all(Array.from({ length: Math.min(FILS, lots.length) }, () => new Promise((fini) => {
    let l = null; const fil = new Worker(new URL('./souder_calcul.js', import.meta.url), { type: 'module' });
    const suite = () => { l = lots[k++]; if (!l) { fil.terminate(); fini(); return; } fil.postMessage({ id: k, tableaux: entree(l), n: l.n }); };
    fil.onmessage = ({ data }) => { poser(l, data); suite(); };
    fil.onerror = (e) => { console.warn('Soudure :', e.message); fil.terminate(); for (; l; l = lots[k++]) poser(l, souderTableaux(entree(l), l.n)); fini(); };
    suite();
  })));
  return lots.length;
}
