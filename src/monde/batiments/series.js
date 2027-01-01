/**
 * Objets en série : jarres, paniers, sacs, caisses, lanternes… Chaque forme est gardée une fois, puis posée partout où il en faut,
 * avec sa taille, son angle et ses teintes : la ville n'a plus mille cinq cents jarres en mémoire, mais quelques-unes.
 *
 * Chaque objet choisit seul sa finesse : la forme travaillée sous 18 mètres, la forme simple au-delà, plus rien après 44. Le passage
 * se fait en pointillé, selon la distance seulement : la forme travaillée est entière avant que la simple ne s'efface, rien ne saute ni ne se troue,
 * ni à l'aller ni au retour. Ce qui est dans le dos de la caméra n'est pas dessiné, sauf à deux pas : son ombre peut entrer dans l'image.
 *
 *   B.series.poser(B, 'jarre', { x, y, z, ry, ech: [sx, sy, sz] }, teinte1, teinte2, (b, c1, c2) => dessiner(b, 0, 0, 0, …))
 *
 * `dessiner` reçoit un petit chantier d'un seul objet et deux couleurs. Il est appelé trois fois par forme, pour savoir ce que chaque sommet
 * doit à chacune (toutes les couleurs s'obtiennent par `ton` et `melange`, donc par des sommes) : une forme sert ainsi à toutes les teintes.
 */
import * as THREE from 'three';
import { Maille, Repere, rvb } from './outils.js';
import { habiller, MATIERES } from '../../coeur/matieres.js';

const DOS2 = 7 * 7, COTE = 0.2, TOUR = 0.97, REGARD = new THREE.Vector3(); // sous 7 m on garde tout ; au-delà, ce qui est à moins de 78° du regard ; on refait la liste tous les 14°
const TEINTE1 = 30, TEINTE2 = 31; // matières « celle de la teinte » : chaque objet apporte la sienne, un même lot sert au cuir, à la laine et au bois
const CLARTE = 3, MARGE = 1.5; // MARGE : plus que le pas (0,6 m) entre deux réglages
/** Mètres : fin de la forme travaillée (début et fin du fondu) ; retrait de la forme simple, une fois l’autre entière : jamais un trou entre les deux ; fin de la forme simple. */
export const PORTEES = { pres: [18, 20], relais: [16, 18], loin: [38, 44] };

/** Chantier d'un seul objet : mêmes gestes que `Chantier`. `rang` change les petits hasards de la forme. */
class Modele {
  constructor(rang) { this.rang = rang; this.repere = new Repere(); this.d = new Maille(this.repere, { double: true }); this.f = new Maille(this.repere, { couche: 'f' }); this.g = new Maille(this.repere, { double: true, couche: 'g' }); }
  pose(...a) { this.repere.pose(...a); return this; }
  fin() { this.repere.fin(); return this; }
  chez(x, z, f) { f(); return this; }
  lampe() { return this; }
  solide() { return this; }
  monde(x, y, z) { const e = this.repere.e, r = this.rang * 3.71 + 1.3; return { x: e[0] * x + e[4] * y + e[8] * z + e[12] + r, y: e[1] * x + e[5] * y + e[9] * z + e[13], z: e[2] * x + e[6] * y + e[10] * z + e[14] - r * 0.7, angle: Math.atan2(e[8], e[0]) }; }
}

/** Les deux matières d'un chantier ; `base` : hauteur du pied de ses murs. Tous les chantiers partagent les mêmes programmes. */
function matieresDeSerie(base) {
  const uBase = { value: base };
  const creer = (loin) => {
    const m = habiller(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, shadowSide: THREE.DoubleSide }), { bati: CLARTE }), avant = m.onBeforeCompile, cle = m.customProgramCacheKey;
    m.name = loin ? 'serie-loin' : 'serie-pres';
    const [a, b] = loin ? PORTEES.relais : PORTEES.pres, [c, d] = PORTEES.loin, n = (v) => v.toFixed(2);
    m.onBeforeCompile = function (s, r) {
      avant.call(this, s, r); s.uniforms.uSerieBase = uBase;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aPart; attribute vec4 aTeinte1; attribute vec4 aTeinte2; uniform float uSerieBase; varying float vSerie;')
        .replace('int(aMat + 0.5)', 'int((aMat > 30.5 ? aTeinte2.w : aMat > 29.5 ? aTeinte1.w : aMat) + 0.5)')
        .replace('#include <color_vertex>', `vColor = vec4((color.rgb + aPart.x * aTeinte1.rgb + aPart.y * aTeinte2.rgb) / ${n(CLARTE)}, 0.0);`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          { mat3 im = mat3(instanceMatrix); vMatP = (instanceMatrix * vec4(position, 1.0)).xyz; vMatP.y -= uSerieBase; vMatAxes = normalMatrix;
            vMatN = normalize(im * (normal / vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]))));
            float d = distance(instanceMatrix[3].xyz, cameraPosition); vSerie = ${loin ? `d > ${n((c + a) / 2)} ? 1.0 - smoothstep(${n(c)}, ${n(d)}, d) : -smoothstep(${n(a)}, ${n(b)}, d)` : `1.0 - smoothstep(${n(a)}, ${n(b)}, d)`}; }`)
        .replace('#include <project_vertex>', '#include <project_vertex>\nif (vSerie == 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);'); // forme absente : rien à peindre
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSerie;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          if (abs(vSerie) < 1.0) { float t = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))); if (vSerie > 0.0 ? t >= vSerie : t < 1.0 + vSerie) discard; }`);
    };
    m.customProgramCacheKey = () => (loin ? 'serie-loin|' : 'serie-pres|') + cle.call(m);
    return m;
  };
  return { pres: creer(false), loin: creer(true) };
}

/** Géométrie d'une forme à partir de ses trois dessins : couleurs propres, puis part de chaque teinte. */
function geometrie(M) {
  const [A, U, V] = M, n = A.n; if (!n) return null; if (U.n !== n || V.n !== n) throw new Error('Série : le dessin change avec la couleur');
  const g = new THREE.BufferGeometry(), nor = new Int8Array(n * 4), cou = new Float32Array(n * 4), part = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) { nor[i * 4 + k] = A.nor[i * 3 + k]; cou[i * 4 + k] = A.cou[i * 3 + k]; }
    part[i * 2] = U.cou[i * 3] - A.cou[i * 3]; part[i * 2 + 1] = V.cou[i * 3] - A.cou[i * 3];
  }
  g.setAttribute('position', new THREE.BufferAttribute(A.pos.slice(0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(cou, 4));
  g.userData.metier = A.metier;
  g.setAttribute('aMat', new THREE.BufferAttribute(A.mat.slice(0, n), 1)); g.setAttribute('aPart', new THREE.BufferAttribute(part, 2)); g.computeBoundingSphere();
  return g;
}

/** Une forme et toutes ses places. Les places proches sont recopiées en tête des tampons, les autres ne coûtent rien. */
class Lot {
  constructor(geo, loin) { this.geo = geo; this.loin = loin; this.M = []; this.C1 = []; this.C2 = []; this.mesh = null; }
  ajouter(m, c1, c2) { this.M.push(...m.elements); this.C1.push(c1[0], c1[1], c1[2], c1.m ?? MATIERES.laine); this.C2.push(c2[0], c2[1], c2[2], c2.m ?? MATIERES.laine); }
  finir(nom, T) {
    this.n = this.M.length / 16; this.M = Float32Array.from(this.M); this.C1 = Float32Array.from(this.C1); this.C2 = Float32Array.from(this.C2);
    const o = (this.mesh = new THREE.InstancedMesh(this.geo, this.loin ? T.loin : T.pres, this.n)), tampon = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(this.n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
    o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.t1 = tampon(4); this.t2 = tampon(4); this.geo.setAttribute('aTeinte1', this.t1); this.geo.setAttribute('aTeinte2', this.t2);
    o.name = `serie ${nom}`; o.count = 0; o.visible = false; if (!this.loin) o.renderOrder = -50; /* avant les murs : ce qui est derrière n’est pas peint */ o.receiveShadow = true; o.frustumCulled = false; o.matrixAutoUpdate = false;
    this.triangles = this.geo.attributes.position.count / 3; return o;
  }
  regler(p, w) {
    const min = this.loin ? PORTEES.relais[0] - MARGE : -1, max = (this.loin ? PORTEES.loin[1] : PORTEES.pres[1]) + MARGE, a2 = min < 0 ? -1 : min * min, b2 = max * max, M = this.M, o = this.mesh, T = o.instanceMatrix.array, A = this.t1.array, B = this.t2.array; let n = 0;
    for (let i = 0; i < this.n; i++) {
      const e = i * 16, x = M[e + 12] - p.x, y = M[e + 13] - p.y, z = M[e + 14] - p.z, d = x * x + y * y + z * z; if (d > b2 || d < a2 || (d > DOS2 && (x * w.x + y * w.y + z * w.z) < COTE * Math.sqrt(d))) continue;
      const f = n * 16, u = i * 4, v = n * 4; for (let k = 0; k < 16; k++) T[f + k] = M[e + k];
      for (let k = 0; k < 4; k++) { A[v + k] = this.C1[u + k]; B[v + k] = this.C2[u + k]; } n++;
    }
    o.count = n; o.visible = n > 0; if (!n) return;
    for (const a of [o.instanceMatrix, this.t1, this.t2]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
  }
}

const NOIR = [0, 0, 0], UN = [1, 1, 1], Q = new THREE.Quaternion(), E = new THREE.Euler(), HAUT = new THREE.Vector3(), TAILLE = new THREE.Vector3(), LOCAL = new THREE.Matrix4(), MONDE = new THREE.Matrix4();
const couleur = (v, m) => { const c = [v[0], v[1], v[2]]; c.m = m; return c; };

export class Series {
  constructor(base = 0) { this.base = base; this.lots = new Map(); this.x = this.y = this.z = Infinity; this.v = new THREE.Vector3(); this.triangles = 0; }
  /**
   * `variantes` : nombre de formes différentes ; `hasard` (0 à 1) choisit laquelle. `sansLoin` : objet qui ne se voit que de près.
   * Les objets lointains partagent tous la première variante.
   */
  poser(B, cle, { x = 0, y = 0, z = 0, ry = 0, ech = UN, variantes = 1, hasard = 0 }, t1, t2, dessiner) {
    const a = rvb(t1), b = rvb(t2 ?? NOIR), rang = Math.min(variantes - 1, Math.floor(hasard * variantes)), nom = cle, sansLoin = !B.d.loin;
    LOCAL.compose(HAUT.set(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), TAILLE.set(ech[0], ech[1], ech[2])); MONDE.multiplyMatrices(B.repere.m, LOCAL);
    const dessins = (r) => [[NOIR, NOIR], [UN, NOIR], [NOIR, UN]].map(([u, v]) => { const M = new Modele(r); dessiner(M, couleur(u, TEINTE1), couleur(v, TEINTE2)); M.d.joindre(M.g).joindre(M.f); M.d.loin.joindre(M.g.loin); return M.d; });
    const pres = `${nom}|${rang}`, loin = `${nom}|loin`;
    if (!this.lots.has(pres)) this.lots.set(pres, new Lot(geometrie(dessins(rang)), false));
    if (!sansLoin && !this.lots.has(loin)) this.lots.set(loin, new Lot(geometrie(dessins(0).map((m) => m.loin)), true));
    this.lots.get(pres).ajouter(MONDE, a, b); if (!sansLoin) this.lots.get(loin).ajouter(MONDE, a, b);
    return this;
  }
  finaliser(groupe) {
    const T = matieresDeSerie(this.base);
    for (const [nom, l] of this.lots) { if (!l.geo) { this.lots.delete(nom); continue; } groupe.add(l.finir(nom, T)); this.triangles += l.triangles; }
    this.liste = [...this.lots.values()]; return this;
  }
  /** À appeler à chaque image : ne refait les listes que si l'œil a bougé ou tourné. */
  regler(camera) {
    const p = camera.position, v = camera.getWorldDirection(REGARD), x = p.x - this.x, y = p.y - this.y, z = p.z - this.z; if (x * x + y * y + z * z < 0.36 && v.dot(this.v) > TOUR) return; this.x = p.x; this.y = p.y; this.z = p.z; this.v.copy(v);
    for (let i = 0; i < this.liste.length; i++) this.liste[i].regler(p, v);
  }
}
