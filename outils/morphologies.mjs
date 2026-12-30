// Les visages du jeu, composés à partir des cibles libres de MakeHuman.
// age : 0 = 12 ans, 1 = 25 ans, 2 = 90 ans. « * » vaut pour les deux côtés (l et r).
// `taille` : hauteur de la tête, du menton au sommet, en mètres. Les asymétries comptent : personne n'est symétrique.
export const TETES = {
  // 64 ans, large et massif, pommettes hautes, paupières lourdes, regard immobile.
  tamerlan: {
    age: 1.5, muscle: 0.55, poids: 0.28, origines: { asian: 0.72, caucasian: 0.28 }, taille: 0.238,
    cibles: {
      'head/head-square': 0.35, 'head/head-scale-horiz-incr': 0.35, 'cheek/*-cheek-bones-incr': 0.8, 'cheek/*-cheek-inner-decr': 0.35, 'cheek/*-cheek-volume-decr': 0.25,
      'chin/chin-width-incr': 0.45, 'chin/chin-prominent-incr': 0.25, 'chin/chin-jaw-drop-incr': 0.2, 'eyebrows/eyebrows-trans-down': 0.55, 'eyebrows/eyebrows-trans-forward': 0.5, 'eyebrows/eyebrows-angle-down': 0.12,
      'eyes/*-eye-eyefold-down': 0.5, 'eyes/*-eye-bag-incr': 0.55, 'eyes/*-eye-height2-decr': 0.4, 'eyes/*-eye-scale-decr': 0.12,
      'nose/nose-scale-horiz-incr': 0.25, 'nose/nose-hump-incr': 0.25, 'nose/nose-width1-incr': 0.2, 'mouth/mouth-angles-down': 0.22, 'mouth/mouth-upperlip-volume-decr': 0.45, 'mouth/mouth-lowerlip-volume-decr': 0.25, 'mouth/mouth-laugh-lines-in': 0.6,
      'forehead/forehead-nubian-decr': 0.2, 'forehead/forehead-temple-decr': 0.25, 'neck/neck-scale-horiz-incr': 0.4, 'neck/neck-double-incr': 0.2,
      'asym/asym-brown-1-l': 0.3, 'asym/asym-eye-4-r': 0.3, 'asym/asym-mouth-1-l': 0.25,
    },
  },
  // 69 ans, creusé, digne, long nez droit busqué, tempes creuses.
  vieil_ibn: {
    age: 1.68, muscle: -0.35, poids: -0.55, origines: { caucasian: 0.85, african: 0.15 }, taille: 0.234,
    cibles: {
      'head/head-oval': 0.35, 'head/head-fat-decr': 0.45, 'head/head-scale-horiz-decr': 0.2, 'cheek/*-cheek-volume-decr': 0.6, 'cheek/*-cheek-inner-decr': 0.55, 'cheek/*-cheek-bones-incr': 0.45,
      'forehead/forehead-temple-decr': 0.5, 'forehead/forehead-scale-vert-incr': 0.2, 'eyebrows/eyebrows-angle-up': 0.3, 'eyebrows/eyebrows-trans-forward': 0.35,
      'eyes/*-eye-bag-incr': 0.6, 'eyes/*-eye-eyefold-down': 0.35, 'eyes/*-eye-push1-in': 0.25, 'eyes/*-eye-corner1-down': 0.2,
      'nose/nose-hump-incr': 0.45, 'nose/nose-scale-vert-incr': 0.25, 'nose/nose-point-down': 0.3, 'nose/nose-scale-depth-incr': 0.2, 'nose/nose-width2-decr': 0.2,
      'mouth/mouth-upperlip-volume-decr': 0.4, 'mouth/mouth-laugh-lines-in': 0.6, 'mouth/mouth-lowerlip-volume-decr': 0.2,
      'asym/asym-brown-2-r': 0.35, 'asym/asym-nose-1-l': 0.25, 'asym/asym-cheek-1-r': 0.3,
    },
  },
  // 69 ans, sec, tanné, nez cassé, mâchoire anguleuse.
  vieux_rachid: {
    age: 1.62, muscle: 0.35, poids: -0.7, origines: { caucasian: 0.62, african: 0.38 }, taille: 0.234,
    cibles: {
      'head/head-rectangular': 0.4, 'head/head-fat-decr': 0.6, 'cheek/*-cheek-bones-incr': 0.65, 'cheek/*-cheek-volume-decr': 0.55, 'cheek/*-cheek-inner-decr': 0.6, 'chin/chin-width-incr': 0.25, 'chin/chin-bones-incr': 0.4, 'chin/chin-cleft-incr': 0.4,
      'eyebrows/eyebrows-trans-down': 0.4, 'eyebrows/eyebrows-trans-forward': 0.6, 'eyes/*-eye-bag-incr': 0.4, 'eyes/*-eye-push1-in': 0.35, 'eyes/*-eye-height2-decr': 0.25,
      'nose/nose-hump-incr': 0.35, 'nose/nose-width2-incr': 0.3, 'nose/nose-compression-compress': 0.15, 'nose/nose-flaring-incr': 0.2,
      'mouth/mouth-angles-down': 0.25, 'mouth/mouth-upperlip-volume-decr': 0.2, 'mouth/mouth-laugh-lines-in': 0.7, 'forehead/forehead-temple-decr': 0.45,
      'asym/asym-nose-2-r': 0.7, 'asym/asym-eye-2-l': 0.4, 'asym/asym-mouth-2-r': 0.35, 'asym/asym-jaw-1-l': 0.3,
    },
  },
  // Abd al-Rahman à 15 ans : le même nez, les mêmes tempes, des joues encore pleines.
  jeune_ibn: {
    age: 0.5, muscle: -0.35, poids: -0.15, origines: { caucasian: 0.85, african: 0.15 }, taille: 0.226,
    cibles: {
      'head/head-oval': 0.35, 'nose/nose-hump-incr': 0.18, 'nose/nose-scale-vert-incr': 0.12, 'nose/nose-width2-decr': 0.15, 'eyebrows/eyebrows-angle-up': 0.2, 'eyebrows/eyebrows-trans-forward': 0.12,
      'cheek/*-cheek-volume-incr': 0.12, 'mouth/mouth-lowerlip-volume-incr': 0.12, 'asym/asym-brown-2-r': 0.25, 'asym/asym-nose-1-l': 0.15,
    },
  },
  // Rachid à 15 ans : maigre, pommettes, mâchoire qui se dessine.
  jeune_rachid: {
    age: 0.52, muscle: 0.0, poids: -0.6, origines: { caucasian: 0.62, african: 0.38 }, taille: 0.225,
    cibles: {
      'head/head-rectangular': 0.15, 'cheek/*-cheek-bones-incr': 0.4, 'cheek/*-cheek-volume-decr': 0.2, 'chin/chin-bones-incr': 0.2, 'chin/chin-cleft-incr': 0.25, 'eyebrows/eyebrows-trans-forward': 0.15, 'eyebrows/eyebrows-trans-down': 0.12,
      'nose/nose-hump-incr': 0.08, 'mouth/mouth-scale-horiz-incr': 0.15, 'asym/asym-mouth-2-r': 0.25, 'asym/asym-eye-2-l': 0.2,
    },
  },
  // Al-Abili : petit homme vif, yeux plissés, nez fort, pattes d'oie.
  savant: {
    age: 1.55, muscle: -0.2, poids: 0.05, origines: { caucasian: 0.92, african: 0.08 }, taille: 0.232,
    cibles: {
      'head/head-round': 0.25, 'nose/nose-scale-horiz-incr': 0.25, 'nose/nose-volume-incr': 0.4, 'nose/nose-hump-incr': 0.4, 'nose/nose-point-down': 0.35, 'eyes/*-eye-corner1-up': 0.25, 'eyes/*-eye-bag-incr': 0.3, 'eyes/*-eye-height2-decr': 0.2,
      'eyebrows/eyebrows-angle-down': 0.3, 'eyebrows/eyebrows-trans-up': 0.2, 'mouth/mouth-angles-up': 0.35, 'mouth/mouth-laugh-lines-in': 0.7, 'cheek/*-cheek-bones-incr': 0.3, 'ears/*-ear-scale-incr': 0.3, 'asym/asym-brown-1-l': 0.5, 'asym/asym-mouth-1-l': 0.3,
    },
  },
  // Les gens de Tunis et des steppes.
  homme1: { age: 1.12, muscle: 0.1, poids: 0.15, origines: { caucasian: 0.85, african: 0.15 }, taille: 0.234, cibles: { 'nose/nose-hump-incr': 0.4, 'nose/nose-scale-vert-incr': 0.15, 'eyebrows/eyebrows-trans-down': 0.2, 'cheek/*-cheek-bones-incr': 0.2, 'asym/asym-nose-1-l': 0.3 } },
  homme2: { age: 1.08, muscle: 0.4, poids: -0.1, origines: { african: 0.9, caucasian: 0.1 }, taille: 0.233, cibles: { 'cheek/*-cheek-bones-incr': 0.35, 'head/head-oval': 0.3, 'chin/chin-prominent-incr': 0.15, 'asym/asym-eye-2-l': 0.25 } },
  homme3: { age: 1.38, muscle: 0, poids: 0.55, origines: { caucasian: 0.9, african: 0.1 }, taille: 0.237, cibles: { 'head/head-round': 0.4, 'nose/nose-volume-incr': 0.35, 'nose/nose-width3-incr': 0.2, 'neck/neck-double-incr': 0.4, 'eyes/*-eye-bag-incr': 0.4, 'asym/asym-mouth-1-l': 0.3 } },
  homme4: { age: 1.22, muscle: 0.3, poids: -0.55, origines: { caucasian: 0.6, african: 0.4 }, taille: 0.234, cibles: { 'cheek/*-cheek-volume-decr': 0.4, 'cheek/*-cheek-bones-incr': 0.5, 'nose/nose-hump-incr': 0.55, 'nose/nose-width2-decr': 0.2, 'head/head-rectangular': 0.25, 'eyebrows/eyebrows-trans-forward': 0.4, 'asym/asym-jaw-1-l': 0.4 } },
  homme5: { age: 1.05, muscle: 0.5, poids: 0.1, origines: { caucasian: 0.55, asian: 0.45 }, taille: 0.234, cibles: { 'head/head-square': 0.3, 'chin/chin-width-incr': 0.3, 'eyebrows/eyebrows-trans-down': 0.3, 'nose/nose-hump-incr': 0.2, 'asym/asym-nose-2-r': 0.35 } },
  femme1: { sexe: 'female', age: 1.05, poids: 0.05, origines: { caucasian: 0.85, african: 0.15 }, taille: 0.222, cibles: { 'nose/nose-hump-incr': 0.2, 'cheek/*-cheek-bones-incr': 0.2, 'asym/asym-brown-2-r': 0.25 } },
  femme2: { sexe: 'female', age: 1.45, poids: 0.25, origines: { caucasian: 0.75, african: 0.25 }, taille: 0.223, cibles: { 'eyes/*-eye-bag-incr': 0.3, 'mouth/mouth-laugh-lines-in': 0.4, 'nose/nose-volume-incr': 0.2, 'asym/asym-mouth-1-l': 0.25 } },
  femme3: { sexe: 'female', age: 1.0, poids: -0.15, origines: { african: 0.85, caucasian: 0.15 }, taille: 0.221, cibles: { 'cheek/*-cheek-bones-incr': 0.3, 'head/head-oval': 0.3, 'asym/asym-eye-2-l': 0.2 } },
};

/** Mains : la maigreur des vieux se lit aux articulations. */
export const MAINS = {
  adulte: { age: 1.1, muscle: 0.1, origines: { caucasian: 1 } },
  vieux: { age: 1.8, muscle: -0.4, poids: -0.7, origines: { caucasian: 1 } },
  jeune: { age: 0.55, muscle: -0.3, poids: -0.4, origines: { caucasian: 1 } },
  femme: { sexe: 'female', age: 1, origines: { caucasian: 1 } },
};

/** Expressions gardées, chacune somme de cibles d'origine (origine « caucasian » par défaut). */
const E = 'expression/units/caucasian/';
export const EXPRESSIONS = {
  cligner: { [E + 'eye-left-closure']: 1, [E + 'eye-right-closure']: 1 },
  plisser: { [E + 'eye-left-slit']: 1, [E + 'eye-right-slit']: 1 },
  ouvrir: { [E + 'mouth-open']: 1 },
  levres: { [E + 'mouth-compression']: 1 },
  coins: { [E + 'mouth-depression']: 1 },
  sourire: { [E + 'mouth-corner-puller']: 0.7, [E + 'mouth-elevation']: 0.2 },
  hausser: { [E + 'eyebrows-left-up']: 1, [E + 'eyebrows-right-up']: 1 },
  peiner: { [E + 'eyebrows-left-inner-up']: 1, [E + 'eyebrows-right-inner-up']: 1 },
  froncer: { [E + 'eyebrows-left-down']: 1, [E + 'eyebrows-right-down']: 1 },
};
