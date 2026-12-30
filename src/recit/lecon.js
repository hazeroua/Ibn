/**
 * La leçon : le cercle d'Ibn Abd al-Salam, une place vide, et quelqu'un qui arrive en retard, babouches à la main.
 * Le cercle est celui de la salle de prière (personnages/priere/journee.js). Quatre élèves et le maître sont ici de vrais
 * personnages, qui rient et se retournent ; ils prennent la place des silhouettes de l'assemblée, qu'on rend en partant.
 */
import * as THREE from 'three';
import { LECON } from './donnees/lecon.js';
import { JOUER } from './jouer.js';
import { babouche, paire } from './objets.js';
import { eclairerVisage, eteindreVisage } from '../personnages/corps/lumiere_visage.js';

const ELEVES = ['younes', 'eleve1', 'eleve2', 'eleve3'], ASSIS = 0.79;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** @param {object} m moteur du récit */
export function creerLecon(m) {
  const { ctx } = m, j = ctx.joueur; let la = false, E = null, caches = [], main = null, montrees = false, tHeros = 0, chute = null, plan = null, tPlan = 0, tRire = 0;
  const P = new THREE.Vector3(), M = new THREE.Vector3(), Y = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Vector3(), camP = new THREE.Vector3(), camV = new THREE.Vector3();
  const pnj = (id) => ctx.pnj.obtenir(id);

  /** Les silhouettes qui occupent nos places s'effacent, tant que la leçon dure. */
  function cacher() {
    const F = ctx.priere?.flux?.fideles; if (!F || caches.length) return; const places = [E.maitre, ...E.voisins];
    for (const f of F) if (f.jour && f.jour.cercle === 0 && places.some((p) => dist(p, f.jour) < 0.3)) caches.push(f);
  }
  function rendre() { for (const f of caches) { f.conduit = false; f.visible = f.etat !== 0; } caches = []; }

  /** Les visages de gros plan du cercle, fabriqués d'avance un par un : sinon la leçon s'arrête à chaque plan. Une erreur ici n'arrête jamais l'histoire. */
  async function preparer() {
    for (const id of ['abd_salam', ...ELEVES]) { await new Promise((ok) => setTimeout(ok, 90)); if (!la) return; try { pnj(id)?.preparer?.(); } catch (e) { console.warn('visage non préparé', id, e); } }
  }

  /** Installe le cercle, ou le range. */
  function installer(oui) {
    if (oui === la) return; la = oui;
    if (!oui) { rendre(); for (const id of ELEVES) ctx.pnj.retirer(id); pnj('abd_salam')?.lever(); if (main) main.visible = false; if (montrees) j.humain.prise('G', null); montrees = false; finir(); return; }
    E = m.ancres.ecole(); cacher();
    const poser = (id, a) => { const p = m.acteurs.placer(id, { ancre: a }); p.regarde = false; p.asseoir(); p.humain?.regarder?.(null); return p; };
    poser('abd_salam', E.maitre); E.voisins.forEach((a, i) => ELEVES[i] && poser(ELEVES[i], a));
    P.set(E.place.x, E.place.y, E.place.z); M.set(E.maitre.x, E.maitre.y, E.maitre.z); Y.set(E.voisins[0].x, E.voisins[0].y, E.voisins[0].z); d.copy(M).sub(P).setY(0).normalize(); s.set(d.z, 0, -d.x);
    if (s.dot(Y.clone().sub(P)) < 0) s.negate();                  // « à côté » veut dire du côté de Younes
  }

  // ---- Les cadres : a, position ; b, point visé ; avancée lente vers le sujet ----
  const en = (v, base, av, cote, h) => v.copy(base).addScaledVector(d, av).addScaledVector(s, cote).setY(base.y + h);
  const PLANS = {
    large: { fov: 46, poser() { en(camP, M, -0.25, -1.5, 1.45); en(camV, P, -0.2, 0.1, 0.95); } },
    debout: { fov: 17, poser() { en(camP, P, 1.55, -0.45, 1.38); en(camV, P, 0, -0.07, 1.52); } },   // coupé à la poitrine : la babouche reste au plan large
    ibn: { fov: 32, poser() { en(camP, P, 1.3, -0.35, 0.92); en(camV, P, 0, 0.05, ASSIS - 0.05); } },
    maitre: { fov: 28, poser() { en(camP, M, -1.2, 0.36, 0.9); en(camV, M, 0, 0.09, ASSIS + 0.1); } },
    voisins: { fov: 34, poser() { camV.copy(P).lerp(Y, 0.5).setY(P.y + ASSIS - 0.06); en(camP, camV, 1.6, 0.1, 0.12); } },
    cercle: { fov: 48, poser() { en(camP, M, 0.05, 0.75, 1.12); en(camV, P, 0.2, 0.3, 0.72); } },
  };
  function cadrer(nom) { if (!PLANS[nom] || plan === nom) return; if (!plan) ctx.cameraJeu?.prendre(); plan = nom; tPlan = 0; PLANS[nom].poser(); ctx.camera.fov = PLANS[nom].fov; ctx.camera.updateProjectionMatrix(); ctx.rendu?.adapter?.(); }
  /** S'il descend encore, le cadre descend avec lui ; assis, la hausse est nulle et le cadre ne bouge plus. */
  const tete = new THREE.Vector3(); let hausse = 0;
  function suivreTete(dt) {
    const t = j.humain?.ancre?.('tete'); if (!t) return; const but = Math.max(0, tete.setFromMatrixPosition(t.matrixWorld).y - P.y - 0.92) * 1.2;
    hausse = tPlan === 0 ? but : hausse + (but - hausse) * (1 - Math.exp(-dt * 9)); if (hausse < 0.002) hausse = 0;
    camP.y = P.y + 0.92 + hausse; camV.y = P.y + ASSIS - 0.05 + hausse;
  }
  function finir() { if (chute) { chute.objet.removeFromParent(); chute = null; } if (plan) { plan = null; eteindreVisage(); ctx.cameraJeu?.reprendre(true); } }

  const tous = (fn) => ELEVES.forEach((id, i) => { const p = pnj(id); if (p) fn(p.humain, i, p); });
  /** Tout le cercle se tourne vers celui qui parle, pas tous ensemble. */
  function suivre(qui) { const h = m.acteurs.humain(qui), t = h?.ancre?.('tete'); if (!t) return; tous((x, i) => { if (x !== h) setTimeout(() => { if (plan) { x.regarder?.(t); x.ressentir?.('ecoute', 0.6); } }, 180 + i * 210); }); for (const id of ['abd_salam', 'ibn']) { const x = m.acteurs.humain(id); if (x && x !== h) x.regarder?.(t); } }
  const oeil = new THREE.Vector3(), FAIRE = {
    /** Une babouche lui échappe. Tout le monde se retourne. */
    tombe() {
      const o = babouche(); chute = { objet: o, t: 0, x: P.x + s.x * 0.2 - d.x * 0.1, z: P.z + s.z * 0.2 - d.z * 0.1, tape: false }; ctx.scene.add(o); if (main) main.children[0].visible = false; faire(0);
      oeil.copy(P).setY(P.y + 1.5); setTimeout(() => { tous((h) => h.regarder?.(oeil)); pnj('abd_salam')?.humain?.regarder?.(oeil); }, 420);
    },
    asseoir() { j.jouerGeste('assis'); oeil.setY(P.y + ASSIS); },
    pencher() { j.humain?.regarder?.(new THREE.Vector3(Y.x, Y.y + ASSIS, Y.z)); pnj('younes')?.humain?.regarder?.(new THREE.Vector3(P.x, P.y + ASSIS, P.z)); },
    /** Le fou rire qu'on étouffe : chacun son tour, la tête baissée. */
    rire() { tRire = 3; tous((h, i) => setTimeout(() => { h.humeur?.('joie'); h.geste?.('rire'); }, 250 + i * 230)); ctx.son?.jouer('foule', { volume: 0.22, hauteur: 1.4, distance: 5 }); },
    silence() { tous((h) => { h.humeur?.(null); h.regarder?.(oeil); }); j.humain?.regarder?.(new THREE.Vector3(M.x, M.y + ASSIS, M.z)); },
    peur() { tous((h, i) => setTimeout(() => h.humeur?.('peur'), i * 120)); pnj('younes')?.humain?.geste?.('peur'); },
  };
  function faire(dt) {
    const c = chute; if (!c) return; c.t += dt; const h = Math.max(0, 0.75 - 4.9 * c.t * c.t), b = c.t > 0.39 && c.t < 0.62 ? 0.05 * Math.sin(((c.t - 0.39) / 0.23) * Math.PI) : 0;
    c.objet.position.set(c.x, P.y + 0.012 + h + b, c.z); c.objet.rotation.set(h * 2.4, 0.9 + c.t * 0.3 * (h > 0 ? 1 : 0), h * 1.6);
    if (!c.tape && h === 0) { c.tape = true; ctx.son?.jouer('atterrissage', { volume: 0.5, hauteur: 1.7 }); }
  }

  return {
    get place() { return E?.place; }, installer, preparer, get la() { return la; },
    /** Joue la scène, une fois près de sa place. */
    async jouer() {
      const angle = Math.atan2(d.x, d.z); j.figer(true); j.teleporter(P.x, P.z, angle, P.y); j.humain?.regarder?.(new THREE.Vector3(M.x, M.y + ASSIS, M.z));
      const mettre = (l) => ({ ...l, effet() { cadrer(l.plan); if (l.fait) FAIRE[l.fait]?.(); if (JOUER.ecoutes && (!l.fait || l.fait === 'asseoir')) suivre(l.qui); }, choix: l.choix?.map((c) => ({ ...c, suite: c.suite.map(mettre) })) });
      try { await m.acteurs.converser(LECON.map(mettre), { camera: false }); } finally { finir(); j.humain?.regarder?.(null); tous((h) => { h.humeur?.(null); h.regarder?.(null); h.ressentir?.('calme', 0); }); pnj('abd_salam')?.humain?.regarder?.(null); }
    },
    maj(dt) {
      if (!la) return;
      cacher(); for (const f of caches) { f.conduit = true; f.visible = false; }          // l'assemblée se repose d'elle-même quand l'heure saute
      const q = j.position, dedans = E.salle && q.z > E.maitre.z - 6.5 && q.x < 8.6 && q.y < 14 && !j.aCheval;
      if (dedans !== montrees) { montrees = dedans; if (dedans && !main) { main = paire(); main.name = 'babouches_en_main'; j.humain.ancre('mainG').add(main); } if (main) main.visible = dedans; j.humain.prise('G', dedans ? 'poing' : null); tHeros = 0.3; }
      if (montrees && tHeros > 0 && (tHeros -= dt) <= 0) ctx.priere?.seuil?.heros?.(null);   // il les porte : elles ne sont pas sur le seuil
      faire(dt);
      if (tRire > 0) tRire -= dt;
      if (!plan) return;
      if (plan === 'ibn') suivreTete(dt);
      tPlan += dt; const k = Math.min(0.09, tPlan * 0.012), v = ctx.camera; v.position.copy(camP).lerp(camV, k); v.up.set(0, 1, 0); v.lookAt(camV); eclairerVisage(camV, v, plan);
    },
  };
}

/** L'étape : rejoindre sa place, et subir. */
export function jouerLecon(m, e, fini) {
  const L = m.lecon, { ctx } = m; L.installer(true); const a = L.place;
  const retirer = m.interactions.ajouter({ id: `etape_${e.id}`, x: a.x, y: a.y, z: a.z, rayon: 3, priorite: 6, texte: e.invite, si: () => !ctx.joueur.aCheval, async faire() { await L.jouer(); if (m.valide(e)) { m.paroles.rencontre('abd_salam'); fini(); } } });
  return { reperes: () => [{ x: a.x, z: a.z, type: 'objectif' }], sortir: retirer, essai: { faire() { ctx.joueur.teleporter(a.x, a.z - 0.4, 0, a.y); } } };
}
