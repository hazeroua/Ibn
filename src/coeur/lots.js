/**
 * Affichage des plantes : lots instanciés à capacité fixe, remplis par copie de blocs déjà prêts ; vent et contre-jour communs.
 */
import * as THREE from 'three';
import { textureFeuillage } from './feuillage.js';
import { GLSL_VENT, uVent } from './brume.js';

const PAR = 19; // 16 (matrice) + 3 (couleur) par instance
export const uContre = { value: 0.3 };

export function brancherVent(m, portee, ombre, face = false) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uVent, { uPortee: { value: portee }, uContre });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n uniform vec2 uPortee;\n${GLSL_VENT}`)
      .replace('#include <begin_vertex>', `
        vec3 base = instanceMatrix[3].xyz;
        float tailleI = length(instanceMatrix[1].xyz);
        vec3 transformed = position;
        ${ombre ? '' : 'transformed *= 1.0 - smoothstep(uPortee.x, uPortee.y, distance(base.xz, cameraPosition.xz));'}`)
      .replace('#include <project_vertex>', `
        vec4 mondeI = instanceMatrix * vec4(transformed, 1.0);
        mondeI.xyz += ventDecalage(base, position.y) * tailleI;
        ${face ? `// Dessin lointain : il pivote autour de son axe pour faire face à la caméra
        vec3 versCam = normalize(vec3(cameraPosition.x - base.x, 0.0, cameraPosition.z - base.z));
        vec3 aDroite = vec3(versCam.z, 0.0, -versCam.x);
        mondeI.xyz = base + (aDroite * transformed.x + vec3(0.0, transformed.y, 0.0)) * tailleI;
        vNormal = normalize(mat3(viewMatrix) * (aDroite * normal.x + vec3(0.0, normal.y, 0.0) + versCam * normal.z));` : ''}
        vec4 mvPosition = viewMatrix * mondeI;
        gl_Position = projectionMatrix * mvPosition;`)
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition = mondeI;');
    if (ombre) return;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n uniform float uContre;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        // Les feuilles sont peintes en gris clair sur la planche : on rend leur éclat
        float feuille = step(0.249, max(vMapUv.x, vMapUv.y * 1.5));
        diffuseColor.rgb *= 1.0 + 0.75 * feuille;`)
      .replace('#include <normal_fragment_begin>', `
        vec3 normal = normalize(vNormal);
        vec3 nonPerturbedNormal = normal;`)
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        #if defined(USE_FOG) && NUM_DIR_LIGHTS > 0
          float cj = max(dot(-normalize(vViewPosition), uBrDir), 0.0); // le feuillage laisse passer la lumière rasante, plus vive sur le contour
          reflectedLight.directDiffuse += diffuseColor.rgb * directLight.color * (cj * cj * cj) * uContre * feuille * (0.45 + 0.55 * (1.0 - abs(normal.z))) * 0.55;
        #endif`);
  };
  m.customProgramCacheKey = () => (ombre ? 'vegOmbre' : face ? 'vegFace' : 'veg');
  return m;
}

/** Une espèce affichée : un InstancedMesh à capacité fixe, rempli par copie de blocs. */
export class Lot {
  constructor(groupe, geometrie, capacite, portee, ombre, face = false) {
    this.max = capacite;
    const map = textureFeuillage();
    const m = brancherVent(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map, alphaTest: 0.42, alphaToCoverage: true }), new THREE.Vector2(...portee), false, face);
    this.mesh = new THREE.InstancedMesh(geometrie, m, capacite);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacite * 3), 3);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = ombre;
    if (ombre) {
      this.mesh.customDepthMaterial = brancherVent(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide, map, alphaTest: 0.42 }), new THREE.Vector2(), true);
      // L'ombre se contente du corps de la plante : les touffes de surface n'y changent rien
      const n = geometrie.userData.ombre;
      this.mesh.onBeforeShadow = () => geometrie.setDrawRange(0, n);
      this.mesh.onAfterShadow = () => geometrie.setDrawRange(0, Infinity);
    }
    this.n = 0;
    groupe.add(this.mesh);
  }
  vider() { this.n = 0; }
  ajouter(bloc, proportion = 1) {
    const total = bloc.n * proportion | 0, k = Math.min(total, this.max - this.n);
    if (k <= 0) return;
    this.mesh.instanceMatrix.array.set(k === bloc.n ? bloc.mat : bloc.mat.subarray(0, k * 16), this.n * 16);
    this.mesh.instanceColor.array.set(k === bloc.n ? bloc.col : bloc.col.subarray(0, k * 3), this.n * 3);
    this.n += k;
  }
  valider() {
    const { mesh, n } = this;
    mesh.count = n;
    mesh.visible = n > 0;
    if (!n) return;
    for (const [a, t] of [[mesh.instanceMatrix, 16], [mesh.instanceColor, 3]]) {
      a.clearUpdateRanges(); a.addUpdateRange(0, n * t); a.needsUpdate = true;
    }
  }
}

const mat = new THREE.Matrix4(), quat = new THREE.Quaternion(), pos = new THREE.Vector3(), ech = new THREE.Vector3();
const HAUT = new THREE.Vector3(0, 1, 0), nor = new THREE.Vector3(), qPente = new THREE.Quaternion();

/** Regroupe les plantes d'une case par espèce, prêtes à copier. */
export class Semis {
  constructor() { this.listes = {}; }
  planter(espece, x, y, z, angle, echelle, r, v, b, normale = null, aplati = 1) {
    quat.setFromAxisAngle(HAUT, angle);
    if (normale) quat.premultiply(qPente.setFromUnitVectors(HAUT, normale));
    mat.compose(pos.set(x, y, z), quat, ech.set(echelle, echelle * aplati, echelle));
    (this.listes[espece] ??= []).push(...mat.elements, r, v, b);
  }
  figer() {
    const s = {};
    for (const [e, l] of Object.entries(this.listes)) {
      const n = l.length / PAR, m = new Float32Array(n * 16), c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < 16; k++) m[i * 16 + k] = l[i * PAR + k];
        for (let k = 0; k < 3; k++) c[i * 3 + k] = l[i * PAR + 16 + k];
      }
      s[e] = { n, mat: m, col: c };
    }
    return s;
  }
}
