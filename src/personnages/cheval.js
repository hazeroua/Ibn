// Cheval barbe : quatre allures fondues, cabrer, brouter, hennir. Origine au sol, regard vers +Z.
import { modelerEquide, MESURES } from './corps/cheval_corps.js';
import { animerQuadrupede } from './corps/quadrupede.js';
import { lireDetail, munirDetail } from './corps/batisseur.js';
import { onduler } from './corps/maths.js';

/** Robes proposées ; toute couleur peut être remplacée par options.couleurs. */
export const ROBES = {
  barq: { robe: '#4e3020', robeClaire: '#6b452c', crins: '#1a1110', membres: '#1f1412', nez: '#2a1a18', liste: 'eclair', balzanes: ['PG'] },
  bai: { robe: '#643c25', robeClaire: '#7d5436', crins: '#1f1412', membres: '#2a1a16', nez: '#33211e', liste: null },
  alezan: { robe: '#7a4c2c', robeClaire: '#94663f', crins: '#94704a', membres: '#7a4c2c', nez: '#7a4a3a', liste: 'fine', balzanes: ['AG', 'PG', 'PD'] },
  gris: { robe: '#8f8a82', robeClaire: '#bdb6aa', crins: '#5e5a58', membres: '#57524f', nez: '#3e3a3b', liste: null, pommele: true },
  // Noir roussi par le soleil : les flancs virent au brun
  noir: { robe: '#3b3331', robeClaire: '#533c2f', crins: '#2a2322', membres: '#2f292a', nez: '#2a2425', liste: 'fine' },
  isabelle: { robe: '#a0805a', robeClaire: '#bfa27a', crins: '#1f1613', membres: '#2c211b', nez: '#33261f', liste: null },
  blanc: { robe: '#c4baa6', robeClaire: '#d2c8b4', crins: '#b3a88f', membres: '#b3a88f', nez: '#8a7a70', liste: null },
};

const cache = new Map();
/** Distance parcourue par cycle selon la vitesse : pas 1,7 m/s, trot 4, galop 9, sprint 14. */
const FOULEES = [[0, 0.9], [1.7, 1.72], [2.6, 2.1], [4, 2.62], [5.6, 3.1], [6.6, 3.5], [9, 4.3], [14, 5.75], [18, 6.6]];

/**
 * @param {{ robe?: keyof ROBES, couleurs?: object, harnache?: boolean, graine?: number, taille?: number, detail?: 0|1|2 }} options
 * @returns {{ groupe, maj(dt, { vitesse, tourne, auSol, vy }), selle, cavalier, cabrer(), brouter(oui), hennir(), regarder(p), allure, phase, reglerDetail(n) }}
 * reglerDetail : 2 (proche), 1 (moyen), 0 (foule).
 */
export function creerCheval(options = {}) {
  const c = { ...(ROBES[options.robe] || ROBES.barq), ...options.couleurs }, o = { harnache: options.harnache !== false };
  const graine = options.graine ?? 1, cle = JSON.stringify([c, o]), detail = lireDetail(options);
  const fabriquer = (n) => { let g = cache.get(cle + n); if (!g) cache.set(cle + n, (g = modelerEquide(c, o, 1, n))); return g; };
  const bete = animerQuadrupede(fabriquer(detail), MESURES, {
    foulees: FOULEES, transitions: [2.7, 6.1, 11.6], portee: 1.15, port: [-0.1, 0.06, 0.24], broute: [1.42, 0.72, -1.3], etend: 1, plein: 0.6, echelle: options.taille || 1, queue: 1, traine: 1.3,
  }, { rayon: 2.1, graine });
  const { os } = bete;
  munirDetail(bete, fabriquer, detail);
  bete.groupe.name = 'cheval:' + (options.robe || 'barq');
  bete.hauteur = 1.9; if (!options.nom) bete.detailProche = 12; // celui du joueur, qui a un nom, ne partage pas les trois places
  bete.criniere = (_, t, v, a, galop) => {
    const k = Math.min(1, v / 9), bat = galop * 0.22 * Math.sin(a - 1.2);
    // Le vent de la course couche les crins vers l'arrière, au-dessus de la crête ; chaque foulée les soulève.
    const plein = !bete.maille.geometry.userData.crins, vole = k * k * (plein ? 0.14 : 1.05); // la nappe pleine, de loin, reste contre l’encolure
    os.crin1.rotation.set(0.05 * onduler(t * 1.4, 1) + vole + bat * (plein ? 0.3 : 1.3) + 0.1 * k * onduler(t * 7, 1), 0, -k * 0.3 + 0.04 * onduler(t * 1.9, 2)); os.crin2.rotation.set(0.05 * onduler(t * 1.5, 3) + vole * 1.1 + bat * (plein ? 0.3 : 1.5) + 0.12 * k * onduler(t * 8, 3), 0, -k * 0.35 + 0.05 * onduler(t * 2.1, 4));
    os.toupet.rotation.x = -k * 0.5 + 0.1 * onduler(t * 2, 5);
    // Rênes : dans les mains du cavalier s'il y en a un, sinon posées sur le pommeau.
    const tenues = bete.cavalier.tenu > 0;
    if (tenues) bete.cavalier.tenu--;
    os.renes.position.y += ((tenues ? 1.685 : 1.58) - MESURES.dos[0] - os.renes.position.y) * 0.1; os.renes.position.z += ((tenues ? 0.29 : 0.2) - MESURES.dos[1] - os.renes.position.z) * 0.1;
  };
  bete.maj(0.0001, {});
  return bete;
}
