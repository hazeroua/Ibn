/**
 * Le calendrier : quel temps il fait chaque jour. Tout se déduit du numéro du jour : une partie reprise retrouve son ciel.
 *   ctx.jour = { numero, ciel, evenements, prevoir(n) }      `evenements` reste vide : la ville n'en a plus (Docs/12-la-suite.md)
 */
import { creerHasard } from '../coeur/hasard.js';

/** Journées de ciel : [heure, état]. L'orage du soir passe entre deux prières et laisse le couchant briller dans la rue. */
const CIELS = {
  beau: [[0, 'clair'], [4.8, 'brume'], [8.2, 'clair'], [11.6, 'blanc'], [15.6, 'clair']],
  nuages: [[0, 'clair'], [7, 'nuages'], [12.4, 'clair'], [14, 'nuages'], [18.4, 'clair']],
  sirocco: [[0, 'clair'], [8.6, 'blanc'], [11, 'sirocco'], [18.8, 'clair']],
  voile: [[0, 'nuages'], [5, 'brume'], [9.6, 'blanc'], [13.4, 'nuages'], [17, 'clair']],
  orage_soir: [[0, 'clair'], [9.5, 'blanc'], [13.4, 'nuages'], [14.6, 'menace'], [16.35, 'orage'], [16.95, 'pluie'], [17.15, 'apres'], [20, 'clair']],
  orage_matin: [[0, 'nuages'], [6.4, 'menace'], [9.2, 'orage'], [9.95, 'pluie'], [10.2, 'apres'], [13.6, 'nuages'], [17.5, 'clair']],
};
/** La première semaine est choisie ; ensuite le sort décide, avec un orage par semaine et jamais deux jours pareils de suite. */
const SEMAINE = ['nuages', 'beau', 'orage_soir', 'voile', 'beau', 'sirocco', 'nuages'], RIEN = [], BOURSE = 'vivant.bourse';

/** Ce qui est prévu le jour n. Toujours la même réponse pour le même jour. */
export function prevoir(n) {
  const s = Math.floor((n - 1) / 7), j = (((n - 1) % 7) + 7) % 7; if (s <= 0) return { ciel: SEMAINE[j], evenements: RIEN };
  const h = creerHasard(700 + s * 13), orage = [0, 2, 4, 5, 6][Math.floor(h() * 5)]; let ciel = prevoir(s * 7).ciel;
  for (let k = 0; k <= j; k++) { const l = ['beau', 'nuages', 'sirocco', 'voile'].filter((x) => x !== ciel); ciel = k === orage ? (h() < 0.5 ? 'orage_soir' : 'orage_matin') : l[Math.floor(h() * l.length)]; }
  return { ciel, evenements: RIEN };
}

export function creerCalendrier(ctx) {
  const q = new URLSearchParams(location.search); if (q.has('jour')) ctx.temps.jour = Math.max(1, +q.get('jour') || 1);
  let numero = 0, ciel = 'beau', heure = ctx.temps.heure, tic = 0, saut = true, etape = null, bourse = null;

  /** État du ciel à l'heure h, et ce qu'il reste d'eau par terre. */
  function auCiel(h_) { const l = CIELS[ciel]; let e = l[0][1], fin = -99; for (const [q_, n] of l) if (h_ >= q_) { e = n; if (n === 'apres') fin = q_; } return { etat: e, eau: e === 'orage' ? 0.9 : e === 'pluie' ? 0.8 : fin > 0 ? Math.max(0, 0.75 * Math.exp(-(h_ - fin) / 2.6)) : 0 }; }
  function nouveauJour(n) {
    numero = n; ciel = prevoir(n).ciel;
    // Une vieille partie peut contenir ce qu'on disait de la veille : plus personne n'en parle
    const F = ctx.recit?.etat?.faits; if (F) for (const k in F) if (/^(hier|auj)_/.test(k)) delete F[k];
  }
  /** La pièce du matin : quelques dirhams donnés par sa mère, une fois par jour, quand la bourse est presque vide. */
  function donnerPiece() {
    bourse ??= ctx.sauvegarde.lire(BOURSE, null) ?? ctx.sauvegarde.lire('vivant.memoire', null)?.bourse ?? 0; if (bourse >= numero) return;
    if (ctx.sac.nombre('dirham') < 6) ctx.sac.ajouter('dirham', bourse ? 2 : 4, { discret: true }); bourse = numero; ctx.sauvegarde.ecrire(BOURSE, bourse);
  }

  return (ctx.jour = {
    prevoir, evenements: RIEN, get numero() { return numero; }, get ciel() { return ciel; },
    maj(dt) {
      const h_ = ctx.temps.heure, d = Math.abs(h_ - heure); if ((d > 0.2 && d < 23.8) || (ctx.temps.jour !== numero && d < 23 && d > 0.05)) saut = true; heure = h_;
      if (ctx.temps.jour !== numero) nouveauJour(ctx.temps.jour);
      if ((tic -= dt) > 0 && !saut) return; tic = 0.5; if (ctx.recit?.demarre && ctx.sac) donnerPiece();
      const c = auCiel(h_); if (saut) { ctx.meteo.poser(c.etat, c.eau); etape = c.etat; } else if (c.etat !== etape) { etape = c.etat; ctx.meteo.viser(c.etat); } saut = false;
    },
  });
}
