/**
 * Ce qui peut arriver à Tunis un jour donné. Que des données : calendrier.js les pose, les anime et les range.
 *
 *   heures   [de, à] : quand on le voit ; il est installé avant et rangé après, hors de la vue du joueur
 *   decors   { ou: 'mur' | 'travers' | 'place' | 'porte', pres: [x, z], rayon, l, p, ens | objets, dur, si }  ens : nom d'un ensemble de la rue
 *   gens     { d: numéro du décor, u, v, a, tenue, assis, gestes }  dans le repère du décor (u le long, v devant, a : 0 = dos au mur)
 *   etal     numéro d'un étal du souk laissé fermé
 * Statut : gestes, métiers et denrées [P] ; gens et journées [F].
 */
const PI = Math.PI, CAUSE = ['parler', 'montrer', 'parler', 'reflechir'], VEND = ['parler', 'montrer', 'saluer', 'parler'], ACHAT = ['reflechir', 'montrer', 'parler', 'prier_non'], RALE = ['montrer', 'prier_non', 'parler', 'montrer'];
/** Derrière sa toile sur la place, à côté de ses paniers le long d'un mur. */
const vendeur = (d, u = 0.2, tenue = 'marchand') => ({ d, u: d < 4 ? u : 1.25, v: d < 4 ? -1.32 : 0.45, a: d < 4 ? 0 : -0.3, tenue, gestes: VEND }), client = (d, u, v = 1.75, tenue = 'femme') => ({ d, u, v, a: PI, tenue, gestes: ACHAT });
/** Un étal de grand marché : la toile, ce qu'on vend dessous. */
const stand = (couleur, objets, raies = null) => [['auvent_ilot', 0, 0, { a: 0, l: 2.9, p: 2.3, h: 2.5, couleur, raies }], ...objets];
const PLACE = { ou: 'place', rayon: 17, l: 2.9, p: 2.5, dur: 0.6 };

export const EVENEMENTS = {
  /** Le mercredi, la campagne entre en ville : la rue de la Mer et la place débordent. */
  grand_marche: {
    heures: [5.2, 13.6],
    decors: [
      { ...PLACE, pres: [38, -4], a: 0.2, objets: stand(0x9a4a30, [['treteau', 0, -0.35, { a: 0, l: 2.2, p: 0.8, garni: ['olives', 'dattes', 'noix', 'pois', 'oignon'] }], ['melons', -0.6, 0.85, { n: 11, k: 0.36 }], ['couffin', 0.55, 0.8, { plein: 'oignon', k: 0.3 }]], 0xc0a070) },
      { ...PLACE, pres: [35, 1], a: -0.3, objets: stand(0x46562e, [['sac', -0.8, 0, { ouvert: 'epice', h: 0.75, k: 0.3 }], ['sac', -0.1, -0.1, { ouvert: 'safran', h: 0.8, k: 0.3 }], ['sac', 0.6, 0, { ouvert: 'ble', h: 0.72, k: 0.3 }], ['sac', -0.45, 0.65, { ouvert: 'sel', h: 0.5, k: 0.26 }], ['sac', 0.3, 0.65, { ouvert: 'pois', h: 0.5, k: 0.26 }]]) },
      { ...PLACE, pres: [42, -1], a: 1.4, objets: stand(0x8a6a34, [['pyramide_jarres', -0.5, -0.3, { a: 0, n: 4, t: 1.5 }], ['grande_jarre', 0.75, -0.2, { h: 0.95 }], ['grande_jarre', 0.8, 0.55, { h: 0.7 }], ['foin', 0, 0.6, { k: 0.4, h: 0.25 }]], 0x6a4030) },
      { ...PLACE, pres: [40, 5], a: 0.1, objets: stand(0x2c3f66, [['tapis_roule', -0.5, -0.4, { a: 0.05, l: 1.6 }], ['tapis_roule', -0.5, -0.1, { a: 0.02, l: 1.5 }], ['tapis_roule', -0.45, -0.25, { a: 0, l: 1.5, y: 0.24 }], ['pile_tissus', 0.7, -0.2, { n: 8 }], ['pile_tissus', 0.75, 0.45, { n: 5, soie: true }]], 0x9a8664) },
      { ou: 'mur', pres: [62, 0], rayon: 22, l: 2, p: 1, dur: 0.6, ens: 'vannerie' }, { ou: 'mur', pres: [68, 0], rayon: 24, l: 2, p: 1, dur: 0.6, ens: 'poisson' }, { ou: 'mur', pres: [76, -1], rayon: 24, l: 2, p: 1, dur: 0.6, ens: 'fruits' },
      { ou: 'mur', pres: [86, 0], rayon: 26, l: 2, p: 1, dur: 0.6, ens: 'poteries' }, { ou: 'mur', pres: [98, 0], rayon: 28, l: 2, p: 1, dur: 0.6, ens: 'tapis' }, { ou: 'mur', pres: [112, 0], rayon: 30, l: 2, p: 1, dur: 0.6, ens: 'huile' },
    ],
    gens: [vendeur(0, -0.9), client(0, 0, 1.7), client(0, 0.8, 1.6, 'marchand'), vendeur(1, 0.1, 'nomade'), client(1, -0.5, 1.5), vendeur(2, 0.2), client(2, 0.4, 1.6), vendeur(3, 0.1), client(3, -0.4, 1.4, 'savant'), client(3, 0.7, 1.5), vendeur(4, 0.95), client(4, 0), vendeur(5, 0.95), client(5, -0.3), vendeur(6, 0.95), client(6, 0.2), vendeur(8, 0.95, 'nomade'), vendeur(9, 0.95)],
  },
  /** Une charrette a perdu une roue au bout du souk : on se glisse, on conseille, personne n'aide. */
  charge_renversee: {
    heures: [8.2, 16.8],
    decors: [{ ou: 'place', pres: [45, 6], rayon: 18, l: 3.6, p: 2.4, a: 1.2, dur: 0.9, objets: [['charrette', -0.1, -0.35, { a: PI / 2, brisee: true }], ['roue', 1.75, 0.5, { cassee: true, y: 0.06, a: 0.4 }], ['sac', -1.4, 0.5, { couche: true, y: 0.12 }], ['sac', -0.6, 0.75, { couche: true, y: 0.12, a: 0.8 }], ['jarre_cassee', 0.8, 0.8, { h: 0.6 }], ['tessons', 0.6, 0.9, { n: 26, k: 0.55 }], ['brins', 0, 0.7, { k: 1.4, n: 90 }], ['ballot', 1.5, -0.7, { a: 0.7, rz: 0.2, y: 0.04 }]] }],
    gens: [{ d: 0, u: -2.2, v: 0.9, a: 1.9, tenue: 'porteur', gestes: RALE }, { d: 0, u: -0.7, v: -1.8, a: 0.2, tenue: 'marchand', gestes: ['reflechir', 'montrer', 'reflechir'] }, { d: 0, u: 2.6, v: 0.6, a: -1.8, tenue: 'marchand', gestes: CAUSE }, { d: 0, u: 1.0, v: -1.8, a: -0.2, tenue: 'gamin', gestes: ['rire', 'montrer'] }],
  },
  /** Un étal du souk reste couvert. Personne ne sait. Ou personne ne dit. */
  boutique_fermee: {
    heures: [7.6, 17.4], etal: 9, decors: [{ ou: 'etal', etal: 9, l: 2, p: 0.8, objets: [['balai', 1.35, 0.12, { rx: -0.16, a: 0 }], ['couffin', -1.2, 0.25, { k: 0.26 }], ['couffin', -0.75, 0.3, { k: 0.22 }]] }],
    gens: [{ d: 0, u: -0.2, v: 0.55, a: PI, tenue: 'femme', gestes: ['montrer', 'prier_non', 'montrer'], rythme: 2.6 }, { d: 0, u: 0.75, v: 0.9, a: -2.6, tenue: 'marchand', gestes: ['prier_non', 'reflechir', 'parler'] }, { d: 0, u: -1.2, v: 1.05, a: 2.5, tenue: 'porteur', gestes: ['reflechir', 'montrer'] }],
  },
  /** La fontaine ne donne plus : les jarres attendent en file, et les gens aussi. */
  puits_sec: {
    heures: [6, 17.4],
    decors: [{ ou: 'place', pres: [35.4, -14.4], rayon: 7, l: 3.6, p: 0.8, a: 0.15, dur: 0, objets: [['grande_jarre', -1.7, 0, { h: 0.75 }], ['cruche_haute', -1.25, 0.1, {}], ['jarre', -0.85, -0.05, { t: 1.5 }], ['grande_jarre', -0.35, 0.05, { h: 0.6 }], ['seau', 0.1, 0, {}], ['cruche_haute', 0.5, 0.08, {}], ['jarre', 0.85, -0.06, { t: 1.6 }], ['grande_jarre', 1.35, 0.05, { h: 0.7 }], ['outre', 1.8, 0.1, {}]] }],
    gens: [{ d: 0, u: -1.6, v: 0.85, a: -1.2, tenue: 'femme', gestes: CAUSE }, { d: 0, u: -0.7, v: 0.95, a: -1.4, tenue: 'femme', gestes: CAUSE }, { d: 0, u: 0.3, v: 0.85, a: -1.7, tenue: 'porteur', gestes: ['reflechir', 'prier_non'] }, { d: 0, u: 1.2, v: 0.9, a: -1.5, tenue: 'femme', gestes: RALE }, { d: 0, u: 2, v: 0.8, a: -1.6, tenue: 'gamin', gestes: ['reflechir', null] }],
  },
  /** Un mur fendu, rue des Libraires. Trois jours pour le refaire : on voit l'ouvrage avancer. */
  mur_1: {
    heures: [7, 17.6], garde: true,
    decors: [{ ou: 'mur', cle: 'mur', pres: [2, 25], rayon: 42, l: 3.4, p: 1.3, passage: 1.1, dur: 0.5, objets: [['eboulis', -0.5, 0.6, { k: 0.95, h: 0.6, n: 26 }], ['gravats', 0.8, 0.6, { k: 0.6, h: 0.35, n: 18 }], ['brique', 1.4, 0.4, { n: 14 }], ['pelle', -1.4, 0.2, { rx: -0.2, a: 0 }], ['couffin', 0.2, 1.15, {}]] }],
    gens: [{ d: 0, u: -1.1, v: 1.7, a: PI, tenue: 'porteur', gestes: ['reflechir', 'montrer'] }, { d: 0, u: 0.4, v: 1.9, a: PI, tenue: 'marchand', gestes: RALE }],
  },
  mur_2: {
    heures: [6.5, 17.6], garde: true,
    decors: [{ ou: 'mur', cle: 'mur', pres: [2, 25], rayon: 42, l: 3.4, p: 1.3, passage: 1.1, dur: 2.2, objets: [['echafaud_place', 0, 0.05, { a: 0, l: 3.1, h: 2.9 }], ['brique', -1.2, 1.1, { n: 26 }], ['baquet', 0.5, 1.2, { plein: false }], ['gravats', 1.4, 1, { k: 0.4, h: 0.22, n: 9 }]] }],
    gens: [{ d: 0, u: 0.4, v: 1.75, a: PI, tenue: 'porteur', gestes: ['prendre', 'montrer', 'prendre'], rythme: 3 }, { d: 0, u: -1.5, v: 1.8, a: 2.5, tenue: 'porteur', gestes: ['prendre', 'reflechir'], rythme: 3 }],
  },
  mur_3: {
    heures: [6.5, 14], garde: true,
    decors: [{ ou: 'mur', cle: 'mur', pres: [2, 25], rayon: 42, l: 3.4, p: 1.3, passage: 1.1, dur: 0.3, objets: [['mur_pise', 0, 0.08, { a: 0, l: 3.0, h: 2.4, e: 0.1, couleur: 0xb9a07c }], ['brique', 1.3, 0.55, { n: 6 }], ['baquet', -1.2, 0.6, { plein: false }], ['balai', -1.5, 0.2, { rx: -0.15, a: 0 }], ['brins', 0, 0.9, { k: 0.9, n: 30 }]] }],
    gens: [{ d: 0, u: -0.4, v: 1.5, a: PI, tenue: 'marchand', gestes: ['reflechir', 'saluer'] }],
  },
  /** Jeudi soir : des lampes posées sur les seuils, pour que la ruelle soit claire avant le vendredi. */
  lampes_seuils: { heures: [18.6, 23.6], lampes: { pres: [[30, 30], [54, 46], [70, 0], [20, -42], [-10, 25], [90, 0]], n: 16 }, decors: [], gens: [] },
  /** Vendredi, à la porte de la mosquée : du pain pour qui en veut. On ne demande rien à personne. */
  aumone: {
    heures: [10.4, 15.6],
    decors: [{ ou: 'place', pres: [18.6, -11], rayon: 6, l: 2.4, p: 1, a: PI / 2, dur: 0.5, objets: [['natte', 0, 0, { a: 0, l: 2.3, p: 0.95 }], ['couffin', -0.7, 0, { k: 0.34, h: 0.3 }], ['couffin', 0.05, 0.05, { k: 0.34, h: 0.3 }], ...[-0.82, -0.6, -0.7, -0.06, 0.15, 0.05].map((x, i) => ['pain', x, i % 3 === 2 ? 0.1 : -0.06, { y: 0.27 + (i % 3) * 0.035, a: i }]), ['cruche_haute', 0.75, 0, {}], ['ecuelle', 0.6, 0.3, { plein: 'dattes' }]] }],
    gens: [{ d: 0, u: -0.4, v: -0.75, a: 0, tenue: 'savant', gestes: ['prendre', 'saluer', 'prendre'] }, { d: 0, u: -1.75, v: 0.3, a: 1.7, tenue: 'femme', gestes: ['prendre', 'saluer'] }, { d: 0, u: 1.8, v: 0.1, a: -1.6, tenue: 'nomade', gestes: ['saluer', null] }, { d: 0, u: 1.5, v: 0.95, a: -2.2, tenue: 'gamin', gestes: ['prendre', 'rire'] }],
  },
  /** Les teinturiers ont pendu tout le bleu et tout le rouge de la semaine au-dessus de la rue. */
  teinturiers: {
    heures: [6.4, 18.2],
    decors: [
      { ou: 'travers', pres: [16, 34], rayon: 30, l: 3.4, haut: true, objets: [['robes', 0, -0.2, { a: 0, l: 3.3, h: 4.1, n: 4, avant: 1.35, teintes: [0x24407a, 0x2c4a80] }]] }, { ou: 'travers', pres: [12, 36], rayon: 30, l: 3.4, haut: true, objets: [['robes', 0, -0.2, { a: 0, l: 3.3, h: 4.3, n: 4, avant: 1.5, teintes: [0x8a2a20, 0x9a3424] }]] },
      { ou: 'travers', pres: [-56, -45], rayon: 40, l: 3.6, haut: true, objets: [['fil_echeveaux', 0, -0.18, { a: 0, l: 3.4, h: 3.5, n: 16, bois: false }]] }, { ou: 'travers', pres: [-66, -55], rayon: 40, l: 3.6, haut: true, objets: [['robes', 0, 0, { a: 0, l: 3.4, h: 4.2, n: 4, avant: 1.4, teintes: [0x9a7428, 0x8a2a20, 0x2c4a80] }]] },
      { ou: 'place', pres: [22.5, 8], rayon: 9, l: 2.4, p: 1.2, a: 1.2, dur: 0.7, ens: 'teint_cuves' },
    ],
    gens: [{ d: 4, u: -0.9, v: 1.3, a: 2.6, tenue: 'porteur', gestes: ['prendre', 'montrer'], rythme: 3 }, { d: 4, u: 0.7, v: 1.5, a: PI, tenue: 'femme', gestes: ACHAT }],
  },
  /** Samedi matin : le trousseau sort de la maison, et toute la rue le compte. */
  trousseau: {
    heures: [8.6, 15],
    decors: [{ ou: 'mur', pres: [31, -32], rayon: 40, l: 3.2, p: 1.4, passage: 1, dur: 0.6, objets: [['natte', 0, 0.75, { a: 0, l: 3.2, p: 1.3, couleur: 0x7a3a28 }], ['tas_coffres', -1, 0.45, { a: 0.05, n: 2, l: 0.95 }], ['coffre', 0.3, 0.4, { a: -0.05, l: 0.95 }], ['pile_tissus', 0.3, 0.4, { y: 0.47, n: 5, soie: true }], ['pile_tissus', 1.15, 0.45, { n: 9 }], ['coussin', 1.3, 1, {}], ['chandelier', -0.2, 1.05, {}], ['rouleau_soie', -0.9, 1.1, { l: 0.7 }]] }],
    gens: [{ d: 0, u: -1.6, v: 1.9, a: 2.6, tenue: 'femme', gestes: ['montrer', 'rire', 'parler'] }, { d: 0, u: -2.2, v: 1.1, a: 1.9, tenue: 'femme', gestes: CAUSE }, { d: 0, u: 1.9, v: 2.1, a: -2.5, tenue: 'femme', gestes: ['rire', 'parler', 'montrer'] }, { d: 0, u: 2.5, v: 1.7, a: -2.4, tenue: 'femme', gestes: CAUSE }, { d: 0, u: 2.2, v: 1.1, a: -1.8, tenue: 'gamin', gestes: ['montrer', 'rire'] }],
  },
  /** Samedi soir, après la dernière prière : la noce traverse la ville, lanternes et tambours. */
  noce: { heures: [20.1, 22.6], cortege: { n: 20, lampes: 9, allure: 0.78, route: [[100, 30], [80, -2.5], [52, 0], [43.8, -8.6], [30, -26], [16, -70]] }, decors: [], gens: [] },
  /** Un navire est au port : la place se remplit d'amphores, de tonneaux et de gens qui font semblant de ne pas être intéressés. */
  navire: {
    heures: [7.4, 17.8],
    decors: [
      { ...PLACE, pres: [39, -3], l: 3, p: 2, a: 0.3, objets: [['pyramide_jarres', -0.5, -0.45, { a: 0, n: 5, t: 1.7, couleur: 0x9a5a3a }], ['tonneau', 1.1, -0.5, {}], ['tonneau', 1.25, 0.15, {}], ['tonneau', 0.7, 0.55, { couche: true, a: 0.4 }], ['corde_lovee', -0.4, 0.6, { k: 0.3 }]] },
      { ...PLACE, pres: [35, 2], l: 2.8, p: 2, a: -0.4, objets: [['ballot', -0.6, -0.3, { a: 0.05, l: 1, h: 0.6 }], ['ballot', 0.5, -0.35, { a: -0.1, l: 0.95, h: 0.55 }], ['ballot', -0.05, -0.3, { a: 0.1, y: 0.58, l: 1 }], ['caisse', 0.9, 0.45, { t: 1.2, couvercle: false }], ['caisse', -0.9, 0.5, { t: 1.1 }], ['rouleau_soie', 0.1, 0.5, { l: 0.8 }]] },
      { ou: 'mur', pres: [70, 0], rayon: 26, l: 2.1, p: 0.9, dur: 0.8, objets: [['tonneau', -0.7, 0.4, {}], ['tonneau', -0.1, 0.35, {}], ['tonneau', -0.4, 0.38, { y: 0.78 }], ['tonneau', 0.6, 0.45, { couche: true, a: 0 }]] }, { ou: 'mur', pres: [96, 0], rayon: 30, l: 2.1, p: 0.9, dur: 0.8, ens: 'ballots' },
      { ou: 'mur', pres: [124, -4], rayon: 30, l: 2.1, p: 1, dur: 0.7, objets: [['pyramide_jarres', 0, 0.3, { a: 0, n: 5, t: 1.6, couleur: 0x9a5a3a }]] },
    ],
    gens: [{ d: 0, u: 0.2, v: -1.3, a: 0.2, tenue: 'marchand', gestes: VEND }, { d: 0, u: -0.6, v: 1.5, a: PI, tenue: 'marchand', gestes: ACHAT }, { d: 0, u: 0.8, v: 1.6, a: -2.8, tenue: 'savant', gestes: ['reflechir', 'montrer'] }, { d: 1, u: 0, v: -1.25, a: 0, tenue: 'marchand', gestes: VEND }, { d: 1, u: -0.5, v: 1.5, a: PI, tenue: 'femme', gestes: ACHAT }, { d: 1, u: 0.5, v: 1.55, a: PI, tenue: 'femme', gestes: CAUSE }, { d: 2, u: 1.4, v: 0.7, a: -0.6, tenue: 'porteur', gestes: ['prendre', 'reflechir'] }, { d: 3, u: -1.4, v: 0.7, a: 0.6, tenue: 'porteur', gestes: ['prendre', 'montrer'] }],
  },
  /** La caravane du Djérid : dattes, sel, laine, et trois dromadaires qui regardent tout le monde de haut. */
  caravane: {
    heures: [6.8, 17.4],
    decors: [
      { ...PLACE, pres: [37, -1], l: 3, p: 2.2, a: 0.1, objets: [['couffin', -0.9, -0.3, { k: 0.34, h: 0.42, plein: 'dattes' }], ['couffin', -0.15, -0.35, { k: 0.34, h: 0.42, plein: 'dattes' }], ['couffin', 0.6, -0.3, { k: 0.34, h: 0.42, plein: 'dattes' }], ['sac', -0.6, 0.5, { ouvert: 'sel', h: 0.55, k: 0.3 }], ['sac', 0.15, 0.5, { ouvert: 'sel', h: 0.5, k: 0.3 }], ['tapis_roule', 1.05, 0.5, { a: 0.4, l: 1.2 }], ['selle', 1.1, -0.35, { y: 0.1 }]] },
      { ...PLACE, pres: [41, 2], l: 2.8, p: 2, a: -0.5, objets: [['ballot', -0.5, -0.2, { l: 1.1, h: 0.62, toile: 0x57493a }], ['ballot', 0.6, -0.2, { l: 1, h: 0.6, toile: 0x57493a, a: 0.1 }], ['pile_peaux', 0, 0.6, { n: 6 }], ['corde_lovee', 1, 0.6, {}]] },
    ],
    betes: [{ pres: [5.5, 166], a: 1.2, graine: 3 }, { pres: [8.5, 169], a: 1.7, graine: 8 }, { pres: [-5.5, 167.5], a: -1, graine: 14 }],
    gens: [{ d: 0, u: 0, v: -1.2, a: 0, tenue: 'nomade', gestes: VEND }, { d: 0, u: -0.6, v: 1.5, a: PI, tenue: 'femme', gestes: ACHAT }, { d: 0, u: 0.5, v: 1.5, a: PI, tenue: 'marchand', gestes: ACHAT }, { d: 1, u: 0, v: -1.1, a: 0, tenue: 'nomade', gestes: ['reflechir', 'parler'] }, { d: 1, u: 0, v: 1.5, a: PI, tenue: 'marchand', gestes: CAUSE }],
  },
  /** Le blé nouveau : on le mesure en plein air, devant témoins. */
  ble: {
    heures: [6.2, 12.8],
    decors: [{ ...PLACE, pres: [38, -2], l: 3.4, p: 2.2, a: -0.15, objets: [['natte', 0, 0.2, { a: 0, l: 2.4, p: 1.5 }], ['contenu', 0, 0.2, { quoi: 'ble', k: 0.75, h: 0.42 }], ['sac', -1.4, -0.6, { h: 0.85, k: 0.3 }], ['sac', -0.8, -0.75, { h: 0.85, k: 0.3 }], ['sac', -1.1, -0.65, { couche: true, y: 0.72, a: 0.1 }], ['sac', 1.3, -0.6, { ouvert: 'ble', h: 0.75, k: 0.3 }], ['pelle', 1.5, 0.6, { a: 0.4, rx: -1.45, y: 0.08 }], ['couffin', 1.1, 0.9, { plein: 'ble' }]] }],
    gens: [{ d: 0, u: 1.7, v: 0.2, a: -1.6, tenue: 'porteur', gestes: ['prendre', 'prendre', 'reflechir'], rythme: 3 }, { d: 0, u: -0.3, v: 1.6, a: PI, tenue: 'marchand', gestes: ['reflechir', 'montrer'] }, { d: 0, u: 0.5, v: 1.7, a: -2.8, tenue: 'femme', gestes: CAUSE }, { d: 0, u: -1.8, v: 0.4, a: 1.6, tenue: 'savant', gestes: ['reflechir', 'prier_non'] }],
  },
  /** Le sac était percé : une traînée blanche de la porte jusqu'au four, que tout le monde suit des yeux. */
  farine: {
    heures: [6.6, 11.8], trainee: { route: [[80, -2.5], [52, 0], [43.8, -8.6], [30, -26]], couleur: 1 },
    decors: [{ ou: 'mur', pres: [31, -27], rayon: 30, l: 1.6, p: 0.9, dur: 0.4, objets: [['sac', 0, 0.4, { couche: true, y: 0.12, a: 0.3 }], ['contenu', 0.45, 0.55, { quoi: 'sel', k: 0.35, h: 0.14 }]] }],
    gens: [{ d: 0, u: -0.8, v: 1.3, a: 2.6, tenue: 'porteur', gestes: ['reflechir', 'prier_non'] }, { d: 0, u: 0.7, v: 1.4, a: -2.6, tenue: 'femme', gestes: RALE }],
  },
  /** Le crieur : il annonce, on s'approche, on n'écoute que la fin. */
  crieur: {
    heures: [9.4, 11.6], decors: [{ ou: 'place', pres: [36, -8], rayon: 9, l: 1.2, p: 1.2, a: 0.6, dur: 0.4, objets: [['billot', 0, 0, { t: 1.4, hache: false }]] }],
    gens: [{ d: 0, u: 0, v: 0, a: 0, haut: 0.65, tenue: 'garde', gestes: ['parler', 'montrer', 'parler'], rythme: 2.2 }, ...[-1.1, -0.55, 0, 0.6, 1.15].map((q, i) => ({ d: 0, u: Math.sin(q) * (3 + (i % 2) * 0.6), v: 0.75 + Math.cos(q) * (3 + (i % 2) * 0.6), a: q + PI, tenue: ['femme', 'marchand', 'porteur', 'gamin', 'femme'][i], gestes: ['reflechir', 'parler', null] }))],
  },
};
/** Noms sous lesquels la ville en reparle : les étapes du mur n'en font qu'un. */
export const nomCommun = (id) => id.replace(/_\d$/, '');
