// Des centaines de fidèles aux vraies poses. Le squelette de chaque habit joue une fois tous les mouvements ; ses os sont rangés
// dans une image. Ensuite la carte graphique lit la pose de chacun : ici, un fidèle n'est plus qu'une place et un numéro de dessin.
import * as THREE from 'three';
import { rendreImage } from '../../coeur/optique/memoire.js';
import { creerHumain, modeler } from '../humain.js';
import { composer } from '../corps/tenues.js';
import { nouvelleMatiere } from '../corps/matiere.js';
import { NOMS_OS } from '../corps/squelette.js';
import { GESTES } from '../corps/gestes.js';
import { MOUVEMENTS, NOMS_MOUVEMENTS } from './poses.js';
import { lirePieds, peindrePieds } from './pieds.js';

export const CADENCE = 20; // dessins par seconde ; la carte graphique adoucit entre deux
const LARGE = NOMS_OS.length * 3;

/** Premier dessin de chaque mouvement, et nombre de dessins. La marche ferme la bande. */
export const BANDE = {}; let total = 0;
for (const n of NOMS_MOUVEMENTS) { const nb = Math.round(MOUVEMENTS[n].duree * CADENCE) + 1; BANDE[n] = { debut: total, fin: total + nb - 1, nb }; total += nb; }
const PAS_MARCHE = 28; BANDE.marche = { debut: total, fin: total + PAS_MARCHE, nb: PAS_MARCHE + 1 }; total += PAS_MARCHE + 1;
export const DESSINS = total;

/** Fait jouer un mouvement au squelette par le chemin normal des gestes. */
const meneur = { m: null, u: 0, t: 0 };
GESTES.priere_meneur ??= { duree: 1e6, boucle: true, tenu: true, libre: 1e-4, poser(P, u, t, f, c) { if (meneur.m) meneur.m.poser(P, meneur.u, meneur.t, c); } };

const demi = THREE.DataUtils.toHalfFloat;
function* cuire(options, sortie, couche) {
  const H = creerHumain({ ...options, detail: 0, objets: [] }), sq = H.maille.skeleton, etat = { vitesse: 0, auSol: true, vy: 0, assis: false, monte: false, tourne: 0 };
  const ranger = (dessin) => {
    H.groupe.updateMatrixWorld(true); let o = (couche * DESSINS + dessin) * LARGE * 4;
    for (let b = 0; b < NOMS_OS.length; b++) { const W = sq.bones[b].matrixWorld.elements, R = sq.boneInverses[b].elements; for (let l = 0; l < 3; l++) for (let k = 0; k < 16; k += 4) sortie[o++] = demi(W[l] * R[k] + W[l + 4] * R[k + 1] + W[l + 8] * R[k + 2] + W[l + 12] * R[k + 3]); }
  };
  H.geste('priere_meneur');
  for (const nom of NOMS_MOUVEMENTS) {
    const { debut, nb } = BANDE[nom]; meneur.m = MOUVEMENTS[nom]; meneur.t = 3;
    meneur.u = 0; for (let i = 0; i < 14; i++) H.maj(0.1, etat); // l'étoffe se pose avant le premier dessin
    for (let i = 0; i < nb; i++) { meneur.u = i / (nb - 1); meneur.t += 1 / CADENCE; H.maj(1 / CADENCE, etat); ranger(debut + i); }
    yield;
  }
  meneur.m = null; H.geste(null); etat.vitesse = 1.15; for (let i = 0; i < 30; i++) H.maj(0.05, etat);
  // Un cycle de marche exact : on avance jusqu'au passage de la phase par zéro, puis pas à pas
  let avant = H.phase; for (let i = 0; i < 400; i++) { H.maj(0.004, etat); if (H.phase < avant) break; avant = H.phase; }
  const duree = CYCLE / PAS_MARCHE; for (let i = 0; i <= PAS_MARCHE; i++) { ranger(BANDE.marche.debut + i); H.maj(duree, etat); }
  const e = H.taille; H.liberer(); return e;
}
/** Durée d'un cycle de marche à 1,15 m/s. */
export const CYCLE = 1.09;

const GLSL_OS = /* glsl */`
attribute vec4 skinIndex; attribute vec4 skinWeight; attribute vec4 aDessin;
uniform highp sampler2DArray tPoses;
mat4 osDe(int b, int y, int c) { vec4 l0 = texelFetch(tPoses, ivec3(b * 3, y, c), 0), l1 = texelFetch(tPoses, ivec3(b * 3 + 1, y, c), 0), l2 = texelFetch(tPoses, ivec3(b * 3 + 2, y, c), 0); return transpose(mat4(l0, l1, l2, vec4(0.0, 0.0, 0.0, 1.0))); }
mat4 osMele(int y, int c) {
  mat4 m = osDe(int(skinIndex.x), y, c) * skinWeight.x;
  if (skinWeight.y > 0.01) m += osDe(int(skinIndex.y), y, c) * skinWeight.y;
  #ifndef LOINTAIN
    if (skinWeight.z > 0.01) m += osDe(int(skinIndex.z), y, c) * skinWeight.z;
    if (skinWeight.w > 0.01) m += osDe(int(skinIndex.w), y, c) * skinWeight.w;
    return m;
  #else
    return m / max(0.01, skinWeight.x + skinWeight.y);
  #endif
}
mat4 poseLue() {
  float f = floor(aDessin.x); int c = int(aDessin.y + 0.5);
  #ifdef LOINTAIN
    return osMele(int(aDessin.x + 0.5), c);
  #else
    mat4 a = osMele(int(f), c); float k = aDessin.x - f; if (k < 0.02) return a; return a * (1.0 - k) + osMele(int(f) + 1, c) * k;
  #endif
}`;
/** `normales` : faux pour la carte d'ombre, qui n'en a pas. */
const greffer = (textures, normales = true) => (s) => {
  s.uniforms.tPoses = textures; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL_OS);
  if (normales) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nmat4 pose_ = poseLue(); objectNormal = mat3(pose_) * objectNormal;');
  // Personne ici ne passe par le squelette commun : l'étoffe des gens assis et le vent n'ont rien à y faire, et la carte n'accepte que seize attributs
  s.vertexShader = s.vertexShader.replace(/attribute vec3 aAssisP;\s*attribute vec4 aAssisN;/, 'const vec3 aAssisP = vec3(0.0); const vec4 aAssisN = vec4(0.0);').replace('if (libre_ > 0.004)', 'if (false)');
  s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${normales ? '' : 'mat4 pose_ = poseLue();'}\ntransformed = (pose_ * vec4(transformed, 1.0)).xyz;`);
};

/** Le milieu du turban : de l'étoffe, pas un trou noir ; on le voit dès qu'ils s'inclinent. */
function couvrirTete(g, hex) {
  const p = g.attributes.position, c = g.attributes.color, m = g.attributes.aMat; let haut = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) > p.getY(haut)) haut = i; const y = p.getY(haut) - 0.13;
  if (hex) { const k = new THREE.Color(hex); let mt = m ? m.getX(haut) : 0; for (let i = 0; i < p.count; i++) if (p.getY(i) > y - 0.05 && Math.abs(c.getX(i) - k.r) < 0.04 && Math.abs(c.getZ(i) - k.b) < 0.04) { mt = m ? m.getX(i) : 0; break; } for (let i = 0; i < p.count; i++) if (p.getY(i) > y + 0.045 && Math.hypot(p.getX(i), p.getZ(i) + 0.01) < 0.1 && c.getX(i) + c.getY(i) < 0.45 * (k.r + k.g)) { c.setXYZ(i, k.r * 0.72, k.g * 0.7, k.b * 0.66); if (m) m.setX(i, mt); } c.needsUpdate = true; return; }
  for (let i = 0; i < p.count; i++) if (p.getY(i) > y && Math.hypot(p.getX(i), p.getZ(i) + 0.01) < 0.085 && c.getX(i) + c.getY(i) < 0.6 * (c.getX(haut) + c.getY(haut))) { c.setXYZ(i, c.getX(haut) * 0.62, c.getY(haut) * 0.6, c.getZ(haut) * 0.56); if (m) m.setX(i, m.getX(haut)); }
  c.needsUpdate = true;
}

const avances = new Map();
function commencer(habits) {
  let a = avances.get(habits); if (a) return a; const donnees = new Uint16Array(LARGE * DESSINS * 4 * habits.length), tailles = [];
  avances.set(habits, (a = { donnees, tailles, travail: (function* () { for (let i = 0; i < habits.length; i++) tailles.push(yield* cuire(habits[i], donnees, i)); })() })); return a;
}
/** Pendant que le relief se calcule dans d'autres fils, celui-ci fait jouer les mouvements de la prière, par petits bouts. */
export async function avancerModeles(habits) {
  const { travail } = commencer(habits); for (;;) { const t = performance.now(); do { if (travail.next().done) return; } while (performance.now() - t < 12); await new Promise((r) => setTimeout(r)); }
}

/**
 * Prépare les habits (à faire une fois, au chargement).
 * @param {Array<object>} habits options de creerHumain ; pieds nus partout
 */
export function creerFidelesModeles(habits) {
  const { donnees, tailles, travail } = commencer(habits); while (!travail.next().done); // ce que l’avance n’a pas eu le temps de faire
  const texture = new THREE.DataArrayTexture(donnees, LARGE, DESSINS, habits.length); texture.format = THREE.RGBAFormat; texture.type = THREE.HalfFloatType; texture.minFilter = texture.magFilter = THREE.NearestFilter; texture.generateMipmaps = false; texture.needsUpdate = true; rendreImage(texture); avances.delete(habits); // 73 Mo : la carte graphique les a, personne ne les relit
  const u = { value: texture }, g = greffer(u);
  const matiere = [nouvelleMatiere({ nom: 'fideles-loin', simple: true, avant: g }), nouvelleMatiere({ nom: 'fideles', avant: g })]; matiere[0].defines.LOINTAIN = '';
  const ombre = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); ombre.defines = { LOINTAIN: '' }; ombre.onBeforeCompile = greffer(u, false); ombre.customProgramCacheKey = () => 'fideles-ombre';
  const nus = (h) => { const t = composer({ ...h, objets: [] }); t.jambes = { ...t.jambes, chausses: t.peau, bottes: undefined }; if (t.robe && !h.fiche) t.robe = { ...t.robe, rayures: null }; if (h.gilet && t.gilet) t.gilet = { ...t.gilet, couleur: h.gilet }; if (h.bas && t.jambes) t.jambes.couleur = h.bas; if (t.coiffe) t.coiffe = { ...t.coiffe, pan: false }; if (/calotte|foulard/.test(t.coiffe?.type)) t.cheveux = null; return t; }; // sans pan de turban : raide, il pointerait en l'air à chaque inclinaison
  /** Géométrie d'un habit, sans les cibles d'expression : personne ne les verrait. */
  const geometrie = (i, detail) => {
    const s = modeler(nus(habits[i]), detail), q = new THREE.BufferGeometry(); peindrePieds(s, lirePieds(s), true); if (habits[i].fiche ? habits[i].fiche.coiffe?.type === 'turban' : habits[i].tenue === 'marchand') couvrirTete(s, habits[i].fiche && (habits[i].fiche.coiffe.linge?.couleur ?? habits[i].fiche.coiffe.couleur)); // la semelle aussi : on la voit quand ils se prosternent
    for (const n of ['position', 'normal', 'color', 'aMat', 'aRide', 'aTissu', 'skinIndex', 'skinWeight']) if (s.attributes[n]) q.setAttribute(n, s.attributes[n]);
    q.setIndex(s.index); q.userData.triangles = s.index.count / 3; return q;
  };
  return { habits, tailles, texture, matiere, ombre, geometrie, geo: habits.map((_, i) => [geometrie(i, 0), geometrie(i, 1)]) };
}

/** Ombre de contact : un disque sombre au bord fondu, sous chacun. */
function disque() {
  const g = new THREE.BufferGeometry(), p = [0, 0, 0], c = [0, 0, 0, 0.62], x = [], n = 14;
  for (const [r, a] of [[0.24, 0.5], [0.52, 0]]) for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; p.push(Math.cos(t) * r, 0, Math.sin(t) * r); c.push(0, 0, 0, a); }
  for (let i = 0; i < n; i++) { const a = 1 + i, b = 1 + (i + 1) % n; x.push(0, b, a, a, b, b + n, a, b + n, a + n); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(x); return g;
}
let tacheMat = null;
const matiereTache = () => (tacheMat ??= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));

/**
 * Une assemblée : `max` places par habit et par finesse. Chaque fidèle : { x, y, z, angle, habit, dessin, taille, clarte, visible }.
 * maj(camera) range les plus proches en fin, les autres en simple, et saute ceux qui sont hors de l'image.
 */
export function creerAssemblee(modeles, fideles, { pres = 9, ombres = false } = {}) {
  const groupe = new THREE.Group(), lots = [], cone = new THREE.Frustum(), pv = new THREE.Matrix4(), boule = new THREE.Sphere(new THREE.Vector3(), 1.1); groupe.name = 'assemblee';
  modeles.habits.forEach((_, h) => {
    const nb = fideles.filter((f) => f.habit === h).length; if (!nb) { lots.push(null); return; }
    lots.push([0, 1].map((fin) => {
      const n = fin ? Math.min(nb, 24) : nb, g = modeles.geo[h][fin].clone(), a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aDessin', a);
      const m = new THREE.InstancedMesh(g, modeles.matiere[fin], n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = ombres; m.customDepthMaterial = modeles.ombre; groupe.add(m);
      return { m, a, n: 0, max: n };
    }));
  });
  const tache = new THREE.InstancedMesh(disque(), matiereTache(), Math.max(1, fideles.length)); tache.frustumCulled = false; tache.renderOrder = 1; groupe.add(tache);
  let triangles = 0;
  return {
    groupe, fideles, get triangles() { return triangles; },
    /** `cache` : { x0, x1, z0, z1 }, rectangle dont on ne voit pas l'intérieur d'ici : ceux qui y sont ne coûtent rien. */
    maj(camera, tout = false, cache = null) {
      cone.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const c = camera.position;
      for (let i = 0; i < lots.length; i++) if (lots[i]) lots[i][0].n = lots[i][1].n = 0;
      let nt = 0; const TT = tache.instanceMatrix.array;
      for (let i = 0; i < fideles.length; i++) {
        const f = fideles[i]; if (!f.visible || (cache && f.x > cache.x0 && f.x < cache.x1 && f.z > cache.z0 && f.z < cache.z1)) continue; boule.center.set(f.x, f.y + 0.8, f.z); const vu = cone.intersectsSphere(boule), ex = f.x - c.x, ez = f.z - c.z; if (ex * ex + ez * ez < 0.5 && Math.abs(f.y + 1 - c.y) < 1.2) continue; if (!vu && !tout) continue;
        { const j = nt++ * 16, s = Math.sin(f.angle), q = Math.cos(f.angle), l = f.taille, z = l * 1.15; TT[j] = q * l; TT[j + 2] = -s * l; TT[j + 5] = 1; TT[j + 8] = s * z; TT[j + 10] = q * z; TT[j + 12] = f.x + s * 0.06; TT[j + 13] = f.y + 0.012; TT[j + 14] = f.z + q * 0.06; TT[j + 15] = 1; }
        const dx = f.x - c.x, dy = f.y + 1 - c.y, dz = f.z - c.z, L = lots[f.habit], d2 = dx * dx + dy * dy + dz * dz; let l = vu && d2 < pres * pres && L[1].n < L[1].max ? L[1] : L[0];
        const n = l.n++, T = l.m.instanceMatrix.array, j = n * 16, k = f.taille, s = Math.sin(f.angle) * k, q = Math.cos(f.angle) * k, K = l.m.instanceColor.array, A = l.a.array;
        T[j] = q; T[j + 2] = -s; T[j + 5] = k; T[j + 8] = s; T[j + 10] = q; T[j + 12] = f.x; T[j + 13] = f.y; T[j + 14] = f.z; T[j + 15] = 1;
        K[3 * n] = f.r; K[3 * n + 1] = f.v; K[3 * n + 2] = f.b; A[4 * n] = f.dessin; A[4 * n + 1] = f.habit;
      }
      triangles = 0; tache.count = nt; tache.visible = nt > 0; tache.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < lots.length; i++) if (lots[i]) for (const l of lots[i]) { l.m.count = l.n; l.m.visible = l.n > 0; triangles += l.n * l.m.geometry.userData.triangles; if (l.n) { l.m.instanceMatrix.needsUpdate = l.a.needsUpdate = l.m.instanceColor.needsUpdate = true; } }
    },
    liberer() { groupe.removeFromParent(); tache.geometry.dispose(); tache.dispose(); for (const L of lots) if (L) for (const l of L) { l.m.geometry.dispose(); l.m.dispose(); } },
  };
}
