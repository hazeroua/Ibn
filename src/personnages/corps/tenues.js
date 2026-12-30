// Garde-robe : chaque tenue du contrat, avec variations tirées de la graine.
// Couleurs de pigments : chaux salie, ocre, terre d'ombre, garance sourde, indigo passé, vert-de-gris, noyer, or vieilli.
import { hasard } from './maths.js';
import { enfance, teteEnfant } from './enfance.js';
import { soldatDuSultan } from './gens_armes.js';
import { incarner } from './carrures.js';

const PEAUX = ['#a07a5c', '#8f6a4d', '#7d5a41', '#6b4a35', '#594031', '#a98567'];
const POILS = ['#15100d', '#1a130f', '#211812', '#120e0c'];
const IRIS = ['#3a2312', '#3a2614', '#2c1a0e', '#3b2d18'];
export const OR = '#8a6b35', FER = '#5d5f62', CUIR = '#4a3122';

/** Description complète d'un personnage, à partir des options publiques. */
export function composer(options = {}) {
  let nom = options.tenue || 'marchand';
  // Le récit habille le vieux Rachid en soldat aux cheveux blancs : il a désormais son propre corps.
  if (nom === 'soldat' && options.couleurs && options.couleurs.cheveux) nom = 'vieux_rachid';
  const r = hasard((options.graine ?? 1) + nom.length * 31), un = (l) => l[Math.floor(r() * l.length)];
  const T = {
    nom, graine: options.graine ?? 1, taille: 1.7 + r() * 0.1, carrure: 0.97 + r() * 0.08, epaules: 1, ventre: 0, voute: 0, tete: 1, mains: 1, main: 'adulte', boite: 0, heros: false, lenteur: 1,
    peau: un(PEAUX), poil: un(POILS), iris: un(IRIS), barbe: un(['courte', 'pleine', 'moustache', 'courte']), cheveux: null, neige: Math.min(1, Math.max(0, +options.neige || 0)),
    visage: { forme: un(['homme1', 'homme2', 'homme3', 'homme4', 'homme5']), age: 0.3, sourcil: 0.9 + r() * 0.4, rides: [0, 0.35], blanc: 0.04, repos: {} },
    robe: {}, manches: {}, jambes: { couleur: '#8d8271', chausses: un(['#5a4029', '#4a3122', '#66503a', '#3f2b20']) },
    burnous: null, gilet: null, ceinture: null, coiffe: null, foulard: null, objets: [],
  };
  if (T.visage.forme === 'homme2') T.peau = un(['#4a3428', '#3f2c23', '#553c2d']);
  if (T.visage.forme === 'homme3') { T.visage.age = 0.7; T.visage.rides = [0, 0.7]; T.visage.blanc = 0.3; }
  if (T.visage.forme === 'homme4') T.visage.rides = [1, 0.6];
  (TENUES[nom] || TENUES.marchand)(T, r, un);
  const c = options.couleurs || {};
  if (c.robe) { T.robe.couleur = c.robe; T.manches.couleur = c.robe; }
  if (c.parement) { T.robe.parement = c.parement; T.manches.parement = c.parement; }
  if (c.coiffe && T.coiffe) T.coiffe.couleur = c.coiffe;
  if (c.facon && T.coiffe) T.coiffe.facon = c.facon;
  if (c.burnous && T.burnous) T.burnous.couleur = c.burnous;
  if (c.ceinture && T.ceinture) T.ceinture.couleur = c.ceinture;
  if (c.foulard && T.foulard) T.foulard = c.foulard;
  if (c.peau) T.peau = c.peau;
  if (c.cheveux || c.barbe) T.poil = c.cheveux || c.barbe;
  if (options.objets) T.objets = options.objets;
  if (options.taille) T.taille = options.taille;
  if (options.corps) T.corps = { ...T.corps, ...options.corps };
  if (T.taille < 1.4 && T.corps) { const k = Math.round(enfance(T.taille) * 100) / 100; T.visage = { ...T.visage, petit: k, sourcil: 0.62, forme: T.visage.forme + (T.visage.forme.includes('/') ? ',' : T.visage.forme.includes(':') ? '/' : ':100/') + 'enfant:' + k }; } else if (T.taille < 1.4) { const k = Math.round(enfance(T.taille) * 100) / 100; T.tete *= teteEnfant(T.taille); T.carrure *= 0.97; T.cou = 0.81; T.visage = { ...T.visage, petit: k, sourcil: 0.62, forme: T.visage.forme + (T.visage.forme.includes('/') ? ',' : T.visage.forme.includes(':') ? '/' : ':100/') + 'enfant:' + k }; } // un enfant a la tête et le visage de son âge
  if (options.barbe !== undefined) T.barbe = options.barbe === true ? 'pleine' : options.barbe || null;
  // Un habitant de variete.js arrive avec sa fiche complète : son corps, sa coupe, son métier.
  if (options.fiche) { const { visage, ...f } = options.fiche; Object.assign(T, f); if (visage) T.visage = { ...T.visage, ...visage }; }
  // La nuque des porteurs de turban n'est pas chauve.
  if (T.coiffe && T.coiffe.type !== 'voile' && !T.visage.rase) T.cheveux ??= 'courts';
  T.manches.couleur ??= T.robe.couleur;
  T.manches.parement ??= T.robe.parement;
  if (T.corps) incarner(T);
  return T;
}

const TENUES = {
  // Abd al-Rahman, 15 ans : djellaba de laine écrue, burnous bleu de Tunis, sacoche de livres.
  etudiant(t) {
    Object.assign(t, { taille: 1.69, corps: { ans: 15, poids: -0.5, muscle: -0.5, epaules: -0.8, voute: 0.08, aisance: 0.045 }, mains: 1.07, peau: '#9c7555', poil: '#17110d', iris: '#3f2614', barbe: null, main: 'jeune', heros: true });
    t.visage = { forme: 'jeune_ibn', age: 0, sourcil: 1.1, jeune: 1, rides: [0, 0.03], blanc: 0, repos: { sourire: 0.07, froncer: 0.05 }, pose: true, paupieres: -0.12 };
    t.robe = { couleur: '#a3977f', parement: '#7d6a48', bas: 0.15, ampleur: 1, plis: 0.075, fente: 'col' };
    t.manches = { ample: 1.05 };
    t.burnous = { couleur: '#33424e', bord: '#75664a', bas: 0.36, ouverture: 0.52, capuche: 'basse', rejete: true };
    t.ceinture = { couleur: '#4a302b' };
    t.coiffe = { type: 'turban', couleur: '#a89c86', accent: '#4a302b', volume: 0.95, longueur: 0.2 };
    t.jambes = { couleur: '#8d8271', chausses: '#5f4529' };
    t.objets = [['sacoche']];
    t.cheveux = 'courts';
  },
  // Rachid à 15 ans : maigre, tunique courte rapiécée, foulard safran, tignasse.
  gamin(t, r, un) {
    Object.assign(t, { taille: 1.585 + r() * 0.03, corps: { ans: 15, poids: -0.95, muscle: 0.2, epaules: 0.4, aisance: 0.02 }, pieds: 1.08, peau: un(['#7f5b40', '#876248']), poil: '#120d0b', barbe: null, iris: '#463014', main: 'jeune', heros: (t.graine === 7) });
    t.visage = { forme: 'jeune_rachid', age: 0, sourcil: 0.95, jeune: 1, rides: [0, 0.05], blanc: 0, repos: { sourire: 0.1 }, pose: true, paupieres: -0.12 };
    t.robe = { couleur: '#75593d', parement: '#543c28', bas: 0.44, ampleur: 0.9, plis: 0.065, fente: 'col', bord: 0.03, sale: 1.6 };
    t.manches = { ample: 0.6, longue: false };
    t.jambes = { couleur: '#54493a', nues: true, chausses: '#4d3420' };
    t.ceinture = { couleur: '#463022', pan: true };
    t.foulard = '#98692a';
    t.cheveux = 'boucles';
  },
  // al-Abili : petit, voûté, œil malicieux.
  savant(t) {
    Object.assign(t, { taille: 1.6, corps: { ans: 58, poids: -0.4, muscle: -0.6, voute: 0.22, epaules: -0.6 }, peau: '#96705a', poil: '#77716a', barbe: 'pleine', iris: '#42341c', main: 'vieux', heros: true, lenteur: 0.85 });
    t.visage = { forme: 'savant', age: 0.85, sourcil: 1.5, malice: 1, rides: [0, 0.9], blanc: 0.4, repos: { sourire: 0.1, plisser: 0.2 }, calvitie: 0.01 };
    t.robe = { couleur: '#4d5038', parement: '#7d6a3f', bas: 0.12, ampleur: 1.06, plis: 0.08, fente: 'longue', devant: '#8f8470' };
    t.manches = { ample: 1.35 };
    t.ceinture = { couleur: '#7d6b4c' };
    t.coiffe = { type: 'turban', couleur: '#a89f8d', accent: '#4d5038', volume: 1.25, longueur: 0.24 };
    t.jambes = { couleur: '#8d8271', chausses: '#66503a' };
    t.objets = [['chapelet']]; t.attitude = 'egrener';
  },
  marchand(t, r, un) {
    t.corps = { ans: 42, poids: 0.1 + 0.6 * r(), muscle: -0.4 + 0.5 * r() }; t.barbe = un(['courte', 'pleine', 'moustache', 'pleine']);
    if (r() < 0.3) { t.poil = '#5f5a54'; t.visage.blanc = 0.4; t.visage.age = 0.7; t.visage.rides = [0, 0.75]; }
    const p = un([['#8a7a5c', '#4a302b', '#5e3626'], ['#857860', '#2f4c5c', '#25404f'], ['#948873', '#4d5038', '#3e4430'], ['#7f5c36', '#8f846f', '#4e2c22'], ['#7c705d', '#3f5f55', '#2f4a44'], ['#8f8370', '#5a4030', '#5a2f26']]);
    t.robe = { couleur: p[0], parement: p[1], bas: 0.13, ampleur: 1.02, plis: 0.07, fente: 'col', rayures: un([null, 'fine', null, 'large']), rayure: p[1] };
    t.manches = { ample: 0.9 };
    if (r() < 0.75) t.gilet = { couleur: p[2], bord: '#6d5a38', bas: 0.98 };
    t.ceinture = { couleur: p[1] };
    t.coiffe = un([{ type: 'turban', couleur: '#a0957f', accent: p[1], volume: 1.1 }, { type: 'turban', couleur: p[1], accent: '#3a2828', volume: 1.05 }, { type: 'turban', couleur: '#86693c', accent: '#4a302b', volume: 1.12 }]);
  },
  porteur(t, r, un) {
    Object.assign(t, { corps: { ans: 32, poids: -0.15, muscle: 0.75, voute: 0.08, epaules: 0.2 }, barbe: un(['courte', 'moustache', null]) });
    const c = un(['#74624a', '#6b5747', '#7a6b50', '#5e5a49']);
    t.robe = { couleur: c, parement: '#463022', bas: 0.5, ampleur: 0.98, plis: 0.06, fente: 'col', bord: 0.03, sale: 1.7 };
    t.manches = { ample: 0.5, longue: false };
    t.jambes = { couleur: '#5c5140', nues: true, chausses: '#463022' };
    t.ceinture = { couleur: un(['#4a302b', '#2f4c5c', '#7d5a26']) };
    t.coiffe = un([{ type: 'chechia', couleur: '#4a2e28' }, { type: 'turban', couleur: '#8a7c62', volume: 0.85, pan: false }]);
    t.cheveux = 'courts';
    t.objets = [['outre']];
  },
  femme(t, r, un) {
    Object.assign(t, { taille: 1.6 + r() * 0.07, corps: { ans: 32, poids: 0.05, muscle: -0.1 }, feminin: 1, barbe: null, mains: 0.9, main: 'femme', peau: un(['#a07a5c', '#8f6a4d', '#7d5a41', '#a98567']) });
    t.visage = { forme: un(['femme1', 'femme2', 'femme3']), age: 0, sourcil: 0.75, femme: true, rides: [0, 0.05], blanc: 0, repos: {} };
    if (t.visage.forme === 'femme2') { t.visage.age = 0.55; t.visage.rides = [0, 0.5]; }
    if (t.visage.forme === 'femme3') t.peau = un(['#4f382b', '#5d4232']);
    const p = un([['#573630', '#6f5c40', '#9c917d'], ['#424f49', '#8a806e', '#877559'], ['#452a3d', '#6e5836', '#8a7a6c'], ['#6a4a32', '#4a302b', '#94866a'], ['#36444f', '#6f5c40', '#9c917d'], ['#4d5038', '#877559', '#76503f']]);
    t.robe = { couleur: p[0], parement: p[1], bas: 0.09, ampleur: 1.08, plis: 0.085, fente: 'longue', bord: 0.05, devant: p[0] };
    t.manches = { ample: 1.1, parement: p[1] };
    t.ceinture = { couleur: p[1] };
    t.coiffe = { type: 'voile', couleur: p[2], accent: p[1], bas: 1.0 };
    t.jambes = { couleur: '#8d8271', chausses: '#4a2e28' };
    t.objets = [['bijoux']];
  },
  nomade(t, r, un) {
    Object.assign(t, { corps: { ans: 42, poids: -0.45, muscle: 0.2, epaules: 0.3 }, barbe: un(['courte', 'pleine']), taille: 1.75 + r() * 0.06 });
    t.visage.rides = [1, 0.7]; t.visage.age = Math.max(t.visage.age, 0.5);
    const p = un([['#877b62', '#2c2f3a', '#292d3a'], ['#7f735c', '#3a261e', '#262a38'], ['#786c55', '#463022', '#432e2b']]);
    t.robe = { couleur: p[0], parement: p[1], bas: 0.16, ampleur: 1.04, plis: 0.08, fente: 'col', sale: 1.4 };
    t.manches = { ample: 1.3 };
    t.burnous = { couleur: p[1], bord: '#6b5533', bas: 0.24, ouverture: 0.62, capuche: false, large: 1.07 };
    t.ceinture = { couleur: CUIR, cuir: true };
    t.coiffe = { type: 'cheche', couleur: p[2], accent: p[2], volume: 1.12 };
    t.jambes = { couleur: '#7f735c', chausses: CUIR };
    t.objets = [['sabre', { fourreau: '#38200f' }]];
  },
  // Soldat du sultan de Fès : fantassin, archer, cavalier berbère ou Arabe des plaines, selon la graine (gens_armes.js).
  soldat: soldatDuSultan,
  // Ibn Abd al-Salam, grand juge de Tunis, environ 70 ans [H] : grand, sec, droit comme un i, sourcils sévères. Son rire ne descend jamais plus bas que les yeux.
  abd_salam(t) {
    Object.assign(t, { taille: 1.8, corps: { ans: 70, poids: -0.6, muscle: -0.45, voute: -0.1, epaules: 0.3 }, peau: '#a27c60', poil: '#6d6a66', barbe: 'longue', iris: '#2c2017', main: 'vieux', heros: true, lenteur: 0.74, garde: false });
    t.visage = { forme: 'homme3:44,homme1:34,vieux_rachid:22/nez:7,narines:-1.5,joues:-7,machoire:-2,menton:3,long:11,levres:-2.4,coins:1.2,yeux:-0.6,front:2', age: 0.92, sourcil: 1.75, contenu: 1, rides: [1, 0.92], blanc: 0.42, cernes: 0.1, repos: { froncer: 0.2, plisser: 0.08, coins: 0 }, calvitie: 0.02, paupieres: 0.04 };
    t.robe = { couleur: '#5d5a50', parement: '#3a3d40', bas: 0.09, ampleur: 1, plis: 0.075, fente: 'longue', devant: '#8f8878' };
    t.manches = { ample: 1.4, parement: '#3a3d40' };
    t.burnous = { couleur: '#343a44', bord: '#4d5157', bas: 0.14, ouverture: 0.76, capuche: 'basse' }; t.port = { mains: 7, pied: 0, a: 0.7, b: 0.3, c: 0.5, d: 0.4 };
    t.ceinture = { couleur: '#3a3d40', pan: false };
    t.coiffe = { type: 'turban', couleur: '#8f8878', accent: '#5d5a50', volume: 1.32, haut: 1.12, pan: false, linge: { couleur: '#a69f8e', longueur: 0.07, ouvert: 0.02 } };
    t.jambes = { couleur: '#8d8271', chausses: '#33221a' };
  },
  // Rachid à 69 ans : interprète et soldat, sec, balafré, casque cabossé, ce qui reste du foulard safran au cou.
  vieux_rachid(t) {
    Object.assign(t, { taille: 1.71, corps: { ans: 69, poids: -0.7, muscle: 0.2, voute: 0.02, epaules: 0.3 }, pieds: 1.05, peau: '#765a4a', poil: '#77726a', barbe: 'pleine', iris: '#4a3519', main: 'vieux', heros: true, lenteur: 0.8 });
    t.visage = { forme: 'vieux_rachid', age: 0.9, sourcil: 1.25, rides: [2, 0.95], balafre: true, blanc: 0.5, cernes: 0.15, repos: { coins: 0.12, froncer: 0.25, plisser: 0.15 } };
    t.robe = { couleur: '#383641', parement: '#40281c', bas: 0.3, ampleur: 1, plis: 0.08, bord: 0.045, sale: 1.5 };
    t.manches = { ample: 0.6, parement: '#40281c' };
    t.gilet = { couleur: '#54575c', bord: '#40281c', bas: 0.72, maille: true, ferme: true };
    t.ceinture = { couleur: '#3a261b', cuir: true };
    t.coiffe = { type: 'casque', couleur: '#6d6455', accent: FER, pan: false };
    t.foulard = '#7d5a22';
    t.jambes = { couleur: '#4f4738', bottes: '#33221a', chausses: '#33221a', ample: 1.1 };
    t.objets = [['sabre', { fourreau: '#33201a' }]];
  },
  // Garde de Tunis : tunique bleue, plastron de cuir, bâton et sabre.
  garde(t, r, un) {
    Object.assign(t, { corps: { ans: 34, poids: 0.35, muscle: 0.75, epaules: 0.5 }, barbe: un(['pleine', 'moustache']), taille: 1.77 });
    t.visage.sourcil = 1.4; t.visage.rides = [1, 0.55];
    t.robe = { couleur: '#2b4656', parement: '#7d6b4c', bas: 0.38, ampleur: 1, plis: 0.065, bord: 0.045 };
    t.manches = { ample: 0.55, parement: '#7d6b4c' };
    t.gilet = { couleur: CUIR, bord: '#6d5a38', bas: 0.88, plaques: true, ferme: true };
    t.ceinture = { couleur: '#4a302b' };
    t.coiffe = { type: 'turban', couleur: '#483029', accent: '#6d5a38', volume: 1.1, longueur: 0.24 };
    t.jambes = { couleur: '#7d725b', bottes: '#38251a', chausses: '#38251a', ample: 1.15 };
    t.objets = [['sabre', { fourreau: '#442024' }], ['lance', { pointe: false, longueur: 0.62 }]];
    t.garde = true;
  },
  // Tamerlan, 64 ans : massif, boiteux de la jambe droite, pelisse sombre à col de fourrure, bonnet de feutre.
  tamerlan(t) {
    Object.assign(t, { taille: 1.76, corps: { ans: 64, poids: 0.6, muscle: 0.7, voute: 0.02, epaules: 0.4 }, mains: 1.08, main: 'adulte', peau: '#7f6352', poil: '#35211a', poilBarbe: '#46291c', barbe: 'bouc', iris: '#40270f', boite: 1, heros: true, lenteur: 0.7 });
    t.visage = { forme: 'tamerlan', age: 0.75, sourcil: 1.15, dur: 1, rides: [1, 0.85], blanc: 0.16, cernes: 0.1, repos: { coins: 0.06, froncer: 0.08, levres: 0.12 }, paupieres: 0.0 };
    t.robe = { couleur: '#3c1f1e', parement: '#6b5430', bas: 0.16, ampleur: 1.08, plis: 0.06, fente: 'longue', bord: 0.06, devant: '#2b1a19' };
    t.manches = { ample: 0.95, parement: '#5b4728' };
    t.gilet = null;
    t.burnous = { couleur: '#2a2029', bord: '#3a2c20', bas: 0.2, ouverture: 0.76, capuche: false, large: 0.98 };
    t.fourrure = '#2e2118';
    t.ceinture = { couleur: '#241813', cuir: true, boucle: OR };
    t.coiffe = { type: 'bonnet', couleur: '#33201f', accent: '#6b5430' };
    t.jambes = { couleur: '#241c1a', bottes: '#2c1d16', chausses: '#2c1d16' };
    t.cheveux = 'longs';
    t.objets = [['sabre', { fourreau: '#1d2530' }]];
  },
  // Ibn Khaldoun à 69 ans : robe sombre de juge, longue barbe blanche.
  vieil_ibn(t) {
    Object.assign(t, { taille: 1.67, corps: { ans: 69, poids: -0.4, muscle: -0.7, voute: 0.1, epaules: -0.8 }, peau: '#8c7060', poil: '#8f8a82', barbe: 'longue', iris: '#4a2e18', lent: 1, main: 'vieux', heros: true, lenteur: 0.68 });
    t.visage = { forme: 'vieil_ibn', age: 1, sourcil: 1.35, rides: [0, 0.95], blanc: 0.55, cernes: 0.12, repos: { peiner: 0.25, coins: 0.06 }, calvitie: 0.012, paupieres: -0.08 };
    t.robe = { couleur: '#2d2b38', parement: '#4b412f', bas: 0.1, ampleur: 1.08, plis: 0.085, fente: 'longue', devant: '#6f6758' };
    t.manches = { ample: 1.6, parement: '#3f3728' };
    t.burnous = { couleur: '#23212c', bord: '#35313d', bas: 0.17, ouverture: 0.72, capuche: 'basse' };
    t.ceinture = { couleur: '#5b5342' };
    t.coiffe = { type: 'turban', couleur: '#928a7a', accent: '#23212c', volume: 1.2, longueur: 0.2 };
    t.jambes = { couleur: '#6f6758', chausses: '#33221a' };
      t.attitude = 'manches';
  },
};
export const NOMS_TENUES = Object.keys(TENUES);
