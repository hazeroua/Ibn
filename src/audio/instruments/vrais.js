/**
 * Jeu des vrais enregistrements (voir `ressources/LICENCES.md`) : le code y ajoute ce que la prise n'a pas,
 * les triples cordes du qanun, le groupe autour d'une paire de mains.
 */
import { hasard, normaliser } from '../dsp.js';
import { borner, lisser, centieme, corps, finir, gauss, longueur } from './commun.js';
import { rouler } from './cordes.js';

/** Lit une prise à une autre vitesse, un peu voilée ; `poser` reçoit chaque échantillon. */
function relire(e, sr, vitesse, voile, poser) {
  const { s } = e, pas = e.sr / sr * vitesse, n = Math.floor((s.length - 1) / pas), k = 1 - voile; let y = 0;
  for (let i = 0; i < n; i++) { const p = i * pas, q = p | 0; y += k * (s[q] + (s[q + 1] - s[q]) * (p - q) - y); poser(i, y); }
  return n;
}

/**
 * Un groupe qui frappe : autant de prises d'une seule paire de mains que de personnes, chacune avec sa taille,
 * son retard, sa place et sa distance ; loin derrière, une prise d'un vrai groupe donne l'air de la pièce.
 * @returns {Float32Array} deux voies bout à bout (`voies` = 2)
 */
export function mainsVraies(sr, seules, foule, variante, nombre, etale) {
  const n = Math.floor(sr * 0.36), s = new Float32Array(n * 2), al = hasard(variante * 101 + nombre * 7 + 1); al();
  const ajouter = (e, t, vitesse, voile, gain, pan) => {
    const o = Math.floor(t * sr), g = gain * Math.cos((pan + 1) * Math.PI / 4), d = gain * Math.sin((pan + 1) * Math.PI / 4), retard = Math.floor(pan * 0.0003 * sr), og = o + Math.max(0, retard), od = o + Math.max(0, -retard);
    relire(e, sr, vitesse, voile, (i, x) => { if (og + i < n) s[og + i] += x * g; if (od + i < n) s[n + od + i] += x * d; });
  };
  for (let k = 0; k < nombre; k++) {
    const loin = al(), place = nombre > 2 ? borner((k + 0.5) / nombre * 2 - 1 + gauss(al) * 0.12, -0.95, 0.95) : (k ? 0.4 : -0.4);
    ajouter(seules[(variante + k * 3) % seules.length], 0.004 + Math.abs(gauss(al)) * etale + loin * 0.004, 0.84 + al() * 0.34, 0.1 + loin * 0.5, 1 - loin * 0.55, place);
  }
  if (foule?.length && nombre > 2) ajouter(foule[variante % foule.length], 0.006, 0.95 + al() * 0.1, 0.35, 0.55, (al() - 0.5) * 0.5);
  normaliser(s, nombre > 2 ? 0.5 : 0.42);
  for (let i = 0, m = Math.floor(sr * 0.04); i < m; i++) { s[n - 1 - i] *= i / m; s[2 * n - 1 - i] *= i / m; }
  s.voies = 2; return s;
}

/** Le qanun a une table de peau : elle nasalise un peu la corde enregistrée. */
const PEAU = [[212, 4, 0.3], [345, 5, 0.4], [520, 6, -0.36], [760, 7, 0.32], [1130, 8, -0.28], [1650, 8, 0.24]];

/** Qanun : chaque note fait sonner trois cordes, lues dans les prises voisines et accordées au centième près. */
export function qanunVrai(sr, notes, liste, graine) {
  const jeu = rouler(notes, hasard(graine * 131 + 9)), al = hasard(graine * 17 + 5), n = longueur(notes, sr, 2.6), s = new Float32Array(n), tri = [...liste].sort((a, b) => a.hz - b.hz);
  jeu.forEach((x, k) => {
    let r = 0; tri.forEach((e, i) => { if (Math.abs(Math.log(e.hz / x.hz)) < Math.abs(Math.log(tri[r].hz / x.hz))) r = i; });
    const reprise = jeu.slice(k + 1).find((y) => Math.abs(y.hz / x.hz - 1) < 0.002), T = 3 * Math.pow(261.6 / x.hz, 0.5), arret = reprise ? reprise.t : Infinity;
    [-1.7, 0, 2].forEach((cents, j) => {
      const e = tri[borner(r + (j === 1 ? 0 : j === 0 ? 1 : -1) * (al() < 0.6 ? 1 : 0), 0, tri.length - 1)], o = Math.max(0, Math.floor((x.t + j * 0.0008 + al() * 0.0004) * sr)), ton = x.hz * centieme(cents + (al() - 0.5) * 1.4) / e.hz * e.sr / sr;
      const fin = Math.min(n, Math.floor((Math.min(arret + 0.006, x.t + T * 1.1)) * sr)), taux = Math.exp(-3.2 / (T * sr)), relache = Math.exp(-1 / (0.018 * sr)), tFin = x.x ? o + 0.05 * sr : fin - 0.006 * sr, B = 32;
      let p = 0, g = x.v * [0.36, 0.36, 0.28][j] * Math.pow(x.hz / 392, 0.12);
      for (let i = o; i < fin; i += B) {
        const u = (i - o) / sr, pas = ton * (x.de && x.gl && u < x.gl ? centieme(1200 * Math.log2(x.de / x.hz) * (1 - lisser(u / x.gl))) : 1), f = i >= tFin ? relache : taux;
        if (p + B * pas + 3 >= e.s.length || g < 1e-5) break;
        for (let q = i; q < i + B && q < fin; q++) {
          const c = p | 0, m = p - c, a = e.s[c ? c - 1 : 0], b = e.s[c], d = e.s[c + 1], h = e.s[c + 2];               // interpolation cubique
          s[q] += (b + 0.5 * m * (d - a + m * (2 * a - 5 * b + 4 * d - h + m * (3 * (b - d) + h - a)))) * g; p += pas; g *= f;
        }
      }
    });
  });
  return finir(corps(s, sr, PEAU, 0.85, 9500), sr, 1, 90);
}
