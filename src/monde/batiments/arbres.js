// Plantations de la ville et des lieux : les arbres arrondis du socle, instanciés, à deux niveaux de détail.
import * as THREE from 'three';
import { creerEspeces } from '../../coeur/especes.js';
import { textureFeuillage } from '../../coeur/feuillage.js';
import { GLSL_VENT, uVent } from '../../coeur/brume.js';
import { rvb } from './outils.js';
import { FORMES } from '../../coeur/flore.js';
import { Forme3D, Lointains } from '../../coeur/flore_lots.js';
import { LOIN, PRES } from './arbres_vus.js';

/** genre → [forme, taille, teinte, réglages] : modèles scannés, à la place des arbres du socle. */
const PASSAGE = 72; // au-delà, une photo de l'arbre remplace le modèle
const GRAND = { bornes: [15, PASSAGE], fondu: 6, ombre: 82, loin: true }, PETIT = { bornes: [6, 60], fondu: 3, ombre: 26 };
const SCANS = {
  olivier: ['olivier_a', 1.18, [0.84, 0.87, 0.68], GRAND], oranger: ['pistachier', 0.88, [0.72, 0.95, 0.62], GRAND], cypres: ['cypres', 1, [2.1, 1.9, 1.5], { ...GRAND, bornes: [20, PASSAGE] }], palmier: ['palmier_a', 0.95, [1, 1, 1], { ...GRAND, bornes: [26, PASSAGE] }],
  touffe: ['lentisque_e', 1.05, [1, 1, 1], PETIT], laurier: ['laurier', 1, [1, 1, 1], PETIT],
};

/** Modèle de près, modèle de loin, distance du passage, distance d'effacement, ombre au loin. */
const GENRES = {
  olivier: ['olivierA', 'olivierLoin', 18, 420, true], oranger: ['oranger', 'orangerLoin', 12, 160, true],
  palmier: ['palmierA', 'palmierLoin', 26, 900, true], cypres: ['cypres', 'cypresLoin', 46, 500, true],
  touffe: ['buisson', 'buissonLoin', 6, 48, false], laurier: ['laurier', 'laurierLoin', 8, 60, false],
  legume: ['legume', 'legume', 8, 70, false], caprier: ['caprier', 'caprier', 8, 45, false], lierre: ['lierre', 'lierre', 8, 45, false],
};
const uContre = { value: 0.3 };
let especes = null, matieres = null;

/** Même matière que la végétation du monde : planche de feuilles, vent commun, contre-jour. */
function lesMatieres() {
  if (matieres) return matieres;
  const map = textureFeuillage(), brancher = (m, ombre) => {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, uVent, { uContre });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GLSL_VENT}`)
        .replace('#include <project_vertex>', `vec4 mondeI = instanceMatrix * vec4(transformed, 1.0);
          mondeI.xyz += ventDecalage(instanceMatrix[3].xyz, position.y) * length(instanceMatrix[1].xyz);
          vec4 mvPosition = viewMatrix * mondeI; gl_Position = projectionMatrix * mvPosition;`)
        .replace('#include <worldpos_vertex>', 'vec4 worldPosition = mondeI;');
      if (ombre) return;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uContre;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          float feuille = step(0.249, max(vMapUv.x, vMapUv.y * 1.5)); diffuseColor.rgb *= 1.0 + 0.75 * feuille;`)
        .replace('#include <normal_fragment_begin>', `vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;`)
        .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        #if defined(USE_FOG) && NUM_DIR_LIGHTS > 0
          float cj = max(dot(-normalize(vViewPosition), uBrDir), 0.0); // le feuillage laisse passer la lumière rasante, plus vive sur le contour
          reflectedLight.directDiffuse += diffuseColor.rgb * directLight.color * (cj * cj * cj) * uContre * feuille * (0.45 + 0.55 * (1.0 - abs(normal.z))) * 0.55;
        #endif`);
    };
    m.customProgramCacheKey = () => (ombre ? 'ville-arbre-ombre' : 'ville-arbre');
    return m;
  };
  matieres = {
    vue: brancher(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map, alphaTest: 0.42, alphaToCoverage: true }), false),
    ombre: brancher(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide, map, alphaTest: 0.42 }), true),
  };
  return matieres;
}

/** Une plantation regroupe tous les arbres d'un module : deux maillages instanciés par espèce, remplis selon la distance. */
export class Plantation {
  constructor() { this.listes = new Map(); this.groupe = new THREE.Group(); this.groupe.name = 'plantations'; this.lots = []; }
  /** `matrice` : repère monde courant ; `e` : échelle ; `teinte` : couleur qui multiplie le feuillage. */
  ajouter(genre, matrice, x, y, z, e, angle, teinte = 0xffffff, aplati = 1) {
    if (!this.listes.has(genre)) this.listes.set(genre, []);
    const m = matrice.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle), new THREE.Vector3(e, e * aplati, e)));
    this.listes.get(genre).push({ m: m.elements, c: rvb(teinte) });
  }
  /** Crée les maillages. Sans page (contrôles sous Node), ne fait rien. */
  finaliser() {
    if (typeof document === 'undefined') return this;
    especes ??= creerEspeces(); const M = lesMatieres();
    let grands = 0; for (const [genre, liste] of this.listes) if (SCANS[genre]?.[3].loin && FORMES.has(SCANS[genre][0])) grands += liste.length;
    if (grands) { this.loin = new Lointains(this.groupe, grands); this.loin.regler(PASSAGE, 6, 1e6); }
    for (const [genre, liste] of this.listes) {
      const scan = SCANS[genre];
      if (scan && FORMES.has(scan[0])) {
        const [nom, k, t, reglage] = scan, n = liste.length, mat = new Float32Array(n * 16), col = new Float32Array(n * 3);
        liste.forEach((a, i) => { for (let q = 0; q < 16; q++) mat[i * 16 + q] = a.m[q] * (q < 12 ? k : 1); for (let q = 0; q < 3; q++) col[i * 3 + q] = Math.min(1.15, a.c[q]) * t[q] * (0.9 + 0.2 * ((i * 0.618 + q * 0.03) % 1)); });
        (this.scans ??= []).push({ n, mat, col, forme: new Forme3D(this.groupe, nom, { ...reglage, loin: reglage.loin ? this.loin : null, capacites: [Math.min(n, 60), n] }) }); continue;
      }
      const [pres, loin, seuil, portee, ombreLoin] = GENRES[genre], n = liste.length, mat = new Float32Array(n * 16), col = new Float32Array(n * 3);
      liste.forEach((a, i) => { mat.set(a.m, i * 16); col.set(a.c, i * 3); });
      const creer = (nom, capacite, ombre) => {
        const g = especes[nom], o = new THREE.InstancedMesh(g, M.vue, capacite); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacite * 3), 3);
        o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.instanceColor.setUsage(THREE.DynamicDrawUsage);
        o.name = nom; o.count = 0; o.visible = false; o.frustumCulled = false; o.matrixAutoUpdate = false; o.receiveShadow = true; o.castShadow = ombre; o.customDepthMaterial = M.ombre;
        const k = g.userData.ombre; o.onBeforeShadow = () => g.setDrawRange(0, k); o.onAfterShadow = () => g.setDrawRange(0, Infinity);
        this.groupe.add(o); return o;
      };
      this.lots.push({ n, mat, col, seuil, portee, pres: creer(pres, Math.min(n, 90), true), loin: creer(loin, n, ombreLoin) });
    }
    return this;
  }
  /** Prend les photos des arbres lointains, une fois les planches envoyées. */
  photographier(renderer) { this.loin?.photographier(renderer); }
  /** À appeler quelques fois par seconde : répartit les arbres entre les deux niveaux. */
  maj(p, nuit = 0) {
    uContre.value = 0.3 * (1 - nuit); const vues = this.vues?.lire(p) ?? null; let rang = 0; // `vues` : ce que les murs ne cachent pas (arbres_vus.js), pour la ville seulement
    this.loin?.vider();
    for (const { n, mat, col, forme } of this.scans ?? []) { forme.vider(); for (let i = 0; i < n; i++) { const d = Math.hypot(p.x - mat[i * 16 + 12], p.z - mat[i * 16 + 14]);
      if (vues && d > PRES && d < LOIN && !vues[rang + i]) { if (forme.lotOmbre && d < forme.ombre * forme.k + 9) forme.lotOmbre.ajouter(mat, i, col, i); } // caché, mais son ombre peut tomber dans la rue
      else if (forme.loin || d < forme.fin + 9) forme.ajouter(mat, i, col, i, d); } forme.valider(p.x, p.z); rang += n; }
    this.loin?.valider();
    for (const l of this.lots) {
      let a = 0, b = 0; const A = l.pres, B = l.loin, cap = A.instanceMatrix.count;
      for (let i = 0; i < l.n; i++) {
        const k = i * 16, d = Math.hypot(p.x - l.mat[k + 12], p.y - l.mat[k + 13], p.z - l.mat[k + 14]);
        if (d > l.portee || (vues && d > PRES && d < LOIN && !vues[rang + i])) continue;
        const pres = d < l.seuil && a < cap, o = pres ? A : B, j = pres ? a++ : b++;
        for (let q = 0; q < 16; q++) o.instanceMatrix.array[j * 16 + q] = l.mat[k + q];
        for (let q = 0; q < 3; q++) o.instanceColor.array[j * 3 + q] = l.col[i * 3 + q];
      }
      rang += l.n; A.count = a; B.count = b; A.visible = a > 0; B.visible = b > 0;
      if (a) { A.instanceMatrix.needsUpdate = true; A.instanceColor.needsUpdate = true; }
      if (b) { B.instanceMatrix.needsUpdate = true; B.instanceColor.needsUpdate = true; }
    }
  }
}
