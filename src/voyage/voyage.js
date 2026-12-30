/**
 * Les voyages (CONCEPTION, section 12).
 *   ctx.voyage = { region, lieuxConnus, aller(region, lieu, 'route' | 'carte'), decouvrir(lieu), refus(), cap }
 *
 * On ne se téléporte jamais : on va où l'on est déjà allé, et l'heure passe. Entre deux régions, la page se recharge
 * derrière l'écran de voyage ; la partie d'Ifriqiya n'est pas touchée et reprend où on l'avait laissée.
 */
import { REGION, REGIONS, EN_IFRIQIYA, adresse } from '../regions/region.js';
import { ARRIVEES, CONNUS_AU_DEPART, DECOUVERTES, ENTREES } from './lieux.js';
import { choisirRecit } from './recits.js';
import { jouerTrajet } from './trajet.js';

/** Étapes du récit qu'on ne quitte pas en route. */
const TENU = new Set(['poursuite', 'cinematique', 'duel', 'dialogue', 'suivre', 'prendre', 'lecon', 'monter']);
const VITESSE = 900; // mètres par heure de jeu : le monde est petit, les journées aussi

const DITS = {
  poursuite: ['On me court après. Je plierai des cartes un autre jour.', 'Pas le temps de lire : je cours.'],
  combat: ['J’ai quelqu’un en face de moi. Il risque de mal le prendre.', 'Finissons-en d’abord.'],
  scene: ['Je ne peux pas m’en aller au milieu de ça.', 'Pas maintenant. J’ai une chose à finir ici.'],
  barq: ['À pied ? Mes babouches ont dit non.', 'Sans cheval, j’en ai pour trois jours.'],
  air: ['Il faudrait d’abord que je touche le sol.'],
};

/** Partir pendant la prière est permis : le héros le remarque, sans juger ni retenir personne. */
const EN_CHEMIN = ['C’est l’heure de la prière. Je m’arrêterai en chemin.', 'Je prierai sur la route.'];

export function creerVoyage(ctx) {
  const coffre = ctx.sauvegarde, L = ctx.terrain.LIEUX, tout = coffre.lire('voyage') ?? { connus: {}, lues: [] };
  tout.connus ??= {}; tout.lues ??= [];
  const connus = new Set([...CONNUS_AU_DEPART[REGION], ...(tout.connus[REGION] ?? [])]), arrivee = coffre.lire('region');
  const surveilles = Object.values(L).filter((l) => ARRIVEES[REGION][l.id]);
  let tDecouvre = 2, enRoute = false, nDits = 0, annonce = null, tAnnonce = 0;

  const enregistrer = () => { tout.connus[REGION] = [...connus]; coffre.ecrire('voyage', tout); };
  const heros = (texte) => ctx.interface?.rumeur('ibn', texte, 3.4);
  const dehors = () => { const p = ctx.joueur.position; return ctx.joueur.aCheval ? ctx.cheval.auSol : ctx.joueur.auSol && p.y - ctx.terrain.hauteur(p.x, p.z) < 7; };

  /** Pourquoi on ne peut pas partir ; null si la route est libre. */
  function raison(autreRegion) {
    const r = ctx.recit, type = r?.active ? r.courante?.type : null;
    if (type === 'poursuite') return 'poursuite';
    if (ctx.combat?.enCours) return 'combat';
    if (enRoute || ctx.sceneActive || r?.occupe || (!r?.etat?.libre && TENU.has(type)) || ctx.temps.vitesse === 0 && !ctx.test) return 'scene';
    if (!autreRegion && ctx.cheval?.visible === false) return 'barq';
    return dehors() ? null : 'air';
  }

  /** Terrain traversé, lu sur la route réelle : c'est lui qui choisit la phrase. */
  function terrains(a, b) {
    const s = new Set();
    for (let i = 0; i <= 10; i++) {
      const b0 = ctx.terrain.biome(a.x + ((b.x - a.x) * i) / 10, a.z + ((b.z - a.z) * i) / 10);
      s.add({ dune: 'sable', sebkha: 'sable', montagne: 'mont', cote: 'cote', olivier: 'arbres' }[b0] ?? 'plaine');
    }
    return s;
  }
  function passer(heures) {
    const h = ctx.temps.heure + heures;
    if (h >= 24) { ctx.temps.jour += Math.floor(h / 24); ctx.evenements.emettre('jour', ctx.temps.jour); }
    ctx.temps.reglerHeure(h);
  }
  function poser(a) {
    const angle = Math.atan2(a.vers[0] - a.x, a.vers[1] - a.z), monte = ctx.joueur.aCheval;
    if (monte) ctx.joueur.descendre();
    ctx.joueur.teleporter(a.x, a.z, angle);
    if (ctx.cheval && ctx.cheval.visible !== false) { // Barq, rênes lâches, à une longueur sur la droite
      ctx.cheval.teleporter(a.x - Math.cos(angle) * 2.6 + Math.sin(angle) * 0.8, a.z + Math.sin(angle) * 2.6 + Math.cos(angle) * 0.8, angle + 0.35);
    }
    ctx.atmosphere?.regler?.();
  }

  /** Dans la région : on laisse passer la route. */
  async function laisserPasser(id) {
    const l = L[id], a = ARRIVEES[REGION][id], p = ctx.joueur.position, d = Math.hypot(p.x - a.x, p.z - a.z), heures = 0.4 + d / VITESSE;
    const t = terrains(p, a), r = choisirRecit({ heure: (ctx.temps.heure + heures * 0.5) % 24, terrains: t, long: d > 1300 }, tout.lues);
    enRoute = true; ctx.joueur.figer(true); const v = ctx.temps.vitesse; ctx.temps.vitesse = 0; ctx.interface.hudVisible(false);
    try {
      await jouerTrajet(ctx, {
        echelle: 'pays', de: [p.x, p.z], vers: [l.x, l.z], heure: ctx.temps.heure, heures, texte: r.t, titre: l.nom,
        noir: () => { passer(heures); poser(a); enregistrer(); },
      });
    } finally { ctx.temps.vitesse = v; ctx.joueur.figer(false); ctx.interface.hudVisible(true); enRoute = false; }
    ctx.evenements.emettre('voyage', { region: REGION, lieu: id });
    ctx.cheval?.modele?.hennir?.();
  }

  /** Vers une autre région : on enregistre, on ferme la page derrière l'écran de voyage. */
  async function changer(region, passeParLaRoute) {
    const but = passeParLaRoute ? 'route' : region, r = choisirRecit({ heure: 12, terrains: new Set(), long: true, monde: true }, tout.lues);
    enRoute = true; ctx.joueur.figer(true); ctx.interface.hudVisible(false); enregistrer();
    if (EN_IFRIQIYA) ctx.recit?.moteur?.sauver?.();
    coffre.ecrire('region', { id: but, depuis: REGION, vers: region, neuf: true, heure: but === 'route' ? 7.4 : region === 'fes' ? 16.6 : null, texte: r.t });
    await jouerTrajet(ctx, { echelle: 'monde', de: REGION, vers: region, etape: but === 'route', heure: ctx.temps.heure, heures: but === 'route' ? 30 : 78, texte: but === 'route' ? 'Tunis est derrière toi. Devant, vingt-sept jours de route. En voici un.' : r.t, titre: REGIONS[region].ville ?? REGIONS[region].nom, rester: true });
    location.assign(adresse(but));
  }

  const api = {
    region: REGION, get lieuxConnus() { return connus; }, get enRoute() { return enRoute; },
    /** Lieu vers lequel le joueur chevauche lui-même : un repère de plus sur sa boussole. */
    cap: null,
    /** On revient d'une autre région : la partie reprend sans repasser par l'écran titre. */
    retour: EN_IFRIQIYA && arrivee?.neuf === true && arrivee.id === 'ifriqiya',
    /** Pourquoi on ne peut pas partir, dit par le héros ; '' si la route est libre. */
    refus(autreRegion = false) { const r = raison(autreRegion); return r ? DITS[r][nDits++ % DITS[r].length] : ''; },
    decouvrir(id) {
      if (connus.has(id) || !L[id] || !ARRIVEES[REGION][id]) return false;
      connus.add(id); enregistrer(); if (DECOUVERTES[id]) { annonce = DECOUVERTES[id]; tAnnonce = 1.2; }
      ctx.evenements.emettre('decouverte', { region: REGION, lieu: id }); return true;
    },
    /** @returns {Promise<boolean>} faux si le héros a dit non */
    async aller(region, lieu, mode = 'route') {
      const autre = region !== REGION, non = api.refus(autre);
      if (non) { heros(non); return false; }
      if (ctx.priere?.enCours) { const p = ctx.joueur.position, l = ctx.priere.lieu; if (!l || Math.hypot(p.x - l.x, p.z - l.z) < 260) heros(EN_CHEMIN[nDits++ % EN_CHEMIN.length]); }
      if (autre) { if (!REGIONS[region]) return false; await changer(region, mode === 'route' && REGION !== 'route'); return true; }
      if (!connus.has(lieu)) return false;
      if (mode === 'carte') { api.cap = null; await laisserPasser(lieu); return true; }
      const l = L[lieu], a = ARRIVEES[REGION][lieu]; api.cap = { x: a.x, z: a.z, type: 'lieu', portee: 9999, nom: l.nom, id: lieu };
      if (!ctx.joueur.aCheval && ctx.cheval?.visible !== false) ctx.cheval.venir();
      ctx.interface.encre?.(`${l.nom}, c’est par là. Barq a déjà compris.`);
      return true;
    },
    /** Hors d'Ifriqiya, place le joueur à l'arrivée ou là où il s'était arrêté. */
    placer(params) {
      if (EN_IFRIQIYA || params.has('x')) return false;
      const e = ENTREES[REGION], ici = coffre.lire(`monde_${REGION}`), neuf = arrivee?.id !== REGION || arrivee.neuf || !ici;
      if (neuf) {
        poser(e[arrivee?.depuis] ?? e.defaut); if (!params.has('heure')) ctx.temps.reglerHeure(arrivee?.heure ?? 16.4);
        if (REGION === 'route') ctx.joueur.monter();
      } else {
        ctx.joueur.teleporter(ici.x, ici.z, ici.angle); if (!params.has('heure')) ctx.temps.reglerHeure(ici.heure); ctx.temps.jour = ici.jour ?? 1;
        ctx.cheval.teleporter(ici.cheval.x, ici.cheval.z, ici.cheval.angle); if (ici.aCheval) ctx.joueur.monter();
      }
      coffre.ecrire('region', { id: REGION, depuis: arrivee?.depuis ?? null, neuf: false });
      return true;
    },
    maj(dt) {
      const r = ctx.recit, p = ctx.joueur.position;
      if (annonce && !r?.occupe && !ctx.interface?.ouvert && (tAnnonce -= dt) < 0) { ctx.interface?.encre?.(annonce); annonce = null; }
      if (api.cap && r?.reperes) {
        if (Math.hypot(p.x - api.cap.x, p.z - api.cap.z) < 40) { const i = r.reperes.indexOf(api.cap); if (i >= 0) r.reperes.splice(i, 1); api.cap = null; } else if (!r.reperes.includes(api.cap)) r.reperes.push(api.cap);
      }
      if ((tDecouvre -= dt) > 0 || enRoute) return; tDecouvre = 0.6;
      if (EN_IFRIQIYA && !r?.demarre && !ctx.test) return;
      for (let i = 0; i < surveilles.length; i++) { const l = surveilles[i]; if (!connus.has(l.id) && Math.hypot(p.x - l.x, p.z - l.z) < Math.max(45, l.rayon + 12) && !r?.occupe) { api.decouvrir(l.id); break; } }
      const o = r?.etat?.observations; if (o) for (let i = 0; i < o.length; i++) if (!connus.has(o[i]) && ARRIVEES[REGION][o[i]]) { connus.add(o[i]); enregistrer(); }
    },
  };
  if (EN_IFRIQIYA && arrivee?.neuf) coffre.ecrire('region', { id: 'ifriqiya', neuf: false });
  return api;
}
