/**
 * Tous ceux qui parlent. `tenue` sert à creerHumain, `portrait` à l'enluminure.
 * statut : H historique, P plausible, F fiction.
 */
const BRUN = '#c98f62', HALE = '#b87a4c', CLAIR = '#dcae82', SOMBRE = '#8a5634', NOIR = '#23140b';
const OCRE = ['#e2b552', '#b67d28'], VERT = ['#6fae9b', '#2c6b62'], BLEU = ['#5f97b3', '#24506e'], ROUGE = ['#c46a5c', '#7a2730'], NUIT = ['#2f3870', '#12152f'];

export const PERSONNAGES = {
  ibn: { nom: 'Abd al-Rahman', titre: 'quinze ans, étudiant', tenue: 'etudiant', statut: 'H',
    portrait: { peau: CLAIR, fond: OCRE, coiffe: { type: 'turban', couleur: '#f4ead6', calotte: '#8c2f39' }, habit: { couleur: '#2f6f8f', couleur2: '#f4ead6' }, sourcil: { h: 2, a: -1, e: 6 }, sourire: 0.35, regard: 5 } },
  rachid: { nom: 'Rachid', titre: 'l’ami de toujours', tenue: 'gamin', statut: 'F',
    portrait: { peau: BRUN, fond: ROUGE, coiffe: { type: 'boucles', couleur: '#22130b' }, habit: { couleur: '#b98a5a', couleur2: '#e9a21b', galon: '#e9a21b' }, sourcil: { h: 3, a: 3, e: 7 }, sourire: 1.1, regard: -5, iris: '#5b3416' } },
  hamdan: { nom: 'Hamdan', titre: 'marchand de fruits', tenue: 'marchand', statut: 'F',
    portrait: { peau: HALE, fond: VERT, coiffe: { type: 'turban', couleur: '#d9a35b' }, habit: { couleur: '#7c8450', couleur2: '#e8c98f', rayures: '#68703f' }, barbe: { type: 'ronde', couleur: '#5b4a3c' }, sourcil: { h: -4, a: 6, e: 10, couleur: '#3d2f24' }, sourire: -0.8, nez: 14, rides: true } },
  garde: { nom: 'Le garde', titre: 'du souk', tenue: 'garde', statut: 'P',
    portrait: { peau: BRUN, fond: BLEU, coiffe: { type: 'turban', couleur: '#a3322e', joyau: '#d8a93f' }, habit: { couleur: '#2f6f8f', couleur2: '#7b4a2a', galon: '#e8c98f' }, barbe: { type: 'ronde', couleur: NOIR }, sourcil: { h: -5, a: 4, e: 8 }, sourire: -0.5 } },
  abd_salam: { nom: 'Ibn Abd al-Salam', titre: 'juge, et maître de droit', tenue: 'marchand', statut: 'H',
    portrait: { peau: HALE, fond: NUIT, coiffe: { type: 'turban', couleur: '#8f8878' }, habit: { type: 'burnous', couleur: '#343a44', couleur2: '#5d5a50' }, barbe: { type: 'longue', couleur: '#6d6a66' }, sourcil: { h: -4, a: 3, e: 10, couleur: '#4a4744' }, plisse: 0.5, rides: true, sourire: -0.15 } },
  younes: { nom: 'Younes', titre: 'le voisin de natte', tenue: 'etudiant', statut: 'F' }, eleve1: { nom: 'Un élève', titre: '', tenue: 'marchand', statut: 'F' }, eleve2: { nom: 'Un élève', titre: '', tenue: 'marchand', statut: 'F' }, eleve3: { nom: 'Un élève', titre: '', tenue: 'marchand', statut: 'F' },
  soldat1: { nom: 'Un soldat de Fès', titre: '', tenue: 'soldat', statut: 'P' }, soldat2: { nom: 'Un soldat bavard', titre: '', tenue: 'soldat', statut: 'P' }, soldat3: { nom: 'La sentinelle', titre: 'de Fès', tenue: 'soldat', statut: 'P' },
  vieux: { nom: 'Le vieil homme à la mule', titre: '', tenue: 'savant', statut: 'H' },
  abili: { nom: 'Al-Abili', titre: 'et sa mule', tenue: 'savant', statut: 'H',
    portrait: { peau: CLAIR, fond: BLEU, coiffe: { type: 'turban', couleur: '#f7efdc', pan: true }, habit: { type: 'burnous', couleur: '#f0e2c4', couleur2: '#7c8450' }, barbe: { type: 'longue', couleur: '#ddd3c2', trait: '#a2937d' }, sourcil: { h: 5, a: -2, e: 8, couleur: '#cfc3ae' }, sourire: 0.8, plisse: 0.6, rides: true, nez: 13 } },
  bousaid: { nom: 'Bou Saïd', titre: 'le conteur', tenue: 'marchand', statut: 'F',
    portrait: { peau: HALE, fond: ROUGE, coiffe: { type: 'turban', couleur: '#8c2f39', joyau: '#e9a21b' }, habit: { couleur: '#4d3a49', couleur2: '#b98a3c', galon: '#c8963c' }, barbe: { type: 'pointue', couleur: '#2f1c11' }, sourcil: { h: 9, a: -5, e: 8 }, sourire: 0.6, khol: true, nez: 14 } },
  gardienne: { nom: 'Mbarka', titre: 'gardienne du Vieux Puits', tenue: 'femme', statut: 'F',
    portrait: { peau: SOMBRE, fond: VERT, femme: true, coiffe: { type: 'voile', couleur: '#b5623c', bandeau: '#e9a21b', facon: 'croise' }, habit: { couleur: '#1d2347', couleur2: '#b5623c' }, sourcil: { h: 1, a: 2, e: 6 }, sourire: 0.1, rides: true, boucle: false } },
  chef: { nom: 'Cheikh Yahya', titre: 'chef des Awlad Mhalhal', tenue: 'nomade', statut: 'F',
    portrait: { peau: SOMBRE, fond: OCRE, coiffe: { type: 'cheche', couleur: '#26356b' }, habit: { type: 'burnous', couleur: '#e8c98f', couleur2: '#5a3a28' }, barbe: { type: 'courte', couleur: '#5e5750' }, sourcil: { h: -3, a: 3, e: 8, couleur: '#3a322c' }, plisse: 0.8, rides: true, sourire: 0, nez: 15 } },
  tamerlan: { nom: 'Tamerlan', titre: 'l’émir de fer', tenue: 'tamerlan', statut: 'H',
    portrait: { peau: '#c99a6b', fond: NUIT, nuit: true, coiffe: { type: 'fourrure', couleur: '#8c2f39', poil: '#4a3324' }, habit: { type: 'burnous', couleur: '#e9a21b', couleur2: '#1f4e63' }, barbe: { type: 'mongole', couleur: '#8d5a3a' }, sourcil: { h: -5, a: 5, e: 7, couleur: '#5a3520' }, plisse: 0.95, sourire: -0.1, rides: true } },
  vieil_ibn: { nom: 'Ibn Khaldoun', titre: 'soixante-neuf ans', tenue: 'vieil_ibn', statut: 'H',
    portrait: { peau: CLAIR, fond: NUIT, nuit: true, coiffe: { type: 'turban', couleur: '#ece2cc' }, habit: { type: 'burnous', couleur: '#d8c8a4', couleur2: '#4b3324' }, barbe: { type: 'longue', couleur: '#eee7da', trait: '#b5aa98' }, sourcil: { h: 1, a: -3, e: 8, couleur: '#e4dccd' }, plisse: 0.4, sourire: 0.3, rides: true, regard: 5 } },
  vieux_rachid: { nom: 'Rachid', titre: '', tenue: 'soldat', statut: 'F',
    portrait: { peau: HALE, fond: NUIT, nuit: true, coiffe: { type: 'capuche', couleur: '#2c2740' }, habit: { type: 'armure', couleur: '#5f6468', couleur2: '#8c2f39' }, barbe: { type: 'ronde', couleur: '#cfc8bc', trait: '#8f877a' }, sourcil: { h: 2, a: 3, e: 8, couleur: '#cfc8bc' }, sourire: 0.4, rides: true, regard: -5, iris: '#5b3416' } },
  porteur: { nom: 'Salem', titre: 'porteur d’eau', tenue: 'porteur', statut: 'F',
    portrait: { peau: SOMBRE, fond: BLEU, coiffe: { type: 'calotte', couleur: '#b5623c' }, habit: { couleur: '#e8c98f', couleur2: '#8a5a33' }, barbe: { type: 'courte', couleur: NOIR }, sourcil: { h: 5, a: -2, e: 7 }, sourire: 0.9 } },
  epices: { nom: 'Lalla Zohra', titre: 'marchande d’épices', tenue: 'femme', statut: 'F',
    portrait: { peau: CLAIR, fond: ROUGE, femme: true, coiffe: { type: 'voile', couleur: '#e9a21b', bandeau: '#8c2f39' }, habit: { couleur: '#2a9d8f', couleur2: '#f4ead6' }, sourcil: { h: 5, a: 0, e: 5 }, sourire: 0.8, regard: -4 } },
  berger: { nom: 'Othman', titre: 'berger', tenue: 'nomade', statut: 'F',
    portrait: { peau: HALE, fond: VERT, coiffe: { type: 'cheche', couleur: '#8a6a45' }, habit: { type: 'burnous', couleur: '#e8d9b8', couleur2: '#8a6a45' }, barbe: { type: 'courte', couleur: '#3a261a' }, sourcil: { h: 0, a: -2, e: 7 }, plisse: 0.5, sourire: 0.4 } },
  pecheur: { nom: 'Am Brahim', titre: 'pêcheur du lac', tenue: 'porteur', statut: 'F',
    portrait: { peau: SOMBRE, fond: BLEU, coiffe: { type: 'calotte', couleur: '#8c2f39', cheveux: '#d8d2c6' }, habit: { couleur: '#6f8fa0', couleur2: '#f0e2c4' }, barbe: { type: 'ronde', couleur: '#ded8cc', trait: '#a49c8d' }, sourcil: { h: 3, a: -3, e: 8, couleur: '#ded8cc' }, plisse: 0.9, sourire: 0.6, rides: true } },
  guide: { nom: 'Moussa', titre: 'guide de la caravane', tenue: 'nomade', statut: 'F',
    portrait: { peau: '#6d4128', fond: OCRE, coiffe: { type: 'cheche', couleur: '#f0e4c8' }, habit: { type: 'burnous', couleur: '#2f6f8f', couleur2: '#1d2347' }, barbe: { type: 'courte', couleur: '#1a0f08' }, sourcil: { h: 2, a: 0, e: 7 }, plisse: 0.4, sourire: 0.3 } },
  enfant: { nom: 'Nour', titre: 'et son chat', tenue: 'gamin', statut: 'F',
    portrait: { peau: BRUN, fond: VERT, enfant: true, coiffe: { type: 'boucles', couleur: '#22130b' }, habit: { couleur: '#b5623c', couleur2: '#f4ead6' }, sourcil: { h: 7, a: -3, e: 5 }, sourire: 1, regard: -3 } },
  // passants bavards
  barbier: { nom: 'Le barbier', titre: '', tenue: 'marchand', statut: 'F',
    portrait: { peau: CLAIR, fond: BLEU, coiffe: { type: 'turban', couleur: '#e4d4ae', calotte: '#2a9d8f' }, habit: { couleur: '#f4ead6', couleur2: '#2f6f8f', galon: '#2f6f8f' }, barbe: { type: 'pointue', couleur: '#1d120b' }, sourcil: { h: 6, a: -4, e: 5 }, sourire: 0.9 } },
  boulangere: { nom: 'La boulangère', titre: '', tenue: 'femme', statut: 'F',
    portrait: { peau: BRUN, fond: OCRE, femme: true, coiffe: { type: 'voile', couleur: '#f4ead6' }, habit: { couleur: '#8c2f39', couleur2: '#f4ead6' }, sourcil: { h: -1, a: 4, e: 6 }, sourire: 0.4 } },
  potier: { nom: 'Le potier', titre: '', tenue: 'porteur', statut: 'F',
    portrait: { peau: HALE, fond: ROUGE, coiffe: { type: 'calotte', couleur: '#7c8450' }, habit: { couleur: '#b5623c', couleur2: '#e8c98f' }, barbe: { type: 'ronde', couleur: '#3c2718' }, sourcil: { h: 1, a: 1, e: 9 }, sourire: 0.2 } },
  tisserande: { nom: 'La tisserande', titre: '', tenue: 'femme', statut: 'F',
    portrait: { peau: HALE, fond: BLEU, femme: true, coiffe: { type: 'voile', couleur: '#5b3d78', bandeau: '#e9a21b' }, habit: { couleur: '#e9a21b', couleur2: '#f4ead6' }, sourcil: { h: 3, a: 1, e: 5 }, sourire: 0.6, regard: 5 } },
  etudiant: { nom: 'Un étudiant', titre: 'de la Zitouna', tenue: 'etudiant', statut: 'F',
    portrait: { peau: BRUN, fond: VERT, coiffe: { type: 'turban', couleur: '#f4ead6' }, habit: { couleur: '#6b5a86', couleur2: '#f4ead6' }, barbe: { type: 'duvet', couleur: NOIR }, sourcil: { h: 4, a: -5, e: 5 }, sourire: -0.3, regard: -5 } },
  changeur: { nom: 'Le changeur', titre: '', tenue: 'marchand', statut: 'F',
    portrait: { peau: CLAIR, fond: OCRE, coiffe: { type: 'turban', couleur: '#1f4e63', joyau: '#e3bb5d' }, habit: { type: 'burnous', couleur: '#f0e2c4', couleur2: '#8c2f39' }, barbe: { type: 'pointue', couleur: '#6b5a4a' }, sourcil: { h: -1, a: 4, e: 6 }, plisse: 0.9, sourire: 0.5, rides: true } },
  matelot: { nom: 'Un matelot génois', titre: '', tenue: 'porteur', statut: 'P',
    portrait: { peau: '#e3b592', fond: BLEU, coiffe: { type: 'calotte', couleur: '#a3322e', cheveux: '#8a4f26' }, habit: { couleur: '#f4ead6', couleur2: '#2f6f8f', rayures: '#d9c39a' }, barbe: { type: 'courte', couleur: '#8a4f26' }, sourcil: { h: 3, a: 0, e: 6, couleur: '#6d3b1a' }, sourire: 0.7, iris: '#3f7089' } },
  crieur: { nom: 'Le crieur', titre: '', tenue: 'marchand', statut: 'F',
    portrait: { peau: HALE, fond: ROUGE, coiffe: { type: 'turban', couleur: '#2a9d8f' }, habit: { couleur: '#8c2f39', couleur2: '#f4ead6' }, barbe: { type: 'courte', couleur: NOIR }, sourcil: { h: 8, a: -4, e: 8 }, sourire: 0.5 } },
  auditeur1: { nom: 'Un marchand', titre: '', statut: 'F' }, auditeur2: { nom: 'La cousine de Mbarka', titre: '', statut: 'F' }, auditeur3: { nom: 'Un porteur', titre: '', statut: 'F' }, auditeur4: { nom: 'Un gamin', titre: '', statut: 'F' },
  ziyan: { nom: 'Ziyan', titre: 'soldat de Fès', tenue: 'garde', statut: 'F' }, idriss: { nom: 'L’inconnu du puits', titre: '', tenue: 'porteur', statut: 'F' },
  foule: { nom: 'La foule', titre: '', tenue: 'marchand', statut: 'F', portrait: null },
  passant: { nom: 'Un passant', titre: '', tenue: 'marchand', statut: 'F', portrait: null },
};

const BARBES = { courte: 'courte', ronde: 'pleine', pointue: 'bouc', longue: 'longue' };
/** Graines qui donnent une chéchia aux « porteurs », pour coller à leur portrait. */
const GRAINES = { rachid: 7 /* son vrai visage et ses boucles : les mêmes que dans les scènes filmées */, abd_salam: 368, porteur: 1, pecheur: 2, potier: 3, matelot: 4 };
/** Leur tenue est déjà dessinée pour eux seuls. */
const SUR_MESURE = new Set(['ibn', 'rachid', 'garde', 'tamerlan', 'vieil_ibn', 'vieux_rachid']);

/** Le corps de chacun, en curseurs (personnages/corps/carrures.js) : âge, poids et muscle de -1 à 1, dos voûté, épaules rentrées ou en arrière. */
const CORPS = {
  hamdan: { corps: { ans: 52, poids: 1, muscle: -0.9, voute: 0.05, epaules: -0.2 }, taille: 1.67 }, gardienne: { corps: { ans: 46, poids: 0.2, muscle: 0.3, voute: 0.03, epaules: 0.2 }, taille: 1.61 },
  chef: { corps: { ans: 56, poids: -0.3, muscle: 0.3, voute: -0.05, epaules: 0.6 }, taille: 1.77 }, bousaid: { corps: { ans: 40, poids: 0.4, muscle: 0.15, epaules: 0.5 }, taille: 1.73 },
};
const QUINZE_ANS = { ans: 15, poids: -0.2, muscle: -0.4 };

/** Les élèves du cercle : quatre garçons du quartier, chacun sa laine et sa tête. */
const ELEVES = {
  younes: { tenue: 'gamin', graine: 31, couleurs: { robe: '#6d6a4c', parement: '#4b4634', foulard: '#8a7f66' } }, eleve1: { graine: 44, barbe: false, taille: 1.62, corps: QUINZE_ANS, couleurs: { robe: '#8f836a', parement: '#54483a', coiffe: '#9a917c' } },
  eleve2: { graine: 52, barbe: false, taille: 1.68, corps: QUINZE_ANS, couleurs: { robe: '#5d4c3c', parement: '#8a7a5c', coiffe: '#7d6b4c' } }, eleve3: { graine: 67, barbe: false, taille: 1.58, corps: QUINZE_ANS, couleurs: { robe: '#4d5a55', parement: '#8a806e', coiffe: '#a39a86' } },
};
/** Options de creerHumain pour que le personnage ressemble à son enluminure. */
export function apparence(id) {
  if (ELEVES[id]) return ELEVES[id];
  const p = PERSONNAGES[id]?.portrait; if (!p || SUR_MESURE.has(id)) return GRAINES[id] ? { graine: GRAINES[id] } : {};
  const poil = p.barbe?.couleur || p.coiffe.cheveux, barbe = p.barbe ? BARBES[p.barbe.type] || false : false;
  if (id === 'abili') return { barbe, couleurs: { barbe: poil } };
  const manteau = p.habit.type === 'burnous' || PERSONNAGES[id].tenue === 'etudiant', deuxTons = PERSONNAGES[id].tenue === 'etudiant';
  return {
    barbe, ...CORPS[id], ...(GRAINES[id] ? { graine: GRAINES[id] } : {}),
    couleurs: { peau: p.peau, robe: deuxTons ? p.habit.couleur2 : p.habit.couleur, parement: deuxTons ? p.habit.couleur : p.habit.couleur2, coiffe: p.coiffe.couleur, ...(p.coiffe.facon ? { facon: p.coiffe.facon } : {}), ...(manteau ? { burnous: deuxTons ? p.habit.couleur : p.habit.couleur2 } : {}), ...(poil ? { barbe: poil } : {}) },
  };
}
