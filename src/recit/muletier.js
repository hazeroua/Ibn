/**
 * Le vieil homme à la mule, en balade libre : il lit par terre, dans la rue Haute, et sa mule regarde ailleurs.
 * La rue le raconte, de proche en proche ; le trouver, c'est apprendre son nom.
 */
import * as betes from '../personnages/animaux.js';
import { TROUVE, TROUVE_SANS } from './donnees/muletier.js';
import { faireLire } from './objets.js';

const LOIN = 62, REPOS = { vitesse: 0, tourne: 0, auSol: true, vy: 0 };
/** La mule de PERSONNAGES dès qu'elle existe ; en attendant, un grand âne sans bât. */
export const creerMule = () => (betes.creerMule ? betes.creerMule({ graine: 5 }) : betes.creerAne({ graine: 2, charge: false, couleur: '#4d3a2c', taille: 0.98 }));

/** @param {object} m moteur du récit */
export function creerMuletier(m) {
  const { ctx } = m; let mule = null, solide = null, enlever = null, tic = 0, tBroute = 4, broute = false;
  const place = () => m.ancres.ancre('vieux_mule'), coin = () => m.ancres.ancre('mule');
  const loin = (a) => Math.hypot(ctx.joueur.position.x - a.x, ctx.joueur.position.z - a.z) > LOIN;

  function poser() {
    const a = place(), b = coin(), p = m.acteurs.placer('abili', { ancre: a }); p.regarde = false; p.asseoir(); enlever = faireLire(p.humain);
    mule = creerMule(); mule.groupe.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); mule.groupe.position.set(b.x, b.y, b.z); mule.groupe.rotation.y = b.angle; ctx.scene.add(mule.groupe); for (let i = 0; i < 20; i++) mule.maj(1 / 20, REPOS);
    solide = ctx.collisions.ajouterCylindre({ x: b.x, y: b.y, z: b.z, r: 0.55, h: 1.5, marchable: false });
  }
  function ranger() { enlever?.(); enlever = null; ctx.pnj.retirer('abili'); mule?.groupe.removeFromParent(); mule?.liberer?.(); mule = null; if (solide !== null) ctx.collisions.retirer(solide?.id ?? solide); solide = null; }

  return {
    get mule() { return mule; }, poser, ranger,
    installer() {
      m.interactions.ajouter({ id: 'trouver_abili', pnj: 'abili', rayon: 3.4, priorite: 6, texte: 'Le vieil homme à la mule !', si: () => m.etat.libre && !m.etat.faits.abili,
        async faire() {
          const p = ctx.pnj.obtenir('abili'), h = p.humain; h.geste(null); await m.acteurs.converser(m.etat.faits.mule ? TROUVE : TROUVE_SANS, { autre: 'abili' });
          m.paroles.noter('abili'); m.questions.repondre('mule'); m.paroles.rencontre('abili'); h.geste('lire_en_selle', { boucle: true }); m.sauver();
        } });
    },
    maj(dt) {
      if ((tic -= dt) <= 0) { tic = 1; if (m.etat.libre && !mule && loin(place())) poser(); else if (!m.etat.libre && mule) ranger(); }
      if (!mule || Math.hypot(ctx.camera.position.x - mule.groupe.position.x, ctx.camera.position.z - mule.groupe.position.z) > 90) return;
      if ((tBroute -= dt) < 0) { broute = !broute; mule.brouter?.(broute); tBroute = broute ? 9 : 5; }
      mule.maj(dt, REPOS);
    },
  };
}
