/**
 * Le souk déborde : ce que chaque marchand sort devant sa boutique le matin et rentrera le soir. Statut [P].
 *
 * ETALS : x le long de la boutique (2,3 m), z de la boutique vers l'allée (1,5 m). Le marchand se tient au milieu, contre son
 * comptoir : rien de haut entre x = -0,45 et 0,45 avant z = 0,95, seulement des paniers bas à ses pieds, côté allée.
 * Sur chaque étal, l'étoffe pliée qu'il jettera sur sa marchandise avant de partir prier.
 * PENDUS : au-dessus de la tête, dans l'ouverture ou d'un pilier à l'autre (5,6 m).
 */
/** L'étoffe de l'absence : pliée en quatre, toujours à portée de main. */
const etoffe = (x, z, y = 0) => ['pile_tissus', x, z, { y, n: 2, l: 0.36, a: 0.2 }];

export const ETALS = {
  s_fruits: { l: 2.3, d: 1.5, objets: [['caisse', -0.82, 0.35, { a: 0.05, t: 1.1 }], ['couffin', -0.82, 0.35, { y: 0.36, plein: 'dattes', k: 0.28 }], ['melons', -0.78, 1.0, { n: 11, k: 0.34 }], ['caisse', 0.82, 0.32, { a: -0.1, t: 1.1 }], ['couffin', 0.82, 0.32, { y: 0.36, plein: 'noix', k: 0.28 }], ['couffin', 0.88, 0.88, { plein: 'oignon', k: 0.28, h: 0.3 }], ['couffin', 0.6, 1.28, { plein: 'navet', k: 0.24 }], ['couffin', -0.1, 1.22, { plein: 'olives', k: 0.25, h: 0.2 }], ['balance', 0.3, 1.0, { y: 0.02 }], etoffe(1.0, 0.3, 0.72)] },
  s_epices: { l: 2.3, d: 1.5, objets: [['sac', -0.85, 0.32, { ouvert: 'epice', h: 0.78, k: 0.29 }], ['sac', -0.7, 0.88, { ouvert: 'safran', h: 0.6, k: 0.27 }], ['sac', -0.98, 1.28, { ouvert: 'sel', h: 0.42, k: 0.24 }], ['sac', 0.82, 0.32, { ouvert: 'pois', h: 0.8, k: 0.29 }], ['sac', 0.92, 0.9, { ouvert: 'orge', h: 0.58, k: 0.27 }], ['sac', 0.5, 1.2, { ouvert: 'epice', h: 0.4, k: 0.24 }], ['couffin', -0.15, 1.25, { plein: 'safran', k: 0.23 }], ['mortier', -0.4, 1.15, { t: 1.2 }], etoffe(0.62, 0.55, 0.5), ['tabouret', 0.62, 0.55, {}]] },
  s_etoffes: { l: 2.3, d: 1.5, objets: [['pile_tissus', -0.82, 0.32, { n: 13, a: 0.04, soie: true }], ['pile_tissus', -0.85, 0.85, { n: 8, a: -0.1 }], ['tapis_roule', -0.5, 1.3, { a: 0.1, l: 1.2 }], ['pile_tissus', 0.8, 0.35, { n: 11, a: 0.06 }], ['rouleau_soie', 0.82, 0.9, { y: 0.12, a: 0.15, l: 0.55, pan: 0.5 }], ['corbeille', 0.55, 1.25, { plein: 'laine', t: 1.3 }], ['tissu_jete', 0, 1.15, { l: 0.7, p: 0.45, soie: true }], ['coussin', 0.95, 1.3, {}]] },
  s_tapis: { l: 2.3, d: 1.5, objets: [['tapis_roule', -1.0, 0.2, { a: 0, rz: 1.46, y: 0.78, l: 1.55 }], ['tapis_roule', -0.76, 0.2, { a: 0, rz: 1.55, y: 0.74, l: 1.45 }], ['tapis_roule', -0.55, 0.22, { a: 0, rz: 1.64, y: 0.82, l: 1.6 }], ['tapis_roule', 0.8, 0.3, { a: 1.5, l: 0.6 }], ['pile_tissus', 0.8, 0.4, { n: 10, l: 0.75, a: 0.05 }], ['tapis_roule', -0.2, 1.05, { a: 0.02, l: 1.9 }], ['tapis_roule', -0.1, 1.3, { a: -0.04, l: 1.8 }], ['tapis_roule', -0.15, 1.17, { a: 0.03, y: 0.23, l: 1.8 }], etoffe(0.8, 0.4, 0.72)] },
  s_cuivres: { l: 2.3, d: 1.5, objets: [['treteau', -0.82, 0.02, { a: 0, l: 0.6, p: 0.75, h: 0.55, garni: [] }], ['aiguiere', -0.95, 0.3, { y: 0.57 }], ['vase_haut', -0.7, 0.45, { y: 0.57 }], ['treteau', 0.82, 0.02, { a: 0, l: 0.6, p: 0.75, h: 0.45, garni: [] }], ['vase_grave', 0.72, 0.35, { y: 0.47 }], ['coupe', 0.98, 0.5, { y: 0.47 }], ['chaudron', -0.8, 1.15, { k: 0.27, h: 0.34, couvercle: true }], ['chaudron', -0.2, 1.2, { k: 0.21, h: 0.2 }], ['chaudron', -0.19, 1.19, { k: 0.17, h: 0.19, y: 0.09, rx: 0.12 }], ['plateau', 0.5, 1.2, { rx: 1.2, y: 0.34, a: 0.1, k: 0.36 }], ['plateau', 0.9, 1.1, { rx: 1.15, y: 0.4, a: -0.15, k: 0.42 }], ['chandelier', 0.2, 1.3, {}], etoffe(-0.82, 0.12, 0.57)] },
  s_poteries: { l: 2.3, d: 1.5, objets: [['colonnes_pots', -0.82, 0.08, { a: 0, n: 2, l: 0.55, h: 9 }], ['grande_jarre', -0.85, 0.95, { h: 0.85 }], ['jarre', -0.5, 1.28, { t: 1.3 }], ['colonnes_pots', 0.82, 0.08, { a: 0, n: 2, l: 0.55, h: 7 }], ['grande_jarre', 0.85, 0.92, { h: 0.65 }], ['pot', 0.45, 1.22, { t: 1.4 }], ['bouteille', 0.12, 1.25, { t: 1.4 }], ['bouteille', -0.12, 1.15, { t: 1.2 }], ['foin', 0, 1.1, { k: 0.5, h: 0.12 }], etoffe(0.45, 0.75)] },
  s_paniers: { l: 2.3, d: 1.5, objets: [['couffin', -0.82, 0.32, { k: 0.31, h: 0.36 }], ['couffin', -0.82, 0.32, { k: 0.28, h: 0.34, y: 0.24 }], ['couffin', -0.82, 0.32, { k: 0.25, h: 0.32, y: 0.48 }], ['couffin', -0.8, 1.0, { k: 0.33, h: 0.42, plein: 'laine' }], ['couffin', 0.82, 0.35, { k: 0.3, h: 0.66 }], ['corbeille', 0.85, 0.95, { t: 1.7 }], ['couffin', 0.35, 1.25, { couche: true, k: 0.25 }], ['couffin', -0.2, 1.2, { k: 0.24, h: 0.22 }], ['tapis_roule', 1.02, 0.12, { a: 0, rz: 1.5, y: 0.7, l: 1.4, couleur: 0x84704a }], etoffe(0.45, 0.7)] },
  s_cuirs: { l: 2.3, d: 1.5, objets: [['pile_peaux', -0.8, 0.42, { n: 9, l: 0.7, a: 1.5 }], ['selle', -0.8, 0.42, { y: 0.5, a: 0.1, t: 0.95 }], ['treteau', 0.82, 0.05, { a: 0, l: 0.62, p: 0.8, h: 0.42, garni: [] }], ['botte', 0.75, 1.2, {}], ['botte', 0.95, 1.25, {}], ['outre', -0.85, 1.15, {}], etoffe(-0.45, 0.85)] },
  s_huile: { l: 2.3, d: 1.5, objets: [['grande_jarre', -0.82, 0.42, { h: 1.1, couvercle: true, forme: 0 }], ['grande_jarre', 0.85, 0.42, { h: 1.05, couvercle: true, forme: 0 }], ['couffin', -0.85, 1.1, { plein: 'olives', k: 0.3, h: 0.3 }], ['couffin', 0.8, 1.08, { plein: 'olives', k: 0.28 }], ['tour_savons', -0.28, 1.22, { h: 0.5, k: 0.2 }], ['cruche_haute', 0.3, 1.2, {}], etoffe(0.85, 0.42, 1.08)] },
  s_livres: { l: 2.3, d: 1.5, objets: [['treteau', -0.8, 0.02, { a: 0, l: 0.65, p: 0.8, h: 0.5, couleur: 0x2f4436, garni: [] }], ['pile_livres', -0.95, 0.3, { y: 0.52, n: 8 }], ['pile_livres', -0.65, 0.5, { y: 0.52, n: 5 }], ['coffre', 0.8, 0.4, { a: 0.1, l: 0.7, ouvert: true }], ['rouleaux', 0.85, 0.95, { n: 9 }], ['tas_livres', -0.75, 1.2, { k: 0.24, n: 5 }], ['natte', 0, 1.2, { a: 0, l: 1.1, p: 0.55 }], ['livre_ouvert', 0.05, 1.2, { y: 0.02, a: 0.1 }], etoffe(0.45, 0.9)] },
  s_ballots: { l: 2.3, d: 1.5, objets: [['ballot', -0.75, 0.42, { a: 1.5, l: 0.8, h: 0.55 }], ['ballot', -0.72, 0.42, { a: 1.6, l: 0.7, y: 0.52, h: 0.45 }], ['sac', 0.8, 0.35, { h: 0.85, k: 0.3 }], ['sac', 0.85, 0.92, { ouvert: 'ble', h: 0.6, k: 0.28 }], ['caisse', -0.75, 1.2, { a: 0.1 }], ['cage', 0.35, 1.2, { k: 0.2, h: 0.36 }], etoffe(-0.75, 1.2, 0.36)] },
};
/** Devant quelle boutique, du nord au sud. null : passage ouvert. */
export const SOUK_OUEST = ['s_epices', 's_paniers', 's_cuivres', null, 's_poteries', 's_cuivres', 's_epices', 's_tapis', 's_ballots', 's_etoffes', 's_fruits', null, 's_cuirs', 's_huile', 's_livres', 's_paniers'];
export const SOUK_EST = ['s_etoffes', 's_fruits', 's_epices', 's_livres', 's_cuirs', null, 's_huile', 's_ballots', 's_tapis', 's_etoffes', 's_paniers', 's_poteries', 's_fruits', 's_cuivres', null, 's_ballots'];

export const PENDUS = {
  p_etoffes: { l: 1.6, objets: [['robes', 0, 0, { a: 0, l: 1.55, h: 2.6, n: 4, avant: 0.8 }]] },
  p_cages: { l: 1.6, objets: [['vannerie_pendue', 0, 0, { a: 0, l: 1.5, h: 2.75, n: 4, cages: true }]] },
  p_cuivres: { l: 1.6, objets: [['cuivres_pendus', 0, 0, { a: 0, l: 1.5, h: 2.55, n: 6 }]] },
  p_laines: { l: 1.6, objets: [['fil_echeveaux', 0, 0, { a: 0, l: 1.55, h: 2.6, n: 6 }]] },
  p_cuirs: { l: 1.6, objets: [['cuirs_pendus', 0, 0, { a: 0, l: 1.55, h: 2.5, n: 10 }]] },
  p_etoffes_ocre: { l: 1.6, objets: [['robes', 0, 0, { a: 0, l: 1.3, h: 2.6, n: 3, avant: 0.58, teintes: [0x9a7428, 0xb9a27a, 0x5f6a3c] }]] },
  p_ail: { l: 1.6, objets: [['chapelets', 0, 0, { a: 0, l: 1.55, h: 2.6, n: 7 }]] },
  p_paniers: { l: 1.6, objets: [['vannerie_pendue', 0, 0, { a: 0, l: 1.5, h: 2.7, n: 4 }]] },
  p_etoffes_bleu: { l: 1.6, objets: [['robes', 0, 0, { a: 0, l: 1.6, h: 2.65, n: 5, avant: 0.92, teintes: [0x2c4a80, 0x6c7f96, 0xc9bda0, 0x34566a] }]] },
  p_melange: { l: 1.6, objets: [['cuivres_pendus', -0.42, 0, { a: 0, l: 0.75, h: 2.55, n: 3 }], ['chapelets', 0.44, 0, { a: 0, l: 0.7, h: 2.6, n: 3 }]] },
  souk_draps: { l: 5.6, objets: [['robes', 0, -0.2, { a: 0, l: 5.5, h: 4.3, n: 7, avant: 1.2 }]] },
  souk_laines: { l: 5.6, objets: [['fil_echeveaux', 0, -0.18, { a: 0, l: 5.5, h: 3.9, n: 17 }], ['chapelets', 0, 0.4, { a: 0, l: 5.5, h: 4.1, n: 13 }]] },
  souk_tapis: { l: 5.6, objets: [['robes', 0, -0.2, { a: 0, l: 5.5, h: 4.4, n: 5, avant: 1.25, teintes: [0x7a2a22, 0x2c3f66, 0x9a7428] }], ['vannerie_pendue', 0, 0.6, { a: 0, l: 5.2, h: 4.2, n: 7, cages: true }]] },
};
