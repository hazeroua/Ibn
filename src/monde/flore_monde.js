/**
 * Quelle forme pour quelle plante : les noms du placement (vegetation.js, semis.js) deviennent des modèles scannés.
 * Un sujet choisit sa forme, son inclinaison et sa teinte d'après sa place ; deux voisins ne se ressemblent pas.
 */
import * as THREE from 'three';
import { FORMES } from '../coeur/flore.js';
import { Forme3D, Lointains } from '../coeur/flore_lots.js';

/** espèce → [forme, taille (× l'échelle du placement), teinte r v b] ; teinte absente : couleur donnée par le semis. */
const N = [1, 1, 1], VO = [0.84, 0.87, 0.68];
const SORTES = {
  olivierA: [['olivier_a', 1.12, VO], ['olivier_b', 0.86, VO]],
  olivierB: [['olivier_b', 0.92, VO], ['olivier_a', 1.16, VO], ['olivier_a', 1.02, [0.88, 0.9, 0.66]]],
  tordu: [['pistachier', 0.95, N], ['caroubier', 1.2, N], ['caroubier_b', 1.3, N], ['pistachier', 1.1, [1.04, 1, 0.86]]],
  caroubier: [['caroubier', 1.25, N], ['caroubier_b', 1.5, N]], figuier: [['figuier', 1.35, N]], tamaris: [['tamaris', 1.7, N]],
  pin: [['pin', 1.55, [1.5, 1.4, 1.1]], ['pin', 1.35, [1.6, 1.4, 1]]], cypres: [['cypres', 1, [2.1, 1.9, 1.5]], ['cypres', 0.9, [2.3, 1.95, 1.4]]], mort: [['mort', 1.35, N]],
  palmierA: [['palmier_a', 0.95, N], ['palmier_b', 0.95, N]], palmierB: [['palmier_b', 1.02, N], ['palmier_a', 0.88, N]],
  buisson: [['lentisque_a', 0.72, N], ['lentisque_c', 0.9, N], ['lentisque_e', 1.15, N], ['lentisque_e', 0.85, [1.08, 1, 0.82]]],
  laurier: [['laurier', 1.05, N], ['laurier', 0.85, [0.94, 1, 0.9]]],
  epineux: [['epineux_a', 1.35, [2.3, 2.1, 1.7]], ['epineux_b', 1.7, [2.2, 2.1, 1.6]], ['epineux_a', 1.1, [2.7, 2.2, 1.5]], ['tige_b', 0.6, [1.1, 1, 0.82]]],
  chardon: [['chardon', 0.95, N], ['chardon', 0.8, [0.9, 0.88, 0.8]], ['tige_a', 0.5, [1.15, 1, 0.75]]],
  fenouil: [['fenouil', 1, N], ['ferule', 0.95, N], ['tige_b', 0.85, N]], folle: [['folle', 0.85, N], ['folle', 1.05, [1.05, 1, 0.88]]],
  rocher: [['bloc_a', 0.66, N], ['bloc_b', 0.8, N], ['bloc_c', 0.95, [1.3, 1.26, 1.2]], ['bloc_d', 1.3, [1.6, 1.52, 1.4]], ['bloc_c', 0.8, [1.22, 1.2, 1.17]]],
  falaise: [['paroi_a', 0.42, N], ['falaise_a', 0.26, N], ['paroi_b', 0.62, N], ['bloc_a', 0.8, N]],
  brindilles: [['debris_a', 0.8, [1.7, 1.6, 1.5]], ['debris_b', 0.9, [1.6, 1.5, 1.4]], ['debris_c', 0.8, [1.7, 1.55, 1.4]]], troncMort: [['tronc_mort', 0.8, N]],
  caillou: [['caillou_a', 5.2, [1.75, 1.65, 1.5]], ['caillou_b', 5.2, [1.75, 1.65, 1.5]], ['caillou_c', 5.4, [1.75, 1.65, 1.5]], ['caillou_d', 5.4, [1.75, 1.65, 1.5]]],
  pierre: [['pierre_a', 2.9, [1.6, 1.52, 1.4]], ['pierre_b', 2.9, [1.6, 1.52, 1.4]], ['bloc_d', 1.2, [1.6, 1.52, 1.4]]],
  herbe: [['touffe_a', 1.15], ['touffe_b', 0.95], ['touffe_c', 1.5], ['epi_a', 1.2], ['epi_b', 1.2], ['gazon_b', 1.3], ['gazon_a', 1.1]],
  alfa: [['touffe_b', 1.7], ['touffe_a', 1.9]],
  legume: [['rosette_a', 1.7, [0.8, 1, 0.8]], ['jeune', 1.5, [0.8, 1, 0.8]], ['rosette_b', 2.4, N]],
  marguerite: [['fleur_b', 1.1, N], ['fleur_a', 1, N], ['pissenlit', 1.2, N]], coquelicot: [['pissenlit', 1.3, N]],
};

/** Réglages d'affichage : bornes des niveaux (m), capacités, portée des ombres. */
const ARBRE = { bornes: [24, 92], fondu: 7, capacites: [70, 420], ombre: 92, loin: 'arbres' };
const BUISSON = { bornes: [11, 44], fondu: 5, capacites: [90, 460], ombre: 44, loin: 'buissons' };
const HAUTE = { bornes: [10, 44], fondu: 5, capacites: [90, 700], ombre: 26, basse: true, loin: 'buissons' };
const HERBE = { bornes: [5, 26], fondu: 3, capacites: [160, 1500], ombre: 9, basse: true };
const CROIX = { bornes: [16, 120], fondu: 10, capacites: [900, 2200], ombre: 22, basse: true };
const BLOC = { bornes: [14, 55, 300], fondu: 5, capacites: [90, 420, 1600], ombre: 55, pierre: true };
const PIERRE = { bornes: [6, 22, 85], fondu: 3, capacites: [90, 500, 1500], ombre: 22, pierre: true };
const CAILLOU = { bornes: [3.5, 11, 40], fondu: 1.6, capacites: [200, 900, 3000], ombre: 7, pierre: true };
const FALAISE = { bornes: [45, 170, 1500], fondu: 14, capacites: [40, 160, 700], ombre: 100, pierre: true };
const REGLAGES = [
  [/^(olivier|pistachier|caroubier|figuier|tamaris|pin|mort|cypres|palmier)/, ARBRE], [/^(lentisque|laurier|epineux)/, BUISSON], [/^tige/, HAUTE],
  [/^(chardon|fenouil|folle|ferule)$/, CROIX], [/^(falaise|paroi)/, FALAISE], [/^(bloc|tronc_mort)/, BLOC], [/^pierre/, PIERRE], [/^(caillou|debris)/, CAILLOU], [/./, HERBE],
];

const place = (x, z, g) => { const v = Math.sin(x * 12.9898 + z * 78.233 + g * 37.719) * 43758.5453; return v - Math.floor(v); };
const mat = new THREE.Matrix4(), quat = new THREE.Quaternion(), q2 = new THREE.Quaternion(), pos = new THREE.Vector3(), ech = new THREE.Vector3(), axe = new THREE.Vector3(), HAUT = new THREE.Vector3(0, 1, 0);
const DROITS = /^(cypres|palmier)/, PIERRES = /^(bloc|falaise|paroi|pierre|caillou|debris|tronc)/, PAR = 19;

/** Plantes d'une case, rangées par forme. Même usage que l'ancien Semis. */
export class SemisFlore {
  constructor() { this.listes = {}; }
  planter(espece, x, y, z, angle, echelle, r, v, b, normale = null, aplati = 1) {
    if (espece === 'caillou' && echelle > 0.17) espece = 'pierre';
    if (espece === 'rocher' && echelle > 1.75) espece = 'falaise';
    const S = SORTES[espece];
    if (!S) return;
    const h = place(x, z, 1), h2 = place(x, z, 2), h3 = place(x, z, 3), [forme, k, teinte] = S[Math.floor(h * S.length)];
    if (!FORMES.has(forme)) return;
    quat.setFromAxisAngle(HAUT, angle);
    if (normale) quat.premultiply(q2.setFromUnitVectors(HAUT, normale));
    else quat.premultiply(q2.setFromAxisAngle(axe.set(Math.cos(h3 * 6.283), 0, Math.sin(h3 * 6.283)), (/^debris/.test(forme) ? 0.06 : PIERRES.test(forme) ? 0.26 : DROITS.test(forme) ? 0.035 : 0.10) * h2));
    const e = echelle * k, L = (this.listes[forme] ??= []), n = 0.84 + 0.30 * h3;
    if (PIERRES.test(forme)) y -= e * (/^(caillou|pierre|debris)/.test(forme) ? 0.035 : 0.12) * (0.6 + h2); // la terre remonte autour des pierres
    mat.compose(pos.set(x, y, z), quat, ech.set(e * (0.93 + 0.16 * h2), e * (0.92 + 0.18 * h3) * (0.55 + 0.45 * aplati), e * (0.93 + 0.16 * h)));
    for (let i = 0; i < 16; i++) L.push(mat.elements[i]);
    if (teinte) L.push(teinte[0] * n * (0.95 + 0.10 * h2), teinte[1] * n, teinte[2] * n * (1.04 - 0.10 * h2)); else L.push(r, v, b);
  }
  figer() {
    const s = {};
    for (const e in this.listes) {
      const l = this.listes[e], n = l.length / PAR, m = new Float32Array(n * 16), c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { for (let k = 0; k < 16; k++) m[i * 16 + k] = l[i * PAR + k]; for (let k = 0; k < 3; k++) c[i * 3 + k] = l[i * PAR + 16 + k]; }
      s[e] = { n, mat: m, col: c };
    }
    return s;
  }
}

/** Tous les lots du monde. */
export function creerFloreMonde(groupe) {
  const loin = { arbres: new Lointains(groupe, 9000), buissons: new Lointains(groupe, 6000) }, formes = new Map(), K = [0.62, 0.82, 1];
  for (const nom of new Set(Object.values(SORTES).flatMap((s) => s.map((v) => v[0])))) {
    if (!FORMES.has(nom)) continue;
    const r = REGLAGES.find(([m]) => m.test(nom))[1];
    formes.set(nom, new Forme3D(groupe, nom, { ...r, loin: r.loin ? loin[r.loin] : null }));
  }
  const monde = {
    formes, loin,
    regler(niveau) {
      const k = K[niveau];
      for (const f of formes.values()) f.regler(k);
      loin.arbres.regler(ARBRE.bornes[1] * k, ARBRE.fondu, 1e6);
      loin.buissons.regler(BUISSON.bornes[1] * k, BUISSON.fondu, [170, 230, 290][niveau]);
    },
    vider() { for (const f of formes.values()) f.vider(); loin.arbres.vider(); loin.buissons.vider(); },
    /** Range chaque sujet d'une case dans le lot de sa distance. */
    ajouter(blocs, cx, cz, portee) {
      for (const e in blocs) {
        const f = formes.get(e);
        if (!f) continue;
        const { n, mat: M, col } = blocs[e], max = f.loin ? portee : Math.min(portee, f.fin + 9);
        for (let i = 0; i < n; i++) { const d = Math.hypot(M[i * 16 + 12] - cx, M[i * 16 + 14] - cz); if (d < max) f.ajouter(M, i, col, i, d); }
      }
    },
    valider(cx, cz) { for (const f of formes.values()) f.valider(cx, cz); loin.arbres.valider(); loin.buissons.valider(); },
    photographier(renderer) { loin.arbres.photographier(renderer); loin.buissons.photographier(renderer); },
    /** Lots pleins : à surveiller pendant les essais. */
    pleins() {
      const l = [];
      for (const f of formes.values()) f.lots.forEach((t, i) => { if (t.n >= t.max) l.push(f.nom + i); });
      for (const k in loin) if (loin[k].lot.n >= loin[k].max) l.push(k);
      return l;
    },
  };
  monde.regler(1);
  return monde;
}
