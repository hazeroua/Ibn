/**
 * Les suites, courtes : le marchand d'à côté proteste ou remercie, et au matin tout est rangé.
 * Une jarre brisée laisse un petit tas balayé le lendemain ; elle est remplacée le jour d'après. Jamais sous les yeux du joueur.
 */
import { PLAINTES } from '../paroles_ville.js';

const CLE = 'vivant.objets', REPOS = 7;
export const PAROLES = {
  jarre: ['Celle-là, je l’avais tournée hier. Hier !', 'Bon. Il m’en reste. Recule, quand même.', 'Le bruit, au moins, était beau.'],
  porte: ['On vient ! Enfin… on viendrait, si on n’avait pas les mains dans la pâte.', 'Il n’y a personne ! C’est moi qui te le dis.', 'Si c’est pour l’huile, c’est en face. Si c’est pour le bruit, c’est réussi.'],
  porte_nuit: ['À cette heure-ci ? Même le chat dort.'],
  coffre: ['Du linge plié. Quelqu’un range mieux que moi.', 'Rien qu’un drap de laine, et l’odeur de la lavande.'],
  olives: ['Des olives. Personne ne regarde. Si, le marchand.', 'Encore trop amères. Dans un mois, peut-être.'],
  etoffe: ['De la laine de Djerba. Elle gratte juste ce qu’il faut.', 'Doux. Et bien trop cher pour un étudiant.'],
  ane: ['Il ferme les yeux. On se comprend.', 'Tu travailles plus que moi, toi.'],
  chat: ['Il ronronne. Voilà une affaire réglée.', 'Il décide quand ça s’arrête. C’est entendu.'],
};

export function creerSuites(ctx, choses) {
  const M = ctx.sauvegarde.lire(CLE, null) ?? {}, places = []; let attente = 0, tour = 0, jour = ctx.temps.jour, tic = 0;
  const muet = () => ctx.interface?.ouvert || ctx.recit?.occupe || ctx.cameraJeu?.prise || ctx.priere?.enCours;
  function dire(qui, cle) { const l = PAROLES[cle] ?? PLAINTES[cle]; if (l && !muet()) ctx.interface?.rumeur?.(qui, l[tour++ % l.length], 0, { murmure: true }); }
  /** Le marchand (ou, à défaut, le passant à l'arrêt) le plus proche. */
  function temoin(x, z) { let m = null, d = 81; for (const g of ctx.pnj.foule?.vie?.gens ?? []) { if (!g.corps?.humain || g.scene || !g.etat) continue; const q = (g.x - x) ** 2 + (g.z - z) ** 2 + (g.role === 'marchand' ? 0 : 30); if (q < d) { d = q; m = g; } } return m; }
  function reagir(x, z, cle, geste) {
    if (attente > 0 || muet()) return; const g = temoin(x, z); if (!g) return; attente = REPOS; const l = PAROLES[cle] ?? PLAINTES[cle], t = l[tour++ % l.length]; g.corps.humain.geste(geste); g.corps.humain.parler(t); ctx.interface?.rumeur?.(g.voix ?? 'Un marchand', t, 0, { murmure: true });
  }
  const visible = (p) => { const c = ctx.camera; c.getWorldDirection(D); const dx = p.x - c.position.x, dz = p.z - c.position.z, d = Math.hypot(dx, dz); return d < 45 && (d < 6 || (dx * D.x + dz * D.z) / d > 0.35); }, D = ctx.camera.position.clone();
  const garder = () => { const o = {}; for (const p of places) if (p.casse >= 0) o[p.cle] = p.casse; ctx.sauvegarde.ecrire(CLE, o); };

  /** Remet une place dans l'état où le jour la veut. */
  function ranger(p) {
    if (p.tas) { for (const e of p.tas) choses.oter(e); p.tas = null; } if (p.objet) { if (p.objet === api.mains?.tenu) return false; choses.oter(p.objet); p.objet = null; }
    const age = p.casse >= 0 ? jour - p.casse : 9;
    if (age === 1) { p.tas = []; for (let i = 0; i < 4; i++) { const e = choses.creer(i % 2 ? 'eclat_a' : 'eclat_b', p.x + 0.07 * Math.cos(i * 1.8), p.y + 0.025 * i, p.z + 0.07 * Math.sin(i * 1.8), i); if (e) { e.debris = true; p.tas.push(e); } } } else if (age > 1 || age < 0) { p.casse = -1; poser(p); } else return true;
    p.jour = jour; return true;
  }
  function poser(p) { const o = choses.creer(p.nom, p.x, p.y, p.z, p.cap, p); if (!o) return; p.objet = o; if (o.F.vide && o.plein) o.plus = p.nom; if (p.couche) { const q = o.i * 4, S = choses.S, r = o.F.corps.r[1]; S.Q[q] = Math.SQRT1_2 * Math.cos(p.cap / 2); S.Q[q + 1] = Math.SQRT1_2 * Math.sin(p.cap / 2); S.Q[q + 2] = -Math.SQRT1_2 * Math.sin(p.cap / 2); S.Q[q + 3] = Math.SQRT1_2 * Math.cos(p.cap / 2); S.P[o.i * 3 + 1] = p.y + r; choses.suivre(o); } }
  /** Au matin : ce qui traîne disparaît, ce qui a bougé retrouve sa place. */
  function matin() { for (let n = choses.liste.length - 1; n >= 0; n--) { const o = choses.liste[n]; if (o.place || o === api.mains?.tenu || places.some((p) => p.tas?.includes(o))) continue; o.perime = true; } }

  const api = {
    places, dire, reagir, mains: null,
    ajouter(p) { p.casse = M[p.cle] ?? -1; p.jour = -1; p.objet = null; p.tas = null; places.push(p); ranger(p); p.jour = jour; },
    brancher(mains) {
      api.mains = mains; let verses = choses.verses; mains.surRange = (P) => reagir(P.x, P.z, 'merci', 'saluer'); choses.surCasse = (x, z, p) => { reagir(x, z, 'jarre', 'disputer'); if (p) garder(); };
      api.voir = () => { if (choses.verses !== verses) { verses = choses.verses; const p = ctx.joueur.position; reagir(p.x, p.z, 'renverse', 'disputer'); } };
    },
    voir: null,
    maj(dt) {
      attente -= dt; api.voir?.(); if (ctx.temps.jour !== jour) { jour = ctx.temps.jour; matin(); garder(); } if ((tic -= dt) > 0) return; tic = 0.4;
      for (const p of places) if (p.jour !== jour && !(p.casse === jour) && !visible(p) && !(p.objet && visible(p.objet))) ranger(p);
      for (let n = choses.liste.length - 1; n >= 0; n--) { const o = choses.liste[n]; if (o.perime && !visible(o) && o !== api.mains?.tenu) choses.oter(o); }
    },
  };
  return api;
}
