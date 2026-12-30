/**
 * Le carnet d'Abd al-Rahman : une seule double page en fouillis, et Rachid dans les marges.
 * Derrière la dernière page, pour qui la tourne : ce qui est vrai, possible ou inventé.
 */
import { creer, toile, hasard } from './ornements.js';
import { croquer, tacher, cerner } from './croquis.js';
import { CROQUIS, EN_TRAVERS } from '../recit/donnees/fouillis.js';
import { OBSERVATIONS, LIVRETS, NOMS_STATUTS } from '../recit/donnees/savoirs.js';
import { tr, rtl } from '../langue/langue.js';

const L = 2160, H = 1110;                                          // la double page, en pixels de dessin
const DESSIN_POCHE = { puits: 'puits_nuit' };
/** Où tombent les trouvailles, en % de la double page : un coin en désordre, sous les intrigues. */
const POCHES = [[56, 65], [62.4, 63], [68.6, 66], [54.6, 77], [61, 75.5], [67, 78.5], [73.2, 73.5], [57.5, 89.5], [63.6, 87.5], [69.6, 90.5], [75.4, 86], [76, 60]];

/** L'initiale du statut, dans la langue du joueur. */
const lettre = (s) => (rtl() ? { H: 'ت', P: 'م', F: 'خ' }[s] : s);

/** Écrit à la main : chaque mot (ou chaque lettre, pour Rachid) penche à sa façon. */
function ecrire(el, texte, graine, lettres) {
  texte = tr(texte); if (rtl()) lettres = false;                    // les lettres arabes se tiennent : seuls les mots penchent
  const al = hasard(graine); el.setAttribute('aria-label', texte);
  for (const mot of texte.split(' ')) {
    const m = creer('span', 'mot');
    if (lettres) for (const c of mot) { const s = creer('i'); s.textContent = c; s.style.transform = `translateY(${(al() * 0.1 - 0.05).toFixed(3)}em) rotate(${(al() * 9 - 4.5).toFixed(1)}deg)`; m.append(s); } else { m.textContent = mot; m.style.transform = `translateY(${(al() * 0.08 - 0.04).toFixed(3)}em) rotate(${(al() * 1.6 - 0.8).toFixed(1)}deg)`; }
    el.append(m, ' ');
  }
  return el;
}

export function creerCarnet(ctx, racine, menus) {
  let ouvert = null; const X = (x) => (rtl() ? 100 - x : x);         // le carnet arabe s’ouvre par l’autre côté

  /** Trois tirages du même croquis : le trait respire. */
  function encrer(liste) {
    const feuilles = [0, 1, 2].map((v) => {
      const c = toile(L, H), g = c.getContext('2d'); if (!v) { cerner(g, (L * X(31)) / 100, H * 0.3, 96, 4); tacher(g, (L * X(46.5)) / 100, H * 0.06, 15, 3); tacher(g, (L * X(96.5)) / 100, H * 0.5, 9, 8); tacher(g, (L * X(3)) / 100, H * 0.6, 22, 5, '92,30,58', 0.42); tacher(g, (L * X(52)) / 100, H * 0.95, 13, 11); }
      liste.forEach((q, i) => croquer(g, q.dessin, (X(q.x) / 100) * L, (q.y / 100) * H, (q.t / 100) * L, 100 + i * 7 + v * 31)); return c;
    });
    const fixe = feuilles[0]; return { fixe, feuilles };
  }

  function fouillis(livre) {
    const m = ctx.recit?.moteur, e = ctx.recit?.etat, vrai = (si) => !!m?.paroles?.vrai(si), pages = creer('div', 'double'), presents = CROQUIS.filter((c) => vrai(c.si)), notes = new Set(e?.observations || []);
    const poches = OBSERVATIONS.map((o, i) => ({ o, dessin: DESSIN_POCHE[o.id] || o.id, x: POCHES[i][0], y: POCHES[i][1], t: 4.7 })).filter((p) => notes.has(p.o.id));
    pages.classList.toggle('mordue', presents.some((c) => c.dessin === 'barq'));
    const { feuilles } = encrer([...presents, ...poches]), pile = creer('div', 'encres'); feuilles.forEach((c, i) => { c.className = i ? 'eteint' : ''; pile.append(c); }); pages.append(creer('div', 'papier gauche'), creer('div', 'papier droite'), pile);
    const poser = (texte, x, y, classe, penche, graine, lettres) => { const p = ecrire(creer('p', classe), texte, graine, lettres); p.style.cssText = `left:${X(x)}%;top:${y}%;rotate:${penche}deg`; pages.append(p); return p; };
    presents.forEach((c, i) => {
      const bas = c.y + (c.t * L) / H / 2, s = i % 2 ? 1 : -1;
      if (c.mot) poser(c.mot, c.x, bas + (c.dy || 0), 'legende-main', s * 1.4, 20 + i);
      if (c.rachid) poser(c.rachid, c.rx ?? c.x, (c.ry ?? bas + 4), 'rachid', -s * 3.5, 50 + i, true);
    });
    poches.forEach((p) => { const z = creer('div', 'poche'); z.style.cssText = `left:${X(p.x)}%;top:${p.y}%`; z.append(ecrire(creer('p'), p.o.phrase, p.x)); z.dataset.nav = ''; pages.append(z); });
    // Ce qui se trame, le plus frais en haut ; ce qui est dénoué tient en une ligne
    const Q = m?.questions, trame = creer('div', 'trame'), l = [...(Q?.ouvertes() || []).map((q) => [q, false]), ...(Q?.denouees() || []).slice(-3).reverse().map((q) => [q, true])];
    if (!l.length) trame.append(ecrire(creer('p', 'histoire'), 'Rien à raconter. C’est louche.', 3));
    l.slice(0, 5).forEach(([q, su], i) => { const d = creer('div', su ? 'su' : ''); d.append(ecrire(creer('p', 'histoire'), su ? q.su : q.carnet, 200 + i)); const r = su ? q.rachidFin : q.rachid; if (r) d.append(ecrire(creer('p', 'rachid'), r, 260 + i, true)); trame.append(d); });
    pages.append(trame);
    const mots = EN_TRAVERS.filter((t) => vrai(t.si)), dernier = mots[mots.length - 1]; if (dernier) poser(dernier.texte, 25, 3.2, 'rachid travers', -2.2, 77, true);
    const coin = creer('button', 'coin'); coin.setAttribute('aria-label', tr('Tourner la page')); pages.append(coin);
    livre.append(pages);
    let i = 0; const lent = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : setInterval(() => { feuilles[i].className = 'eteint'; i = (i + 1) % 3; feuilles[i].className = ''; }, 260);
    return { pages, coin, arreter: () => clearInterval(lent) };
  }

  function envers(livre) {
    const e = ctx.recit?.etat, pages = creer('div', 'double envers', '<div class="papier gauche"></div><div class="papier droite"></div>'), zone = creer('div', 'savoirs');
    for (const v of LIVRETS) if (!v.si || (e && v.si(e))) { const b = creer('section', '', `<h2>${tr(v.titre)}</h2>`); for (const r of v.rubriques) b.append(creer('p', '', `<b class="${r.statut}" title="${tr(NOMS_STATUTS[r.statut])}">${lettre(r.statut)}</b>${tr(r.texte)}`)); zone.append(b); }
    zone.append(creer('footer', '', ['H', 'P', 'F'].map((s) => `<b class="${s}">${lettre(s)}</b>${tr(NOMS_STATUTS[s])}`).join(' ')));
    pages.append(zone); const coin = creer('button', 'coin retourne'); coin.setAttribute('aria-label', tr('Revenir')); pages.append(coin); livre.append(pages); return { pages, coin, arreter() {} };
  }

  /** @returns {Promise<void>} tenue à la fermeture */
  function ouvrir() {
    if (ouvert) return Promise.resolve();
    ctx.son?.jouer('page');
    return new Promise((fin) => {
      const el = creer('div', 'ecran', '<div class="voile"></div>'), livre = creer('div', 'livre', '<div class="cuir"></div>'); el.append(livre);
      let dos = false, vue = null;
      const montrer = () => { vue?.arreter(); vue?.pages.remove(); vue = dos ? envers(livre) : fouillis(livre); vue.coin.addEventListener('click', tourner); };
      const tourner = () => { dos = !dos; ctx.son?.jouer('page'); montrer(); };
      const sortir = () => { if (!ouvert) return; ouvert = null; ctx.son?.jouer('page'); vue.arreter(); fermer(); fin(); };
      ouvert = sortir; montrer();
      const fermer = menus.montrer(el, { surAnnuler: sortir, libre: true, touches: { Tab: sortir, PageDown: tourner, PageUp: tourner }, epaules: tourner, surDirection: (dx) => { if (rtl()) dx = -dx; if ((dx > 0 && !dos) || (dx < 0 && dos)) tourner(); return true; } });
    });
  }

  return { ouvrir, get ouvert() { return !!ouvert; }, fermer() { ouvert?.(); } };
}
