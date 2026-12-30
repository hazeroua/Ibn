// Les passages retenus dans les enregistrements de Carnegie Mellon. Temps en secondes dans le fichier d'origine.
// SEULS : f fichier, de/a passage, boucle (secondes de raccord), haut (jamais les jambes), miroir: false (la main droite compte), visage.
// proche : distance entre les bustes pendant le contact (on était filmé plus loin) ; biais : a se tient de côté, vers la gauche de b (radians) ; tenir : secondes de contact en plus.
// DEUX : a est celui qui agit, b l'autre. contacts : [qui, sa main, ce qu'elle touche chez l'autre, début, fin].

/** Bassin mal calé chez quelques personnes filmées, en radians. */
export const BASCULES = { 40: 0.1, 80: 0.15, 111: 0.3, 113: 0.24 };

/** Trois marches : un cycle de deux pas chacune. */
export const MARCHES = { marche_adulte: { f: '82_10', de: 1.73, a: 2.87 }, marche_vieux: { f: '69_72', de: 1.1, a: 2.53 }, marche_enfant: { f: '56_07', de: 13.87, a: 15.1 } };

export const SEULS = {
  parler_vrai: { f: '19_08', de: 1.0, a: 9.4, boucle: 0.8, visage: 'parler' },
  parler_vif: { f: '19_08', de: 9.6, a: 16.8, boucle: 0.8, visage: 'parler' },
  repondre: { f: '18_08', de: 10.0, a: 13.4, visage: 'parler' },
  ecouter_vrai: { f: '18_08', de: 1.8, a: 9.8, boucle: 0.8, visage: 'ecouter' },
  rire_plie: { f: '79_70', de: 0.6, a: 6.2, visage: 'rire', miroir: false },
  rire_recule: { f: '80_44', de: 0.9, a: 7.4, visage: 'rire' },
  rire_court: { f: '79_70', de: 0.6, a: 3.6, visage: 'rire', miroir: false },
  rire_tete: { f: '80_44', de: 0.9, a: 4.1, visage: 'rire' },
  attendre_vrai: { f: '40_10', de: 2.6, a: 8.4, boucle: 1 },
  attendre_hanche: { f: '40_10', de: 38.4, a: 44.2, boucle: 0.8 },
  impatient: { f: '40_10', de: 18.0, a: 26.2, boucle: 0.8 },
  froid_vrai: { f: '79_68', de: 0.7, a: 9.3, visage: 'froid' },
  triste_vrai: { f: '79_71', de: 0.6, a: 8.5, visage: 'triste' },
  etirer: { f: '113_23', de: 0.4, a: 7.4, visage: 'bailler' },
  bailler: { f: '111_32', de: 0.1, a: 5.6, visage: 'bailler' },
  colere_vraie: { f: '80_48', de: 1.0, a: 8.9, visage: 'colere' },
};

export const DEUX = {
  reconforter: { a: '23_04', b: '22_04', de: 1.7, fin: 4.2, proche: 0.52, biais: 0.95, tenir: 1.2, contacts: [['a', 'D', 'hautG', 2.2, 3.6]], visage: ['tendre', 'triste'] },
  main_sur_epaule: { a: '22_07', b: '23_07', de: 0.1, fin: 2.5, proche: 0.52, biais: 0.6, tenir: 0.6, contacts: [['a', 'D', 'hautG', 0.65, 2.1]], visage: ['tendre', 'triste'] },
  deux_mains: { proche: 0.52, a: '22_05', b: '23_05', de: 0.3, fin: 4.25, contacts: [['a', 'G', 'epauleD', 0.95, 3.95], ['a', 'D', 'epauleG', 0.85, 3.9]], visage: ['tendre', 'triste'] },
  serrer_main: { a: '18_01', b: '19_01', de: 0.35, fin: 2.2, contacts: [['a', 'D', 'mainD', 0.8, 1.62]], visage: ['sourire', 'sourire'] },
  tirer_main: { elan: true, a: '18_03', b: '19_03', de: 1.3, fin: 4.85, contacts: [['a', 'D', 'mainD', 1.55, 4.75]], visage: ['effort', 'surprise'] },
  tirer_bras: { elan: true, proche: 0.72, a: '18_05', b: '19_05', de: 0.55, fin: 3.6, contacts: [['a', 'D', 'avantG', 1.15, 3.5]], visage: ['effort', 'surprise'] },
  bras_dessous: { a: '20_02', b: '21_02', de: 0.05, fin: 1.85, boucle: 0.5, haut: true, place: [-0.5, 0, 0], contacts: [['b', 'G', 'avantD', 0, 9]] },
  main_dans_main: { a: '22_08', b: '23_08', de: 0.05, fin: 1.85, boucle: 0.5, haut: true, place: [-0.56, 0, 0], contacts: [['a', 'D', 'mainG', 0, 9]] },
  se_disputer: { a: '18_10', b: '19_10', de: 0.5, fin: 6.7, contacts: [], visage: ['colere', 'colere'] },
  passer_boire: { a: '22_13', b: '23_13', de: 1.0, fin: 7.5, retourner: ['a'], contacts: [['b', 'D', 'objetD', 2.1, 2.55]] },
  converser: { a: '19_08', b: '18_08', de: 0.9, fin: 16.8, contacts: [], visage: ['parler', 'ecouter'] },
};
