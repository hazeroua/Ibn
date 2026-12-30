/**
 * La régie des spectacles : ce que tous partagent, au-dessus du petit théâtre des rues (scenes.js).
 *   Un cercle de curieux prêtés par la ville, qui reculent · une pièce donnée · un son qui vient de l'endroit exact · le souvenir du lendemain.
 * Une scène déclare `regie: (ctx, S, outils) => ({ maj(dt, la), fait(verbe, a, b, c, d), cacher(), ranger(), liberer() })`.
 *   outils = { sol(x, z), vu(x, y, z), jouer(pas) }        `la` : tous les acteurs sont à leur place
 * [F] pour les mots, [P] pour les métiers, sauf mention contraire.
 */
import { PHRASES } from '../../../recit/paroles.js';
import { fabriquerSons } from './sons.js';

const CLE = 'spectacles.memoire', POSTE = 6, SC_LOIN = (S) => S.d > 45;
let memoire = null, jourVu = -1, sons = null; const dits = new Set();

/** Ajoute aux passants ce qu'ils diront le lendemain : [rue, fait, texte]. */
export function direDemain(liste) {
  for (const [rue, fait, t] of liste) { if (dits.has(t)) continue; dits.add(t); let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; PHRASES.push({ s: 'F', rue: [].concat(rue), si: { fait, quand: 'libre' }, t, cle: h.toString(36), poids: 5 }); }
}
/** Les faits de la veille deviennent vrais ; ceux d'avant-hier s'oublient. */
function rappeler(ctx) {
  const F = ctx.recit?.etat?.faits, j = ctx.temps.jour; if (!F) return; memoire ??= ctx.sauvegarde?.lire(CLE, null) ?? {}; if (jourVu === j) return; jourVu = j;
  if (memoire.bourse !== j && ctx.sac?.ajouter) { if ((ctx.sac.nombre?.('dirham') ?? 0) < 6) ctx.sac.ajouter('dirham', memoire.bourse ? 2 : 4, { discret: true }); memoire.bourse = j; ctx.sauvegarde?.ecrire(CLE, memoire); } // la pièce du matin, donnée par sa mère [F]
  for (const n in memoire) { if (n === 'bourse') continue; const d = j - memoire[n]; if (d >= 1 && d <= 2) F[n] = 1; else delete F[n]; }
}

export function creerRegie(ctx, S) {
  const cercle = [], poses = []; sons ??= fabriquerSons(ctx); let ticVu = 0, sousLesYeux = false, tic = 0, recule = 0, vise = 0, pose = false;
  const figurants = () => ctx.vivant?.parties?.figurants;

  function renvoyer() { const F = figurants(); for (const c of cercle) if (c.f) { F?.rendre(c.f); c.f = null; } }
  /** Un curieux de plus à chaque battement : le cercle se forme, il n'apparaît pas. */
  function tenir(dt, la) {
    recule += (vise - recule) * Math.min(1, dt * (vise > recule ? 5 : 0.7)); const F = figurants(); if (!F) return;
    for (const c of cercle) {
      if (!c.f) continue; if (!F.pris.has(c.f.g)) { c.f = null; continue; }
      const k = 1 + (recule * c.peur) / c.r, p = c.f.g.poste; if (p) { p.x = c.f.halte.x = S.x + c.x * k; p.z = c.f.halte.z = S.z + c.z * k; }
    }
    if ((tic -= dt) > 0) return; tic = 0.8; const veut = la && !ctx.priere?.enCours && (ctx.meteo?.pluie ?? 0) < 0.3 && S.dj < 60;
    if (!veut) { if (cercle.some((c) => c.f)) renvoyer(); return; }
    for (const c of cercle) if (!c.f) { c.f = F.prendre({ x: S.x + c.x, z: S.z + c.z, angle: Math.atan2(-c.x, -c.z), assis: c.assis, tenue: c.tenue, gestes: c.gestes, rythme: 5 }, false); return; }
  }

  /** À l'appel, tout s'arrête net, où qu'on en soit : l'histoire, les instruments, les bêtes. Personne n'attend la fin de l'acte. */
  function seTaire() {
    if (S.etat === 1) { S.regie?.ranger?.(); for (const g of S.noms) { g.tient = g.base.tient; g.vers = null; } }
    if (S.etat !== 0) { S.etat = 2; S.repos = 6; }
  }

  const api = {
    /** liste : [dx, dz, { assis, tenue, gestes, peur }] autour du lieu de la scène. */
    curieux(liste) { for (const [x, z, o = {}] of liste) cercle.push({ x, z, r: Math.hypot(x, z), f: null, peur: 1, gestes: ['applaudir', 'parler', 'rire', null, 'reflechir'], ...o }); },
    cercle, renvoyer,
    /** Les passants contournent la piste : ceux qui la coupent glissent vers le bord, sans s'arrêter. */
    ecarter(dt, rayon) {
      const gens = ctx.pnj.foule.vie?.gens; if (!gens || SC_LOIN(S)) return;
      for (let i = 0; i < gens.length; i++) { const g = gens[i]; if (g.scene === S || g.etat === 0 || g.etat === POSTE) continue; const dx = g.x - S.x, dz = g.z - S.z, l = Math.hypot(dx, dz); if (l >= rayon || l < 0.01) continue; const k = Math.min(1.6, (rayon - l) * 1.4) * dt / l; g.x += dx * k; g.z += dz * k; }
    },
    /** Vrai si la piste, large de `r` de part et d'autre, est vue à moins de 40 m. Relu trois fois par seconde ; sinon, on n'anime rien. */
    voir(dt, vu, r = 1.5) {
      if ((ticVu -= dt) < 0) { ticVu = 0.33; sousLesYeux = S.d < 40 && (vu(S.x, S.y, S.z) || vu(S.x + r, S.y, S.z + r) || vu(S.x - r, S.y, S.z - r)); }
      return sousLesYeux;
    },
    /** Tout le cercle recule de k mètres, puis revient tout seul. */
    reculer(k) { vise = k; if (k > 0) for (const c of cercle) if (c.f && c.f.g.etat === POSTE && c.peur > 0.4) c.f.g.corps?.humain.geste('sp_recul'); },
    reagir(geste, humeur = null) { for (const c of cercle) if (c.f && c.f.g.etat === POSTE && Math.random() < 0.75) { const H = c.f.g.corps?.humain; H?.geste(geste); if (humeur) H?.humeur?.(humeur); } },
    /** Son posé sur la place : on l'entend en approchant, jamais de loin. */
    son(nom, x, z, { volume = 1, hauteur = 1, portee = 26, vrai = false } = {}) {
      const c = ctx.camera, dx = x - c.position.x, dz = z - c.position.z, d = Math.hypot(dx, dz); if (d > portee || ctx.priere?.enCours) return;
      const e = c.matrixWorld.elements, pan = d > 0.5 ? Math.max(-0.8, Math.min(0.8, (dx * e[0] + dz * e[2]) / d)) * 0.8 : 0, fin = 1 - (d / portee) ** 2;
      if (vrai) sons.jouer(nom, { volume: volume * fin, hauteur, pan, distance: d }); else ctx.son?.jouer?.(nom, { volume: volume * fin, hauteur, pan, distance: d });
    },
    /** Action proposée au joueur (touche E). o : { id, texte, rayon, si, faire, ou() } ; `ou` rend { x, z } suivi à chaque instant. */
    proposer(o) { poses.push(o); },
    /** Donne un dirham ; faux si la bourse est vide. */
    payer() { const s = ctx.sac; if (!s?.possede?.('dirham')) return false; s.retirer('dirham', 1, 'donner'); ctx.joueur.jouerGeste?.('prendre'); ctx.son?.jouer?.('boucle', { volume: 2.4, hauteur: 1.5 }); return true; },
    riche: () => !!ctx.sac?.possede?.('dirham'),
    /** On s'en souviendra demain. */
    retenir(fait) { memoire ??= {}; memoire[fait] = ctx.temps.jour; ctx.sauvegarde?.ecrire(CLE, memoire); },
    connu: (fait) => !!memoire?.[fait],
    dire(g, texte, qui) { g?.corps?.humain.parler(texte); if (S.dj < 16) ctx.interface?.rumeur?.(qui ?? g?.voix ?? 'Quelqu’un', texte, 0, { murmure: true }); },
    maj(dt, la) {
      rappeler(ctx); tenir(dt, la); if (ctx.priere?.enCours) seTaire();
      if (!pose) { const I = ctx.recit?.moteur?.interactions; if (I) { pose = true; for (const o of poses) { const p = o.ou?.() ?? S; o.i = { id: o.id, x: p.x, z: p.z, rayon: o.rayon ?? 3, priorite: o.priorite ?? 1, texte: o.texte, si: () => S.montree && !ctx.priere?.enCours && !ctx.recit?.occupe && o.si(), faire: o.faire }; I.ajouter(o.i); } } }
      for (const o of poses) if (o.i && o.ou) { const p = o.ou(); o.i.x = p.x; o.i.z = p.z; }
    },
    cacher() { renvoyer(); vise = recule = 0; },
  };
  return api;
}
