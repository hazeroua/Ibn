/**
 * Caméra à la troisième personne : amortie, plus large à cheval, léger recul en vitesse,
 * ne traverse ni murs ni terrain. `prendre()` la confie à une cinématique.
 */
import * as THREE from 'three';
import { amortir, amortirAngle, borner, lisse, ecartAngle } from './hasard.js';

export function creerCamera(ctx) {
  const { camera } = ctx;
  const cible = new THREE.Vector3(), pivot = new THREE.Vector3(), dir = new THREE.Vector3(), tir = new THREE.Vector3();
  const droite = new THREE.Vector3(), tmp = new THREE.Vector3();
  let lacet = 0, tangage = 0.16, lacetV = 0, tangageV = 0.16; // valeurs affichées et voulues
  let distance = 4.6, libre = 4.6, fov = 60, epaule = 0.35, inactif = 0, prise = false, secousse = 0, temps = 0;
  let reprise = 0, abaisse = 0;
  const repriseP = new THREE.Vector3(), repriseQ = new THREE.Quaternion();
  const q = new THREE.Quaternion();

  function placer(dt, sec) {
    const j = ctx.joueur, e = ctx.entrees;
    if (!j) return;
    const v = Math.hypot(j.vitesse.x, j.vitesse.z), cheval = j.aCheval;

    lacetV -= e.regardX; tangageV = borner(tangageV + e.regardY, -0.75, 1.25);
    inactif = e.regardX || e.regardY ? 0 : inactif + dt;
    // Au galop, la caméra se replace doucement derrière la course
    if (inactif > 1.1 && v > 3 && !e.observer) {
      const ecart = ecartAngle(lacetV, j.angle);
      if (Math.abs(ecart) < 2.4) lacetV += ecart * (1 - Math.exp(-dt * (cheval ? 1.1 : 0.45) * lisse(1.1, 2.6, inactif) * Math.min(1, v / 7)));
      if (cheval) tangageV = amortir(tangageV, 0.13, 0.5 * lisse(1.5, 3, inactif), dt);
    }
    const doux = sec ? 1e6 : 24;
    lacet = amortirAngle(lacet, lacetV, doux, dt);
    tangage = amortir(tangage, tangageV, doux, dt);

    // Pivot : au-dessus des épaules, amorti surtout verticalement (marches, foulées)
    const h = cheval ? 2.2 : 1.52;
    tmp.set(j.position.x, j.position.y + h, j.position.z);
    if (sec || pivot.distanceToSquared(tmp) > 100) pivot.copy(tmp);
    pivot.x = amortir(pivot.x, tmp.x, 18, dt); pivot.z = amortir(pivot.z, tmp.z, 18, dt);
    pivot.y = amortir(pivot.y, tmp.y, 9, dt);

    const observe = e.observer;
    const vise = observe ? (cheval ? 3.2 : 1.9) : cheval ? 7.5 - lisse(4, 14, v) * 0.5 : 3.9 + lisse(2.6, 6.5, v) * 0.9;
    distance = amortir(distance, vise, observe ? 7 : 2.6, dt);
    const large = observe ? 34 : cheval ? 58 + lisse(4, 14, v) * 9 : 59 + lisse(3, 6.5, v) * 4;
    fov = amortir(fov, large, observe ? 6 : 2.8, dt);
    epaule = amortir(epaule, observe ? 0.6 : cheval ? 0.2 : 0.42, 4, dt);

    dir.set(-Math.sin(lacet) * Math.cos(tangage), Math.sin(tangage), -Math.cos(lacet) * Math.cos(tangage));
    droite.set(-Math.cos(lacet), 0, Math.sin(lacet));
    cible.copy(pivot);
    const decal = Math.min(epaule, Math.max(0, ctx.collisions.rayon(pivot, droite, epaule + 0.3) - 0.3));
    cible.addScaledVector(droite, decal);

    // Cinq rayons : centre et coins du plan proche, pour ne jamais couper un mur
    let d = distance;
    for (let i = 0; i < 5; i++) {
      tir.copy(cible);
      if (i) { tir.addScaledVector(droite, i & 1 ? 0.22 : -0.22); tir.y += i > 2 ? 0.16 : -0.16; }
      d = Math.min(d, ctx.collisions.rayon(tir, dir, distance + 0.3) - 0.28);
    }
    d = Math.max(0.55, d);
    libre = d < libre ? amortir(libre, d, sec ? 1e6 : 34, dt) : amortir(libre, d, sec ? 1e6 : 3.2, dt);
    camera.position.copy(cible).addScaledVector(dir, libre);
    // Sous un auvent ou un parasol, la vue reste dessous : une toile frôlée remplirait l'image
    const toile = ctx.plafondToile ? ctx.plafondToile(camera.position.x, camera.position.z, cible.y + 0.1) - 0.42 : Infinity;
    const trop = Math.max(0, camera.position.y - Math.max(toile, cible.y));
    abaisse = amortir(abaisse, trop, sec ? 1e6 : trop > abaisse ? 12 : 3.5, dt);
    camera.position.y -= abaisse;
    const solC = ctx.terrain.hauteur(camera.position.x, camera.position.z) + 0.35;
    if (camera.position.y < solC) camera.position.y = solC;

    // Collée au mur, la vue passe dans le héros : son corps s’efface déjà (corps/matiere.js), sa tête et sa coiffe doivent le suivre
    if (j.groupe) j.groupe.visible = cheval || Math.hypot(camera.position.x - j.position.x, camera.position.z - j.position.z, Math.max(0, camera.position.y - j.position.y - 1.75)) > 0.92;

    // Souffle de la course : très léger
    temps += dt;
    const f = lisse(5, 14, v) * (cheval ? 0.022 : 0.012) + secousse;
    secousse = amortir(secousse, 0, 7, dt);
    camera.position.y += Math.sin(temps * 13) * f;
    camera.position.addScaledVector(droite, Math.sin(temps * 6.5) * f * 0.7);

    tmp.copy(cible).addScaledVector(dir, -6);
    camera.up.set(0, 1, 0);
    camera.lookAt(tmp);
    if (reprise > 0) {
      reprise = Math.max(0, reprise - dt / 0.9);
      const t = reprise * reprise * (3 - 2 * reprise);
      q.copy(camera.quaternion);
      camera.position.lerp(repriseP, t);
      camera.quaternion.slerpQuaternions(q, repriseQ, t);
    }
    if (Math.abs(camera.fov - fov) > 0.02) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }

  return {
    cible,
    get lacet() { return lacet; },
    get tangage() { return tangage; },
    get prise() { return prise; },
    /** Une cinématique pilote désormais ctx.camera. */
    prendre() { prise = true; if (ctx.joueur?.groupe) ctx.joueur.groupe.visible = true; },
    /** Rend la caméra au jeu ; fondu de position sur 0,9 s si `doux`. */
    reprendre(doux = false) {
      if (prise && doux) { reprise = 1; repriseP.copy(camera.position); repriseQ.copy(camera.quaternion); }
      prise = false;
      placer(1 / 60, true);
    },
    /** Oriente la vue : angle horizontal regardé et plongée, en radians. */
    orienter(angle, plongee = 0.16) { lacet = lacetV = angle; tangage = tangageV = plongee; inactif = 0; if (!prise) placer(1 / 60, true); },
    secouer(force = 0.06) { secousse = Math.max(secousse, force); },
    maj(dt) { if (!prise) placer(dt, false); },
  };
}
