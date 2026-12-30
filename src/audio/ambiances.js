/**
 * Les lieux, les yeux fermés. Chacun a son air (vent), ses matières (nappes) et sa vie : des sons isolés,
 * tirés au hasard, à une distance, d'un côté, à leur heure. Rien ne tourne en boucle.
 */
import { creerNappe, creerVent, creerMer } from './nappes.js';

const o = (espece) => ({ espece });
/**
 * vent : { fond, corps, siffle, feuilles } · nappes : nom -> volume, suivi de l'heure (« j » jour, « n » nuit, « c » grosse chaleur)
 * vie : [son, options, attente min, max (s), volume, distance min, max (m), heures : j jour, n nuit, s aube et soir, vide toujours]
 */
export const LIEUX_VIVANTS = {
  ville: { vent: { fond: 0.12, corps: 0.05, siffle: 0.02, feuilles: 0 }, nappes: { murmure: [0.55, 'j'], grillons: [0.02, 'n'] }, vie: [['appel', 0, 9, 26, 1, 16, 45, 'j'], ['boutique', 0, 3, 11, 0.9, 5, 25, 'j'], ['oiseau', o('moineaux'), 5, 16, 0.6, 8, 30, 'j'], ['oiseau', o('pigeons'), 14, 40, 0.5, 6, 20, 'j'], ['balai', 0, 20, 60, 0.8, 8, 20, 'j'], ['ane', 0, 70, 180, 0.6, 40, 90, 'j'], ['coq', 0, 40, 120, 0.5, 40, 110, 's'], ['chien', 0, 40, 120, 0.4, 50, 130, ''], ['poules', 0, 25, 70, 0.6, 10, 25, 'j'], ['oiseau', o('martinets'), 12, 34, 0.5, 20, 60, 's'], ['oiseau', o('chouette'), 40, 110, 0.4, 40, 90, 'n']] },
  zitouna: { vent: { fond: 0.1, corps: 0.04, siffle: 0, feuilles: 0 }, nappes: { murmure: [0.12, 'j'] }, vie: [['oiseau', o('pigeons'), 5, 15, 0.8, 5, 20, 'j'], ['envol', 0, 18, 50, 0.7, 6, 20, 'j'], ['pas', { sol: 'pierre', chausse: 'nu' }, 6, 18, 0.7, 10, 25, 'j'], ['oiseau', o('martinets'), 15, 40, 0.4, 30, 60, 's']] },
  toits: { vent: { fond: 0.3, corps: 0.2, siffle: 0.12, feuilles: 0 }, nappes: { murmure: [0.14, 'j'], grillons: [0.015, 'n'] }, vie: [['etoffe', 0, 4, 13, 0.8, 5, 18, ''], ['oiseau', o('pigeons'), 9, 26, 0.7, 5, 20, 'j'], ['oiseau', o('martinets'), 5, 17, 0.8, 15, 50, 'j'], ['appel', 0, 18, 45, 0.6, 45, 90, 'j'], ['envol', 0, 20, 60, 0.8, 6, 15, 'j'], ['marteau', 0, 15, 40, 0.35, 50, 90, 'j'], ['chien', 0, 40, 110, 0.4, 60, 130, ''], ['coq', 0, 45, 120, 0.4, 50, 110, 's']] },
  faubourg: { vent: { fond: 0.28, corps: 0.18, siffle: 0.02, feuilles: 0.3 }, nappes: { grillons: [0.06, 'n'] }, vie: [['oiseau', o('moineaux'), 6, 18, 0.7, 8, 30, 'j'], ['chien', 0, 24, 70, 0.6, 60, 150, ''], ['poules', 0, 25, 70, 0.5, 25, 60, 'j'], ['sauterelle', 0, 5, 16, 0.8, 4, 15, 'j'], ['ane', 0, 60, 160, 0.5, 70, 140, 'j'], ['coq', 0, 50, 130, 0.5, 60, 150, 's'], ['oiseau', o('tourterelle'), 16, 40, 0.5, 20, 60, 'j']] },
  olivier: { vent: { fond: 0.2, corps: 0.14, siffle: 0, feuilles: 0.7 }, nappes: { cigales: [0.12, 'c'], grillons: [0.07, 'n'] }, vie: [['oiseau', o('tourterelle'), 10, 28, 0.7, 12, 50, 'j'], ['oiseau', o('moineaux'), 7, 20, 0.7, 8, 30, 'j'], ['mouche', 0, 14, 40, 0.9, 2, 5, 'j'], ['oiseau', o('chouette'), 18, 50, 0.7, 30, 80, 'n'], ['sauterelle', 0, 8, 22, 0.7, 4, 14, 'j'], ['envol', 0, 45, 120, 0.6, 10, 25, 'j'], ['chien', 0, 60, 150, 0.4, 110, 200, '']] },
  steppe: { vent: { fond: 0.42, corps: 0.34, siffle: 0.06, feuilles: 0.32 }, nappes: { grillons: [0.055, 'n'] }, vie: [['oiseau', o('alouette'), 14, 36, 0.7, 25, 70, 'j'], ['sauterelle', 0, 3, 10, 0.9, 3, 16, 'j'], ['mouche', 0, 25, 70, 0.8, 2, 5, 'j'], ['troupeau', 0, 60, 150, 0.5, 90, 170, 'j'], ['chien', 0, 70, 180, 0.4, 130, 230, ''], ['chacal', 0, 70, 200, 0.5, 130, 260, 'n'], ['oiseau', o('chouette'), 40, 100, 0.4, 50, 110, 'n']] },
  cote: { vent: { fond: 0.34, corps: 0.24, siffle: 0.03, feuilles: 0 }, mer: 0.55, nappes: {}, vie: [['oiseau', o('mouettes'), 8, 24, 0.8, 18, 70, 'j']] },
  lac: { vent: { fond: 0.22, corps: 0.14, siffle: 0, feuilles: 0.4 }, nappes: { clapotis: [0.6, ''], grillons: [0.05, 'n'] }, vie: [['oiseau', o('mouettes'), 18, 50, 0.4, 50, 120, 'j'], ['grenouille', 0, 2, 9, 0.7, 10, 40, 'n'], ['envol', 0, 25, 70, 0.8, 12, 35, 'j'], ['eau', 0, 20, 55, 0.3, 14, 40, ''], ['mouche', 0, 20, 60, 0.7, 2, 5, 'j']] },
  sebkha: { vent: { fond: 0.5, corps: 0.42, siffle: 0.2, feuilles: 0.05 }, nappes: { neige: [0.03, ''] }, vie: [['oiseau', o('mouettes'), 50, 140, 0.25, 90, 170, 'j']] },
  montagne: { vent: { fond: 0.55, corps: 0.4, siffle: 0.5, feuilles: 0.12 }, nappes: { grillons: [0.02, 'n'] }, vie: [['oiseau', o('rapace'), 25, 70, 0.6, 50, 130, 'j'], ['oiseau', o('corbeau'), 25, 70, 0.6, 30, 100, 'j'], ['gravier', 0, 30, 90, 1, 12, 35, ''], ['troupeau', 0, 80, 200, 0.4, 100, 180, 'j'], ['oiseau', o('chouette'), 40, 100, 0.5, 50, 110, 'n']] },
  dune: { vent: { fond: 0.5, corps: 0.36, siffle: 0.1, feuilles: 0.24 }, nappes: { grillons: [0.012, 'n'] }, vie: [['oiseau', o('corbeau'), 70, 180, 0.35, 90, 180, 'j'], ['chacal', 0, 60, 160, 0.5, 140, 280, 'n']] },
  oasis: { vent: { fond: 0.16, corps: 0.08, siffle: 0, feuilles: 0.9 }, nappes: { ruisseau: [0.07, ''], cigales: [0.05, 'c'], grillons: [0.07, 'n'] }, vie: [['oiseau', o('bulbul'), 5, 15, 0.7, 8, 35, 'j'], ['oiseau', o('tourterelle'), 9, 24, 0.7, 10, 40, 'j'], ['grenouille', 0, 2, 7, 0.8, 8, 35, 'n'], ['grenouille', 0, 14, 40, 0.5, 12, 35, 'j'], ['mouche', 0, 15, 45, 0.8, 2, 5, 'j'], ['ane', 0, 90, 220, 0.4, 60, 110, 'j']] },
  camp: { vent: { fond: 0.34, corps: 0.24, siffle: 0.04, feuilles: 0.1 }, nappes: { murmure: [0.05, ''], grillons: [0.04, 'n'] }, vie: [['dromadaire', 0, 20, 60, 0.7, 14, 45, ''], ['chevre', 0, 7, 22, 0.7, 12, 45, 'j'], ['etoffe', 0, 5, 15, 0.9, 5, 14, ''], ['chien', 0, 30, 90, 0.6, 25, 80, ''], ['chacal', 0, 80, 200, 0.4, 150, 260, 'n'], ['troupeau', 0, 25, 70, 0.6, 25, 70, 'j']] },
  damas: { vent: { fond: 0.4, corps: 0.22, siffle: 0.12, feuilles: 0 }, nappes: { neige: [0.16, ''], feu: [0.09, ''] }, vie: [['etoffe', 0, 7, 20, 0.6, 12, 30, ''], ['ebrouer', 0, 20, 55, 0.6, 25, 60, ''], ['chien', 0, 35, 90, 0.4, 100, 200, ''], ['cri', 0, 40, 100, 0.25, 90, 160, '']] },
  tente: { vent: { fond: 0.3, corps: 0.05, siffle: 0, feuilles: 0 }, nappes: { braises: [0.45, ''], neige: [0.1, ''] }, vie: [['etoffe', 0, 5, 15, 0.45, 9, 16, ''], ['ebrouer', 0, 40, 110, 0.35, 45, 80, ''], ['cuir', 0, 14, 40, 0.8, 4, 9, '']] },
  aucune: { vent: { fond: 0, corps: 0, siffle: 0, feuilles: 0 }, nappes: {}, vie: [] },
};
/** Allure du terrain pour la réverbération, et sol d'un pas quand rien d'autre ne le dit. */
const VIDE = LIEUX_VIVANTS.aucune;

/** @param {object} M moteur : { ac, atelier, jouer } @param {AudioNode} sortie */
export function creerAmbiances(M, sortie) {
  const { ac } = M, vent = creerVent(M, sortie), nappes = new Map(), attentes = new Map(), points = new Map(); let mer = null, lieu = 'aucune', L = VIDE, heure = 12, hauteur = 12, allure = 0, prochain = 0;
  // La rumeur de la ville a sa propre voie : elle s'éloigne et se voile quand on passe la porte
  const voile = ac.createBiquadFilter(), cote = ac.createStereoPanner(); voile.type = 'lowpass'; voile.frequency.value = 2600; voile.connect(cote).connect(sortie); let ville = 0;

  function nappe(nom) { let n = nappes.get(nom); if (!n) nappes.set(nom, n = creerNappe(M, nom, nom === 'murmure' ? voile : sortie)); return n; }
  const jour = () => Math.max(0, Math.min(1, heure < 12 ? (heure - 5.4) / 1.4 : (20 - heure) / 1.6));
  const poids = (q) => (q === 'j' ? 0.12 + 0.88 * jour() : q === 'n' ? 1 - jour() : q === 'c' ? Math.max(0, Math.min(1, (heure - 9.5) / 1.5, (18 - heure) / 1.5)) : q === 's' ? (heure > 4.8 && heure < 8.5) || (heure > 16.5 && heure < 20) ? 1 : 0 : 1);

  function doser() {
    for (const n in L.nappes) if (n !== 'murmure') nappe(n).regler(L.nappes[n][0] * poids(L.nappes[n][1]));
    const m = L.nappes.murmure, v = Math.max(m ? m[0] * poids(m[1]) : 0, ville * poids('j')); if (v > 0.004) nappe('murmure').regler(v, 0.8); else nappes.get('murmure')?.regler(0);
    for (const [n, x] of nappes) if (n !== 'murmure' && !(n in L.nappes)) x.regler(0);
    if (L.mer) (mer ||= creerMer(M, sortie)).regler(L.mer); else mer?.regler(0);
  }

  return {
    get lieu() { return lieu; }, get rafale() { return vent.rafale; }, lieux: Object.keys(LIEUX_VIVANTS),
    /** @param {string} nom lieu @param {number} h heure 0..24 */
    regler(nom, h = 12) {
      if (!LIEUX_VIVANTS[nom]) nom = 'steppe'; if (nom === lieu && Math.abs(h - heure) < 0.05) return; heure = h;
      if (nom !== lieu) { lieu = nom; L = LIEUX_VIVANTS[nom]; attentes.clear(); const m = ac.currentTime; for (const v of L.vie) attentes.set(v, m + 0.5 + Math.random() * v[3] * 0.7); }
      doser();
    },
    /**
     * Où est l'oreille : dix fois par seconde. `murs` : distance à l'enceinte (0 dedans) ; `versVille` : côté -1..1.
     */
    situer(dt, { y = 12, v = 0, murs = 1e9, versVille = 0 }) {
      hauteur = y; allure = v; vent.maj(dt, L.vent, hauteur, allure);
      const a = murs > 420 ? 0 : (murs > 0 ? 0.4 : 0) * Math.exp(-murs / 85); if (Math.abs(a - ville) > 0.002 || (!a && ville)) { ville = a; doser(); }
      voile.frequency.setTargetAtTime(murs > 0 ? 260 + 1500 * Math.exp(-murs / 90) : lieu === 'toits' ? 1100 : 2800, ac.currentTime, 0.4); cote.pan.setTargetAtTime(murs > 0 ? versVille * 0.7 : 0, ac.currentTime, 0.3);
    },
    /** Une source fixe du décor : feu, fontaine. `gain` 0 : hors de portée. */
    point(cle, nom, gain, pan) {
      let p = points.get(cle); if (!p) { if (gain < 0.004) return; const c = ac.createStereoPanner(); c.connect(sortie); points.set(cle, p = { c, n: creerNappe(M, nom, c) }); }
      p.n.regler(gain < 0.004 ? 0 : gain, 0.3); p.c.pan.setTargetAtTime(pan, ac.currentTime, 0.15);
    },
    planifier() {
      const m = ac.currentTime; for (const n of nappes.values()) n.planifier(); for (const p of points.values()) p.n.planifier(); mer?.planifier();
      for (const e of L.vie) {
        if (m < attentes.get(e)) continue; const [nom, options, a, b, volume, d1, d2, q] = e;
        if (m < prochain) { attentes.set(e, prochain + Math.random() * 2); continue; }                                                  // jamais deux bêtes à la fois : on s'écoute
        attentes.set(e, m + a + Math.pow(Math.random(), 1.3) * (b - a)); if (Math.random() > poids(q) || (hauteur > 90 && nom === 'sauterelle')) continue;
        prochain = m + 0.9 + Math.random() * 1.6; const d = d1 + Math.random() * (d2 - d1); M.jouer(nom, { ...options, volume, distance: d, pan: (Math.random() * 2 - 1) * 0.85, ambiant: true });
      }
    },
  };
}
