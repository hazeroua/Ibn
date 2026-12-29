// Garde-robe : chaque tenue du contrat, avec variations tirées de la graine.
import { hasard } from './maths.js';

const PEAUX = ['#d9a273', '#c98d5e', '#b97a4c', '#a5673d', '#8a5231', '#e0b083'];
const POILS = ['#1f1512', '#2a1a14', '#3a2418', '#191314'];
const IRIS = ['#4a2a17', '#5b3a1e', '#3a2114', '#6b5a2e'];

/** Description complète d'un personnage, à partir des options publiques. */
export function composer(options = {}) {
  const nom = options.tenue || 'marchand';
  const r = hasard((options.graine ?? 1) + nom.length * 31), un = (l) => l[Math.floor(r() * l.length)];
  const T = {
    nom, taille: 1.72 + r() * 0.1, carrure: 0.97 + r() * 0.1, epaules: 1, ventre: 0, voute: 0, tete: 1, mains: 1, boite: 0,
    peau: un(PEAUX), poil: un(POILS), iris: un(IRIS), barbe: un(['courte', 'pleine', 'moustache', 'courte']), cheveux: null,
    visage: { largeur: 0.96 + r() * 0.09, nez: 0.7 + r() * 0.6, age: 0.2, sourcil: 0.9 + r() * 0.4 },
    robe: {}, manches: {}, jambes: { couleur: '#e6dac0', chausses: un(['#c98a3c', '#a8662f', '#d9b36a', '#8c4a2c']) },
    burnous: null, gilet: null, ceinture: null, coiffe: null, foulard: null, objets: [],
  };
  (TENUES[nom] || TENUES.marchand)(T, r, un);
  const c = options.couleurs || {};
  if (c.robe) { T.robe.couleur = c.robe; T.manches.couleur = c.robe; }
  if (c.parement) { T.robe.parement = c.parement; T.manches.parement = c.parement; }
  if (c.coiffe && T.coiffe) T.coiffe.couleur = c.coiffe;
  if (c.burnous && T.burnous) T.burnous.couleur = c.burnous;
  if (c.ceinture && T.ceinture) T.ceinture.couleur = c.ceinture;
  if (c.foulard && T.foulard) T.foulard = c.foulard;
  if (c.peau) T.peau = c.peau;
  if (c.cheveux || c.barbe) T.poil = c.cheveux || c.barbe;
  if (options.taille) T.taille = options.taille;
  if (options.barbe !== undefined) T.barbe = options.barbe === true ? 'pleine' : options.barbe || null;
  // La nuque des porteurs de turban n'est pas chauve.
  if (T.coiffe && T.coiffe.type !== 'voile') T.cheveux ??= 'courts';
  T.manches.couleur ??= T.robe.couleur;
  T.manches.parement ??= T.robe.parement;
  Object.assign(T.visage, { peau: T.peau, iris: T.iris, poil: T.visage.poil || T.poil });
  return T;
}

const TENUES = {
  // Abd al-Rahman, 15 ans : djellaba de chaux, burnous bleu de Tunis, ceinture grenat, sacoche de livres.
  etudiant(t) {
    Object.assign(t, { taille: 1.68, carrure: 0.92, peau: '#cf9564', poil: '#241612', iris: '#5b3518', barbe: null, tete: 1.03 });
    t.visage = { largeur: 0.96, nez: 0.75, age: 0, sourcil: 1.05, oeil: 1.16 };
    t.robe = { couleur: '#f1e4c8', parement: '#c9973f', bas: 0.15, ampleur: 1, plis: 0.055, fente: 'col' };
    t.manches = { ample: 1.05 };
    t.burnous = { couleur: '#2f6f8f', bord: '#e0b45a', bas: 0.36, ouverture: 0.8, capuche: 'basse', large: 0.86 };
    t.ceinture = { couleur: '#8c2f39' };
    t.coiffe = { type: 'turban', couleur: '#f4ead6', accent: '#8c2f39', volume: 0.95, longueur: 0.3 };
    t.jambes = { couleur: '#e6dac0', chausses: '#d49a35' };
    t.objets = [['sacoche']];
    t.cheveux = 'courts';
  },
  // Rachid : maigre, tunique courte rapiécée, foulard safran, tignasse.
  gamin(t, r, un) {
    Object.assign(t, { taille: 1.6 + r() * 0.05, carrure: 0.83, peau: un(['#b97a4c', '#c08250']), poil: '#1f1512', barbe: null, tete: 1.07, iris: '#6b4a1e' });
    t.visage = { largeur: 0.94, nez: 0.7, age: 0.1, sourcil: 1.15, oeil: 1.18 };
    t.robe = { couleur: '#b98a5a', parement: '#8f6236', bas: 0.44, ampleur: 0.98, plis: 0.05, fente: 'col', bord: 0.03 };
    t.manches = { ample: 0.6, longue: false };
    t.jambes = { couleur: '#7b6a52', nues: true, chausses: '#8f5a30' };
    t.ceinture = { couleur: '#6b4630', pan: true };
    t.foulard = '#e9a21b';
    t.cheveux = 'boucles';
  },
  // al-Abili : petit, voûté, œil malicieux.
  savant(t) {
    Object.assign(t, { taille: 1.58, carrure: 0.93, voute: 0.3, peau: '#cf9b6e', poil: '#a9a29a', barbe: 'pleine', iris: '#4f6a4a', tete: 1.06 });
    t.visage = { largeur: 0.99, nez: 1.35, age: 1, sourcil: 1.45, malice: 1 };
    t.robe = { couleur: '#7c8450', parement: '#d8b566', bas: 0.12, ampleur: 1.06, plis: 0.055, fente: 'longue', devant: '#efe2c6' };
    t.manches = { ample: 1.35 };
    t.ceinture = { couleur: '#e8c98f' };
    t.gilet = null;
    t.coiffe = { type: 'turban', couleur: '#f7f0e0', accent: '#7c8450', volume: 1.35, longueur: 0.34 };
    t.jambes = { couleur: '#e6dac0', chausses: '#d9b36a' };
    t.objets = [['chapelet']];
  },
  marchand(t, r, un) {
    t.ventre = 0.02 + r() * 0.07; t.carrure = 1 + r() * 0.1; t.barbe = un(['courte', 'pleine', 'moustache', 'pleine']);
    if (r() < 0.3) t.poil = '#8f877e';
    const p = un([['#e8d3a4', '#8c2f39', '#b5623c'], ['#d8c6a2', '#2f6f8f', '#2a5a72'], ['#efe2c6', '#7c8450', '#5f6a3c'], ['#d9a35b', '#f1e4c8', '#7a3b2c'], ['#c8b79a', '#2a9d8f', '#1f6f6a'], ['#e9d9bd', '#b5623c', '#a34a35']]);
    t.robe = { couleur: p[0], parement: p[1], bas: 0.13, ampleur: 1.02, plis: 0.05, fente: 'col', rayures: un([null, 'fine', null, 'large']), rayure: p[1] };
    t.manches = { ample: 0.9 };
    if (r() < 0.75) t.gilet = { couleur: p[2], bord: '#d8a93f', bas: 0.98 };
    t.ceinture = { couleur: p[1] };
    t.coiffe = un([{ type: 'turban', couleur: '#f4ead6', accent: p[1], volume: 1.1 }, { type: 'turban', couleur: p[1], accent: '#6b2f33', volume: 1.05 }, { type: 'turban', couleur: '#e9c46a', accent: '#8c2f39', volume: 1.15 }]);
  },
  porteur(t, r, un) {
    Object.assign(t, { carrure: 1.03, voute: 0.1, barbe: un(['courte', 'moustache', null]), peau: un(['#a5673d', '#8a5231', '#7a4427']) });
    const c = un(['#b89a6b', '#a8876a', '#c2a878', '#8f8a6a']);
    t.robe = { couleur: c, parement: '#6b4630', bas: 0.5, ampleur: 0.98, plis: 0.045, fente: 'col', bord: 0.03 };
    t.manches = { ample: 0.5, longue: false };
    t.jambes = { couleur: '#8a7a5c', nues: true, chausses: '#6b4630' };
    t.ceinture = { couleur: un(['#8c2f39', '#2f6f8f', '#e9a21b']) };
    t.coiffe = un([{ type: 'chechia', couleur: '#a3322e' }, { type: 'turban', couleur: '#e8d3a4', volume: 0.85, pan: false }]);
    t.cheveux = 'courts';
    t.objets = [['outre']];
  },
  femme(t, r, un) {
    Object.assign(t, { taille: 1.61 + r() * 0.07, carrure: 0.88, epaules: 0.93, barbe: null, mains: 0.88, peau: un(['#d9a273', '#c98d5e', '#b97a4c', '#e0b083']) });
    t.visage = { largeur: 0.93, nez: 0.55, age: 0, sourcil: 0.62, femme: true, oeil: 1.14 };
    const p = un([['#b5423c', '#e9c46a', '#f4ead6'], ['#2a9d8f', '#f4ead6', '#e8c98f'], ['#6d3a5e', '#e9a21b', '#e9d3c0'], ['#d9772f', '#8c2f39', '#f1dfb8'], ['#2f6f8f', '#e9c46a', '#f4ead6'], ['#7c8450', '#e8c98f', '#c9705a']]);
    t.robe = { couleur: p[0], parement: p[1], bas: 0.09, ampleur: 1.08, plis: 0.06, fente: 'longue', bord: 0.05, devant: p[0] };
    t.manches = { ample: 1.1, parement: p[1] };
    t.ceinture = { couleur: p[1] };
    t.coiffe = { type: 'voile', couleur: p[2], accent: p[1], bas: 1.0 };
    t.jambes = { couleur: '#e6dac0', chausses: '#a3322e' };
    t.objets = [['bijoux']];
  },
  nomade(t, r, un) {
    Object.assign(t, { peau: un(['#a5673d', '#8a5231', '#9a5d38']), barbe: un(['courte', 'pleine']), taille: 1.76 + r() * 0.06 });
    t.visage.nez = 1.15;
    const p = un([['#e2d0a8', '#2b3560', '#27315c'], ['#d8c6a2', '#4a2f26', '#1f2a4f'], ['#cbb894', '#6b4630', '#7a2f33']]);
    t.robe = { couleur: p[0], parement: p[1], bas: 0.16, ampleur: 1.04, plis: 0.06, fente: 'col' };
    t.manches = { ample: 1.3 };
    t.burnous = { couleur: p[1], bord: '#b98d45', bas: 0.24, ouverture: 0.62, capuche: false, large: 1.07 };
    t.ceinture = { couleur: '#7b4a2a', cuir: true };
    t.coiffe = { type: 'cheche', couleur: p[2], accent: p[2], volume: 1.12 };
    t.jambes = { couleur: '#d8c6a2', chausses: '#7b4a2a' };
    t.objets = [['sabre', { fourreau: '#5a2f1c' }]];
  },
  // Soldat mérinide : cotte, tabard, casque enturbanné, lance et bouclier rond.
  soldat(t, r, un) {
    Object.assign(t, { carrure: 1.08, barbe: un(['courte', 'pleine', 'moustache']), taille: 1.76 + r() * 0.06 });
    t.robe = { couleur: '#e4d2a6', parement: '#8c2f39', bas: 0.42, ampleur: 1, plis: 0.05, bord: 0.045 };
    t.manches = { ample: 0.45, couleur: '#e4d2a6', parement: '#8c2f39' };
    t.gilet = { couleur: '#6f757f', bord: '#d8a93f', bas: 0.66, maille: true, ferme: true };
    t.ceinture = { couleur: '#7b3a2a', cuir: true };
    t.coiffe = { type: 'casque', couleur: '#f4ead6', accent: '#9aa0a8' };
    t.jambes = { couleur: '#b9a57e', bottes: '#6b3f28', chausses: '#6b3f28', ample: 1.15 };
    t.objets = [['lance', { flamme: '#8c2f39', longueur: 1.3 }], ['bouclier', { couleur: un(['#8a5230', '#9b3b32', '#6b4a35']) }]];
    t.garde = true;
  },
  // Garde de Tunis : tunique bleue, plastron de cuir, bâton et sabre.
  garde(t, r, un) {
    Object.assign(t, { carrure: 1.12, barbe: un(['pleine', 'moustache']), taille: 1.78 });
    t.visage.sourcil = 1.4;
    t.robe = { couleur: '#2f6f8f', parement: '#e8c98f', bas: 0.38, ampleur: 1, plis: 0.05, bord: 0.045 };
    t.manches = { ample: 0.55, parement: '#e8c98f' };
    t.gilet = { couleur: '#7b4a2a', bord: '#d8a93f', bas: 0.88, plaques: true, ferme: true };
    t.ceinture = { couleur: '#8c2f39' };
    t.coiffe = { type: 'turban', couleur: '#a3322e', accent: '#d8a93f', volume: 1.1, longueur: 0.24 };
    t.jambes = { couleur: '#e4d2a6', bottes: '#5a3524', chausses: '#5a3524', ample: 1.15 };
    t.objets = [['sabre', { fourreau: '#7a2f33' }], ['lance', { pointe: false, longueur: 0.62 }]];
    t.garde = true;
  },
  // Tamerlan : massif, boiteux de la jambe droite, manteau brodé, bonnet pointu.
  tamerlan(t) {
    Object.assign(t, { taille: 1.8, carrure: 1.24, epaules: 1.08, ventre: 0.045, voute: 0.06, mains: 1.15, tete: 1.03, peau: '#c08a5c', poil: '#6b3a22', barbe: 'bouc', iris: '#3a2a1a', boite: 1 });
    t.visage = { largeur: 1.13, nez: 0.6, age: 0.8, sourcil: 1.35, dur: 1 };
    t.robe = { couleur: '#8c2f39', parement: '#e0b045', bas: 0.16, ampleur: 1.08, plis: 0.045, fente: 'longue', bord: 0.07, devant: '#a3423a' };
    t.manches = { ample: 0.95, parement: '#d8a93f' };
    t.gilet = { couleur: '#2b5278', bord: '#e0b045', bas: 0.62, plaques: true };
    t.burnous = { couleur: '#5a3648', bord: '#7a5a42', bas: 0.2, ouverture: 0.95, capuche: false };
    t.fourrure = '#7a5a42';
    t.ceinture = { couleur: '#3b2a2a', cuir: true, boucle: '#e9c46a' };
    t.coiffe = { type: 'bonnet', couleur: '#7a2230', accent: '#d8a93f' };
    t.jambes = { couleur: '#3b2a2a', bottes: '#4a2c20', chausses: '#4a2c20' };
    t.cheveux = 'longs';
    t.objets = [['sabre', { fourreau: '#1f3a5c' }]];
  },
  // Ibn Khaldoun à 69 ans : robe sombre de juge, longue barbe blanche.
  vieil_ibn(t) {
    Object.assign(t, { taille: 1.68, carrure: 0.96, voute: 0.17, peau: '#c99a70', poil: '#e9e4da', barbe: 'longue', iris: '#5b3518', lent: 1 });
    t.visage = { largeur: 0.95, nez: 0.95, age: 1, sourcil: 1.35 };
    t.robe = { couleur: '#45416b', parement: '#a88a4e', bas: 0.1, ampleur: 1.08, plis: 0.055, fente: 'longue', devant: '#cdbf9f' };
    t.manches = { ample: 1.6, parement: '#8f7440' };
    t.burnous = { couleur: '#37345a', bord: '#77729a', bas: 0.17, ouverture: 0.72, capuche: 'basse' };
    t.ceinture = { couleur: '#b9ab8c' };
    t.coiffe = { type: 'turban', couleur: '#f2ede2', accent: '#33304f', volume: 1.42, longueur: 0.4 };
    t.jambes = { couleur: '#cfc3a8', chausses: '#5a3524' };
  },
};
export const NOMS_TENUES = Object.keys(TENUES);
