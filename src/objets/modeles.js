/**
 * Fabrique et garde les modèles d'objets.
 *
 *   modele('gourde')                        un Mesh posé sur y = 0, taille réelle, finesse de jeu
 *   modele('gourde', { finesse: 0 })        gros plan, pour l'étoffe du sac
 *   modele('dirham', { graine: 3 })         un autre exemplaire
 * La matière est celle des décors, partagée : aucun programme de plus dans le monde.
 */
import * as THREE from 'three';
import { Etabli } from '../monde/decors/etabli.js';
import { matiereDecor } from '../monde/decors/matiere.js';
import * as sac from './formes_sac.js';
import * as gens from './formes_gens.js';

const FORMES = { figue: sac.figue, huile: sac.huile, corde: sac.corde, calame: sac.calame, licol: sac.licol, de: sac.de, cendre: sac.cendre, pain: sac.pain, lanterne: gens.lanterne, gourde: gens.gourde, lettre: gens.lettre, dirham: gens.dirham, cle: gens.cle, chapelet: gens.chapelet, echec: gens.echec, sardine: gens.sardine };
/** Les photos de matière sont à l'échelle d'un mur : sur un petit objet, on resserre le grain. */
const GRAIN = { figue: 5, huile: 4, corde: 3, calame: 4, licol: 4, de: 6, cendre: 2.6, pain: 4, lanterne: 3, gourde: 2.5, lettre: 1.6, dirham: 6, cle: 5, chapelet: 6, echec: 6, sardine: 4 };
const cache = new Map();

function forme(id, finesse, graine) {
  const cle = `${id}|${finesse}|${graine}`; let g = cache.get(cle); if (g) return g;
  const A = new Etabli({ finesse, graine: graine * 31 + id.length }); FORMES[id](A, { graine, mordue: id === 'figue' && graine === 1 }); A.suivre();
  for (let i = 0, k = GRAIN[id] ?? 1; i < A.u.length / 2; i++) if (!A.o[4 * i]) { A.u[2 * i] *= k; A.u[2 * i + 1] *= k; }
  g = A.geometrie(); g.computeBoundingBox(); cache.set(cle, g); return g;
}

export function modele(id, { finesse = 1, graine = 1, ombre = true } = {}) {
  if (!FORMES[id]) { console.warn(`Objets : modèle inconnu « ${id} »`); return new THREE.Object3D(); }
  const o = new THREE.Mesh(forme(id, finesse, graine), matiereDecor()); o.name = `objet:${id}`; o.castShadow = ombre; o.receiveShadow = true; return o;
}
/** Triangles d'un modèle, pour surveiller le poids. */
export const triangles = (id, finesse = 1) => forme(id, finesse, 1).index.count / 3;
