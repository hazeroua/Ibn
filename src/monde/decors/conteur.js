/**
 * Autour de l'estrade du conteur : de quoi asseoir, percher et tenir debout trente badauds, et une allée libre jusqu'à lui. Statut [P].
 *
 *   CONTEUR   quatre scènes à donner à creerDecors (coordonnées du monde)
 *   BADAUDS   trente places { x, z, y: hauteur au-dessus du sol, angle, pose: 'terre' | 'assis' | 'perche' | 'debout' }, tournées vers le conteur,
 *             des plus proches aux plus lointaines ; aucune ne tombe sur un auditeur de RÉCIT, ni dans l'allée
 * Repère des scènes : le conteur est à l'origine, le public vers -z.
 */
const X = 38, Z = 8.5, PI = Math.PI, U = [0.25, 0, 0];
/** Point à r mètres du conteur, à `d` degrés du milieu du public (négatif : vers l'ouest) ; f : la direction qui le regarde. */
const en = (d, r) => { const t = (d * PI) / 180, x = r * Math.sin(t), z = -r * Math.cos(t); return { x, z, f: Math.atan2(-x, -z) }; };
const pose = (nom, d, r, o = {}, tour = 0) => { const p = en(d, r); return [nom, p.x, p.z, { a: p.f + tour, ...o }]; };
const banc = (d, r, l) => pose('banc_rue', d, r + 0.2, { l }), dur = (d, r, dx, dz, h, tour = 0) => { const p = en(d, r); return [p.x, p.z, dx, dz, h, p.f + tour]; };
/** Une caisse posée à x mètres sur le côté, devant ou derrière un point. */
const pres = (nom, d, r, u, v, o = {}) => { const p = en(d, r), c = Math.cos(p.f), s = Math.sin(p.f); return [nom, p.x + u * c + v * s, p.z - u * s + v * c, { a: p.f + 0.06, ...o }]; };
const durPres = (d, r, u, v, dx, dz, h) => { const p = en(d, r), c = Math.cos(p.f), s = Math.sin(p.f); return [p.x + u * c + v * s, p.z - u * s + v * c, dx, dz, h, p.f]; };
const scene = (nom, objets, solides = [], traces = []) => ({ nom, x: X, z: Z, a: 0, sale: U, portee: 1.3, objets, solides, traces });

export const CONTEUR = [
  scene('les caisses du potier, montées en gradins', [
    banc(-43, 7.2, 1.7), banc(-24, 8.9, 1.6),
    pres('caisse', -69, 6.4, -0.36, 0, { t: 1.2, couvercle: true }), pres('caisse', -69, 6.4, 0.38, 0.02, { t: 1.2, couvercle: true }), pres('caisse', -69, 6.4, -0.32, -0.62, { t: 1.2, couvercle: true }), pres('caisse', -69, 6.4, -0.32, -0.62, { t: 1.15, couvercle: true, y: 0.42 }), pres('ballot', -69, 6.4, 0.55, -0.7, { l: 0.85, h: 0.55 }),
    pose('tabouret', -54, 5.6), pose('billot', -34, 6.7, { t: 1.15, hache: false }), pose('couffin', -50, 6.4, { rx: PI, y: 0.3, k: 0.27, h: 0.3 }), pose('coussin', -43, 7.0, { y: 0.44 }), pose('natte', -58, 4.5, { l: 1.9, p: 1.2 }), pose('ecuelle', -52, 4.4, { plein: 'noix' }), pose('babouches', -63, 5.3), pose('babouches', -48, 5.2, {}, 1), pose('cruche_haute', -47, 6.5),
  ], [dur(-43, 7.2, 0.8, 0.18, 0.42), dur(-24, 8.9, 0.75, 0.18, 0.42), durPres(-69, 6.4, 0, 0, 0.72, 0.3, 0.42), durPres(-69, 6.4, -0.32, -0.62, 0.36, 0.3, 0.84), durPres(-69, 6.4, 0.55, -0.7, 0.42, 0.26, 0.55)], [['tache', -4.4, -4.2, 1.6, 'poussiere', {}]]),
  scene('la charrette d’où l’on voit tout', [
    banc(21, 7.4, 1.6), banc(47, 7.2, 1.5), pose('charrette', 71, 6.1, { brisee: false }, PI), pres('ballot', 71, 6.1, 0, -0.6, { y: 0.66, l: 0.95, h: 0.42 }), pres('corde_lovee', 71, 6.1, 0.3, 0.1, { y: 0.67 }), pres('caisse', 71, 6.1, 0.1, 1.25, { t: 1.0, couvercle: true }),
    pres('ballot', 29, 9, -0.45, 0, { l: 0.95, h: 0.5 }), pres('ballot', 29, 9, 0.5, 0.02, { l: 0.9, h: 0.5 }), pres('ballot', 29, 9, 0.4, -0.5, { l: 0.9, h: 0.5 }), pres('ballot', 29, 9, 0.42, -0.5, { l: 0.9, h: 0.5, y: 0.48 }), pres('ballot', 29, 9, -0.4, -0.5, { l: 0.9, h: 0.52 }),
    pose('tabouret', 33, 5.9), pose('tabouret', 58, 6.0), pose('corbeille', 27, 6.2, { rx: PI, y: 0.32, t: 1.6 }), pose('natte', 62, 4.4, { l: 1.8, p: 1.1 }), pose('coussin', 58, 4.5), pose('ecuelle', 52, 4.5, { plein: 'dattes' }), pose('babouches', 66, 5.2), pose('corde_lovee', 82, 6.6),
  ], [dur(21, 7.4, 0.75, 0.18, 0.42), dur(47, 7.2, 0.7, 0.18, 0.42), dur(71, 6.1, 0.66, 0.98, 0.68), durPres(71, 6.1, 0.1, 1.25, 0.3, 0.26, 0.36), durPres(29, 9, 0, 0, 0.92, 0.26, 0.5), durPres(29, 9, 0.4, -0.5, 0.45, 0.26, 0.98), durPres(29, 9, -0.45, -0.5, 0.45, 0.26, 0.5)], [['tache', 5.6, -2, 1.6, 'paille', {}], ...[0, 1.05].map((e) => ['trainee', [[7.2 + e * 0.6, -2.2 + e * 0.8], [10 + e * 0.75, -4.6 + e * 0.6], [12 + e, -8 + e * 0.2]], 0.11, 'boue_seche', { force: 0.38 }])]),
  // Ce que le conteur traîne avec lui, et les tonneaux où grimpent les enfants
  scene('le coffre du conteur', [
    ['coffre', 3.3, 3.3, { a: -0.5, ouvert: true, l: 0.95 }], ['tissu_jete', 3.0, 2.8, { l: 0.8, p: 0.6 }], ['tissu_jete', 3.4, 3.25, { l: 0.6, p: 0.5, y: 0.34, soie: true }], ['tapis_roule', 3.6, 4.2, { a: 0.3, l: 1.6 }], ['tonneau', 3.7, 1.0, {}], ['tonneau', 4.35, 1.35, { t: 0.9 }], ['caisse', 3.35, 0.35, { t: 0.95, a: 0.4, couvercle: true }], ['tonneau', -3.5, 1.4, { t: 0.95 }], ['caisse', -3.3, 0.7, { t: 1, a: -0.3, couvercle: true }],
    ['perche', -3.1, 2.4, { h: 3.6 }], ['lanterne', -3.1, 2.5, { a: 0, h: 2, long: 0.5, t: 0.26 }], ['bouclier', -3.7, 2.6, { rx: 1.3, y: 0.33, a: -1.2 }], ['lance', -3.6, 2.9, { rx: -0.12, a: 0 }], ['couffin', 1.9, 1.35, { k: 0.2, h: 0.14 }], ['monnaies', 1.9, 1.35, { y: 0.06, n: 14, k: 0.09, h: 0.02 }],
  ], [[3.7, 1.0, 0.24, 0.24, 0.78], [4.35, 1.35, 0.22, 0.22, 0.7], [-3.5, 1.4, 0.24, 0.24, 0.74], [3.35, 0.35, 0.28, 0.22, 0.36, 0.4], [-3.3, 0.7, 0.28, 0.22, 0.38, -0.3], [3.3, 3.3, 0.5, 0.28, 0.45, -0.5]]),
  // Entre les nattes : ce que trente personnes mangent, perdent et laissent sous elles
  { ...scene('sous les pieds du public', [
    ['brins', -2, -4, { k: 2.2, n: 130 }], ['brins', 2.4, -4.6, { k: 2, n: 110 }], ['fruits', -1.6, -5.2, { quoi: 'grenade', n: 2, k: 0.2 }], ['fruits', 2.6, -3.4, { quoi: 'citron', n: 2, k: 0.2 }], ['tissu_jete', -3.4, -6.2, { l: 0.35, p: 0.25, h: 0.04 }], ['cheval_de_bois', 1.1, -3.1, { t: 1.1 }], ['cailloux', -0.9, -2.5, { n: 7, k: 0.4, t: 0.4 }], ['tambour', -1.5, -2.7, { k: 0.15 }], ['ecuelle', 0.6, -5.6, { plein: 'pois' }], ['corbeille', 2.0, -5.3, { t: 1.1 }], ['cruche_haute', 1.5, -6.3, {}], ['tabouret', -2.7, -7.7, {}], ['tabouret', 1.9, -8.2, {}], ['babouches', 0.4, -4.4, { seule: true }], ['crottin', 4.6, -8.6, {}],
  ], [], [['tache', 0, -4.5, 2.6, 'poussiere', {}], ['tache', 1.5, -6.1, 0.5, 'mouille', {}]]), ombre: false },
];

const place = (d, r, pose, y = 0, u = 0, v = 0) => { const p = en(d, r), c = Math.cos(p.f), s = Math.sin(p.f), x = p.x + u * c + v * s, z = p.z - u * s + v * c; return { x: X + x, z: Z + z, y, angle: Math.atan2(-x, -z), pose }; };
export const BADAUDS = [
  // Par terre, sur les nattes : les enfants devant
  place(-62, 4.3, 'terre'), place(-51, 4.6, 'terre'), place(66, 4.2, 'terre'), place(55, 4.6, 'terre'), place(16, 2.9, 'terre'), place(-30, 2.2, 'terre'),
  // Sur ce qui traîne : tabourets, souche, paniers retournés, tonneaux
  place(-54, 5.6, 'assis', 0.4), place(-34, 6.7, 'assis', 0.4), place(33, 5.9, 'assis', 0.4), place(58, 6.0, 'assis', 0.4), place(27, 6.2, 'assis', 0.32),
  // Sur les bancs, deux par deux
  place(-43, 7.2, 'assis', 0.42, -0.4), place(-43, 7.2, 'assis', 0.42, 0.42), place(47, 7.2, 'assis', 0.42, -0.36), place(47, 7.2, 'assis', 0.42, 0.38), place(21, 7.4, 'assis', 0.42, -0.4), place(21, 7.4, 'assis', 0.42, 0.4), place(-24, 8.9, 'assis', 0.42, 0),
  // Perchés : caisses, charrette, ballots
  place(-69, 6.4, 'perche', 0.84, -0.32, -0.62), place(-69, 6.4, 'perche', 0.42, 0.36, 0), place(71, 6.1, 'perche', 0.68, 0, 0.55), place(29, 9, 'perche', 0.98, 0.4, -0.5), place(29, 9, 'perche', 0.5, -0.45, 0),
  // Debout derrière, serrés sans se cacher
  place(-56, 7.5, 'debout'), place(-34, 8.4, 'debout'), place(-14, 7.6, 'debout'), place(4, 7.9, 'debout'), place(12, 8.9, 'debout'), place(36, 7.7, 'debout'), place(58, 7.6, 'debout'),
];
