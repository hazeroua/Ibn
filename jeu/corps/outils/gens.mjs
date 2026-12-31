// Les gens de Tunis : une ligne par personne. Le visage et la carrure viennent d'un vrai corps (MakeHuman, CC0), avec une raison de vie.
// ans, taille (m) ; barbe : rase, courte, collier, longue ; coiffe et bas de manche valent pour toutes ses tenues.
// maintien : les gestes qu'il emprunte (droit, voute, ventre, large, frele), voir gestes.mjs.
import { TETES } from '../../../outils/morphologies.mjs';

const T = TETES, avec = (m, o) => ({ ...m, ...o, cibles: { ...m.cibles, ...(o.cibles || {}) } });
// Tenues : ceinte (qamis noué), ample (longue robe droite, souvent rayée), burnous, tablier de métier
const CEINTE = { nom: 'ceinte', ceinture: true }, AMPLE = { nom: 'ample', aisance: 0.036, manche: 0.07, evase: 0.13 }, BURNOUS = { nom: 'burnous', ceinture: true, manteau: true }, TABLIER = { nom: 'tablier', tablier: true };
const long = { ourlet: 0.2, poignet: 0.93 }, court = { ourlet: 0.44, poignet: 0.99 };

export const GENS = {
  // Marchand du souk : une vie assise, bien nourrie ; le ventre commence
  marchand: { ans: 42, taille: 1.74, maintien: 'ventre', m: avec(T.homme1, { muscle: -0.25, poids: 0.55, cibles: { 'stomach/stomach-tone-decr': 0.7, 'measure/measure-waist-circ-incr': 0.15 } }), barbe: 'courte', coiffe: 'turban', ...long, tenues: [CEINTE, AMPLE, BURNOUS] },
  // Portefaix : très large d'épaules, le cou pris dans le dos, la taille serrée, de qui soulève des sacs depuis l'enfance
  porteur: { ans: 30, taille: 1.84, maintien: 'large', m: avec(T.homme2, { muscle: 0.7, poids: 0.3, cibles: { 'measure/measure-shoulder-dist-incr': 0.9, 'torso/torso-vshape-incr': 0.8, 'measure/measure-neck-circ-incr': 0.7, 'measure/measure-upperarm-circ-incr': 0.15 } }), noir: true, barbe: 'rase', coiffe: 'calotte', ...court, tenues: [CEINTE, TABLIER, { ...CEINTE, nom: 'ceinte2', aisance: 0.045, haut: 0.02 }] },
  // Boulanger : gros ventre, cou épais, joues pleines
  boulanger: { ans: 51, taille: 1.71, maintien: 'ventre', m: avec(T.homme3, { muscle: 0.1, poids: 1, cibles: { 'stomach/stomach-pregnant-incr': 0.95, 'stomach/stomach-tone-decr': 1, 'measure/measure-waist-circ-incr': 1.1, 'torso/torso-scale-depth-incr': 0.4, 'measure/measure-hips-circ-incr': 0.25, 'measure/measure-neck-circ-incr': 0.5, 'cheek/*-cheek-volume-incr': 0.7, 'neck/neck-double-incr': 0.8 } }), barbe: 'collier', coiffe: 'calotte', ourlet: 0.24, poignet: 0.99, tenues: [AMPLE, TABLIER, CEINTE] },
  // Paysan des collines : grand et sec, peu à manger et beaucoup de marche
  paysan: { ans: 47, taille: 1.87, maintien: 'droit', m: avec(T.homme4, { muscle: 0.1, poids: -0.95, cibles: { 'measure/measure-waist-circ-decr': 0.3, 'measure/measure-neck-circ-decr': 0.3 } }), barbe: 'courte', coiffe: 'turban', ...court, tenues: [CEINTE, BURNOUS, TABLIER] },
  // Forgeron : trapu, court et épais, avant-bras lourds
  forgeron: { ans: 36, taille: 1.61, maintien: 'large', m: avec(T.homme5, { muscle: 0.75, poids: 0.65, cibles: { 'torso/torso-scale-depth-incr': 1, 'measure/measure-waist-circ-incr': 0.7, 'measure/measure-upperarm-circ-incr': 0.4, 'measure/measure-shoulder-dist-incr': 0.5, 'measure/measure-neck-circ-incr': 0.6, 'measure/measure-wrist-circ-incr': 0.5 } }), barbe: 'courte', coiffe: 'turban', ourlet: 0.3, poignet: 1.0, tenues: [TABLIER, CEINTE, AMPLE] },
  // Vieil homme digne, amaigri et voûté par l'âge
  ancien: { ans: 70, taille: 1.66, maintien: 'voute', m: avec(T.vieil_ibn, { muscle: -0.7, poids: -0.6, cibles: { 'measure/measure-shoulder-dist-decr': 0.4 } }), barbe: 'longue', coiffe: 'turban', ...long, tenues: [BURNOUS, AMPLE, CEINTE] },
  // Lettré : petit, épaules tombantes, le ventre mou de qui reste assis à lire
  lettre: { ans: 60, taille: 1.62, maintien: 'voute', m: avec(T.savant, { muscle: -0.55, poids: -0.1, cibles: { 'stomach/stomach-tone-decr': 0.5, 'stomach/stomach-pregnant-incr': 0.15, 'measure/measure-shoulder-dist-decr': 0.3 } }), barbe: 'longue', coiffe: 'turban', ...long, tenues: [AMPLE, BURNOUS, CEINTE] },
  // Apprenti de dix-sept ans : poussé trop vite, étroit
  apprenti: { ans: 17, taille: 1.75, maintien: 'frele', m: avec(T.jeune_rachid, { muscle: -0.5, poids: -0.9, cibles: { 'measure/measure-shoulder-dist-decr': 0.6, 'measure/measure-waist-circ-decr': 0.3, 'measure/measure-neck-circ-decr': 0.5 } }), barbe: 'rase', coiffe: 'nu', ...court, tenues: [CEINTE, TABLIER, AMPLE] },
  // Femmes : toutes la tête couverte, le haïk pour sortir ou le foulard noué
  tisseuse: { ans: 33, taille: 1.61, maintien: 'droit', m: avec(T.femme1, { poids: 0.2, cibles: { 'measure/measure-neck-circ-incr': 0.2 } }), femme: true, coiffe: 'haik', ...long, tenues: [{ ...CEINTE, nom: 'haik', coiffe: 'haik' }, { ...CEINTE, nom: 'foulard', coiffe: 'foulard' }, { ...AMPLE, nom: 'robe', coiffe: 'foulard' }] },
  // Mère de sept enfants : ronde, les hanches larges
  mere: { ans: 55, taille: 1.56, maintien: 'ventre', m: avec(T.femme2, { muscle: -0.2, poids: 0.95, cibles: { 'stomach/stomach-tone-decr': 0.8, 'measure/measure-hips-circ-incr': 0.9, 'measure/measure-waist-circ-incr': 0.6, 'cheek/*-cheek-volume-incr': 0.5 } }), femme: true, coiffe: 'haik', ...long, tenues: [{ ...AMPLE, nom: 'haik', coiffe: 'haik' }, { ...CEINTE, nom: 'foulard', coiffe: 'foulard' }] },
  // Porteuse d'eau : grande, mince, le port droit de qui porte sur la tête
  porteuse: { ans: 26, taille: 1.73, maintien: 'droit', m: avec(T.femme3, { muscle: 0.55, poids: -0.85, cibles: { 'measure/measure-neck-circ-incr': 0.25 } }), femme: true, noir: true, coiffe: 'haik', ...long, tenues: [{ ...CEINTE, nom: 'foulard', coiffe: 'foulard' }, { ...CEINTE, nom: 'haik', coiffe: 'haik' }] },
  // Enfants : dix et neuf ans, la tête plus grande par rapport au corps
  garcon: { ans: 10, taille: 1.36, maintien: 'frele', m: { age: -0.12, muscle: -0.3, poids: -0.6, origines: { caucasian: 0.75, african: 0.25 }, cibles: { 'asym/asym-brown-1-l': 0.2, 'ears/*-ear-scale-incr': 0.25 } }, coiffe: 'nu', ...court, tenues: [CEINTE, AMPLE] },
  fillette: { ans: 9, taille: 1.31, maintien: 'frele', m: { sexe: 'female', age: -0.15, poids: 0.05, origines: { caucasian: 0.85, african: 0.15 }, cibles: { 'cheek/*-cheek-volume-incr': 0.35, 'head/head-round': 0.3 } }, femme: true, coiffe: 'foulard', ourlet: 0.26, poignet: 0.94, tenues: [{ ...CEINTE, nom: 'foulard', coiffe: 'foulard' }, { ...AMPLE, nom: 'robe', coiffe: 'foulard' }] },
};
// La forme des joues du portrait validé est indépendante des mesures de coupe.
for(const [nom,g] of Object.entries(GENS)){
  g.poidsVisage=({ancien:-.85,tisseuse:.05,fillette:.35})[nom]??g.m.poids;
  g.muscleVisage=({porteur:1,boulanger:-.1,forgeron:1,ancien:-.9,lettre:-.95,porteuse:.4})[nom]??g.m.muscle??0;
  if(g.ans>=18)g.m.echelleTete=.91;
}
// Le regard de chacun : ouverture et pente des yeux, paupières, sourcils ; et ce qui manquait au nez et à la bouche
const REGARDS = {
  marchand: { 'eyes/*-eye-bag-incr': 0.45, 'eyes/*-eye-height2-decr': 0.35, 'eyes/*-eye-corner1-down': 0.4, 'eyebrows/eyebrows-angle-down': 0.35, 'nose/nose-volume-incr': 0.3 },
  porteur: { 'eyes/*-eye-height2-incr': 0.3, 'eyes/*-eye-trans-out': 0.35, 'eyebrows/eyebrows-trans-down': 0.45, 'nose/nose-scale-horiz-incr': 0.4, 'chin/chin-width-incr': 0.5 },
  boulanger: { 'eyes/*-eye-scale-decr': 0.4, 'eyes/*-eye-corner1-up': 0.35, 'eyebrows/eyebrows-trans-up': 0.5, 'mouth/mouth-angles-up': 0.4 },
  paysan: { 'eyes/*-eye-push1-in': 0.45, 'eyes/*-eye-height2-decr': 0.45, 'eyebrows/eyebrows-angle-up': 0.2, 'nose/nose-scale-vert-incr': 0.4, 'mouth/mouth-laugh-lines-in': 0.6 },
  forgeron: { 'eyes/*-eye-trans-in': 0.35, 'eyes/*-eye-eyefold-down': 0.5, 'eyebrows/eyebrows-trans-forward': 0.6, 'nose/nose-width2-incr': 0.5 },
  ancien: { 'eyes/*-eye-trans-out': 0.2, 'eyes/*-eye-corner1-down': 0.35 },
  lettre: { 'eyes/*-eye-scale-incr': 0.3, 'eyes/*-eye-trans-in': 0.25 },
  apprenti: { 'eyes/*-eye-scale-incr': 0.35, 'eyes/*-eye-height2-incr': 0.35, 'nose/nose-point-up': 0.3, 'ears/*-ear-scale-incr': 0.5 },
  tisseuse: { 'head/head-oval': 0.6, 'nose/nose-hump-incr': 0.55, 'nose/nose-scale-vert-incr': 0.4, 'cheek/*-cheek-bones-incr': 0.45, 'mouth/mouth-scale-horiz-decr': 0.35, 'eyes/*-eye-corner1-up': 0.45, 'eyes/*-eye-height2-decr': 0.2, 'eyebrows/eyebrows-angle-up': 0.4, 'chin/chin-prominent-incr': 0.2 },
  mere: { 'head/head-round': 0.7, 'nose/nose-volume-incr': 0.6, 'nose/nose-scale-horiz-incr': 0.5, 'mouth/mouth-scale-horiz-incr': 0.4, 'chin/chin-width-incr': 0.5, 'neck/neck-double-incr': 0.5, 'eyes/*-eye-corner1-down': 0.45, 'eyes/*-eye-scale-decr': 0.2, 'eyebrows/eyebrows-trans-up': 0.3 },
  porteuse: { 'eyes/*-eye-scale-incr': 0.35, 'eyes/*-eye-trans-out': 0.3, 'mouth/mouth-lowerlip-volume-incr': 0.4, 'nose/nose-point-up': 0.2 },
  garcon: { 'eyes/*-eye-trans-in': 0.2, 'eyebrows/eyebrows-angle-down': 0.3, 'nose/nose-point-up': 0.4 },
  fillette: { 'eyes/*-eye-scale-incr': 0.4, 'eyes/*-eye-corner1-up': 0.25, 'eyebrows/eyebrows-trans-up': 0.3 },
};
for (const [n, l] of Object.entries(REGARDS)) { const m = GENS[n].m, fort = Object.fromEntries(Object.entries(l).map(([k, x]) => [k, k.startsWith('eye') ? Math.min(1, 1.7 * x) : x])); GENS[n].m = { ...m, cibles: { ...m.cibles, ...fort } }; }
/** Traits qui varient d'un passant à l'autre sur un même visage, dans les deux sens. */
export const TRAITS = {
  largeur: { 'nose/nose-scale-horiz-incr': 0.45, 'chin/chin-width-incr': 0.5, 'mouth/mouth-scale-horiz-incr': 0.35, 'cheek/*-cheek-volume-incr': 0.4 },
  profil: { 'nose/nose-hump-incr': 0.5, 'nose/nose-scale-vert-incr': 0.3, 'chin/chin-prominent-incr': 0.5, 'cheek/*-cheek-bones-incr': 0.35 },
};
/** Le héros, pour les contrôles : le même corps et la même tenue que fabriquer.mjs. */
export const HEROS = { ans: 17, taille: 1.77, m: { serre: true, age: 0.86, muscle: 0.3, poids: -0.15, origines: { caucasian: 0.85, african: 0.15 } }, coiffe: 'turban', ourlet: 0.2, poignet: 0.93, tenues: [{ ...BURNOUS, aisance: 0.032, graine: 2 }] };
