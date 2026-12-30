/**
 * Assemble l'interface. `creerInterface(ctx)` se branche sur document.body
 * et ne garde aucun état du jeu : elle lit ctx et émet des événements.
 */
import { creer, etoile, poserParchemin, attendre } from './ornements.js';
import { creerNavigation } from './navigation.js';
import { creerHud } from './hud.js';
import { creerDialogue } from './dialogue.js';
import { creerMenus, lireReglages } from './menus.js';
import { creerCarte } from './carte.js';
import { creerCarnet } from './carnet.js';
import { creerAppris } from './appris.js';
import { debit, tempsDeLecture } from './debit.js';
import { PERSONNAGES } from '../recit/donnees/personnages.js';
import { tr, langue, LANGUES } from '../langue/langue.js';

function chargerStyles() {
  return Promise.all(['style.css', 'ecrans.css'].map((f) => new Promise((ok) => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL(f, import.meta.url).href;
    l.onload = l.onerror = ok; document.head.append(l);
  })));
}

export function creerInterface(ctx) {
  const racine = creer('div'); racine.id = 'ibn'; racine.dir = LANGUES[langue()].sens; racine.lang = langue(); racine.style.visibility = 'hidden';
  document.body.append(racine); poserParchemin(racine);
  const pret = chargerStyles().then(() => Promise.all(['600 20px "Reem Kufi"', '20px Amiri', 'italic 20px Amiri', '700 20px Amiri', '20px "Amiri Arabe"'].map((f) => document.fonts.load(f, f.includes('Arabe') ? 'ابن' : langue() === 'ar' ? 'abc ابن' : 'abc')))).catch(() => {}).then(() => { racine.style.visibility = ''; });

  const reglages = lireReglages(ctx), nav = creerNavigation(ctx), appris = creerAppris(ctx);
  // Ordre d'empilement : HUD, cinéma, fondu, cartons, dialogue, écrans.
  const hud = creerHud(ctx, racine, appris);
  const cine = creer('div', 'couche cine', '<div class="bande haut"></div><div class="bande bas"></div>');
  const fond = creer('div', 'couche fondu'), carton = creer('div', 'couche carton');
  const paroles = creer('div', 'couche cine-textes', '<div class="sous-titre cache"></div><div class="passer"><span>' + tr('Maintenir Espace pour passer') + '</span><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" stroke="#fff4"/><circle class="arc" cx="20" cy="20" r="16" stroke="#f0cf86" pathLength="1" stroke-dasharray="0 1"/></svg></div>');
  racine.append(cine, fond, carton, paroles);
  const dlg = creerDialogue(ctx, racine, nav), menus = creerMenus(ctx, racine, nav, reglages);
  const carte = creerCarte(ctx, racine, menus, reglages), carnet = creerCarnet(ctx, racine, menus, nav);
  const st = paroles.querySelector('.sous-titre'), passer = paroles.querySelector('.passer'), arc = paroles.querySelector('.arc'), motPasser = passer.querySelector('span');
  const question = creer('div', 'couche derniere cache', '<div><p></p></div>'); racine.insertBefore(question, fond);
  let dit = null, tDit = 0, allureDit = 1, opacite = 0, jeton = 0, minPasser = 0, hudMasque = false;
  const vus = { carnet: true, carte: true, pause: true };

  /** Confort : lu par les cinématiques, la caméra et la feuille de style. */
  const confort = () => { ctx.confort = { secousses: reglages.secousses, texte: reglages.texte }; racine.style.setProperty('--k', reglages.texte); };
  confort(); ctx.evenements?.on('reglages', confort);

  for (const k of ['general', 'musique', 'effets', 'ambiance', 'voix']) ctx.son?.regler?.(k, reglages[k]); ctx.voix?.activer(reglages.parler);

  /** Front montant d'une touche du jeu, insensible à une touche restée enfoncée. */
  function front(nom) { const v = !!(ctx.entrees && ctx.entrees[nom]), f = v && !vus[nom]; vus[nom] = v; return f; }

  const api = {
    pret, reglages, racine, nav,
    /** Un écran (menu, carte, dialogue…) retient-il le jeu ? */
    get ouvert() { return nav.ouvert; },
    get dialogueActif() { return dlg.actif; },
    get enPause() { return menus.enPause; },
    discret: hud.discret, async dialogue(lignes, o) { hud.discret(true); try { return await dlg.dialogue(lignes, o); } finally { if (!dlg.actif) hud.discret(false); } }, avancerDialogue: dlg.avancer, fermerDialogue: dlg.fermer,
    choix: (qui, texte, options) => api.dialogue([{ qui, texte, choix: options.map((o) => (typeof o === 'string' ? { texte: o } : o)) }]),
    objectif: hud.objectif, detailObjectif: hud.detail, invite: hud.invite, aide: hud.aide, sait: (action) => appris.sait(action === 'observer' ? 'C' : action), observation: hud.observation,
    /** Une phrase entendue ou pensée. `murmure` : parole d'un inconnu, que le joueur peut couper dans les réglages. */
    rumeur(qui, texte, duree, { murmure = false } = {}) { if (murmure && !reglages.murmures) return; const v = murmure ? null : ctx.voix?.dire(qui, texte); texte = tr(texte); hud.rumeur(tr(PERSONNAGES[qui]?.nom || qui), texte, Math.max(duree || 0, tempsDeLecture(texte, qui), v ? v.reste + 0.6 : 0)); },
    /** Une ligne d'encre qui s'efface : ce qu'il vient de voir ou de se demander. `sous` : ce qu'il y gagne. */
    encre: hud.encre, contempler: hud.contempler,
    /** En relançant la partie : la dernière question, seule sur le paysage. Se résout quand le joueur bouge. */
    async derniereQuestion(texte) {
      texte = tr(texte); question.querySelector('p').textContent = texte; hudMasque = true; hud.visible(false);
      const t0 = performance.now(), long = (tempsDeLecture(texte) + 3.5) * 1000; let parti = false; const partir = () => { if (performance.now() - t0 > 900) parti = true; };
      addEventListener('keydown', partir); addEventListener('pointerdown', partir);
      await attendre(300); question.classList.remove('cache');
      while (!parti && performance.now() - t0 < long) { await attendre(60); if (ctx.entrees?.valider || ctx.entrees?.annuler) partir(); }
      removeEventListener('keydown', partir); removeEventListener('pointerdown', partir);
      question.classList.add('cache'); await attendre(700); hudMasque = false; hud.visible(true);
    },
    /** @param {number} vers 0 (visible) à 1 (couvert) */
    fondu(vers, duree = 0.8, couleur) {
      const moi = ++jeton, de = opacite, t0 = performance.now();
      if (couleur) fond.style.background = couleur;
      return new Promise((fin) => {
        const pas = () => {
          if (moi !== jeton) { fin(); return; }
          const t = duree <= 0 ? 1 : Math.min(1, (performance.now() - t0) / (duree * 1000)); opacite = de + (vers - de) * (t * t * (3 - 2 * t)); fond.style.opacity = opacite;
          if (t < 1) setTimeout(pas, 16); else fin();
        };
        pas();
      });
    },
    get opaciteFondu() { return opacite; },
    bandes(b) { cine.classList.toggle('actif', b); hudMasque = b; hud.visible(!b); if (b) hud.observation(null); },
    hudVisible(b) { hudMasque = !b; hud.visible(b); },
    /** Sous-titre de cinématique ; sans `qui`, c'est la voix du récit. */
    sousTitre(o) {
      if (!o) { st.classList.add('cache'); dit = null; return; }
      st.className = `sous-titre${o.qui ? '' : ' recit'}`; st.replaceChildren(); const texte = tr(o.texte);
      if (o.qui) { const b = creer('b'); b.textContent = tr(PERSONNAGES[o.qui]?.nom || o.qui); st.append(b); }
      // Les mots arrivent au débit de celui qui parle ; la phrase tient sa place dès le départ
      const vu = creer('span'), reste = creer('span', 'reste'); reste.textContent = texte; st.append(vu, reste);
      const d = debit(texte, o.qui); dit = { d, vu, reste, texte, n: 0 }; tDit = 0; allureDit = o.voix ? d.duree / Math.max(0.3, o.voix) : Math.max(1, d.duree / Math.max(0.6, (o.duree || 99) - 0.8));
    },
    /** Anneau « maintenir pour passer » ; null le cache. */
    passer(p) {
      if (p === null) { passer.classList.remove('visible'); arc.setAttribute('stroke-dasharray', '0 1'); return; }
      if (p === 0 && appris.sait('passer')) return;
      motPasser.style.display = appris.sait('passer') ? 'none' : ''; if (p >= 1) appris.noter('passer');
      arc.setAttribute('stroke-dasharray', `${p} 1`); passer.classList.add('visible');
      clearTimeout(minPasser); minPasser = setTimeout(() => passer.classList.remove('visible'), 2600);
    },
    /** Un carton qui reste jusqu'à ce qu'on appelle la fonction rendue. */
    ouvrirCarton(titre, { sous = '', jour = false } = {}) {
      carton.classList.toggle('jour', jour);
      carton.innerHTML = `<div>${etoile}<h2></h2><p></p></div>`; carton.querySelector('h2').textContent = tr(titre); carton.querySelector('p').textContent = tr(sous);
      carton.getBoundingClientRect(); carton.classList.add('visible'); return async () => { carton.classList.remove('visible'); await attendre(1400); };
    },
    async carton(titre, { duree = 4, ...o } = {}) { const fermer = this.ouvrirCarton(titre, o); await attendre(duree * 1000); await fermer();
    },
    titre: menus.titre, fermerTitre: menus.fermerTitre, pause: menus.pause, ouvrirReglages: menus.reglages, chargement: menus.chargement,
    carte: carte.ouvrir, carnet: carnet.ouvrir, fermerCarnet: carnet.fermer, fermerCarte: carte.fermer, preparerCarte: carte.preparer,
    maj(dt) {
      ctx.recit?.moteur?.acteurs?.exposer?.(); hud.maj(dt); appris.maj(!nav.ouvert && !hudMasque && !ctx.recit?.occupe, hud.invitee);
      if (dit) { tDit += dt * allureDit; const n = dit.d.lu(tDit); if (n !== dit.n) { dit.n = n; dit.vu.textContent = dit.texte.slice(0, n); dit.reste.textContent = dit.texte.slice(n); } if (n >= dit.texte.length) dit = null; }
      const c = front('carnet'), m = front('carte'), p = front('pause');
      if (nav.ouvert || hudMasque || ctx.recit?.occupe) return;
      if (c) carnet.ouvrir(); else if (m) carte.ouvrir(); else if (p) menus.pause();
    },
  };
  // Sortir du verrouillage de la souris (Échap) vaut pause : le navigateur avale la touche.
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement) return;
    setTimeout(() => { if (!document.pointerLockElement && !nav.ouvert && !hudMasque && !ctx.recit?.occupe && ctx.recit?.demarre && document.hasFocus()) menus.pause(); }, 60);
  });
  return api;
}
