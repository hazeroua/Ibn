/**
 * L'interprète : transforme une phrase écrite en gestes d'instrumentiste.
 * Il respire, orne, traîne ou presse un peu, et ne joue jamais deux fois la même chose de la même façon.
 */
import { hertz, lirePhrase } from './modes.js';
import { gauss, borner } from './instruments/commun.js';

/** Manière de chaque instrument : tenu, souffle maximal (s), registre utile (Hz), jeu (s) entre deux notes. */
const MANIERES = {
  oud: { bas: 61, haut: 640, tremolo: 10.5 }, luth: { bas: 45, haut: 330, tremolo: 7.5 }, qanun: { bas: 95, haut: 1500, tremolo: 12.5 },
  ney: { tenu: true, souffle: 5.2, bas: 190, haut: 1250 }, gasba: { tenu: true, souffle: 4.2, bas: 145, haut: 900 },
};

/**
 * @param {string} texte phrase écrite
 * @param {object} o
 *   inst, tonique, mode, oct (octaves), unite (s par temps), al (hasard)
 *   force 0..1, orne 0..1 (goût de l'ornement), retard (s), libre 0..1 (rubato), decale (degrés), cents
 * @returns {{t:number, d:number, hz:number, v:number}[]} t depuis le début de la phrase
 */
export function interpreter(texte, o) {
  const { inst, unite, al } = o, M = MANIERES[inst] || MANIERES.oud, force = o.force ?? 0.7, orne = o.orne ?? 0.25, libre = o.libre ?? 0, retard = o.retard ?? 0;
  const P = lirePhrase(texte); const total = P.duree, notes = [];
  const plier = Math.pow(2, (o.cents || 0) / 1200);
  const haut = (deg) => { let f = hertz(o.tonique, o.mode, deg + (o.decale || 0)) * Math.pow(2, o.oct || 0) * plier; while (f < M.bas) f *= 2; while (f > M.haut) f /= 2; return f; };
  // Rubato : on s'attarde au début et surtout à la fin des phrases libres, on presse au milieu.
  const quand = (t) => { const u = t / total; return unite * (t + libre * total * (0.035 * Math.sin(Math.PI * 2 * u + 0.6) - 0.02 + 0.05 * u * u * u)); };
  const degres = P.filter((n) => n.deg !== null).map((n) => n.deg), hautMax = Math.max(...degres), basMin = Math.min(...degres);
  let prec = null, souffle = 0;

  P.forEach((n, i) => {
    if (n.deg === null) { prec = null; souffle = 0; return; }
    const jeu = gauss(al) * (libre ? 0.012 : 0.0055), t = Math.max(0, quand(n.t) + retard + (i ? jeu : Math.abs(jeu) * 0.4)), suiv = P[i + 1];
    let d = Math.max(0.05, quand(n.t + n.d) + retard - t);
    const hz = haut(n.deg), temps = Math.abs(n.t - Math.round(n.t)) < 0.01, arc = Math.sin(Math.PI * borner((n.t + n.d * 0.5) / total, 0, 1));
    let v = force * (0.8 + 0.16 * arc + 0.07 * (n.deg - basMin) / Math.max(1, hautMax - basMin)) * (temps ? 1.04 : 0.88) * (n.accent ? 1.22 : 1) * (1 + gauss(al) * 0.045);
    v = borner(v, 0.05, 1);
    const x = { t, d, hz, v, vib: n.chante ? 1 : 0.6 };
    if (n.etouffe) x.x = true;

    if (M.tenu) {
      if (!suiv || suiv.deg === null || suiv.accent) x.d *= 0.93;
      x.lie = !!prec && !n.accent && souffle + d < M.souffle; souffle = x.lie ? souffle + d : d;
      if (prec && !x.lie) { prec.d = Math.max(0.06, prec.d - 0.1); }                       // il faut bien reprendre son souffle
      if (n.tremolo) x.vib = 1;
    }
    const long = d > 0.42, glisse = n.glisse && prec;
    if (glisse) { x.de = prec.hz; x.gl = Math.min(0.17, d * 0.45); }
    const hasardOrne = !n.etouffe && !glisse && d > 0.26 ? al() : 1;
    const mordant = n.mordant || hasardOrne < orne * 0.3, appui = !mordant && (n.appui || hasardOrne < orne * 0.55);
    if (mordant) {                                                                        // la note, sa voisine, la note
      const p = Math.min(0.085, d * 0.2), h2 = haut(n.deg + 1);
      notes.push({ ...x, d: p }, { ...x, t: t + p, d: p, hz: h2, v: v * 0.62, lie: M.tenu, de: 0, vib: 0 });
      Object.assign(x, { t: t + 2 * p, d: x.d - 2 * p, v: v * 0.86, lie: M.tenu, de: 0 });
    } else if (appui) {                                                                   // on arrive par en dessous
      x.de = haut(n.deg - 1); x.gl = M.tenu ? 0.1 : 0.07;
    }
    if (!M.tenu && !n.etouffe && x.d > 0.42 && (n.tremolo || (long && d > 0.8 && al() < orne * 0.45))) { x.tr = M.tremolo * (0.94 + al() * 0.12); x.v *= 0.86; }
    else if (!M.tenu && long) x.vib = n.chante ? 1 : 0.5;
    notes.push(x); prec = x;
  });
  return notes;
}
