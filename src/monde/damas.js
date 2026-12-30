/**
 * Décor du prologue : Damas, janvier 1401, la nuit. Scène séparée du monde de Tunis, autonome.
 *
 * creerDamas() → { scene, groupe, ancres, feux, lampes, sol(x, z), soldats, corde, ciel, neige, maj(dt), liberer() }
 *   groupe   tout le décor, ciel, feux et neige compris, posé à l'origine, SANS lumières ni corde
 *   scene    scène complète prête à rendre : `groupe`, brume, corde, lune, lampes. Ses réglages d'image
 *            (ambiance, air, mise au point, reflets) sont dans `scene.userData`, lus par src/coeur/rendu.js
 *   feux     les foyers du chemin [{ x, y, z }] · lampes : la réserve de src/coeur/lampes.js
 *   sol      hauteur du sol ; vaut exactement 0 sur tout le trajet et dans la tente
 *   soldats  figurants du camp et haie devant la tente (InstancedMesh) : `soldats.visible = false` pour les retirer
 *
 * Repère : le rempart court selon x, sa face extérieure est en z = 2, la plaine s'étend vers +z. La tente a son
 * centre en z = 152,6 et 12 m de rayon ; les ancres se comptent depuis ZT = 150.
 * Ancres { x, y, z, angle } (angle 0 = regard vers +z) :
 *   rempart_haut, corde_haut, corde_bas, chemin[9], tente_entree, tente_seuil, tamerlan (`siege` : hauteur d'assise au-dessus de y),
 *   ibn_tente, rachid_ombre, rachid_lumiere, echiquier (dessus du plateau), feux[7]
 *   cameras.{ rempart, plaine, mur, corde, contrebas, chemin, arrivee, tente, tamerlan, ibn, rachid, echiquier } : { position, cible, fov }
 *   plans.{ A, B, C, D } : les quatre plans de référence du banc d'essai, même forme, avec `flou` (réglage de profondeur)
 * L'éclairage passe seul de la nuit à la tente selon la position de la caméra qui rend la scène.
 */
import * as THREE from 'three';
import '../coeur/brume.js'; // les matières des personnages lisent ses réglages : sans lui, le banc d'image ne compile pas
import { creerHasard } from '../coeur/hasard.js';
import { creerMatiere, MATIERES } from '../coeur/matieres.js';
import { creerLampes } from '../coeur/lampes.js';
import { creerFeux } from '../coeur/rendu/flammes.js';
import { Mailleur } from './damas/mailleur.js';
import { Tapis } from './damas/tapis.js';
import { Fourrures } from './damas/fourrure.js';
import { COURONNE, R, SOMMET, structure } from './damas/tente.js';
import { FEUX, mobilier, sol as tapisDuSol } from './damas/mobilier.js';
import { creerCiel, creerNeige, creerRai } from './damas/ciel.js';
import { Etabli } from './decors/etabli.js';
import { Traces } from './decors/traces.js';
import { OBJETS } from './decors/catalogue.js';
import { creerDecors } from './decors/pose.js';
import { OBJETS_TENTE, SCENES, TAPIS, hauteurs } from './damas/quartier.js';
import { ENTASSEMENT, GENS, TAPIS_JETES, cloisons, flammes } from './damas/campement.js';
import { creerMontagnes } from './damas/montagnes.js';
import { ABRIS } from './damas/campement_dehors.js';
import { creerBivouac } from './damas/bivouac.js';
import { SOL_TENTE, solDuCamp } from './damas/sol_camp.js';
import { creerHumain } from '../personnages/humain.js';
import { FEUX_CHEMIN, H_CHEMIN, camp, engins, halos, merlons, plaine, rempart, semerFeux, sol, ville } from './damas/dehors.js';

Object.assign(OBJETS, OBJETS_TENTE);
const PI = Math.PI, ZT = 150, ZC = 152.6, BRUME = 0x0c1119;
const p = (x, y, z, angle = 0, plus) => ({ x, y, z, angle, ...plus }), v = (x, y, z) => new THREE.Vector3(x, y, z), cam = (position, cible, fov, flou = null) => ({ position: v(...position), cible: v(...cible), fov, flou });

const creerAncres = () => ({
  rempart_haut: p(0, H_CHEMIN, 0.5), corde_haut: p(0, H_CHEMIN + 3, 3.1), corde_bas: p(0, 0, 3.1, 0),
  chemin: [[0, 3.6], [1.4, 14], [-1.6, 30], [-1, 48], [1.8, 66], [1.2, 86], [-1.6, 106], [-0.4, 124], [0, 137]].map(([x, z], i, t) => { const s = t[Math.min(i + 1, t.length - 1)], q = t[Math.min(i, t.length - 2)]; return p(x, 0, z, Math.atan2(s[0] - q[0], s[1] - q[1])); }),
  tente_entree: p(0, 0, ZT - 12), tente_seuil: p(0, 0, ZT - 8), tamerlan: p(0, 0.34, ZT + 5.4, PI, { siege: 0.31 }), ibn_tente: p(0, 0.13, ZT + 0.9, 0),
  rachid_ombre: p(-5.7, 0, ZT + 4.5, 2.2), rachid_lumiere: p(-2.6, 0.05, ZT + 2, 2), echiquier: p(0, 0.76, ZT + 3.75),
  feux: FEUX_CHEMIN.map(([x, z]) => p(x, 0, z)),
  cameras: {
    rempart: cam([-9, 17.5, -4.5], [6, 11, 60], 50), plaine: cam([0, 30, -14], [0, 2, 120], 55), mur: cam([15, 2.4, 34], [-6, 15, -10], 52), corde: cam([5.4, 10.4, 8.4], [0, 9.6, 3], 42), contrebas: cam([2.2, 0.7, 9.5], [0, 9.5, 2.4], 55),
    chemin: cam([3.4, 1.7, 32], [-1.6, 1.5, 60], 48), arrivee: cam([-3.4, 1.5, 120], [0, 3.4, ZT], 46), tente: cam([0, 2.1, ZT - 6.4], [0, 1.3, ZT + 5], 50),
    tamerlan: cam([0.9, 1.5, ZT + 1.5], [0, 1.25, ZT + 5.4], 36), ibn: cam([-0.9, 1.6, ZT + 4.6], [0, 1.3, ZT + 0.9], 38), rachid: cam([1.8, 1.6, ZT + 1], [-5, 1.5, ZT + 4], 40), echiquier: cam([0.75, 1.5, ZT + 2.75], [0, 0.78, ZT + 3.8], 34),
  },
  plans: {
    A: cam([-0.62, 1.5, ZT - 9.15], [-0.25, 1.42, ZT + 5], 36, { foyer: 0, ouverture: 5.6 }), B: cam([-0.24, 0.81, ZT + 2.92], [-0.02, 1.17, ZT + 5.3], 28, { foyer: 2.33, ouverture: 2.8 }),
    C: cam([0.36, 0.84, ZT + 2.3], [-0.06, 0.84, ZT + 0.9], 25, { foyer: 1.32, ouverture: 2.8 }), D: cam([-1.5, 1.3, ZT - 0.1], [-2.58, 1.37, ZT + 2], 29, { foyer: 2.3, ouverture: 2.8 }),
  },
});

const maille = (M, ombre = false, options = {}) => { const o = new THREE.Mesh(M.geometrie(), creerMatiere({ uv: true, side: THREE.DoubleSide, ...options })); o.castShadow = ombre; o.receiveShadow = true; return o; };

/** Tout d'un bloc : bancs d'essai. */
export function creerDamas() { const e = construireDamas(); let r; do r = e.next(); while (!r.done); return r.value; }
/** Le même, par étapes : les films rendent la main entre deux, sinon la page s'arrête plusieurs secondes (recit/scenes/decor.js). */
export function* construireDamas() {
  const scene = new THREE.Scene(), groupe = new THREE.Group(), r = creerHasard(1401), ancres = creerAncres(), oeil = v(0, 0, 0);
  groupe.name = 'damas'; scene.name = 'Damas, 1401'; scene.background = new THREE.Color(BRUME); scene.fog = new THREE.FogExp2(BRUME, 0.0052); scene.add(groupe);
  const dehors = new THREE.Group(), dedans = new THREE.Group(); groupe.add(dehors, dedans);

  // Les sources : la réserve éclaire tour à tour le chemin et la tente
  const lampes = creerLampes(scene, { nombre: 7, ombres: 2, taille: 512 }), temps = lampes.temps;
  for (const [x, z] of FEUX_CHEMIN) lampes.ajouter({ type: 'feu', x, y: 0.12, z, taille: 0.95, zone: 'dehors' });
  const local = ({ x, y, z }, o) => lampes.ajouter({ x, y, z: ZT + z, zone: 'dedans', ...o });
  local(FEUX.brasero, { type: 'brasero', charbons: FEUX.brasero.rayon, taille: 0.8, majeure: true }); local(FEUX.lampe, { type: 'huile', majeure: true }); local(FEUX.fond, { type: 'huile' }); local({ x: -4.26, y: 0.375, z: -1.04 }, { type: 'huile', force: 4, portee: 8 });
  for (const f of flammes(ENTASSEMENT)) local(f, { type: 'huile', force: f.force, portee: 7.5, taille: f.force ? 1.15 : 0.9 }); // les petites lumières : chacune son îlot
  lampes.sceller(); groupe.add(lampes.groupe); yield;

  // Dehors
  const feux = semerFeux(ZT, r), pierre = new Mailleur(), loin = new Mailleur(); rempart(pierre, r); yield; ville(loin, r); engins(loin, ZT); yield;
  const terre = maille(plaine(feux, { z: ZC, r: R }, r)); yield; const armee = camp(feux, ZT, r, ABRIS); yield; const mur = maille(pierre, true), corde = creerCorde(ancres); terre.name = 'neige au sol';
  yield; const cite = new THREE.Group(); cite.add(maille(loin), merlons()); yield; dehors.add(mur, cite, creerMontagnes(sol), armee.groupe, halos(feux, temps), creerFeux(feux.filter((f) => !f.chemin && f.z < 240), temps, { particules: false })); groupe.add(terre); scene.add(corde);

  yield; const tasse = solDuCamp({ z: ZC, r: R }); terre.add(tasse.objet); yield;
  const bivouac = yield* creerBivouac(tasse.hauteur); dehors.add(bivouac.groupe); yield;

  // La tente
  const S = new Mailleur(), coque = new Mailleur(), objets = new Mailleur(), T = new Tapis(), F = new Fourrures();
  S.poser(0, 0, ZC); coque.poser(0, 0, ZC); objets.poser(0, 0, ZT); T.M.poser(0, 0, ZT); F.M.poser(0, 0, ZT);
  structure(S, coque, r); yield; mobilier(objets, F, r); yield; tapisDuSol(T); for (const t of [...TAPIS, ...TAPIS_JETES]) T.poser(...t);
  S.matiere(MATIERES.laine).nappe(48, 10, (u, w) => { const a = u * PI * 2, q = w * (R + 0.1); return [Math.cos(a) * q, 0.004 + 0.01 * Math.sin(q * 3 + a * 5) * w, Math.sin(a) * q]; }, 0x2a221c, { uv: (u, w) => [Math.cos(u * PI * 2) * w * R, Math.sin(u * PI * 2) * w * R] });
  yield; const toile = maille(coque, true); const dessus = T.maille(); yield; const murs = maille(S), peaux = F.maille(), /* caché quand on est loin dehors */ monde = new THREE.Group(); dedans.add(murs, maille(objets, true), dessus, peaux, monde); dehors.add(toile);
  dessus.renderOrder = 1; murs.renderOrder = 2; terre.renderOrder = toile.renderOrder = 3; // le plus proche d'abord

  // Ce qui encombre, ce qui pend, ceux qui attendent
  const scenes = [...SCENES, ...ENTASSEMENT, SOL_TENTE]; for (const s of scenes) s.ombre ??= false; const butin = creerDecors(scenes, { graine: 1401, portees: [3.6, 60, 90], avance: true, differe: true }), quartier = butin.groupe, vu = v(0, 0, 0), haut2 = new Etabli({ finesse: 1, graine: 77 }), taches = new Traces(undefined, 9); yield; yield* butin.parEtapes(); haut2.salir(0.2, 0.25); hauteurs(haut2, taches); haut2.salir(0.1, 0.12); cloisons(haut2); quartier.add(haut2.maille({ ombre: true, nom: 'ce qui pend' }), taches.maille()); quartier.position.z = ZT; monde.add(quartier);
  const gens = []; for (const [i, g] of GENS.entries()) { yield; const h = creerHumain({ detail: 1, ...g.options }); h.groupe.position.set(g.x, 0, ZT + g.z); h.groupe.rotation.y = g.a; h.groupe.traverse((o) => { if (o.isMesh) { o.castShadow = !!g.ombre; o.receiveShadow = true; } }); monde.add(h.groupe); h.regarder(v(g.vers[0], g.vers[1], ZT + g.vers[2])); if (g.geste) h.geste(g.geste, { boucle: true }); const etat = { vitesse: 0, auSol: true, vy: 0, assis: g.assis ?? false, monte: false, tourne: 0 }; for (let k = 0; k < 40; k++) h.maj(1 / 20, etat); gens.push({ h, etat, lent: g.lent ?? 1, age: i * 0.006 }); } yield;

  // Ciel, neige, rai de lune
  const devant = v(0, 0, 1), ici = v(0, 0, 0), ciel = creerCiel(oeil, devant), neige = creerNeige(temps, { x: 0, z: ZC }, R), haut = v(0, SOMMET, ZC), bas = v(-1.9, 0, ZT - 1.6), flocons = creerRai(temps, haut, bas, COURONNE * 0.85, 1.3); groupe.add(ciel, neige); dedans.add(flocons);
  const ambiante = new THREE.HemisphereLight(0x5f7699, 0x2b2a30, 0.2), lune = new THREE.DirectionalLight(0x9db6de, 0.55); lune.castShadow = true; lune.shadow.autoUpdate = false; lune.shadow.mapSize.set(2048, 2048); lune.shadow.bias = -0.0004; lune.shadow.normalBias = 0.05; lune.shadow.radius = 2.5;
  Object.assign(lune.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 220 }); scene.add(ambiante, lune, lune.target);
  const puits = new THREE.SpotLight(0x9fb8e4, 0, 0, 0.2, 0.7, 0); puits.position.copy(haut).addScaledVector(v(0, 0, 0).subVectors(haut, bas).normalize(), 3); puits.target.position.copy(bas); scene.add(puits, puits.target);

  const porte = { position: v(FEUX.brasero.x * 0.3, 1.2, ZT - 3), couleur: new THREE.Color(1, 0.55, 0.26), force: 0, portee: 7 }; // vue du dehors, la tente luit par son entrée
  const air = { densite: 0, lampes: [...lampes.air.slice(0, 3), porte], rais: [{ haut, bas, rayonHaut: COURONNE, rayonBas: 1.5, couleur: new THREE.Color(0.32, 0.42, 0.6), visible: true }] };
  const sonde = { position: v(0.3, 1.5, ZT + 2.6), version: 'nuit', force: 1, portee: 60, cacher: [flocons, neige, ...gens.map((g) => g.h.groupe)] };
  Object.assign(scene.userData, { ambiance: 'nuit', ambianceFondu: 0, air, sonde });

  let sousTente = null, age = 0, franc = 0, tour = 0; const ombres = [lune]; scene.traverse((o) => { if (o.isPointLight && o.castShadow) ombres.push(o); }); const dues = ombres.map(() => false);
  /** Redessiner une ombre coûte plus que l'image elle-même : une seule à la fois, chacune son tour. À la bascule, toutes d'un coup, une fois. */
  function etalerOmbres() {
    if (franc > 0) { franc--; return; }
    const n = ombres.length; let servie = false;
    for (let i = 0; i < n; i++) if (ombres[i].shadow.needsUpdate) { dues[i] = true; ombres[i].shadow.needsUpdate = false; }
    for (let k = 1; k <= n && !servie; k++) { const i = (tour + k) % n; if (dues[i]) { dues[i] = false; ombres[i].shadow.needsUpdate = true; tour = i; servie = true; } }
  }
  /** Bascule franche entre la nuit et la tente : elle tombe toujours sur une coupe. */
  function basculer(oui) {
    sousTente = oui; franc = 1; lune.shadow.needsUpdate = true; lampes.zone = oui ? 'dedans' : 'dehors'; const c = lune.shadow.camera, d = oui ? 9 : 42;
    c.left = c.bottom = -d; c.right = c.top = d; c.far = oui ? 60 : 220; c.updateProjectionMatrix();
    ambiante.intensity = oui ? 3 : 0.55; puits.intensity = oui ? 0.8 : 0; lune.intensity = oui ? 1.1 : 0.85;
    if (oui) { lune.target.position.set(0.2, 1.1, ZT - 0.5); lune.position.set(2.6, 6.4, ZT - 28); }
    scene.fog.density = oui ? 0.014 : 0.0052; scene.fog.color.set(oui ? 0x1a2434 : BRUME); // vu du feu, le dehors n'est qu'une lueur bleue
    armee.soldats.castShadow = !oui; mur.visible = cite.visible = bivouac.groupe.visible = armee.lointain.visible = armee.soldatsLoin.visible = !oui; // depuis la tente, l'entrée ne laisse voir que le chemin
    air.densite = oui ? 0.028 : 0.03; air.rais[0].visible = oui; porte.force = oui ? 0 : 38; flocons.visible = oui; neige.visible = !oui;
    Object.assign(scene.userData, { ambiance: oui ? 'tente' : 'nuit' }); sonde.version = oui ? 'tente' : 'nuit'; sonde.position.set(oui ? 0.3 : 0, oui ? 1.5 : 3, oui ? ZT + 2.6 : 90); sonde.force = oui ? 0.55 : 0.5;
  }
  function eclairer() {
    const oui = Math.hypot(oeil.x, oeil.z - ZC) < (Math.abs(oeil.x) < 1.2 && oeil.z < ZC ? R + 0.9 : R - 0.2) && oeil.y < SOMMET; // le seuil appartient déjà à la tente
    if (oui !== sousTente) basculer(oui);
    const loin = Math.hypot(oeil.x, oeil.z - ZT + 10); monde.visible = peaux.visible = oui || loin < 16; dedans.visible = oui || loin < 45; // de loin, la toile cache tout : inutile de dessiner l'intérieur
    if (!oui) { porte.force = 38 * Math.min(1, Math.max(0, loin - 3) / 14); const cx = Math.round(oeil.x / 6) * 6, cz = Math.round((oeil.z + 14) / 6) * 6; lune.target.position.set(cx, 0, cz); lune.position.set(cx + 52, 78, cz + 58); }
  }
  /** `position` : à donner après une coupe, sinon la caméra de l'image précédente sert de repère. */
  function maj(dt, position) { if (position) oeil.copy(position); eclairer(); if ((age += dt) >= 0.065) { age = 0; lune.shadow.needsUpdate = true; } lampes.maj(dt, sousTente ? ici.copy(oeil).addScaledVector(devant, 3.6) : oeil); etalerOmbres(); if (!sousTente) bivouac.maj(dt, oeil, !!position); if (sousTente) butin.maj(vu.set(oeil.x, oeil.y, oeil.z - ZT), true); if (sousTente) for (const g of gens) if ((g.age += dt) > 0.07) { g.h.maj(g.age * g.lent, g.etat); g.age = 0; } corde.rotation.z = Math.sin(temps.value * 0.9) * 0.006; }
  // Le rempart ne reçoit l'ombre d'aucun feu lointain : inutile de l'y dessiner six fois
  mur.onBeforeShadow = (_, __, ___, oeilLampe) => { if (oeilLampe.isPerspectiveCamera && oeilLampe.matrixWorld.elements[14] > 32) mur.geometry.setDrawRange(0, 0); }; mur.onAfterShadow = () => mur.geometry.setDrawRange(0, Infinity);
  maj(0);
  /** Reflets de la nuit et de la tente, faits d'avance : l'entrée sous la tente ne retient plus l'image. */
  scene.userData.prevoir = (faire) => { const garde = oeil.clone(), etat = sousTente; for (const oui of [!etat, etat]) { if (oui) oeil.set(0.2, 1.5, ZC); else if (etat) oeil.set(0, 1.6, 90); else oeil.copy(garde); eclairer(); for (let i = 0; i < 12; i++) lampes.maj(0.06, oeil); faire(); } oeil.copy(garde); eclairer(); };
  return {
    scene, groupe, ancres, gens, bivouac, feux: ancres.feux, lampes, sol, soldats: armee.soldats, neige, ciel, corde, maj,
    liberer() { lampes.liberer(); corde.geometry.dispose(); groupe.traverse((o) => { o.geometry?.dispose(); if (o.material && !o.material.userData.partage) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); }); lune.shadow.map?.dispose(); scene.clear(); },
  };
}

/** Corde qui pend de la potence jusqu'au sol, torsadée, nouée. L'origine est au point d'accroche. */
function creerCorde(ancres) {
  const h = ancres.corde_haut.y, M = new Mailleur().matiere(MATIERES.cuir), pts = []; for (let i = 0; i <= 60; i++) pts.push([Math.sin(i * 0.7) * 0.008, (-h * i) / 60, Math.cos(i * 0.9) * 0.008, 0.027]);
  M.tube(pts, 9, 0x8a7350, { corde: 7, sub: 4 }); for (const y of [-2.6, -5.2, -7.8, -10.4, -13]) M.tour(0, y - 0.06, 0, [[0.02, 0], [0.055, 0.025], [0.06, 0.06], [0.05, 0.1], [0.02, 0.12]], 14, 0x7d6746, { sub: 2, relief: (a, t) => 1 + 0.1 * Math.sin(a * 3 + t * 9) });
  const o = maille(M, true); o.name = 'corde'; o.position.set(ancres.corde_haut.x, h, ancres.corde_haut.z); return o;
}
