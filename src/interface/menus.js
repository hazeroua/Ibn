/** Écran titre, pause, réglages, chargement. */
import { HISTOIRE } from '../regions/region.js';
import { creer, etoile, borner } from './ornements.js';
import { tr, rtl, langue, changer, LANGUES } from '../langue/langue.js';

const CLE = 'ibn.reglages';
const DEFAUT = { general: 0.8, musique: 0.7, effets: 0.9, ambiance: 0.8, voix: 0.9, parler: true, sensibilite: 0.5, inverserY: false, qualite: 1, texte: 1, secousses: true, murmures: true, sudEnHaut: false };

export function lireReglages(ctx) {
  const r = { ...DEFAUT, qualite: ctx.qualite ? (ctx.qualite.auto ? 2 : ctx.qualite.niveau) : 1 }; // 2 : le jeu règle lui-même (main.js)
  try { Object.assign(r, JSON.parse(localStorage.getItem(CLE) || '{}')); } catch { /* stockage indisponible */ }
  return r;
}

const COMMANDES = [
  ['Z Q S D', 'se déplacer'], ['Souris', 'regarder'], ['Maj', 'courir, galoper'], ['Espace', 'sauter, grimper'],
  ['E', 'parler, agir'], ['C', 'observer (maintenir)'], ['X', 's’asseoir et regarder'], ['F', 'monter, descendre de cheval'], ['H', 'siffler Barq'],
  ['Tab', 'ouvrir le carnet'], ['M', 'déplier la carte'], ['I', 'ouvrir le sac'], ['L', 'allumer la lanterne'], ['Échap', 'pause'],
];

export function creerMenus(ctx, racine, nav, reglages) {
  /** Ouvre un écran plein ; renvoie une fonction de fermeture. */
  function montrer(el, options = {}) {
    racine.append(el); el.getBoundingClientRect(); el.classList.add('ouvert');
    const e = { el, ...options }; nav.ouvrir(e);
    return (duree = 0.38) => { nav.fermer(e); el.classList.remove('ouvert'); setTimeout(() => el.remove(), (Number(duree) || 0.38) * 1000); };
  }
  const bouton = (texte, fn, note = '') => {
    const b = creer('button', '', `${etoile}<span>${tr(texte)}</span>${note ? `<small>${tr(note)}</small>` : ''}`);
    b.dataset.nav = ''; b.addEventListener('click', () => { ctx.son?.jouer('valider'); fn(); });
    return b;
  };
  const noter = () => { try { localStorage.setItem(CLE, JSON.stringify(reglages)); } catch { /* idem */ } };

  /** Applique un réglage tout de suite, et prévient les autres modules. */
  function appliquer(cle) {
    if (['general', 'musique', 'effets', 'ambiance', 'voix'].includes(cle)) ctx.son?.regler?.(cle, reglages[cle]);
    noter(); ctx.evenements?.emettre('reglages', { ...reglages, change: cle });
  }

  function ligneGlissiere(nom, cle, min = 0, max = 1, montre = (v) => tr(`${Math.round(v * 100)} %`)) {
    const l = creer('div', 'reglage', `<span>${tr(nom)}</span><div class="glissiere"><i></i>${etoile}</div><span class="valeur"></span>`); l.dataset.nav = '';
    const g = l.querySelector('.glissiere'), peindre = () => { const p = ((reglages[cle] - min) / (max - min)) * 100; g.firstChild.style.width = `${p}%`; const e = g.querySelector('.etoile').style; e.left = rtl() ? 'auto' : `${p}%`; e.right = rtl() ? `${p}%` : 'auto'; l.lastChild.textContent = montre(reglages[cle]); };
    const poser = (v) => { reglages[cle] = Math.round(borner(v, min, max) * 100) / 100; peindre(); appliquer(cle); };
    l.regler = (s) => { poser(reglages[cle] + (s * (max - min)) / 20); ctx.son?.jouer('survol'); };
    g.addEventListener('pointerdown', (ev) => { g.setPointerCapture(ev.pointerId); const v = (x) => { const r = g.getBoundingClientRect(); poser(min + ((rtl() ? r.right - x : x - r.left) / r.width) * (max - min)); }; v(ev.clientX); g.onpointermove = (m) => v(m.clientX); g.onpointerup = () => { g.onpointermove = null; ctx.son?.jouer('survol'); }; });
    l.repeindre = peindre; peindre(); return l;
  }
  function ligneChoix(nom, cle, valeurs) {
    const l = creer('div', 'reglage', `<span>${tr(nom)}</span><div class="segments" style="grid-column: 2 / 4">${valeurs.map((v) => `<span>${tr(v[0])}</span>`).join('')}</div>`); l.dataset.nav = '';
    const s = [...l.querySelectorAll('.segments span')], peindre = () => s.forEach((n, i) => n.classList.toggle('actif', valeurs[i][1] === reglages[cle]));
    const poser = (i) => { reglages[cle] = valeurs[borner(i, 0, valeurs.length - 1)][1]; peindre(); appliquer(cle); ctx.son?.jouer('survol'); };
    s.forEach((n, i) => n.addEventListener('click', () => poser(i)));
    l.regler = (d) => poser(valeurs.findIndex((v) => v[1] === reglages[cle]) + d);
    peindre(); return l;
  }

  /** Chaque langue écrite dans la sienne : on la reconnaît même perdu dans l'autre. */
  function ligneLangue() {
    const codes = Object.keys(LANGUES), l = creer('div', 'reglage', `<span>${tr('Langue')}</span><div class="segments" style="grid-column: 2 / 4">${codes.map((c) => `<span lang="${c}">${LANGUES[c].nom}</span>`).join('')}</div>`); l.dataset.nav = '';
    const s = [...l.querySelectorAll('.segments span')], peindre = () => s.forEach((n, i) => n.classList.toggle('actif', codes[i] === langue()));
    const poser = async (i) => { await changer(codes[borner(i, 0, codes.length - 1)]); peindre(); racine.querySelectorAll('.reglage').forEach((r) => r.repeindre?.()); ctx.son?.jouer('survol'); };
    s.forEach((n, i) => n.addEventListener('click', () => poser(i))); l.regler = (d) => poser(codes.indexOf(langue()) + d); peindre(); return l;
  }

  function ouvrirReglages() {
    return new Promise((fin) => {
      const el = creer('div', 'ecran', '<div class="voile"></div>'), f = creer('div', 'feuille parchemin', `<h2>${tr('Réglages')}</h2>`);
      f.style.width = '66rem';
      const ouiNon = [['Oui', true], ['Non', false]];
      f.append(ligneLangue(), ligneGlissiere('Volume général', 'general'), ligneGlissiere('Musique', 'musique'), ligneGlissiere('Bruitages', 'effets'), ligneGlissiere('Ambiance', 'ambiance'), ...(ctx.voix?.nombre ? [ligneChoix('Voix', 'parler', ouiNon), ligneGlissiere('Volume des voix', 'voix')] : []),   // rien à régler tant qu'aucune prise n'existe
        ligneGlissiere('Sensibilité', 'sensibilite', 0.05, 1), ligneChoix('Inverser la vue', 'inverserY', ouiNon),
        ligneChoix('Qualité', 'qualite', [['Légère', 0], ['Belle', 1], ['Superbe', 2]]), ligneChoix('Taille du texte', 'texte', [['Normale', 1], ['Grande', 1.2], ['Très grande', 1.4]]),
        ligneChoix('Secousses de caméra', 'secousses', ouiNon), ligneChoix('Murmures de la rue', 'murmures', ouiNon));
      const retour = bouton('Retour', () => sortir()); const m = creer('div', 'menu'); m.style.marginTop = '1.4rem'; m.append(retour); f.append(m);
      f.append(creer('div', 'indication', tr('Flèches ou souris pour régler, Échap pour revenir')));
      el.append(f);
      const fermer = montrer(el, { surAnnuler: () => sortir(), surDirection: (dx) => { const v = nav.sommet.vise; if (dx && v && v.regler) { v.regler(rtl() ? -dx : dx); return true; } return false; } });
      const sortir = () => { fermer(); fin(); };
    });
  }

  function ouvrirCommandes() {
    return new Promise((fin) => {
      const el = creer('div', 'ecran', '<div class="voile"></div>'), f = creer('div', 'feuille parchemin', `<h2>${tr('Commandes')}</h2><div class="commandes" style="grid-template-columns: auto 1fr auto 1fr">${COMMANDES.map(([t, m]) => `<span><span class="touches">${t.split(' ').map((k) => `<span class="touche">${tr(k)}</span>`).join(' ')}</span></span><span>${tr(m)}</span>`).join('')}</div>`);
      f.style.width = '86rem'; const m = creer('div', 'menu'); m.append(bouton('Retour', () => sortir())); f.append(m); el.append(f);
      const fermer = montrer(el, { surAnnuler: () => sortir() }); const sortir = () => { fermer(); fin(); };
    });
  }

  let enPause = false, fermerTitre = null;
  return {
    /** Éteint le titre : à appeler quand l'image suivante est prête. */
    fermerTitre(duree = 0.9) { const f = fermerTitre; fermerTitre = null; f?.(duree); },
    reglages: ouvrirReglages,
    get enPause() { return enPause; },
    /**
     * Écran titre. Il reste allumé après le choix, jusqu'à `fermerTitre()`.
     * `surNouvelle` : appelé dès que « Nouvelle partie » est en vue, pour préparer la suite.
     * @returns {Promise<'nouvelle'|'continuer'>}
     */
    titre({ continuer = false, note = '', surNouvelle } = {}) {
      return new Promise((fin) => {
        const el = creer('div', 'ecran titre', `<div class="degrade"></div><div class="bloc"><div class="arabe" lang="ar" dir="rtl">ابن</div><h1>${tr('IBN')}</h1><div class="sous">${tr('Le garçon qui demandait pourquoi')}</div><div class="filet">${etoile}</div><div class="menu"></div></div><div class="pied">${tr('Librement inspiré de la vie d’Ibn Khaldoun')}</div><div class="langues"></div>`);
        const menu = el.querySelector('.menu');
        let choisi = false; const partir = (quoi) => { if (choisi) return; choisi = true; el.classList.add('attend'); fin(quoi); };
        const c = bouton('Continuer', () => partir('continuer'), note), n = bouton('Nouvelle partie', () => effacer());
        // Recommencer efface la sauvegarde : on demande une fois. Un double-clic ne vaut pas réponse, et la question s'oublie seule.
        let pose = 0, minuteur = 0;
        const ecrire = (texte) => { n.querySelector('span').textContent = tr(texte); };
        const oublier = () => { if (!pose) return; clearTimeout(minuteur); pose = 0; ecrire('Nouvelle partie'); };
        const effacer = () => {
          if (choisi) return;
          if (!continuer) { partir('nouvelle'); return; }
          if (!pose) { pose = performance.now(); ecrire('Effacer la partie et recommencer ?'); minuteur = setTimeout(oublier, 5000); return; }
          if (performance.now() - pose > 400) { clearTimeout(minuteur); partir('nouvelle'); }
        };
        if (!HISTOIRE) surNouvelle = null; // pas de film à préparer
        n.surVise = () => surNouvelle?.(); if (continuer) menu.append(c); else surNouvelle?.();
        menu.append(n, bouton('Réglages', () => ouvrirReglages()), bouton('Commandes', () => ouvrirCommandes()));
        const zone = el.querySelector('.langues'), choix = Object.keys(LANGUES).map((c) => { const b = creer('button', '', LANGUES[c].nom); b.lang = c; b.dataset.nav = ''; b.addEventListener('click', async () => { ctx.son?.jouer('valider'); await changer(c); marquer(); }); zone.append(b); return b; }), marquer = () => choix.forEach((b) => b.classList.toggle('actif', b.lang === langue())); marquer();
        ctx.son?.musique?.('titre');
        const fermer = montrer(el, { surVise: (b) => { if (b !== n) oublier(); b?.surVise?.(); }, surValider: () => choisi });
        fermerTitre = (duree) => { el.style.transition = `opacity ${duree}s`; fermer(duree); };
      });
    },
    /** Menu de pause. @returns {Promise<'reprendre'|'titre'>} */
    pause() {
      if (enPause) return Promise.resolve('reprendre');
      enPause = true; ctx.evenements?.emettre('pause', true);
      return new Promise((fin) => {
        const el = creer('div', 'ecran', '<div class="voile"></div>'), f = creer('div', 'feuille parchemin', `<h2>${tr('Pause')}</h2>`), m = creer('div', 'menu');
        const sortir = (r) => { enPause = false; fermer(); ctx.evenements?.emettre('pause', false); if (r === 'titre') ctx.evenements?.emettre('retour_titre'); fin(r); };
        m.append(bouton('Reprendre', () => sortir('reprendre')), bouton('Réglages', () => ouvrirReglages()), bouton('Commandes', () => ouvrirCommandes()), bouton('Revenir au titre', () => sortir('titre')));
        f.append(m, creer('div', 'indication', tr('La partie est enregistrée à chaque étape.'))); el.append(f);
        const fermer = montrer(el, { surAnnuler: () => sortir('reprendre') });
      });
    },
    /** Écran de chargement : chargement(0.4, 'On dresse les murs…') puis chargement(null). */
    chargement: (() => {
      let el = null;
      return (p, texte = '') => {
        if (p === null) { if (el) { const v = el; el = null; v.classList.add('cache'); setTimeout(() => v.remove(), 900); } return; }
        if (!el) { el = creer('div', 'couche chargement', `${etoile}<div class="mot"></div><div class="barre"><i></i></div>`); racine.append(el); }
        el.querySelector('.mot').textContent = tr(texte); el.querySelector('.barre i').style.transform = `scaleX(${p})`;
      };
    })(),
    montrer, bouton, appliquer,
  };
}
