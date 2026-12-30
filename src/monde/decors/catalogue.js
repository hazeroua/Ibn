/** Tous les objets, par nom. Un modèle scannné du même nom prend la place de l'objet fabriqué quand il existe. */
import * as etoffe from './objets_etoffe.js';
import * as camp from './objets_camp.js';
import * as ville from './objets_ville.js';
import * as tresor from './objets_tresor.js';
import * as dehors from './objets_dehors.js';
import * as faubourg from './objets_faubourg.js';
import * as tas from './objets_tas.js';
import * as rue from './objets_rue.js';
import * as bivouac from './objets_bivouac.js';
import * as piste from './objets_piste.js';
import * as campagne from './objets_campagne.js';
import * as temps from './objets_temps.js';

const { simple } = ville, garder = (mod, sauf) => Object.fromEntries(Object.entries(mod).filter(([k, v]) => typeof v === 'function' && !sauf.includes(k)));
export const OBJETS = {
  ...garder(etoffe, ['lin', 'lignes']), ...garder(camp, []), ...garder(tresor, []), ...garder(dehors, []), ...garder(faubourg, []), ...garder(tas, []), ...garder(rue, []), ...garder(bivouac, []), ...garder(piste, []), ...garder(campagne, ['fil']), ...garder(temps, []), ...garder(ville, ['simple']),
  // Modèles scannés posés tels quels, assombris : les cuivres neufs n'existent pas dans un camp
  marmite: simple('marmite', { clair: 0.6 }), bassine: simple('bassine', { clair: 0.62 }), coupe: (A) => simple(A.parmi(['coupe_a', 'coupe_b', 'coupe_c']), { clair: 0.8 })(A), poele: simple('poele', { clair: 0.5 }),
  aiguiere: simple('aiguiere', { clair: 0.8 }), vase_haut: simple('vase_haut', { clair: 0.72 }), vase_grave: (A) => { A.poser(0, 0, 0).taille(1.6); simple('vase_grave', { clair: 0.8 })(A); A.fin(); }, cruche_haute: (A) => { A.poser(0, 0, 0).taille(1.7); simple('cruche_haute', { clair: 0.7 })(A); A.fin(); },
  vase_bleu: simple('vase_bleu', { clair: 0.55 }), marmite_gres: simple('marmite_gres', { clair: 0.8 }), plat: simple('plat', { clair: 0.7 }), cuillere: simple('cuillere'),
  hache: (A) => { A.poser(0, 0.025, 0, 0, 0, Math.PI / 2); simple(A.parmi(['hache_a', 'hache_b']))(A); A.fin(); }, marteau: (A) => { A.poser(0, 0.012, 0, 0, Math.PI / 2); simple('marteau')(A); A.fin(); },
  souche: simple('souche'), foyer_pierre: simple('foyer', { clair: 0.7 }), roche: (A, { t = 1.6 } = {}) => { A.poser(0, -0.03, 0, A.r(0, 6)).taille(t * A.r(0.7, 1.3), t * A.r(0.7, 1.2), t); A.scan('roche', { teinte: 0xd0c0a8 }) || A.masse(0, 0, 0, 0.12, 0.1, 0.16, 0x6a5e50); A.fin(); },
};
/** Pose un objet par son nom au repère courant. */
export function objet(A, nom, options) { const f = OBJETS[nom]; if (!f) { console.warn('Décors : objet inconnu', nom); return; } f(A, options ?? {}); }
