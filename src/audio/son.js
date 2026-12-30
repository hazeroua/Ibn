/**
 * Le son du jeu, vu par le reste du jeu. Le silence d'abord : par défaut, on n'entend que le monde.
 *
 *   jouer(nom, { volume, hauteur, pan, sol, delai, distance })   un son du monde (voir `monde/table.js`)
 *   ambiance(lieu, heure) · imposerAmbiance(lieu | null)         le lieu qu'on entend ; une scène peut imposer le sien
 *   musique(theme, fondu)                                        appels du récit : ils mènent à un emplacement de vrai morceau, à deux notes, ou au silence
 *   morceau(nom)                                                 lance un emplacement : titre, serment, premiere_sortie, idee, armee, separation, generique
 *   danger(0..1)                                                 sur les toits : à quel point Hamdan est proche (sinon, deviné)
 *   parole(bool) · regler(famille, 0..1) · silence(bool) · demarrer() · maj(dt)
 */
import { creerMoteurAudio } from './moteur.js';
import { creerDirecteur } from './directeur.js';
import { chargerEchantillons } from './echantillons.js';
import { SOL_DE } from './monde/table.js';
import { PONCTUATIONS } from './phrases.js';
import { creerVoix } from './voix.js';

export { creerMoteurAudio };

/** Thèmes que le récit demande quand rien de particulier ne se passe : ils veulent dire « rends-moi le monde ». */
const MONDE = new Set(['medina', 'desert', 'nuit', 'chevauchee']);
/** Enceinte de Tunis, demi-côtés en mètres. */
const MURS = { x: 170, z: 150 };
/** Sources fixes du décor : matière, place, portée, volume. */
const SOURCES = [
  { cle: 'fontaine', nom: 'ruisseau', x: 33, z: -4, portee: 26, ref: 5, volume: 0.16 }, { cle: 'feu', nom: 'feu', ancre: 'chef_nomades', x: 640, z: 934, portee: 45, ref: 5, volume: 0.6 },
  { cle: 'oasis', nom: 'ruisseau', x: 1180, z: 1280, portee: 90, ref: 16, volume: 0.34 }, { cle: 'noria', nom: 'ruisseau', x: -186, z: -632, portee: 40, ref: 7, volume: 0.4 },
];
/** Les dinandiers : on frappe quelques coups, on regarde l'ouvrage, on recommence. */
const DINANDIERS = { x: 30, z: 50, portee: 75 };

/** @param {object} ctx contexte du jeu (peut être partiel) */
export function creerSon(ctx = {}) {
  let moteur = null, directeur = null, theme = null, biome = null, heure = 12, sourdine = false, impose = null, priorite = 0, allure = 0, danger = 0, dangerDit = -1e9, poursuite = false, tMaj = 0, parle = false, preuves = 0, vitalite = 0.8, tMarteau = 3, coups = 0, generique = false, voulu = null, tMur = 0, mur = false, sols = '';
  const volumes = { general: 0.8, musique: 0.7, effets: 0.9, ambiance: 0.8, voix: 0.9 }, maintenant = () => performance.now();

  function demarrer() {
    if (moteur) { if (moteur.ac.state === 'suspended' && !document.hidden) moteur.ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ac = new AC({ latencyHint: 'interactive' }); moteur = creerMoteurAudio(ac); directeur = creerDirecteur(ctx, moteur); directeur.vitalite = vitalite;
    for (const k in volumes) moteur.volume(k, k === 'general' && sourdine ? 0 : volumes[k]);
    for (const n of ['valider', 'survol', 'page', 'plume', 'dialogue', 'tissu', 'haleine', 'cuir', 'boucle', 'atterrissage', 'saut']) moteur.preparer(n); poser(); chargerEchantillons(ac, moteur.atelier);
    if (voulu) { moteur.morceaux.jouer(voulu); voulu = null; } if (ac.state === 'suspended') ac.resume();
  }
  for (const g of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(g, demarrer, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => { if (!moteur) return; moteur.morceaux.pause(document.hidden); if (document.hidden) moteur.ac.suspend(); else moteur.ac.resume(); });
  // Hors de la boucle d'images : le monde ne hoquette pas si le rendu rame
  setInterval(() => { if (moteur?.ac.state === 'running') moteur.planifier(); }, 60);

  const distanceMurs = (p) => Math.hypot(Math.max(0, Math.abs(p.x) - MURS.x), Math.max(0, Math.abs(p.z) - MURS.z));
  /** Ambiance voulue : une cinématique passe avant le récit, qui passe avant l'appel général. */
  function poser() {
    if (!moteur || !(impose || biome)) return; const p = ctx.joueur?.position; let l = impose || biome;
    if (l === 'ville' && p && !impose) { if (distanceMurs(p) > 0) l = 'faubourg'; else if (Math.hypot(p.x - 33, p.z + 4) < 34 && p.y < 15.5) l = 'zitouna'; }
    moteur.ambiances.regler(l, heure);
    moteur.espaces.aller({ tente: 'tente', ville: 'souk', zitouna: 'patio', toits: 'toits', montagne: 'plaine', damas: 'plaine', camp: 'plaine' }[l] || 'desert', 1.5);
  }

  function morceau(nom, o) { if (moteur) return moteur.morceaux.jouer(nom, o); voulu = nom; return Promise.resolve(false); }
  /** Les appels du récit. Section 8 de la conception : ce qu'elle ne prévoit pas mène au silence. */
  function musique(nom, fondu = 2.5) {
    if (nom === theme && !(nom === 'tension' && fondu < 4)) return; const avant = theme; theme = nom || null; poursuite = nom === 'toits'; if (!poursuite) { danger = 0; moteur?.mains(0); }
    if (nom === 'titre') { moteur?.morceaux.oublier(); generique = false; morceau('titre', { encore: true }); return; }
    if (nom === 'chevauchee' && fondu < 4) { moteur?.morceaux.arreter(2); morceau('premiere_sortie'); return; }
    if (nom === 'tension' && fondu < 4 && impose !== 'tente') { morceau('armee'); return; }
    if (nom === 'emotion' && impose === 'tente') { if (avant === 'tension') moteur?.ambiant(PONCTUATIONS.vieilli); else generique = true; moteur?.morceaux.arreter(4); return; }
    if (nom === 'emotion') { moteur?.morceaux.arreter(3); morceau(avant === 'tension' ? 'separation' : 'serment'); return; }
    voulu = null; moteur?.morceaux.arreter(nom ? 5 : fondu, MONDE.has(nom));
  }

  function jouer(nom, o) {
    if (!moteur || document.hidden) return false;
    if (nom === 'indice') { moteur.ambiant(PONCTUATIONS.preuves[preuves++ % PONCTUATIONS.preuves.length]); return moteur.jouer('plume', o); }
    if (nom === 'idee') { morceau('idee', { encore: true }); return moteur.jouer('plume', o); }
    if (nom === 'erreur' && theme === 'toits') return moteur.jouer('cri', { volume: 0.7, distance: 3 });
    if (nom === 'pas' && impose === 'damas') o = { ...o, sol: 'neige', chausse: 'botte' };                                       // Damas est sous la neige
    return moteur.jouer(nom, o);
  }

  // Le jeu émet, le son écoute : personne n'a besoin d'appeler creerSon pour les pas et les sabots.
  const on = (n, fn) => ctx.evenements?.on(n, fn);
  /** Surface sous un pied : dalle, terrasse, piste de terre, ou sol du lieu. */
  function surface(e) { if (e?.construit) return e.y > 15.3 && distanceMurs(e) === 0 ? 'terrasse' : 'pierre'; const b = ctx.terrain?.biome?.(e.x, e.z); if (b === 'ville') return distanceMurs(e) > 0 ? 'terre' : 'pierre'; if (b !== 'dune' && b !== 'sebkha' && ctx.terrain?.distancePiste?.(e.x, e.z) < 3) return 'terre'; return SOL_DE[b] || 'terre'; }
  const oreille = { x: 0, y: 0, z: 0, dx: 0, dz: 1 };
  const versLa = (p, d) => Math.max(-0.85, Math.min(0.85, ((p.x - oreille.x) * -oreille.dz + (p.z - oreille.z) * oreille.dx) / Math.max(1, d)));
  on('pas', (e) => moteur && !document.hidden && moteur.allures.pas({ v: e.vitesse || 2, sol: surface(e), eau: e.eau }));
  on('sabot', (e) => { if (!moteur || document.hidden) return; const monte = ctx.joueur?.aCheval !== false, d = monte ? 0 : Math.hypot(e.x - oreille.x, e.z - oreille.z); moteur.allures.foulee({ v: e.vitesse || 2, sol: surface(e), eau: e.eau, monte, distance: d, pan: monte ? 0 : versLa(e, d) }); });
  on('sauter', () => { jouer('saut'); if (ctx.joueur?.aCheval) jouer('expirer', { volume: 1 }); else jouer('haleine', { volume: 0.9, pied: 0 }); });
  on('atterrir', (e) => { const v = Math.min(1.1, 0.3 + (e?.force || 3) * 0.08), s = e?.x === undefined ? 'terre' : surface({ ...e, construit: e.y - (ctx.terrain?.hauteur?.(e.x, e.z) ?? e.y) > 0.08 }); if (e?.cheval) { for (let k = 0; k < 4; k++) jouer('sabot', { sol: s, course: true, pied: k, volume: v, delai: [0, 0.05, 0.12, 0.17][k] }); jouer('cuir', { volume: 1.3 }); jouer('boucle', { volume: 1.2 }); } else jouer('atterrissage', { sol: s, volume: v }); });
  on('grimper', () => jouer('etoffe', { volume: 0.8 })); on('siffler', () => jouer('siffler')); on('monter', () => { jouer('etoffe'); jouer('cuir', { volume: 1.5, delai: 0.2 }); jouer('boucle', { delai: 0.35 }); jouer('ebrouer', { delai: 0.9, volume: 0.6 }); }); on('descendre', () => { jouer('cuir', { volume: 1.3 }); jouer('atterrissage', { volume: 0.4, delai: 0.35 }); });
  const barq = (nom, volume, delai) => { const p = ctx.cheval?.position, d = p ? Math.hypot(p.x - oreille.x, p.z - oreille.z) : 0; jouer(nom, { volume, delai, distance: ctx.joueur?.aCheval ? 0 : d, pan: p ? versLa(p, d) : 0 }); };
  on('barq_appele', () => barq('hennir', 0.8, 0.7)); on('barq_arrive', () => barq('ebrouer', 0.9, 0)); on('barq_essouffle', () => barq('ebrouer', 0.9, 0));
  on('replique', (r) => parole(!!r)); on('idee', () => morceau('idee', { encore: true })); on('retour_titre', () => { theme = null; });
  function parole(b) { if (b === parle) return; parle = b; moteur?.parole(b); }

  /** Sur les toits : les mains n'entrent que si Hamdan est tout près, et se taisent dès qu'on lui échappe. */
  function traquer(j) {
    if (!poursuite) return;
    if (maintenant() - dangerDit > 1000) { let d = 99; for (const id of ['hamdan', 'garde']) { const p = ctx.pnj?.obtenir?.(id)?.position; if (p && Math.abs(p.y - j.y) < 3) d = Math.min(d, Math.hypot(p.x - j.x, p.z - j.z)); } danger += (Math.max(0, Math.min(1, 1 - (d - 2) / 12)) - danger) * 0.12; }
    moteur.mains(Math.max(0, (danger - 0.62) / 0.38));
  }

  const voix = ctx.voix = creerVoix(ctx, () => moteur);                                       // les personnages parlent, dès qu'une prise existe
  import('../personnages/priere/adhan.js').then((m) => m.brancherAdhan(ctx, () => moteur)); // la ville se tait pendant l'appel ; vrai enregistrement s'il existe
  return {
    demarrer, jouer, musique, morceau, parole,
    get actif() { return moteur?.ac.state === 'running'; }, get theme() { return theme; }, get moteur() { return moteur; }, get directeur() { return directeur; },
    set vitalite(v) { vitalite = v; if (directeur) directeur.vitalite = v; }, danger(v) { danger = v; dangerDit = maintenant(); },
    /** @param {string} b biome, ou 'toits', 'lac', 'oasis', 'camp' @param {number} h heure @param {boolean} prioritaire appel du récit */
    ambiance(b, h, prioritaire = false) { const t = maintenant(); if (!prioritaire && t < priorite) return; if (prioritaire) priorite = t + 4000; biome = b; if (h !== undefined) heure = h; poser(); },
    /** Une scène impose son ambiance ; null la rend au jeu. */
    imposerAmbiance(b) { impose = b || null; if (!impose && generique) { generique = false; morceau('generique'); } poser(); },
    /** @param {'general'|'musique'|'effets'|'ambiance'|'voix'} quoi @param {number} v 0..1 */
    regler(quoi, v) { volumes[quoi] = v; if (moteur && !(quoi === 'general' && sourdine)) moteur.volume(quoi, v); },
    silence(b) { sourdine = b; if (moteur) moteur.volume('general', b ? 0 : volumes.general); },
    maj(dt = 0.016) {
      voix.maj(dt);
      if (!moteur || (tMaj -= dt) > 0) return; const pas = 0.1; tMaj = pas; const j = ctx.joueur, cam = ctx.camera; if (!j?.position) return;
      const o = cam?.position ?? j.position; oreille.x = o.x; oreille.y = o.y; oreille.z = o.z; if (cam?.matrixWorld) { const e = cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; oreille.dx = -e[8] / l; oreille.dz = -e[10] / l; }
      const v = j.aCheval ? Math.hypot(j.vitesse?.x || 0, j.vitesse?.z || 0) : 0; allure += (v - allure) * 0.25; const murs = impose ? 1e9 : distanceMurs(j.position), scene = !!(impose || ctx.sceneActive);
      moteur.ambiances.situer(pas, { y: impose ? 12 : o.y, v: allure, murs, versVille: versLa({ x: Math.max(-MURS.x, Math.min(MURS.x, o.x)), z: Math.max(-MURS.z, Math.min(MURS.z, o.z)) }, Math.max(1, murs)) });
      for (const s of SOURCES) { const p = (s.ancre && ctx.ANCRES_LIEUX?.[s.ancre]) || s, d = Math.hypot(p.x - o.x, p.z - o.z); moteur.ambiances.point(s.cle, s.nom, scene || d > s.portee ? 0 : s.volume * Math.min(1, (s.portee - d) / (s.portee * 0.3)) / (1 + (d / s.ref) ** 1.4), versLa(p, d)); }
      const dm = Math.hypot(DINANDIERS.x - o.x, DINANDIERS.z - o.z); if (!scene && dm < DINANDIERS.portee && heure > 7.5 && heure < 17.5 && (tMarteau -= pas) < 0) { if (coups-- > 0) { tMarteau = 0.26 + Math.random() * 0.1; jouer('marteau', { volume: 0.5 + Math.random() * 0.5, distance: dm + 4, pan: versLa(DINANDIERS, dm), ambiant: true }); } else { coups = 3 + Math.floor(Math.random() * 8); tMarteau = 3 + Math.random() * 11; } }
      const s = ctx.terrain ? surface({ x: j.position.x, y: j.position.y, z: j.position.z, construit: j.position.y - (ctx.terrain.hauteur?.(j.position.x, j.position.z) ?? 0) > 0.08 }) + (j.aCheval ? 'c' : 'p') : ''; if (s !== sols && s) { sols = s; const sol = s.slice(0, -1); for (const course of [false, true]) moteur.preparer(j.aCheval ? 'sabot' : 'pas', { sol, course }); }      // les pas d'un nouveau sol se fabriquent avant qu'on les entende tous
      const c = ctx.cheval; if (c?.position && c.visible !== false && !scene) { const d = j.aCheval ? 0 : Math.hypot(c.position.x - o.x, c.position.z - o.z); moteur.allures.reposer(pas, { v: Math.abs(c.vitesse || 0), distance: d, pan: d ? versLa(c.position, d) : 0 }); }
      traquer(j.position);
      if ((tMur -= pas) < 0) { tMur = 0.5; mur = false; }
      directeur.maj(pas, { x: o.x, y: o.y, z: o.z, dx: oreille.dx, dz: oreille.dz, heure, allure: Math.hypot(j.vitesse?.x || 0, j.vitesse?.z || 0), muet: scene || parle || poursuite || !MONDE.has(theme) || !!moteur.morceaux.enCours, mur: occulte });
    },
  };
  /** Un mur entre l'oreille et le musicien ? Vérifié deux fois par seconde. */
  function occulte(p, d) { if (tMur < 0.5 || !ctx.collisions?.rayon || d < 3) return mur; const dir = { x: (p.x - oreille.x) / d, y: (p.y + 1.2 - oreille.y) / d, z: (p.z - oreille.z) / d }; try { mur = ctx.collisions.rayon(oreille, dir, d - 0.8) < d - 1.6; } catch { mur = false; } return mur; }
}
