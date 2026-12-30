/**
 * S'asseoir et regarder. L'écran se vide, la journée passe un peu plus vite, une pensée vient.
 * On se relève en marchant.
 */
const TOUCHE = 'KeyX', ACCELERE = 6;

/** @param {object} m moteur du récit */
export function creerAssise(m) {
  const { ctx } = m; let assis = false, tenue = false, t = 0, tPensee = 0, presse = false;

  /** On ne rend que ce qu'on a pris : la prière et le récit règlent aussi le pas de l'heure. */
  function rendre() { if (presse) { presse = false; ctx.temps.vitesse = 1; } }
  function lever() { if (!assis) return; assis = false; rendre(); ctx.interface.contempler(false); }
  function asseoir() {
    const j = ctx.joueur; if (assis || j.aCheval || !['repos', 'marche'].includes(j.etat)) return false;
    j.jouerGeste('assis'); assis = true; t = 0; tPensee = 6; return true;
  }
  return {
    get assis() { return assis; }, asseoir, lever,
    maj(dt, possible) {
      const e = ctx.entrees, touche = !!e.asseoir || !!e.maintenue?.(TOUCHE), front = touche && !tenue; tenue = touche;
      if (!assis) { if (front && possible) asseoir(); return; }
      t += dt;
      if (!possible || ctx.joueur.aCheval || (t > 0.4 && ctx.joueur.etat !== 'assis')) { lever(); return; }
      if (t > 1.4 && t - dt <= 1.4) ctx.interface.contempler(true);
      // En balade libre seulement : dans une mission, l'heure appartient au récit ; et jamais pendant une prière
      if (m.etat.libre && !m.priere.enCours() && (presse || ctx.temps.vitesse === 1)) { presse = true; ctx.temps.vitesse = 1 + (ACCELERE - 1) * Math.min(1, Math.max(0, (t - 3) / 5)); } else rendre();
      if ((tPensee -= dt) < 0) { const p = m.paroles.pensee(); tPensee = 24 + Math.random() * 16; if (p) { m.paroles.dite(p); ctx.interface.rumeur('ibn', p.t); } }
    },
  };
}
