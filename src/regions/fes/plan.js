/**
 * Plan de Fès, 1354 [H pour les monuments et leur place relative, P pour le détail des rues].
 * L'est est vers +x, le sud vers +z. La ville occupe un creux : on y descend de partout.
 * Données pures : le relief, les maisons, la foule et la carte lisent ce même fichier.
 */

/** Remparts, dans le sens des aiguilles d'une montre depuis Bab Boujloud. */
export const ENCEINTE = [
  [-232, -8], [-226, -84], [-186, -140], [-128, -172], [-52, -186], [28, -180], [104, -186], [168, -158],
  [206, -96], [214, -22], [198, 54], [160, 118], [92, 160], [18, 172], [-62, 168], [-134, 158], [-196, 124], [-230, 60],
];
/** Portes : point sur le rempart, angle qui regarde dehors. */
export const PORTES = [
  { id: 'mahrouk', nom: 'Bab Mahrouk', x: -231, z: 14, angle: -Math.PI / 2 },
  { id: 'guissa', nom: 'Bab Guissa', x: -30, z: -184, angle: Math.PI },
  { id: 'khoukha', nom: 'Bab Khoukha', x: 209, z: 6, angle: Math.PI / 2 },
  { id: 'ftouh', nom: 'Bab Ftouh', x: 126, z: 139, angle: 0.55 },
  { id: 'jdid', nom: 'Bab Jdid', x: -98, z: 163, angle: 0 },
];

/**
 * Rues : l largeur, p points. Les deux grandes descentes (talaa) partent de Boujloud et finissent à la Qarawiyyin.
 * `raide` : pas-d'âne dans le pavé.
 */
export const RUES = [
  { id: 'talaa_kebira', nom: 'Talaa Kebira', l: 4.6, p: [[-231, 14], [-206, 6], [-176, -10], [-146, -34], [-118, -50], [-92, -56], [-72, -44]], raide: true },
  { id: 'talaa_seghira', nom: 'Talaa Seghira', l: 3.8, p: [[-206, 6], [-184, 24], [-152, 30], [-120, 18], [-94, 8], [-74, 0]], raide: true },
  { id: 'attarine', nom: 'Souk al-Attarine', l: 4.2, p: [[-72, -44], [-56, -52], [-34, -53], [-12, -52], [8, -50]] },
  { id: 'ceinture_o', nom: 'rue des Libraires', l: 3.6, p: [[-72, -44], [-70, -22], [-74, 0], [-64, 18]] },
  { id: 'seffarine', nom: 'place Seffarine', l: 6.4, p: [[-64, 18], [-44, 21], [-22, 20], [-4, 16]] },
  { id: 'quai_n', nom: 'rue des Tanneurs', l: 4.0, p: [[8, -50], [30, -66], [46, -86], [58, -106]] },
  { id: 'est_mosquee', nom: 'rue du Bassin', l: 3.6, p: [[8, -50], [12, -30], [10, -8], [6.4, 7], [2.6, 14], [-4, 16]] },
  { id: 'teinturiers', nom: 'rue des Teinturiers', l: 5.0, p: [[-64, 18], [-72, 38], [-86, 52], [-112, 66], [-142, 74]] },
  { id: 'guissa', nom: 'montée de Bab Guissa', l: 4.0, p: [[-30, -184], [-34, -160], [-26, -132], [-34, -104], [-30, -78], [-34, -53]], raide: true },
  { id: 'nord', nom: 'rue des Potiers', l: 3.4, p: [[-146, -34], [-138, -66], [-112, -92], [-76, -106], [-34, -104], [8, -116], [40, -132], [58, -106]] },
  { id: 'haute', nom: 'rue Haute', l: 3.2, p: [[-176, -10], [-184, -48], [-168, -92], [-122, -132], [-70, -146], [-26, -132]] },
  { id: 'jdid', nom: 'descente de Bab Jdid', l: 4.0, p: [[-98, 163], [-100, 138], [-112, 112], [-104, 88], [-112, 66]], raide: true },
  { id: 'pont_n', nom: 'pont des Tanneurs', l: 4.4, p: [[46, -86], [78, -74], [104, -66], [128, -52]] },
  { id: 'pont_s', nom: 'pont de la Rcif', l: 4.6, p: [[-4, 16], [16, 32], [36, 46], [58, 52]] },
  { id: 'andalous', nom: 'montée des Andalous', l: 4.2, p: [[58, 52], [82, 40], [104, 28], [130, 26]], raide: true },
  { id: 'khoukha', nom: 'rue de Bab Khoukha', l: 4.0, p: [[209, 6], [182, 8], [156, 16], [130, 26]] },
  { id: 'ftouh', nom: 'rue de Bab Ftouh', l: 4.2, p: [[126, 139], [116, 114], [98, 92], [76, 74], [58, 52]], raide: true },
  { id: 'rive_est', nom: 'rue du Moulin', l: 3.4, p: [[128, -52], [122, -22], [106, 0], [104, 28]] },
  { id: 'est_haute', nom: 'rue des Jardins', l: 3.2, p: [[128, -52], [160, -58], [176, -30], [182, 8]] },
  { id: 'sud', nom: 'rue du Four', l: 3.2, p: [[98, 92], [60, 110], [20, 118], [-22, 124], [-62, 118], [-104, 88]] },
  { id: 'rive_sud', nom: 'rue des Meuniers', l: 3.4, p: [[36, 46], [8, 66], [-22, 84], [-22, 124]] },
  { id: 'ouest', nom: 'rue des Menuisiers', l: 3.2, p: [[-184, 24], [-190, 58], [-184, 78], [-142, 74]] },
  // Passages vers les portes des grands édifices
  { id: 'p_nord', nom: 'passage de Bab al-Ward', l: 3.6, p: [[-31, -41], [-32, -47], [-34, -53]] }, { id: 'p_ouest', nom: 'passage des Cierges', l: 3, p: [[-63, -16], [-67, -18], [-70, -22]] }, { id: 'p_est', nom: 'passage du Bassin', l: 3, p: [[1, -6], [5, -8], [10, -8]] },
  { id: 'p_inania', nom: 'passage du chantier', l: 3.4, p: [[-162, -4], [-164, -12], [-168, -16]] }, { id: 'p_inania_s', nom: 'passage des Cèdres', l: 3, p: [[-162, 22], [-161, 26], [-160, 29.5]] }, { id: 'p_tan', nom: 'passage des Peaux', l: 3, p: [[42, -96], [47, -95], [52, -96]] },
  { id: 'p_and', nom: 'passage des Andalous', l: 3.2, p: [[130.5, -9.4], [126, -12], [121, -20]] }, { id: 'p_shar', nom: 'passage des Babouchiers', l: 3, p: [[-98.5, -65.4], [-95, -62], [-92, -56]] }, { id: 'p_fon', nom: 'passage du Fondouk', l: 3.2, p: [[-58, -69], [-58, -60], [-56, -52]] },
];

/** Grands édifices : emprise (l selon x, p selon z) taillée en terrasse dans la pente. */
export const TERRASSES = [
  { id: 'qarawiyyin', nom: 'La Qarawiyyin', x: -31, z: -15, l: 66, p: 56, marge: 26 },
  { id: 'bou_inania', nom: 'Madrasa Bou Inania', x: -162, z: 9, l: 27, p: 25, marge: 14 },
  { id: 'tanneries', nom: 'Les tanneries', x: 30, z: -96, l: 26, p: 24, marge: 12 },
  { id: 'andalous', nom: 'Mosquée des Andalous', x: 146, z: -10, l: 30, p: 24, marge: 14 },
  { id: 'fondouk', nom: 'Fondouk des Marchands', x: -58, z: -80, l: 24, p: 22, marge: 14, y: 48 },
  { id: 'boujloud', nom: 'La place des caravanes', x: -262, z: 14, l: 44, p: 44, marge: 24, y: 65 },
  // Mosquées de quartier : les deux premières ont un nom, 1342 et 1341 [H]
  { id: 'sharabliyyin', nom: 'Mosquée Sharabliyyin', x: -106, z: -66, l: 14, p: 13, marge: 9, quartier: 17, coin: 0, porte: 1 }, { id: 'abu_hasan', nom: 'Mosquée Abu al-Hasan', x: -136, z: 39, l: 13, p: 12, marge: 9, quartier: 15.5, coin: 1, porte: 2 },
  { id: 'q_guissa', nom: 'Mosquée de Bab Guissa', x: -18, z: -150, l: 14, p: 13, marge: 9, quartier: 16, coin: 1, porte: 3 }, { id: 'q_ftouh', nom: 'Mosquée de Bab Ftouh', x: 112, z: 78, l: 14, p: 13, marge: 9, quartier: 14, coin: 0, porte: 3 }, { id: 'q_sud', nom: 'Mosquée du Four', x: 6, z: 133, l: 13, p: 12, marge: 9, quartier: 13.5, coin: 1, porte: 2 },
];

/** Fès la Neuve : sur le plateau, au-dessus de tout. */
export const FES_JDID = { x: -585, z: -10, y: 88, contour: [[-486, -96], [-486, 78], [-530, 112], [-650, 112], [-694, 70], [-694, -90], [-640, -128], [-532, -128]] };

/** Point dans un polygone. */
export function dedans(poly, x, z) {
  let d = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, e] = poly[j]; if (b > z !== e > z && x < ((c - a) * (z - b)) / (e - b) + a) d = !d; }
  return d;
}
/** Distance au contour : positive dehors, négative dedans. */
export function distanceContour(poly, x, z) {
  let m = 1e9;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j], dx = poly[i][0] - ax, dz = poly[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    m = Math.min(m, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return dedans(poly, x, z) ? -m : m;
}
