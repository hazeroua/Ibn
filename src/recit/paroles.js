/**
 * Qui dit quoi, et quand. Un seul stock de phrases ; chacune porte ses conditions,
 * la plus précise gagne, et une phrase dite se tait pour longtemps.
 *
 * Une phrase : { s:'H'|'P'|'F', qui:'boulangere' | rue:'femme' | pensee:true, si:{…}, t:'…' | d:[lignes], suite?:n }
 * `suite` : n-ième épisode de ce que cette personne raconte, dans l'ordre, un par rencontre.
 *
 * Conditions (toutes doivent être vraies) :
 *   quand      'avant' | 'panique' | 'soir' | 'libre' : moment du récit
 *   apres, avant  identifiant d'étape : à partir de celle-ci, avant celle-ci
 *   vu         lieu(x) déjà visité(s)            dernier   dernier lieu visité, il y a peu
 *   preuve, sansPreuve, idee, observe            ce qu'Abd al-Rahman sait
 *   fait, pasFait  ce qu'il a fait, ou pas encore (choix de dialogue, chute, objet donné…)
 *   heure      [de, à], peut passer minuit       cheval    true | false
 *   parle      [min, max] conversations avec cette personne
 *   absent     minutes de jeu depuis qu'on ne l'a pas vue
 *   priere     'avant' | 'appel' | 'apres' : autour d'une prière
 *   meteo      état(s) du ciel en ce moment (vivant/meteo.js)
 *   histoire   parle d'un fait des missions : se tait tant que l'histoire est de côté (regions/region.js)
 * `unique` : dite une seule fois dans la partie.
 *   ici        lieu où l'on se trouve          demande   intrigue ouverte dont il vient lui parler
 * Une phrase peut aussi répondre à une question (`repond`) ou laisser une trace (`note`, relue par `fait`).
 */
import { RUE } from './donnees/repliques_rue.js';
import { VILLE } from './donnees/repliques_ville.js';
import { CAMPAGNE } from './donnees/repliques_campagne.js';
import { PENSEES } from './donnees/pensees.js';
import { CIEL } from './donnees/repliques_ciel.js';
import { HISTOIRE } from '../regions/region.js';

export const PHRASES = [...RUE, ...VILLE, ...CAMPAGNE, ...PENSEES, ...CIEL];

const SILENCE = 25 * 60, FRAIS = 12 * 60;                          // en secondes de jeu
const POIDS = { histoire: 0, quand: 1, apres: 1, avant: 1, vu: 2, dernier: 4, preuve: 3, sansPreuve: 1, idee: 3, observe: 3, fait: 4, pasFait: 1, heure: 2, cheval: 2, parle: 2, absent: 3, ici: 3, demande: 6, priere: 5, meteo: 7 };
/** À partir de ce poids, on interpelle le passant sans attendre qu'il s'arrête. */
export const REMARQUABLE = 4;

/** Rayon où l'on considère qu'un lieu est visité. */
const RAYONS = { lac: 270, carthage: 130, sebkha: 260, oliveraie: 90, village: 90, puits: 50, montagne: 170, campement_armee: 95, marabout: 40, nomades: 85, oasis: 120, aqueduc: 45 };
/** Distance à la ligne de l'aqueduc, de la ville à la montagne. */
export function versAqueduc(p) { const ax = -160, az = 230, dx = -660, dz = 1190, t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(p.x - ax - dx * t, p.z - az - dz * t); }

const tous = (v, f) => (Array.isArray(v) ? v.every(f) : f(v));
const dans = (h, [a, b]) => (a <= b ? h >= a && h < b : h >= a || h < b);
const cle = (p) => { const t = p.t || p.d[0].texte; let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); };
for (const p of PHRASES) { p.cle = cle(p); p.poids = (p.suite ? 3 : 0); for (const c in p.si) { if (!(c in POIDS)) console.warn(`Phrase : condition inconnue « ${c} »`); p.poids += POIDS[c] || 0; } }

/** Une partie enregistrée avant ces champs doit rester jouable. */
export function completer(etat) {
  etat.temps ||= 0; etat.lieux ||= {}; etat.dernierLieu ||= null; etat.gens ||= {}; etat.faits ||= {}; etat.dits ||= {}; etat.questions ||= {};
  if (etat.vus) { for (const id in etat.vus) etat.gens[id] ||= { n: etat.vus[id], t: 0, suite: etat.vus[id] }; delete etat.vus; }
  return etat;
}

/** @param {object} m moteur du récit ; `rang(id)` donne le numéro d'une étape */
export function creerParoles(m) {
  const { ctx } = m; let tLieu = 0, candidat = null, depuis = 0;
  const E = () => m.etat, personne = (id) => E().gens[id] || { n: 0, t: -1e9, suite: 0 };

  const TESTS = {
    histoire: () => HISTOIRE,
    quand: (v) => tousLesMoments(v), apres: (v) => m.rang() >= m.rang(v), avant: (v) => m.rang() < m.rang(v),
    vu: (v) => tous(v, (l) => l in E().lieux), dernier: (v) => E().dernierLieu === v && E().temps - E().lieux[v] < FRAIS,
    preuve: (v) => tous(v, (i) => E().indices.includes(i)), sansPreuve: (v) => tous(v, (i) => !E().indices.includes(i)),
    idee: (v) => E().idees.includes(v), observe: (v) => tous(v, (o) => E().observations.includes(o)),
    fait: (v) => tous(v, (f) => !!E().faits[f]), pasFait: (v) => !E().faits[v], heure: (v) => dans(ctx.temps.heure, v), cheval: (v) => !!ctx.joueur.aCheval === v,
    parle: (v, id) => personne(id).n >= v[0] && personne(id).n <= v[1], absent: (v, id) => personne(id).n > 0 && E().temps - personne(id).t > v * 60,
    ici: (v) => candidat === v, demande: (v) => E().questions[v]?.fin === null, priere: (v) => !!m.priere?.quand(v), meteo: (v) => { const e = ctx.meteo?.etat; return !!e && (Array.isArray(v) ? v.includes(e) : v === e); },
  };
  const tousLesMoments = (v) => (Array.isArray(v) ? v.includes(m.phase()) : v === m.phase());
  const vraie = (p, id) => { for (const c in p.si) if (!TESTS[c](p.si[c], id)) return false; return !p.suite || personne(id).suite === p.suite - 1; };

  /**
   * La phrase la plus juste pour cette voix.
   * @param {(p:object)=>boolean} voix @param {{id?:string, seuil?:number, repeter?:boolean}} o
   *   seuil : poids minimal · repeter : plutôt redire la plus ancienne que se taire
   */
  function choisir(voix, { id = null, seuil = 0, repeter = false } = {}) {
    let mieux = null, egales = 0, ancienne = null, quand = Infinity; const t = E().temps, dits = E().dits;
    for (const p of PHRASES) {
      if (p.poids < seuil || !voix(p) || !vraie(p, id)) continue;
      const dit = dits[p.cle];
      if (dit !== undefined && p.unique) continue;
      if (dit !== undefined && t - dit < SILENCE) { if (dit < quand) { quand = dit; ancienne = p; } continue; }
      if (!mieux || p.poids > mieux.poids) { mieux = p; egales = 1; } else if (p.poids === mieux.poids && Math.random() * ++egales < 1) mieux = p;
    }
    return mieux || (repeter ? ancienne : null);
  }

  return {
    choisir,
    /** Toutes les conditions de `si` sont-elles vraies ? Un tableau : l'un des cas suffit. */
    vrai: (si) => { if (Array.isArray(si)) return si.some((x) => { for (const c in x) if (!TESTS[c](x[c], null)) return false; return true; }); for (const c in si) if (!TESTS[c](si[c], null)) return false; return true; },
    de: (id, o) => choisir((p) => p.qui === id, { id, ...o }),
    dansLaRue: (tenue, o) => choisir((p) => p.rue !== undefined && (p.rue === '*' || p.rue === tenue || (Array.isArray(p.rue) && p.rue.includes(tenue))), o),
    pensee: (o) => choisir((p) => p.pensee, o),
    /** À appeler quand la phrase est dite : elle se tait, et la personne se souvient. */
    dite(p, id) {
      const e = E(); e.dits[p.cle] = Math.round(e.temps);
      if (p.note) e.faits[p.note] = 1;
      if (p.repond) m.questions.repondre(p.repond);
      if (id) { const g = (e.gens[id] ||= { n: 0, t: 0, suite: 0 }); g.n++; g.t = Math.round(e.temps); if (p.suite) g.suite = p.suite; }
    },
    /** On a parlé à quelqu'un dans une étape du récit. */
    rencontre(id) { const e = E(), g = (e.gens[id] ||= { n: 0, t: 0, suite: 0 }); g.n++; g.t = Math.round(e.temps); },
    noter(fait) { E().faits[fait] = (E().faits[fait] || 0) + 1; },
    get ici() { return candidat; },
    personne,
    /** Temps joué, et lieux traversés pour de bon : trois secondes sur place. */
    maj(dt) {
      const e = E(); e.temps += dt; depuis += dt;
      if ((tLieu -= dt) > 0) return; tLieu = 0.5;
      const p = ctx.joueur.position; let ici = null;
      for (const id in RAYONS) { const l = m.ancres.lieu(id), d = id === 'aqueduc' ? versAqueduc(p) : Math.hypot(p.x - l.x, p.z - l.z); if (d < RAYONS[id] && (id !== 'montagne' || p.y > (l.y ?? 250) - 60)) { ici = id; break; } }
      if (ici !== candidat) { candidat = ici; depuis = 0; }
      if (ici && depuis > 3) { e.lieux[ici] = Math.round(e.temps); e.dernierLieu = ici; }
    },
  };
}
