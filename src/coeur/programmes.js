/**
 * Programmes de la carte graphique, demandés en avance et fabriqués tous à la fois pendant que le monde se construit.
 * Sans cela, la première image les attend un par un : c'était quinze secondes de chargement.
 *
 *   demander(renderer, scene, camera)      ne bloque pas ; à rappeler quand la scène s'enrichit (renderer placé sur la vraie cible)
 *   demander(renderer, objet, camera, scene)   un objet seul, avec les lampes de sa scène
 *   await attendre(renderer, (t) => …)     tenue quand tout est prêt
 *   annoncerReflets(renderer)              les programmes des reflets de scène
 *   await ecouler(renderer)                tenue quand la carte graphique n'a plus rien en retard
 */
import * as THREE from 'three';

const FACE = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };
const gardes = new Map(); // matière d'ombre par variante, tenue en vie jusqu'à ce que la vraie ombre prenne le relais

/** Même réglage que Three.js pour les ombres : même programme. `eclairage` : les lampes de la scène, qui entrent dans chaque programme ; Damas n'a pas celles de Tunis. */
function matiereOmbre(o, m, ponctuelle, eclairage) {
  const propre = ponctuelle ? o.customDistanceMaterial : o.customDepthMaterial, side = m.shadowSide ?? FACE[m.side], test = m.alphaToCoverage ? 0.5 : m.alphaTest, g = o.geometry;
  const cle = [eclairage, ponctuelle, propre?.uuid, side, test > 0, test > 0 && !!m.map, !!m.alphaMap, m.map?.channel, o.isInstancedMesh, !!o.instanceColor, !!o.isSkinnedMesh, Object.keys(g.morphAttributes ?? {}).join(), g.morphAttributes?.position?.length, !!g.attributes.uv, !!g.attributes.normal, m.wireframe].join('|');
  if (gardes.has(cle)) return null;
  // Un sosie, jamais la vraie : elle garderait le programme de la scène qu'on prépare, et le monde affiché l'attendrait, figé plusieurs secondes
  const d = propre ? Object.create(propre) : ponctuelle ? new THREE.MeshDistanceMaterial() : new THREE.MeshDepthMaterial();
  d.map = m.map; d.alphaMap = m.alphaMap; d.alphaTest = test; d.wireframe = m.wireframe; d.side = side; // three.js les recopie aussi, même sur une matière d'ombre fournie par l'objet
  gardes.set(cle, d); return d;
}

export function demander(renderer, objet, camera, scene = objet) {
  renderer.compile(objet, camera, scene);
  if (!renderer.shadowMap.enabled) return;
  // Les ombres : mêmes objets, habillés de leur matière d'ombre, dans une scène d'emprunt sans brume
  const lampes = [], emprunt = new THREE.Scene(); scene.traverseVisible((o) => { if (o.isLight) lampes.push(o); });
  const ponctuelle = !!scene.userData.lanterne || lampes.some((l) => l.isPointLight && l.castShadow), // la lanterne et les feux du soir n'ont pas de lumière dans la scène : leurs ombres se demandent même en plein jour
    directe = lampes.some((l) => !l.isPointLight && l.castShadow); if (!ponctuelle && !directe) return;
  const eclairage = lampes.map((l) => l.type + +l.castShadow).sort().join(); // nombre et genre des lampes
  const sosies = []; objet.traverse((o) => {
    if (!o.isMesh || !o.castShadow || !o.geometry || !o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) for (const p of [false, true]) { if (!(p ? ponctuelle : directe)) continue; const d = matiereOmbre(o, m, p, eclairage); if (d) { const s = Object.create(o); s.material = d; s.children = []; sosies.push(s); } }
  });
  if (!sosies.length) return; const lumieres = lampes.map((l) => { const s = Object.create(l); s.children = []; return s; }); emprunt.children = [...lumieres, ...sosies]; renderer.compile(emprunt, camera); emprunt.children = [];
}

let reflets = null; // gardée en vie : ses trois programmes servent à toutes les fabriques de reflets
/**
 * Les reflets des scènes (PMREMGenerator) ont leurs propres programmes ; le flou, à lui seul, bloquait la page huit secondes.
 * On passe par les fonctions internes de notre copie de Three.js : elles créent les matières, on demande les programmes sans dessiner.
 */
export function annoncerReflets(renderer) {
  if (reflets) return; reflets = new THREE.PMREMGenerator(renderer); const g = reflets._cubeMapGenerator, boite = g?._boxMesh; if (!boite) return;
  g.render = (cible, niveau, matiere) => { const avant = renderer.getRenderTarget(); boite.material = matiere; renderer.setRenderTarget(cible); renderer.compile(boite, g._cubeCamera.children[0]); renderer.setRenderTarget(avant); };
  try { reflets.fromScene(new THREE.Scene(), 0.02, 0.1, 10, { size: 16 }).dispose(); } catch (e) { console.warn('Reflets, en avance :', e.message); } finally { delete g.render; }
}

/** Tenue quand la carte graphique a fini tout ce qu'on lui a envoyé : sinon la première seconde de jeu en paie le retard. */
export async function ecouler(renderer, max = 15000) {
  const gl = renderer.getContext(), s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), fin = performance.now() + max; gl.flush();
  while (gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() < fin) await pause(15);
  gl.deleteSync(s);
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
/** `avance(0..1)` ; s'arrête après `max` millisecondes : le reste se fabriquera à la première image. */
export async function attendre(renderer, avance, max = 40000) {
  const fin = performance.now() + max;
  for (;;) {
    const P = renderer.info.programs; let prets = 0; for (const p of P) if (p.isReady()) prets++;
    await avance?.(prets / Math.max(1, P.length)); if (prets === P.length || performance.now() > fin) return; await pause(30);
  }
}
