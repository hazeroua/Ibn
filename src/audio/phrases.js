/**
 * Tout ce que le code joue encore : quelques notes, un instrument à la fois, en arrière-plan.
 * Compositions originales [F], dans des modes traditionnels, sans prétendre à la reconstitution [P].
 * Écriture : voir `lirePhrase` dans `modes.js`. `unite` : durée d'un temps, en secondes.
 */

/** Ponctuations du récit. */
export const PONCTUATIONS = {
  vieilli: { inst: 'luth', tonique: 73.4, mode: 'saba', unite: 1.25, texte: '0:1.6 1:1.2 2%:3', volume: 0.7 },
  preuves: [
    { inst: 'oud', tonique: 130.8, mode: 'rast', unite: 0.62, texte: '-3:.5 0:1.5 2%:3', volume: 0.55 },
    { inst: 'ney', tonique: 261.6, mode: 'rast', unite: 0.7, texte: '4:.5 3:.5 2%:3', volume: 0.4 },
    { inst: 'qanun', tonique: 261.6, mode: 'rast', unite: 0.6, texte: '4:.5 5:.5 7:3', volume: 0.45 },
  ],
};

/** Moments forts du monde : une phrase, une seule fois par lieu. `heures` facultatives. */
export const MOMENTS = {
  sommet: { x: -1000, z: 1544, rayon: 28, inst: 'ney', tonique: 220, mode: 'bayati', unite: 0.95, texte: '0:1 2:.5 3:.5 4%:4 r:3 5:.5 4:.5 3:1 2%:4 r:3 1:.5 2:.5 1:1 0%:5', volume: 0.42 },
  oasis: { x: 1180, z: 1280, rayon: 95, heures: [17.2, 19.8], inst: 'oud', tonique: 98, mode: 'hsin', unite: 0.95, texte: '0:1 -1:.5 0%:3 r:3 2:.5 3:.5 4%:3 r:3 3:.5 2:.5 1:1 2:.5 1:.5 0%:4', volume: 0.5 },
  carthage: { x: 1113, z: -738, rayon: 60, heures: [16.5, 20], inst: 'ney', tonique: 246.9, mode: 'hsin', unite: 1, texte: '4%:3 3:.5 4:.5 2%:3 r:4 1:.5 2:.5 3:1 1:1 0%:5', volume: 0.42 },
};

/** Des gens, à un endroit précis, qui jouent pour eux-mêmes. `pause` : entre deux phrases, en s. */
export const MUSICIENS = {
  funduq: { inst: 'oud', tonique: 130.8, mode: 'dhil', unite: 0.74, pause: [2.5, 8], phrases: ['0:1 0:.5 1:.5 2:1 1:.5 2:.5 3:.5 2:.5 1:1 0%:2', '2:.5 3:.5 4%:2 5:.5 4:1 3:.5 2:.5 1^:1 2:2', '-3:.5 -1:.5 0:1 1:.5 0:.5 -1:1 0%:3', '7:1 6:.5 5:.5 4:1 3:.5 2:.5 1:.5 2:.5 0v:3', '4x:.5 4x:.5 3:.5 4:1.5 2:.5 1:.5 0:2'] },
  fenetre: { inst: 'oud', tonique: 110, mode: 'asbain', unite: 0.95, pause: [4, 12], phrases: ['0:.5 1:.5 2%:2 1:.5 0:.5 1:1 0:3', '4:.5 3:.5 4:1 5:.5 4:.5 3:.5 2:.5 3%:3', '4:.5 3:.5 2:.5 1:.5 2:1 1:.5 -1:.5 0%:4'] },
  berger: { inst: 'gasba', tonique: 196, mode: 'rasd', unite: 0.95, pause: [6, 16], phrases: ['4%:3 3:.5 4:.5 2:1 1:.5 2:.5 0%:4', '0:.5 2:.5 3:.5 4:.5 6%:2 4:.5 3:.5 4%:4', '2:.5 3:.5 2:.5 0:.5 -1:1 0%:4'] },
  veillee: { inst: 'gasba', tonique: 146.8, mode: 'rasd', unite: 0.8, pause: [4, 12], phrases: ['4%:3 3:.5 2:.5 4:1 2:1 0%:3', '4:.5 6:.5 4:.5 3:.5 4:.5 2:1 1:.5 0%:3', '7%:2 6:.5 4:.5 6:1 4:.5 3:.5 2%:3'] },
};
