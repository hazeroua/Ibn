// La ville pendant la prière : qui part, qui reste, qui prie sur place, et comment chacun reprend ce qu'il faisait.
// La vie de la ville n'est pas modifiée : on lui prête d'autres horaires et une autre porte (celle de la mosquée), puis on lui rend les siens.
import { GESTES } from '../corps/gestes.js';
import { creerEtals, creerNattes } from './etals.js';
import { gestePriereSeul, horlogeSeul, DUREE_SEUL } from './office.js';
import { MINARET } from './muezzin.js';
import { PORTES } from '../../monde/batiments/mosquee_plan.js';
import { QUARTIERS } from '../../monde/batiments/mosquee_quartier.js';

GESTES.priere_seul ??= gestePriereSeul;
/** Il déroule l'étoffe à deux mains sur l'étal. */
GESTES.priere_etoffe ??= { ...GESTES.prendre, duree: 1.9 };
const ABSENT = 0, MARCHE = 1, HALTE = 2, ENTRE = 5, POSTE = 6;
const JAMAIS = [0, 0], RESTE = 0, MOSQUEE = 1, MAISON = 2, SURPLACE = 3;
// Étapes de chacun
const LIBRE = 0, ECOUTE = 1, LEVE = 2, PARTI = 3, IMMOBILE = 4, REVENU = 5;
const FEMMES = [8, 9, 10, 11, 12, 13, 22], ENFANTS = [16, 20, 21, 22];
const bruit = (a, b) => { const v = Math.sin(a * 41.37 + b * 289.1) * 43758.5453; return v - Math.floor(v); };

export function creerVillePriere(ctx) {
  const vie = ctx.pnj.foule.vie, R = vie.rues, gens = vie.gens, regard = new ctx.THREE.Vector3(MINARET.x + 3, MINARET.y + 1.5, MINARET.z);
  const etalDe = new Map(), posts = []; for (const g of gens) if (g.role === 'marchand' && g.poste?.cx !== undefined) { etalDe.set(g, posts.length); posts.push(g.poste); }
  const etals = creerEtals(posts); ctx.scene.add(etals.maillage);
  const portes = PORTES.map((p) => ({ x: p.x + 2.2, z: p.z, dx: p.x - 0.5, dz: p.z, noeud: R.proche(16.4, p.z < -10 ? -14 : -2) })), petites = QUARTIERS.map((q) => ({ ...q.porte, noeud: R.proche(q.porte.x, q.porte.z) }));
  /** La Zitouna attire de plus loin que les petites mosquées. */
  const porteDe = (g, i) => { let p = portes[i % 2], d = Math.hypot(g.x - p.x, g.z - p.z) - 45; for (const q of petites) { const e = Math.hypot(g.x - q.x, g.z - q.z); if (e < d) { d = e; p = q; } } return p; };
  // Ce que chacun fera à l'appel : toujours la même chose, chacun a ses habitudes. [F]
  const F = gens.map((g, i) => {
    const h = bruit(i, 1), presse = bruit(i, 2), femme = FEMMES.includes(g.habit), marchand = etalDe.has(g); let quoi;
    if (g.role === 'garde' || g.role === 'ombre') quoi = RESTE; // le garde garde la porte, le voyageur continue
    else if (ENFANTS.includes(g.habit)) quoi = h < 0.4 ? MOSQUEE : MAISON; else if (femme) quoi = h < 0.2 ? MOSQUEE : h < 0.78 ? MAISON : RESTE;
    else if (marchand) { const j = etalDe.get(g); quoi = j % 5 === 2 ? SURPLACE : j % 7 === 5 ? RESTE : MOSQUEE; } // ceux qui restent : malades, pressés, ou d'une autre foi
    else quoi = h < 0.8 ? MOSQUEE : RESTE;
    const tard = !marchand && !femme && presse > 0.95;
    return {
      g, i, quoi, tard, etal: etalDe.get(g) ?? -1, depart: tard ? 47 + (presse - 0.95) * 80 : 7 + (presse < 0.35 ? presse * 12 : 5 + (presse - 0.35) * 34), leve: 0.4 + bruit(i, 3) * 2.6, porte: portes[i % 2],
      etape: LIBRE, plages: null, chez: null, allure: 0, quand: 0, natte: null, halte: null, angle: null, retour: 0, entre: false, voisin: false, emprunt: false, la: false, vu: false,
    };
  });
  const nattes = creerNattes(F.filter((f) => f.quoi === SURPLACE).map((f) => (f.natte = f.g.poste))); ctx.scene.add(nattes.maillage);
  let phase = 'repos', t = 0, entrees = 0;

  function taire(g) { g.tGeste = 1e3; const H = g.corps?.humain; if (!H) return; H.parler?.(false); if (H.gesteActuel && H.gesteActuel !== 'priere_seul') H.geste(null); }
  /** Les petites scènes s'interrompent là où elles en sont : les objets restent posés. */
  function figerScenes(oui) {
    for (const S of vie.scenes?.scenes ?? []) if (S.etat !== 0) { S.etat = 2; S.repos = oui ? 1e6 : 2 + Math.abs(S.x * 7) % 5; if (oui) for (const g of S.noms) { g.sx = g.x; g.sz = g.z; g.tient = null; } }
  }
  function partir(f) {
    const g = f.g; f.etape = PARTI; g.allure = f.allure; g.plages = JAMAIS; g.pause = 0;
    if (f.quoi === MOSQUEE) { g.chez = f.porte; g.allure = f.tard ? 2.5 : Math.max(1.3, Math.min(1.7, f.allure * 1.25)); }
  }
  /** Rend à chacun ses horaires ; ceux de la mosquée ressortent par sa porte. */
  function rendre(f) {
    const g = f.g, H = g.corps?.humain; g.plages = f.plages; g.allure = f.allure; g.tGeste = 2 + bruit(f.i, 6) * 4; f.etape = REVENU; if (f.quoi === SURPLACE) nattes.poser(f.natte, false);
    if (f.angle !== null && g.poste) g.poste.angle = f.angle; if (H?.gesteActuel === 'priere_seul') H.geste(null); H?.regarder(null);
    if (f.quoi === MOSQUEE && f.entre && !g.poste) g.voisin = false;
  }
  function solder(f) { const g = f.g; g.chez = f.chez; g.voisin = f.voisin; if (f.emprunt) { g.poste = null; f.emprunt = false; } f.etape = LIBRE; }
  function annuler() {
    if (phase === 'repos') return;
    for (const f of F) { if (f.etape && f.etape < REVENU) rendre(f); if (f.etape) solder(f); if (f.etal >= 0) etals.couvrir(f.etal, false); }
    figerScenes(false); phase = 'repos';
  }

  /** De l'appel à la fin de l'office. */
  function ecouter(f, dt) {
    const g = f.g, H = g.corps?.humain;
    if (f.etape === ECOUTE && t > f.leve) { f.etape = LEVE; if (f.quoi !== RESTE) { taire(g); if (g.etat === MARCHE) g.pause = 2.2 + bruit(f.i, 4) * 3.5; H?.regarder(regard); f.vu = true; } }
    if (f.etape === LEVE) {
      if (f.vu && t > f.leve + 4.5) { H?.regarder(null); f.vu = false; }
      if (f.quoi === RESTE) { if (t > 8) f.etape = IMMOBILE; } else if (f.etal >= 0 && g.etat === POSTE) {
        // Le marchand se tourne vers son étal, jette l'étoffe, puis s'en va
        if (t > f.quand) g.poste.angle = etals.draps[f.etal].a + Math.PI;
        if (t > f.quand + 1 && !etals.draps[f.etal].vers) { H?.regarder(null); H?.geste('priere_etoffe'); etals.couvrir(f.etal, true); }
        if (t > f.quand + 3.2) { if (f.quoi === SURPLACE) { f.etape = IMMOBILE; g.poste.angle = 0; nattes.poser(g.poste, true); } else partir(f); }
      } else if (t > f.quand) { if (f.etal >= 0) etals.couvrir(f.etal, true, true); H?.regarder(null); partir(f); }
    }
    if (f.etape === PARTI) { if (f.quoi === MOSQUEE && !f.entre && f.la && (g.etat === ENTRE || g.etat === ABSENT)) { f.entre = true; entrees++; } if (g.etat === MARCHE || g.etat === HALTE) g.pause = 0; }
    if (f.etape === IMMOBILE) {
      if (f.quoi === SURPLACE) { g.tGeste = 9; if (phase === 'office' && H && g.vitesse < 0.1 && H.gesteActuel !== 'priere_seul') H.geste('priere_seul', { boucle: true }); } else g.tGeste = Math.max(g.tGeste, dt * 3); // les autres parlent moins, et plus bas
    }
  }
  /** Après l'office. */
  function reprendre(f) {
    const g = f.g; if (f.etape && f.etape < REVENU && t > f.retour) rendre(f);
    if (f.etape !== REVENU) return;
    // Ressorti : il retourne à la halte qu'il avait quittée, si elle est libre
    if (!g.poste && f.halte && !f.halte.pris && g.etat === MARCHE && !g.n) { g.poste = { x: f.halte.x, z: f.halte.z, angle: f.halte.angle, siege: false, client: null, halte: f.halte }; f.emprunt = true; g.pause = 0; f.halte = null; }
    if (f.emprunt && (g.etat === HALTE || g.etat === POSTE)) { g.poste = null; f.emprunt = false; }
    if (f.etal >= 0 && etals.draps[f.etal].vers && g.etat === POSTE) { g.corps?.humain.geste('priere_etoffe'); etals.couvrir(f.etal, false); }
  }

  return {
    etals, fiches: F, annuler, get phase() { return phase; }, get entrees() { return entrees; },
    /** Appel : la ville lève la tête. */
    appeler() {
      annuler(); phase = 'appel'; t = 0; entrees = 0; figerScenes(true);
      for (const f of F) {
        const g = f.g; f.plages = g.plages; f.chez = g.chez; f.allure = g.allure; f.voisin = g.voisin; f.halte = g.etat === HALTE && g.halte?.type !== 'public' ? g.halte : null;
        f.angle = g.poste ? g.poste.angle : null; f.etape = ECOUTE; f.porte = porteDe(g, f.i); f.quand = f.tard ? f.depart : Math.max(5, Math.min(f.depart, 58 - Math.hypot(g.x - f.porte.x, g.z - f.porte.z) / 1.25)); f.entre = f.vu = false; f.la = g.etat !== ABSENT;
      }
    },
    /** Début de l'office : ceux qui prient sur place commencent. */
    commencer() { phase = 'office'; horlogeSeul.t = 0; },
    /** Fin : les retours s'étalent sur une quarantaine de secondes. */
    rendre() { phase = 'retour'; t = 0; for (const f of F) f.retour = f.quoi === RESTE ? 0.5 : f.quoi === SURPLACE ? Math.max(1, DUREE_SEUL - horlogeSeul.t) : 3 + bruit(f.i, 5) * 34; },
    maj(dt) {
      etals.maj(dt); nattes.maj(dt); if (phase === 'repos') return; const avant = t; t += dt; horlogeSeul.t += dt;
      for (let i = 0; i < F.length; i++) if (phase === 'retour') reprendre(F[i]); else ecouter(F[i], dt);
      if (phase === 'retour') { if (t > 4 && avant <= 4) figerScenes(false); if (t > 95) annuler(); }
    },
    liberer() { annuler(); etals.liberer(); nattes.liberer(); },
  };
}
