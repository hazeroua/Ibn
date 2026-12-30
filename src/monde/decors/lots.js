/**
 * Le décor fixe, réuni par matière : trois lots, donc trois appels de dessin, quel que soit le nombre d'objets montrés.
 *   ombre   ce qui dépasse trente centimètres, de près : le seul lot qui projette une ombre
 *   fixe    les petits objets, et tout ce qui est loin        plantes   contours découpés, sans ombre
 * Rien n'est recalculé par image : montrer ou cacher un objet ne change qu'une case.
 */
import * as THREE from 'three';
import { Etabli } from './etabli.js';
import { objet } from './catalogue.js';
import { matiereDecor } from './matiere.js';

export const SIMPLE = 15, MENU = 40, PETIT = 0.3; // mètres : forme simple au-delà ; plus de petits objets au-delà ; hauteur d'un petit objet

/** Une direction tient dans quatre octets au lieu de douze. */
function serrer(n) { const s = new Int8Array(n.count * 4); for (let i = 0; i < n.count; i++) for (let k = 0; k < 3; k++) s[i * 4 + k] = Math.round(n.array[i * 3 + k] * 127); return new THREE.BufferAttribute(s, 4, true); }

/** Un lot : des formes, puis des places où elles se montrent. Tout se prépare avant `finir`, qui réserve la mémoire une fois. */
export function creerLot(nom, matiere, { ombre = false, ordre = 0, trier = true } = {}) {
  const formes = [], places = [], C = new THREE.Color(), UN = new THREE.Matrix4(); let lot = null, montrees = 0;
  return {
    get maille() { return lot; }, get places() { return places.length; },
    forme(geo) { if (!geo?.index?.count) return -1; geo.setAttribute('normal', serrer(geo.attributes.normal)); return formes.push(geo) - 1; },
    place(forme) { return forme < 0 ? -1 : places.push(forme) - 1; },
    finir(parent) {
      if (!places.length) return; let s = 0, n = 0; for (const g of formes) { s += g.attributes.position.count; n += g.index.count; }
      lot = new THREE.BatchedMesh(places.length, s, n, matiere); lot.name = nom; lot.castShadow = ombre; lot.receiveShadow = true; lot.renderOrder = ordre; lot.sortObjects = false; lot.perObjectFrustumCulled = trier; lot.frustumCulled = false; lot.matrixAutoUpdate = false; lot.visible = false;
      const ids = formes.map((g) => { const id = lot.addGeometry(g); g.dispose(); return id; }); formes.length = 0; for (let i = 0; i < places.length; i++) { lot.addInstance(ids[places[i]]); lot.setMatrixAt(i, UN); lot.setVisibleAt(i, false); places[i] = 0; } parent.add(lot);
    },
    poser(i, m) { if (i >= 0) lot.setMatrixAt(i, m); },
    teindre(i, r, v, b) { if (i >= 0) lot.setColorAt(i, C.setRGB(r, v, b)); },
    montrer(i, oui) { if (i < 0 || places[i] === +oui) return; places[i] = +oui; lot.setVisibleAt(i, oui); montrees += oui ? 1 : -1; lot.visible = montrees > 0; },
  };
}

const BOITES = new Map();
/** Encombrement propre d'un objet, une fois posé : [x0, y0, z0, x1, y1, z1]. */
export function encombrement(nom, { a, y, sale, ...o } = {}) {
  const cle = nom + JSON.stringify(o); let b = BOITES.get(cle); if (b) return b; const { t = 1, rx = 0, rz = 0, ...options } = o, A = new Etabli({ finesse: 2, graine: 5 }); A.poser(0, 0, 0, 0, rx, rz); if (t !== 1) A.taille(t); objet(A, nom, options); A.fin();
  b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const e of [A, A.plantes]) if (e) for (let i = 0; i < e.p.length; i++) { const k = i % 3; b[k] = Math.min(b[k], e.p[i]); b[k + 3] = Math.max(b[k + 3], e.p[i]); } BOITES.set(cle, b); return b;
}
const hauteur = (nom, o) => { const b = encombrement(nom, o); return Math.max(0, b[4] - b[1]); };
/** Ce qui est grand mais que l'on traverse : pendu, souple, creux ou trop mince. */
const TRAVERSABLE = /auvent|appentis|linge|_pendu|chapelets|robes|fil|peaux$|echeveau|bride|ligne_attache|abri_|epineux|cabane|perche|natte|echafaud|touffe|herbes|roseaux|pot_vert|foin|branchages|pelle|balai|couffin|cage|trepied/;
/** Les gros objets d'une scène que ses solides ne couvrent pas : une boîte chacun. Un petit objet n'arrête personne. */
export function solidesOublies(S) {
  const deja = S.solides ?? [], l = [];
  for (const [n, x, z, o = {}] of S.objets) {
    if (TRAVERSABLE.test(n)) continue; const b = encombrement(n, o), dx = (b[3] - b[0]) / 2, dz = (b[5] - b[2]) / 2, y = o.y ?? 0; if (!(y + b[1] < 0.3 && y + b[4] > 0.5 && Math.min(dx, dz) > 0.17) || deja.some(([sx, sz, ex, ez]) => Math.abs(x - sx) < ex + 0.25 && Math.abs(z - sz) < ez + 0.25)) continue;
    const m = (dx + dz) / 2; l.push(o.a === undefined ? [x, z, m * 0.85, m * 0.85, y + b[4]] : [x, z, dx * 0.9, Math.min(dz, /mur/.test(n) ? 0.3 : dz) * 0.9, y + b[4], o.a]);
  }
  return l;
}
/** Sépare les grands des petits ; chacun garde son rang, donc le même tirage au sort. */
export function separer(objets) { const grands = [], petits = []; objets.forEach(([n, x, z, o], i) => (hauteur(n, o) < PETIT ? petits : grands).push([n, x, z, o, i])); return [grands, petits]; }

export function creerLots(nom, ordre, trier) { return { ombre: creerLot(nom, matiereDecor(), { ombre: true, ordre, trier }), fixe: creerLot(nom + ', au loin', matiereDecor(), { ordre: ordre + 1, trier }), plantes: creerLot(nom + ', plantes', matiereDecor({ transparence: true }), { ordre: ordre + 1, trier }) }; }
