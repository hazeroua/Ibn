/**
 * Affichage des plantes et des pierres scannées : un lot instancié par forme et par niveau de détail, avec fondu entre niveaux.
 * Un sujet est rangé dans un ou deux lots selon sa distance ; dans la zone de fondu il est dans les deux, et la trame les partage.
 *
 *   const f = new Forme3D(groupe, 'olivier_a', { bornes: [40, 130], fondu: 9, capacites: [90, 500], loin: true });
 *   f.vider(); f.ajouter(matrices, i, couleurs, i, distance); f.valider();
 */
import * as THREE from 'three';
import { FORMES, uFlore } from './flore.js';
import { matiereFlore, ombreFlore, uContreJour } from './flore_matiere.js';
import { uVent, avantImage } from './brume.js';
import { rendreProfondeur } from './optique/memoire.js';

export const MARGE = 9; // la caméra peut avancer de tant avant que les lots soient refaits

/**
 * Ce qui est hors du champ n'est pas envoyé à la carte graphique : chaque lot lourd garde sa liste entière et n'en copie que la part visible.
 * La marge (2,5 m et environ 4 degrés) évite de recommencer à chaque image.
 */
export const cadrage = { actif: true };
const LOURD = 250, cadres = [], vueAvant = new Float32Array(16), projAvant = new Float32Array(2), produit = new THREE.Matrix4(), champ = new THREE.Frustum(), SPH = new THREE.Vector3();
avantImage.push((camera) => {
  if (!cadrage.actif || !camera.isPerspectiveCamera) return;
  const m = camera.matrixWorld.elements, p = camera.projectionMatrix.elements, v = vueAvant, bouge = Math.abs(m[12] - v[12]) + Math.abs(m[13] - v[13]) + Math.abs(m[14] - v[14]) > 1.6 || m[8] * v[8] + m[9] * v[9] + m[10] * v[10] < 0.9995 || m[4] * v[4] + m[5] * v[5] + m[6] * v[6] < 0.9995 || p[0] !== projAvant[0] || p[5] !== projAvant[1];
  if (bouge) { v.set(m); projAvant[0] = p[0]; projAvant[1] = p[5]; }
  champ.setFromProjectionMatrix(produit.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  for (const l of cadres) if ((bouge || l.neuf) && l.n) l.cadrer(m[12], m[13], m[14]);
});

/** Essais : remet chaque liste entière, pour comparer l'image avec et sans tri (`cadrage.actif = false` avant). */
export function toutMontrerLots() { for (const l of cadres) if (l.n) { l.mesh.instanceMatrix.array.set(l.M.subarray(0, l.n * 16)); l.mesh.instanceColor.array.set(l.C.subarray(0, l.n * 3)); l.mesh.count = l.n; l.mesh.visible = true; l.neuf = true; l.envoyer(l.n); } return cadres.length; }

const COPIE = new Float32Array(700 * 16), COPIE_C = new Float32Array(700 * 3);
class Lot {
  constructor(groupe, geometrie, capacite, materiau, ombre, rang = 9) {
    this.max = capacite; this.n = 0; const m = (this.mesh = new THREE.InstancedMesh(geometrie, materiau, capacite)); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacite * 3), 3);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = !!ombre; if (ombre) m.customDepthMaterial = ombre; m.renderOrder = -20 + rang; groupe.add(m); // avant le sol, du plus proche au plus lointain
    this.M = m.instanceMatrix.array; this.C = m.instanceColor.array; this.lourd = !ombre && (geometrie.index?.count ?? 0) / 3 > LOURD && !!geometrie.boundingSphere; this.neuf = false;
    if (this.lourd) { this.M = new Float32Array(capacite * 16); this.C = new Float32Array(capacite * 3); this.B = new Float32Array(capacite * 4); this.sphere = geometrie.boundingSphere; cadres.push(this); }
  }
  ajouter(M, i, C, j) {
    if (this.n >= this.max) return; const a = this.M, c = this.C, o = this.n * 16, q = this.n * 3; i *= 16; j *= 3;
    for (let k = 0; k < 16; k++) a[o + k] = M[i + k]; c[q] = C[j]; c[q + 1] = C[j + 1]; c[q + 2] = C[j + 2]; this.n++;
  }
  /** Range du plus proche au plus lointain : ce qui est caché derrière n'est pas peint. */
  trier(cx, cz) {
    const n = this.n; if (n < 2 || n > 700) return; const a = this.M, c = this.C, ordre = [];
    for (let i = 0; i < n; i++) ordre.push([(a[i * 16 + 12] - cx) ** 2 + (a[i * 16 + 14] - cz) ** 2, i]); ordre.sort((p, q) => p[0] - q[0]);
    COPIE.set(a.subarray(0, n * 16)); COPIE_C.set(c.subarray(0, n * 3));
    for (let k = 0; k < n; k++) { const i = ordre[k][1]; for (let e = 0; e < 16; e++) a[k * 16 + e] = COPIE[i * 16 + e]; for (let e = 0; e < 3; e++) c[k * 3 + e] = COPIE_C[i * 3 + e]; }
  }
  valider() {
    const { mesh, n } = this; mesh.visible = n > 0; if (!n) { mesh.count = 0; return; }
    if (this.lourd) { // volumes de chaque sujet, pour le tri par champ ; la copie se fait à l'image suivante
      const { M, B, sphere: s } = this; this.neuf = true;
      for (let i = 0; i < n; i++) { const q = i * 16, e = Math.max(Math.hypot(M[q], M[q + 1], M[q + 2]), Math.hypot(M[q + 4], M[q + 5], M[q + 6]), Math.hypot(M[q + 8], M[q + 9], M[q + 10])); SPH.copy(s.center); for (let k = 0; k < 3; k++) B[i * 4 + k] = M[q + k] * SPH.x + M[q + 4 + k] * SPH.y + M[q + 8 + k] * SPH.z + M[q + 12 + k]; B[i * 4 + 3] = s.radius * e; }
      return;
    }
    mesh.count = n; this.envoyer(n);
  }
  /** Copie pour la carte graphique les seuls sujets qui touchent le champ de la caméra. */
  cadrer(cx, cy, cz) {
    const { mesh, n, M, C, B } = this, a = mesh.instanceMatrix.array, c = mesh.instanceColor.array, P = champ.planes; let j = 0; this.neuf = false;
    for (let i = 0; i < n; i++) {
      const x = B[i * 4], y = B[i * 4 + 1], z = B[i * 4 + 2], r = -(B[i * 4 + 3] + 2.5 + 0.07 * Math.sqrt((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2)); let dedans = true;
      for (let k = 0; k < 4 && dedans; k++) { const q = P[k], N = q.normal; dedans = N.x * x + N.y * y + N.z * z + q.constant > r; } // gauche, droite, haut, bas : ce qui est derrière sort par là
      if (!dedans) continue; const q = i * 16, o = j * 16; for (let k = 0; k < 16; k++) a[o + k] = M[q + k]; c[j * 3] = C[i * 3]; c[j * 3 + 1] = C[i * 3 + 1]; c[j * 3 + 2] = C[i * 3 + 2]; j++;
    }
    mesh.count = j; mesh.visible = j > 0; if (j) this.envoyer(j);
  }
  envoyer(n) {
    const { mesh } = this;
    for (const [a, t] of [[mesh.instanceMatrix, 16], [mesh.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * t); a.needsUpdate = true; }
  }
}

export class Forme3D {
  /** bornes : fin de chaque niveau, en mètres. loin : images lointaines au-delà. ombre : distance où les ombres portées s'arrêtent (0 : aucune). */
  constructor(groupe, nom, { bornes, fondu = 8, capacites, ombre = 0, basse = false, pierre = false, loin = null }) {
    const G = FORMES.get(nom); this.nom = nom; this.bornes = bornes; this.fondu = fondu; this.lots = []; this.portees = []; this.loin = loin;
    bornes.forEach((b, k) => {
      const g = G[Math.min(k, G.length - 1)], portee = new THREE.Vector4(); this.portees.push(portee); const o = { portee, basse, pierre };
      this.lots.push(new Lot(groupe, g, capacites[k], matiereFlore(o), null, k * 3));
    });
    if (ombre) { // un seul lot pour les ombres, taillé dans la forme moyenne ; à l'écran il ne dessine rien
      const portee = (this.pOmbre = new THREE.Vector4()), o = { portee, basse, pierre }; this.ombre = ombre;
      const l = (this.lotOmbre = new Lot(groupe, G[Math.min(1, G.length - 1)], capacites[0] + capacites[1], this.lots[0].mesh.material, ombreFlore(o)));
      l.mesh.onBeforeShadow = () => { l.mesh.count = l.n; }; l.mesh.onAfterShadow = () => { l.mesh.count = 0; };
    }
    if (loin) this.rang = loin.inscrire(nom, G[G.length - 1]);
    this.regler(1);
  }
  /** Met les distances à l'échelle de la qualité. */
  regler(k) {
    const f = this.fondu; this.k = k;
    this.pOmbre?.set(-2, -1, this.ombre * k - f, this.ombre * k);
    this.portees.forEach((p, i) => p.set(i ? this.bornes[i - 1] * k - f : -2, i ? this.bornes[i - 1] * k : -1, this.bornes[i] * k - f, this.bornes[i] * k));
  }
  get fin() { return this.bornes[this.bornes.length - 1] * this.k; }
  vider() { for (const l of this.lots) l.n = 0; if (this.lotOmbre) this.lotOmbre.n = 0; }
  ajouter(M, i, C, j, d) {
    const { bornes, k, fondu, lots } = this;
    for (let n = 0; n < lots.length; n++) { const a = n ? bornes[n - 1] * k - fondu - MARGE : -1, b = bornes[n] * k + MARGE; if (d > a && d < b) lots[n].ajouter(M, i, C, j); }
    if (this.lotOmbre && d < this.ombre * k + MARGE) this.lotOmbre.ajouter(M, i, C, j);
    if (this.loin && d > this.fin - fondu - MARGE) this.loin.ajouter(this.rang, M, i, C, j);
  }
  valider(cx, cz) { for (const l of this.lots) { l.trier(cx, cz); l.valider(); } if (this.lotOmbre) { this.lotOmbre.valider(); this.lotOmbre.mesh.count = 0; } }
}

const ANGLES = 12, CASE = 160;
const CUIRE_V = /* glsl */`attribute vec4 aFlore; attribute vec4 aJour; varying vec2 vU; flat varying vec3 vQ; varying float vJ; varying vec3 vN; varying vec3 vP;
void main() { vU = uv; vQ = vec3(aFlore.x, aFlore.z, aFlore.w / 255.0); vJ = aJour.x; vN = mat3(modelMatrix) * normal; vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }`;
const CUIRE_F = /* glsl */`uniform highp sampler2DArray flCouleurs; uniform highp sampler2DArray flReliefs; uniform float mode; varying vec2 vU; flat varying vec3 vQ; varying float vJ; varying vec3 vN; varying vec3 vP;
void main() { vec4 c = texture(flCouleurs, vec3(vU, vQ.x)), r = texture(flReliefs, vec3(vU, vQ.x)); if (vQ.y > 0.5 && c.a < 0.32) discard;
  float nu = vQ.z - 0.5; vec3 k = c.rgb; if (vQ.y > 0.5) k = mix(k, k * vec3(1.32, 1.12, 0.62), clamp(nu * 1.3, -0.4, 0.75)) * (1.0 + nu * 0.35);
  if (mode < 0.5) gl_FragColor = vec4(sqrt(k * mix(0.42, 1.0, vJ)), 1.0); else gl_FragColor = vec4(normalize(vN) * 0.5 + 0.5, vQ.y > 0.5 ? 1.0 : 0.6); }`;

let photo = null; const matierePhoto = () => (photo ??= new THREE.ShaderMaterial({ uniforms: { ...uFlore, mode: { value: 0 } }, vertexShader: CUIRE_V, fragmentShader: CUIRE_F, side: THREE.DoubleSide, toneMapped: false }));
/** Demande d'avance le programme des photos : attendu au dernier moment, il arrêtait le chargement derrière tous les autres. */
export function annoncerPhotos(renderer) {
  const s = new THREE.Scene(), t = new THREE.WebGLRenderTarget(4, 4), avant = renderer.getRenderTarget(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(), matierePhoto())); renderer.setRenderTarget(t); renderer.compile(s, new THREE.OrthographicCamera()); renderer.setRenderTarget(avant); t.dispose();
}

/** Arbres lointains : douze photos de chaque arbre, prises au chargement ; relief et couleur, donc éclairées par le vrai soleil. */
export class Lointains {
  constructor(groupe, capacite) {
    this.groupe = groupe; this.max = capacite; this.especes = []; this.portee = new THREE.Vector4(0, 1, 1e6, 1e6 + 1); this.uniformes = { liCouleur: { value: null }, liRelief: { value: null }, liRangs: { value: 1 }, uPortee: { value: this.portee } };
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.info = new THREE.InstancedBufferAttribute(new Float32Array(capacite * 4), 4); this.info.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aSujet', this.info); // rang, angle, côté, portée
    this.lot = new Lot(groupe, g, capacite, this.materiau(), null); this.lot.mesh.receiveShadow = false;
  }
  inscrire(nom, geometrie) { const b = geometrie.boundingBox, r = Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z), cote = Math.max(b.max.y * 1.02, 2 * r); this.especes.push({ nom, geometrie, cote }); return this.especes.length - 1; }
  vider() { this.lot.n = 0; }
  regler(debut, fondu, fin) { this.portee.set(debut - fondu, debut, fin * 0.8, fin); }
  ajouter(rang, M, i, C, j) {
    const n = this.lot.n; if (n >= this.max) return; const a = this.info.array, q = i * 16, e = Math.hypot(M[q + 4], M[q + 5], M[q + 6]); this.lot.ajouter(M, i, C, j);
    a[4 * n] = rang; a[4 * n + 1] = Math.atan2(-M[q + 2], M[q]); a[4 * n + 2] = this.especes[rang].cote * e; a[4 * n + 3] = 0;
  }
  valider() { this.lot.valider(); if (this.lot.n) { this.info.clearUpdateRanges(); this.info.addUpdateRange(0, this.lot.n * 4); this.info.needsUpdate = true; } }

  /** Photographie toutes les espèces inscrites. À appeler quand les planches sont là. */
  photographier(renderer) {
    const E = this.especes, L = ANGLES * CASE, H = E.length * CASE; if (!E.length) return; const cibles = [0, 1].map(() => { const t = new THREE.WebGLRenderTarget(L, H, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); t.texture.anisotropy = 4; return t; });
    const mat = matierePhoto(), scene = new THREE.Scene(), maille = new THREE.Mesh(E[0].geometrie, mat), cam = new THREE.OrthographicCamera(); scene.add(maille); maille.frustumCulled = false;
    const avant = renderer.getRenderTarget(), auto = renderer.autoClear, fond = renderer.getClearColor(new THREE.Color()), a0 = renderer.getClearAlpha(); renderer.autoClear = false; renderer.setClearColor(0x6a6a4a, 0);
    for (let m = 0; m < 2; m++) {
      const t = cibles[m]; mat.uniforms.mode.value = m; t.scissorTest = true; t.scissor.set(0, 0, L, H); t.viewport.set(0, 0, L, H); renderer.setRenderTarget(t); renderer.clear();
      E.forEach((e, r) => { maille.geometry = e.geometrie; const d = e.cote / 2; cam.left = -d; cam.right = d; cam.top = e.cote; cam.bottom = 0; cam.near = 0.1; cam.far = 60; cam.updateProjectionMatrix(); for (let k = 0; k < ANGLES; k++) { const a = (k / ANGLES) * Math.PI * 2; cam.position.set(Math.sin(a) * 30, 0, Math.cos(a) * 30); cam.lookAt(0, 0, 0); t.viewport.set(k * CASE + 1, r * CASE + 1, CASE - 2, CASE - 2); t.scissor.set(k * CASE + 1, r * CASE + 1, CASE - 2, CASE - 2); renderer.setRenderTarget(t); renderer.render(scene, cam); } });
    }
    renderer.setRenderTarget(avant); renderer.autoClear = auto; renderer.setClearColor(fond, a0); for (const t of cibles) rendreProfondeur(renderer, t);
    this.uniformes.liCouleur.value = cibles[0].texture; this.uniformes.liRelief.value = cibles[1].texture; this.uniformes.liRangs.value = E.length; this.pret = true;
  }

  materiau() {
    const m = new THREE.MeshLambertMaterial({ alphaToCoverage: true }), u = this.uniformes;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uVent, uContreJour, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 aSujet; uniform vec4 uPortee; uniform vec4 uVent; varying vec4 vLi; varying vec2 vLf; varying mat3 vLm; varying float vLfondu;`)
        .replace('#include <begin_vertex>', `vec3 base = instanceMatrix[3].xyz, vers = normalize(vec3(cameraPosition.x - base.x, 0.0, cameraPosition.z - base.z)), droite = vec3(vers.z, 0.0, -vers.x), transformed = position;
          float an = atan(vers.x, vers.z) - aSujet.y, f = fract(an / 6.2831853 + 1.0) * ${ANGLES}.0; vLf = vec2(position.x + 0.5, position.y); vLi = vec4(floor(f), mod(floor(f) + 1.0, ${ANGLES}.0), smoothstep(0.25, 0.75, fract(f)), aSujet.x);
          vLm = mat3(viewMatrix) * mat3(cos(aSujet.y), 0.0, -sin(aSujet.y), 0.0, 1.0, 0.0, sin(aSujet.y), 0.0, cos(aSujet.y)); float dL = distance(base.xz, cameraPosition.xz), finL = 1.0 - smoothstep(uPortee.z, uPortee.w, dL); vLfondu = smoothstep(uPortee.x, uPortee.y, dL);`)
        .replace('#include <project_vertex>', `vec4 mondeI = vec4(base + (droite * position.x + vec3(0.0, position.y, 0.0)) * (aSujet.z * finL), 1.0); mondeI.xz += uVent.xy * sin(uVent.z * 1.1 + base.x * 0.05) * 0.012 * aSujet.z * position.y * position.y; vec4 mvPosition = viewMatrix * mondeI; gl_Position = projectionMatrix * mvPosition;`)
        .replace('#include <worldpos_vertex>', 'vec4 worldPosition = mondeI;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D liCouleur; uniform sampler2D liRelief; uniform float liRangs, uContreJour; varying vec4 vLi; varying vec2 vLf; varying mat3 vLm; varying float vLfondu;
        float trame(vec2 p) { return fract(52.9829189 * fract(dot(floor(p), vec2(0.06711056, 0.00583715)))); }`)
        .replace('#include <color_fragment>', `if (vLfondu < 1.0 && trame(gl_FragCoord.xy) >= vLfondu) discard;
          vec2 bordL = clamp(vLf, 0.008, 0.992), ech = vec2(1.0 / ${ANGLES}.0, 1.0 / liRangs), u1 = (vec2(vLi.x, vLi.w) + bordL) * ech, u2 = (vec2(vLi.y, vLi.w) + bordL) * ech, gx = dFdx(vLf) * ech, gy = dFdy(vLf) * ech;
          vec4 cL = mix(textureGrad(liCouleur, u1, gx, gy), textureGrad(liCouleur, u2, gx, gy), vLi.z), rL = mix(textureGrad(liRelief, u1, gx, gy), textureGrad(liRelief, u2, gx, gy), vLi.z);
          float bois = clamp((1.0 - rL.a / max(cL.a, 0.05)) * 2.5, 0.0, 1.0); // un tronc mince ne doit pas s'effacer de loin
          float al = clamp((cL.a - mix(0.36, 0.14, bois)) / max(fwidth(cL.a), 0.15) + 0.5, 0.0, 1.0); if (al < 0.05) discard; diffuseColor.a = al; vec3 kL = cL.rgb / max(cL.a, 0.05); diffuseColor.rgb = kL * kL * vColor.rgb;`)
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vLm * (rL.xyz / max(cL.a, 0.05) * 2.0 - 1.0) + vec3(0.0, 0.0, 0.12)), nonPerturbedNormal = normal;')
        .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
          #if NUM_DIR_LIGHTS > 0
            { vec3 vue = normalize(vViewPosition), L = directionalLights[0].direction; float dos = max(dot(-vue, L), 0.0), bordT = 1.0 - clamp(dot(normal, vue), 0.0, 1.0); reflectedLight.directDiffuse *= 0.8; // à contre-jour, un arbre est une silhouette : seul son bord s'allume
              reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * vec3(1.0, 1.06, 0.72) * ((0.22 + 0.78 * dos * dos) * max(0.0, 0.55 - 0.45 * dot(normal, L)) * (0.08 + 0.3 * bordT * bordT) * (1.0 - bois) * uContreJour); }
          #endif`);
    };
    m.customProgramCacheKey = () => 'floreLoin'; m.name = 'floreLoin'; return m;
  }
}
