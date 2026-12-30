/**
 * Moteur de récit : enchaîne des étapes décrites en données, enregistre à chacune,
 * et sait reprendre ou sauter n'importe où.
 */
import { MISSION1 } from './donnees/mission1.js';
import { MISSION2 } from './donnees/mission2.js';
import { PERSONNAGES } from './donnees/personnages.js';
import { TYPES } from './etapes.js';
import { creerAncres } from './ancres.js';
import { creerActeurs } from './acteurs.js';
import { creerInteractions, creerRencontres, creerObservations, creerAmbianceDuMonde } from './rencontres.js';
import { HISTOIRE } from '../regions/region.js';
import { creerParoles, completer } from './paroles.js';
import { creerQuestions } from './questions.js';
import { creerAssise } from './assise.js';
import { creerSecrets } from './secrets.js';
import { creerLecon } from './lecon.js';
import { creerPriereRecit } from './priere_recit.js';
import { creerMuletier } from './muletier.js';
import { creerTrouvailles } from './trouvailles.js';
import { creerBadauds } from './badauds.js';
import { creerAbriRecit } from './abri_recit.js';

/** En balade, aucun film : ni leurs scènes ni Damas ne sont chargés. */
const SANS_FILM = { active: false, id: null, preparer: async () => {}, jouer: async () => {}, oublier: () => {}, arreter: () => {}, passer: () => {}, avancer: () => {}, maj: () => {} };
const CLE = 'ibn.recit.v1';
const ETAPES = [MISSION1, MISSION2].flatMap((mi) => mi.etapes.map((e) => ({ ...e, mission: mi })));
const indexDe = (id) => ETAPES.findIndex((e) => e.id === id);
/** Étapes disparues : une vieille sauvegarde reprend à celle qui les remplace. */
const REMPLACEES = { m2_tableau: 'm2_convaincre', m2_abili: 'm2_envoi' };
/** Étapes où l'on se promène : on y reprend la partie exactement où on l'avait laissée. */
const PROMENADE = new Set(['aller', 'parler', 'lecon', 'monter', 'preuves', 'duel', 'libre']);
const etatNeuf = () => ({ etape: ETAPES[0].id, preuves: [], indices: [], observations: [], idees: [], libre: false, heure: null, position: null, angle: 0, monte: false });

/** @param {object} ctx contexte du jeu ; ctx.interface et ctx.son doivent exister */
export function creerRecit(ctx) {
  let enTitre = false, etat = completer(etatNeuf()), courante = null, active = null, jeton = 0, demarre = false, transition = false, lecture = false, tSauve = 0, suspendu = false;
  const minuteurs = [];

  const m = {
    ctx, get etat() { return etat; }, ancres: null, acteurs: null, interactions: null, cinematiques: null, rencontres: null,
    nom: (id) => (id === 'abili' ? 'al-Abili' : PERSONNAGES[id]?.nom || id),
    titre: (e) => (e.titre || e.mission?.titre || courante?.mission.titre),
    /** Vrai tant que l'étape donnée est bien celle en cours. */
    valide: (e) => !!courante && (courante.id === e.id || e.id.startsWith(courante.id)),
    /** Attente en temps de jeu : s'arrête quand le jeu est en pause. */
    attendre: (s) => new Promise((fin) => minuteurs.push({ s, fin })),
    sauver, indice, installer,
    aUneAide(texte, touche) { if (texte) m.interactions.suggerer(texte, touche); },
    courante: () => courante,
    /** Numéro d'une étape, ou de l'étape en cours. */
    rang: (id) => indexDe(id || etat.etape),
    phase: () => { const i = indexDe(etat.etape); return i < indexDe('m2_matin') ? 'avant' : i <= indexDe('m2_convaincre') ? 'panique' : i < indexDe('libre') ? 'soir' : 'libre'; },
  };

  const pret = (async () => {
    m.ancres = await creerAncres(ctx);
    m.acteurs = creerActeurs(ctx, m.ancres);
    m.interactions = creerInteractions(ctx);
    m.paroles = creerParoles(m); m.questions = creerQuestions(m); m.assise = creerAssise(m); m.secrets = creerSecrets(m);
    m.lecon = creerLecon(m); m.priere = creerPriereRecit(m); m.muletier = creerMuletier(m); m.trouvailles = creerTrouvailles(m); m.badauds = creerBadauds(m); m.abri = creerAbriRecit(m);
    m.acteurs.surPlacer = (id) => { m.priere.oublier(id); m.abri.oublier(id); };
    m.cinematiques = HISTOIRE ? (await import('./cinematiques.js')).creerCinematiques(ctx, m) : SANS_FILM;
    m.rencontres = creerRencontres(m);
    m.observations = creerObservations(m);
    m.monde = creerAmbianceDuMonde(m);
  })();

  function lire() { try { const t = ctx.sauvegarde?.lire ? ctx.sauvegarde.lire('recit') : JSON.parse(localStorage.getItem(CLE)); if (t && REMPLACEES[t.etape]) t.etape = REMPLACEES[t.etape]; return t && indexDe(t.etape) >= 0 ? completer({ ...etatNeuf(), ...t }) : null; } catch { return null; } }
  function sauver() {
    if (demarre && PROMENADE.has(courante?.type) && !m.cinematiques?.active) { const p = ctx.joueur.position; etat.heure = ctx.temps.heure; etat.jour = ctx.temps.jour; etat.angle = Math.round(ctx.joueur.angle * 100) / 100; etat.monte = !!ctx.joueur.aCheval; etat.position = [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, Math.round(p.z * 10) / 10]; } else if (demarre && courante && !PROMENADE.has(courante.type)) etat.position = null;
    try { if (ctx.sauvegarde?.ecrire) ctx.sauvegarde.ecrire('recit', etat); else localStorage.setItem(CLE, JSON.stringify(etat)); } catch { /* stockage indisponible : on joue quand même */ }
  }
  /** Derrière le titre, l'endroit où l'on s'était arrêté, à l'heure qu'il y était. */
  function fondDuTitre() {
    const s = lire(); if (!s) return;
    const p = s.position, a = p ? { x: p[0], y: p[1], z: p[2], angle: s.angle || 0 } : m.ancres.ancre(ETAPES[indexDe(s.etape)].reprise || 'zitouna_place');
    if (ctx.joueur.aCheval) ctx.joueur.descendre();
    ctx.joueur.teleporter(a.x, a.z, a.angle, a.y); if (p && s.heure !== null) ctx.temps.reglerHeure(s.heure);
  }
  /** Ce qui se passe aujourd'hui et ce qui s'est passé hier : le calendrier ne le note qu'au changement de jour, une partie neuve l'aurait manqué. */
  function noterLeJour() {
    const J = ctx.jour, n = ctx.temps.jour; if (!J?.prevoir || J.numero !== n) return; const noter = (quand, l) => { for (const e of l) etat.faits[quand + e.replace(/_\d+$/, '')] = 1; };
    for (const k in etat.faits) if (/^(hier|auj)_/.test(k)) delete etat.faits[k];
    noter('auj_', J.evenements); if (n > 1) { const h = J.prevoir(n - 1); noter('hier_', h.evenements); if (/orage/.test(h.ciel)) etat.faits.hier_orage = 1; }
  }
  function indice(id) {
    if (etat.indices.includes(id)) return;
    etat.indices.push(id); ctx.son?.jouer('indice');
  }

  /** Applique au décor ce que l'étape déclare. */
  function installer(monde, retour) {
    if (!monde) return;
    if (monde.heure !== undefined) ctx.temps.reglerHeure(monde.heure);
    if (monde.lecon !== undefined) m.lecon.installer(monde.lecon);
    if (monde.acteurs) for (const id in monde.acteurs) m.acteurs.placer(id, monde.acteurs[id]);
    if (monde.barq !== undefined && ctx.cheval) {
      if ('visible' in ctx.cheval) ctx.cheval.visible = !!monde.barq; else ctx.cheval.groupe.visible = !!monde.barq;
      if (monde.barq) { const a = m.ancres.ancre(monde.barq); if (!retour || !ctx.joueur.aCheval) ctx.cheval.teleporter(a.x, a.z, a.angle); }
    }
  }
  /** Reconstruit le décor tel qu'il est à l'étape `i`, en cumulant les précédentes. */
  function reconstruire(i) {
    const total = { acteurs: {} };
    // `pendant` : ce qui a changé pendant la conversation d'une étape déjà finie
    for (const w of ETAPES.slice(0, i + 1).flatMap((e, k) => (k < i ? [e.monde, e.pendant] : [e.monde]))) { if (!w) continue; Object.assign(total.acteurs, w.acteurs); if (w.lecon !== undefined) total.lecon = w.lecon; if (w.heure !== undefined) total.heure = w.heure; if (w.barq !== undefined) total.barq = w.barq; }
    if (total.barq && i >= indexDe('m2_revelation') && i < indexDe('m2_tambours')) total.barq = null;   // il attend près du joueur
    const pres = total.barq === null; if (pres) delete total.barq;
    installer(total, true);
    return pres;
  }

  const uneImage = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
  /** Sous le noir, avant la première étape : un personnage à la fois, sinon l'image s'arrête le temps de les fabriquer tous. */
  async function naitre(acteurs) { ctx.joueur.figer(true); for (const id in acteurs) { await uneImage(); m.acteurs.placer(id, acteurs[id]); } await uneImage(); }

  function reprendreHeure() { if (suspendu) { suspendu = false; ctx.temps.vitesse = 1; } }

  async function entrer(i, { reprise = false, garder = false } = {}) {
    const e = ETAPES[i], moi = ++jeton, ui = ctx.interface;
    transition = false;                                            // un saut d'étape pendant un carton ne laisse pas la touche E bloquée
    active?.sortir?.(); active = null; courante = e; etat.etape = e.id; etat.libre = e.type === 'libre';
    ui.invite(null); ctx.joueur.figer(false); reprendreHeure();
    if (!reprise) { await m.priere.laisserFinir(e, () => moi === jeton); if (moi !== jeton) return; }
    if (reprise) {
      ui.fermerDialogue?.();
      const pres = reconstruire(i), la = garder && etat.position, a = la ? { x: la[0], y: la[1], z: la[2], angle: etat.angle || 0 } : m.ancres.ancre(e.reprise || 'zitouna_place');
      if (ctx.joueur.aCheval) ctx.joueur.descendre();
      ctx.joueur.teleporter(a.x, a.z, a.angle, a.y);
      if (la && etat.heure !== null) { ctx.temps.reglerHeure(etat.heure); if (etat.jour) ctx.temps.jour = etat.jour; }
      if (pres && ctx.cheval) { if ('visible' in ctx.cheval) ctx.cheval.visible = true; ctx.cheval.teleporter(a.x + 2.6, a.z + 1.5, a.angle); }
      if (la && etat.monte && ctx.cheval) { ctx.cheval.teleporter(a.x, a.z, a.angle); ctx.joueur.monter(); }
    }
    if (!reprise && e.jours) ctx.temps.jour += e.jours;                                              // la ville a vécu sans nous
    sauver();
    ctx.evenements.emettre('etape', { id: e.id, mission: e.mission.id });
    if (e.carton && !reprise) {
      transition = true; ctx.joueur.figer(true);
      await ui.fondu(1, 0.7, '#080605'); if (moi !== jeton) return;
      installer(e.monde); const a = m.ancres.ancre(e.reprise); if (e.placer) ctx.joueur.teleporter(a.x, a.z, a.angle, a.y); sauver();
      if (e.monde?.lecon) m.lecon.preparer().catch(() => {});       // sous le noir du carton, sans l'attendre
      await ui.carton(e.carton.titre, { sous: e.carton.sous, duree: 2.6 }); if (moi !== jeton) return;
      ctx.joueur.figer(false); transition = false; ui.fondu(0, 1.1);
    } else if (!reprise) {
      installer(e.monde);
      if (e.placer) { const a = m.ancres.ancre(e.reprise); if (ctx.joueur.aCheval) ctx.joueur.descendre(); ctx.joueur.teleporter(a.x, a.z, a.angle, a.y); sauver(); }
      if (e.type !== 'cinematique' && ui.opaciteFondu > 0) ui.fondu(0, 1);
    } else if (e.type !== 'cinematique') ui.fondu(0, 1);
    m.monde.imposer = e.musique || null;
    if (e.objectif && e.type !== 'preuves') ui.objectif(e.objectif, { mission: e.mission.titre, detail: e.detail }); else if (e.type === 'cinematique' || e.type === 'dialogue') ui.objectif(null);
    if (e.aide) ui.aide(e.aide, 12);
    if (e.son) ctx.son?.jouer(e.son);
    if (e.type === 'libre') { sauver(); if (!garder) ui.aide([['C', 'observer'], ['Tab', 'Carnet'], ['M', 'carte'], ['H', 'siffler Barq'], ['X', 's’asseoir']], 14); }
    let fait = false;
    const suite = () => {
      if (fait || moi !== jeton) return; fait = true;
      for (const x of e.indices || []) indice(x); if (e.indice) indice(e.indice); if (e.note_fait) m.paroles.noter(e.note_fait);
      ctx.evenements.emettre('etape_finie', { id: e.id });
      // Laisse le code de l'étape se terminer avant de la démonter.
      setTimeout(() => { if (moi === jeton && i + 1 < ETAPES.length) entrer(i + 1).catch((x) => console.error('Étape :', x)); }, 0);
    };
    if (e.suspendre && ctx.temps.vitesse === 1) { suspendu = true; ctx.temps.vitesse = 0; }        // une course de quelques minutes : l'heure attend, et l'appel avec elle
    const a = TYPES[e.type](m, e, suite);
    if (moi === jeton) active = a; else a?.sortir?.();
  }

  ctx.evenements.on('trace', (t) => m.paroles?.noter(t));

  ctx.evenements.on('retour_titre', async () => { recit.quitter(); await ctx.interface.fondu(1, 0.6, '#080605'); ctx.interface.fondu(0, 1.2); recit.demarrer(); });

  const recit = {
    pret, get etat() { return etat; }, get demarre() { return demarre; }, etapes: ETAPES.map((e) => e.id), ancres: () => m.ancres,
    /** Une scène, un fondu ou une transition occupe l'écran : les menus attendent. */
    get occupe() { return enTitre || lecture || m.masque || transition || !!m.cinematiques?.active || m.interactions?.occupe || !!m.acteurs?.enConversation; },
    get cinematique() { return m.cinematiques; }, get active() { return active; }, get courante() { return courante; }, moteur: m,
    get aUneSauvegarde() { return !!lire(); },
    get noteSauvegarde() { const s = lire(); if (!s) return ''; const e = ETAPES[indexDe(s.etape)]; return e.type === 'libre' ? 'Balade libre' : `${e.mission.titre}, ${e.note.charAt(0).toLowerCase()}${e.note.slice(1)}`; },
    /**
     * Sans argument : écran titre, puis la partie. Avec { nouvelle } ou { sauter } : directement.
     * @param {{nouvelle?:boolean, continuer?:boolean, sauter?:string}} o
     */
    async demarrer({ nouvelle = false, continuer = false, sauter = null } = {}) {
      await pret; let continuant = continuer;
      if (!nouvelle && !continuer && !sauter) {
        if (enTitre) return; enTitre = true; ctx.joueur.figer(true); fondDuTitre();
        let r; try { await ctx.interface.pret; ctx.interface.hudVisible(false); const ui = ctx.interface;
          r = await ui.titre({ continuer: recit.aUneSauvegarde, note: recit.noteSauvegarde, surNouvelle: () => m.cinematiques.preparer('prologue').catch(() => {}) });
          // Le titre reste allumé jusqu'à ce que l'image suivante soit prête
          if (r === 'nouvelle' && recit.aUneSauvegarde && ctx.sauvegarde?.recommencer) { m.cinematiques.oublier(); await ui.fondu(1, 0.6, '#080605'); ctx.sauvegarde.recommencer(); return; }
          if (r === 'nouvelle') { await m.cinematiques.preparer('prologue').catch(() => {}); ui.fermerTitre(0.8); await ui.fondu(1, 0.7, '#080605'); } else { m.cinematiques.oublier(); ui.fermerTitre(0.7); } } finally { enTitre = false; ctx.interface.hudVisible(true); ctx.joueur.figer(false); }
        nouvelle = r === 'nouvelle'; continuant = r === 'continuer';
      }
      const s = nouvelle ? null : lire(); etat = s || completer(etatNeuf());
      if (nouvelle && !recit.installe) { ctx.joueur.figer(true); for (const _ of m.rencontres.naitre()) await uneImage(); }
      if (!recit.installe) { recit.installe = true; m.rencontres.installer(); m.secrets.installer(); m.muletier.installer(); }
      demarre = true; noterLeJour();
      if (sauter) await recit.sauterA(sauter); else {
        m.questions.rattraper(); const q = continuant && PROMENADE.has(ETAPES[indexDe(etat.etape)].type) ? m.questions.derniere : null, posee = q ? ctx.interface.derniereQuestion(q.texte) : null;
        if (nouvelle) await naitre(ETAPES[0].monde?.acteurs);
        await entrer(indexDe(etat.etape), { reprise: true, garder: true });
        if (posee) { lecture = true; ctx.joueur.figer(true); try { await posee; } finally { lecture = false; ctx.joueur.figer(false); } }
      }
    },
    /** Va directement à une étape, en donnant les indices que le joueur aurait déjà. */
    async sauterA(id) {
      const i = indexDe(id); if (i < 0) { console.warn(`Récit : étape inconnue « ${id} »`); return; }
      await pret; m.cinematiques.arreter();
      if (!recit.installe) { recit.installe = true; m.rencontres.installer(); m.secrets.installer(); m.muletier.installer(); }
      demarre = true;
      for (let k = 0; k < i; k++) { const e = ETAPES[k]; if (e.note_fait) etat.faits[e.note_fait] ||= 1; for (const x of [...(e.indices || []), e.indice, ...(e.preuves || []).map((p) => p.indice)]) if (x && !etat.indices.includes(x)) etat.indices.push(x); if (e.preuves) etat.preuves = e.preuves.map((p) => p.id); if (e.idee && !etat.idees.includes(e.idee)) etat.idees.push(e.idee); }
      if (i <= indexDe('m2_preuves')) etat.preuves = [];
      etat.etape = id; m.questions.rattraper();
      await entrer(i, { reprise: true });
    },
    effacer() { try { ctx.sauvegarde?.effacer?.('recit'); localStorage.removeItem(CLE); } catch { /* rien à effacer */ } etat = completer(etatNeuf()); },
    /** Quitte la partie en cours (retour au titre). */
    quitter() { sauver(); jeton++; reprendreHeure(); active?.sortir?.(); active = null; courante = null; demarre = false; transition = false; ctx.interface.fermerDialogue?.(); if (ctx.interface.ouvert) ctx.interface.fermerCarnet?.(true); m.cinematiques?.arreter(); ctx.interface.objectif(null); ctx.interface.invite(null); m.assise?.lever(); },
    reperes: [],
    /** À appeler à chaque image, après la caméra et le ciel, avant le rendu. */
    maj(dt) {
      if (!m.monde) return;
      if (ctx.interface.enPause) return;
      m.cinematiques.maj(dt); m.acteurs.maj(dt);
      if (!demarre) return;
      for (let i = minuteurs.length - 1; i >= 0; i--) if ((minuteurs[i].s -= dt) <= 0) minuteurs.splice(i, 1)[0].fin();
      const cine = m.cinematiques.active, bloque = cine || transition || m.acteurs.enConversation || ctx.interface.ouvert || lecture;
      m.lecon.maj(dt); m.priere.maj(dt); m.abri.maj(dt); m.badauds.maj(dt); m.muletier.maj(dt);
      if (!cine && !transition) active?.maj?.(dt);
      const course = courante?.type === 'poursuite';
      m.observations.maj(dt, bloque || course || m.interactions.occupe || active?.bloqueObservation?.());
      m.interactions.maj(dt, cine || transition || lecture || (course && !!ctx.interface.dialogueActif));
      const calme = !bloque && !course && courante?.type !== 'suivre';
      m.assise.maj(dt, calme && !m.interactions.occupe);
      if (!bloque) m.paroles.maj(dt); if (!cine && !transition) { m.secrets.maj(dt, calme && !m.interactions.occupe); m.trouvailles.maj(dt, calme && !m.interactions.occupe); }
      m.rencontres.maj(dt, calme && !m.interactions.occupe && !m.assise.assis); m.questions.maj(dt, calme && !m.interactions.occupe && !m.assise.assis);
      if (!cine) m.monde.maj(dt, calme && !m.assise.assis);
      if (active?.reperes && !transition) { recit.reperes = active.reperes(); if (!course) for (const r of m.observations.reperes()) recit.reperes.push(r); if (ctx.cheval && !ctx.joueur.aCheval && ctx.cheval.visible !== false && indexDe(etat.etape) > indexDe('m2_barq')) recit.reperes.push({ x: ctx.cheval.position.x, z: ctx.cheval.position.z, type: 'cheval', portee: 400 }); } else recit.reperes = [];
      if (!bloque && (tSauve += dt) > 12) { tSauve = 0; sauver(); }
    },
  };
  return recit;
}
