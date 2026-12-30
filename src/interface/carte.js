/**
 * La carte que l'on déplie (touche M). Deux feuilles : le pays où l'on est, et le monde, de Séville à Damas.
 * On passe de l'une à l'autre à la molette (reculer, s'approcher), avec Tab, ou par le bouton.
 * Choisir un lieu où l'on est déjà allé propose le voyage ; c'est ctx.voyage qui décide s'il est possible.
 */
import { creer, toile, tracerEtoile, etoile } from './ornements.js';
import { planchePays, projeter, placeDe, tailleDe, estNomme, LE_PAYS, L, H } from './carte_pays.js';
import { plancheMonde, projeterMonde } from './carte_monde.js';
import { VILLES } from './carte_monde_donnees.js';
import { REGION } from '../regions/region.js';
import { tr, rtl, citer } from '../langue/langue.js';

export { projeter };

const PASTILLES = {
  toi: '<path d="M15 3 23 26 15 21 7 26Z" fill="#1d4f9a" stroke="#fff7e0" stroke-width="2"/>', but: '<circle cx="15" cy="15" r="11" fill="none" stroke="#8c2f39" stroke-width="4"/>',
  barq: '<circle cx="15" cy="15" r="8" fill="#a0522d" stroke="#fbf0d6" stroke-width="3"/>', piste: '<path d="M1 15H29" stroke="#a03a2c" stroke-width="4" stroke-dasharray="7 5"/>',
};
const ligne = (p, t) => `<div class="ligne"><span class="pastille"><svg viewBox="0 0 30 30" width="100%">${PASTILLES[p]}</svg></span>${tr(t)}</div>`;
const fouille = () => `<div class="ligne"><span class="pastille" style="color:#e9a21b;font-size:1.6rem">${etoile}</span>${tr('Déjà fouillé')}</div>`;
const COMBIEN = ['deux', 'trois', 'quatre'];

function chargerStyle() {
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('carte.css', import.meta.url).href; document.head.append(l);
}

export function creerCarte(ctx, racine, menus, reglages) {
  chargerStyle();
  let ouverte = null;

  function marquer(c, sud) {
    const g = c.getContext('2d'), e = ctx.recit?.etat, obs = new Set(e?.observations || []);
    g.clearRect(0, 0, L, H);
    const lieux = ctx.terrain.LIEUX || {};
    for (const id of obs) { const l = lieux[id]; if (!l) continue; const [x, y] = projeter(id === 'aqueduc' ? -640 : id === 'oliveraie' ? -470 : l.x, id === 'aqueduc' ? 1100 : l.z, sud); g.fillStyle = '#e9a21b'; tracerEtoile(g, x + tailleDe(id) * 0.44, y - tailleDe(id) * 0.4, 15); g.fill(); g.strokeStyle = '#3a2413'; g.lineWidth = 2; g.stroke(); }
    for (const r of ctx.recit?.reperes || []) {
      const [x, y] = projeter(r.x, r.z, sud);
      if (r.type === 'objectif' || r === ctx.voyage?.cap) { g.strokeStyle = r.type === 'objectif' ? '#8c2f39' : '#2f5468'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 42, 0.3, 6.1); g.stroke(); g.beginPath(); g.arc(x, y, 46, 1.2, 4.4); g.stroke(); }
      else if (r.type === 'cheval') { g.fillStyle = '#a0522d'; g.strokeStyle = '#fbf0d6'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.stroke(); }
    }
    const j = ctx.joueur; if (!j) return;
    const [x, y] = projeter(j.position.x, j.position.z, sud), a = j.angle || 0;
    g.save(); g.translate(x, y); g.rotate(-a + (sud ? 0 : Math.PI)); // angle 0 regarde +Z, donc vers le bas quand le nord est en haut
    g.fillStyle = '#1d4f9a'; g.strokeStyle = '#fff7e0'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -24); g.lineTo(15, 16); g.lineTo(0, 8); g.lineTo(-15, 16); g.closePath(); g.stroke(); g.fill(); g.restore();
  }
  /** Sur le monde, un simple cercle d'encre bleue autour de l'endroit où l'on est. */
  function marquerMonde(c, sud) {
    const g = c.getContext('2d'); g.clearRect(0, 0, L, H);
    const v = VILLES[REGION === 'fes' ? 'fes' : 'tunis'], [x, y] = REGION === 'route' ? projeterMonde(1.6, 35.1, sud) : projeterMonde(v.x, v.y, sud);
    g.strokeStyle = '#1d4f9a'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 47, 0.4, 6); g.stroke(); g.beginPath(); g.arc(x, y, 51, 1.4, 4.2); g.stroke();
  }

  /** @returns {Promise<void>} tenue à la fermeture */
  function ouvrir({ monde = false } = {}) {
    if (ouverte) return Promise.resolve();
    ctx.son?.jouer('page');
    return new Promise((fin) => {
      const el = creer('div', 'ecran', '<div class="voile"></div>'), pl = creer('div', 'planche parchemin grande-carte', '<div class="cadre-carte"></div>'), cadre = pl.firstChild, leg = creer('div', 'legende');
      const feuilles = ['pays', 'monde'].map((n) => { const f = creer('div', `feuille-carte ${n}`), fond = creer('div', 'fond'), vif = toile(L, H), points = creer('div', 'points'); f.append(fond, vif, points); cadre.append(f); return { fond, vif, points }; });
      const haut = creer('div', 'haut-legende'), panneau = creer('div', 'panneau-lieu'), pied = creer('div', 'pied-legende'), peintes = [null, null], sud = () => !!reglages.sudEnHaut;
      let echelle = monde ? 1 : 0, choisi = null, dernier = 0, fermer = null;

      const sortir = () => { if (!ouverte) return; ouverte = null; ctx.son?.jouer('page'); fermer(); fin(); };
      const bEchelle = menus.bouton('', () => changer(1 - echelle)), bFermer = menus.bouton('', sortir);
      const bSud = menus.bouton('', () => { reglages.sudEnHaut = !reglages.sudEnHaut; menus.appliquer('sudEnHaut'); ctx.son?.jouer('page'); peindre(); });
      for (const b of [bEchelle, bSud, bFermer]) b.className = 'bouton'; bFermer.textContent = tr('Replier la carte'); pied.append(bEchelle, bSud, bFermer);
      const viser = (b) => { if (b) ctx.interface?.nav?.viser(b); };

      function peindre() {
        const s = sud(), q = feuilles[echelle];
        const etat = `${s}${rtl()}`; if (peintes[echelle] !== etat) {
          const c = toile(L, H); c.getContext('2d').drawImage(echelle ? plancheMonde(s) : planchePays(ctx, s), 0, 0); q.fond.replaceChildren(c); peintes[echelle] = etat; semer(q.points, s);
        }
        if (echelle) marquerMonde(q.vif, s); else marquer(q.vif, s);
        bSud.textContent = tr(s ? 'Remettre le nord en haut' : 'Comme al-Idrissi'); bEchelle.textContent = tr(echelle ? 'Revenir au pays' : 'Voir le monde');
        haut.innerHTML = echelle ? `<h2>${tr('Le monde')}</h2><p>${tr('Tout ce que Tunis sait du reste. Les villes pâles attendent.')}</p>`
          : `<h2>${tr(LE_PAYS.titre)}</h2><p>${tr(LE_PAYS.mot)}</p>${ligne('toi', 'Toi')}${ligne('but', 'Où aller')}${ligne('barq', 'Barq')}${REGION === 'ifriqiya' ? fouille() : ''}${ligne('piste', 'Piste')}`;
      }
      function point(id, x, y, t, nom, classe) {
        const b = creer('button', `point ${classe}`); b.dataset.nav = ''; b.dataset.lieu = id; b.setAttribute('aria-label', tr(nom));
        b.style.cssText = `left:${(x / L) * 100}%;top:${(y / H) * 100}%;width:${(t / L) * 100}%`; b.addEventListener('click', () => { ctx.son?.jouer('valider'); choisi = id; montrerLieu(id); }); return b;
      }
      function semer(zone, s) {
        zone.replaceChildren();
        if (echelle) { for (const id in VILLES) { const v = VILLES[id], [x, y] = projeterMonde(v.x, v.y, s); zone.append(point(id, x, y, v.t * 1.25, v.nom, v.region ? 'vive' : 'voilee')); } return; }
        for (const l of Object.values(ctx.terrain.LIEUX || {})) if (estNomme(l.id)) { const [x, y] = placeDe(l, s); zone.append(point(l.id, x, y, Math.max(74, tailleDe(l.id)), l.nom, ctx.voyage?.lieuxConnus.has(l.id) ? 'connu' : 'inconnu')); }
      }

      /** Une façon de partir. Le héros peut refuser : sa raison remplace alors la phrase du panneau. */
      function depart(zone, dit, texte, note, region, lieu, mode) {
        const b = menus.bouton('', () => {
          const non = ctx.voyage.refus(region !== REGION);
          if (non) { dit.textContent = citer(tr(non)); dit.className = 'refus'; return; }
          sortir(); setTimeout(() => ctx.voyage.aller(region, lieu, mode), 420);
        });
        b.className = 'bouton depart'; b.innerHTML = '<b></b><i></i>'; b.firstChild.textContent = tr(texte); b.lastChild.textContent = tr(note); zone.append(b); return b;
      }
      /** Le panneau : un nom, une phrase, et au plus deux façons de partir (une fois le lieu choisi). */
      function montrerLieu(id) {
        const fixe = choisi === id, titre = creer('h3'), dit = creer('p'), zone = creer('div', 'departs'), dire = (c, t) => { const p = creer('p', c); p.textContent = tr(t); zone.append(p); };
        panneau.replaceChildren(titre, dit, zone);
        if (echelle) {
          const v = VILLES[id], a = creer('span'), b = creer('span', 'ar'); a.textContent = rtl() ? v.ar : v.nom; b.textContent = v.ar; b.lang = 'ar'; b.dir = 'rtl'; titre.append(a); if (!rtl()) titre.append(b); dit.textContent = tr(v.dit);
          if (!v.region) dire('voile-dit', 'On n’y va pas encore.'); else if (v.region === REGION) dire('voile-dit', 'Tu y es.'); else if (fixe) {
            dire('avis', v.region === 'fes' ? 'Fès, 1354 : c’est plus loin dans ton histoire. Ta partie t’attend ici, telle quelle.' : 'Tu retrouves ta partie là où tu l’avais laissée.');
            const r = REGION === 'route' ? null : depart(zone, dit, 'Prendre la route', 'à cheval, quelques minutes', v.region, null, 'route');
            const c = depart(zone, dit, 'Laisser passer la route', 'vingt-sept jours, d’un trait d’encre', v.region, null, 'carte'); viser(r ?? c);
          }
          return;
        }
        const l = ctx.terrain.LIEUX[id], p = ctx.joueur.position, d = Math.hypot(p.x - l.x, p.z - l.z), h = 0.4 + d / 900; titre.textContent = tr(l.nom);
        if (d < 70) { dit.textContent = tr('Tu y es.'); return; }
        if (!ctx.voyage?.lieuxConnus.has(id)) { dit.textContent = tr('Tu n’y es jamais allé. Il faudra t’y rendre toi-même, la première fois.'); return; }
        dit.textContent = tr(h < 1 ? 'À moins d’une heure.' : h < 1.75 ? 'À une bonne heure.' : `À ${COMBIEN[Math.min(2, Math.round(h) - 2)]} heures, sans se presser.`);
        if (fixe) { viser(depart(zone, dit, 'Chevaucher', 'le cap sur ta boussole', REGION, id, 'route')); depart(zone, dit, 'Laisser passer la route', 'l’heure avance', REGION, id, 'carte'); }
      }

      function changer(vers) {
        const t = performance.now(); if (vers === echelle || t - dernier < 520) return; dernier = t;
        echelle = vers; choisi = null; panneau.replaceChildren(); peindre(); pl.classList.toggle('au-monde', !!vers); ctx.son?.jouer('page'); viser(bEchelle);
      }
      cadre.addEventListener('wheel', (e) => { e.preventDefault(); if (Math.abs(e.deltaY) > 8) changer(e.deltaY > 0 ? 1 : 0); }, { passive: false });
      leg.append(haut, panneau, creer('div', 'ressort'), pied); pl.append(leg); el.append(pl); pl.classList.toggle('au-monde', !!echelle); peindre();
      ouverte = sortir;
      fermer = menus.montrer(el, {
        premier: bEchelle, touches: { KeyM: sortir, Semicolon: sortir, Tab: () => changer(1 - echelle) }, epaules: (s) => changer(s > 0 ? 1 : 0),
        surAnnuler: () => { if (!choisi) { sortir(); return; } choisi = null; panneau.replaceChildren(); viser(bEchelle); },
        surVise: (n) => { const id = n?.dataset?.lieu; if (id && id !== choisi) { choisi = null; montrerLieu(id); } },
      });
    });
  }

  return {
    get ouverte() { return !!ouverte; },
    /** Prépare l'image à l'avance (à appeler pendant le chargement). */
    preparer() { planchePays(ctx, !!reglages.sudEnHaut); },
    ouvrir,
    fermer() { if (ouverte) ouverte(); },
  };
}
