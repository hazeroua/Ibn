/**
 * Qui entre dans la carte d'ombre du soleil, la seule du jour : murs, toits, grands arbres, étals, héros, Barq, gens et bêtes proches.
 * Le reste n'a pas d'ombre, à aucune distance : une ombre qui apparaît en route se remarque plus qu'une ombre absente.
 *
 *   trierOmbres(renderer, scene, camera, ctx)     une fois, après coeur/lanterne_lumiere.js ; le tri se refait deux fois par seconde
 *
 * Écartés, le temps de dessiner la carte : les petits objets, les cheveux et la barbe, les corps lointains, et l'intérieur d'une
 * mosquée quand on est loin de ses murs (ils suffisent).
 */
import * as THREE from 'three';

/** [x0, x1, z0, z1] : murs extérieurs. Voir batiments/zitouna.js et mosquee_andalous.js. */
const ENCLOS = [[-47, 9.8, -31, 23], [86, 99, 14, 28]], ABORDS = 11;
const CORPS = 32, PETIT = 0.22; // mètres : distance d'un corps, rayon d'un objet

export function trierOmbres(renderer, scene, camera) {
  const ombres = renderer.shadowMap, base = ombres.render, ecartes = [], etats = [], C = new THREE.Vector3(); let quand = -1e9, loinDesMurs = false;
  const dedans = (p) => { for (const e of ENCLOS) if (p.x > e[0] - ABORDS && p.x < e[1] + ABORDS && p.z > e[2] - ABORDS && p.z < e[3] + ABORDS) return true; return false; };
  /** Parcourt ce qui est visible ; `clos` : intérieur de mosquée vu de loin. */
  function juger(o, clos, p) {
    if (!o.visible) return; clos ||= loinDesMurs && o.name === 'interieurs-mosquees';
    if (o.isMesh && o.castShadow) {
      let non = clos || /poil|brin|meche/.test(o.material.name ?? '');
      if (!non && !o.isInstancedMesh) {
        const s = o.boundingSphere ?? o.geometry.boundingSphere;
        non = o.isSkinnedMesh ? C.setFromMatrixPosition(o.matrixWorld).distanceTo(p) > CORPS : s?.radius > 0 && s.radius * o.matrixWorld.getMaxScaleOnAxis() < PETIT;
      }
      if (non) ecartes.push(o);
    }
    const l = o.children; for (let i = 0; i < l.length; i++) juger(l[i], clos, p);
  }
  ombres.render = function (lumieres, s, cam) {
    if (s !== scene) return base.call(ombres, lumieres, s, cam);
    const t = performance.now(); if (t - quand > 500) { quand = t; ecartes.length = 0; const p = camera.position, l = scene.children; loinDesMurs = !dedans(p); for (let i = 0; i < l.length; i++) juger(l[i], false, p); etats.length = ecartes.length; }
    for (let i = 0; i < ecartes.length; i++) { etats[i] = ecartes[i].castShadow; ecartes[i].castShadow = false; }
    try { base.call(ombres, lumieres, s, cam); } finally { for (let i = 0; i < ecartes.length; i++) ecartes[i].castShadow = etats[i]; }
  };
  return { ecartes, refaire() { quand = -1e9; } };
}
