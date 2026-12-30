/**
 * Où l'on arrive quand on se rend à un lieu : un endroit dégagé, au bord de la piste, face à ce qu'il y a à voir.
 *   x, z : le héros ; vers : ce qu'il regarde ; Barq se range à côté.
 */
export const ARRIVEES = {
  ifriqiya: {
    tunis: { x: 3, z: 196, vers: [0, 150] }, lac: { x: 372, z: 62, vers: [620, 40] }, carthage: { x: 1052, z: -648, vers: [1150, -750] },
    sebkha: { x: -470, z: -400, vers: [-750, -520] }, oliveraie: { x: -262, z: 316, vers: [-350, 330] }, village: { x: -150, z: -556, vers: [-180, -640] },
    puits: { x: -396, z: 616, vers: [-420, 640] }, aqueduc: { x: -455, z: 765, vers: [-490, 825] }, montagne: { x: -748, z: 1208, vers: [-1000, 1550] },
    campement_armee: { x: -896, z: 712, vers: [-980, 720] }, marabout: { x: 346, z: 432, vers: [374, 459] }, nomades: { x: 572, z: 872, vers: [640, 940] },
    oasis: { x: 1098, z: 1208, vers: [1180, 1280] },
  },
  route: {
    depart: { x: 1322, z: -352, vers: [1200, -210] }, caravanserail: { x: 52, z: 6, vers: [0, 0] }, balcon: { x: -1000, z: 52, vers: [-1400, 60] },
  },
  fes: {
    fes: { x: -286, z: 16, vers: [-231, 14] }, fes_jdid: { x: -462, z: 10, vers: [-585, -10] }, colline: { x: -54, z: -388, vers: [0, 0] },
    moulins: { x: 236, z: -300, vers: [262, -322] }, borj: { x: 146, z: 384, vers: [0, 0] }, zalagh: { x: 225, z: -1290, vers: [0, 0] },
  },
};

/** Entrée dans une région quand on vient d'une autre. */
export const ENTREES = {
  ifriqiya: { defaut: { x: 3, z: 196, vers: [0, 150] } },
  route: { ifriqiya: { x: 1322, z: -352, vers: [1200, -210] }, fes: { x: -1440, z: 12, vers: [-1200, 120] }, defaut: { x: 1322, z: -352, vers: [1200, -210] } },
  // D'où que l'on vienne, Fès se découvre d'en haut : la route passe la colline, et la ville est là, dans son creux
  fes: { defaut: { x: -54, z: -388, vers: [0, 0] } },
};

/** Lieux connus dès le début. */
export const CONNUS_AU_DEPART = { ifriqiya: ['tunis'], route: ['depart'], fes: ['fes'] };

/** Ce que l'on se dit en découvrant un lieu, une seule fois. */
export const DECOUVERTES = {
  lac: 'Le lac est sur ta carte. Les flamants, eux, n’y tiennent pas en place.', carthage: 'Carthage est sur ta carte. Ce qu’il en reste.',
  sebkha: 'La sebkha est sur ta carte : un grand blanc, dessiné en blanc.', oliveraie: 'Les oliveraies sont sur ta carte.', village: 'L’Ariana est sur ta carte.',
  puits: 'Le Vieux Puits est sur ta carte. Avec une croix : on y boit.', aqueduc: 'L’aqueduc est sur ta carte. Il a fallu tourner la feuille.',
  montagne: 'Le Zaghouan est sur ta carte. Vu d’en haut, le papier paraît petit.', campement_armee: 'Le bivouac est sur ta carte.', marabout: 'Le marabout est sur ta carte.',
  nomades: 'Le camp est sur ta carte. À refaire au printemps : ils auront bougé.', oasis: 'L’oasis est sur ta carte.',
  caravanserail: 'Le caravansérail est sur ta carte.', balcon: 'D’ici, on voit déjà l’autre pays.',
  fes_jdid: 'Fès la Neuve est sur ta carte. Tout y est droit : ça fait bizarre.', colline: 'La colline est sur ta carte. Toute la ville tient dans une main.',
  moulins: 'Les moulins sont sur ta carte. On les entend avant de les voir.', borj: 'La colline du sud est sur ta carte.', zalagh: 'Le Zalagh est sur ta carte.',
};
