/**
 * Instruments à souffle : ney et gasba.
 * La colonne d'air est décrite par ses harmoniques, dont l'équilibre dépend de la pression et du registre ;
 * le souffle est un bruit qui traverse un vrai tube (ligne à retard accordée), pulsé par la note elle-même.
 * Une phrase liée garde une seule colonne d'air : la hauteur glisse, le son ne se coupe pas.
 */
import { hasard } from '../dsp.js';
import { TAU, borner, lisser, centieme, derive, longueur, finir, gestes } from './commun.js';

const TABLE = new Float32Array(4097);
for (let i = 0; i < 4097; i++) TABLE[i] = Math.sin(TAU * i / 4096);

/** Harmoniques par registre : [fréquence, amplitudes…], fondues de l'un à l'autre. */
const TIMBRES = {
  ney: {
    registres: [[200, 1, 0.82, 0.5, 0.26, 0.15, 0.08, 0.05, 0.03], [360, 1, 0.42, 0.27, 0.11, 0.06, 0.035, 0.02, 0.01], [620, 1, 0.22, 0.11, 0.04, 0.02, 0.01, 0, 0], [1100, 1, 0.12, 0.04, 0.01, 0, 0, 0, 0]],
    attaque: 0.075, souffle: 0.26, chiff: 0.6, tube: 0.87, vibrato: 19, menton: 4.9, gronde: 0, montee: -38, gain: 0.17, liaison: 0.045, aigus: 5200,
  },
  gasba: {
    registres: [[150, 0.75, 1, 0.72, 0.55, 0.34, 0.24, 0.15, 0.1], [300, 0.9, 1, 0.55, 0.34, 0.2, 0.13, 0.08, 0.05], [600, 1, 0.55, 0.28, 0.14, 0.08, 0.04, 0.02, 0.01]],
    attaque: 0.05, souffle: 0.36, chiff: 0.6, tube: 0.8, vibrato: 26, menton: 5.7, gronde: 0.16, montee: -60, gain: 0.14, liaison: 0.06, aigus: 6000,
  },
};

function melange(R, f, h) {
  if (f <= R[0][0]) return R[0][h] || 0;
  for (let i = 1; i < R.length; i++) if (f <= R[i][0]) { const u = Math.log(f / R[i - 1][0]) / Math.log(R[i][0] / R[i - 1][0]); return (R[i - 1][h] || 0) * (1 - u) + (R[i][h] || 0) * u; }
  return R[R.length - 1][h] || 0;
}

/**
 * @param {number} sr @param {object[]} notes @param {{type?:'ney'|'gasba', graine?:number}} o
 */
export function rendreSouffle(sr, notes, { type = 'ney', graine = 1 } = {}) {
  const R = TIMBRES[type], n = longueur(notes, sr, 0.35), s = new Float32Array(n), al = hasard(graine * 53 + 17);
  for (const g of gestes(notes)) geste(s, sr, g, R, al);
  return finir(s, sr, R.gain, 90);
}

function geste(s, sr, g, R, al) {
  const BLOC = 32, H = R.registres[0].length - 1, t0 = g[0].t, der = g[g.length - 1], t1 = der.t + der.d, fin = Math.min(s.length, Math.floor((t1 + 0.22) * sr));
  const kb = BLOC / sr, lent = derive(al, kb * 9), juste = derive(al, kb * 5), menton = derive(al, kb * 3), amp = [], cible = [], agit = [];
  for (let h = 0; h < H; h++) { amp.push(0); cible.push(0); agit.push(derive(al, kb * (14 + 5 * h))); }
  let tube = 64; while (tube < sr / 60) tube *= 2;
  const air = new Float32Array(tube); let w = 0, lp = 0, ph = al(), phv = al(), phg = al(), souffle = 0, env = 0, j = 0, lb = 0, lh = 0, vu = -1, prof = 1, tard = 0.28; const remous = derive(al, kb * 60);
  const ka = 1 - Math.exp(-TAU * R.aigus / sr), kt = 1 - Math.exp(-TAU * 2600 / sr), kh = 1 - Math.exp(-TAU * 260 / sr);
  let f = g[0].hz;
  for (let i = Math.max(0, Math.floor(t0 * sr)); i < fin; i += BLOC) {
    const m = Math.min(BLOC, fin - i), t = i / sr;
    while (j < g.length - 1 && t >= g[j + 1].t) j++;
    if (j !== vu) { vu = j; prof = 0.65 + al() * 0.75; tard = 0.18 + al() * 0.26; }                    // chaque note a son vibrato
    const x = g[j], u = t - x.t, av = j ? g[j - 1] : null, saut = av ? 1200 * Math.log2(x.hz / av.hz) : 0;

    // Hauteur : liaison des doigts, glissé écrit, attaque un peu basse, menton, justesse vivante
    let c = 0;
    if (x.de && x.gl) c = 1200 * Math.log2(x.de / x.hz) * (1 - lisser(u / x.gl));
    else if (av) c = -saut * (1 - lisser(u / R.liaison));
    if (!av) c += R.montee * Math.exp(-u / 0.035) * (1.2 - x.v * 0.5);
    phv += kb * R.menton * (1 + 0.13 * menton());
    const vib = (x.vib ?? 0.6) * prof * lisser((u - tard) / 0.7) * (x.d > 0.45 ? 1 : 0), onde = Math.sin(TAU * phv);
    c += vib * R.vibrato * onde + 2.4 * juste();
    if (t > t1) c -= 45 * (t - t1) / 0.2;
    f = x.hz * centieme(c);

    // Pression : naissance, soutien qui respire, mort de la note
    const nais = av ? 1 : lisser((t - t0) / (R.attaque * (1.35 - 0.6 * x.v)));
    const arc = 0.86 + 0.14 * Math.sin(Math.PI * borner(u / x.d, 0, 1)), mort = t > t1 - 0.05 ? Math.exp(-(t - t1 + 0.05) / 0.045) : 1;
    let creux = 1; if (av) creux = 1 - (x.hz === av.hz ? 0.55 : 0.16) * Math.exp(-u / 0.03);
    const pres = x.v * arc * nais * mort * creux * (1 + vib * 0.13 * onde) * (1 + 0.07 * lent());
    const octavie = (!av && x.v > 0.66 ? Math.exp(-u / 0.04) * (x.v - 0.6) * 1.8 : 0) + (saut > 500 ? Math.exp(-u / 0.05) * 0.8 : 0);
    for (let h = 0; h < H; h++) {
      let a = melange(R.registres, x.hz, h + 1) * Math.pow(borner(pres * 1.25, 0.02, 1.4), 0.45 * h);
      if (h === 0) a *= 1 - Math.min(0.75, octavie); else if (h === 1) a += octavie * 0.7;
      if (f * (h + 1) > sr * 0.42) a = 0;
      cible[h] = a * pres * Math.max(0.1, 1 + (0.075 + 0.045 * h) * agit[h]());
    }
    // L'air sort avant la note et lui survit ; chaque doigt levé le trouble un instant.
    const air0 = av ? 1 : lisser((t - t0) / 0.018), air1 = t > t1 - 0.05 ? Math.exp(-(t - t1 + 0.05) / 0.08) : 1;
    const sTube = R.souffle * (0.45 + 0.55 * pres) * air0 * air1 * Math.max(0.3, 1 + 0.2 * remous()) * (av ? 1 + 0.7 * Math.exp(-u / 0.014) : 1 + (R.chiff / R.souffle) * Math.exp(-(t - t0) / 0.045)) * (0.6 + 0.4 * x.v);
    const D = borner(sr / f - 1.5, 4, tube - 4), Di = Math.floor(D), Du = D - Di;
    if (R.gronde) phg += kb * (23 + 3 * lent());
    const gr = 1 - R.gronde * (0.5 + 0.5 * Math.sin(TAU * phg)), df = f / sr;

    for (let q = 0; q < m; q++) {
      const k = q / m, p = ph * 4096; let y = 0;
      for (let h = 0; h < H; h++) { const a = amp[h] + (cible[h] - amp[h]) * k; if (a > 1e-5) y += a * TABLE[(p * (h + 1) | 0) & 4095]; }
      ph += df; if (ph >= 1) ph -= 1;
      souffle += (sTube - souffle) * 0.01; env += (gr - env) * 0.02;
      const b = (al() * 2 - 1) * souffle, r0 = air[(w - Di) & (tube - 1)], r1 = air[(w - Di - 1) & (tube - 1)], r = r0 + (r1 - r0) * Du;
      lp += kt * (r - lp); const col = b + R.tube * lp; air[w & (tube - 1)] = col; w++;
      lh += kh * (col - lh);
      const brut = y * env + (col - lh) * (0.55 + 0.45 * TABLE[p & 4095]) * 0.55 + b * 0.18;
      lb += ka * (brut - lb); s[i + q] += lb;
    }
    for (let h = 0; h < H; h++) amp[h] = cible[h];
  }
}
