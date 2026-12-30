/**
 * Tous les sons du jeu. Ce sont de vrais enregistrements, rangés dans `ressources/sons/` ; `index.json` dit quels fichiers existent.
 * Un son sans fichier se tait. Rien n'est calculé.
 *
 *   gain    niveau, une fois les prises égalisées · ref : distance (m) où il a perdu la moitié · portee : au-delà, on ne l'entend plus
 *   repos   temps minimal entre deux départs (s) · repli : le son qui le remplace s'il manque · avance : chargé dès le début
 *   lit     tourne en boucle (voir ambiances.js)
 */
export const SONS = {
  // Les pieds
  pas_pierre: { gain: 0.3, avance: true }, pas_terre: { gain: 0.3, avance: true, repli: 'pas_sable' }, pas_sable: { gain: 0.28, repli: 'pas_terre' }, pas_bois: { gain: 0.3, repli: 'pas_pierre' },
  reception: { gain: 0.4, avance: true, repli: 'pas_terre' }, eau: { gain: 0.35, repos: 0.12 },
  // Barq
  sabot_pierre: { gain: 0.42, avance: true, repli: 'sabot_terre' }, sabot_terre: { gain: 0.42, avance: true, repli: 'sabot_pierre' },
  galop_pierre: { gain: 0.46, avance: true, repli: 'sabot_pierre' }, galop_terre: { gain: 0.46, avance: true, repli: 'sabot_terre' },
  hennir: { gain: 0.5, ref: 22, portee: 180, repos: 3 }, ebrouer: { gain: 0.35, ref: 10, repos: 2 }, souffle: { gain: 0.16, ref: 5, portee: 25, repos: 0.5 }, selle: { gain: 0.14, repos: 0.4 },
  // Les bêtes qu'on voit
  ane: { gain: 0.4, ref: 18, portee: 110, repos: 8 }, chevre: { gain: 0.32, ref: 12, portee: 70, repos: 2 }, mouton: { gain: 0.32, ref: 14, portee: 90, repos: 2 }, dromadaire: { gain: 0.4, ref: 14, portee: 90, repos: 4 },
  coq: { gain: 0.32, ref: 22, portee: 130, repos: 10 }, chien: { gain: 0.36, ref: 24, portee: 220, repos: 0.6 }, pigeons: { gain: 0.26, ref: 10, portee: 60, repos: 5 }, hirondelles: { gain: 0.26, ref: 28, portee: 150, repos: 5 },
  // Les métiers et les choses
  marteau: { gain: 0.34, ref: 12, portee: 70 }, porte: { gain: 0.36, ref: 12, portee: 90, repos: 0.15 }, objet: { gain: 0.26, ref: 7, portee: 30, repos: 0.08 }, casse: { gain: 0.4, ref: 9, portee: 45, repos: 0.2 },
  tissu: { gain: 0.16, ref: 5, portee: 25, repos: 0.25 }, page: { gain: 0.24, avance: true, repos: 0.15 }, clic: { gain: 0.12, avance: true, repos: 0.06 },
  tonnerre: { gain: 0.7, ref: 900, portee: 9000, repos: 2 },
  // Les lits et les sources qui durent
  foule_loin: { gain: 0.5, lit: true }, foule_proche: { gain: 0.5, lit: true, repli: 'foule_loin' }, rue: { gain: 0.4, lit: true }, vent: { gain: 0.45, lit: true }, oiseaux: { gain: 0.4, lit: true }, grillons: { gain: 0.35, lit: true },
  rivage: { gain: 0.5, lit: true }, fontaine: { gain: 0.45, lit: true }, feu: { gain: 0.45, lit: true }, pluie: { gain: 0.6, lit: true },
};

/** Le sol sous le pied : quatre matières suffisent. */
export const SOL_DE = {
  pierre: 'pierre', ville: 'pierre', montagne: 'pierre', dalle: 'pierre', terrasse: 'pierre', toit: 'pierre', sable: 'sable', dune: 'sable', cote: 'sable', neige: 'sable', bois: 'bois', planche: 'bois',
  terre: 'terre', olivier: 'terre', steppe: 'terre', herbe: 'terre', sebkha: 'terre', sel: 'terre', paille: 'terre', piste: 'terre',
};

/** Les noms qu'emploient les autres modules. Un nom absent d'ici et de SONS se tait : c'est voulu (survol, erreur, tambours, mouches…). */
const ALIAS = {
  valider: 'clic', annuler: 'clic', clic: 'clic', indice: 'page', observation: 'page',
  prendre: 'tissu', etoffe: 'tissu', saut: 'tissu', cuir: 'selle', atterrissage: 'objet', boutique: 'porte', marteau: 'marteau',
  puiser: 'eau', eclaboussure: 'eau', plouf: 'eau', troupeau: 'mouton', forge: 'marteau',
};
const OISEAUX = { pigeons: 'pigeons', martinets: 'hirondelles', hirondelles: 'hirondelles' };

/** Nom demandé par le jeu -> nom d'un son, ou null s'il se tait. */
export function resoudre(nom, o) {
  if (nom === 'pas') return o?.sol === 'eau' ? 'eau' : 'pas_' + (SOL_DE[o?.sol] ?? 'terre');
  if (nom === 'sabot') { if (o?.sol === 'eau') return 'eau'; return (o?.course ? 'galop_' : 'sabot_') + ((SOL_DE[o?.sol] ?? 'terre') === 'pierre' || o?.sol === 'bois' ? 'pierre' : 'terre'); }
  if (nom === 'oiseau') return OISEAUX[o?.espece] ?? null;
  const n = ALIAS[nom] ?? nom; return SONS[n] ? n : null;
}
