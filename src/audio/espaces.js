/**
 * Les lieux : une réponse sonore générée par endroit (premières réflexions sur les murs, puis traîne diffuse).
 * Un seul lieu sonne à la fois, sauf pendant le court fondu de l'un à l'autre.
 */
import { hasard } from './dsp.js';

/** T extinction (s) · Ta extinction des aigus · murs : [retard ms, gain] · grain : densité de la traîne · niveau : part du lieu */
export const LIEUX_SONORES = {
  patio: { T: 0.95, Ta: 0.5, murs: [[11, 0.62], [17, 0.5], [23, 0.45], [31, 0.34], [38, 0.27], [47, 0.2]], traine: 0.32, niveau: 0.3 },
  souk: { T: 1.7, Ta: 0.6, murs: [[8, 0.5], [13, 0.46], [19, 0.42], [27, 0.4], [36, 0.3]], traine: 0.6, niveau: 0.34 },
  tente: { T: 0.22, Ta: 0.07, murs: [[7, 0.36], [12, 0.24]], traine: 0.22, niveau: 0.2 },
  desert: { T: 0.5, Ta: 0.14, murs: [[6, 0.3]], traine: 0.07, niveau: 0.16 },
  toits: { T: 0.8, Ta: 0.32, murs: [[34, 0.3], [71, 0.24], [118, 0.18], [176, 0.13], [243, 0.08]], traine: 0.14, niveau: 0.24 },
  plaine: { T: 1.6, Ta: 0.28, murs: [[92, 0.2], [210, 0.16], [340, 0.12]], traine: 0.2, niveau: 0.26 },
};

/** Une voie de réponse impulsionnelle, d'énergie unité. */
export function reponse(sr, lieu, graine) {
  const L = LIEUX_SONORES[lieu] || LIEUX_SONORES.patio, n = Math.floor(sr * Math.min(2, L.T * 1.15 + 0.05)), s = new Float32Array(n), al = hasard(graine * 31 + lieu.length * 7);
  for (const [ms, g] of L.murs) {
    const o = Math.floor(ms * (0.96 + al() * 0.08) * sr / 1000), signe = al() < 0.25 ? -1 : 1;           // un mur n'est pas un miroir : chaque écho s'étale un peu
    for (let i = 0; i < sr * 0.0012 && o + i < n; i++) s[o + i] += signe * g * 0.3 * (i ? al() * 2 - 1 : 2.2) * Math.exp(-i / (sr * 0.0004));
  }
  let y = 0; const dep = Math.floor((L.murs[0][0] + 6) * sr / 1000);
  for (let i = dep; i < n; i++) {
    const t = i / sr, grave = Math.exp(-6.9 * t / L.T), aigu = Math.exp(-6.9 * t / L.Ta), b = al() * 2 - 1; y += 0.16 * (b - y);
    s[i] += L.traine * (y * 1.9 * grave + (b - y) * 0.5 * aigu) * Math.min(1, (i - dep) / (sr * 0.02));
  }
  let e = 0, m = 0; const k = 1 - Math.exp(-2 * Math.PI * 140 / sr);
  for (let i = 0; i < n; i++) { m += k * (s[i] - m); s[i] -= m; e += s[i] * s[i]; }
  e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) s[i] *= e * Math.min(1, (n - i) / (sr * 0.03));
  return s;
}

/** @param {BaseAudioContext} ac @param {AudioNode} sortie */
export function creerEspaces(ac, sortie) {
  const entree = ac.createGain(), tampons = new Map(), partants = []; let actuel = null;
  function tampon(lieu) {
    let b = tampons.get(lieu);
    if (!b) { const g = reponse(ac.sampleRate, lieu, 1), d = reponse(ac.sampleRate, lieu, 2); b = ac.createBuffer(2, g.length, ac.sampleRate); b.copyToChannel(g, 0); b.copyToChannel(d, 1); tampons.set(lieu, b); }
    return b;
  }
  return {
    entree,
    get lieu() { return actuel?.lieu ?? null; },
    aller(lieu, fondu = 0.8) {
      if (!LIEUX_SONORES[lieu]) lieu = 'patio';
      if (actuel?.lieu === lieu) return;
      const t = ac.currentTime, c = ac.createConvolver(), g = ac.createGain();
      c.normalize = false; c.buffer = tampon(lieu); g.gain.value = 0; g.gain.setTargetAtTime(LIEUX_SONORES[lieu].niveau, t, actuel ? fondu / 3 : 0.01);
      entree.connect(c); c.connect(g).connect(sortie);
      if (actuel) { actuel.g.gain.setTargetAtTime(0, t, fondu / 3); partants.push({ ...actuel, t: t + fondu * 2 + 1 }); }
      actuel = { lieu, c, g };
    },
    menage() { while (partants.length && ac.currentTime > partants[0].t) { const p = partants.shift(); entree.disconnect(p.c); p.c.disconnect(); p.g.disconnect(); } },
  };
}
