/**
 * Le moteur audio, indépendant du jeu : il reçoit un AudioContext ou un OfflineAudioContext.
 *
 *   musique ─ (creux et baisse pendant les paroles) ─┐
 *   effets  ─┬───────────────────────────────────────┤ général ─ limiteur ─ sortie
 *   loin    ─┤  lieu (réverbération commune)         │
 *   ambiance ────────────────────────────────────────┘
 */
import { creerAtelier } from './atelier.js';
import { creerEspaces } from './espaces.js';
import { creerAmbiances } from './ambiances.js';
import { creerAllures } from './allures.js';
import { creerMorceaux } from './morceaux.js';
import { interpreter } from './interprete.js';
import { SONS, ALIAS, SR_SON } from './monde/table.js';

/** Au-delà, on renonce aux sons les plus faibles. */
const VOIX_MAX = 44, MAINS = 8;
/** Équilibre entre les familles, avant les réglages du joueur. */
const EQUILIBRE = { general: 1, musique: 0.9, effets: 1, ambiance: 0.8, voix: 1.5 };

/** @param {BaseAudioContext} ac */
export function creerMoteurAudio(ac) {
  const general = ac.createGain(), limiteur = ac.createDynamicsCompressor(), sortie = ac.createGain();
  limiteur.threshold.value = -7; limiteur.knee.value = 5; limiteur.ratio.value = 14; limiteur.attack.value = 0.002; limiteur.release.value = 0.16;
  sortie.gain.value = 0.92; general.connect(limiteur).connect(sortie).connect(ac.destination);
  const bus = {}; for (const n of ['musique', 'effets', 'ambiance', 'voix']) bus[n] = ac.createGain();
  const creux = ac.createBiquadFilter(), baisse = ac.createGain(), baisseAmb = ac.createGain(), baisseEff = ac.createGain(); creux.type = 'peaking'; creux.frequency.value = 1900; creux.Q.value = 0.6; creux.gain.value = 0;
  bus.musique.connect(creux).connect(baisse).connect(general); bus.effets.connect(baisseEff).connect(general); bus.voix.connect(general); bus.ambiance.connect(baisseAmb).connect(general);
  const espaces = creerEspaces(ac, general), envoi = ac.createGain(), loin = ac.createGain(), envoiLoin = ac.createGain(); envoi.gain.value = 0.2; envoiLoin.gain.value = 0.55; loin.gain.value = 1.7;
  bus.effets.connect(envoi).connect(espaces.entree); loin.connect(bus.ambiance); loin.connect(envoiLoin).connect(espaces.entree); espaces.aller('patio');

  const atelier = creerAtelier(ac.sampleRate), tampons = new Map(), derniers = new Map(); let voix = 0, voixMax = 0, refus = 0;

  /** Signal -> tampon ; `s.voies` = 2 : gauche puis droite, bout à bout. */
  function enTampon(s, sr = ac.sampleRate) { const v = s.voies || 1, n = Math.max(1, s.length / v), b = ac.createBuffer(v, n, sr); for (let c = 0; c < v; c++) b.copyToChannel(v > 1 ? s.subarray(c * n, (c + 1) * n) : s, c); return b; }
  /** Commande un son à l'atelier s'il manque encore ; appelle `pret` quand il arrive. */
  function obtenir(cle, fabriquer, pret) { const b = tampons.get(cle); if (b && b.duration) { return b; } if (b) { if (pret) b.push(pret); return null; } const l = pret ? [pret] : []; tampons.set(cle, l); fabriquer().then((t) => { tampons.set(cle, t); for (const f of l) f(t); }); return null; }
  /** Un exemplaire différent du précédent. */
  function autre(cle, n) { if (n < 2) return 0; const d = derniers.get(cle) ?? -1; let k = Math.floor(Math.random() * (n - 1)); if (k >= d && d >= 0) k++; derniers.set(cle, k); return k; }

  /** Lit un tampon. `loinDe` : distance en m, qui voile et éloigne. */
  function lire(b, { quand = 0, gain = 1, vite = 1, pan = 0, distance = 0, ambiant = false, noeud = null }) {
    if (voix >= VOIX_MAX && gain < 0.2) { refus++; return; }
    const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = b; src.playbackRate.value = vite; g.gain.value = gain; let n = src;
    if (distance > 4) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.3; f.frequency.value = 420 + 13000 * Math.exp(-distance / 48); n = n.connect(f); }
    n = n.connect(g); if (pan) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); n = n.connect(p); }
    n.connect(noeud || (ambiant ? loin : bus.effets)); src.start(Math.max(ac.currentTime, quand)); voix++; voixMax = Math.max(voixMax, voix); src.onended = () => { voix--; n.disconnect(); };
  }

  /**
   * Joue un son du monde.
   * @param {string} nom clé de SONS, ou synonyme
   * @param {object} o volume · hauteur · pan · distance (m) · delai (s) · quand (horloge audio) · pied · et les options du son : sol, course, chausse, espece, long
   */
  function jouer(nom, o = {}) {
    nom = ALIAS[nom] || nom; const S = SONS[nom]; if (!S) return false;
    const d = o.distance || 0, gain = S.gain * (o.volume ?? 1) * (d ? 1 / (1 + Math.pow(d / 14, 1.35)) : 1); if (gain < 0.0012) return false;
    const options = S.cle?.(o), base = options ? nom + Object.values(options).join('|') : nom, v = o.pied === undefined ? autre(base, S.n) : nom === 'sabot' ? o.pied + 4 * autre(base + o.pied, S.n / 4) : o.pied + 2 * autre(base + o.pied, S.n / 2), voulu = Math.max(ac.currentTime, o.quand ?? 0) + (o.delai || 0);
    const p = { quand: voulu, gain, vite: (o.hauteur || 1) * (1 + (Math.random() - 0.5) * 2 * S.varie), pan: o.pan || 0, distance: d, ambiant: !!o.ambiant };
    const b = obtenir(base + '#' + v, () => atelier.son(nom, v, options, SR_SON).then((s) => enTampon(s, SR_SON)), (t) => { if (ac.currentTime < voulu + (o.ambiant ? 5 : 0.3)) lire(t, p); });
    if (b) lire(b, p); return true;
  }
  /** Fabrique d'avance tous les exemplaires d'un son. */
  function preparer(nom, o = {}) { const S = SONS[nom], options = S.cle?.(o), base = options ? nom + Object.values(options).join('|') : nom; for (let v = 0; v < S.n; v++) obtenir(base + '#' + v, () => atelier.son(nom, v, options, SR_SON).then((s) => enTampon(s, SR_SON))); }

  /** Une phrase d'instrument, dans un nœud donné ou en arrière-plan. @returns {number} durée en s */
  function dire(P, noeud, gain) {
    const notes = interpreter(P.texte, { inst: P.inst, tonique: P.tonique, mode: P.mode, unite: P.unite, al: Math.random, force: 0.66, orne: 0.18, libre: 0.7 });
    atelier.ligne(P.inst, notes, 1 + Math.floor(Math.random() * 1e6)).then((s) => lire(enTampon(s), { quand: ac.currentTime + 0.05, gain, noeud })); return notes.reduce((m, x) => Math.max(m, x.t + x.d), 0) + 1.5;
  }
  const retrait = ac.createGain(), enFond = ac.createGain(); enFond.connect(bus.musique); enFond.connect(retrait).connect(espaces.entree); retrait.gain.value = 0.9;
  const ambiant = (P) => dire(P, enFond, P.volume);

  /** Un musicien du décor : sa place, son éloignement, le mur entre nous. */
  function musicien() {
    const air = ac.createBiquadFilter(), g = ac.createGain(), pan = ac.createStereoPanner(), e = ac.createGain(); air.type = 'lowpass'; air.frequency.value = 4000; g.gain.value = 0; e.gain.value = 0; air.connect(g).connect(pan).connect(bus.musique); air.connect(e).connect(espaces.entree); let der = 0;
    return {
      placer(v, cote, d, mur) { if (!v && !der) return; der = v; const m = ac.currentTime; g.gain.setTargetAtTime(v * (mur ? 0.45 : 1), m, 0.2); e.gain.setTargetAtTime(v * (0.3 + 0.5 * Math.min(1, d / 40)), m, 0.2); pan.pan.setTargetAtTime(cote, m, 0.15); air.frequency.setTargetAtTime(mur ? 700 : 900 + 9000 * Math.exp(-d / 45), m, 0.2); },
      dire: (P) => dire(P, air, 0.75),
    };
  }

  /** Mains dans une cour, tout bas : elles n'existent que tant que `intensite` est haute. */
  let pouls = 0, coup = 0, mainsG = 0;
  function mains(intensite) { mainsG = intensite; }
  function claquer() {
    const m = ac.currentTime; if (mainsG < 0.05) { pouls = 0; return; } if (!pouls) { pouls = m + 0.25; coup = 0; }
    while (pouls < m + 0.25) { const k = coup++ % 8; if (k !== 3 && k !== 6) { const v = autre('mains', MAINS), quand = pouls + (Math.random() - 0.5) * 0.012, gain = mainsG * (k === 0 || k === 5 ? 0.34 : 0.2); const b = obtenir('mains#' + v, () => atelier.mains(v).then((s) => enTampon(s))); if (b) lire(b, { quand, gain, noeud: enFond, distance: 18 }); } pouls += 0.215; }
  }

  const M = { ac, atelier, jouer };
  const ambiances = creerAmbiances(M, bus.ambiance), allures = creerAllures(M), morceaux = creerMorceaux(ac, bus.musique);

  return {
    ...M, bus, general, espaces, ambiances, allures, morceaux, preparer, ambiant, musicien, mains,
    /** À appeler plusieurs fois par seconde : prépare la suite. */
    planifier() { ambiances.planifier(); claquer(); espaces.menage(); },
    /** Une parole passe avant la musique : elle baisse, surtout là où se tient la voix. */
    parole(actif, vraie = false) { const t = ac.currentTime, tau = actif ? 0.18 : 0.8; if (vraie) baisseEff.gain.setTargetAtTime(actif ? 0.65 : 1, t, tau); baisse.gain.setTargetAtTime(actif ? 0.45 : 1, t, tau); creux.gain.setTargetAtTime(actif ? -4 : 0, t, tau); baisseAmb.gain.setTargetAtTime(actif ? 0.7 : 1, t, tau); },
    volume(quoi, v) { const n = quoi === 'general' ? general : bus[quoi]; if (n) n.gain.setTargetAtTime(v * EQUILIBRE[quoi], ac.currentTime, 0.08); },
    get mesure() { return { voix, voixMax, refus, atelier: atelier.mesure }; },
  };
}
