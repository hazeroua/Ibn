/**
 * Ce qui se passe quand on ne regarde pas : Rachid la nuit, l'inconnu du puits, et deux raccourcis.
 * Personne n'apparaît ni ne disparaît sous les yeux du joueur.
 */
import { SECRETS } from './donnees/secrets.js';

const LOIN = 48, NUIT = [20.3, 4.8];
const dist = (p, a) => Math.hypot(p.x - a.x, p.z - a.z);

/** @param {object} m moteur du récit */
export function creerSecrets(m) {
  const { ctx } = m, j = ctx.joueur, faits = () => m.etat.faits; let tic = 0, voyage = null, nTunnel = 0;
  const nuit = () => ctx.temps.heure >= NUIT[0] || ctx.temps.heure < NUIT[1];
  const voit = (nom) => dist(j.position, m.ancres.ancre(nom)) < LOIN;
  const present = (id) => ctx.pnj.obtenir(id);

  /** Installe ou retire quelqu'un, seulement si le joueur est loin des deux endroits. */
  function mettre(id, nom, spec = {}) {
    const la = present(id);
    if (!nom) { if (la && dist(j.position, la.position) > LOIN) ctx.pnj.retirer(id); return; }
    const a = m.ancres.ancre(nom); if (la && dist(la.position, a) < 1.5) return;
    if (voit(nom) || (la && dist(j.position, la.position) < LOIN)) return;
    m.acteurs.placer(id, { ancre: nom, ...spec });
  }

  function relever() {
    m.acteurs.lueur = 0; if (!m.etat.libre) return; const n = nuit(), f = faits();
    // Tout près d'un secret, les yeux s'habituent au noir
    for (const id of ['ziyan', 'idriss']) { const p = n && present(id); if (p && dist(j.position, p.position) < 26) m.acteurs.lueur = 0.75; }
    mettre('rachid', n ? 'nuit_rachid' : 'rempart_rachid');
    mettre('ziyan', n ? 'nuit_ziyan' : null, { tenue: 'garde', geste: 'eclairer' });
    // L'inconnu vient la nuit tant qu'on ne lui a pas parlé ; ensuite, il travaille au puits le jour
    if (f.idriss) mettre('idriss', n ? null : 'idriss_jour', { tenue: 'porteur', geste: 'puiser' });
    else mettre('idriss', n && m.etat.questions.puits ? 'idriss_nuit' : null, { tenue: 'porteur' });
    const cachee = n && !f.idriss && !!m.etat.questions.puits, g = present('gardienne'); if (g && g.actif === cachee && dist(j.position, g.position) > LOIN) g.visible = !cachee;
  }

  /** Passage au noir, le temps d'un trajet. */
  async function partir(vers, { heures = 1, dit = null, bruit = null } = {}) {
    const ui = ctx.interface, a = m.ancres.ancre(vers); j.figer(true); m.masque = true;
    try {
      if (j.aCheval) j.descendre();
      await ui.fondu(1, 0.5, '#080605'); if (dit) ui.sousTitre({ qui: 'ibn', texte: dit, duree: 3 });
      if (bruit) for (let i = 0; i < 4; i++) ctx.son?.jouer(bruit, { sol: 'pierre', volume: 0.6, delai: 0.3 + i * 0.6 });
      await m.attendre(dit ? 3 : 1.2); ui.sousTitre(null);
      const h = ctx.temps.heure + heures; if (h >= 24) { ctx.temps.jour++; ctx.evenements.emettre('jour', ctx.temps.jour); }   // minuit passé en route
      ctx.temps.reglerHeure(h % 24); j.teleporter(a.x, a.z, a.angle, a.y); await ui.fondu(0, 0.9);
    } finally { m.masque = false; j.figer(false); }
  }

  ctx.evenements.on('trace', (t) => { if (t === 'partir_oasis') voyage = { vers: 'oasis_arrivee', heures: 5, bruit: 'tissu' }; });

  return {
    partir,
    installer() {
      const connu = (id) => m.etat.observations.includes(id);
      for (const [id, a, b] of [['bas', 'tunnel_ville', 'tunnel_mont'], ['haut', 'tunnel_mont', 'tunnel_ville']]) {
        const p = m.ancres.ancre(a); m.interactions.ajouter({ id: `tunnel_${id}`, x: p.x, y: p.y, z: p.z, rayon: 5, texte: 'Ramper dans l’aqueduc', si: () => connu('aqueduc') && !j.aCheval && m.etat.libre, faire: () => partir(b, { dit: SECRETS.tunnel[nTunnel++ % SECRETS.tunnel.length], bruit: 'pas' }) });
      }
      const la = (id, nom) => { const p = present(id); return !!p && p.actif && dist(p.position, m.ancres.ancre(nom)) < 3; };
      m.interactions.ajouter({ id: 'secret_rachid', pnj: 'rachid', rayon: 5, priorite: 6, texte: 'Rachid ?!', si: () => !faits().secret_rachid && la('rachid', 'nuit_rachid'),
        async faire() { await m.acteurs.converser(SECRETS.rachid, { autre: 'rachid' }); m.paroles.noter('secret_rachid'); m.paroles.rencontre('rachid'); m.sauver(); } });
      m.interactions.ajouter({ id: 'secret_idriss', pnj: 'idriss', rayon: 5, priorite: 6, texte: 'Qui est là ?', si: () => !faits().idriss && la('idriss', 'idriss_nuit'),
        async faire() { await m.acteurs.converser(SECRETS.idriss, { autre: 'idriss' }); m.paroles.noter('idriss'); m.questions.repondre('puits'); m.paroles.rencontre('idriss'); m.sauver(); } });
    },
    relever,
    maj(dt, calme) {
      if (voyage && calme) { const v = voyage; voyage = null; partir(v.vers, v); return; }
      if ((tic -= dt) > 0) return; tic = 1; relever();
    },
  };
}
