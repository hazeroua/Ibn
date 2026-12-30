// Ce que l'on fabrique : couches d'images, arbres et arbustes, herbes, pierres. Ajouter un scan = une ligne ici.
const quart = (k) => ({ x: (k % 2) * 512, y: (k >> 1) * 512, t: 512 }), plein = { x: 0, y: 0, t: 1024 };
const image = (modele, materiau, place, plus = {}) => ({ modele, materiau, ...place, ...plus });

/**
 * L'ordre fait le numéro de couche. images : photos rangées telles quelles.
 * regle : { neutre: ramène à un gris moyen (la teinte vient alors du jeu), mult, sat, revers: [r, v, b, part] }
 */
export const COUCHES = [
  { nom: 'tronc_a', images: [image('island_tree_02', 0, plein, { regle: { mult: [1.02, 1, 0.96], sat: 0.75 } })] },
  { nom: 'tronc_b', images: [image('island_tree_01', 0, plein, { regle: { mult: [1.02, 1, 0.96], sat: 0.75 } })] },
  { nom: 'tronc_c', images: [image('tree_small_02', 2, plein, { regle: { sat: 0.85 } })] },
  { nom: 'ecorces', images: [image('island_tree_01', 2, quart(0), { regle: { sat: 0.7 } }), image('searsia_burchellii', 1, quart(1)), image('didelta_spinosa', 0, quart(2)), image('tree_small_02', 0, quart(3))] },
  { nom: 'olivier', regle: { mult: [0.98, 1.0, 1.02], sat: 0.5, revers: [0.62, 0.67, 0.58, 0.8] } },
  { nom: 'pistachier', regle: { mult: [1.06, 1.02, 0.86], sat: 0.85, revers: [0.45, 0.52, 0.36, 0.35] } },
  { nom: 'caroubier', regle: { mult: [0.94, 0.98, 0.86], sat: 0.8, revers: [0.42, 0.47, 0.32, 0.4] } },
  { nom: 'lentisque', regle: { mult: [0.90, 0.92, 0.78], sat: 0.85, revers: [0.45, 0.50, 0.34, 0.4] } },
  { nom: 'resineux' }, { nom: 'grands' }, { nom: 'garrigue', regle: { sat: 0.75 } },
  { nom: 'herbes_a', images: [image('grass_medium_01', 0, quart(0), { ajoure: true, regle: { neutre: 1, sat: 0.45 } }), image('grass_medium_02', 0, quart(1), { ajoure: true, regle: { neutre: 1, sat: 0.45 } }), image('dandelion_01', 0, quart(2), { ajoure: true }), image('weed_plant_02', 0, quart(3), { ajoure: true, regle: { mult: [1.05, 1.0, 0.85] } })] },
  { nom: 'herbes_b', images: [image('grass_bermuda_01', 0, quart(0), { ajoure: true, regle: { neutre: 1, sat: 0.45 } }), image('flower_ursinia', 0, quart(1), { ajoure: true }), image('shrub_01', 0, quart(2), { ajoure: true }), image('shrub_02', 0, quart(3), { ajoure: true })] },
  { nom: 'silhouettes', regle: { sat: 0.9 } },
  { nom: 'falaise_a', images: [image('namaqualand_cliff_01', 0, plein)] }, { nom: 'falaise_b', images: [image('namaqualand_cliff_02', 0, plein)] },
  { nom: 'paroi_a', images: [image('rock_face_01', 0, plein, { regle: { sat: 0.8 } })] }, { nom: 'paroi_b', images: [image('rock_face_02', 0, plein, { regle: { sat: 0.8 } })] },
  { nom: 'bloc_a', images: [image('namaqualand_boulder_04', 0, plein, { regle: { sat: 0.55 } })] }, { nom: 'bloc_b', images: [image('namaqualand_boulder_02', 0, plein, { regle: { sat: 0.7 } })] },
  { nom: 'pierres', images: [image('boulder_01', 0, quart(0), { regle: { sat: 0.8 } }), image('namaqualand_boulder_06', 0, quart(1), { regle: { sat: 0.65 } }), image('namaqualand_boulders_01', 0, quart(2)), image('namaqualand_rocks_01', 0, quart(3), { regle: { sat: 0.7 } })] },
  { nom: 'mort', images: [image('dead_tree_trunk_02', 0, quart(0)), image('bark_debris_01', 0, quart(1)), image('shrub_04', 0, quart(2), { ajoure: true }), image('wild_rooibos_bush', 1, quart(3), { ajoure: true })] },
];
export const numero = (nom) => COUCHES.findIndex((c) => c.nom === nom);
const SEIZE = Array.from({ length: 16 }, (_, k) => [k % 4, k >> 2]);
const cases = (couche, de, n) => ({ couche, cases: SEIZE.slice(de, de + n) });

/**
 * Arbres et arbustes. bois : [matériau, couche, place]. tronc et branches : triangles par niveau. bouquets : nombre par niveau.
 * photos : cellules fines puis larges. cellules : emprunte les rameaux d'une autre espèce ou de brins.mjs. etroit : affine les feuilles.
 */
export const ARBRES = {
  olivier_a: { modele: 'island_tree_02', noeud: /./, tronc: [0, 'tronc_a', plein], branches: [2, 'ecorces', quart(0)], feuilles: [1], etroit: 0.32, triTronc: [7000, 900], triBranches: [6500, 500], bouquets: [2300, 430], photos: [cases('olivier', 0, 5), cases('olivier', 5, 3)], socle: 0.06 },
  olivier_b: { modele: 'island_tree_01', noeud: /./, tronc: [0, 'tronc_b', plein], branches: [2, 'ecorces', quart(0)], feuilles: [1], etroit: 0.32, triTronc: [7000, 900], triBranches: [7000, 500], bouquets: [2700, 480], photos: [cases('olivier', 8, 5), cases('olivier', 13, 3)], socle: 0.06 },
  pistachier: { modele: 'tree_small_02', noeud: /./, tronc: [2, 'tronc_c', plein], branches: [0, 'ecorces', quart(3)], feuilles: [1], triTronc: [5000, 700], triBranches: [6000, 500], bouquets: [2100, 420], photos: [cases('pistachier', 0, 10), cases('pistachier', 10, 6)] },
  caroubier: { modele: 'searsia_burchellii', noeud: /large/, branches: [1, 'ecorces', quart(1)], feuilles: [0, 2], triBranches: [9000, 900], bouquets: [2400, 460], photos: [cases('caroubier', 0, 6), cases('caroubier', 6, 3)] },
  caroubier_b: { modele: 'searsia_burchellii', noeud: /medium/, branches: [1, 'ecorces', quart(1)], feuilles: [0, 2], triBranches: [7000, 800], bouquets: [1700, 360], photos: [cases('caroubier', 9, 4), cases('caroubier', 13, 3)] },
  lentisque_a: { modele: 'searsia_lucida', noeud: /_a_/, branches: [0, 'ecorces', quart(1)], feuilles: [1, 2], triBranches: [2600, 260], bouquets: [900, 190], photos: [cases('lentisque', 0, 6), cases('lentisque', 6, 3)] },
  lentisque_c: { modele: 'searsia_lucida', noeud: /_c_/, branches: [0, 'ecorces', quart(1)], feuilles: [1, 2], triBranches: [2000, 200], bouquets: [700, 150], photos: [cases('lentisque', 9, 3), cases('lentisque', 12, 2)] },
  lentisque_e: { modele: 'searsia_lucida', noeud: /_e_/, branches: [0, 'ecorces', quart(1)], feuilles: [1, 2], triBranches: [900, 100], bouquets: [330, 90], photos: [cases('lentisque', 14, 1), cases('lentisque', 15, 1)] },
  laurier: { modele: 'othonna_cerarioides', noeud: /_a$/, branches: [0, 'ecorces', quart(1), 'coin'], feuilles: [1], triBranches: [2200, 260], bouquets: [1000, 200], photos: [cases('garrigue', 0, 3), cases('garrigue', 3, 1)] },
  epineux_a: { modele: 'wild_rooibos_bush', noeud: /_a$/, branches: [2, 'ecorces', quart(1), 'coin'], feuilles: [1, 0], triBranches: [1500, 200], bouquets: [420, 110], photos: [cases('garrigue', 4, 3), cases('garrigue', 7, 1)] },
  epineux_b: { modele: 'wild_rooibos_bush', noeud: /_b$/, branches: [2, 'ecorces', quart(1), 'coin'], feuilles: [1, 0], triBranches: [900, 120], bouquets: [200, 60], photos: [cases('garrigue', 8, 2), cases('garrigue', 10, 1)] },
  figuier: { modele: 'didelta_spinosa', noeud: /large/, branches: [0, 'ecorces', quart(2)], mele: 0.34, triBranches: [6000, 600], bouquets: [620, 200], cellules: ['figuier', 'grands', [[0, 1], [1, 1], [2, 1], [3, 1]]], ampleur: 1.5 },
  tamaris: { modele: 'searsia_lucida', noeud: /_b_/, branches: [0, 'ecorces', quart(1)], feuilles: [1, 2], triBranches: [3000, 300], bouquets: [700, 200], cellules: ['tamaris', 'grands', [[0, 2], [1, 2], [2, 2], [3, 2]]], ampleur: 1.7 },
  pin: { modele: 'tree_small_02', noeud: /./, tronc: [2, 'tronc_c', plein], branches: [0, 'ecorces', quart(3)], feuilles: [1], triTronc: [5000, 700], triBranches: [6000, 500], bouquets: [1500, 380], cellules: ['pin', 'resineux', [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]]], ampleur: 1.35 },
  mort: { modele: 'searsia_burchellii', noeud: /medium/, branches: [1, 'ecorces', quart(1)], feuilles: [0, 2], triBranches: [12000, 1200], bouquets: [0, 0], photos: null },
};
/** Espèces dont la charpente aussi est modelée (voir charpentes.mjs). */
export const MODELES = { cypres: { cellules: ['cypres', 'resineux', [[0, 2], [1, 2], [2, 2], [3, 2], [0, 3], [1, 3], [2, 3], [3, 3]]] }, palmier: { cellules: ['palme', 'grands', 'bande'] } };

const touffe = (modele, re, couche, k, tri, plus) => ({ modele, noeud: re, couche, place: quart(k), tri, ...plus });
/** Herbes et petites plantes : le maillage du scan, réduit ; `silhouette` : sa case pour le lointain. genre 2 : teinte donnée par le jeu. */
export const HERBES = {
  gazon_a: touffe('grass_medium_01', /large_a/, 'herbes_a', 0, [2600, 700], { genre: 2 }), gazon_b: touffe('grass_medium_01', /mid_a/, 'herbes_a', 0, [1100, 320], { genre: 2 }),
  epi_a: touffe('grass_medium_01', /tall_a/, 'herbes_a', 0, [290, 120], { genre: 2 }), epi_b: touffe('grass_medium_01', /tall_b/, 'herbes_a', 0, [310, 120], { genre: 2 }),
  touffe_a: touffe('grass_medium_02', /_d$/, 'herbes_a', 1, [1300, 340], { genre: 2 }), touffe_b: touffe('grass_medium_02', /_e$/, 'herbes_a', 1, [1100, 300], { genre: 2 }), touffe_c: touffe('grass_medium_02', /_b$/, 'herbes_a', 1, [900, 240], { genre: 2 }),
  pissenlit: touffe('dandelion_01', /_c_/, 'herbes_a', 2, [900, 220]), rosette_a: touffe('weed_plant_02', /_a_/, 'herbes_a', 3, [900, 220]), rosette_b: touffe('weed_plant_02', /_c_/, 'herbes_a', 3, [600, 160]),
  fleur_a: touffe('flower_ursinia', /_b_/, 'herbes_b', 1, [1700, 420]), fleur_b: touffe('flower_ursinia', /_d_/, 'herbes_b', 1, [900, 240]),
  jeune: touffe('shrub_04', /./, 'mort', 2, [5000, 1300]), tige_a: touffe('shrub_02', /_a$/, 'herbes_b', 3, [3200, 900]), tige_b: touffe('shrub_02', /_d$/, 'herbes_b', 3, [2400, 700]),
};
const pierre = (modele, re, couche, place, tri) => ({ modele, noeud: re, couche, place, tri });
export const PIERRES = {
  falaise_a: pierre('namaqualand_cliff_01', /./, 'falaise_a', plein, [9000, 2200, 420]), falaise_b: pierre('namaqualand_cliff_02', /./, 'falaise_b', plein, [14000, 3200, 600]),
  paroi_a: pierre('rock_face_01', /./, 'paroi_a', plein, [7000, 1700, 320]), paroi_b: pierre('rock_face_02', /./, 'paroi_b', plein, [7000, 1700, 320]),
  bloc_a: pierre('namaqualand_boulder_04', /./, 'bloc_a', plein, [4500, 1000, 160]), bloc_b: pierre('namaqualand_boulder_02', /./, 'bloc_b', plein, [5500, 1200, 180]),
  bloc_c: pierre('boulder_01', /./, 'pierres', quart(0), [4500, 1000, 150]), bloc_d: pierre('namaqualand_boulder_06', /./, 'pierres', quart(1), [3000, 700, 110]),
  pierre_a: pierre('namaqualand_boulders_01', /_a$/, 'pierres', quart(2), [1400, 320, 50]), pierre_b: pierre('namaqualand_boulders_01', /_b$/, 'pierres', quart(2), [1400, 320, 50]),
  caillou_a: pierre('namaqualand_rocks_01', /_a$/, 'pierres', quart(3), [500, 110, 24]), caillou_b: pierre('namaqualand_rocks_01', /_b$/, 'pierres', quart(3), [500, 110, 24]), caillou_c: pierre('namaqualand_rocks_01', /_c$/, 'pierres', quart(3), [500, 110, 24]), caillou_d: pierre('namaqualand_rocks_01', /_d$/, 'pierres', quart(3), [500, 110, 24]),
  tronc_mort: pierre('dead_tree_trunk_02', /./, 'mort', quart(0), [6000, 1300, 200]), debris_a: pierre('bark_debris_01', /_a$/, 'mort', quart(1), [420, 100, 20]), debris_b: pierre('bark_debris_01', /_c$/, 'mort', quart(1), [420, 100, 20]), debris_c: pierre('bark_debris_01', /_d$/, 'mort', quart(1), [420, 100, 20]),
};
/** Plantes sèches entièrement modelées, plates, posées en éventail : cases de la couche silhouettes. */
export const SECHES = { chardon: [[0, 0], [1, 0], [2, 0]], fenouil: [[3, 0], [0, 1], [1, 1]], folle: [[2, 1], [3, 1], [0, 2]], ferule: [[1, 2], [2, 2]] };
