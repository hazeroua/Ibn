// Le petit théâtre des rues : des scènes à plusieurs, avec un début, un milieu et une fin, jouées en boucle avec des variantes.
// Une scène est une partition : [seconde, qui, verbe, …]. Les coordonnées sont relatives au lieu de la scène, dans les axes du monde.
//   Gens    : va x z allure · face qui|angle · tient geste|null · fait geste · dit texte · assis hauteur|true|false · humeur nom · ressent émotion|null (corps/emotions.js) · remous émotion [false] (la rue se retourne ; false : quelques têtes proches, personne ne s'arrête) · aupres qui geste [allure] (marcher jusqu'à la place d'où ce geste se fait) · avec qui geste [tenir] (une main sur l'autre pour de bon, corps/gestes_a_deux.js)
//   Objets  : pose x y z · glisse x y z durée arc · suit qui dx dy dz · main qui (dans sa main droite) · montre oui · secoue force · deplie durée · entre a b y · tourne vitesse
//   Bêtes   : va x z allure · broute oui · face angle · montre oui
import { amortirAngle, creerHasard } from '../../coeur/hasard.js';
import { suivreDetail } from '../../coeur/detail.js';
import { dansPlages } from './horaires.js';
import { Vector3 } from 'three';
import { jouerADeux } from '../corps/gestes_vrais.js';
import { CLIPS } from '../corps/gestes_donnees.js';
import { creerVolee } from '../../monde/decors/volee.js';
import { fabriquerObjet, fabriquerDecor } from './accessoires_scenes.js';

const SANS_REGARD = { regards: false }, UNE_FOIS = { boucle: false }, paume = new Vector3(), POSTE = 6, ATTEND = 0, JOUE = 1, REPOS = 2, SUIT = 3, PRES = 72;

export function creerScenes(ctx, liste, { fiche, sol, betes: FABRIQUES, vu = () => false, cle = 'scenes' }) {
  /** Ce dont chaque scène se souvient : [dernier jour où l'on s'est vus, nombre de jours, 1 si le joueur s'est attardé]. */
  const souvenirs = ctx.sauvegarde?.lire(cle, null) ?? {};
  const alea = creerHasard(733), scenes = [], gens = []; let bulle = 0, temps = 0;

  for (const def of liste) {
    for (const q of def.actes ?? []) q.pas.sort((u, v) => u[0] - v[0]); // on peut écrire les pas par personne : ils se jouent dans l’ordre du temps
    const S = { def, x: def.lieu[0], z: def.lieu[1], y: 0, acteurs: {}, objets: {}, noms: [], choses: [], etat: ATTEND, t: 0, k: 0, tour: Math.floor(alea() * 7), acte: null, d: 1e9, prete: false, decor: null, vue: -999, suite: 0, repos: alea() * 6, montree: false };
    for (const [nom, a] of Object.entries(def.acteurs)) {
      const g = fiche({ role: 'acteur', tenue: 'acteur', voix: a.voix ?? null, nom, habit: a.habit, plages: def.heures, allure: a.allure ?? 1.15, scene: S, x: S.x + a.en[0], z: S.z + a.en[1], angle: a.angle ?? 0, cote: 0.4, touche: def.actes?.some((q) => q.pas.some((p) => (p[2] === 'avec' && (p[1] === nom || p[3] === nom)) || (p[1] === nom && p[3] === 'a_sa_hauteur'))) ?? false });
      g.base = { x: g.x, z: g.z, angle: a.angle ?? 0, assis: a.assis ?? false, tient: a.tient ?? null };
      g.poste = { x: g.x, z: g.z, angle: g.base.angle, siege: g.base.assis, client: null, halte: null };
      g.sx = g.x; g.sz = g.z; g.sv = 1.1; g.vers = null; g.sa = g.base.angle; g.tient = g.base.tient; g.assisS = g.base.assis;
      if (a.modele) g.modele = a.modele;
      S.acteurs[nom] = g; S.noms.push(g); gens.push(g);
    }
    scenes.push(S);
  }

  /** Objets et bêtes d'une scène : fabriqués au chargement, jamais en jeu. */
  function monter(S) {
    S.y = sol(S.x, S.z);
    if (S.def.decor) { S.decor = fabriquerDecor(S.def.decor, S, S.def.pente ? sol : null); S.decor.visible = false; ctx.scene.add(S.decor); }
    for (const [nom, o] of Object.entries(S.def.objets ?? {})) {
      const m = fabriquerObjet(o.fait, o.o), c = { nom, m, bete: null, def: o, x: 0, y: 0, z: 0, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0, t: 0, duree: 0, arc: 0, suit: null, dx: 0, dy: 0, dz: 0, a: o.a ?? 0, secoue: 0, deplie: 1, vdep: 0, entre: null, ea: null, tourne: 0, jongle: null, visible: true };
      m.visible = false; ctx.scene.add(m); S.objets[nom] = c; S.choses.push(c);
    }
    for (const [nom, o] of Object.entries(S.def.betes ?? {})) {
      const b = FABRIQUES[o.fait]({ detail: 1, ...o.o }); b.groupe.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); b.groupe.visible = false; ctx.scene.add(b.groupe);
      for (const n of [2, 0, 1]) b.reglerDetail?.(n);
      const c = { nom, m: b.groupe, bete: b, def: o, x: 0, y: 0, z: 0, sx: 0, sz: 0, sv: 0, a: 0, sa: null, v: 0, retard: 0, detail: suivreDetail(b), etat: { vitesse: 0, tourne: 0 }, visible: true };
      S.objets[nom] = c; S.choses.push(c);
    }
    if (S.def.volee) { const l = S.def.volee.points.map(([x, z, a]) => [S.x + x, S.z + z, a]); S.volee = creerVolee(l, () => S.y, { taille: 0.8, couleur: 0x5c6068, distance: 2.6, revient: 9 }); S.volee.groupe.visible = false; ctx.scene.add(S.volee.groupe); }
    S.regie = S.def.regie?.(ctx, S, { sol, vu, jouer(pas) { reposer(S); S.acte = pas; S.etat = JOUE; S.t = 0; S.k = 0; } }) ?? null; // spectacles/regie.js
    ranger(S);
  }
  /** Tout revient à sa place de départ. */
  function ranger(S) {
    S.regie?.ranger?.();
    for (const c of S.choses) {
      const o = c.def; c.x = c.x1 = S.x + (o.en?.[0] ?? 0); c.y = c.y1 = o.y ?? 0; c.z = c.z1 = S.z + (o.en?.[1] ?? 0); c.visible = o.cache !== true; c.a = o.a ?? 0;
      if (c.bete) { c.sx = c.x; c.sz = c.z; c.v = 0; c.sa = null; c.bete.brouter?.(!!o.broute); } else { c.duree = 0; c.main = c.suit = c.entre = c.jongle = null; c.secoue = 0; c.deplie = 1; c.vdep = 0; c.tourne = 0; }
    }
  }
  function reposer(S) { for (const g of S.noms) { g.lie?.arreter(true); g.sx = g.base.x; g.sz = g.base.z; g.sv = 1.2; g.vers = null; g.sa = g.base.angle; g.tient = g.base.tient; g.assisS = g.base.assis; g.ressent = null; g.corps?.humain.humeur?.(null); } }

  const parler = (S, g, texte, force) => {
    g.corps?.humain.parler(texte);
    if (S.dj > (force ? 14 : 8.5) || (!force && bulle > 0) || !ctx.interface?.rumeur || ctx.interface.ouvert || ctx.recit?.occupe || ctx.cameraJeu.prise) return;
    bulle = 3.4; ctx.interface.rumeur(g.voix ?? 'Quelqu’un', texte, 0, { murmure: true });
  };

  const remous = { x: 0, y: 0, z: 0, force: 1.1, portee: 20, emotion: 'surprise', arrete: true };
  function executer(S, p) {
    const g = S.acteurs[p[1]], a = p[3], b = p[4], c = p[5], d = p[6], e = p[7];
    if (g) {
      switch (p[2]) {
        case 'aupres': {
          const o = S.acteurs[a], q = CLIPS[b + '_a']?.paire?.place; if (!o) return; const f = Math.atan2(g.x - o.sx, g.z - o.sz), l = q ? (Math.hypot(q[0], q[1]) * ((g.modele?.taille ?? 1.7) + (o.modele?.taille ?? 1.7))) / 3.5 : 1;
          g.sx = o.sx + Math.sin(f) * l; g.sz = o.sz + Math.cos(f) * l; g.sv = c ?? 0.95; g.vers = o; g.assisS = false; g.enRoute = true; /* même pour un seul pas : on ne glisse pas */ if (q) { o.vers = null; o.sa = f + q[2] - Math.atan2(q[0], q[1]) - Math.PI; } return;
        }
        case 'avec': { const o = S.acteurs[a]; if (!g.corps || !o?.corps) return; g.tient = o.tient = g.geste = o.geste = null; g.vers = o; o.vers = g; g.lie = o.lie = jouerADeux(g, o, b, c === undefined ? SANS_REGARD : { tenir: c, regards: false }); g.baisse = 0; o.baisse = g.lie && (b === 'reconforter' || (b === 'main_sur_epaule' && o.ressent)) ? g.lie.duree - 1 : 0; return; } // il ne relève les yeux qu'à la fin
        case 'va': g.lie?.arreter(); g.sx = S.x + a; g.sz = S.z + b; g.sv = c ?? 1.15; g.assisS = false; return;
        case 'face': if (typeof a === 'number') { g.sa = a; g.vers = null; } else g.vers = S.acteurs[a] ?? S.objets[a] ?? null; return;
        case 'tient': g.tient = a; return;
        case 'fait': if (ctx.priere?.enCours && (a === 'rire' || a === 'applaudir')) return; g.corps?.humain.geste(a, a === 'parler' ? UNE_FOIS : undefined); return; // « parler » tournerait sans fin
        case 'dit': parler(S, g, a, false); return;
        case 'assis': g.assisS = a; return;
        case 'ressent': g.ressent = a; return;
        case 'remous': remous.x = g.x; remous.y = g.y + 0.6; remous.z = g.z; remous.emotion = a ?? 'surprise'; remous.arrete = b !== false; remous.force = b === false ? 0.5 : 1.1; remous.portee = b === false ? 9 : 20; ctx.evenements?.emettre('remous', remous); return;
        case 'humeur': g.corps?.humain.humeur?.(a); return;
      }
      return;
    }
    if (p[1] === 'regie') { S.regie?.fait(p[2], a, b, c, d); return; }
    const o = S.objets[p[1]]; if (!o) return;
    if (o.bete) {
      if (p[2] === 'va') { o.sx = S.x + a; o.sz = S.z + b; o.sv = c ?? 1; o.sa = null; o.bete.brouter?.(false); } else if (p[2] === 'broute') o.bete.brouter?.(a !== false); else if (p[2] === 'face') o.sa = a; else if (p[2] === 'montre') o.visible = a; else if (p[2] === 'pose') { o.x = o.sx = S.x + a; o.z = o.sz = S.z + b; }
      return;
    }
    switch (p[2]) {
      case 'main': o.main = S.acteurs[a]; o.duree = 0; o.suit = o.entre = o.jongle = null; return;
      case 'pose': o.main = o.suit = o.entre = null; o.x = o.x1 = S.x + a; o.y = o.y1 = b; o.z = o.z1 = S.z + c; o.duree = 0; return;
      case 'glisse': o.main = o.suit = o.entre = o.jongle = null; o.x0 = o.x; o.y0 = o.y; o.z0 = o.z; o.x1 = S.x + a; o.y1 = b; o.z1 = S.z + c; o.duree = d; o.arc = e ?? 0; o.t = 0; return;
      case 'suit': o.main = null; o.suit = S.acteurs[a] ?? S.objets[a]; o.dx = b; o.dy = c; o.dz = d; o.duree = 0; return;
      case 'entre': o.entre = S.acteurs[a]; o.ea = S.acteurs[b]; o.dy = c; return;
      case 'montre': o.visible = a; return;
      case 'secoue': o.secoue = a; return;
      case 'deplie': o.visible = true; o.deplie = 0.04; o.vdep = 1 / a; return;
      case 'tourne': o.tourne = a; return;
      case 'jongle': o.suit = o.entre = null; o.visible = true; o.jongle = S.acteurs[a]; return;
    }
  }

  function choisir(S) {
    const v = S.def.actes, h = ctx.temps.heure;
    for (let i = 0; i < v.length; i++) { S.tour = (S.tour + 1) % v.length; const q = v[S.tour]; if (!q.heures || dansPlages(h, q.heures)) return q.pas; }
    return null;
  }

  function animerObjet(S, c, dt, i) {
    const m = c.m;
    if (c.main?.corps) { c.main.corps.humain.ancre('mainD').getWorldPosition(paume); c.x = paume.x; c.y = paume.y - S.y + (c.def.roule ?? 0) * 0.6; c.z = paume.z; m.position.set(c.x, S.y + c.y, c.z); return; } // tenu dans la main droite
    if (c.jongle) { // trois balles, un tiers de tour de décalage, d'une main à l'autre
      const g = c.jongle, u = (temps / 1.08 + c.def.jongle / 3) % 1, main = u < 0.5 ? 1 : -1, w = (u * 2) % 1, x = main * (0.2 - 0.4 * w), s = Math.sin(g.angle), k = Math.cos(g.angle);
      c.x = g.x + x * k + 0.34 * s; c.z = g.z - x * s + 0.34 * k; c.y = 1.12 + 3.1 * w * (1 - w);
    } else if (c.suit) {
      const q = c.suit, s = Math.sin(q.angle ?? q.a), k = Math.cos(q.angle ?? q.a); c.x = q.x + c.dx * k + c.dz * s; c.z = q.z - c.dx * s + c.dz * k; c.y = c.dy; m.rotation.y = (q.angle ?? q.a) + (c.def.a ?? 0);
    } else if (c.entre) {
      const p = c.entre, q = c.ea; c.x = (p.x + q.x) / 2; c.z = (p.z + q.z) / 2; c.y = c.dy; m.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
    } else if (c.duree > 0) {
      c.t += dt; const u = Math.min(1, c.t / c.duree); c.x = c.x0 + (c.x1 - c.x0) * u; c.z = c.z0 + (c.z1 - c.z0) * u; c.y = c.y0 + (c.y1 - c.y0) * u + Math.abs(c.arc) * (c.arc < 0 ? Math.abs(Math.sin(u * Math.PI * 3)) * (1 - u) : 4 * u * (1 - u));
      if (c.def.roule) { const l = Math.hypot(c.x1 - c.x0, c.z1 - c.z0) / c.duree; m.rotation.y = Math.atan2(c.x1 - c.x0, c.z1 - c.z0); m.rotation.x += (l * dt) / c.def.roule; }
      if (u >= 1) c.duree = 0;
    }
    if (c.vdep) { c.deplie = Math.min(1, c.deplie + dt * c.vdep); m.scale.y = c.deplie; if (c.deplie >= 1) c.vdep = 0; } else if (m.scale.y !== 1) m.scale.y = 1;
    if (c.tourne) m.rotation.y += c.tourne * dt; else if (!c.suit && !c.entre && !c.def.roule) m.rotation.y = c.a;
    m.rotation.z = c.secoue ? c.secoue * Math.sin(temps * 7 + i) : c.def.rz ?? 0;
    m.position.set(c.x, (S.def.pente ? Math.max(sol(c.x, c.z), 0) : S.y) + c.y, c.z);
  }
  function animerBete(S, c, dt, d) {
    const dx = c.sx - c.x, dz = c.sz - c.z, l = Math.hypot(dx, dz), v = l > 0.1 ? Math.min(c.sv, l * 3) : 0, avant = c.a;
    if (v > 0.02) c.a = amortirAngle(c.a, Math.atan2(dx, dz), 8, dt); else if (c.sa !== null) c.a = amortirAngle(c.a, c.sa, 4, dt);
    c.v += (v - c.v) * Math.min(1, dt * 7); c.x += Math.sin(c.a) * c.v * dt; c.z += Math.cos(c.a) * c.v * dt;
    c.etat.vitesse = c.v; c.etat.tourne = dt ? Math.max(-4, Math.min(4, (c.a - avant) / dt)) : 0; if (Math.abs(c.a - avant) > 1) c.etat.tourne = 0;
    const y = S.def.pente ? sol(c.x, c.z) : S.y; c.h = c.h === undefined || Math.abs(c.h - y) > 3 ? y : c.h + (y - c.h) * Math.min(1, dt * 9); c.m.position.set(c.x, c.h, c.z); c.m.rotation.y = c.a; c.detail(d); c.bete.maj(dt, c.etat);
  }

  /** Les enfants suivent le joueur quelques instants, puis retournent jouer. */
  function suivre(S, dt) {
    const j = ctx.joueur, p = j.position, a = j.angle ?? 0; S.suite -= dt; let n = 0;
    for (const nom of S.def.suiveurs) { const g = S.acteurs[nom], k = n++ ? -1 : 1; g.sx = p.x - Math.sin(a) * (2 + n * 0.5) + Math.cos(a) * k * 0.8; g.sz = p.z - Math.cos(a) * (2 + n * 0.5) - Math.sin(a) * k * 0.8; g.sv = Math.min(3.4, 1.2 + Math.hypot(g.sx - g.x, g.sz - g.z) * 0.8); g.tient = null; }
    const loin = Math.hypot(p.x - S.x, p.z - S.z);
    if (S.suite <= 0 || loin > 34) { S.etat = REPOS; S.repos = 7; reposer(S); for (const nom of S.def.suiveurs) S.acteurs[nom].corps?.humain.geste('saluer'); }
  }
  /** Le joueur s'arrête devant la scène : quelqu'un lève la tête. */
  function remarquer(S) {
    const j = ctx.joueur, l = S.def.accueil; if (!l || S.dj > (S.def.rayon ?? 4.2)) return; const v = Math.hypot(j.vitesse?.x ?? 0, j.vitesse?.z ?? 0);
    const jour = ctx.temps.jour ?? 1, m = souvenirs[S.def.id], neuf = !m || m[0] !== jour, R = S.def.revoir, A = S.def.attarde;
    // Reconnaître quelqu'un passe avant tout, même au milieu d'une histoire ; saluer un inconnu attend la fin de la phrase
    if (!(m && neuf && (R || A)) && (temps - S.vue < 55 || (S.etat === JOUE && bulle > 0.5))) return;
    const q = m && neuf && m[2] === 1 && A ? A : m && neuf && R ? R[Math.min(m[1], R.length) - 1] : l[Math.floor(alea() * l.length)], g = S.acteurs[q[0]]; if (g.etat !== POSTE) return; S.vue = temps;
    if ((R || A) && neuf) { souvenirs[S.def.id] = [jour, (m?.[1] ?? 0) + 1, q === A ? 2 : m?.[2] ?? 0]; ctx.sauvegarde?.ecrire(cle, souvenirs); S.reste = 0; }
    g.salue = temps; g.corps?.humain.geste(q[1], q[1] === 'parler' ? UNE_FOIS : undefined); parler(S, g, j.aCheval && q[3] ? q[3] : q[2], true);
    if (S.def.suiveurs && v > 0.6 && v < 5) { S.etat = SUIT; S.suite = 18; }
  }

  /** Rester une minute auprès d'eux : ils en reparleront un autre jour. */
  function attarder(S, dt) {
    if (S.dj > (S.def.rayon ?? 4.2) + 1 || S.reste > 60) return; const m = souvenirs[S.def.id];
    if (m && !m[2] && (S.reste = (S.reste ?? 0) + dt) > 60) { m[2] = 1; ctx.sauvegarde?.ecrire(cle, souvenirs); }
  }

  return {
    gens, scenes,
    monter() { for (const S of scenes) monter(S); },
    /** Déplacement d'un acteur à son poste ; `marcher` vient de la vie de la ville. */
    tenir(g, dt, d, marcher, tenirPlace) {
      if (g.lie) { if (g.corps?.humain.carac.duo) { g.enRoute = false; g.vitesse = 0; g.assis = false; g.baisse -= dt; return; } g.lie = null; } // leurs mains se tiennent : personne ne les déplace
      const l = Math.hypot(g.sx - g.x, g.sz - g.z); g.assis = g.assisS && l < 0.6 ? g.assisS : false;
      if (l > (g.enRoute ? 0.16 : 0.55) && !g.assis) { g.enRoute = true; const a = g.allure; g.allure = g.sv; marcher(g, g.sx, g.sz, dt, d, g.scene.etat !== SUIT); g.allure = a; return; }
      g.enRoute = false; tenirPlace(g, g.sx, g.sz, dt);
      const v = g.vers, a = v && (v.x !== g.x || v.z !== g.z) ? Math.atan2(v.x - g.x, v.z - g.z) : g.sa; g.angle = amortirAngle(g.angle, a, 6, dt);
    },
    /** Point regardé, écrit par `point`. */
    regard(g, point) { const v = g.vers; return v ? point(v.x, v.etat !== undefined && !v.m ? v.y + (v.assis ? 0.8 : 1.5) : v.m.position.y + 0.3, v.z) : null; },
    maj(dt) {
      const c = ctx.camera.position, j = ctx.joueur.position; temps += dt; bulle -= dt;
      for (let i = 0; i < scenes.length; i++) {
        const S = scenes[i], d = (S.d = Math.hypot(S.x - c.x, S.z - c.z)), pres = d < (S.def.portee ?? PRES); S.dj = Math.hypot(S.x - j.x, S.z - j.z);
        if (S.decor && S.decor.visible !== pres) S.decor.visible = pres;
        if (!pres) { if (S.montree) { S.montree = false; if (S.volee) S.volee.groupe.visible = false; S.regie?.cacher?.(); for (const q of S.choses) q.m.visible = false; if (S.etat !== ATTEND) { S.etat = ATTEND; ranger(S); reposer(S); } } continue; }
        S.montree = true; let la = true; for (let k = 0; k < S.noms.length; k++) if (S.noms[k].etat !== POSTE) la = false;
        if (!la && S.etat !== ATTEND) { S.etat = ATTEND; reposer(S); }
        if (la) {
          if (S.etat === ATTEND) { S.etat = REPOS; S.repos = 0.5 + alea() * 3; }
          if (S.etat === REPOS && (S.repos -= dt) <= 0 && ctx.priere?.moment !== 'office') { /* pendant l'office, aucune histoire ne commence */ S.acte = choisir(S); if (S.acte) { S.etat = JOUE; S.t = 0; S.k = 0; } else S.repos = 8; }
          if (S.etat === JOUE) {
            S.t += dt; while (S.k < S.acte.length && S.acte[S.k][0] <= S.t) executer(S, S.acte[S.k++]);
            if (S.k >= S.acte.length) { S.etat = REPOS; S.repos = 3 + alea() * (S.def.repos ?? 7); }
          } else if (S.etat === SUIT) suivre(S, dt);
          remarquer(S); attarder(S, dt);
        }
        S.regie?.maj(dt, la);
        const oui = la || S.def.reste === true;
        if (S.volee) { // les pigeons craignent le joueur, et le petit qui leur court dessus
          S.volee.groupe.visible = dansPlages(ctx.temps.heure, S.def.heures); const e = S.acteurs[S.def.effraie], q = e.vitesse > 2 && Math.hypot(e.x - S.x, e.z - S.z) < Math.hypot(j.x - S.x, j.z - S.z) ? e : j; S.volee.maj(dt, q);
        }
        for (let k = 0; k < S.choses.length; k++) {
          const q = S.choses[k], v = q.visible && (oui || (q.m.visible && vu(q.x, S.y, q.z))); if (q.m.visible !== v) q.m.visible = v; if (!v) continue;
          if (q.bete) { q.retard += dt; if (d > 30 && q.retard < 0.04) continue; animerBete(S, q, Math.min(0.1, q.retard), Math.hypot(q.x - c.x, q.z - c.z)); q.retard = 0; } else animerObjet(S, q, dt, k);
        }
      }
    },
    liberer() { for (const S of scenes) { S.decor?.removeFromParent(); S.volee?.groupe.removeFromParent(); S.regie?.liberer?.(); for (const q of S.choses) { q.m.removeFromParent(); q.bete?.liberer?.(); } } },
  };
}
