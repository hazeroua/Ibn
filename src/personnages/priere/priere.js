/**
 * La prière dans la vie de la ville : cinq fois par jour, l'appel, l'office et le retour.
 *   ctx.priere = { moment, prochaine, enCours, lieu, flux, ville, … }   événement « priere » : { etape: 'appel' | 'debut' | 'fin', nom }
 * Aucune récompense, aucun reproche : le joueur regarde, attend, se joint au rang ou passe son chemin (CONCEPTION, section 11).
 */
import { PRIERES, estVendredi, franchie, prochaine } from './heures.js';
import { composerOffice } from './office.js';
import { creerFidelesModeles, creerAssemblee } from './foule_priere.js';
import { HABITS_PRIERE, assembleeZitouna } from './rangs.js';
import { creerFlux, dansMosquee, presMosquee } from './flux.js';
import { placesDuJour, ANCRES_ECOLE } from './journee.js';
import { creerSeuil } from './seuil.js';
import { PRECHE, creerPreche } from './vendredi.js';
import { creerPigeons } from './pigeons.js';
import { ANCRES_PETITE_ECOLE, creerEcole } from './ecole.js';
import { creerCampagnePriere } from './campagne_priere.js';
import { creerPetite } from './petite.js';
import { QUARTIERS } from '../../monde/batiments/mosquee_quartier.js';
import { creerMuezzin } from './muezzin.js';
import { creerVillePriere } from './ville_priere.js';
import { creerJoueurPriere } from './joueur_priere.js';
import { COUR, SALLE } from '../../monde/batiments/mosquee_plan.js';
import { creerRegard } from './regard.js';
import { horsZone, installerInterieurs } from '../../monde/batiments/mosquee_atelier.js';

const MURS = { x0: SALLE.x0, x1: SALLE.x1, z0: COUR.z0, z1: SALLE.z1 };
const APPEL = 64, LEVER = 54, FIN_MUEZZIN = 40, AVANCE = 75, LENT = 0.15, RETOUR = 42, VILLE = 230;
/** Rangs d'hommes à chaque prière ; le vendredi à midi déborde dans la cour. */
const RANGS = { aube: 5, midi: 9, apres_midi: 9, coucher: 10, nuit: 8 };
/** Étapes du récit qui ont besoin de la foule ou de la rue : la prière attend leur fin. */
const OCCUPE = new Set(['poursuite', 'cinematique', 'duel', 'dialogue', 'suivre', 'prendre']);
const OFFICES = { 2: composerOffice(2), 3: composerOffice(3), 4: composerOffice(4) };

/** Les passants et les marchands suivent l'appel. */
const VILLE_BRANCHEE = true;

export function creerPriere(ctx, { avecVille = VILLE_BRANCHEE } = {}) {
  const fideles = assembleeZitouna({ rangs: 11, dames: 2, cour: 4 }), modeles = creerFidelesModeles(HABITS_PRIERE), assemblee = creerAssemblee(modeles, fideles);
  const dedans = () => { const c = ctx.camera.position; return c.x > SALLE.x0 && c.x < SALLE.x1 && c.z > SALLE.z0 && c.z < SALLE.z1 && c.y < SALLE.sol + SALLE.plafond; }; /* de la salle, on ne voit aucune rue */
  const vu = (x, y, z) => !dedans() && (ctx.pnj?.foule?.vie?.rues.vu(x, y, z) ?? false), flux = creerFlux(fideles, placesDuJour(), { vu }), seuil = creerSeuil(fideles), muezzin = creerMuezzin(ctx), preche = creerPreche(ctx, flux), pigeons = creerPigeons(ctx), regard = creerRegard(ctx);
  const petits = QUARTIERS.map((q, i) => creerMuezzin(ctx, { lieu: q.minaret, R: 0.84, coeur: 0.5, apres: 2.5 + i * 2.2, graine: 50 + i * 27, robe: ['#c9b48e', '#d8d0bc', '#a8967a'][i % 3] })), ecole = creerEcole(ctx, modeles), campagne = ctx.lieux ? creerCampagnePriere(ctx, modeles) : null;
  const ouverte = QUARTIERS.find((q) => q.ouverte), petite = ouverte ? creerPetite(ctx, modeles, ouverte) : null; let duree = 0;
  const interieurs = installerInterieurs(ctx); ctx.scene.add(assemblee.groupe, seuil.maillage);
  let ville = null, etape = 'attente', s = 0, due = null, venue = null, heure = ctx.temps.heure, premiere = true, horloge = 0, partition = null, journee = 0, plus = 0, voix = 0;
  const annonce = { etape: '', nom: '' }, dire = (e, nom) => { annonce.etape = e; annonce.nom = nom; ctx.evenements?.emettre('priere', annonce); };

  const occupee = () => !!ctx.sceneActive || !!ctx.recit?.occupe || (!!ctx.recit?.active && !ctx.recit.etat?.libre && OCCUPE.has(ctx.recit.courante?.type));
  const presse = () => !!ctx.sceneActive || (!!ctx.recit?.active && ['poursuite', 'duel', 'cinematique'].includes(ctx.recit.courante?.type));
  const pres = () => { const p = ctx.joueur.position; return presMosquee(p.x, p.z); };
  /** `net` : personne ne regarde, ou l'heure vient de sauter (chargement, récit) : ceux qui devraient déjà être là y sont. Sinon tous viennent à pied. */
  function venir(p, delai, net = !pres() || delai < APPEL + AVANCE - 12) { venue = p; const v = p.nom === 'midi' && estVendredi(ctx.temps.jour); flux.appeler({ delai, rangs: v ? 11 : RANGS[p.nom], cour: v ? 4 : 0, net }); }
  /** Le ciel ralentit pendant la prière, sans se figer ; loin de la ville, l'heure garde son pas. */
  function ralentir(oui) {
    const j = ctx.joueur.position, ici = oui && Math.hypot(j.x, j.z) < VILLE;   // sans drapeau : un voyage ou une scène peut rendre l'ancienne vitesse après coup
    if (ici) { if (ctx.temps.vitesse === 1) ctx.temps.vitesse = LENT; } else if (ctx.temps.vitesse === LENT) ctx.temps.vitesse = 1;
  }
  function appeler(p) {
    due = null; etape = 'appel'; s = 0; const v = p.nom === 'midi' && estVendredi(ctx.temps.jour); plus = v ? PRECHE : 0; if (venue !== p) venir(p, APPEL + plus); if (v) preche.commencer(); pigeons.envoler(); venue = null;
    if (avecVille && !ville && ctx.pnj?.foule?.vie) ville = creerVillePriere(ctx); ville?.appeler(); muezzin.commencer(); for (const m of petits) m.commencer(); voix = 0; api.moment = 'appel'; api.enCours = true; api.nom = p.nom; dire('appel', p.nom);
  }

  /** L'office commence. Vu de la rue, il est raccourci à deux unités : l'attente y est plus courte. */
  function commencer() {
    const p = PRIERES.find((q) => q.nom === api.nom), j = ctx.joueur.position; etape = api.moment = 'office'; s = 0; preche.finir();
    partition = OFFICES[dansMosquee(j.x, j.z) || petite?.dedans(j) ? p.unites : Math.min(2, p.unites)]; duree = partition.duree; flux.commencer(partition); ville?.commencer(); dire('debut', api.nom);
  }

  const api = {
    /** null hors prière, sinon 'appel' | 'office' | 'retour' */
    halo: 1, moment: null, enCours: false, nom: null, prochaine: prochaine(heure), lieu: { x: SALLE.axe, y: SALLE.sol, z: 12, rayon: 45 }, ancres: { ...ANCRES_ECOLE, ...ANCRES_PETITE_ECOLE }, heures: PRIERES,
    flux, seuil, muezzin, preche, regard, interieurs, assemblee, modeles, get ville() { return ville; }, get etape() { return etape; }, get seconde() { return s; }, get partition() { return partition; }, occupee,
    ecole, campagne, petite, petits, set avecVille(v) { avecVille = v; }, get avecVille() { return avecVille; },
    /** Un vrai enregistrement dure tant de secondes : le muezzin et la prière l'attendent. */
    allonger(duree) { if (etape === 'appel') voix = Math.max(0, duree + 2 - FIN_MUEZZIN); },
    /** Essais et récit : fait tomber l'heure d'une prière maintenant. */
    declencher(nom) { const p = PRIERES.find((q) => q.nom === nom); if (p && etape === 'attente') { venir(p, APPEL + (nom === 'midi' && estVendredi(ctx.temps.jour) ? PRECHE : 0), true); appeler(p); } return !!p; },
    maj(dt) {
      const h = ctx.temps.heure, saut = Math.abs(h - heure) > 0.5 && Math.abs(h - heure) < 23.5;
      if (premiere || saut) { premiere = false; if (etape === 'attente') { flux.poser(h); venue = due = null; } } else { const p = franchie(heure, h); if (p) due = p; }
      heure = h;
      if (due && etape === 'attente' && !occupee()) appeler(due);
      s += dt;
      if (etape === 'attente') {
        const p = (api.prochaine = prochaine(h)), reste = ((p.heure - h + 24) % 24) * 60; if (!venue && !due && reste < AVANCE && ctx.temps.vitesse > 0.5) venir(p, reste + APPEL);
        if ((journee -= dt) < 0) { journee = 1; if (!venue && !due) { if (!pres() && flux.presents === 0) flux.poser(h); else flux.tenirJournee(h); } }
      } else {
        if (presse() && ville && ville.phase !== 'repos') ville.annuler();
        if (etape === 'appel') { if (s >= FIN_MUEZZIN + voix && s - dt < FIN_MUEZZIN + voix) { muezzin.finir(); for (const m of petits) m.finir(); } if (s >= LEVER + plus + voix && s - dt < LEVER + plus + voix) flux.lever(); if (s >= APPEL + plus + voix) commencer(); } else if (etape === 'office' && s >= partition.duree) { etape = api.moment = 'retour'; s = 0; flux.rendre(h); ville?.rendre(); dire('fin', api.nom); } else if (etape === 'retour' && s >= RETOUR) { etape = 'attente'; api.moment = null; api.enCours = false; api.nom = null; s = 0; }
      }
      if ((horloge -= dt) < 0) { horloge = 0.5; ralentir(etape !== 'attente' && !presse()); }
      flux.maj(dt); ville?.maj(dt); preche.maj(dt); muezzin.maj(dt); pigeons.maj(dt); for (const m of petits) m.maj(dt); ecole.maj(dt, api.enCours); campagne?.maj(); if (petite) { const p = plus ? null : etape === 'appel' ? OFFICES[2] : etape === 'attente' ? null : partition; petite.maj(dt, etape === 'appel' ? s - APPEL - voix : etape === 'retour' ? duree + s : s, p, api.nom); } api.joueur?.maj(dt);
      const c = ctx.camera.position, ici = c.x > -120 && c.x < 130 && c.z > -110 && c.z < 110; if (assemblee.groupe.visible !== ici) assemblee.groupe.visible = ici;
      seuil.maillage.visible = ici && Math.max(-46 - c.x, c.x - 10, 0) + Math.max(-5 - c.z, c.z + 1, 0) < 36; // cent mille triangles de babouches : de la place, le mur les cache
      if (ici) { assemblee.maj(ctx.camera, false, horsZone(MURS, c) < 16 ? null : MURS); seuil.maj(c); }
      regard.maj(); interieurs.maj(ctx.camera);
    },
    liberer() { regard.liberer(); interieurs.liberer(); ville?.liberer(); assemblee.liberer(); seuil.liberer(); muezzin.liberer(); preche.liberer(); pigeons.liberer(); for (const m of petits) m.liberer(); ecole.liberer(); campagne?.liberer(); petite?.liberer(); },
  };
  if (ctx.joueur?.humain && ctx.entrees) api.joueur = creerJoueurPriere(ctx, api);
  return api;
}
