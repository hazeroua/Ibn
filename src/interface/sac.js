/**
 * L'écran du sac : souris, clavier et manette au-dessus de l'étoffe (objets/etoffe.js).
 *
 *   const ecran = creerEcranSac(ctx);
 *   await ecran.ouvrir({ objets: [{ id, n }], demande?: { qui, texte, accepte? } })
 *     → { id, geste: 'tenir' | 'montrer' } ou null si l'on referme
 * Viser puis E : prendre en main. Bouger la souris, ou les directions : tourner. E encore : le garder. Échap : reposer, puis refermer.
 */
import { creer } from './ornements.js';
import { creerEtoffe } from '../objets/etoffe.js';
import { OBJETS } from '../objets/definitions.js';
import { PERSONNAGES } from '../recit/donnees/personnages.js';
import { tr, citer } from '../langue/langue.js';

/** Une écriture de main : chaque lettre monte, descend et penche un peu. */
function ecrire(p, texte, vite) {
  texte = tr(texte); p.replaceChildren(); p.setAttribute('aria-label', texte); let i = 0;
  for (const mot of texte.replace(/« /g, '«\u00a0').replace(/ (?=[»;:?!])/g, '\u00a0').split(/( +)/)) {
    const s = creer('span'); s.textContent = mot; const g = Math.sin((i + mot.length) * 12.9898) * 43758.5453, h = g - Math.floor(g); s.style.transform = `translateY(${((h - 0.5) * 0.09).toFixed(3)}em) rotate(${((h - 0.5) * 2.6).toFixed(2)}deg)`; s.style.setProperty('--d', `${(i * (vite ? 0.012 : 0.022)).toFixed(2)}s`); p.append(s); i += mot.length;
  }
  p.classList.remove('neuf'); void p.offsetWidth; p.classList.add('neuf');
}

export function creerEcranSac(ctx) {
  const lien = document.createElement('link'); lien.rel = 'stylesheet'; lien.href = new URL('sac.css', import.meta.url).href; document.head.append(lien);
  const racine = ctx.interface.racine, nav = ctx.interface.nav, etoffe = creerEtoffe(ctx);
  const el = creer('div', 'sac cache', '<div class="demande"></div><div class="etiquette cache"></div><div class="mot cache"><h3></h3><p class="ligne"></p><p class="dos"></p></div><div class="gestes"></div>'); racine.append(el);
  const [demandeEl, etiquette, mot, titre, ligne, dos, gestes] = ['.demande', '.etiquette', '.mot', '.mot h3', '.ligne', '.dos', '.gestes'].map((s) => el.querySelector(s));
  let actif = false, finir = null, demande = null, stock = [], retourne = false, sortie = 0, images = 0; const v = { x: 0, y: 0 }, vus = new Set(ctx.sauvegarde?.lire?.('sac_dos') ?? []);
  const nom = (id) => { const n = stock.find((s) => s.id === id)?.n ?? 1, d = OBJETS[id]; return tr(n > 1 && d.pluriel ? `${d.pluriel}, ${n}` : d.nom); };

  function boutons() {
    const l = etoffe.pris ? [[demande ? 'Le montrer' : 'Le garder en main', 'E', garder], ['Le reposer', 'Échap', reposer]] : [[demande ? 'Ne rien montrer' : 'Refermer', 'I', () => fermer(null)]];
    gestes.replaceChildren(...l.map(([t, k, f]) => { const b = creer('button'), s = creer('span', 'touche'); s.textContent = ctx.entrees?.manette ? { E: 'X', I: 'B', Échap: 'B' }[k] : tr(k); b.append(s, tr(t)); b.addEventListener('click', (e) => { e.stopPropagation(); f(); }); return b; }), ...(etoffe.pris ? [Object.assign(creer('span', 'sourd'), { textContent: tr(ctx.entrees?.manette ? 'Stick : le tourner' : 'Bouger la souris : le tourner') })] : []));
  }
  function viser(id) { if (id === etoffe.vise) return; etoffe.viser(id); el.classList.toggle('vise-objet', !!id); if (id) { etiquette.textContent = nom(id); ctx.son?.jouer('survol'); } etiquette.classList.toggle('cache', !id); }
  function prendre(id) {
    if (!id || etoffe.pris || etoffe.ouvert < 0.8) return; etoffe.prendre(id); retourne = false; etiquette.classList.add('cache'); el.classList.add('en-main'); const d = OBJETS[id]; titre.textContent = nom(id); ecrire(ligne, d.ligne); dos.replaceChildren(); if (vus.has(id)) { retourne = true; ecrire(dos, d.dos, true); }
    mot.classList.remove('cache'); ctx.son?.jouer('prendre', { volume: 0.7 }); ctx.son?.jouer('plume', { delai: 0.15, volume: 0.6 }); boutons();
  }
  function reposer() { if (!etoffe.pris) { fermer(null); return; } const id = etoffe.pris; etoffe.prendre(null); mot.classList.add('cache'); el.classList.remove('en-main'); ctx.son?.jouer('tissu'); etoffe.viser(null); viser(id); boutons(); }
  function garder() { if (etoffe.pris) fermer({ id: etoffe.pris, geste: demande ? 'montrer' : 'tenir' }); }
  function fermer(r) {
    if (!actif || !finir) return; const f = finir; finir = null; sortie = 0.22; el.classList.add('cache'); mot.classList.add('cache'); ctx.son?.jouer('etoffe'); nav.fermer(ecran);
    setTimeout(() => { actif = false; ctx.sceneActive = null; ctx.cameraActive = null; ctx.ralenti = 1; ctx.interface.hudVisible?.(true); f(r); }, 200);
  }
  const ecran = {
    el, libre: true, touches: { KeyI: () => fermer(null), KeyL: () => {} },
    surValider() { if (etoffe.pris) garder(); else prendre(etoffe.vise ?? etoffe.voisin(null, 0, 0)); return true; },
    surAnnuler: () => reposer(),
    surDirection(dx, dy) { if (etoffe.pris) etoffe.tourner(dx * 0.6, dy * 0.45); else viser(etoffe.voisin(etoffe.vise, dx, dy)); return true; },
  };
  el.addEventListener('pointermove', (ev) => {
    if (!actif || !finir) return; if (etoffe.pris) { etoffe.tourner(ev.movementX * 0.0085, ev.movementY * 0.0065); return; }
    if (ev.target.closest('.gestes')) return; viser(etoffe.pointer((ev.clientX / innerWidth) * 2 - 1, 1 - (ev.clientY / innerHeight) * 2));
  });
  el.addEventListener('click', (ev) => { if (!actif || !finir || ev.target.closest('.gestes')) return; if (!etoffe.pris) prendre(etoffe.pointer((ev.clientX / innerWidth) * 2 - 1, 1 - (ev.clientY / innerHeight) * 2)); });
  el.addEventListener('contextmenu', (ev) => { ev.preventDefault(); if (etoffe.pris) reposer(); });

  return {
    etoffe, el, get actif() { return actif; },
    /** Pour les essais et les scènes : agit comme les touches. */
    viser, prendre, reposer, garder, fermer: () => fermer(null),
    ouvrir({ objets, demande: q = null } = {}) {
      if (actif) return Promise.resolve(null);
      actif = true; demande = q; stock = objets; demandeEl.replaceChildren(); if (q?.texte) { if (q.qui) { const b = creer('b'); b.textContent = tr(PERSONNAGES[q.qui]?.nom ?? q.qui); demandeEl.append(b); } demandeEl.append(q.qui ? citer(tr(q.texte)) : tr(q.texte)); }
      etiquette.classList.add('cache'); mot.classList.add('cache'); el.classList.remove('en-main', 'vise-objet'); etoffe.etaler(objets); boutons(); images = 0; ctx.ralenti = 0.1; ctx.interface.hudVisible?.(false); ctx.son?.jouer('etoffe'); ctx.son?.jouer('cuir'); el.classList.remove('cache'); nav.ouvrir(ecran);
      return new Promise((f) => { finir = f; });
    },
    /** Une fois par image, en temps réel ; le monde derrière est photographié une seule fois, à l’ouverture, puis on ne dessine plus que l’étoffe. */
    maj(dt) {
      if (!actif) return; etoffe.maj(dt); if (!images++) etoffe.photographier(); ctx.sceneActive = etoffe.scene; ctx.cameraActive = etoffe.camera;
      if (etoffe.pris && !retourne && etoffe.dos) { retourne = true; ecrire(dos, OBJETS[etoffe.pris].dos); ctx.son?.jouer('plume'); vus.add(etoffe.pris); ctx.sauvegarde?.ecrire?.('sac_dos', [...vus]); }
      if (etoffe.vise && !etoffe.pris) { const p = etoffe.places.get(etoffe.vise), q = p.groupe.position; projeter(q.x, q.y, q.z + Math.min(0.13, p.taille * 0.85)); etiquette.style.left = `${v.x}px`; etiquette.style.top = `${v.y}px`; }
      void sortie;
    },
  };
  function projeter(x, y, z) { const c = etoffe.camera, m = c.matrixWorldInverse.elements, p = c.projectionMatrix.elements, X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Z = m[2] * x + m[6] * y + m[10] * z + m[14]; v.x = ((X * p[0]) / -Z * 0.5 + 0.5) * innerWidth; v.y = (0.5 - (Y * p[5]) / -Z * 0.5) * innerHeight; }
}
