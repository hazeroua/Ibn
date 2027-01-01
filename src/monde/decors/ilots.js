/**
 * Les îlots de la place : le vendredi soir, chacun a sorti son monde au milieu du pavage. Statut [P].
 *
 * Un îlot se compose d'ensembles (ensembles.js) adossés les uns aux autres sous un auvent, avec ce qui n'est qu'à lui.
 * Placés à la main entre les passages des passants, loin du porche de la Zitouna, de son seuil et des bords du bassin.
 */
import { SOL } from './ensembles.js';

const PI = Math.PI;
/** Un ensemble dans le repère de l'îlot : (x, z) son dos, a l'orientation (0 : il regarde vers +z). */
function avec(nom, x, z, a = 0, sauf = []) {
  const E = SOL[nom], c = Math.cos(a), s = Math.sin(a), objets = E.objets.filter((o) => !sauf.includes(o[0])).map(([n, u, v, o = {}]) => [n, x + u * c + v * s, z - u * s + v * c, o.a === undefined ? o : { ...o, a: o.a + a }]);
  // Les rouleaux dressés et la pile centrale dépassent nettement les
  // plis de l'avant. Garder les deux hauteurs et le vide entre les lots.
  if (nom === 'tapis') return { objets, solides: [
    [x-.6,z+.21,.38,.16,1.52], [x-.41,z+.68,.34,.19,.44], [x+.45,z+.37,.55,.25,.71]
  ] };
  if (nom === 'ballots' && !a) return { objets, solides: [
    [x-.67,z+.32,.24,.25,.55], [x,z+.32,.44,.25,1.23], [x+.69,z+.32,.22,.25,.83]
  ] };
  return { objets, solides: E.dur ? [[x + E.d * 0.4 * s, z + E.d * 0.4 * c, E.l * 0.42, E.d * 0.34, E.dur, a]] : [] };
}
function ilot(nom, x, z, a, parts, objets = [], solides = [], traces = []) {
  const contenu = parts.flatMap(p => p.objets).concat(objets);
  const dur = parts.flatMap(p => p.solides).concat(solides);
  // Hors façade, le chevalet porte aussi la traverse haute et les bracons.
  for (const [type, u, v, o] of contenu) {
    if (type !== 'appentis' && type !== 'fil_echeveaux') continue;
    o.libre = true;
    const entraxe = type === 'appentis' ? .48 : .4;
    for (const s of [-1,1]) dur.push([u + s*entraxe*o.l, v+.02, .055,.055,o.h]);
    if (o.plancher) {
      const [centre, largeur, profondeur, hauteur] = o.plancher;
      for(const b of dur) if(b[4]<o.h && Math.abs(b[0]-u-centre)<largeur/2)b[4]+=hauteur;
      dur.push([u+centre,v+profondeur/2,largeur/2,profondeur/2,hauteur]);
      for (const piece of contenu) {
        if (piece[0] === 'appentis' || piece[0] === 'fil_echeveaux') continue;
        if (Math.abs(piece[1] - u - centre) > largeur/2) continue;
        piece[3] = { ...piece[3], y: hauteur + (piece[3]?.y ?? 0) };
      }
    }
  }
  return { nom,x,z,a,sale:[.22,.03,0],portee:1.5,objets:contenu,solides:dur,traces };
}
/** Pieds d'un auvent de l sur p. */
const pieds = (l, p, x = 0, z = 0) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => [x + i * l * 0.5, z + j * p * 0.5, 0.05, 0.05, 2.4]);

export const ILOTS = [
  ilot('les écrivains publics', 16.9, 15.6, PI / 2 + 0.1, [avec('copiste', -1.0, 0), avec('livres', 1.1, 0), avec('papier', -0.9, -0.15, PI), avec('copiste', 1.0, -0.15, PI, ['pile_livres'])],
    [['auvent_ilot', 0, 0, { a: 0, l: 4.3, p: 2.7, h: 2.45, couleur: 0xa89a7c, raies: 0x3a5560 }], ['feuilles_fil', 0, 1.05, { a: 0, l: 4, h: 2.15, n: 15 }], ['banc_rue', 2.7, 0.3, { a: PI / 2 }]], pieds(4.3, 2.7), [['tache', 0.4, 0.8, 0.4, 'teinture_bleue', { force: 0.7 }]]),
  ilot('les porteurs attendent', 22.7, -15.9, PI / 2 - 0.15, [avec('ballots', -1.2, 0), avec('sacs', 0.9, 0), avec('caisses', -1.1, -0.1, PI), avec('ballots', 1.0, -0.1, PI)],
    [['appentis', 0, -0.05, { a: 0, l: 3.8, h: 2.6, p: 1.3, couleur: 0x7a5a40 }], ['ballot', -0.1, 0, { y: 0.82, a: 0.1, l: 1.0 }], ['natte', 0.2, 1.35, { a: 0.1, l: 1.7, p: 0.7 }], ['cruche_haute', 0.9, 1.25, {}], ['foin', 2.4, 0.3, { k: 0.5, h: 0.25 }]], [[0, 0, 1.95, 0.1, 1.2]], [['tache', 0, 1.2, 1.5, 'paille', {}]]),
  ilot('le chantier du mur', 53.1, -20.9, -PI / 2, [avec('travaux', -1.2, -0.6), avec('travaux', 1.1, -0.7, 0.2, ['echelle'])],
    [['echafaud_place', 0, -1.1, { a: 0 }], ['gravats', 0.2, 0.9, { k: 0.75, h: 0.42, n: 22 }], ['brique', -1.4, 0.8, { n: 22, a: 0.1 }], ['brique', 1.7, 0.7, { n: 16, a: 0.5 }], ['baquet', 0.9, 1.35, { t: 1.2 }], ['grande_jarre', -2.2, 0.3, { h: 0.75 }], ['roche', 2.1, 1.3, { t: 2.4 }], ['roche', 2.5, 0.8, { t: 1.9 }], ['marteau', 1.5, 1.4, {}]], [[0, -1.1, 1.7, 0.1, 2.2], [0.2, 0.9, 0.55, 0.5, 0.35]], [['tache', 0.6, 1.3, 1.6, 'chaux', {}], ['tache', -1, 1.2, 1, 'poussiere', {}]]),
  ilot('les montures', 38.2, -26.7, 0, [avec('ane_parti', -1.9, 0), avec('sellerie', 0.4, 0), avec('ane_parti', 2.5, 0.1, -0.08, ['mangeoire'])],
    [['foin', -3.4, 0.5, { k: 0.8, h: 0.75 }], ['pelle', -3.2, 0.9, { fourche: true, a: 0.4, rx: -0.2 }], ['outre', 1.7, 0.8, {}]], [[-3.4, 0.5, 0.6, 0.5, 0.5]], [['tache', -0.5, 1, 1.7, 'paille', { etire: 1.6 }]]),
  ilot('le coin des fidèles', 23.1, 9.6, PI / 2 + 0.2, [avec('jarres_eau', -1.0, 0), avec('banc_voisins', 1.0, 0, 0, ['ecuelle']), avec('verdure', -0.9, -0.1, PI), avec('jarres_eau', 1.0, -0.1, PI, ['touffe'])],
    [['auvent_ilot', 0, 0.1, { a: 0, l: 3.9, p: 2.3, h: 2.5, couleur: 0x7d8a80, raies: 0xa89a7c }], ['tapis_roule', 0.2, 0.2, { a: 0, l: 1.3 }], ['tapis_roule', 0.25, 0.42, { a: 0.05, l: 1.2 }], ['tapis_roule', 0.2, 0.3, { a: 0.02, y: 0.22, l: 1.2 }]], pieds(3.9, 2.3, 0, 0.1), [['tache', -1, 0.9, 1.1, 'mouille', {}]]),
  ilot('les dinandiers', 37.3, -15.6, 0.35, [avec('cuivres', -1.0, 0), avec('forge', 1.05, 0, 0, ['roue']), avec('cuivres', 1.0, -0.1, PI), avec('fers', -1.0, -0.1, PI)],
    [['auvent_ilot', 0, 0.1, { a: 0, l: 3.9, p: 2.6, h: 2.5, couleur: 0x7a4a3a, raies: 0xa08c60 }], ['cuivres_pendus', 0, 1.05, { a: 0, l: 3.5, h: 2.25, n: 11 }]], pieds(3.9, 2.6, 0, 0.1), [['tache', 0.9, 0.8, 0.9, 'suie', {}]]),
  ilot('les tapis au soleil', 38.6, 22.2, PI - 0.05, [avec('tapis', -2.1, 0), avec('ballots', 0, 0.05), avec('laine', 2.1, 0)],
    [['appentis', -1.1, -0.1, { a: 0, plancher: [.28, 4.8, 1.48, .19], l: 3.9, h: 2.65, p: 1.2, couleur: 0x97804a, raies: 0x6a3a2c }], ['tapis_roule', 0.5, 1.05, { a: 0.1, l: 1.7 }], ['fil_echeveaux', 2.1, 0, { a: 0, l: 1.8, h: 2.3, n: 9 }]], [], [['tache', 0, 1, 1.3, 'poussiere', {}]]),
  ilot('le bois et le charbon', 48.6, 22.6, PI + 0.05, [avec('bois_four', -1.1, 0), avec('bois_four', 0.9, 0.05, 0.1, ['balai']), avec('sacs', 2.9, 0)],
    [['branchages', -0.2, 0.4, { n: 14, t: 1.3, y: 0.42, a: 0.1 }]], [], [['tache', -0.3, 1, 1, 'suie', {}]]),
  // Au pied de la Kasbah : la garde fait vivre tout un petit monde. Le milieu reste libre pour les cavaliers
  ilot('les fournisseurs de la garde', -127.8, 28.7, 0.04, [avec('sellerie', -1.1, 0), avec('sacs', 0.95, 0), avec('fers', -1.0, -0.1, PI), avec('fruits', 1.0, -0.1, PI, ['couffin'])],
    [['auvent_ilot', 0, 0, { a: 0, l: 4.3, p: 2.1, h: 2.5, couleur: 0x8a6a48, raies: 0x3f4a50 }], ['cuirs_pendus', 0, 0.95, { a: 0, l: 3.6, h: 2.2, n: 12 }], ['foin', 2.8, 0.2, { k: 0.6, h: 0.4 }], ['banc_rue', -2.8, 0.3, { a: -PI / 2, l: 1.3 }]], pieds(4.3, 2.1), [['tache', 0, 1.3, 1.5, 'paille', {}], ['tache', 1.6, -1.3, 1.1, 'mouille', {}]]),
  ilot('les bêtes de la garde', -149, 28.9, 0.1, [avec('ane_parti', -1, 0), avec('ane_parti', 1.1, 0.1, 0.1, ['selle', 'bride'])], [['foin', -2.6, 0, { k: 0.9, h: 0.8 }], ['pelle', -2.1, 0.7, { fourche: true, rx: -0.2 }], ['fumier', 2.7, 0, { k: 0.9, h: 0.45 }], ['piquet', 0, -0.7, {}]], [[-2.6, 0, 0.6, 0.6, 0.6]], [['tache', 0, -1, 1.8, 'paille', {}]]),
  ilot('la halte au soleil', -112.6, 28.9, -0.05, [avec('jarres_eau', -1.1, 0), avec('vannerie', 1.0, 0), avec('banc_voisins', -1.0, -0.1, PI), avec('fruits', 1.0, -0.1, PI)],
    [['auvent_ilot', 0, 0, { a: 0, l: 4.1, p: 2.2, h: 2.5, couleur: 0x9a8664, raies: 0x55663f }], ['vannerie_pendue', 0.1, 0.9, { a: 0, l: 3, h: 2.35, n: 7 }], ['tabouret', 2.7, 0.3, {}], ['cage', -2.5, 0.2, {}]], pieds(4.1, 2.2), [['tache', -1.1, 1, 1.1, 'mouille', {}]]),
  ilot('les travaux du talus', -101.5, 23.2, 0.02, [avec('travaux', -1.1, 0), avec('ballots', 1.2, 0)], [['gravats', -2.6, 0.5, { k: 0.8, h: 0.4, n: 20 }], ['brique', 2.7, 0.4, { n: 18 }], ['baquet', 0.1, 1.0, {}]], [[-2.6, 0.5, 0.5, 0.4, 0.3]], [['tache', -0.8, 1.2, 1.5, 'chaux', {}], ['pas', [[-0.8, 1.6], [2, 3], [5, 3.2]], 'chaux', { force: 0.7 }]]),
  ilot('les paniers au pied du talus', -97.2, 24.1, 0.16, [avec('vannerie', -1.1, 0), avec('huile', 0.95, 0)], [['tabouret', -0.1, 0.9, {}], ['tapis_roule', 2.2, 0.4, { a: 0.4 }], ['cage', 2.1, -0.1, {}], ['foin', -2.5, 0.4, { k: 0.6, h: 0.35 }]], [], [['tache', 0.9, 1.2, 0.8, 'graisse', {}], ['tache', -1.8, 1.4, 1.5, 'paille', {}], ['trainee', [[4, 2.4], [0, 2.8], [-5, 2.5], [-11, 3]], 0.2, 'boue_seche', {}]]),
  ilot('l’angle du rempart s’effrite', -165.6, 23.2, 0.5, [], [['eboulis', 0, 0, { k: 1.3, h: 0.5, n: 30, couleur: 0xa08a68 }], ['gravats', 0.5, 0.5, { k: 0.8, h: 0.3, n: 22 }], ['roche', 1.3, 0.8, { t: 2.6 }], ['roche', 1.8, 0.3, { t: 1.8 }], ['brique', -0.3, 1.3, { n: 10, tas: false }], ['touffe', 0.9, -0.2, { h: 0.55 }], ['herbes_sauvages', -0.6, 0.9, { n: 6 }], ['planche', 0.6, 0.6, { l: 2, rz: 0.35, y: 0.2 }], ['couffin', 1.4, 1.4, { couche: true }]], [[0, 0, 0.7, 0.7, 0.5]]),
];
