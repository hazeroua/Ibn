// Le petit théâtre des rues : quelques personnes à leur place, avec un début, un milieu et une fin, en boucle et avec des variantes.
// Une scène est une partition : [seconde, qui, verbe, …]. Les coordonnées sont relatives au lieu de la scène, dans les axes du monde.
//   Gens    : face qui|angle · tient geste|null · fait geste · dit texte · assis hauteur|true|false · ressent émotion|null (corps/emotions.js) · va x z allure (spectacles)
//   regie   : verbe propre au spectacle (spectacles/regie.js)
// `objets` : posés une fois pour toutes, à la surface de l'eau s'il y en a. Rien n'est retenu d'un jour à l'autre.
import { amortirAngle, creerHasard } from '../../coeur/hasard.js';
import { dansPlages } from './horaires.js';
import { fabriquerObjet, fabriquerDecor } from './accessoires_scenes.js';

const UNE_FOIS = { boucle: false }, POSTE = 6, ATTEND = 0, JOUE = 1, REPOS = 2, PRES = 72;

export function creerScenes(ctx, liste, { fiche, sol, vu = () => false }) {
  const alea = creerHasard(733), scenes = [], gens = []; let bulle = 0, temps = 0;

  for (const def of liste) {
    for (const q of def.actes ?? []) q.pas.sort((u, v) => u[0] - v[0]); // on peut écrire les pas par personne : ils se jouent dans l’ordre du temps
    const S = { def, x: def.lieu[0], z: def.lieu[1], y: 0, acteurs: {}, noms: [], choses: [], etat: ATTEND, t: 0, k: 0, tour: Math.floor(alea() * 7), acte: null, d: 1e9, dj: 1e9, decor: null, vue: -999, repos: alea() * 6, montree: false, regie: null };
    for (const [nom, a] of Object.entries(def.acteurs)) {
      const g = fiche({ role: 'acteur', tenue: 'acteur', voix: a.voix ?? null, nom, habit: a.habit, plages: def.heures, allure: a.allure ?? 1.15, scene: S, x: S.x + a.en[0], z: S.z + a.en[1], angle: a.angle ?? 0, cote: 0.4 });
      g.base = { x: g.x, z: g.z, angle: a.angle ?? 0, assis: a.assis ?? false, tient: a.tient ?? null };
      g.poste = { x: g.x, z: g.z, angle: g.base.angle, siege: g.base.assis, client: null, halte: null };
      g.sx = g.x; g.sz = g.z; g.sv = 1.1; g.vers = null; g.sa = g.base.angle; g.tient = g.base.tient; g.assisS = g.base.assis;
      if (a.modele) g.modele = a.modele;
      S.acteurs[nom] = g; S.noms.push(g); gens.push(g);
    }
    scenes.push(S);
  }

  /** Décor et objets d'une scène : fabriqués au chargement, jamais en jeu. */
  function monter(S) {
    S.y = sol(S.x, S.z);
    if (S.def.decor) { S.decor = fabriquerDecor(S.def.decor, S, S.def.pente ? sol : null); S.decor.visible = false; ctx.scene.add(S.decor); }
    for (const [nom, x, z, y = 0] of S.def.objets ?? []) { const m = fabriquerObjet(nom); m.position.set(S.x + x, (S.def.pente ? Math.max(sol(S.x + x, S.z + z), 0) : S.y) + y, S.z + z); m.visible = false; ctx.scene.add(m); S.choses.push({ nom, m }); }
    S.regie = S.def.regie?.(ctx, S, { sol, vu, jouer(pas) { reposer(S); S.acte = pas; S.etat = JOUE; S.t = 0; S.k = 0; } }) ?? null; // spectacles/regie.js
    S.regie?.ranger?.();
  }
  /** Chacun revient à sa place et à son ouvrage. */
  function reposer(S) { for (const g of S.noms) { g.sx = g.base.x; g.sz = g.base.z; g.sv = 1.2; g.vers = null; g.sa = g.base.angle; g.tient = g.base.tient; g.assisS = g.base.assis; g.ressent = null; } }

  function parler(S, g, texte, force) {
    g.corps?.humain.parler(texte);
    if (S.dj > (force ? 14 : 8.5) || (!force && bulle > 0) || !ctx.interface?.rumeur || ctx.interface.ouvert || ctx.recit?.occupe || ctx.cameraJeu.prise) return;
    bulle = 3.4; ctx.interface.rumeur(g.voix ?? 'Quelqu’un', texte, 0, { murmure: true });
  }

  function executer(S, p) {
    const a = p[3], b = p[4], c = p[5]; if (p[1] === 'regie') { S.regie?.fait(p[2], a, b, c, p[6]); return; }
    const g = S.acteurs[p[1]]; if (!g) return;
    switch (p[2]) {
      case 'va': g.sx = S.x + a; g.sz = S.z + b; g.sv = c ?? 1.15; g.assisS = false; return;
      case 'face': if (typeof a === 'number') { g.sa = a; g.vers = null; } else g.vers = S.acteurs[a] ?? null; return;
      case 'tient': g.tient = a; return;
      case 'fait': if (ctx.priere?.enCours && (a === 'rire' || a === 'applaudir')) return; g.corps?.humain.geste(a, a === 'parler' ? UNE_FOIS : undefined); return; // « parler » tournerait sans fin
      case 'dit': parler(S, g, a, false); return;
      case 'assis': g.assisS = a; return;
      case 'ressent': g.ressent = a; return;
    }
  }

  function choisir(S) {
    const v = S.def.actes ?? [], h = ctx.temps.heure;
    for (let i = 0; i < v.length; i++) { S.tour = (S.tour + 1) % v.length; const q = v[S.tour]; if (!q.heures || dansPlages(h, q.heures)) return q.pas; }
    return null;
  }

  /** Le joueur s'arrête devant la scène : quelqu'un lève la tête. */
  function remarquer(S) {
    const l = S.def.accueil; if (!l || S.dj > (S.def.rayon ?? 4.2) || temps - S.vue < 55 || (S.etat === JOUE && bulle > 0.5)) return;
    const q = l[Math.floor(alea() * l.length)], g = S.acteurs[q[0]]; if (g.etat !== POSTE) return; S.vue = temps;
    g.salue = temps; g.corps?.humain.geste(q[1], q[1] === 'parler' ? UNE_FOIS : undefined); parler(S, g, ctx.joueur.aCheval && q[3] ? q[3] : q[2], true);
  }

  return {
    gens, scenes,
    monter() { for (const S of scenes) monter(S); },
    /** Déplacement d'un acteur à son poste ; `marcher` vient de la vie de la ville. */
    tenir(g, dt, d, marcher, tenirPlace) {
      const l = Math.hypot(g.sx - g.x, g.sz - g.z); g.assis = g.assisS && l < 0.6 ? g.assisS : false;
      if (l > (g.enRoute ? 0.16 : 0.55) && !g.assis) { g.enRoute = true; const a = g.allure; g.allure = g.sv; marcher(g, g.sx, g.sz, dt, d, true); g.allure = a; return; }
      g.enRoute = false; tenirPlace(g, g.sx, g.sz, dt);
      const v = g.vers, a = v && (v.x !== g.x || v.z !== g.z) ? Math.atan2(v.x - g.x, v.z - g.z) : g.sa; g.angle = amortirAngle(g.angle, a, 6, dt);
    },
    /** Point regardé, écrit par `point`. */
    regard(g, point) { const v = g.vers; return v ? point(v.x, v.y + (v.assis ? 0.8 : 1.5), v.z) : null; },
    maj(dt) {
      const c = ctx.camera.position, j = ctx.joueur.position; temps += dt; bulle -= dt;
      for (let i = 0; i < scenes.length; i++) {
        const S = scenes[i], pres = (S.d = Math.hypot(S.x - c.x, S.z - c.z)) < (S.def.portee ?? PRES); S.dj = Math.hypot(S.x - j.x, S.z - j.z);
        if (S.decor && S.decor.visible !== pres) S.decor.visible = pres;
        if (!pres) { if (S.montree) { S.montree = false; S.regie?.cacher?.(); for (const q of S.choses) q.m.visible = false; if (S.etat !== ATTEND) { S.etat = ATTEND; S.regie?.ranger?.(); reposer(S); } } continue; }
        S.montree = true; let la = true; for (let k = 0; k < S.noms.length; k++) if (S.noms[k].etat !== POSTE) la = false;
        if (!la && S.etat !== ATTEND) { S.etat = ATTEND; reposer(S); }
        if (la) {
          if (S.etat === ATTEND) { S.etat = REPOS; S.repos = 0.5 + alea() * 3; }
          if (S.etat === REPOS && (S.repos -= dt) <= 0 && ctx.priere?.moment !== 'office') { /* pendant l'office, aucune histoire ne commence */ reposer(S); S.acte = choisir(S); if (S.acte) { S.etat = JOUE; S.t = 0; S.k = 0; } else S.repos = 8; }
          if (S.etat === JOUE) {
            S.t += dt; while (S.k < S.acte.length && S.acte[S.k][0] <= S.t) executer(S, S.acte[S.k++]);
            if (S.k >= S.acte.length) { S.etat = REPOS; S.repos = 3 + alea() * (S.def.repos ?? 7); }
          }
          remarquer(S);
        }
        S.regie?.maj(dt, la);
        for (let k = 0; k < S.choses.length; k++) { const m = S.choses[k].m, v = la || (m.visible && vu(m.position.x, S.y, m.position.z)); if (m.visible !== v) m.visible = v; }
      }
    },
    liberer() { for (const S of scenes) { S.decor?.removeFromParent(); S.regie?.liberer?.(); for (const q of S.choses) q.m.removeFromParent(); } },
  };
}
