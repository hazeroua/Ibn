/**
 * Les matières continues, sans boucle audible.
 * - `creerNappe` : d'un long enregistrement fabriqué, on ne lit que des morceaux tirés au hasard, fondus l'un dans l'autre.
 * - `creerVent` : un bruit neutre que des filtres vivants sculptent, selon les rafales, l'altitude, l'allure et le lieu.
 * - `creerMer` : des vagues, une par une, jamais au même intervalle.
 */
import { SR_NAPPE } from './monde/table.js';

const FONDU = 1.6, MONTEE = new Float32Array(33), DESCENTE = new Float32Array(33);
for (let i = 0; i < 33; i++) { MONTEE[i] = Math.sin(Math.PI / 2 * i / 32); DESCENTE[i] = Math.cos(Math.PI / 2 * i / 32); }

/** @param {object} M { ac, atelier } @param {string} nom clé de NAPPES @param {AudioNode} sortie */
export function creerNappe(M, nom, sortie) {
  const { ac } = M, g = ac.createGain(); g.gain.value = 0; g.connect(sortie); let tampon = null, demande = false, cible = 0, suite = 0;
  function morceau(t) {
    const d = 5 + Math.random() * 4.5, src = ac.createBufferSource(), e = ac.createGain(), vite = 0.96 + Math.random() * 0.08;
    src.buffer = tampon; src.playbackRate.value = vite; e.gain.value = 0; e.gain.setValueCurveAtTime(MONTEE, t, FONDU); e.gain.setValueCurveAtTime(DESCENTE, t + d - FONDU, FONDU);
    src.connect(e).connect(g); src.start(t, Math.random() * (tampon.duration - d * vite - 0.1), d * vite); src.onended = () => e.disconnect(); return t + d - FONDU;
  }
  return {
    regler(v, tau = 1.4) {
      if (Math.abs(v - cible) < 0.002 && !(v === 0 && cible)) return; if (!cible && v) suite = 0; cible = v; g.gain.setTargetAtTime(v, ac.currentTime, tau);
      if (v && !demande) { demande = true; M.atelier.nappe(nom, SR_NAPPE).then((s) => { tampon = ac.createBuffer(1, s.length, SR_NAPPE); tampon.copyToChannel(s, 0); }); }
    },
    planifier() { if (!tampon || !cible) return; const m = ac.currentTime; if (suite < m) suite = m + 0.03; while (suite < m + 0.7) suite = morceau(suite); },
  };
}

/** @param {object} M @param {AudioNode} sortie */
export function creerVent(M, sortie) {
  const { ac } = M, sr = 24000, b = ac.createBuffer(2, sr * 11, sr);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  /** Une branche : bruit, filtre, volume. Les durées de lecture diffèrent : rien ne se répète ensemble. */
  function branche(type, f, q, vite, type2, f2) {
    const src = ac.createBufferSource(), k = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = b; src.loop = true; src.playbackRate.value = vite; k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.value = 0;
    let n = src.connect(k); if (type2) { const k2 = ac.createBiquadFilter(); k2.type = type2; k2.frequency.value = f2; n = n.connect(k2); } n.connect(g).connect(sortie); src.start(0, Math.random() * 10); return { f: k.frequency, g: g.gain };
  }
  const fond = branche('lowpass', 130, 0.4, 0.93, 'highpass', 45), corps = branche('bandpass', 360, 0.55, 1), sifflet = branche('bandpass', 1050, 9, 1.07), feuilles = branche('highpass', 2300, 0.3, 0.88, 'lowpass', 7200), oreille = branche('bandpass', 520, 0.4, 0.79);
  let u = 0.3, vise = 0.4, t = 0, bat = 0;
  return {
    /** Dix fois par seconde. @param {object} P { fond, corps, siffle, feuilles } 0..1 @param {number} hauteur en m @param {number} allure en m/s */
    maj(dt, P, hauteur, allure) {
      // Une rafale naît, monte vite, retombe lentement ; entre deux, l'air tombe
      if ((t -= dt) < 0) { t = 1.2 + Math.random() * 5.5; vise = Math.random() < 0.3 ? 0.08 : 0.2 + Math.pow(Math.random(), 1.4) * 0.8; }
      u += (vise - u) * Math.min(1, dt * (vise > u ? 1.1 : 0.45)); bat += (Math.random() - 0.5 - bat) * 0.5;
      const m = ac.currentTime, haut = Math.min(1, Math.max(0, hauteur - 15) / 130), force = u * (1 + haut * 0.9), a = Math.pow(Math.min(1, allure / 14), 1.7);
      fond.g.setTargetAtTime(P.fond * 0.5 * (0.25 + 0.9 * force), m, 0.3); corps.g.setTargetAtTime(P.corps * 0.42 * (0.12 + force * force * 1.1), m, 0.25); corps.f.setTargetAtTime(260 + 420 * force + 60 * bat, m, 0.3);
      sifflet.g.setTargetAtTime(Math.max(P.siffle, haut * 0.55) * Math.max(0, force - 0.42) ** 1.5 * 0.34, m, 0.35); sifflet.f.setTargetAtTime(720 + 780 * force + 90 * bat, m, 0.4);
      feuilles.g.setTargetAtTime(P.feuilles * (0.05 + Math.pow(force, 1.6)) * 0.085, m, 0.22);
      oreille.g.setTargetAtTime(a * 0.14 * (0.75 + 0.5 * bat + 0.25 * u), m, 0.09); oreille.f.setTargetAtTime(330 + 520 * a + 160 * bat, m, 0.12);        // l'air qu'on fend soi-même, au galop
    },
    get rafale() { return u; },
  };
}

export function creerMer(M, sortie) {
  const { ac } = M, grave = ac.createBiquadFilter(), aigu = ac.createBiquadFilter(), gG = ac.createGain(), gA = ac.createGain(), e = ac.createGain(), nappe = creerNappe(M, 'ecume', e); let cible = 0, suite = 0;
  grave.type = 'lowpass'; grave.frequency.value = 380; aigu.type = 'bandpass'; aigu.frequency.value = 1500; aigu.Q.value = 0.4; gG.gain.value = 0.3; gA.gain.value = 0.02; e.connect(grave).connect(gG).connect(sortie); e.connect(aigu).connect(gA).connect(sortie);
  return {
    regler(v) { cible = v; nappe.regler(v); },
    planifier() {
      nappe.planifier(); const m = ac.currentTime; if (!cible || suite > m + 0.5) return; const t = Math.max(m + 0.05, suite), f = 0.35 + Math.random() * 0.65;
      gG.gain.setTargetAtTime(0.35 + 0.8 * f, t, 0.7); gG.gain.setTargetAtTime(0.28, t + 2, 1.5);                                                  // la houle se lève, casse, puis l'écume remonte et se retire
      gA.gain.setTargetAtTime(0.75 * f, t + 1.3, 0.28); gA.gain.setTargetAtTime(0.22 * f, t + 2.1, 0.7); gA.gain.setTargetAtTime(0.025, t + 3.8, 0.9); suite = t + 5 + Math.random() * 5;
    },
  };
}
