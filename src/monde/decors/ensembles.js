/**
 * Les ensembles : de petits morceaux de rue tout composés, répétés dans la ville par `debord.js`. Statut [P].
 *
 *   nom: { l: largeur le long du mur, d: avancée dans la rue, dur: hauteur du solide (0 : on marche dedans), objets: [[objet, x, z, options], …] }
 * Repère : x le long du mur, z = 0 au mur, +z vers la rue. Aucun ne ressemble à son voisin : `debord.js` les choisit par
 * quartier, les retourne, les décale et change leur teinte.
 *   SOL    posés ou appuyés, trois hauteurs ensemble quand c'est possible
 *   MUR    pendus entre la main et le dessus de la tête, au-dessus des précédents
 *   TRAVERS tendus d'un mur à l'autre (x en travers de la rue)
 */
export const SOL = {
  // ——— Partout : on habite ici ———
  jarres_eau: { l: 1.7, d: 0.75, dur: 0.7, objets: [['grande_jarre', -0.5, 0.36, { h: 1.05, couvercle: true }], ['grande_jarre', 0.12, 0.33, { h: 0.85 }], ['grande_jarre', 0.6, 0.42, { h: 0.62 }], ['cruche_haute', -0.05, 0.72, {}], ['seau', 0.72, 0.7, { plein: 'eau' }], ['ecuelle', -0.5, 0.36, { y: 1.08 }], ['touffe', -0.85, 0.08, {}]] },
  bois_four: { l: 1.8, d: 0.75, dur: 0.6, objets: [['buches', -0.4, 0.3, { a: 0.03, n: 20, l: 0.6 }], ['branchages', 0.42, 0.34, { n: 12, t: 0.95, a: 0.1 }], ['branchages', 0.4, 0.3, { n: 11, t: 0.9, a: -0.1, y: 0.2 }], ['branchages', 0.45, 0.3, { n: 9, t: 0.8, y: 0.38, a: 0.2 }], ['billot', 0.95, 0.55, { t: 0.8 }], ['balai', -0.9, 0.12, { a: 0, rx: -0.12 }], ['couffin', -0.75, 0.62, { plein: 'charbon', k: 0.2 }]] },
  lessive: { l: 1.9, d: 0.8, dur: 0.35, objets: [['baquet', -0.15, 0.45, { t: 1.1 }], ['baquet', 0.62, 0.42, { plein: false }], ['corbeille', -0.75, 0.4, { plein: 'laine', t: 1.5 }], ['pile_tissus', 0.62, 0.42, { y: 0.27, n: 4 }], ['tissu_jete', -0.2, 0.55, { l: 0.7, p: 0.5, y: 0.22, couleur: 0x9a8f78 }], ['planche', 0.2, 0.1, { l: 1.4, a: 0.05, rz: 1.25 }], ['seau', 0.2, 0.72, {}], ['tabouret', -0.6, 0.72, {}]] },
  banc_voisins: { l: 1.8, d: 0.75, dur: 0.42, objets: [['banc_rue', 0, 0.02, { a: 0, l: 1.55 }], ['coussin', -0.45, 0.24, { y: 0.44 }], ['tissu_jete', 0.4, 0.24, { y: 0.44, l: 0.6, p: 0.4 }], ['cruche_haute', 0.05, 0.22, { y: 0.45, t: 0.7 }], ['ecuelle', -0.12, 0.3, { y: 0.45, plein: 'dattes' }], ['babouches', 0.35, 0.62, {}], ['couffin', -0.7, 0.62, { plein: 'laine' }], ['natte', 0, 0.55, { l: 1.6, p: 0.5, a: 0 }]] },
  verdure: { l: 1.6, d: 0.65, dur: 0.4, objets: [['pot_vert', -0.5, 0.32, { t: 1.5, h: 0.95 }], ['pot_vert', 0.05, 0.28, { t: 1.1, h: 0.6 }], ['pot_vert', 0.5, 0.34, { t: 1.3, h: 0.75 }], ['jarre_cassee', -0.1, 0.55, { h: 0.45 }], ['cruche_haute', 0.32, 0.6, { t: 0.8 }]] },
  sacs: { l: 1.8, d: 0.8, dur: 0.6, objets: [['sac', -0.62, 0.3, { h: 0.8, k: 0.28 }], ['sac', -0.12, 0.26, { h: 0.85, k: 0.29 }], ['sac', 0.4, 0.3, { ouvert: 'ble', h: 0.7, k: 0.28 }], ['sac', -0.35, 0.3, { couche: true, y: 0.62, h: 0.75, k: 0.25, a: 0.1 }], ['sac', 0.1, 0.68, { ouvert: 'orge', h: 0.5 }], ['couffin', 0.68, 0.66, { plein: 'pois' }], ['pelle', 0.85, 0.12, { rx: -0.14, a: 0, t: 0.95 }]] },
  ballots: { l: 1.9, d: 0.75, dur: 0.85, objets: [['ballot', -0.45, 0.32, { a: 0.06, l: 0.95, h: 0.55 }], ['ballot', 0.5, 0.32, { a: -0.08, l: 0.85, h: 0.5 }], ['ballot', 0.0, 0.3, { y: 0.52, a: 0.12, l: 0.9 }], ['tapis_roule', 0.1, 0.32, { y: 0.98, a: 0.1, l: 1.2 }], ['corde_lovee', -0.75, 0.68, {}], ['outre', 0.3, 0.7, { a: 0.3 }], ['caisse', 0.75, 0.3, { y: 0.48, t: 0.7, a: 0.2 }]] },
  caisses: { l: 1.7, d: 0.7, dur: 0.7, objets: [['caisse', -0.4, 0.28, { a: 0.05, t: 1.15 }], ['caisse', 0.45, 0.3, { a: -0.12, t: 1.05, couvercle: false }], ['caisse', -0.35, 0.28, { y: 0.4, a: 0.22 }], ['couffin', 0.42, 0.3, { y: 0.3, plein: 'oignon' }], ['jarre', -0.5, 0.28, { y: 0.75 }], ['jarre', -0.22, 0.24, { y: 0.75 }], ['cage', 0.0, 0.62, { k: 0.2, h: 0.34 }], ['brins', 0, 0.6, { k: 0.8, n: 70 }]] },
  travaux: { l: 1.9, d: 0.8, dur: 0.4, objets: [['gravats', -0.35, 0.42, { k: 0.5, h: 0.32, n: 14 }], ['brique', 0.5, 0.3, { n: 12, a: 0.1 }], ['baquet', 0.15, 0.68, { plein: false }], ['echelle', 0.75, 0.42, { h: 2.7, w: 0.45, rx: -0.14, a: 0 }], ['planche', -0.2, 0.12, { l: 2.2, rz: 1.2, a: 0, y: 0.05 }], ['planche', -0.45, 0.14, { l: 1.9, rz: 1.32, a: 0, y: 0.05 }], ['pelle', -0.7, 0.12, { rx: -0.14, a: 0.1 }], ['couffin', 0.55, 0.68, { couche: true }]] },
  rebut: { l: 1.7, d: 0.7, dur: 0, objets: [['roue', -0.45, 0.24, { cassee: true, y: 0.42, rx: 1.3, a: 0, t: 0.95 }], ['tessons', 0.1, 0.45, { n: 24, k: 0.45 }], ['jarre_cassee', 0.4, 0.36, { h: 0.7 }], ['couffin', -0.1, 0.35, { couche: true }], ['tissu_jete', 0.55, 0.55, { l: 0.6, p: 0.4 }], ['planche', 0.1, 0.12, { l: 1.4, rz: 1.1, a: 0 }], ['herbes_sauvages', 0.72, 0.14, { n: 4 }], ['os', -0.2, 0.6, { n: 3 }]] },
  ane_parti: { l: 1.9, d: 0.75, dur: 0.4, objets: [['mangeoire', -0.05, 0.28, { a: 0, l: 1.5 }], ['foin', 0.65, 0.4, { k: 0.4, h: 0.3 }], ['bride', -0.5, 0.05, { a: 0, h: 1.7 }], ['selle', 0.7, 0.3, { y: 0.25, a: 0.3, t: 0.9 }], ['crottin', -0.5, 0.75, {}], ['seau', -0.85, 0.55, { plein: 'eau' }], ['brins', 0, 0.65, { k: 0.9, n: 90 }], ['corde_lovee', 0.2, 0.68, { k: 0.15 }]] },
  meule_soir: { l: 1.8, d: 0.8, dur: 0.3, objets: [['natte', 0, 0.45, { a: 0.04, l: 1.6, p: 0.8 }], ['meule', -0.1, 0.45, { t: 1.15 }], ['sac', -0.75, 0.26, { ouvert: 'ble', h: 0.7 }], ['sac', 0.72, 0.26, { h: 0.75 }], ['corbeille', 0.45, 0.55, { plein: 'laine', t: 1.4 }], ['ecuelle', -0.45, 0.7, { plein: 'ble' }], ['balai', 0.4, 0.1, { a: 0, rx: -0.12 }], ['tabouret', 0.3, 0.3, {}]] },
  // ——— Marché : goûter, peser, crier ———
  fruits: { l: 1.8, d: 1.0, dur: 0.68, objets: [['treteau', 0, 0.02, { a: 0, l: 1.7, p: 0.7, garni: ['olives', 'dattes', 'noix', 'pois', 'oignon', 'dattes'] }], ['melons', -0.55, 1.0, { n: 9, k: 0.3 }], ['balance', 0.5, 0.2, { y: 0.7 }], ['couffin', 0.2, 0.98, { plein: 'oignon', k: 0.26 }], ['couffin', 0.75, 0.92, { plein: 'navet', k: 0.24 }]] },
  epices: { l: 1.8, d: 1.0, dur: 0.6, objets: [['sac', -0.65, 0.3, { ouvert: 'epice', h: 0.78, k: 0.28 }], ['sac', -0.05, 0.28, { ouvert: 'safran', h: 0.82, k: 0.29 }], ['sac', 0.56, 0.3, { ouvert: 'pois', h: 0.74, k: 0.28 }], ['sac', -0.35, 0.78, { ouvert: 'sel', h: 0.5, k: 0.24 }], ['sac', 0.25, 0.8, { ouvert: 'orge', h: 0.52, k: 0.25 }], ['couffin', 0.75, 0.82, { plein: 'safran' }], ['mortier', -0.8, 0.8, { t: 1.2 }], ['balance', 0.45, 0.55, { y: 0.35, t: 0.9 }], ['tabouret', 0.45, 0.55, {}]] },
  etoffes: { l: 1.9, d: 0.95, dur: 0.65, objets: [['treteau', 0, 0.02, { a: 0, l: 1.75, p: 0.62, garni: [] }], ['pile_tissus', -0.55, 0.34, { y: 0.7, n: 7, a: 0.05, soie: true }], ['pile_tissus', 0.05, 0.34, { y: 0.7, n: 5, a: -0.08 }], ['rouleau_soie', 0.58, 0.34, { y: 0.7, a: 0.15, l: 0.5, pan: 0.45 }], ['tapis_roule', -0.35, 0.85, { a: 0.08, l: 1.2 }], ['tapis_roule', -0.3, 1.0, { a: -0.04, l: 1.0 }], ['pile_tissus', 0.65, 0.85, { n: 5, a: 0.3 }], ['tissu_jete', 0.2, 0.75, { l: 0.7, p: 0.5, soie: true }]] },
  tapis: { l: 1.9, d: 0.95, dur: 0.5, objets: [['tapis_roule', -0.75, 0.2, { a: 0, rz: 1.42, y: 0.75, l: 1.5 }], ['tapis_roule', -0.48, 0.18, { a: 0, rz: 1.5, y: 0.7, l: 1.4 }], ['tapis_roule', -0.22, 0.2, { a: 0, rz: 1.62, y: 0.78, l: 1.55 }], ['tapis_roule', 0.45, 0.25, { a: 0.03, l: 1.1 }], ['tapis_roule', 0.45, 0.5, { a: -0.03, l: 1.15 }], ['tapis_roule', 0.45, 0.37, { a: 0.02, y: 0.23, l: 1.1 }], ['tapis_roule', 0.4, 0.4, { a: 0.1, y: 0.45, l: 1.0 }], ['pile_tissus', -0.4, 0.68, { n: 6, l: 0.7, a: 0.1 }], ['coussin', 0.5, 0.82, {}]] },
  cuivres: { l: 1.8, d: 0.95, dur: 0.4, objets: [['treteau', -0.1, 0.02, { a: 0, l: 1.4, p: 0.5, h: 0.5, garni: [] }], ['aiguiere', -0.6, 0.25, { y: 0.52 }], ['vase_haut', -0.3, 0.25, { y: 0.52 }], ['coupe', 0.0, 0.3, { y: 0.52 }], ['vase_grave', 0.3, 0.22, { y: 0.52 }], ['chaudron', -0.55, 0.76, { k: 0.25, h: 0.32, couvercle: true }], ['chaudron', 0.0, 0.8, { k: 0.2, h: 0.2 }], ['chaudron', 0.01, 0.79, { k: 0.16, h: 0.18, y: 0.09, rx: 0.14 }], ['plateau', 0.68, 0.3, { rx: 1.25, y: 0.36, a: 0.1, k: 0.38 }], ['plateau', 0.52, 0.66, { rx: 1.2, y: 0.28, a: -0.2, k: 0.3 }], ['chandelier', 0.78, 0.82, {}], ['marteau', 0.3, 0.9, {}]] },
  poteries: { l: 1.9, d: 0.9, dur: 0.6, objets: [['colonnes_pots', -0.35, 0.04, { a: 0, n: 5, l: 1.2, h: 7 }], ['grande_jarre', 0.62, 0.35, { h: 0.95 }], ['grande_jarre', 0.35, 0.68, { h: 0.6 }], ['pot', -0.55, 0.78, { t: 1.3 }], ['jarre', -0.25, 0.76, { t: 1.2 }], ['bouteille', 0.02, 0.74, { t: 1.2 }], ['foin', 0.0, 0.6, { k: 0.4, h: 0.12 }]] },
  vannerie: { l: 1.8, d: 0.9, dur: 0.4, objets: [['couffin', -0.6, 0.3, { k: 0.3, h: 0.36 }], ['couffin', -0.6, 0.3, { k: 0.27, h: 0.34, y: 0.22 }], ['couffin', -0.6, 0.3, { k: 0.24, h: 0.3, y: 0.44 }], ['couffin', -0.02, 0.26, { k: 0.28, h: 0.55 }], ['couffin', 0.5, 0.3, { k: 0.3, h: 0.3 }], ['couffin', 0.5, 0.3, { k: 0.26, h: 0.28, y: 0.2 }], ['corbeille', 0.2, 0.72, { t: 1.6 }], ['roseaux', 0.85, 0.15, { n: 18, l: 1.9, debout: true }], ['tapis_roule', -0.35, 0.78, { l: 0.9, a: 0.1, couleur: 0x84704a }], ['brins', 0.2, 0.6, { k: 0.8, n: 90 }]] },
  poisson: { l: 1.8, d: 1.0, dur: 0.6, objets: [['treteau', 0, 0.02, { a: 0, l: 1.6, p: 0.66, h: 0.6, drape: false, garni: [] }], ['poissons', -0.45, 0.34, { y: 0.61, k: 0.31, n: 16 }], ['poissons', 0.3, 0.34, { y: 0.61, k: 0.31, n: 14 }], ['baquet', -0.4, 0.95, {}], ['couffin', 0.25, 0.92, { plein: 'sel' }], ['seau', 0.7, 0.85, { plein: 'eau' }], ['hache', 0.65, 0.2, { y: 0.62 }]] },
  huile: { l: 1.8, d: 0.9, dur: 0.8, objets: [['grande_jarre', -0.6, 0.38, { h: 1.15, couvercle: true, forme: 0 }], ['grande_jarre', 0.1, 0.36, { h: 1.1, couvercle: true, forme: 0 }], ['grande_jarre', 0.7, 0.4, { h: 0.9, forme: 2 }], ['couffin', -0.25, 0.82, { plein: 'olives', k: 0.26 }], ['couffin', 0.35, 0.84, { plein: 'olives', k: 0.24 }], ['cruche_haute', -0.72, 0.85, {}], ['ecuelle', 0.05, 0.95, { plein: 'olives' }]] },
  // ——— Teinturiers ———
  teint_cuves: { l: 2.0, d: 1.0, dur: 0.72, objets: [['cuve', -0.52, 0.5, { bain: 0x24407a }], ['cuve', 0.5, 0.46, { bain: 0x8a2a20, k: 0.42, h: 0.62 }], ['chaudron', 0.0, 0.88, { k: 0.18, h: 0.2 }], ['tissu_jete', -0.05, 0.3, { l: 0.5, p: 0.4, y: 0.5, couleur: 0x2c3f66, h: 0.12 }], ['buches', 0.95, 0.75, { n: 5, l: 0.4 }]] },
  teint_seche: { l: 1.9, d: 0.75, dur: 0, objets: [['robes', 0, 0.12, { a: 0, l: 1.75, h: 1.75, n: 3, avant: 1.3, teintes: [0x2c4a80, 0x8a2a20, 0x9a7428] }], ['baquet', -0.3, 0.5, {}], ['seau', 0.4, 0.55, { plein: 'eau' }], ['corbeille', 0.7, 0.45, { plein: 'laine', t: 1.4 }]] },
  teint_matieres: { l: 1.7, d: 0.8, dur: 0.5, objets: [['sac', -0.6, 0.3, { ouvert: 'epice', h: 0.7 }], ['sac', -0.05, 0.3, { ouvert: 'safran', h: 0.65 }], ['grande_jarre', 0.52, 0.36, { h: 0.95 }], ['echeveau', -0.3, 0.72, { couleur: 0x2c3f66, t: 1.5 }], ['echeveau', 0.05, 0.74, { couleur: 0x7a2a22, t: 1.5 }], ['balance', 0.1, 0.6, { t: 0.9 }], ['mortier', 0.72, 0.72, { t: 1.2 }]] },
  // ——— Tanneurs, selliers ———
  tan_cuves: { l: 2.0, d: 1.0, dur: 0.62, objets: [['cuve', -0.5, 0.5, { bain: 0x5a3018, h: 0.6 }], ['cuve', 0.5, 0.5, { bain: 0x9a8a5a, h: 0.56, k: 0.44, baton: false }], ['pile_peaux', 0.5, 0.48, { y: 0.5, n: 4, l: 0.8 }], ['couffin', 0.02, 0.92, { plein: 'epice' }], ['outre', -0.05, 0.2, { y: 0.1 }]] },
  tan_peaux: { l: 1.9, d: 0.8, dur: 0.45, objets: [['pile_peaux', -0.4, 0.38, { n: 11, a: 0.05, l: 1.05 }], ['peau_tendue', 0.55, 0.28, { a: 0, l: 0.95, h: 1.55 }], ['sac', 0.15, 0.62, { ouvert: 'sel', h: 0.5 }], ['billot', 0.75, 0.68, { t: 0.7, hache: false }], ['tissu_jete', -0.6, 0.7, { l: 0.6, p: 0.4, couleur: 0x7a5236 }]] },
  sellerie: { l: 1.8, d: 0.85, dur: 0.5, objets: [['ballot', -0.45, 0.32, { l: 0.85, h: 0.5, a: 0 }], ['selle', -0.45, 0.3, { y: 0.44, a: 0.1 }], ['treteau', 0.5, 0.05, { a: 0, l: 0.85, p: 0.5, h: 0.6, garni: [] }], ['pile_peaux', 0.5, 0.3, { y: 0.6, n: 3, l: 0.7 }], ['botte', -0.05, 0.62, {}], ['botte', 0.12, 0.66, {}], ['babouches', 0.4, 0.75, {}], ['babouches', 0.7, 0.72, {}], ['bride', 0.0, 0.05, { a: 0, h: 1.75 }]] },
  // ——— Potiers ———
  pot_piles: { l: 2.0, d: 0.95, dur: 0.7, objets: [['pyramide_jarres', -0.3, 0.22, { a: 0, n: 4, t: 1.6 }], ['colonnes_pots', 0.65, 0.1, { a: 0, n: 2, l: 0.5, h: 9 }], ['tessons', 0.4, 0.75, { n: 20, k: 0.4 }], ['grande_jarre', 0.62, 0.72, { h: 0.55 }]] },
  pot_atelier: { l: 1.9, d: 1.0, dur: 0.5, objets: [['tour_potier', -0.35, 0.5, {}], ['tas_poteries', 0.65, 0.35, { k: 0.42, h: 0.42, n: 16 }], ['baquet', -0.8, 0.75, {}], ['sechoir', 0.35, 0.72, { n: 7, l: 1.1, a: 0 }], ['tabouret', -0.35, 0.92, {}], ['planche', 0.1, 0.1, { l: 1.6, rz: 1.25, a: 0 }]] },
  pot_argile: { l: 1.7, d: 0.8, dur: 0.35, objets: [['eboulis', -0.35, 0.42, { k: 0.55, h: 0.5, n: 14, couleur: 0x7a5a44 }], ['pelle', -0.1, 0.15, { rx: -0.15, a: 0.1 }], ['seau', 0.35, 0.6, { plein: 'eau' }], ['roseaux', 0.75, 0.2, { n: 16, l: 1.7, debout: true }], ['branchages', 0.5, 0.35, { n: 12, t: 0.8 }]] },
  // ——— Forgerons ———
  forge: { l: 1.9, d: 1.0, dur: 0.5, objets: [['enclume', -0.35, 0.68, { t: 1.15, a: 0.2 }], ['marteau', -0.2, 0.68, { y: 0.64, t: 1.2 }], ['ferraille', 0.35, 0.03, { a: 0, l: 1.1 }], ['charbon', 0.6, 0.6, { k: 0.34 }], ['baquet', 0.1, 0.9, {}], ['roue', 0.55, 0.25, { y: 0.48, rx: 1.35, a: 0 }], ['couffin', -0.8, 0.35, { plein: 'charbon', k: 0.26 }]] },
  fers: { l: 1.7, d: 0.7, dur: 0.4, objets: [['ferraille', 0, 0.04, { a: 0, l: 1.5 }], ['caisse', -0.4, 0.4, { couvercle: false }], ['chaudron', 0.35, 0.45, { k: 0.22, h: 0.28 }], ['chaudron', 0.7, 0.55, { k: 0.15, h: 0.16 }], ['hache', 0.05, 0.62, {}], ['sac', 0.1, 0.3, { ouvert: 'charbon', h: 0.6 }]] },
  // ——— Libraires, notaires, élèves ———
  livres: { l: 1.8, d: 0.95, dur: 0.55, objets: [['treteau', -0.05, 0.02, { a: 0, l: 1.55, p: 0.55, h: 0.58, couleur: 0x2f4436, garni: [] }], ['pile_livres', -0.6, 0.3, { y: 0.6, n: 7 }], ['pile_livres', -0.25, 0.25, { y: 0.6, n: 5 }], ['livre_ouvert', 0.15, 0.32, { y: 0.6, a: 0.1 }], ['pile_livres', 0.5, 0.28, { y: 0.6, n: 8 }], ['rouleaux', 0.6, 0.78, { n: 9 }], ['tas_livres', -0.5, 0.85, { k: 0.2, n: 3 }], ['couffin', 0.2, 0.85, {}], ['rouleaux', 0.2, 0.85, { y: 0.14, n: 6 }]] },
  copiste: { l: 1.8, d: 0.95, dur: 0, objets: [['natte', 0, 0.5, { a: 0.03, l: 1.7, p: 0.9 }], ['ecritoire', -0.2, 0.5, { a: Math.PI + 0.1, t: 1.1 }], ['coussin', -0.2, 0.16, { l: 1.1 }], ['pile_livres', 0.55, 0.25, { n: 9 }], ['pile_livres', 0.75, 0.45, { n: 4 }], ['feuillets', 0.45, 0.7, { n: 7, k: 0.25 }], ['lampe_huile', 0.3, 0.3, { t: 1.2 }], ['cruche_haute', -0.8, 0.25, { t: 0.8 }], ['babouches', -0.6, 0.88, { a: 0.3 }]] },
  papier: { l: 1.7, d: 0.75, dur: 0.6, objets: [['coffre', -0.35, 0.32, { a: 0, l: 0.95, ouvert: true }], ['ballot', 0.5, 0.3, { l: 0.7, h: 0.55, toile: 0xa09070 }], ['rouleaux', 0.5, 0.3, { y: 0.52, n: 9 }], ['pile_livres', 0.1, 0.62, { n: 4 }], ['feuillets', -0.4, 0.68, { n: 5, k: 0.2 }], ['tabouret', 0.7, 0.68, {}]] },
  // ——— Port et portes : ce qui arrive de la mer ———
  port_tonneaux: { l: 1.9, d: 0.85, dur: 0.75, objets: [['tonneau', -0.6, 0.36, {}], ['tonneau', -0.02, 0.32, { t: 0.95 }], ['tonneau', 0.6, 0.4, { couche: true, a: 1.4 }], ['corde_lovee', -0.3, 0.78, { k: 0.24, n: 7 }], ['caisse', -0.02, 0.32, { y: 0.75, t: 0.65 }], ['filet_pendu', 0.4, 0.0, { a: 0, l: 1.1, h: 1.9, b: 1.1 }]] },
  port_amphores: { l: 1.9, d: 0.9, dur: 0.7, objets: [['pyramide_jarres', -0.35, 0.22, { a: 0, n: 4, t: 1.75 }], ['ballot', 0.6, 0.35, { l: 0.75, h: 0.6, a: 0.1 }], ['sac', 0.55, 0.35, { y: 0.55, couche: true, h: 0.7 }], ['rames', 0.75, 0.02, { a: 0, n: 3 }], ['corde_lovee', 0.35, 0.8, {}]] },
  port_filets: { l: 1.9, d: 0.8, dur: 0, objets: [['filet_pendu', -0.1, 0.0, { a: 0, l: 1.7, h: 2.0, b: 1.6 }], ['couffin', -0.6, 0.6, { plein: 'sel', k: 0.28 }], ['corde_lovee', 0.1, 0.55, { k: 0.26, n: 8 }], ['baquet', 0.7, 0.45, {}], ['rames', 0.75, 0.02, { a: 0, n: 2 }]] },
  // ——— Savon, laine, garde ———
  savons: { l: 1.8, d: 0.85, dur: 0.8, objets: [['tour_savons', -0.45, 0.42, { h: 1.35 }], ['tour_savons', 0.35, 0.38, { h: 1.0, k: 0.32 }], ['caisse', 0.7, 0.62, { couvercle: false, t: 0.8 }], ['grande_jarre', -0.02, 0.7, { h: 0.55 }]] },
  laine: { l: 1.9, d: 0.85, dur: 0.4, objets: [['ballot', -0.5, 0.36, { l: 0.95, h: 0.7, toile: 0xa89a80 }], ['corbeille', 0.25, 0.35, { plein: 'laine', t: 1.9 }], ['corbeille', 0.7, 0.4, { plein: 'laine', t: 1.5 }], ['echeveau', 0.0, 0.7, { t: 1.4 }], ['fuseau', 0.3, 0.68, { t: 1.3 }], ['tabouret', -0.1, 0.62, {}], ['ballot', -0.45, 0.34, { l: 0.75, h: 0.45, y: 0.66, a: 0.2, toile: 0x9a8c74 }]] },
  corps_garde: { l: 1.9, d: 0.8, dur: 0.4, objets: [['banc_rue', -0.2, 0.02, { a: 0, l: 1.3 }], ['bouclier', 0.65, 0.24, { rx: 1.25, y: 0.34, a: 0 }], ['bouclier', 0.3, 0.62, { rx: 1.4, y: 0.3, a: 0.1 }], ['lance', 0.85, 0.3, { rx: -0.1, a: 0 }], ['lance', 0.7, 0.32, { rx: -0.11, a: 0.1 }], ['casque', -0.5, 0.24, { y: 0.45 }], ['cendres', -0.4, 0.75, { k: 0.26, t: 0.9 }], ['cruche_haute', -0.05, 0.25, { y: 0.45, t: 0.7 }]] },
};

export const MUR = {
  appentis_a: { l: 2.0, h: 2.7, objets: [['appentis', 0, 0, { a: 0, l: 1.95, h: 2.75, p: 1.0, raies: 0xa09070 }]] },
  appentis_b: { l: 1.8, h: 2.6, objets: [['appentis', 0, 0, { a: 0, l: 1.7, h: 2.65, p: 0.85 }]] },
  robes_m: { l: 1.7, h: 2.3, objets: [['robes', 0, 0, { a: 0, l: 1.6, h: 2.5, n: 4, avant: 0.95 }]] },
  chapelets_m: { l: 1.6, h: 2.4, objets: [['chapelets', 0, 0, { a: 0, l: 1.55, h: 2.4, n: 7 }]] },
  vannerie_m: { l: 1.7, h: 2.5, objets: [['vannerie_pendue', 0, 0, { a: 0, l: 1.6, h: 2.6, n: 4 }]] },
  cages_m: { l: 1.6, h: 2.5, objets: [['vannerie_pendue', 0, 0, { a: 0, l: 1.5, h: 2.6, n: 4, cages: true }]] },
  pots_m: { l: 1.5, h: 1.5, objets: [['etagere_rue', 0, 0, { a: 0, l: 1.45, h: 1.35, n: 2, quoi: 'pots' }]] },
  pots_seuls: { l: 1.0, h: 1.5, objets: [['etagere_rue', 0, 0, { a: 0, l: 0.95, h: 1.7, n: 1, quoi: 'pots' }]] },
  pots_hauts: { l: 1.2, h: 1.5, objets: [['etagere_rue', -0.1, 0, { a: 0, l: 0.8, h: 1.2, n: 3, quoi: 'cuivres' }]] },
  cuirs_e: { l: 1.4, h: 1.5, objets: [['etagere_rue', 0, 0, { a: 0, l: 1.3, h: 1.5, n: 1, quoi: 'cuirs' }], ['robes', 0, 0, { a: 0, l: 1.2, h: 1.42, n: 2, avant: 0.5 }]] },
  chapelets_courts: { l: 0.9, h: 2.2, objets: [['chapelets', 0, 0, { a: 0, l: 0.85, h: 2.15, n: 3 }]] },
  livres_m: { l: 1.5, h: 1.5, objets: [['etagere_rue', 0, 0, { a: 0, l: 1.45, h: 1.35, n: 2, quoi: 'livres' }]] },
  tissus_m: { l: 1.6, h: 1.5, objets: [['etagere_rue', 0, 0, { a: 0, l: 1.55, h: 1.4, n: 2, quoi: 'etoffes' }]] },
  cuivres_m: { l: 1.6, h: 2.4, objets: [['cuivres_pendus', 0, 0, { a: 0, l: 1.55, h: 2.45, n: 6 }]] },
  echeveaux_m: { l: 1.9, h: 2.5, objets: [['fil_echeveaux', 0, 0, { a: 0, l: 1.8, h: 2.55, n: 9 }]] },
  peaux_m: { l: 1.9, h: 2.5, objets: [['peaux', 0, 0, { a: 0, l: 1.8, h: 2.6, n: 3 }]] },
  cuirs_m: { l: 1.7, h: 2.3, objets: [['cuirs_pendus', 0, 0, { a: 0, l: 1.65, h: 2.35, n: 10 }]] },
  feuilles_m: { l: 1.8, h: 2.2, objets: [['feuilles_fil', 0, 0, { a: 0, l: 1.8, h: 2.25, n: 9 }], ['feuilles_fil', 0.05, 0.02, { a: 0, l: 1.6, h: 2.7, n: 7 }]] },
  filet_m: { l: 1.9, h: 2.6, objets: [['filet_pendu', 0, 0, { a: 0, l: 1.8, h: 2.75, b: 1.2 }]] },
};

export const TRAVERS = {
  toile_a: { p: 2.6, objets: [['toile_rue', 0, 0, { a: 0, l: 3.4, p: 2.5, raies: 0x6a4030 }]] },
  toile_b: { p: 2.2, objets: [['toile_rue', 0, 0, { a: 0, l: 3.4, p: 2.1, couleur: 0x6f7a72 }], ['toile_rue', 0, 1.9, { a: 0, l: 3.4, p: 1.4, h: 4.3, couleur: 0x9a8664 }]] },
  linge_a: { p: 1, objets: [['linge', 0, 0, { a: 0, l: 3.4, h: 3.9, n: 5 }]] },
  linge_b: { p: 1.6, objets: [['linge', 0, 0, { a: 0.05, l: 3.4, h: 4.2, n: 4 }], ['linge', 0, 0.9, { a: -0.06, l: 3.4, h: 3.7, n: 5 }]] },
  laine_a: { p: 1.4, objets: [['fil_echeveaux', 0, -0.18, { a: 0, l: 3.3, h: 3.5, n: 16, bois: false }], ['fil_echeveaux', 0, 0.35, { a: 0, l: 3.3, h: 3.75, n: 14, bois: false }]] },
  draps_teints: { p: 1.6, objets: [['robes', 0, -0.2, { a: 0, l: 3.3, h: 4.1, n: 4, avant: 1.35, teintes: [0x2c4a80, 0x8a2a20, 0x9a7428, 0x46562e] }], ['robes', 0, 0.8, { a: 0.04, l: 3.3, h: 4.3, n: 3, avant: 1.5, teintes: [0x8a2a20, 0x2c4a80] }]] },
  peaux_t: { p: 1.2, objets: [['peaux', 0, -0.2, { a: 0, l: 3.3, h: 4.0, n: 5 }]] },
  lanternes_t: { p: 0.6, objets: [['chapelets', 0, -0.16, { a: 0, l: 3.3, h: 3.6, n: 9 }]] },
  cuivres_t: { p: 0.6, objets: [['cuivres_pendus', 0, -0.2, { a: 0, l: 3.2, h: 3.6, n: 10 }]] },
  feuilles_t: { p: 0.8, objets: [['feuilles_fil', 0, -0.16, { a: 0, l: 3.3, h: 3.5, n: 14 }], ['linge', 0, 0.6, { a: 0, l: 3.4, h: 4, n: 3 }]] },
};

const COMMUN = ['jarres_eau', 'bois_four', 'lessive', 'banc_voisins', 'verdure', 'sacs', 'caisses', 'travaux', 'rebut', 'ane_parti', 'meule_soir', 'ballots'], COMMUN_M = ['appentis_a', 'appentis_b', 'chapelets_m', 'vannerie_m', 'pots_m', 'robes_m', 'cages_m', 'pots_seuls', 'cuirs_e', 'chapelets_courts', 'pots_hauts', 'echeveaux_m'];
const q = (rue, sol, mur, travers, part = 0.6) => ({ rue, sol, mur, travers, part });
/** Un quartier se reconnaît d'un coup d'œil. part : proportion d'ensembles du métier ; le reste vient de la vie de tous. */
export const QUARTIERS = [
  q(/Teinturiers|Miroir/, ['teint_cuves', 'teint_seche', 'teint_matieres', 'laine'], ['echeveaux_m', 'robes_m', 'echeveaux_m', 'appentis_b'], ['draps_teints', 'laine_a', 'draps_teints'], 0.75),
  q(/Tanneurs|Palmes|Selliers/, ['tan_cuves', 'tan_peaux', 'sellerie', 'tan_peaux'], ['peaux_m', 'cuirs_m', 'peaux_m', 'appentis_a'], ['peaux_t', 'toile_a', 'peaux_t'], 0.72),
  q(/Potiers|Four/, ['pot_piles', 'pot_atelier', 'pot_argile', 'poteries'], ['pots_m', 'appentis_b', 'pots_m', 'vannerie_m'], ['toile_b', 'linge_a', 'toile_a'], 0.72),
  q(/Forgerons|Figuier/, ['forge', 'fers', 'cuivres', 'bois_four'], ['cuivres_m', 'appentis_a', 'cuirs_m'], ['toile_b', 'cuivres_t'], 0.7),
  q(/Libraires|Notaires|Minaret|Juges/, ['livres', 'copiste', 'papier', 'livres'], ['livres_m', 'feuilles_m', 'appentis_a', 'feuilles_m'], ['feuilles_t', 'toile_a', 'toile_b'], 0.72),
  q(/Mer/, ['port_tonneaux', 'port_amphores', 'port_filets', 'poisson', 'ballots', 'huile'], ['filet_m', 'appentis_a', 'cages_m', 'appentis_b'], ['toile_a', 'toile_b'], 0.85),
  q(/Bab Jedid|Bab Souika|Maison/, ['fruits', 'sacs', 'vannerie', 'huile', 'ballots', 'poteries', 'ane_parti'], ['appentis_a', 'appentis_b', 'chapelets_m', 'vannerie_m'], ['toile_a', 'toile_b', 'lanternes_t'], 0.7),
  q(/façade/, ['fruits', 'etoffes', 'tapis', 'cuivres', 'poteries', 'epices', 'vannerie', 'sellerie', 'ballots'], ['appentis_a', 'robes_m', 'cuivres_m', 'appentis_b', 'tissus_m', 'cages_m', 'cuirs_m'], ['toile_a'], 0.9),
  q(/Kasbah|Vizir|ronde/, ['corps_garde', 'ane_parti', 'ballots', 'bois_four'], ['cuirs_m', 'appentis_b'], ['toile_b', 'linge_a'], 0.55),
  q(/Savon|Laine|Santal|Cages/, ['savons', 'laine', 'huile', 'vannerie'], ['echeveaux_m', 'cages_m', 'chapelets_m'], ['laine_a', 'linge_b', 'toile_a'], 0.6),
  q(/./, ['verdure', 'banc_voisins', 'jarres_eau', 'meule_soir', 'lessive'], ['chapelets_m', 'cages_m', 'pots_m'], ['linge_a', 'linge_b', 'toile_a', 'toile_b'], 0.4),
];
export { COMMUN, COMMUN_M };
