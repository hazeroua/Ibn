/**
 * Où sont les objets vifs. Statut [P] : rien que des choses de tous les jours, là où quelqu'un s'en sert.
 * Un coin = { nom, x, z, rayon, l, p, a, choses: [[forme, u, v, cap]] } : le jeu cherche la place libre la plus proche (endroits.js).
 * `net` : posé là, sans chercher. Jamais rien dans la mosquée ni devant ses portes.
 */
export const COINS = [
  // ——— La place ———
  { nom: 'les oranges', x: 29.5, z: 1.6, rayon: 6, l: 1.7, p: 0.8, a: 0.3, choses: [['panier_oranges', -0.45, 0, 0], ['panier_grenades', 0.12, 0.08, 1], ['tabouret', 0.68, -0.05, 0.5]] },
  { nom: 'les jarres neuves', x: 35.5, z: -8.5, rayon: 6, l: 1.6, p: 0.9, a: -0.4, choses: [['jarre', -0.5, -0.1, 0], ['jarre_fine', 0, 0.12, 2], ['jarre', 0.48, -0.12, 4], ['cruche', 0.25, 0.42, 1]] },
  { nom: 'les seaux de la fontaine', x: 33.4, z: -11.8, rayon: 4, l: 1.2, p: 0.7, a: 0.8, choses: [['seau', -0.3, 0, 0], ['seau', 0.22, 0.12, 2], ['cruche', 0.5, -0.12, 1]] },
  { nom: 'les oignons', x: 26, z: 6.2, rayon: 5, l: 1.6, p: 0.9, a: -0.2, choses: [['panier_oignons', -0.4, 0, 0], ['panier_oignons', 0.16, -0.08, 2], ['melon', 0.56, 0.16, 0], ['melon', 0.62, -0.14, 1], ['melon', 0.36, 0.34, 3]] },
  { nom: 'le chaudronnier', x: 41, z: -8.8, rayon: 6, l: 1.6, p: 0.9, a: 2.6, choses: [['marmite', -0.45, 0, 0], ['marmite', 0, 0.12, 2], ['plateau', 0.5, 0.1, 0], ['tabouret', 0.45, -0.3, 1]] },
  { nom: 'la laine', x: 30.4, z: 7.6, rayon: 5, l: 1.4, p: 0.8, a: 1.2, choses: [['panier_laine', -0.35, 0, 0], ['coussin', 0.2, 0.06, 0.4], ['tabouret', 0.55, -0.15, 0]] },
  { nom: 'le jeu des enfants', x: 43.5, z: 2.8, rayon: 5, l: 1.2, p: 0.8, a: 0, choses: [['balle', -0.3, 0.1, 0], ['cage', 0.3, 0, 0]] },
  { nom: 'l’eau du porteur', x: 24, z: -5.4, rayon: 5, l: 1.2, p: 0.7, a: 1.6, choses: [['jarre_fine', -0.3, 0, 0], ['cruche', 0.12, 0.15, 1], ['seau_vide', 0.42, -0.08, 0]] },
  { nom: 'le bois du soir', x: 47.5, z: -16.4, rayon: 6, l: 1.3, p: 0.9, a: -0.5, choses: [['buche', -0.3, 0, 0, 'couche'], ['buche', -0.17, 0.02, 0, 'couche'], ['buche', -0.04, -0.02, 0, 'couche'], ['tabouret', 0.42, 0, 0]] },
  // ——— Le souk : au pied des piliers, d'un côté puis de l'autre ———
  { pied: true, nom: 'souk, oranges', x: 31.4, z: 28.5, rayon: 3, l: 0.8, p: 0.55, a: 0.1, choses: [['panier_oranges', -0.1, 0, 0]] },
  { pied: true, nom: 'souk, jarres', x: 28.6, z: 34, rayon: 3, l: 0.9, p: 0.6, a: 1.57, choses: [['jarre', -0.2, 0, 0], ['cruche', 0.22, 0.06, 1]] },
  { pied: true, nom: 'souk, grenades', x: 31.5, z: 40, rayon: 3, l: 0.8, p: 0.55, a: -1.5, choses: [['panier_grenades', 0, 0, 0]] },
  { pied: true, nom: 'souk, cuivres', x: 28.5, z: 45.5, rayon: 3, l: 0.9, p: 0.6, a: 1.57, choses: [['marmite', -0.22, 0, 0], ['plateau', 0.24, 0, 0]] },
  { pied: true, nom: 'souk, laines', x: 31.5, z: 52, rayon: 3, l: 0.9, p: 0.55, a: -1.57, choses: [['panier_laine', -0.18, 0, 0], ['tabouret', 0.3, 0, 0]] },
  { pied: true, nom: 'souk, oignons', x: 28.5, z: 58, rayon: 3, l: 0.8, p: 0.55, a: 1.57, choses: [['panier_oignons', 0, 0, 0]] },
  { pied: true, nom: 'souk, melons', x: 31.4, z: 64, rayon: 5, l: 0.6, p: 0.45, a: -1.57, choses: [['melon', -0.2, 0, 0], ['melon', 0.05, 0.1, 1], ['melon', 0.28, -0.05, 2]] },
  { pied: true, nom: 'souk, jarres fines', x: 28.6, z: 73, rayon: 3, l: 0.9, p: 0.6, a: 1.57, choses: [['jarre_fine', -0.22, 0, 0], ['jarre_fine', 0.22, 0.02, 2]] },
  { pied: true, nom: 'souk, cage', x: 31.4, z: 79, rayon: 3, l: 0.8, p: 0.55, a: -1.57, choses: [['cage', -0.15, 0, 0], ['tabouret', 0.3, 0.02, 0]] },
  // ——— Bab Jedid ———
  { nom: 'la halte de la porte', x: 5.2, z: 159, rayon: 6, l: 1.5, p: 0.9, a: -1.2, choses: [['jarre', -0.45, 0, 0], ['panier_oignons', 0.08, 0, 1], ['tabouret', 0.55, 0.05, 0]] },
  { nom: 'l’eau des arrivants', x: -5, z: 163, rayon: 6, l: 1.3, p: 0.8, a: 1.3, choses: [['jarre_fine', -0.35, 0, 0], ['seau', 0.08, 0.06, 1], ['cruche', 0.42, -0.05, 2]] },
  { nom: 'le marchand du dedans', x: 3.5, z: 142, rayon: 7, l: 1.4, p: 0.8, a: -1.5, choses: [['panier_oranges', -0.35, 0, 0], ['cage', 0.2, 0, 1], ['melon', 0.55, 0.05, 0]] },
  { nom: 'le bois de la garde', x: -4.6, z: 143.5, rayon: 6, l: 1.2, p: 0.8, a: 1.5, choses: [['buche', -0.3, 0, 0, 'couche'], ['buche', -0.16, 0, 0, 'couche'], ['seau_vide', 0.25, 0, 0]] },
  // ——— La cour de la maison ———
  { nom: 'les oranges de la cour', x: 67.3, z: 60.4, rayon: 1.6, l: 1.1, p: 0.6, a: 0.2, choses: [['panier_oranges', -0.25, 0, 0], ['coussin', 0.32, 0, 0]] },
  { nom: 'l’eau de la cour', x: 65.6, z: 57.2, rayon: 1.8, l: 1.1, p: 0.6, a: 1.5, choses: [['cruche', -0.3, 0, 0], ['seau', 0.1, 0, 0], ['jarre', 0.45, 0, 0]] },
  { nom: 'le tabouret de la mère', x: 66, z: 55.6, rayon: 1.6, l: 1, p: 0.6, a: 0, choses: [['tabouret', -0.2, 0, 0], ['panier_laine', 0.3, 0, 0]] },
  { nom: 'la balle du petit frère', x: 70.2, z: 58.6, rayon: 1.5, l: 0.5, p: 0.5, a: 0, choses: [['balle', 0, 0, 0]] },
];
/** Le Vieux Puits, compté depuis son centre. */
export const PUITS = [
  { nom: 'les seaux du puits', x: 2.6, z: 1.6, l: 1.2, p: 0.8, a: -0.9, choses: [['seau', -0.3, 0, 0], ['seau_vide', 0.15, 0.1, 1], ['cruche', 0.45, -0.1, 0]] },
  { nom: 'les jarres du puits', x: -2.8, z: 1.4, l: 1.3, p: 0.8, a: 0.9, choses: [['jarre', -0.35, 0, 0], ['jarre_fine', 0.12, 0.05, 1], ['jarre', 0.55, -0.05, 2]] },
  { nom: 'l’abri de la gardienne', x: 7.4, z: -7, l: 1.4, p: 0.8, a: -0.75, choses: [['tabouret', -0.4, 0, 0], ['panier_oignons', 0.15, 0, 0], ['marmite', 0.62, 0, 0]] },
];

/** Appareils : [fabrique, x, z, rayon, l, p, genre de place, options]. genre : mur | place | pied (pilier du souk) | porte | net */
export const APPAREILS = [
  ['volets', 45, 27, 30, 1.5, 0.35, 'mur'], ['volets', 14, 34, 30, 1.5, 0.35, 'mur', { ouvert: 1 }], ['volets', 40, 47, 24, 1.5, 0.35, 'mur'], ['volets', 6, 128, 45, 1.5, 0.35, 'mur'],
  ['coffre', 44, 6.2, 7, 1.1, 0.8, 'place'], ['coffre', 40, 44, 26, 1.1, 0.6, 'mur'], ['coffre', 70.2, 56, 1.8, 1, 0.6, 'place'],
  ['couvercle', 39, -3.4, 7, 0.8, 0.8, 'place'], ['couvercle', 31.3, 56, 0, 0.6, 0.6, 'pied'], ['couvercle', 3, 152, 8, 0.8, 0.8, 'place'],
  ['heurtoir', 45, 46, 0, 0, 0, 'porte'], ['heurtoir', 14, 40, 0, 0, 0, 'porte'], ['heurtoir', 60, 30, 0, 0, 0, 'porte'], ['heurtoir', 4, 120, 0, 0, 0, 'porte'],
  ['tour', 34.4, 13.6, 6, 1.2, 1.2, 'place'], ['meule', 45.6, -4.2, 6, 1.1, 1.1, 'place'], ['meule', -4, 148, 8, 1.1, 1.1, 'place'],
  ['lampe', 48, 30, 30, 0.7, 0.3, 'mur'], ['lampe', 20, 48, 30, 0.7, 0.3, 'mur'], ['lampe', 5, 134, 30, 0.7, 0.3, 'mur'],
  ['feu', 45.6, -16, 6, 1, 1, 'place'], ['feu', 7, 155, 7, 1, 1, 'place'],
  ['fontaine', 30, -14, 0, 0, 0, 'net', { r: 2.5, y: 12.4 }], ['fontaine', 68.2, 57, 0, 0, 0, 'net', { r: 1.05, y: 12.36 }],
  ['charrette', 40.6, 15.2, 9, 1.6, 2.4, 'place'],
];
/** Bassins où l'on peut jeter quelque chose : l'eau est à y, le rayon est celui du dedans. */
export const EAUX = [{ x: 30, z: -14, r: 2.08, y: 12.4 }, { x: 68.2, z: 57, r: 0.8, y: 12.36 }];

/** Portants : une perche, un drap, ou ce qui pend. [x, z, rayon, a, contenu] */
export const PORTANTS = [
  { x: 28.4, z: -2.6, rayon: 6, a: 1.2, drap: { couleur: 0x7c3a2c, raie: 0xb09a70 } },
  { x: 37.6, z: 1.6, rayon: 6, a: -0.5, pend: ['aulx', 'piments', 'aulx', 'calebasse'] },
  { x: 27.6, z: 11.4, rayon: 6, a: 0.6, drap: { couleur: 0x41586a, raie: 0xa89c84 } },
  { x: 42, z: 13, rayon: 7, a: 0.2, pend: ['lanterne', 'calebasse', 'lanterne'] },
  { x: 5.4, z: 151, rayon: 8, a: -1.4, pend: ['aulx', 'lanterne', 'piments'] },
  { x: 65.6, z: 59.6, rayon: 1.8, a: 0.9, drap: { couleur: 0xb0a48c, raie: 0 } },
];
