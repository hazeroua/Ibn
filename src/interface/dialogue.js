/** Dialogues : la caméra montre le visage, l'écran ne porte que la parole et les choix. */
import { creer, etoile } from './ornements.js';
import { debit } from './debit.js';
import { PERSONNAGES } from '../recit/donnees/personnages.js';
import { tr, deuxPoints, citer } from '../langue/langue.js';

export function creerDialogue(ctx, racine, nav) {
  const el = creer('div', 'dialogue cache', `
    <div class="bulle"><div class="nom"><span></span><small></small></div><div class="texte"></div><div class="choix"></div><div class="aparte cache"></div><div class="suite">${etoile}</div></div>`);
  racine.append(el);
  const [nom, titre, texte, choix, suite, aparte] = ['.nom span', '.nom small', '.texte', '.choix', '.suite', '.aparte'].map((s) => el.querySelector(s));
  let ecriture = null, minVif = 0, minAparte = 0, avancer = null, actif = false, rompre = null, serie = 0;

  const ecran = {
    el, souris: false, chiffres: true, libre: true,
    surValider(n) { if (n && choix.contains(n)) return false; if (avancer) avancer(); return true; },
  };
  // Tant que la souris est capturée par le jeu, le clic arrive au canevas : on l'écoute partout.
  window.addEventListener('pointerdown', (ev) => { if (actif && !ev.target.closest?.('.choix') && avancer) { ev.preventDefault(); avancer(); } }, true);

  /** Pose le texte mot à mot ; renvoie une promesse tenue quand le joueur passe à la suite. `vif` : on enchaîne tout seul.
   * `voix` : c'est elle qui donne l'allure ; à la fin elle enchaîne, et un appui la coupe pour passer à la suite. */
  function ecrire(t, attendreSuite, qui, vif, voix) {
    return new Promise((fin) => {
      let i = 0; const debut = performance.now(), d = debit(t, qui);
      const vu = creer('span'), reste = creer('span', 'reste'); texte.replaceChildren(vu, reste);
      suite.style.display = 'none';
      const passer = () => { voix.couper(); complet(); avancer?.(); };
      const complet = () => { clearInterval(ecriture); ecriture = null; vu.textContent = t; reste.textContent = ''; if (attendreSuite) { if (voix) minVif = setTimeout(() => avancer?.(), vif ? 180 : 480); else if (vif) minVif = setTimeout(() => avancer?.(), 500 + t.length * 13); else suite.style.display = ''; avancer = () => { avancer = null; clearTimeout(minVif); if (!vif && !voix) ctx.son?.jouer('dialogue'); fin(); }; } else { avancer = null; fin(); } };
      reste.textContent = t; avancer = voix ? passer : complet;
      ecriture = setInterval(() => {
        if (voix?.fini) { complet(); return; }
        const n = voix ? Math.min(t.length - 1, d.lu(Math.max(0, voix.t) / voix.duree * d.duree)) : d.lu((performance.now() - debut) / 1000); if (n === i) return; i = n;
        vu.textContent = t.slice(0, i); reste.textContent = t.slice(i);
        if (i >= t.length) complet();
      }, 30);
    });
  }

  /** Quelqu'un souffle une réponse pendant qu'on hésite. */
  function souffler(s) {
    clearTimeout(minAparte); aparte.classList.add('cache'); if (!s) return;
    minAparte = setTimeout(() => {
      const b = creer('b'); b.textContent = tr(PERSONNAGES[s.qui]?.nom || s.qui) + deuxPoints(); aparte.replaceChildren(b, citer(tr(s.texte))); aparte.classList.remove('cache');
      ctx.voix?.dire(s.qui, s.texte); ctx.evenements?.emettre('aparte', s);
    }, (s.apres || 0) * 1000);
  }

  function demander(options, s) {
    return new Promise((fin) => {
      souffler(s);
      avancer = null; suite.style.display = 'none';
      const verrou = nav.rendreSouris();
      choix.replaceChildren(...options.map((o, i) => {
        const b = creer('button'); b.dataset.nav = ''; b.dataset.n = i + 1; b.textContent = tr(o.texte);
        b.addEventListener('click', () => {
          choix.replaceChildren(); souffler(null); ecran.vise = null; ctx.son?.jouer('valider');
          if (verrou) nav.reprendreSouris();
          fin(i);
        }, { once: true });
        return b;
      }));
      nav.viser(choix.firstChild);
    });
  }

  async function jouer(lignes, resultat, surLigne) {
    for (const l of lignes) {
      if (!l) continue;
      if (typeof l.si === 'function' && !l.si(ctx.recit?.etat)) continue;
      const p = PERSONNAGES[l.qui] || { nom: l.qui || '', titre: '' };
      if (l.qui !== undefined) { nom.textContent = tr(p.nom); titre.textContent = tr(p.titre || ''); }
      if (surLigne) surLigne(l);
      const voix = ctx.voix?.courante(l.qui, l.texte) ?? ctx.voix?.dire(l.qui, l.texte) ?? null;
      ctx.evenements?.emettre('replique', { qui: l.qui, texte: l.texte, geste: l.geste });
      await ecrire(tr(l.texte), !l.choix, l.qui, l.vif, voix);
      if (l.choix) {
        const i = await demander(l.choix, l.souffle), c = l.choix[i];
        resultat.valeur = c.valeur ?? i; resultat.index = i;
        if (c.trace) ctx.evenements?.emettre('trace', c.trace);        // la rue s'en souviendra
        const apres = typeof c.suite === 'function' ? c.suite() : c.suite; if (apres) await jouer(apres, resultat, surLigne);
      }
    }
  }

  return {
    get actif() { return actif; },
    /**
     * @param {{qui:string, texte:string, geste?:string, choix?:{texte:string, valeur?:any, suite?:object[]}[]}[]} lignes
     * @returns {Promise<any>} valeur du dernier choix
     */
    async dialogue(lignes, { surLigne } = {}) {
      const moi = serie;
      while (actif) await new Promise((r) => setTimeout(r, 60));
      if (moi !== serie) return undefined;                      // la partie a été quittée pendant l’attente
      actif = true; el.classList.remove('cache'); nav.ouvrir(ecran);
      const r = { valeur: undefined };
      const coupure = new Promise((ok) => { rompre = ok; });
      try { await Promise.race([ctx.voix?.preparer(lignes), coupure]); if (moi === serie) await Promise.race([jouer(lignes, r, surLigne), coupure]); } finally {
        rompre = null; ctx.voix?.couper(); clearInterval(ecriture); clearTimeout(minVif); souffler(null); avancer = null; choix.replaceChildren(); el.classList.add('cache'); actif = false; nav.fermer(ecran);
        ctx.evenements?.emettre('replique', null);
      }
      return r.valeur;
    },
    /** Coupe net le dialogue en cours et ceux qui attendent (retour au titre, saut d’étape). */
    fermer() { serie++; rompre?.(); },
    /** Pour les tests : fait avancer le dialogue d'un cran. */
    avancer(n = 0) { if (!actif) return false; const b = choix.children[n]; if (b) b.click(); else if (avancer) avancer(); return true; },
  };
}
