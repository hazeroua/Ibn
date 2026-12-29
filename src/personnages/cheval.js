// Cheval barbe : quatre allures fondues, cabrer, brouter, hennir. Origine au sol, regard vers +Z.
import { modelerEquide, MESURES } from './corps/cheval_corps.js';
import { animerQuadrupede } from './corps/quadrupede.js';
import { onduler } from './corps/maths.js';

/** Robes proposées ; toute couleur peut être remplacée par options.couleurs. */
export const ROBES = {
  barq: { robe: '#6b3a22', robeClaire: '#8f5230', crins: '#1a1110', membres: '#1f1412', nez: '#2a1a18', liste: 'eclair', balzanes: ['PG'] },
  bai: { robe: '#8a4b28', robeClaire: '#a8653a', crins: '#1f1412', membres: '#2a1a16', nez: '#33211e', liste: null },
  alezan: { robe: '#a85a2c', robeClaire: '#c47a44', crins: '#c98a4c', membres: '#a85a2c', nez: '#7a4a3a', liste: 'fine', balzanes: ['AG', 'PG', 'PD'] },
  gris: { robe: '#b9b4ac', robeClaire: '#d6d0c6', crins: '#5e5a58', membres: '#6b6664', nez: '#4a4546', liste: null },
  noir: { robe: '#2a2324', robeClaire: '#3a3030', crins: '#141011', membres: '#1a1415', nez: '#1a1415', liste: 'fine' },
  blanc: { robe: '#e6ddcc', robeClaire: '#f4ead6', crins: '#d8cdb8', membres: '#d8cdb8', nez: '#8a7a70', liste: null },
};

const cache = new Map();
/** Distance parcourue par cycle selon la vitesse : pas 1,7 m/s, trot 4, galop 9, sprint 14. */
const FOULEES = [[0, 0.9], [1.7, 1.72], [2.6, 2.1], [4, 2.62], [5.6, 3.1], [6.6, 3.5], [9, 4.3], [14, 5.75], [18, 6.6]];

/**
 * @param {{ robe?: keyof ROBES, couleurs?: object, harnache?: boolean, graine?: number, taille?: number }} options
 * @returns {{ groupe, maj(dt, { vitesse, tourne, auSol, vy }), selle, cavalier, cabrer(), brouter(oui), hennir(), regarder(p), allure, phase }}
 */
export function creerCheval(options = {}) {
  const c = { ...(ROBES[options.robe] || ROBES.barq), ...options.couleurs }, o = { harnache: options.harnache !== false };
  const graine = options.graine ?? 1, cle = JSON.stringify([c, o]);
  let g = cache.get(cle);
  if (!g) cache.set(cle, (g = modelerEquide(c, o, 1)));
  const bete = animerQuadrupede(g, MESURES, {
    foulees: FOULEES, transitions: [2.7, 6.1, 11.6], portee: 1.15, port: [-0.1, 0.06, 0.24], broute: [1.42, 0.72, -1.3], etend: 1, plein: 0.6, echelle: options.taille || 1, queue: 1,
  }, { rayon: 2.1, graine });
  const { os } = bete;
  bete.groupe.name = 'cheval:' + (options.robe || 'barq');
  bete.hauteur = 1.9;
  bete.criniere = (_, t, v, a, galop) => {
    const k = Math.min(1, v / 9), bat = galop * 0.22 * Math.sin(a - 1.2);
    os.crin1.rotation.set(0.1 * onduler(t * 1.4, 1) + bat, 0, -k * 0.5 + 0.09 * onduler(t * 1.9, 2) - Math.abs(bat)); os.crin2.rotation.set(0.12 * onduler(t * 1.5, 3) + bat, 0, -k * 0.6 + 0.11 * onduler(t * 2.1, 4) - Math.abs(bat));
    os.toupet.rotation.x = -k * 0.5 + 0.1 * onduler(t * 2, 5);
    // Rênes : dans les mains du cavalier s'il y en a un, sinon posées sur le pommeau.
    const tenues = bete.cavalier.tenu > 0;
    if (tenues) bete.cavalier.tenu--;
    os.renes.position.y += ((tenues ? 1.685 : 1.58) - MESURES.dos[0] - os.renes.position.y) * 0.1; os.renes.position.z += ((tenues ? 0.29 : 0.2) - MESURES.dos[1] - os.renes.position.z) * 0.1;
  };
  bete.maj(0.0001, {});
  return bete;
}
