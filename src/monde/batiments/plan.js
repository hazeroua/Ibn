// Plan de Tunis : rues, emprises des monuments, parcours des toits, ancres. Coordonnées monde, sol à y = 12.
export const SOL = 12;

/** Rues : { l: largeur, p: points }. Les premières sont cavalières (5 m), les autres sont des ruelles. */
export const RUES = [
  { nom: 'rue de la Mer', l: 5.4, p: [[172, 0], [150, 0], [128, -5], [104, 2], [80, -2.5], [52, 0]] },
  { nom: 'rue de Bab Jedid', l: 5.2, p: [[30, 86], [26, 101], [9, 116], [3, 131], [0, 152]] },
  { nom: 'rue de Bab Souika', l: 5.2, p: [[0, -152], [0, -130], [10, -113], [4, -92], [16, -70], [22, -50], [30, -26]] },
  { nom: 'montée de la Kasbah', l: 5, p: [[-49, -8], [-64, -12], [-80, -6], [-97, -8]] },
  // Chemin intérieur au pied du rempart
  { nom: 'chemin de ronde', l: 4.4, p: [[165.6, 0], [165.6, -145.6], [-165.6, -145.6], [-165.6, -66]] },
  { nom: 'chemin de ronde', l: 4.4, p: [[165.6, 0], [165.6, 145.6], [-165.6, 145.6], [-165.6, 26], [-94, 25]] },
  // Autour de la Zitouna
  { nom: 'rue des Libraires', l: 4.2, p: [[16, 25.2], [-20, 25], [-49, 25]] },
  { nom: 'rue des Notaires', l: 4.2, p: [[16, -33.2], [-20, -33], [-49, -33]] },
  { nom: 'rue du Minaret', l: 4, p: [[-49, 26], [-49, -34]] },
  { nom: 'rue du Vizir', l: 4, p: [[-49, 25], [-70, 32], [-93, 27], [-94, 25]] },
  { nom: 'rue du Vizir', l: 3.8, p: [[-93, 27], [-118, 34], [-142, 30], [-165, 40]] },
  { nom: 'rue des Teinturiers', l: 3.8, p: [[-49, -33], [-60, -51], [-84, -66], [-112, -70], [-140, -67], [-165, -72]] },
  { nom: 'pied de la Kasbah', l: 4, p: [[-91, -62], [-91, 26]] },
  // Quartier nord-est
  { nom: 'rue des Potiers', l: 3.6, p: [[54, -26], [77, -31], [98, -25], [122, -36], [165, -31]] },
  { nom: 'rue Haute', l: 3.4, p: [[77, -31], [72, -53], [85, -77], [78, -103], [86, -145]] },
  { nom: 'ruelle du Four', l: 3.2, p: [[122, -36], [115, -64], [129, -91], [119, -117], [127, -145]] },
  { nom: 'ruelle des Aveugles', l: 3.2, p: [[16, -70], [44, -62], [72, -53]] },
  { nom: 'ruelle du Puits', l: 3, p: [[85, -77], [108, -84], [129, -91], [165, -86]] },
  { nom: 'ruelle du Jasmin', l: 3.2, p: [[10, -113], [45, -107], [78, -103]] },
  { nom: 'impasse des Juges', l: 3, p: [[44, -62], [48, -84]] },
  // Quartier sud-est
  { nom: 'rue des Andalous', l: 3.6, p: [[104, 2], [99, 26], [108, 50], [97, 77], [105, 104], [97, 145]] },
  { nom: 'rue de la Maison', l: 4, p: [[33, 46], [54, 46], [80, 46.4], [108, 50]] },
  { nom: 'ruelle du Citronnier', l: 3.4, p: [[108, 50], [135, 43], [165, 50]] },
  { nom: 'ruelle des Selliers', l: 3.2, p: [[33, 82], [70, 83], [97, 77]] },
  { nom: 'ruelle du Bain', l: 3.2, p: [[26, 101], [64, 110], [105, 104], [132, 97], [165, 103]] },
  { nom: 'impasse du Sel', l: 3, p: [[64, 110], [60, 130]] },
  // Quartier nord-ouest
  { nom: 'rue des Tanneurs', l: 3.4, p: [[-60, -51], [-51, -76], [-63, -100], [-54, -122], [-59, -145]] },
  { nom: 'ruelle des Palmes', l: 3.2, p: [[-51, -76], [-24, -85], [4, -92]] },
  { nom: 'ruelle des Forgerons', l: 3.2, p: [[-63, -100], [-92, -96], [-118, -107], [-165, -100]] },
  { nom: 'ruelle du Figuier', l: 3, p: [[-92, -96], [-97, -119], [-90, -145]] },
  { nom: 'ruelle des Nattes', l: 3.2, p: [[-54, -122], [-27, -115], [10, -113]] },
  { nom: 'ruelle du Miroir', l: 3, p: [[-24, -85], [-16, -58], [-20, -33]] },
  // Quartier sud-ouest, sous le parcours des toits (les ruelles étroites en x sont celles que l'on saute)
  { nom: 'ruelle du Savon', l: 3.2, p: [[28, 38], [4, 40], [-5.8, 38], [-36, 34], [-49, 26]] },
  { nom: 'premier saut', l: 2.4, p: [[-5.8, 38], [-5.8, 98]] },
  { nom: 'deuxième saut', l: 2.7, p: [[-35.85, 34], [-35.85, 99]] },
  { nom: 'troisième saut', l: 3, p: [[-65.9, 31], [-65.9, 96]] },
  { nom: 'ruelle des Planches', l: 4, p: [[-35.85, 56], [-65.9, 56]] },
  { nom: 'ruelle de la Laine', l: 3.4, p: [[26, 101], [-5.8, 98], [-35.85, 99], [-65.9, 96], [-100, 99], [-131, 90], [-165, 97]] },
  { nom: 'ruelle du Santal', l: 3.2, p: [[-35.85, 99], [-41, 122], [-38, 145]] },
  { nom: 'ruelle des Cages', l: 3.2, p: [[-100, 99], [-96, 121], [-100, 145]] },
  { nom: 'ruelle du Couchant', l: 3.2, p: [[-118, 34], [-111, 61], [-100, 99]] },
  { nom: 'impasse de l’Escalier', l: 3.4, p: [[28, 70], [13.6, 70]] },
];

/** Emprises réservées aux monuments : [x min, x max, z min, z max]. */
export const EMPRISES = {
  zitouna: [-46.5, 14, -30.5, 22.5],
  place: [14, 56.1, -28, 24.2],
  kasbah: [-168, -93.5, -62, 22],
  souk: [22.8, 37.2, 24, 88],
  maison: [57, 77, 48.4, 68],
  madrasa: [56, 77, -23, -5.6],
  funduq: [56, 82, 5, 27],
  boutique: [36, 44.5, -37, -28],
};

/** Bab : centre de l'arche, angle vers l'extérieur. Ouverture de 5 m. */
export const PORTES = {
  bab_bhar: { x: 170, z: 0, angle: Math.PI / 2, nom: 'Bab el-Bhar' },
  bab_jedid: { x: 0, z: 150, angle: 0, nom: 'Bab Jedid' },
  bab_souika: { x: 0, z: -150, angle: Math.PI, nom: 'Bab Souika' },
};

/** Terrasses du parcours : emprise [x0, x1, z0, z1] et hauteur h au-dessus du sol. */
export const TERRASSES = [
  { id: 't1', r: [-4.6, 12.4, 61, 75], h: 4.2 },
  { id: 't2', r: [-19, -7, 60, 73], h: 4.5 },
  { id: 't3', r: [-28, -19, 58, 70], h: 5.4 },
  { id: 't4', r: [-34.5, -28, 60, 72], h: 6.2 },
  { id: 't5', r: [-49, -37.2, 58, 70], h: 5.9 },
  { id: 't6', r: [-52, -38, 41.5, 54], h: 6.8 },
  { id: 't7', r: [-64.4, -52, 40, 54], h: 7.7 },
  { id: 't8', r: [-64.4, -52, 58, 72], h: 8.4 },
  { id: 't9', r: [-64.4, -48, 72, 84], h: 9.3 },
  { id: 't10', r: [-79, -67.4, 71, 87], h: 9.0 },
  { id: 't11', r: [-94, -79, 68, 87], h: 12.6 },
];
/** Bâtisse haute entre T5 et T8 : elle empêche de couper au court. */
export const PIGEONNIER = [-52, -49, 58, 72];

const P = (x, z, h, saut = false, nom = '') => ({ x, y: SOL + h, z, angle: 0, saut, nom });
/** Points de passage du parcours, dans l'ordre. `saut` : l'élan se prend ici, vers le point suivant. */
export const PARCOURS = [
  P(20.6, 70.9, 0, false, 'pied de l’escalier'),
  P(11, 71, 4.2, false, 'première terrasse'),
  P(-3.9, 66.5, 4.2, true, 'premier saut'),
  P(-8.6, 66.5, 4.5, false, 'terrasse au linge'),
  P(-20.6, 64, 5.4, false, 'muret'),
  P(-29.6, 66, 6.2, false, 'terrasse aux jarres'),
  P(-33.8, 65, 6.2, true, 'deuxième saut'),
  P(-39, 65, 5.9, false, 'sous l’auvent'),
  P(-45, 59, 5.9, false, 'planche'),
  P(-45, 52.6, 6.8, false, 'terrasse aux figues sèches'),
  P(-53.6, 48, 7.7, false, 'muret'),
  P(-58, 52.8, 7.7, false, 'seconde planche'),
  P(-58, 59.6, 8.4, false, 'terrasse du tisserand'),
  P(-58, 73.6, 9.3, false, 'muret'),
  P(-63.6, 78, 9.3, true, 'troisième saut'),
  P(-69, 78, 9.0, false, 'terrasse des pigeons'),
  P(-78.2, 85.8, 9.0, false, 'dernier escalier'),
  P(-78.2, 78.7, 12.6, false, 'haut de l’escalier'),
  P(-81, 78.5, 12.6, false, 'toit du serment'),
];
for (let i = 0; i < PARCOURS.length; i++) {
  const a = PARCOURS[Math.min(i, PARCOURS.length - 2)], b = PARCOURS[Math.min(i + 1, PARCOURS.length - 1)];
  PARCOURS[i].angle = Math.atan2(b.x - a.x, b.z - a.z);
}

const A = (x, z, angle = 0, h = 0) => ({ x, y: SOL + h, z, angle });
/** Escalier du rempart ouest : il monte vers le nord contre le mur, au bout du chemin de ronde. */
export const REMPART = { hauteur: 8, epaisseur: 4.4, escalierOuest: { z0: 72, z1: 60 } };

/** Points exacts et accessibles, pour le récit et les passants. L'angle suit la convention : 0 regarde vers +Z. */
export const ANCRES = {
  maison_terrasse: A(70.5, 64.6, Math.PI, 4.4),
  maison_porte: A(67, 46.6, Math.PI),
  etal_figues: A(28.1, 66, -Math.PI / 2),
  hamdan: A(25.2, 66, Math.PI / 2),
  escalier_toits: A(20.6, 70.9, -Math.PI / 2),
  parcours: PARCOURS,
  toit_serment: A(-91.6, 77.5, -Math.PI / 2, 12.6),
  zitouna_place: A(33, -4, -Math.PI / 2),
  conteur: A(38, 8.5, Math.PI),
  abili: A(52.6, -14.5, -Math.PI / 2),
  barq_attache: A(46.5, -24.5, Math.PI / 2),
  bab_jedid: A(0, 158, 0),
  bab_bhar: A(178, 0, Math.PI / 2),
  bab_souika: A(0, -158, Math.PI),
  rempart_ouest: A(-170.7, 50, -Math.PI / 2, 8),
  rempart_escalier: A(-166.9, 73.4, Math.PI),
  kasbah_porte: A(-89.5, -8, -Math.PI / 2),
  madrasa: A(66.5, -14.3, -Math.PI / 2),
  funduq: A(68, 16, -Math.PI / 2),
  bibliotheque: A(73.2, 53.4, Math.PI / 2),
  souk_centre: A(30, 50, 0),
  porteur_eau: A(22.5, 14, Math.PI / 2),
  marchande_epices: A(35.2, 34, -Math.PI / 2),
  enfant_chat: A(-49, 14, Math.PI),
  rues: [],
};

/** Longues boucles pour les rondes des passants : les rues elles-mêmes, dans l'ordre, échantillonnées. */
ANCRES.rues = [
  ...RUES.filter(r => !/saut|Planches|Escalier|chemin|pied de la Kasbah/.test(r.nom)).map(r => r.p.filter(([x, z]) => Math.abs(x) < 164 && Math.abs(z) < 146)),
  [[30, 26], [30, 44], [30, 66], [30, 86]], [[-91, -62], [-91, 12], [-90.2, 17], [-90.2, 28]], // le second, au pied de la Kasbah, passe au large de la tour
  [[17, 18], [43.6, 18.5], [43.6, 2], [41, -19], [26, -18], [17.5, -4]],
].filter(p => p.length > 1).map(p => p.map(([x, z]) => ({ x, y: SOL, z })));

/** Distance signée au bord de la rue la plus proche (négative dans la rue), avec l'angle de cette rue. */
export function distanceRue(x, z) {
  let min = 1e9, angle = 0;
  for (const r of RUES) for (let i = 0; i < r.p.length - 1; i++) {
    const [ax, az] = r.p[i], [bx, bz] = r.p[i + 1], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - ax - t * dx, z - az - t * dz) - r.l / 2;
    if (d < min) { min = d; angle = Math.atan2(dx, dz); }
  }
  return { d: min, angle };
}
export const dansRect = (x, z, q, m = 0) => x > q[0] - m && x < q[1] + m && z > q[2] - m && z < q[3] + m;
