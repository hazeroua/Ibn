/**
 * Le lexique : des fichiers texte tout simples, que l'on corrige sans savoir coder (dossier ar/).
 *
 *   La phrase française, telle qu'elle est écrite dans le jeu
 *   = الجملة بالعربية
 *
 * Une ligne qui commence par # est une remarque. Un « {n} » se recopie tel quel : le jeu y met un nombre ou un nom.
 */

/** Les fichiers du lexique, dans l'ordre : le dernier qui traduit une phrase l'emporte. */
export const FICHIERS = ['interface', 'noms', 'missions', 'rue', 'ville', 'objets', 'campagne', 'sac', 'carte', 'monde', 'corrections'];

/** Apostrophes, espaces insécables, points de suspension : une même phrase, quelle que soit la main qui l'a tapée. */
export const nette = (s) => s.replace(/[\u00a0\u202f]/g, ' ').replace(/'/g, '’').replace(/\.\.\./g, '…').replace(/\s+/g, ' ').trim();

/** @param {string[]} textes contenu des fichiers @returns {{exactes: Map<string, string>, modeles: object[]}} */
export function lire(textes) {
  const exactes = new Map(), modeles = new Map();
  for (const texte of textes) {
    let fr = '';
    for (const brute of texte.split(/\r?\n/)) {
      const l = brute.replace(/^\ufeff/, '').trim();
      if (!l || l.startsWith('#')) continue;
      if (!l.startsWith('=')) { fr = nette(l); continue; }
      const ar = l.slice(1).trim(); if (!fr || !ar) continue;
      if (/\{\w+\}/.test(fr)) modeles.set(fr, modele(fr, ar)); else exactes.set(fr, ar);
    }
  }
  // Le modèle qui dit le plus de mots passe avant celui qui en dit le moins
  return { exactes, modeles: [...modeles.values()].sort((a, b) => b.poids - a.poids) };
}

function modele(fr, ar) {
  const noms = [], motif = fr.split(/(\{\w+\})/).map((m) => {
    const n = /^\{(\w+)\}$/.exec(m); if (n) { noms.push(n[1]); return '(.+?)'; }
    return m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }).join('');
  return { motif: new RegExp(`^${motif}$`), noms, ar, poids: fr.replace(/\{\w+\}/g, '').length };
}

/** @returns {string|undefined} la phrase arabe, ou rien si le lexique ne la connaît pas */
export function trouver(lexique, texte) {
  const cle = nette(texte);
  // Le jeu met parfois un nom de lieu en minuscule au milieu d'une phrase : « l’étal de Hamdan »
  const v = lexique.exactes.get(cle) ?? lexique.exactes.get(cle.charAt(0).toUpperCase() + cle.slice(1)); if (v !== undefined) return v;
  for (const m of lexique.modeles) {
    const r = m.motif.exec(cle); if (!r) continue;
    const valeurs = {}; let entier = true;
    m.noms.forEach((n, i) => {
      const x = r[i + 1]; valeurs[n] = /\p{Script=Latin}/u.test(x) ? trouver(lexique, x) : x;
      if (valeurs[n] === undefined) entier = false;
    });
    if (entier) return m.ar.replace(/\{(\w+)\}/g, (_, n) => valeurs[n] ?? '');
  }
  return undefined;
}
