/**
 * L'armée du sultan : des milliers de cavaliers qui avancent vers Tunis, pour très peu de triangles.
 * Au premier rang, de vrais chevaux et de vrais hommes. Derrière, leur image : on photographie quelques
 * cavaliers au montage, et chaque homme de la masse est un panneau de deux triangles qui fait face à la caméra.
 * La poussière et le contre-jour font le reste.
 */
import * as THREE from 'three';
import { creerHasard } from '../../coeur/hasard.js';
import { attendre, demander } from '../../coeur/programmes.js';
import { creerCheval } from '../../personnages/cheval.js';
import { creerHumain } from '../../personnages/humain.js';
import { poussiere } from './outils.js';

/** Trajet parcouru pendant la scène, en mètres vers l'est, et allure en mètres par seconde. */
const TRAJET = 120, PAS = 2;
/** Planche de photographies : quatre cavaliers, deux temps du pas. */
const COLS = 4, LIGNES = 2, COTE = 256, LARGEUR = 3.5, HAUTEUR = 3.9;
const ROBES = ['bai', 'gris', 'noir', 'alezan'];

const bete = (i) => creerCheval({ robe: ROBES[i % 4], graine: 20 + i, detail: 1 }), soldat = (i) => creerHumain({ tenue: 'soldat', graine: 200 + i, detail: 1 });
/** Un vrai cavalier : cheval au pas et soldat en selle. */
export const monter = (i) => enSelle(bete(i), soldat(i));
/** Rend la main au jeu : l'attente reste vivante sous le noir. */
const souffle = () => new Promise((ok) => setTimeout(ok, 0));
/** Le même, en rendant la main entre la bête et l'homme. */
async function monterDoucement(i) { await souffle(); const c = bete(i); await souffle(); const h = soldat(i); await souffle(); return enSelle(c, h); }
/** Met un homme sur une bête ; `maj(dt, allure)` les fait vivre ensemble. */
export function enSelle(c, h) {
  const groupe = new THREE.Group(); groupe.add(c.groupe, h.groupe);
  const etatC = { vitesse: PAS, tourne: 0, auSol: true, vy: 0 }, etatH = { vitesse: PAS, auSol: true, vy: 0, assis: false, monte: c.cavalier ?? true, tourne: 0 }, p = new THREE.Vector3(), q = new THREE.Quaternion(), qg = new THREE.Quaternion();
  return {
    groupe, x: 0, dz: 0,
    maj(dt, allure = PAS) {
      etatC.vitesse = etatH.vitesse = allure; c.maj(dt, etatC); groupe.updateWorldMatrix(true, true); c.selle.getWorldPosition(p); c.selle.getWorldQuaternion(q); groupe.worldToLocal(p); groupe.getWorldQuaternion(qg).invert();
      h.groupe.position.copy(p); h.groupe.quaternion.copy(qg.multiply(q)); h.maj(dt, etatH);
    },
    liberer() { h.liberer?.(); c.liberer?.(); groupe.removeFromParent(); },
  };
}

/** Photographie quatre cavaliers, de face ou presque, sur fond transparent. Le jeu dessine entre deux : on lui rend ses réglages à chaque pause. */
async function photographier(renderer) {
  const cible = new THREE.WebGLRenderTarget(COLS * COTE, LIGNES * COTE, { type: THREE.HalfFloatType, samples: 4 });
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-LARGEUR / 2, LARGEUR / 2, HAUTEUR, 0, 0.1, 30);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9a8a78, 2.6)); cam.position.set(0, 0, 12);
  const avant = { couleur: new THREE.Color() };
  const prendre = () => {
    avant.cible = renderer.getRenderTarget(); renderer.getClearColor(avant.couleur); avant.alpha = renderer.getClearAlpha(); avant.auto = renderer.autoClear; avant.ombres = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false; renderer.autoClear = false; renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(cible);
  };
  const rendre = () => { renderer.setRenderTarget(avant.cible); renderer.setClearColor(avant.couleur, avant.alpha); renderer.autoClear = avant.auto; renderer.shadowMap.autoUpdate = avant.ombres; };
  /** Un travail sur le rendu, sans pause dedans : même s'il échoue, le jeu retrouve ses réglages. */
  const avec = (fn) => { prendre(); try { return fn(); } finally { rendre(); } };
  avec(() => renderer.clear());
  for (let i = 0; i < COLS; i++) {
    const v = await monterDoucement(i);
    try {
      v.groupe.rotation.y = 0.32 - i * 0.2; scene.add(v.groupe); for (let k = 0; k < 40; k++) v.maj(1 / 30);
      // Les programmes d'abord, sans bloquer : dessiner sans eux figerait la page
      avec(() => demander(renderer, scene, cam)); await attendre(renderer, null, 6000);
      for (let j = 0; j < LIGNES; j++) {
        avec(() => { cible.viewport.set(i * COTE, j * COTE, COTE, COTE); cible.scissor.copy(cible.viewport); cible.scissorTest = true; renderer.setRenderTarget(cible); renderer.render(scene, cam); });
        for (let k = 0; k < 13; k++) v.maj(1 / 30); await souffle();
      }
    } finally { v.liberer(); }
  }
  return cible;
}

const uniformes = { uT: { value: 0 }, uAv: { value: 0 } };
/** Hauteur du sol, relevée en quatre points du trajet de chaque cavalier. */
const SOL = 'float solA(float u) { u = clamp(u, 0.0, 1.0) * 3.0; return u < 1.0 ? mix(hauteurs.x, hauteurs.y, u) : u < 2.0 ? mix(hauteurs.y, hauteurs.z, u - 1.0) : mix(hauteurs.z, hauteurs.w, u - 2.0); }';

/** Matière des panneaux : ils tournent autour de leur axe, et changent d'image au rythme du pas. */
function matiereCavaliers(image) {
  const m = new THREE.MeshLambertMaterial({ map: image, alphaTest: 0.45, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniformes);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 place; attribute vec4 hauteurs; attribute vec2 allure; uniform float uT, uAv; ${SOL}`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>
        vMapUv = (vec2(place.z, mod(floor(uT * 2.1 + allure.x * 2.0), 2.0)) + vec2(allure.y < 0.5 ? 1.0 - uv.x : uv.x, uv.y)) / vec2(${COLS}.0, ${LIGNES}.0);`)
      .replace('#include <beginnormal_vertex>', `vec3 centre = vec3(place.x + uAv * ${TRAJET.toFixed(1)}, solA(uAv), place.y);
        vec2 versCam = normalize(cameraPosition.xz - centre.xz + vec2(0.001)); vec3 objectNormal = vec3(versCam.x, 0.25, versCam.y);`)
      .replace('#include <begin_vertex>', `vec3 transformed = centre + vec3(versCam.y, 0.0, -versCam.x) * position.x * place.w + vec3(0.0, position.y * place.w + 0.05 * abs(sin(uT * 6.6 + allure.x * 6.28)), 0.0);`);
  };
  m.customProgramCacheKey = () => 'cavaliers-ibn'; return m;
}

/**
 * @param {object} ctx @param {{nombre?:number}} o
 * Rangs serrés, par bataillons séparés de couloirs ; tête en x = TETE, le reste derrière, vers l'ouest.
 * Une promesse : douze cavaliers d'un bloc figeaient l'image plusieurs secondes.
 */
export async function creerArmee(ctx, { nombre = 5200 } = {}) {
  const H = (x, z) => Math.max(0.05, ctx.terrain.hauteur(x, z)), r = creerHasard(1347), groupe = new THREE.Group(), col = new THREE.Color(); groupe.name = 'armee';
  const TETE = -345, CZ = 20, FILES = 24, PAR = 240;
  /** i-ième place : bataillons de 10 rangs sur 24 files, cinq de front. */
  function placer(i, o) {
    const bat = Math.floor(i / PAR), k = i % PAR, colonne = [2, 1, 3, 0, 4][bat % 5], rang = Math.floor(bat / 5), file = k % FILES, prof = Math.floor(k / FILES);
    o.x = TETE - rang * 96 - Math.abs(colonne - 2) * 22 - prof * 6 + (r() - 0.5) * 3; o.z = CZ + (colonne - 2) * 74 + (file - (FILES - 1) / 2) * 2.5 + (r() - 0.5) * 1.5;
  }

  // La masse
  const photos = await photographier(ctx.renderer), g = new THREE.InstancedBufferGeometry(), carre = new THREE.PlaneGeometry(LARGEUR, HAUTEUR).translate(0, HAUTEUR / 2, 0);
  for (const a of ['position', 'normal', 'uv']) g.setAttribute(a, carre.attributes[a]); g.setIndex(carre.index);
  { const pl = new Float32Array(nombre * 4), ha = new Float32Array(nombre * 4), al = new Float32Array(nombre * 2), o = {};
    for (let i = 0; i < nombre; i++) { placer(i, o); pl.set([o.x, o.z, Math.floor(r() * COLS), 0.94 + r() * 0.12], i * 4); al.set([r(), r()], i * 2); for (let k = 0; k < 4; k++) ha[i * 4 + k] = H(o.x + (TRAJET * k) / 3, o.z); }
    g.setAttribute('place', new THREE.InstancedBufferAttribute(pl, 4)); g.setAttribute('hauteurs', new THREE.InstancedBufferAttribute(ha, 4)); g.setAttribute('allure', new THREE.InstancedBufferAttribute(al, 2)); g.instanceCount = nombre; }
  const mat = matiereCavaliers(photos.texture), masse = new THREE.Mesh(g, mat); masse.frustumCulled = false; groupe.add(masse);

  // Le premier rang : assez près pour qu'on voie les naseaux
  const premiers = [], rang = new THREE.Group(); let axe = CZ; groupe.add(rang); rang.visible = false;
  for (let i = 0; i < 8; i++) {
    const v = await monterDoucement(i + 4), derriere = i > 4; v.x = TETE + (derriere ? 2.5 : 8) + r() * 2.2; v.dz = derriere ? (i - 6) * 4.4 + 1.2 : (i - 2) * 3.3 + (r() - 0.5);
    v.groupe.rotation.y = Math.PI / 2 + (r() - 0.5) * 0.12; rang.add(v.groupe); if (derriere) v.groupe.traverse((o) => { o.castShadow = false; }); for (let k = 0; k < 12 + i * 3; k++) v.maj(1 / 30); premiers.push(v);
  }

  // Bannières : hampe et tissu qui claque, une par bataillon et une ligne en tête
  const nb = 40, gb = new THREE.InstancedBufferGeometry(), tissu = new THREE.PlaneGeometry(3.4, 1.9, 9, 3).translate(1.7, 5.4, 0), hampe = new THREE.CylinderGeometry(0.035, 0.045, 4.9, 5, 1, true).translate(0, 4.1, 0);
  { const P = [], N = [], C = [], pousser = (g, est) => { const s = g.toNonIndexed(), a = s.attributes.position; for (let i = 0; i < a.count; i++) { P.push(a.getX(i), a.getY(i), a.getZ(i)); N.push(0, 0.4, 1); C.push(est); } }; pousser(tissu, 1); pousser(hampe, 0);
    gb.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gb.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); gb.setAttribute('etoffe', new THREE.Float32BufferAttribute(C, 1));
    const pl = new Float32Array(nb * 4), ha = new Float32Array(nb * 4), te = new Float32Array(nb * 3), T = ['#8e2a2c', '#a8894f', '#cfc4aa', '#4d5f52', '#8e2a2c'];
    for (let i = 0; i < nb; i++) { const tete = i < 14, o = {}; if (tete) { o.x = TETE + 5 + (r() - 0.5) * 4; o.z = CZ + (i - 6.5) * 7.5; } else placer((i - 14) * 200 + 60, o); pl.set([o.x, o.z, 0, r()], i * 4); for (let k = 0; k < 4; k++) ha[i * 4 + k] = H(o.x + (TRAJET * k) / 3, o.z); col.set(T[i % 5]); te.set([col.r, col.g, col.b], i * 3); }
    gb.setAttribute('place', new THREE.InstancedBufferAttribute(pl, 4)); gb.setAttribute('hauteurs', new THREE.InstancedBufferAttribute(ha, 4)); gb.setAttribute('teinte', new THREE.InstancedBufferAttribute(te, 3)); gb.instanceCount = nb; }
  const mb = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  mb.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniformes);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 hauteurs; attribute vec4 place; attribute vec3 teinte; attribute float etoffe; uniform float uT, uAv; varying vec3 vT;
      ${SOL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vT = etoffe > 0.5 ? teinte * (transformed.y > 5.0 && transformed.y < 5.8 ? 0.72 : 1.0) : vec3(0.12, 0.07, 0.04);
        if (etoffe > 0.5) { float k = transformed.x / 3.4; transformed.z += k * 0.55 * sin(transformed.x * 2.2 - uT * 7.0 + place.w * 20.0); transformed.y -= k * k * 0.5; transformed.y += k * 0.16 * sin(uT * 5.0 + place.w * 9.0); }
        transformed.xz = vec2(-transformed.x * 0.75 + transformed.z * 0.5, transformed.x * 0.66 + transformed.z);
        transformed += vec3(place.x + uAv * ${TRAJET.toFixed(1)}, solA(uAv), place.y);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vT;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = vT;');
  };
  mb.customProgramCacheKey = () => 'banniere-ibn';
  const mBan = new THREE.Mesh(gb, mb); mBan.frustumCulled = false; groupe.add(mBan);

  // Poussière : basse entre les rangs, haute à l'arrière
  const bas = poussiere({ n: 240, couleur: '#b08a60', ombre: '#5a4334', opacite: 0.24, montee: 6, vent: [-6, 2], placer(i, o) { o.x = TETE - 8 - r() ** 0.8 * 560; o.z = CZ + (r() - 0.5) * 420; o.y = H(o.x, o.z) + 1.5; o.taille = 13 + r() * 16; o.vie = 6 + r() * 5; } });
  const haut = poussiere({ n: 110, couleur: '#a8805a', ombre: '#54403a', opacite: 0.24, montee: 40, vent: [-14, 8], placer(i, o) { o.x = TETE - 160 - r() * 620; o.z = CZ + (r() - 0.5) * 760; o.y = H(o.x, o.z) + 6; o.taille = 60 + r() * 60; o.vie = 16 + r() * 12; } });
  groupe.add(haut.maille, bas.maille);
  ctx.scene.add(groupe);

  return {
    groupe, TETE, CZ, nombre,
    montrer(b) { groupe.visible = b; },
    /** Vrais cavaliers au premier rang, groupés autour de z, pour le plan au ras du sol. */
    premierRang(oui, z = CZ) { rang.visible = oui; axe = z; },
    /** Abscisse de la tête de l'armée. */
    get tete() { return TETE + uniformes.uAv.value * TRAJET; },
    /** @param {number} u avancement de 0 à 1 */
    maj(dt, u) {
      uniformes.uT.value += dt; uniformes.uAv.value = u; bas.avance.x = haut.avance.x = u * TRAJET; bas.maj(dt); haut.maj(dt);
      if (rang.visible) for (const v of premiers) { const x = v.x + u * TRAJET, z = axe + v.dz; v.groupe.position.set(x, H(x, z), z); v.maj(dt); }
    },
    liberer() { groupe.removeFromParent(); for (const v of premiers) v.liberer(); for (const q of [g, carre, gb, tissu, hampe, mat, mb, photos]) q.dispose(); bas.liberer(); haut.liberer(); },
  };
}
