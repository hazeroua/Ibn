/**
 * Répétition générale, derrière l'écran de chargement : tout ce qui se verra plus tard est dessiné une fois.
 * La carte graphique fabrique ses programmes (ombres comprises) et reçoit géométries et images avant la partie, pas au milieu.
 */
import * as THREE from 'three';
import { cadrage } from './flore_lots.js';
import { attendre, ecouler } from './programmes.js';

const souffler = () => new Promise((r) => setTimeout(r));

/** Un objet tenu en main porte la matière des gens sans avoir leurs os : c'est un autre programme. */
function raidesDe(scene) {
  const vus = new Map(), g = new THREE.Group();
  scene.traverse((o) => { if (o.isSkinnedMesh && !Array.isArray(o.material) && !/^brins|gros-plan$/.test(o.material.name) && o.geometry.attributes.position) vus.set(o.material, o); });
  for (const [matiere, o] of vus) { const m = new THREE.Mesh(o.geometry, matiere); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); }
  return g;
}
/** Demande d'avance ce que seule la répétition montrera. */
export function annoncerRaides({ scene, camera, rendu }) { rendu.demander(raidesDe(scene), camera, scene); }

/** Montre une image de la scène entière, même ce qui est caché, vide ou hors champ, puis remet tout en place. */
function toutMontrer({ scene, camera, renderer, ciel }) {
  const rendre = [], visiter = (o, cache) => {
    const v = o.visible;
    if (o.isLight) { if (cache && v) { o.visible = false; rendre.push(() => { o.visible = true; }); } } // une lampe de plus changerait tous les programmes
    else if (!v) { o.visible = true; rendre.push(() => { o.visible = false; }); }
    if (o.isMesh || o.isPoints || o.isLine) {
      const f = o.frustumCulled; o.frustumCulled = false; rendre.push(() => { o.frustumCulled = f; });
      if (o.isInstancedMesh && o.count === 0) { o.count = 1; rendre.push(() => { o.count = 0; }); }
    }
    for (const e of o.children) visiter(e, cache || !v);
  };
  visiter(scene, false);
  const raides = raidesDe(scene); raides.position.copy(camera.position); raides.scale.setScalar(0.001); scene.add(raides); rendre.push(() => scene.remove(raides));
  cadrage.actif = false; // rien n'est écarté du champ cette fois
  try { if (ciel?.lumiere) ciel.lumiere.shadow.needsUpdate = true; renderer.render(scene, camera); } finally { cadrage.actif = true; for (const f of rendre) f(); }
}

/** @param {object} ctx contexte du jeu ; avance(0..1) : progression */
export async function prechauffer(ctx, avance) {
  let porte = 0; const { scene, camera, renderer, joueur, rendu } = ctx, p = joueur?.position, avant = camera.position.clone(), quat = camera.quaternion.clone(), tete = new THREE.Vector3(), nettete = renderer.getPixelRatio();
  try {
    renderer.setPixelRatio(nettete * 0.3); // personne ne regarde : les programmes sont les mêmes sur une petite image
    // Le héros de près : son visage détaillé se construit quand la caméra approche, et se fond dans l'autre
    if (p) for (let i = -4; i < 16; i++) { // d'abord de loin : le corps de foule et le corps moyen ont leurs propres programmes
      const d = i < -2 ? 60 : i < 0 ? 22 : 4 * Math.pow(0.2, i / 15), a = joueur.angle; tete.set(p.x, p.y + 1.6, p.z);
      joueur.maj?.(0.05); camera.position.set(p.x + Math.sin(a) * d, p.y + 1.62, p.z + Math.cos(a) * d); camera.lookAt(tete); camera.updateMatrixWorld();
      let n = 0; joueur.groupe?.traverse((o) => { if (o.isMesh) n++; }); if (n !== porte && rendu) { porte = n; rendu.demander(joueur.groupe, camera, scene); await attendre(renderer); } // le visage de près vient d'arriver : ses matières ensemble, pas une à une
      renderer.render(scene, camera);
      if (i % 4 === 3) await avance?.(Math.max(0, i) / 32); else await souffler();
    }
    // Gros plan tout à fait en place : le corps sans sa tête de jeu est encore un autre programme
    if (p && joueur.humain?.grosPlan) {
      const h = joueur.humain; camera.position.set(p.x + Math.sin(joueur.angle) * 2.5, p.y + 1.62, p.z + Math.cos(joueur.angle) * 2.5); camera.lookAt(tete); camera.updateMatrixWorld(); joueur.maj?.(0.05);
      h.preparer?.(); h.grosPlan(true); if (rendu) { rendu.demander(joueur.groupe, camera, scene); await attendre(renderer); } renderer.render(scene, camera); h.grosPlan(null);
    }
    camera.position.copy(avant); camera.quaternion.copy(quat); camera.updateMatrixWorld();
    toutMontrer(ctx); await ecouler(renderer); await avance?.(0.8);
    // La qualité peut baisser d'elle-même : son lissage à elle doit être prêt aussi
    const n = rendu?.niveau; if (n > 1) { rendu.regler(1); renderer.render(scene, camera); rendu.regler(n); renderer.render(scene, camera); }
    await avance?.(0.9);
  } catch (e) { console.warn('Préchauffage :', e.message); }
  camera.position.copy(avant); camera.quaternion.copy(quat); camera.updateMatrixWorld(); renderer.setPixelRatio(nettete);
  // Ce que le monde utilise n'est à personne : Damas, en partant, jetait les corps et les poils de Tunis, refaits en bloquant plusieurs secondes
  scene.traverse((o) => { if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.userData.partage = true; });
  for (let i = 0; i < 2; i++) renderer.render(scene, camera); await ecouler(renderer); // les vraies cibles existent, rien n'est en retard
}
