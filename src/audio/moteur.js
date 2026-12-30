/**
 * Le lecteur de sons : il lit de vrais enregistrements, et rien d'autre.
 *
 *   musique ─ baisse pendant les paroles ─┐
 *   effets ───────────────────────────────┤ général ─ limiteur ─ sortie
 *   ambiance ─ baisse pendant les paroles ┘
 *
 * Douze sons à la fois au plus, lits compris. Un fichier absent ou illisible se tait.
 */
import { creerMorceaux } from './morceaux.js';
import { SONS, resoudre } from './table.js';

const DOSSIER = new URL('../../ressources/sons/', import.meta.url), MAX = 12;
/** Équilibre entre les familles, avant les réglages du joueur. */
const EQUILIBRE = { general: 1, musique: 0.9, effets: 1, ambiance: 0.8 };
const borner = (x, a, b) => Math.max(a, Math.min(b, x));

/** @param {BaseAudioContext} ac */
export function creerMoteurAudio(ac) {
  const general = ac.createGain(), limiteur = ac.createDynamicsCompressor(); limiteur.threshold.value = -7; limiteur.knee.value = 5; limiteur.ratio.value = 14; limiteur.attack.value = 0.002; limiteur.release.value = 0.16;
  general.connect(limiteur).connect(ac.destination);
  const bus = {}, retrait = {}; for (const n of ['musique', 'effets', 'ambiance']) { bus[n] = ac.createGain(); retrait[n] = ac.createGain(); bus[n].connect(retrait[n]).connect(general); }

  let index = null, refus = 0; const prises = new Map(), dernieres = new Map(), departs = new Map(), voix = [], lits = new Map();
  const pret = fetch(new URL('index.json', DOSSIER)).then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((l) => { index = l; for (const n in SONS) if (SONS[n].avance) charger(n); });

  /** Les fichiers d'un son, ou ceux de son remplaçant. @returns {string|null} le son réellement lu */
  function disponible(nom) { for (let n = nom, k = 0; n && k < 4; n = SONS[n]?.repli, k++) if (Array.isArray(index?.[n]) && index[n].length) return n; return null; }
  /** Va chercher les prises d'un son. Rend la liste, qui se remplit au fil des arrivées. */
  function charger(nom) {
    let l = prises.get(nom); if (l) return l; prises.set(nom, l = []);
    l.arrivee = Promise.any((index?.[nom] ?? []).map((f) => fetch(new URL(f, DOSSIER)).then((r) => { if (!r.ok) throw new Error('introuvable'); return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b)).then((b) => l.push(b)).catch((e) => { console.warn(`Son : ${f} ne peut pas être lu.`, e.message); throw e; }))).catch(() => {});
    return l;
  }
  /** Une prise différente de la précédente. */
  function choisir(nom, l) { const d = dernieres.get(nom) ?? -1; let k = Math.floor(Math.random() * (l.length > 1 && d >= 0 ? l.length - 1 : l.length)); if (l.length > 1 && d >= 0 && k >= d) k++; k = Math.min(k, l.length - 1); dernieres.set(nom, k); return l[k]; }

  /** Fait une place : le plus faible s'efface, ou bien le nouveau renonce. */
  function place(gain) {
    let n = voix.length; for (const x of lits.values()) if (x.src) n++; if (n < MAX) return true;
    let bas = null; for (const v of voix) if (!bas || v.gain < bas.gain) bas = v; if (!bas || bas.gain >= gain) { refus++; return false; }
    voix.splice(voix.indexOf(bas), 1); const t = ac.currentTime; bas.g.gain.setTargetAtTime(0, t, 0.012); try { bas.src.stop(t + 0.06); } catch { /* déjà finie */ } return true;
  }

  /**
   * Joue un son du monde.
   * @param {string} demande nom de SONS, ou nom employé par le jeu (voir table.js)
   * @param {object} o volume · hauteur · pan · distance (m) · delai (s) · quand (horloge audio) · ambiant (baisse avec l'ambiance) · sol, course, espece
   */
  function jouer(demande, o = {}) {
    const voulu = resoudre(demande, o), nom = voulu && disponible(voulu); if (!nom || ac.state !== 'running') return false;
    const S = SONS[voulu], d = o.distance || 0, m = ac.currentTime; if (S.lit || d > (S.portee ?? 45)) return false;
    const fin = d ? borner((1 - d / (S.portee ?? 45)) * 4, 0, 1) / (1 + (d / (S.ref ?? 9)) ** 1.35) : 1, gain = S.gain * Math.min(1.2, o.volume ?? 1) * fin; if (gain < 0.002) return false;
    const quand = Math.max(m, o.quand ?? 0) + (o.delai || 0); if (S.repos && Math.abs(quand - (departs.get(voulu) ?? -99)) < S.repos) return false;
    const l = charger(nom); if (!l.length && !o.rappel) { l.arrivee.then(() => { if (l.length && ac.currentTime - m < 0.5) jouer(demande, { ...o, rappel: true }); }); return false; } // première demande : la prise arrive, le son part aussitôt
    if (!l.length || !place(gain)) return false; departs.set(voulu, quand);
    const src = ac.createBufferSource(), g = ac.createGain(); let n = src; src.buffer = choisir(nom, l); src.playbackRate.value = borner(o.hauteur || 1, 0.85, 1.18) * (0.96 + Math.random() * 0.08); g.gain.value = gain;
    if (d > 6) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.3; f.frequency.value = nom === 'tonnerre' ? 200 + 5000 * Math.exp(-d / 900) : 900 + 14000 * Math.exp(-d / 60); n = n.connect(f); } // l'air mange les aigus
    n = n.connect(g); if (o.pan) { const p = ac.createStereoPanner(); p.pan.value = borner(o.pan, -0.9, 0.9); n = n.connect(p); }
    n.connect(o.ambiant ? bus.ambiance : bus.effets); const v = { src, g, gain }; voix.push(v); src.onended = () => { const k = voix.indexOf(v); if (k >= 0) voix.splice(k, 1); n.disconnect(); }; src.start(quand); return true;
  }

  /** Un son qui dure : lit d'ambiance, fontaine, feu, pluie. `cle` : une par source. À rappeler souvent ; volume 0 l'éteint en fondu. */
  function tenir(cle, nom, volume, pan = 0, fondu = 1.2) {
    let x = lits.get(cle); const v = volume > 0.01 ? volume * SONS[nom].gain : 0, t = ac.currentTime;
    if (!x) { if (!v) return; lits.set(cle, x = { src: null, g: null, p: null, vide: 0 }); }
    if (!x.src) {
      const n = v && disponible(nom), l = n && charger(n); if (!l?.length || !place(1)) return;
      x.src = ac.createBufferSource(); x.g = ac.createGain(); x.p = ac.createStereoPanner(); x.src.buffer = choisir(n, l); x.src.loop = true; x.g.gain.value = 0; x.src.connect(x.g).connect(x.p).connect(bus.ambiance); x.src.start(0, Math.random() * x.src.buffer.duration);
    }
    x.g.gain.setTargetAtTime(v, t, fondu); x.p.pan.setTargetAtTime(borner(pan, -0.85, 0.85), t, 0.2);
    if (v) x.vide = 0; else if (!x.vide) x.vide = t; else if (t - x.vide > fondu * 6) { x.src.stop(); x.p.disconnect(); lits.delete(cle); }
  }

  return {
    ac, bus, general, pret, jouer, tenir, morceaux: creerMorceaux(ac, bus.musique),
    /** Une parole passe avant le reste. */
    parole(actif) { const t = ac.currentTime, tau = actif ? 0.18 : 0.8; retrait.musique.gain.setTargetAtTime(actif ? 0.45 : 1, t, tau); retrait.ambiance.gain.setTargetAtTime(actif ? 0.7 : 1, t, tau); },
    volume(quoi, v) { const n = quoi === 'general' ? general : bus[quoi]; if (n) n.gain.setTargetAtTime(v * EQUILIBRE[quoi], ac.currentTime, 0.08); },
    /** Pour le banc d'écoute. */
    get mesure() { return { voix: voix.length, lits: lits.size, refus }; }, existe: (nom) => index?.[nom]?.length ?? 0,
  };
}
