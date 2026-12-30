/**
 * Qui entre dans la carte d'ombre du soleil. Redessinée une image sur deux, elle coûte autant que la ville elle-même : on en retire ce
 * dont personne ne peut voir l'ombre. Les objets gardent leurs réglages ; ils ne sont écartés que le temps de dessiner la carte.
 *
 *   trierOmbres(renderer, scene, camera, ctx)     une fois, après coeur/lanterne_lumiere.js ; le tri se refait deux fois par seconde
 *
 * Écartés : l'intérieur d'une mosquée quand on est loin de ses murs (ils suffisent), les corps et objets trop loin pour que leur ombre
 * tienne sur quelques pixels, les cheveux et la barbe au-delà de quelques pas (le corps et la coiffe font déjà l'ombre).
 * Ajoutés : au-delà de quelques pas, un habitant n'a plus son ombre à lui (personnages/ville/corps.js) et semblait flotter. Une silhouette
 * de soixante facettes la porte à sa place, en un seul appel pour toute la ville ; elle ne se voit jamais.
 */
import * as THREE from 'three';
import { SALLE } from '../monde/batiments/mosquee_plan.js';

/** [x0, x1, z0, z1] : murs extérieurs. Voir batiments/zitouna.js et mosquee_andalous.js. */
const ENCLOS = [[-47, 9.8, -31, 23], [86, 99, 14, 28]], ABORDS = 11;
const aRedessiner = (l) => l.shadow?.needsUpdate;
const CORPS = 74, POILS = 9, PETIT = 0.012; // mètres, mètres, rayon / distance

const LOIN = 74, FOULE = 260, COUR = 42;
const DROITS = [0, 1, 0, 0, 1, 0, 0, 1, 1, 1, 0]; // états d'un fidèle où il est debout (personnages/priere/flux.js)

/** Robe évasée, épaules, tête : ce qu'on lit d'une ombre à quinze mètres. */
function silhouette() {
  const R = [[0.02, 0.25, 0.19], [0.55, 0.2, 0.16], [1.0, 0.18, 0.13], [1.36, 0.24, 0.13], [1.46, 0.09, 0.08], [1.58, 0.11, 0.12], [1.74, 0.05, 0.06]], N = 6, p = [0, 0.02, 0], I = [];
  for (const [y, a, b] of R) for (let i = 0; i < N; i++) { const t = (i / N) * Math.PI * 2; p.push(Math.cos(t) * a, y, Math.sin(t) * b); }
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; I.push(0, 1 + i, 1 + j); for (let k = 0; k < R.length - 1; k++) { const a = 1 + k * N + i, b = 1 + k * N + j; I.push(a, a + N, b, b, a + N, b + N); } if (i > 1) { const h = 1 + (R.length - 1) * N; I.push(h, h + i, h + i - 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); return g;
}
/** Le lot des silhouettes : zéro exemplaire à l'écran, tous les habitants à mi-distance dans la carte d'ombre. */
function doublures(ctx, scene, camera) {
  const o = new THREE.InstancedMesh(silhouette(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), FOULE), T = o.instanceMatrix.array; let n = 0;
  o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.name = 'silhouettes d’ombre'; o.frustumCulled = false; o.matrixAutoUpdate = false; o.castShadow = true; o.count = 0;
  o.onBeforeShadow = () => { o.count = n; }; o.onAfterShadow = () => { o.count = 0; }; scene.add(o);
  function poser(g, bas, t) {
    const s = Math.sin(g.angle) * t, c = Math.cos(g.angle) * t, l = bas ? 1.5 : 1, k = n++ * 16;
    T[k] = c; T[k + 2] = -s; T[k + 5] = bas ? t * 0.62 : t; T[k + 8] = s * l; T[k + 10] = c * l; T[k + 12] = g.x; T[k + 13] = g.y; T[k + 14] = g.z; T[k + 15] = 1;
  }
  return () => {
    const gens = ctx.pnj?.foule?.gens ?? ctx.tunis?.gens?.gens, fideles = ctx.priere?.flux?.fideles, p = camera.position; n = 0;
    if (gens) for (let i = 0; i < gens.length && n < FOULE; i++) {
      const g = gens[i]; if (!g.etat) continue; const d = Math.hypot(g.x - p.x, g.z - p.z); if (!(d < LOIN) || !(g.y > -99) || g.corps?.ombre) continue;
      poser(g, g.assis, (g.modele?.taille ?? 1.7) / 1.74);
    }
    // Ceux de la mosquée n'ont jamais d'ombre à eux ; sous le toit de la salle, personne n'en a besoin
    if (fideles) for (let i = 0; i < fideles.length && n < FOULE; i++) {
      const g = fideles[i]; if (!g.visible || (g.x > SALLE.x0 && g.x < SALLE.x1 && g.z > SALLE.z0 && g.z < SALLE.z1)) continue;
      if (Math.hypot(g.x - p.x, g.z - p.z) < COUR && g.y > -99) poser(g, !DROITS[g.etat], g.enfant ? 0.72 : 0.97);
    }
    if (n) { o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.addUpdateRange(0, n * 16); o.instanceMatrix.needsUpdate = true; }
  };
}

export function trierOmbres(renderer, scene, camera, ctx) {
  const doubler = doublures(ctx, scene, camera);
  const ombres = renderer.shadowMap, base = ombres.render, ecartes = [], etats = [], C = new THREE.Vector3(); let quand = -1e9, loinDesMurs = false;
  const dedans = (p) => { for (const e of ENCLOS) if (p.x > e[0] - ABORDS && p.x < e[1] + ABORDS && p.z > e[2] - ABORDS && p.z < e[3] + ABORDS) return true; return false; };
  /** Parcourt ce qui est visible ; `clos` : intérieur de mosquée vu de loin. */
  function juger(o, clos, p) {
    if (!o.visible) return; clos ||= loinDesMurs && o.name === 'interieurs-mosquees';
    if (o.isMesh && o.castShadow) {
      let non = clos;
      if (!non && !o.isInstancedMesh) {
        const s = o.boundingSphere ?? o.geometry.boundingSphere;
        if (o.isSkinnedMesh) { C.setFromMatrixPosition(o.matrixWorld); non = C.distanceTo(p) > (/poil|brin|meche/.test(o.material.name ?? '') ? POILS : CORPS); }
        else if (s && s.radius > 0 && s.radius < 1.2) { C.copy(s.center).applyMatrix4(o.matrixWorld); non = s.radius * o.matrixWorld.getMaxScaleOnAxis() < PETIT * C.distanceTo(p); }
      }
      if (non) ecartes.push(o);
    }
    const l = o.children; for (let i = 0; i < l.length; i++) juger(l[i], clos, p);
  }
  ombres.render = function (lumieres, s, cam) {
    if (s !== scene) return base.call(ombres, lumieres, s, cam);
    const t = performance.now(); if (t - quand > 500) { quand = t; ecartes.length = 0; const p = camera.position, l = scene.children; loinDesMurs = !dedans(p); for (let i = 0; i < l.length; i++) juger(l[i], false, p); etats.length = ecartes.length; }
    if (lumieres.some(aRedessiner)) doubler();
    for (let i = 0; i < ecartes.length; i++) { etats[i] = ecartes[i].castShadow; ecartes[i].castShadow = false; }
    try { base.call(ombres, lumieres, s, cam); } finally { for (let i = 0; i < ecartes.length; i++) ecartes[i].castShadow = etats[i]; }
  };
  return { ecartes, refaire() { quand = -1e9; } };
}
