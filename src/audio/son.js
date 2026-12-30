/**
 * Le son du jeu, vu par le reste du jeu. De vrais enregistrements, chacun avec une cause visible ; sinon, le silence.
 *
 *   jouer(nom, { volume, hauteur, pan, sol, delai, distance })   un son du monde (voir table.js)
 *   ambiance(lieu, heure) · imposerAmbiance(lieu | null)         le lieu qu'on entend ; une scène peut imposer le sien
 *   musique(theme, fondu)                                        appels du récit : ils mènent à un emplacement de vrai morceau, ou au silence
 *   morceau(nom)                                                 lance un emplacement : titre, serment, premiere_sortie, idee, armee, separation, generique
 *   parole(bool) · regler(famille, 0..1) · silence(bool) · demarrer() · maj(dt)
 */
import { creerMoteurAudio } from './moteur.js';
import { creerAmbiances, lieuDe } from './ambiances.js';
import { creerAllures } from './allures.js';
import { creerCauses } from './causes.js';
import { SOL_DE } from './table.js';
import { EN_IFRIQIYA } from '../regions/region.js';

/** Thèmes que le récit demande quand rien de particulier ne se passe : ils veulent dire « rends-moi le monde ». */
const MONDE = new Set(['medina', 'desert', 'nuit', 'chevauchee']);
/** Enceinte de Tunis, demi-côtés en mètres ; place de la Zitouna ; souk couvert. */
const MURS = { x: 170, z: 150 }, PLACE = { x: 33, z: -4, r: 34 }, SOUK = { x0: 22, x1: 39, z0: 24, z1: 90 };

/** @param {object} ctx contexte du jeu (peut être partiel) */
export function creerSon(ctx = {}) {
  let moteur = null, ambiances = null, allures = null, causes = null, theme = null, biome = null, heure = 12, sourdine = false, impose = null, priorite = 0, tMaj = 0, tLit = 0, parle = false, generique = false, voulu = null;
  const volumes = { general: 0.8, musique: 0.7, effets: 0.9, ambiance: 0.8, voix: 0.9 }, maintenant = () => performance.now(), oreille = { x: 0, y: 0, z: 0, dx: 0, dz: 1 };
  const versLa = (p, d) => Math.max(-0.85, Math.min(0.85, ((p.x - oreille.x) * -oreille.dz + (p.z - oreille.z) * oreille.dx) / Math.max(1, d)));

  function demarrer() {
    if (moteur) { if (moteur.ac.state === 'suspended' && !document.hidden) moteur.ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const ac = new AC({ latencyHint: 'interactive' });
    moteur = creerMoteurAudio(ac); ambiances = creerAmbiances(moteur); allures = creerAllures({ ac, jouer: (n, o) => moteur.jouer(n, o) }); causes = creerCauses(ctx, moteur, oreille, versLa);
    for (const k in volumes) moteur.volume(k, k === 'general' && sourdine ? 0 : volumes[k]); moteur.parole(parle);
    if (voulu) { moteur.morceaux.jouer(voulu); voulu = null; } if (ac.state === 'suspended') ac.resume();
  }
  for (const g of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(g, demarrer, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => { if (!moteur) return; moteur.morceaux.pause(document.hidden); if (document.hidden) moteur.ac.suspend(); else moteur.ac.resume(); });

  const distanceMurs = (p) => Math.hypot(Math.max(0, Math.abs(p.x) - MURS.x), Math.max(0, Math.abs(p.z) - MURS.z));
  /** Le lieu entendu : une cinématique passe avant le récit, qui passe avant l'appel général. */
  function lieu() {
    if (impose) return lieuDe(impose); const p = ctx.joueur?.position; if (biome !== 'ville' || !p || !EN_IFRIQIYA) return lieuDe(biome);
    if (distanceMurs(p) > 0) return 'campagne'; if (p.y > 15.5) return 'toits'; if (Math.hypot(p.x - PLACE.x, p.z - PLACE.z) < PLACE.r && p.z < SOUK.z0) return 'place';
    return p.x > SOUK.x0 && p.x < SOUK.x1 && p.z >= SOUK.z0 && p.z < SOUK.z1 ? 'souk' : 'ruelle';
  }

  function morceau(nom, o) { if (moteur) return moteur.morceaux.jouer(nom, o); voulu = nom; return Promise.resolve(false); }
  /** Les appels du récit. Ce que la section 8 de la conception ne prévoit pas mène au silence. */
  function musique(nom, fondu = 2.5) {
    if (nom === theme && !(nom === 'tension' && fondu < 4)) return; const avant = theme; theme = nom || null;
    if (nom === 'titre') { moteur?.morceaux.oublier(); generique = false; morceau('titre', { encore: true }); return; }
    if (nom === 'chevauchee' && fondu < 4) { moteur?.morceaux.arreter(2); morceau('premiere_sortie'); return; }
    if (nom === 'tension' && fondu < 4 && impose !== 'tente') { morceau('armee'); return; }
    if (nom === 'emotion' && impose === 'tente') { if (avant !== 'tension') generique = true; moteur?.morceaux.arreter(4); return; }
    if (nom === 'emotion') { moteur?.morceaux.arreter(3); morceau(avant === 'tension' ? 'separation' : 'serment'); return; }
    voulu = null; moteur?.morceaux.arreter(nom ? 5 : fondu, MONDE.has(nom));
  }

  // On passe toujours par moteur.jouer : la prière y pose son filtre (priere/adhan.js)
  function jouer(nom, o) {
    if (!moteur || document.hidden) return false; if (nom === 'idee') { morceau('idee', { encore: true }); return true; }
    if (nom === 'pas' && impose === 'damas') return moteur.jouer(nom, { ...o, sol: 'neige' }); // Damas est sous la neige
    return moteur.jouer(nom, o);
  }

  // Le jeu émet, le son écoute : personne n'a besoin d'appeler creerSon pour les pas et les sabots.
  const on = (n, fn) => ctx.evenements?.on(n, fn);
  /** Surface sous un pied : dalle, piste de terre, ou sol du lieu. */
  function surface(e) { if (e?.construit) return 'pierre'; const b = ctx.terrain?.biome?.(e.x, e.z); if (b === 'ville') return EN_IFRIQIYA && distanceMurs(e) > 0 ? 'terre' : 'pierre'; if (b !== 'dune' && b !== 'sebkha' && ctx.terrain?.distancePiste?.(e.x, e.z) < 3) return 'terre'; return SOL_DE[b] || 'terre'; }
  const barq = (nom, volume, delai) => { const p = ctx.cheval?.position, d = p && !ctx.joueur?.aCheval ? Math.hypot(p.x - oreille.x, p.z - oreille.z) : 0; jouer(nom, { volume, delai, distance: d, pan: d ? versLa(p, d) : 0 }); };
  on('pas', (e) => moteur && !document.hidden && allures.pas({ v: e.vitesse || 2, sol: impose === 'damas' ? 'neige' : surface(e), eau: e.eau }));
  on('sabot', (e) => { if (!moteur || document.hidden) return; const monte = ctx.joueur?.aCheval !== false, d = monte ? 0 : Math.hypot(e.x - oreille.x, e.z - oreille.z); allures.foulee({ v: e.vitesse || 2, sol: surface(e), eau: e.eau, monte, distance: d, pan: monte ? 0 : versLa(e, d) }); });
  on('sauter', () => { if (ctx.joueur?.aCheval) jouer('souffle'); else jouer('tissu'); });
  on('atterrir', (e) => {
    const v = Math.min(1.1, 0.35 + (e?.force || 3) * 0.08), sol = e?.x === undefined ? 'terre' : surface({ x: e.x, z: e.z, construit: e.y - (ctx.terrain?.hauteur?.(e.x, e.z) ?? e.y) > 0.08 });
    if (e?.cheval) { for (let k = 0; k < 4; k++) jouer('sabot', { sol, course: true, volume: v, delai: k * 0.055 }); jouer('selle'); } else jouer('reception', { volume: v });
  });
  on('grimper', () => jouer('tissu')); on('monter', () => { jouer('tissu'); jouer('selle', { delai: 0.25 }); barq('ebrouer', 0.6, 0.9); }); on('descendre', () => { jouer('selle'); jouer('reception', { volume: 0.4, delai: 0.35 }); });
  on('barq_appele', () => barq('hennir', 0.8, 0.7)); on('barq_arrive', () => barq('ebrouer', 0.9, 0)); on('barq_essouffle', () => barq('ebrouer', 0.9, 0));
  on('replique', (r) => parole(!!r)); on('idee', () => morceau('idee', { encore: true })); on('retour_titre', () => { theme = null; });
  function parole(b) { if (b === parle) return; parle = b; moteur?.parole(b); }

  import('../personnages/priere/adhan.js').then((m) => m.brancherAdhan(ctx, () => moteur)); // la ville se tait pendant l'appel, et le vrai muezzin s'élève
  return {
    demarrer, jouer, musique, morceau, parole,
    get actif() { return moteur?.ac.state === 'running'; }, get theme() { return theme; }, get moteur() { return moteur; },
    /** @param {string} b biome, ou 'toits', 'lac', 'oasis', 'camp' @param {number} h heure @param {boolean} prioritaire appel du récit */
    ambiance(b, h, prioritaire = false) { const t = maintenant(); if (!prioritaire && t < priorite) return; if (prioritaire) priorite = t + 4000; biome = b; if (h !== undefined) heure = h; },
    /** Une scène impose son ambiance ; null la rend au jeu. */
    imposerAmbiance(b) { impose = b || null; tLit = 0; if (!impose && generique) { generique = false; morceau('generique'); } },
    /** @param {'general'|'musique'|'effets'|'ambiance'|'voix'} quoi @param {number} v 0..1 */
    regler(quoi, v) { volumes[quoi] = v; if (moteur && !(quoi === 'general' && sourdine)) moteur.volume(quoi, v); },
    silence(b) { sourdine = b; if (moteur) moteur.volume('general', b ? 0 : volumes.general); },
    maj(dt = 0.016) {
      if (!moteur || (tMaj -= dt) > 0) return; const pas = 0.1; tMaj = pas; const j = ctx.joueur, cam = ctx.camera; if (!j?.position) return;
      const o = cam?.position ?? j.position; oreille.x = o.x; oreille.y = o.y; oreille.z = o.z; if (cam?.matrixWorld) { const e = cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; oreille.dx = -e[8] / l; oreille.dz = -e[10] / l; }
      const scene = !!(impose || ctx.sceneActive); causes.maj(pas, heure, scene);
      if ((tLit -= pas) < 0) { tLit = 0.5; ambiances.maj(biome || impose ? lieu() : 'aucune', heure, scene ? 0 : causes.presse); }
      const c = ctx.cheval; if (c?.position && c.visible !== false && !scene) { const d = j.aCheval ? 0 : Math.hypot(c.position.x - o.x, c.position.z - o.z); allures.reposer(pas, { v: Math.abs(c.vitesse || 0), distance: d, pan: d ? versLa(c.position, d) : 0 }); }
    },
  };
}
