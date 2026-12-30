// Les gens des étals : un métier, un corps, une place, une manie. Personne n'est tiré au sort ici. [F], d'après des métiers attestés [H].
// Marchandises : GENRES_O et GENRES_E de monde/batiments/souk.js (rang ouest, rang est, du nord au sud).
import { habiter } from '../corps/variete.js';

const PI = Math.PI, SOL = 12, COMPTOIR = 12.72;
const ARGILE = { couleur: '#8d8577', force: 0.8, haut: 1.02 }, SUIE = { couleur: '#1f1a17', force: 0.72, haut: 0.93 }, INDIGO = { couleur: '#1f3350', force: 0.88, haut: 0.88 }, HUILE = { couleur: '#4d4526', force: 0.35, haut: 0.9 }, SAFRAN = { couleur: '#8a6424', force: 0.5, haut: 0.84, doigts: true };
const cuir = (o) => ({ couleur: '#4b3323', cuir: true, bas: 0.52, bavette: true, tache: { couleur: '#1d1713', force: 0.5 }, ...o }), toile = (o) => ({ couleur: '#8f8671', bas: 0.55, bavette: false, ...o });
const roule = (ample = 0.8) => ({ ample, longue: false, roulee: true });
/**
 * Une personne d'étal. cote : 'O', 'E' (souk) ou 'P' (parasols de la place) ; rang : travée ou parasol.
 * rue : mètres devant la façade (négatif : dans la boutique) ; long : décalage le long de la rue ; tourne : angle par rapport à la rue.
 * sur : assis sur le comptoir. tient : ses manies, l'une après l'autre. aide : ne tient pas l'étal, il accompagne.
 */
const V = (cote, rang, qui, o) => ({ cote, rang, qui, rue: 0.5, long: 1.6, tourne: 0, assis: false, sur: false, aide: false, plages: null, ...o, tient: o.tient[0], manies: o.tient });

export const VENDEURS = [
  // ——— Rang ouest ———
  V('O', 0, habiter('homme', 201, { corps: 'rond', coupe: 'longue', tete: 'linge', age: 0.55, couleur: '#8c7a55', accent: '#5a4636', fiche: { barbe: 'pleine', ventre: 0.15, tache: SAFRAN } }), { assis: 1, rue: -1.75, long: 0, tourne: -0.2, tient: ['peser', 'mouches'] }),
  V('O', 1, habiter('homme', 202, { corps: 'grand', coupe: 'riche', tete: 'linge', age: 0.4, couleur: '#b5ab95', accent: '#4a565b', fiche: { peau: '#c4a284', barbe: 'courte', poil: '#4a3524' } }), { rue: 0.55, long: -1.3, tourne: 0.5, tient: ['etaler', 'heler'] }), // tailleur andalou, venu de Séville par la mer
  V('O', 2, habiter('ado', 203, { corps: 'sec', coupe: 'tunique', tete: 'nu', fiche: { cheveux: 'boucles', tablier: toile({ couleur: '#5d5346', tache: SUIE }), tache: { ...SUIE, force: 0.55 } } }), { rue: 0.45, long: 1.55, tourne: 0.9, tient: ['polir'] }), // apprenti de treize ans
  V('O', 4, habiter('homme', 204, { corps: 'sec', coupe: 'relevee', tete: 'calotte', age: 0.6, couleur: '#a69a82', fiche: { taille: 1.7, barbe: 'bouc', tache: ARGILE, manches: roule(), tablier: toile({ couleur: '#5f4a3c', tache: { couleur: '#8d8577', force: 0.55 } }) } }), { rue: 0.75, long: 1.35, tourne: 0.7, tient: ['accroupi'] }), // potier
  V('O', 5, habiter('homme', 205, { corps: 'large', coupe: 'saroual', tete: 'foulard', age: 0.45, couleur: '#5f7079', taille: 1.78, fiche: { barbe: 'pleine', tache: { ...SUIE, haut: 1.05 }, manches: roule(0.6), tablier: cuir(), epaules: 1.14 } }), { rue: 0.4, long: 1.5, tourne: -0.7, tient: ['marteler', 'manger'] }), // dinandier
  V('O', 6, habiter('vieille', 206, { corps: 'courbee', tete: 'croise', couleur: '#7d4a3e', fiche: { tache: SAFRAN } }), { sur: true, assis: true, rue: -0.3, long: -1.5, tourne: 0.3, tient: ['compter', 'somnoler'] }),
  V('O', 7, habiter('homme', 207, { corps: 'fort', coupe: 'burnous', tete: 'cheche', age: 0.5, couleur: '#9a7a45', fiche: { peau: '#6d4c37', barbe: 'moustache' } }), { sur: true, assis: true, rue: -0.35, long: 0.9, tourne: 0.15, tient: ['somnoler'] }), // assoupi sur ses tapis
  V('O', 8, habiter('vieux', 208, { corps: 'voute', coupe: 'manteau', tete: 'linge', age: 0.95, couleur: '#988b72', taille: 1.62, fiche: { barbe: 'longue', poil: '#9b958b', tache: HUILE, peau: '#a67f60' } }), { sur: true, assis: true, rue: -0.25, long: 1.45, tourne: -0.25, tient: ['egrener', 'somnoler'] }),
  V('O', 8, habiter('enfant', 209, { corps: 'moyen', coupe: 'tunique', tete: 'calotte', taille: 1.24, couleur: '#8c826e', fiche: { peau: '#a67f60' } }), { aide: true, rue: 0.55, long: 0.75, tourne: 2.6, tient: ['ranger', 'parler'] }), // son petit-fils
  V('O', 9, habiter('homme', 210, { corps: 'moyen', coupe: 'drape', tete: 'bonnet', age: 0.35, couleur: '#7c644a', fiche: { peau: '#5a4132', barbe: 'courte' } }), { rue: 0.55, long: -1.5, tourne: -0.5, tient: ['manger', 'heler'] }), // homme du Djérid, qui mange son fonds
  V('O', 12, habiter('homme', 212, { corps: 'voute', coupe: 'gilet', tete: 'calotte', age: 0.7, couleur: '#86705a', fiche: { barbe: 'courte', tablier: cuir({ bavette: false, bas: 0.6 }), tache: { couleur: '#3a2618', force: 0.5, haut: 0.86 } } }), { sur: true, assis: true, rue: -0.3, long: 1.45, tourne: 0.3, tient: ['recoudre'] }), // cordonnier
  // Deux frères teinturiers, exprès : même tête, même barbe, mêmes doigts bleus ; l'aîné est gros, le cadet non
  V('O', 13, habiter('homme', 213, { corps: 'fort', coupe: 'longue', tete: 'turban', age: 0.5, couleur: '#465e74', accent: '#988b72', taille: 1.74, fiche: { peau: '#9a7355', barbe: 'pleine', poil: '#241910', tache: INDIGO, manches: roule(0.9), visage: { forme: 'homme3:58,homme5:42/nez:5,machoire:4,long:3' } } }), { rue: 0.55, long: 1.55, tourne: -0.9, tient: ['disputer', 'reflechir'] }),
  V('O', 13, habiter('homme', 214, { corps: 'sec', coupe: 'saroual', tete: 'nu', age: 0.3, couleur: '#a69a82', accent: '#4a565b', taille: 1.72, fiche: { peau: '#9a7355', barbe: 'pleine', poil: '#241910', tache: { ...INDIGO, haut: 0.98 }, manches: roule(0.7), visage: { forme: 'homme3:58,homme5:42/nez:5,machoire:3,long:4' } } }), { aide: true, rue: 0.6, long: 0.45, tourne: 1.1, tient: ['juger', 'rire'] }),
  V('O', 14, habiter('femme', 215, { corps: 'forte', tete: 'foulard', age: 0.45, couleur: '#a07a52', fiche: { tache: ARGILE, manches: roule(), tablier: toile({ couleur: '#7d7462', tache: { couleur: '#8d8577', force: 0.6 } }), port: { mains: 10, pied: 2, a: 0.3, b: 0.6, c: 0.7, d: 0.2, pas: 0.4, tempo: 1.05 }, objets: [] } }), { rue: 0.5, long: -1.45, tourne: 0.25, tient: [null, 'heler'] }), // potière, les poings aux hanches
  V('O', 15, habiter('ado', 216, { corps: 'moyen', coupe: 'saroual', tete: 'bonnet', couleur: '#aca28d', fiche: { peau: '#7d5a41' } }), { rue: 0.7, long: 1.3, tourne: 0.55, assis: true, tient: ['recoudre', 'mouches'] }), // jeune vannier
  // ——— Rang est ———
  V('E', 0, habiter('homme', 221, { corps: 'grand', coupe: 'longue', tete: 'turban', age: 0.3, couleur: '#c2b89f', taille: 1.88, fiche: { barbe: 'bouc' } }), { rue: 0.7, long: -1.4, tourne: -0.4, tient: ['heler', 'jongler'] }),
  V('E', 1, habiter('homme', 222, { corps: 'voute', coupe: 'longue', tete: 'calotte', age: 0.65, couleur: '#8b867b', fiche: { peau: '#c4a88c', voute: 0.34, barbe: 'courte', carrure: 0.86 } }), { rue: 0.45, long: 1.5, tourne: -0.3, assis: 0.42, tient: ['recoudre'] }), // tisserand, pâle et voûté
  V('E', 3, habiter('homme', 223, { corps: 'petit', coupe: 'relevee', tete: 'rase', age: 0.35, couleur: '#78746b', fiche: { barbe: 'moustache', tache: SUIE, manches: roule(), tablier: cuir({ couleur: '#3a2a20', bas: 0.62 }) } }), { rue: 0.45, long: 1.45, tourne: 0.35, tient: ['marteler'], plages: [6.2, 9.4, 11.2, 12.7, 15.2, 18.2] }), // souvent parti livrer
  V('E', 4, habiter('etudiant', 224, { corps: 'moyen', coupe: 'gilet', tete: 'calotte', age: 0.12, couleur: '#bdb4a0', accent: '#63473f', fiche: { barbe: null } }), { rue: 0.28, long: 1.72, tourne: 0.3, tient: ['adosse', 'parler'] }),
  V('E', 6, habiter('femme', 225, { corps: 'ronde', tete: 'court', age: 0.4, couleur: '#6b7048', fiche: { tache: HUILE, manches: roule(0.9), tablier: toile() } }), { rue: -1.55, long: 0.3, tourne: 0, tient: ['pencher', 'peser'] }), // marchande d'olives, penchée vers sa cliente
  V('E', 7, habiter('nomade', 226, { corps: 'sec', coupe: 'drape', tete: 'cheche', age: 0.6, couleur: '#434b54', fiche: { peau: '#47332a' } }), { sur: true, assis: true, rue: -0.3, long: -1.45, tourne: 0.4, tient: ['mouches', null] }), // Saharien, venu avec le sel et les gommes
  V('E', 8, habiter('homme', 227, { corps: 'moyen', coupe: 'gilet', tete: 'degarni', age: 0.6, couleur: '#b9ae97', accent: '#484641', fiche: { tache: { ...SUIE, force: 0.4 } } }), { rue: -1.75, long: -0.5, tourne: PI, tient: ['ranger'] }), // de dos, à ses étagères
  V('E', 9, habiter('homme', 228, { corps: 'large', coupe: 'saroual', tete: 'nu', age: 0.42, couleur: '#63473f', accent: '#484641', taille: 1.76, fiche: { peau: '#c49c80', poil: '#4b3220', barbe: 'courte', iris: '#4a5a58', robe: { couleur: '#63473f', parement: '#3a2f2a', bas: 0.62, ampleur: 0.98, plis: 0.07, fente: 'longue', devant: '#8b867b' }, manches: { ample: 0.5 }, jambes: { couleur: '#484641', ample: 0.9, chausses: '#3f2b20' }, ceinture: { couleur: '#3f2b20', cuir: true }, manteau: { couleur: '#434b54', bord: null, bas: 0.7, devant: 1.05, cote: -1 } } }), { rue: 0.8, long: -0.9, tourne: 0.6, tient: ['compter', 'reflechir'] }), // un Pisan de passage, qui recompte
  V('E', 10, habiter('vieux', 229, { corps: 'sec', coupe: 'capuche', age: 0.85, couleur: '#6a675f', fiche: { barbe: 'pleine', peau: '#8c674a' } }), { rue: 0.6, long: 1.4, tourne: 0.75, assis: true, tient: ['manger', 'recoudre'] }),
  V('E', 11, habiter('homme', 230, { corps: 'grand', coupe: 'riche', tete: 'turban', age: 0.5, couleur: '#cbc2ae', accent: '#988b72', taille: 1.86, fiche: { peau: '#3d2b23', barbe: 'courte', carrure: 1.06 } }), { rue: 0.5, long: 1.6, tourne: -0.5, tient: ['juger', 'saluer'] }),
  V('E', 12, habiter('homme', 231, { corps: 'fort', coupe: 'saroual', tete: 'rase', age: 0.5, couleur: '#8c826c', taille: 1.7, fiche: { barbe: 'moustache', tache: { ...SUIE, haut: 1.0 }, manches: roule(0.6), tablier: cuir({ couleur: '#5b3f2a', bas: 0.46 }) } }), { rue: 0.6, long: 1.5, tourne: 1.25, tient: ['disputer'], plages: [5.9, 12.9, 15.4, 18.4] }), // se dispute avec son voisin
  V('E', 13, habiter('homme', 232, { corps: 'rond', coupe: 'burnous', tete: 'bonnet', age: 0.65, couleur: '#a59a83', taille: 1.6, fiche: { barbe: 'pleine', peau: '#7d5a41', burnous: { couleur: '#8d8371', bord: '#4b3b2e', bas: 0.42, ouverture: 0.7, capuche: 'basse', rejete: true } } }), { rue: 0.65, long: -1.55, tourne: -1.3, tient: ['prier_non', 'juger'] }),
  V('E', 15, habiter('savant', 233, { corps: 'sec', coupe: 'longue', tete: 'linge', age: 0.75, couleur: '#4f6a72', fiche: { barbe: 'pleine', poil: '#77736b' } }), { sur: true, assis: true, rue: -0.3, long: 1.4, tourne: -0.2, tient: ['ecrire', 'lire'] }), // tient ses comptes
  // ——— Parasols de la place ———
  V('P', 0, habiter('homme', 241, { corps: 'large', coupe: 'relevee', tete: 'foulard', age: 0.4, couleur: '#bdb4a0', fiche: { barbe: 'courte', tache: { couleur: '#cfc6b0', force: 0.8, haut: 1.05 }, manches: roule(0.7), tablier: toile({ couleur: '#6b4a3a', bavette: true, tache: { couleur: '#cfc6b0', force: 0.45 } }), visage: { farine: 0.6 }, coiffe: { type: 'foulard', couleur: '#b5ab95', accent: null } } }), { assis: true, tient: ['heler', 'manger'] }), // boulanger
  V('P', 1, habiter('femme', 242, { corps: 'fine', tete: 'long', age: 0.3, couleur: '#776a4a' }), { assis: true, tient: ['eventer', 'compter'] }),
  V('P', 2, habiter('savant', 243, { corps: 'moyen', coupe: 'burnous', tete: 'linge', age: 0.55, couleur: '#465e74', fiche: { peau: '#b8936f', barbe: 'courte', voute: 0.2, tache: { couleur: '#15131a', force: 0.7, haut: 0.8, doigts: true } } }), { assis: true, tient: ['lire'], plages: [7.6, 11.6, 13.4, 17.6] }), // libraire myope
  V('P', 3, habiter('homme', 244, { corps: 'fort', coupe: 'tunique', tete: 'calotte', age: 0.45, couleur: '#8a5a48', fiche: { carrure: 1.18, epaules: 1.12, barbe: 'pleine', manches: roule(0.6), tablier: cuir({ couleur: '#5e4030', tache: { couleur: '#3a1a14', force: 0.4 } }) } }), { assis: true, tient: ['mouches', 'heler'] }), // boucher
  V('P', 4, habiter('vieille', 245, { corps: 'menue', tete: 'chale', couleur: '#634c5c' }), { assis: true, tient: ['somnoler', 'egrener'] }),
];

const PARASOLS = [[23, -22, 0.5], [30, -23.4, 0], [49.5, -5, -PI / 2], [24, 4, 1.2], [48.8, 6.6, -PI / 2]];
/** Place de chacun dans la ville : { x, y, z, angle, siege, cx, cz, ca } ; cx, cz, ca : où se tient le client. Les aides n'ont pas de client. */
export function placerVendeur(v) {
  if (v.cote === 'P') { const [x, z, a] = PARASOLS[v.rang], s = Math.sin(a), c = Math.cos(a); return { x: x + s * 0.42, y: null, z: z + c * 0.42, angle: a + v.tourne, siege: true, manies: v.manies, cx: x + s * 2.1, cz: z + c * 2.1, ca: a + PI }; }
  const s = v.cote === 'O' ? 1 : -1, z = 26 + v.rang * 4, q = { x: 30 - s * 3 + s * v.rue, y: v.sur ? COMPTOIR : null, z: z + v.long, angle: (s * PI) / 2 + s * v.tourne, siege: false, assis: v.assis, dedans: v.rue < -1, manies: v.manies, ax: v.sur ? 30 - s * 2.45 : undefined };
  if (!v.aide) Object.assign(q, { cx: 30 - s * 2.05, cz: z - 0.35, ca: (-s * PI) / 2 });
  return q;
}
/** Étals dont le tenancier s'absente dans la journée : un tabouret et un signe disent qu'il revient. */
export const ABSENCES = VENDEURS.filter((v) => v.plages && v.cote !== 'P');
export { SOL };
