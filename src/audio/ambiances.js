/**
 * Le lit d'ambiance de chaque lieu, fondu de l'un à l'autre. Rien n'est tiré au hasard : le lit suit l'endroit et l'heure,
 * et la foule proche suit les gens qui sont vraiment là.
 *   lit -> [volume, heures]     j : le jour · m : le matin · n : la nuit · vide : toujours
 */
export const LIEUX = {
  ruelle: { rue: [0.5, 'j'], foule_loin: [0.2, 'j'], oiseaux: [0.15, 'm'], vent: [0.12, ''], grillons: [0.12, 'n'] },
  place: { foule_loin: [0.55, 'j'], oiseaux: [0.2, 'm'], vent: [0.15, ''], grillons: [0.12, 'n'] },
  souk: { foule_loin: [0.4, 'j'], vent: [0.08, ''], grillons: [0.08, 'n'] },
  toits: { vent: [0.4, ''], foule_loin: [0.25, 'j'], oiseaux: [0.3, 'm'], grillons: [0.14, 'n'] },
  campagne: { vent: [0.35, ''], oiseaux: [0.5, 'm'], grillons: [0.45, 'n'] },
  desert: { vent: [0.6, ''], grillons: [0.1, 'n'] },
  eau: { vent: [0.3, ''], oiseaux: [0.2, 'm'], grillons: [0.25, 'n'] },
  damas: { vent: [0.5, ''] }, tente: { feu: [0.35, ''], vent: [0.12, ''] }, aucune: {},
};
const LITS = ['rue', 'foule_loin', 'vent', 'oiseaux', 'grillons', 'feu'];
/** Biome, ou nom donné par le récit -> lieu. */
const LIEU_DE = { ville: 'ruelle', olivier: 'campagne', steppe: 'campagne', montagne: 'desert', dune: 'desert', sebkha: 'desert', cote: 'eau', lac: 'eau', oasis: 'campagne', camp: 'campagne' };
export const lieuDe = (nom) => (LIEUX[nom] ? nom : LIEU_DE[nom] ?? 'campagne');

const rampe = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
/** Poids d'une plage à une heure donnée : jamais d'un coup. */
export function poids(q, h) {
  if (q === 'j') return Math.min(rampe(h, 5.6, 8), 1 - rampe(h, 18, 20.5)); if (q === 'm') return Math.min(rampe(h, 4.8, 5.8), 1 - 0.8 * rampe(h, 9.5, 12), 1 - rampe(h, 18, 19.5));
  if (q === 'n') return h < 12 ? 1 - rampe(h, 4.4, 5.8) : rampe(h, 18.6, 20.2); return 1;
}

/** @param {{tenir:Function}} M moteur */
export function creerAmbiances(M) {
  return {
    /** Une fois par demi-seconde. `presse` : 0 à 1, les gens autour du joueur. */
    maj(lieu, heure, presse = 0) {
      const L = LIEUX[lieu] ?? LIEUX.aucune;
      for (const n of LITS) { const e = L[n]; M.tenir('lit_' + n, n, e ? e[0] * poids(e[1], heure) * (n === 'foule_loin' ? 1 - 0.6 * presse : 1) : 0, 0, 1.4); }
      M.tenir('lit_presse', 'foule_proche', L.foule_loin ? 0.6 * presse : 0, 0, 1);
    },
  };
}
