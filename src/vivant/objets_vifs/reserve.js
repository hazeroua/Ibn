/**
 * La réserve : toutes les formes dans un seul lot, donc un seul appel de dessin pour tous les objets vifs (et un par carte d'ombre).
 * M, P, Q servent de brouillons ; aucune allocation par image.
 */
import * as THREE from 'three';
import { matiereDecor } from '../../monde/decors/matiere.js';
import { fabriquer } from './formes.js';

const MAX = 330, VUE = 36, M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), T = new THREE.Vector3(1, 1, 1), C = new THREE.Color();

export function creerReserve(ctx) {
  const geos = fabriquer(); let sommets = 0, indices = 0; for (const n in geos) { sommets += geos[n].attributes.position.count; indices += geos[n].index.count; }
  const lot = new THREE.BatchedMesh(MAX, sommets, indices, matiereDecor()), ids = {}; for (const n in geos) ids[n] = lot.addGeometry(geos[n]);
  lot.name = 'objets vifs'; lot.castShadow = lot.receiveShadow = true; lot.sortObjects = false; lot.frustumCulled = false; ctx.scene.add(lot);
  const libres = [], X = new Float32Array(MAX), Z = new Float32Array(MAX), voulu = new Uint8Array(MAX), montre = new Uint8Array(MAX); let tour = 0, faites = 0;
  const appliquer = (i) => { const c = ctx.camera.position, oui = voulu[i] && (c.x - X[i]) ** 2 + (c.z - Z[i]) ** 2 < VUE * VUE ? 1 : 0; if (oui !== montre[i]) { montre[i] = oui; lot.setVisibleAt(i, !!oui); } };
  return {
    lot, geos, sommets, triangles: indices / 3,
    /** Une pièce de plus. `teinte` : 0,85 à 1,15 ; deux paniers ne sont jamais du même alfa. */
    piece(nom, teinte = 1) {
      let i; if (libres.length) { i = libres.pop(); lot.setGeometryIdAt(i, ids[nom]); } else { if (faites >= MAX) return -1; i = lot.addInstance(ids[nom]); faites++; }
      lot.setColorAt(i, C.setRGB(teinte, teinte * (0.98 + 0.02 * teinte), teinte * 0.99)); voulu[i] = 1; montre[i] = 2; X[i] = Z[i] = 1e6; appliquer(i); return i;
    },
    /** La même forme, seule, pour la tenir en main. */
    maille(nom) { const m = new THREE.Mesh(geos[nom], matiereDecor()); m.name = 'en main : ' + nom; m.castShadow = m.receiveShadow = true; return m; },
    rendre(i) { if (i < 0) return; voulu[i] = 0; appliquer(i); libres.push(i); },
    forme(i, nom) { lot.setGeometryIdAt(i, ids[nom]); },
    montrer(i, oui) { voulu[i] = oui ? 1 : 0; appliquer(i); },
    /** Place une pièce : position, puis rotation y, x, z. */
    poser(i, x, y, z, ry = 0, rx = 0, rz = 0) { X[i] = x; Z[i] = z; lot.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), T)); appliquer(i); },
    /** Place une pièce d'après un corps du solveur. */
    suivre(i, S, b) { const p = b * 3, q = b * 4; X[i] = S.P[p]; Z[i] = S.P[p + 2]; lot.setMatrixAt(i, M.compose(P.set(S.P[p], S.P[p + 1], S.P[p + 2]), Q.set(S.Q[q], S.Q[q + 1], S.Q[q + 2], S.Q[q + 3]), T)); },
    /** Au loin, rien n'est dessiné. Un huitième des pièces par image. */
    maj() { for (let i = tour; i < faites; i += 8) appliquer(i); tour = (tour + 1) % 8; },
  };
}
