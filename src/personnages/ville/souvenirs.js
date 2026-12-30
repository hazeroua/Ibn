// Ce que chacun a retenu du joueur, d'un jour à l'autre : ce qu'il a cassé, relevé, offert, et ceux qu'il croise souvent. [F]
// Une attitude, un regard, parfois un mot ; rien sur leur vie à eux. Une bonne action efface la mauvaise, et tout s'oublie en quelques jours.
// Événements écoutés : 'objet' (donner), 'rendu' { x, z } (on a ramassé ou remis en place). Sauvegardé sous « ville.souvenirs ».
const CLE = 'ville.souvenirs', MAX = 140, FAMILIER = 3;
/** Combien de jours chaque chose reste en tête. */
const TIENT = { offert: 6, rendu: 4, casse: 3, heurt: 2 };
/** Comment on accueille celui dont on se souvient. `tard` : la rancune du premier jour devient une plaisanterie. */
const ACCUEILS = {
  offert: { geste: 'saluer', emotion: 'tendresse', mots: ['Je n’ai pas oublié ce que tu m’as donné.', 'La main qui donne, je la reconnais de loin.', 'Toi, tu passes devant les autres.'] },
  rendu: { geste: 'saluer', emotion: 'amusement', mots: ['Voilà celui qui se baisse pour ramasser.', 'Tu as aidé. D’autres auraient pressé le pas.'] },
  casse: { geste: 'prier_non', emotion: 'mefiance', mots: ['Toi, je te reconnais. Les mains dans le dos.', 'J’ai tout reculé en te voyant venir.', 'Regarde avec les yeux, aujourd’hui.'] },
  casse_tard: { geste: 'montrer', emotion: 'amusement', mots: ['Rien de cassé, ce matin ? On progresse.', 'Approche. Doucement, mais approche.'] },
  heurt: { geste: null, emotion: 'mefiance', mots: ['Je me pousse, je me pousse. J’ai appris.', 'Tes pieds par là. Les miens par ici.'] },
  heurt_tard: { geste: null, emotion: 'amusement', mots: ['Tu marches droit, aujourd’hui. C’est bien.'] },
  habitue: { geste: 'hocher', emotion: 'amusement', mots: ['Encore toi. Tant mieux.', 'Ah ! Il manquait quelqu’un à cette rue.', 'Te voilà.'] },
};
const PETITS = ['C’est lui ! Je vous l’avais dit.', 'Je t’ai vu le premier !'];

export function creerSouvenirs(ctx, gens, corps) {
  let M = { jour: 0, gens: {} }, lu = false, sale = false, attente = 0, jour = -1, casses = -1, releve = -1;
  gens.forEach((g, i) => { g.cle = i + ':' + g.tenue; g.accueil = null; });
  const de = (g) => (M.gens[g.cle] ??= { v: 0, j: 0 });

  /** L'attitude du jour, calculée une fois : elle ne change qu'au matin, ou quand il se passe quelque chose. */
  function juger(g) {
    g.accueil = null; const s = M.gens[g.cle]; if (!s) return; let k = null, tot = 0;
    for (const n in TIENT) { const q = s[n]; if (q > 0 && jour > q && jour - q <= TIENT[n] && q > tot) { tot = q; k = n; } } // le plus récent l'emporte ; le même jour, le bien
    if (k) g.accueil = ACCUEILS[(k === 'casse' || k === 'heurt') && jour - tot > 1 ? k + '_tard' : k]; else if (s.v >= FAMILIER) g.accueil = ACCUEILS.habitue;
  }
  function lire() {
    lu = true; const q = ctx.sauvegarde?.lire?.(CLE, null); if (q?.gens && q.jour <= ctx.temps.jour) M = q; // une partie recommencée : personne ne vous connaît
  }
  const sauver = () => { sale = false; attente = 6; M.jour = ctx.temps.jour; const l = Object.keys(M.gens); if (l.length > MAX) { l.sort((a, b) => M.gens[a].j - M.gens[b].j); for (let i = 0; i < l.length - MAX; i++) delete M.gens[l[i]]; } ctx.sauvegarde?.ecrire?.(CLE, M); };
  function noter(g, quoi) { if (!g?.cle || g.scene) return; const s = de(g); s[quoi] = s.j = ctx.temps.jour; sale = true; }
  /** Les témoins : le marchand le plus proche, et les deux personnes qui étaient là. */
  function temoins(x, z, quoi) {
    let m = null, a = null, b = null, dm = 81, da = 49, db = 49; const l = corps.actifs;
    for (let i = 0; i < l.length; i++) { const g = l[i], d = (g.x - x) ** 2 + (g.z - z) ** 2; if (g.scene) continue; if (g.role === 'marchand') { if (d < dm) { dm = d; m = g; } } else if (d < da) { db = da; b = a; da = d; a = g; } else if (d < db) { db = d; b = g; } }
    noter(m, quoi); noter(a, quoi); noter(b, quoi);
  }
  const fins = [], sur = (nom, f) => { const fin = ctx.evenements?.on?.(nom, f); if (fin) fins.push(fin); };
  sur('objet', (d) => { if (d?.action === 'donner') noter(ctx.sac?.cible, 'offert'); });
  sur('rendu', (d) => { if (d) temoins(d.x, d.z, 'rendu'); });

  return {
    noter, temoins, get donnees() { return M; },
    /** Une fois par image ; presque toujours, il n'y a rien à faire. */
    maj(dt) {
      if (!lu) lire(); if (jour !== ctx.temps.jour) { jour = ctx.temps.jour; for (const g of gens) juger(g); }
      const P = ctx.vivant?.parties, c = P?.['objets vifs']?.choses, r = P?.['mémoire']?.donnees, j = ctx.joueur.position;
      if (c) { const n = c.casses + c.verses; if (casses >= 0 && n > casses) temoins(j.x, j.z, 'casse'); casses = n; }
      if (r) { if (releve >= 0 && r.releve > releve) temoins(j.x, j.z, 'rendu'); releve = r.releve; }
      if ((attente -= dt) <= 0 && sale) sauver();
    },
    /** On vient de se croiser. Trois jours de suite, ou beaucoup dans la même journée, et l'on devient un visage connu. */
    croiser(g) { if (g.scene) return; const s = de(g); if (s.j !== jour || g.croise % 3 === 0) { s.v = Math.min(9, s.v + 1); s.j = jour; sale = true; if (!g.accueil && s.v >= FAMILIER) juger(g); } },
    /** Le mot qu'il a pour lui, une fois par jour au plus ; null s'il se contente d'un regard. */
    mots(g) { const s = de(g); if (s.p === jour || (g.accueil === ACCUEILS.habitue && (g.kMot = (g.kMot ?? 0) + 1) % 2)) return null; return g.am?.enfant && g.accueil.emotion !== 'mefiance' ? PETITS : g.accueil.mots; },
    dit(g) { de(g).p = jour; sale = true; },
    liberer() { if (sale) sauver(); for (const f of fins) f(); },
  };
}
