/**
 * Cordes pincées par guide d'onde : une ligne à retard par corde, des pertes réglées sur deux
 * durées d'extinction (grave et aigu), un pincement en créneau, puis la caisse.
 * Oud et luth grave. `rouler` sert aussi au qanun enregistré.
 */
import { hasard } from '../dsp.js';
import { TAU, borner, lisser, centieme, corps, longueur, choc, finir } from './commun.js';

/** Une corde vibrante. `regler` fixe les pertes, `pincer` ajoute un élan, `avancer` calcule un bloc. */
class Corde {
  constructor(sr, fmin) {
    this.sr = sr; let n = 256; while (n < sr / fmin + 16) n *= 2;
    this.ligne = new Float32Array(n); this.masque = n - 1; this.w = 0;
    this.y = 0; this.elan = null; this.ie = 0; this.D = 100; this.retard = 0; this.g = 0.99; this.p = 0.2;
  }
  /** @param {number} f hauteur @param {number} t60 extinction du fondamental (s) @param {number} t60a extinction vers 3 kHz (s) */
  regler(f, t60, t60a) {
    const { sr } = this, g = Math.pow(10, -3 / (f * t60)), ga = Math.min(0.9999, Math.pow(10, -3 / (f * Math.min(t60a, t60 * 0.95))) / g), G = ga * ga;
    const c = Math.cos(TAU * Math.min(3000, sr * 0.2) / sr), b = 1 - G * c, a = 1 - G;
    const p = borner((b - Math.sqrt(Math.max(0, b * b - a * a))) / a, 0, 0.92), w = TAU * f / sr;
    this.p = p; this.g = g;
    this.retard = Math.atan2(p * Math.sin(w), 1 - p * Math.cos(w)) / w;       // le filtre retarde aussi : on accorde au plus juste
  }
  viser(f) { return this.sr / f - this.retard; }
  /** Force au chevalet d'une corde pincée : un créneau de largeur `position`, adouci par le plectre. */
  pincer(force, position, rondeur, al) {
    const N = Math.floor(this.D), e = new Float32Array(N), L = Math.max(2, Math.floor(N * position)), r = Math.max(1, rondeur * this.sr);
    let moy = 0;
    for (let i = 0; i < N; i++) {
      const m = 1 / (1 + Math.exp(-(i - r * 2) / (r * 0.4))), d = 1 / (1 + Math.exp((i - L - r * 2) / (r * 0.4)));
      e[i] = m * d * (1 + (al() - 0.5) * 0.16); moy += e[i];
    }
    moy /= N; for (let i = 0; i < N; i++) e[i] = (e[i] - moy) * force;
    this.elan = e; this.ie = 0;
  }
  /** Le doigt ou le plectre se pose : l'énergie restante tombe d'un coup. */
  poser(reste) { const l = this.ligne; for (let q = 0; q < l.length; q++) l[q] *= reste; }
  /** Ajoute `n` échantillons à `s` à partir de `o` ; le retard glisse jusqu'à `D2`. */
  avancer(s, o, n, D2, gain) {
    const { ligne, masque, g, p } = this; let { w, y, D } = this; const pas = (D2 - D) / n, e = this.elan;
    for (let i = 0; i < n; i++) {
      D += pas;
      const k = Math.floor(D) - 1, u = D - k, q = w - k;                      // u entre 1 et 2 : interpolation de Lagrange centrée
      const u1 = u - 1, u2 = u - 2, u3 = u - 3;
      let x = -ligne[q & masque] * u1 * u2 * u3 / 6 + ligne[(q - 1) & masque] * u * u2 * u3 / 2 - ligne[(q - 2) & masque] * u * u1 * u3 / 2 + ligne[(q - 3) & masque] * u * u1 * u2 / 6;
      y = (1 - p) * x + p * y; x = y * g;
      if (e && this.ie < e.length) x += e[this.ie++];
      ligne[w & masque] = x; w++; s[o + i] += x * gain;
    }
    this.w = w & masque; this.y = y; this.D = D2;
  }
}

/** Hauteur d'une note au temps u (glissé, tension du pincement, vibrato du doigt). */
function hauteur(x, u, phase, tension = 5) {
  let c = 0;
  if (x.de && x.gl) c = 1200 * Math.log2(x.de / x.hz) * (1 - lisser(u / x.gl));
  if (x.vib && u > 0.22) c += x.vib * 11 * Math.min(1, (u - 0.22) * 3) * Math.sin(TAU * 5.1 * u + phase);
  return x.hz * centieme(c + tension * Math.exp(-u * 24) * x.v);
}

// rangs : cordes à vide (Hz) · T : extinction à vide, puis doigt posé (s) · Ta : idem vers 3 kHz · pos : point de pincement · rond : rondeur du plectre (s)
const REGLAGES = {
  oud: {
    rangs: [65.4, 98, 146.8, 196, 261.6], T: [1.9, 1.35], Ta: 0.5, pos: 0.15, rond: 0.00007, ecart: [3, 6], choc: 1.9, gain: 1.75, direct: 0.55, aigus: 5600,
    modes: [[108, 4, 0.55], [190, 6, 0.6], [238, 7, -0.5], [312, 8, 0.6], [396, 8, -0.55], [492, 9, 0.6], [618, 9, -0.55], [775, 10, 0.55], [990, 10, -0.5], [1270, 9, 0.5], [1740, 11, -0.45], [2050, 14, 0.34], [2380, 11, 0.38], [2860, 14, -0.3], [3300, 9, -0.28], [4150, 12, 0.2]],
  },
  luth: {
    rangs: [49, 65.4, 98, 130.8, 174.6], T: [4.2, 2.7], Ta: 0.42, pos: 0.2, rond: 0.00018, ecart: [2.5, 4.5], choc: 0.8, gain: 1.25, direct: 0.4, aigus: 3200,
    modes: [[84, 4, 0.6], [140, 6, 0.55], [184, 7, -0.5], [246, 7, 0.55], [326, 8, -0.5], [422, 8, 0.45], [565, 9, -0.4], [795, 8, 0.34], [1190, 8, -0.28], [1870, 7, 0.2]],
  },
};

/**
 * Une ligne d'oud. Chaque note choisit son rang : elle y coupe la précédente, les autres rangs résonnent.
 * @param {number} sr @param {object[]} notes @param {{type?:'oud'|'luth', graine?:number}} o
 */
export function rendreOud(sr, notes, { type = 'oud', graine = 1 } = {}) {
  const R = REGLAGES[type], n = longueur(notes, sr, type === 'luth' ? 3.2 : 1.9), sec = new Float32Array(n), al = hasard(graine * 77 + 5), heurts = [];
  const parRang = R.rangs.map(() => []);
  for (const x of notes) {
    let r = 0; const bas = Math.min(x.hz, x.de || x.hz);
    while (r < R.rangs.length - 1 && R.rangs[r + 1] <= bas * 1.004) r++;
    if (!x.tr) { parRang[r].push({ ...x, fin: x.t + x.d }); continue; }
    const pas = 1 / x.tr;                                                      // trémolo de plectre : aller fort, retour plus léger
    for (let k = 0, t = 0; t < x.d - pas * 0.4; k++) {
      const arc = 0.42 + 0.58 * Math.sin(Math.PI * Math.min(1, t / x.d * 0.9 + 0.1));
      parRang[r].push({ ...x, t: x.t + t, d: pas, v: x.v * arc * (k % 2 ? 0.72 : 0.95) * (0.9 + al() * 0.2), de: k ? 0 : x.de, fin: x.t + x.d });
      t += pas * (0.94 + al() * 0.12) * (k < 3 ? 1.35 - k * 0.12 : 1);
    }
  }
  parRang.forEach((liste, r) => {
    if (!liste.length) return;
    liste.sort((a, b) => a.t - b.t);
    const cents = R.ecart[0] + al() * (R.ecart[1] - R.ecart[0]);
    for (const [cote, force] of [[-0.5, 0.58], [0.5, 0.42]]) corde(liste, r, cote, force, centieme(cents * cote), al() * TAU);
  });

  /** Une des deux cordes d'un rang, sur toute la phrase. */
  function corde(liste, r, cote, force, ton, ph) {
    const c = new Corde(sr, R.rangs[r] * 0.8), remonte = (x, k) => k % 2 === 1 && x.d < 0.4;
    // Le plectre touche une corde du rang, puis l'autre ; en remontant, l'ordre s'inverse.
    const debut = (x, k) => Math.floor((x.t + ((cote > 0) !== remonte(x, k) ? 0.0015 : 0)) * sr);
    liste.forEach((x, k) => {
      const deb = debut(x, k), suite = liste[k + 1], stop = Math.min(n, suite ? debut(suite, k + 1) : n), haut = remonte(x, k);
      const vide = Math.abs(1200 * Math.log2(x.hz / R.rangs[r])) < 25, aigu = Math.pow(146.8 / x.hz, 0.42);
      const tFin = Math.floor((x.x ? x.t + 0.03 : x.fin + (vide ? 1.2 : 0.02)) * sr);
      c.regler(x.hz * ton, (vide ? R.T[0] : R.T[1]) * aigu * (cote > 0 ? 1.75 : 0.68), R.Ta * Math.pow(146.8 / x.hz, 0.3) * (0.75 + 0.5 * x.v));
      c.D = c.viser(hauteur(x, 0, ph) * ton);
      c.poser(0.12); c.pincer(x.v * (haut ? 0.86 : 1) * force * Math.pow(x.hz / 146.8, 0.4), R.pos * (haut ? 0.8 : 1) * (0.88 + al() * 0.24), R.rond * (1.7 - 0.9 * x.v), al);
      let relache = false;
      for (let i = Math.max(0, deb); i < stop; i += 32) {
        if (!relache && i >= tFin) { relache = true; c.regler(x.hz * ton, x.x ? 0.11 : 0.34, x.x ? 0.05 : 0.1); }
        const u = (i - deb) / sr; if (u > 6) break;
        c.avancer(sec, i, Math.min(32, stop - i), c.viser(hauteur(x, u, ph) * ton), 1);
      }
      if (cote < 0) heurts.push([x.t - 0.003, x.v * (x.x ? 1.3 : 1), k]);
    });
  }

  sympathie(sec, sr, R.rangs);
  for (const [t, v, k] of heurts) { choc(sec, sr, t, 0.011, R.choc * v * v * 0.9, 2600, 300, 900 + k * 7 + graine); choc(sec, sr, t + 0.002, 0.03, R.choc * v * 0.35, 380, 60, 300 + k); }
  return finir(corps(sec, sr, R.modes, R.direct, R.aigus), sr, R.gain);
}

/** Cordes à vide qui répondent : le halo qu'on entend entre les notes, mesuré sur de vraies cordes pincées. */
function sympathie(s, sr, rangs) {
  const src = s.slice();
  for (const f of rangs.slice(0, 4)) {
    const T = sr / f - 1.2, D = Math.floor(T), m = T - D, l = new Float32Array(2048), g = Math.pow(10, -3 / (f * 1.8)); let y = 0;      // 1,2 : retard du filtre
    for (let i = 0; i < s.length; i++) { const a = l[(i - D) & 2047], x = a + (l[(i - D - 1) & 2047] - a) * m; y += 0.45 * (x - y); l[i & 2047] = y * g + src[i] * 0.0025; s[i] += x * 0.8; }
  }
}

/** Déplie les roulements des deux mains, à l'octave l'une de l'autre, et range les notes dans l'ordre. */
export function rouler(notes, al) {
  const jeu = [];
  for (const x of notes) {
    if (!x.tr) { jeu.push(x); continue; }
    const pas = 1 / x.tr;
    for (let k = 0, t = 0; t < x.d - pas * 0.4; k++, t += pas) {
      const arc = 0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, (t / x.d) * 0.85 + 0.12));
      jeu.push({ ...x, t: x.t + t + (k ? (al() - 0.5) * 0.008 : 0), d: pas, hz: x.hz * (k % 2 ? 2 : 1), v: x.v * arc * (k % 2 ? 0.55 : 0.85), de: k ? 0 : x.de });
    }
  }
  return jeu.sort((a, b) => a.t - b.t);
}
