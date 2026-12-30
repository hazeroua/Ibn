// Les manches : du tissu qui pend. L'épaule tombe, l'étoffe se vide au-dessus du bras et s'alourdit dessous, se casse au coude, bâille au poignet.
// Tout est taillé bras le long du corps : l'arrière du bras devient le dessous quand le coude plie, c'est donc là que l'ampleur s'amasse.
import { nuance, niveau, eclat, virer } from './batisseur.js';
import { D } from './squelette.js';
import { adoucir, bosse, hasard } from './maths.js';
import { RELIEFS } from './reliefs.js';
import { ligneEpaule } from './carrures.js';
import { draperie, neiger } from './vetements.js';

const FROISSE = { couche: RELIEFS.froisse, force: 0.6, ku: 1, kv: 2.6 };

/** Ce qui distingue les deux manches d'une même personne : l'une plus remontée, un ourlet de travers. */
export function cotesDe(t) {
  const r = hasard((t.graine ?? 7) * 31 + 5), plus = r() > 0.5 ? 1 : -1, e = 0.35 + 0.65 * r();
  return { 1: { monte: plus > 0 ? e : 0.12 * r(), ph: r() * 6, tors: r() - 0.5 }, [-1]: { monte: plus < 0 ? e : 0.12 * r(), ph: r() * 6, tors: r() - 0.5 } };
}

/** m : { couleur, parement, ample, longue, roulee } */
export function manches(b, t, detail) {
  const m = t.manches, ferme = t.burnous && !t.burnous.rejete, voile = t.coiffe?.type === 'voile' && !t.coiffe.style, a = (m.ample ?? 1) * (ferme ? niveau(detail, 0.6, 0.62, 0.62) : voile ? 0.72 : 1);
  const k = t.corps ? 0.5 + 0.25 * (t.haut + t.avant) : (0.85 + 0.15 * t.carrure) * (1 + 0.09 * (t.gras || 0)), longue = m.longue !== false, n = niveau(detail, 5, 7, t.heros ? 14 : 11), X = D.epaule[0], z = D.epaule[2], cotes = cotesDe(t), pres = detail > 1;
  for (const s of [1, -1]) {
    const c = s > 0 ? 'G' : 'D', B = 'bras' + c, A = 'avantBras' + c, M = 'manche' + c, C = detail ? 'coude' + c : B, E = detail ? 'deltoide' + c : B, q = cotes[s];
    const bout = longue ? 0.913 + 0.02 * q.monte * Math.min(1, a) : (m.roulee ? 1.16 : 1.178) + 0.022 * q.monte;
    // Hauteur du centre, inclinaison, puis demi-largeur, avant, arrière et pesée. La couture d'épaule tombe : pas de ballon.
    const R = [
      [0.072, 1.386, 1.2, 0.046, 0.062, 0.062, ['torse', 0.72, E, 0.28]], [0.124, 1.374, 0.98, 0.0465, 0.061, 0.063, ['torse', 0.55, E, 0.45]], [0.16, 1.345, 0.64, 0.0485, 0.057, 0.06, ['torse', 0.22, E, 0.78]],
      [X, 1.3, 0.24, 0.048, 0.054, 0.058, [E, 0.5, B, 0.5]], [X, 1.245, 0.04, 0.0425 + 0.006 * a, 0.05 + 0.004 * a, 0.05 + 0.01 * a, ferme ? (t.heros ? [B, 0.8, C, 0.2] : [B, 0.62, C, 0.38]) : B],
    ];
    if (t.corps) for (const i of [0, 1, 2]) R[i][1] = ligneEpaule(t, R[i][0] + R[i][3] * k * Math.cos(R[i][2])) + 0.006 - R[i][3] * k * Math.sin(R[i][2]); // la tête de manche se pose sur la vraie épaule
    if (t.gilet) for (const i of [0, 1, 2]) { R[i][1] -= [0.02, 0.016, 0.006][i]; R[i][3] *= [0.7, 0.76, 0.94][i]; R[i][4] *= [0.75, 0.8, 0.95][i]; R[i][5] *= [0.75, 0.8, 0.95][i]; } // elle sort franchement de l'emmanchure
    if (t.corps && t.burnous && !t.burnous.rejete) for (const i of [0, 1, 2]) R[i][1] -= 0.014; // sous un manteau fermé, l'épaule de la manche se tasse
    if (t.corps && t.burnous?.rejete) for (const i of [0, 1]) R[i][1] -= 0.016; // bras tendu, elle ne perce pas la cape
    if (t.burnous?.rejete) for (const i of [0, 1, 2, 3]) { R[i][1] -= [0.02, 0.018, 0.011, 0.004][i]; for (const w of [3, 4, 5]) R[i][w] *= [0.84, 0.86, 0.9, 0.95][i]; } // l'épaule tient sous le manteau rejeté
    if (!detail) { R.splice(1, 1); R.splice(3, 1); }
    if (longue) {
      const serre = a < 0.75 ? 0.92 : 1;
      if (pres) R.push([X, 1.188, 0, 0.0415 + 0.011 * a, 0.0455 + 0.006 * a, 0.047 + 0.016 * a, ferme ? (t.heros ? [B, 0.45, C, 0.55] : [B, 0.25, C, 0.75]) : B]);
      if (detail) R.push([X, D.coude + 0.026, 0, 0.0445 + 0.013 * a, 0.0425 + 0.009 * a, 0.0505 + 0.015 * a, [B, 0.45, C, 0.55]]);
      if (pres) R.push([X, D.coude - 0.002, 0, 0.0465 + 0.011 * a, 0.0405 + 0.008 * a, 0.0525 + 0.011 * a, C]);
      if (detail) R.push([X, D.coude - 0.03, 0, 0.0465 + 0.0095 * a, 0.0455 + 0.009 * a, 0.0475 + 0.012 * a, ferme && !t.heros ? [C, 0.85, A, 0.15] : [C, 0.55, A, 0.45]]); else R.push([X, D.coude, 0, 0.047 + 0.01 * a, 0.045 + 0.009 * a, 0.05 + 0.013 * a, [B, 0.5, A, 0.5]]);
      if (pres) R.push([X, 1.045, 0, 0.0415 + 0.015 * a, 0.0425 + 0.01 * a, 0.039 + 0.026 * a, [A, 0.75, M, 0.25]], [X, 0.98, 0, 0.0365 + 0.027 * a, 0.037 + 0.019 * a, 0.0345 + 0.043 * a, [A, 0.32, M, 0.68]]);
      R.push([X, bout + 0.022, 0, (0.031 + 0.035 * a) * serre, (0.033 + 0.026 * a) * serre, (0.031 + 0.051 * a) * serre, M], [X, bout, 0, (0.032 + 0.037 * a) * serre, (0.034 + 0.028 * a) * serre, (0.032 + 0.055 * a) * serre, M]);
    } else if (t.corps) { // manche courte : elle repose sur le dehors du bras et pend dessous et derrière, au lieu de faire cloche tout autour
      const p = 0.008 * (a - 0.6), W = (y, d, r) => R.push([X - d, y, 0, 0.0445 + p, 0.0465 + p, r + 1.6 * p, B]);
      if (pres) W(bout + 0.045, 0.004, 0.052); W(bout + 0.02, 0.0065, 0.055); W(bout, 0.0075, 0.0575);
    } else {
      if (pres) R.push([X, bout + 0.045, 0, 0.0445 + 0.012 * a, 0.0495 + 0.008 * a, 0.05 + 0.017 * a, B]);
      R.push([X, bout + 0.02, 0, 0.0455 + 0.015 * a, 0.0495 + 0.01 * a, 0.0505 + 0.021 * a, B], [X, bout, 0, 0.0455 + 0.0175 * a, 0.0495 + 0.012 * a, 0.0505 + 0.025 * a, B]);
    }
    const an = R.map(([x, y, tz, rx, av, ar, os]) => ({ c: [s * x, y, z], tz: s * tz, rx: rx * k, av: av * k, ar: ar * k, os })), fin = an.length - 1, d = an[fin], roule = m.roulee && !longue;
    // L'ourlet se retourne : une vraie épaisseur, puis l'intérieur dans l'ombre
    if (pres && !roule) { const tasse = ferme ? (t.heros ? 0.0165 : 0.023) : t.coiffe?.type === 'voile' ? 0.014 : 0, e = tasse ? 0.003 : longue ? 0.0045 + 0.002 * a : 0.005, q0 = e + tasse; an.push({ ...d, c: [d.c[0], bout + 0.001, z], rx: d.rx - q0, av: d.av - q0, ar: d.ar - q0 }, { ...d, c: [d.c[0], bout + 0.02, z], rx: d.rx - tasse - 1.9 * e, av: d.av - tasse - 1.3 * e, ar: d.ar - tasse - 3.4 * e }); }
    const pli = longue ? D.coude : 1.25, pente = longue ? 0.02 * Math.min(1.5, a) : 0.008;
    b.zone = 'manche'; b.tissu = detail ? FROISSE : null;
    b.fuseau(an, {
      n, bas: false, haut: false, sub: pres && t.heros && !ferme ? 2 : 1,
      couleur: (i) => (i >= fin - 1 && !roule ? m.parement || m.couleur : m.couleur),
      // Ourlet jamais droit : il descend dessous, remonte devant, ondule
      deplacer: (p, u) => { const h = adoucir(bout + 0.075, bout + 0.01, p[1]); if (h > 0 && detail && !roule) p[1] += h * (pente * (0.35 * Math.cos(u) - 0.4) * (1 - 0.6 * (ferme || voile ? 1 : 0)) + 0.0045 * Math.min(1.3, a) * Math.sin(2 * u + q.ph) + 0.003 * Math.sin(3 * u - q.ph)); },
      forme: (u, r) => { if (!detail) return 1; const y = r.c[1], bas = longue ? adoucir(1.09, 0.95, y) : 0; return 1 + 0.045 * Math.min(1.4, a) * bas * Math.sin(3 * u + q.ph + y * 9) + 0.03 * Math.sin(2 * u * s + y * 24 + q.ph) * adoucir(1.32, 1.24, y) * (1 - bas) + 0.03 * bosse((y - pli) ** 2, 0.06) * Math.sin(u * 2 + y * 90); },
      nuancer: (r, u, p, o, f) => {
        const y = p[1], dedans = Math.max(0, -s * Math.sin(u)); draperie(o, (f - 1) * 9, 1, t.robe.sale ?? 1, p[0], p[2]);
        if (detail) { eclat(o, 1 - 0.3 * bosse((y - 1.29) ** 2, 0.06) * dedans - (longue ? 0.2 * bosse((y - D.coude) ** 2, 0.03) * Math.max(0, Math.cos(u)) ** 2 : 0)); if (longue && (t.robe.sale ?? 1) > 0.8) virer(o, '#7a6448', 0.1 * bosse((y - D.coude) ** 2, 0.04) * Math.max(0, -Math.cos(u)) + 0.09 * adoucir(bout + 0.05, bout, y)); } // aisselle et saignée à l'ombre, coude et bord salis
        if (r.i > fin) eclat(o, r.i > fin + 1 ? 0.34 : 0.7);
        neiger(o, t.neige, adoucir(1.26, 1.38, y), ...p);
      },
    });
    b.zone = ''; b.tissu = null;
    if (detail < 2) b.fuseau([{ ...d }, { c: [s * X, bout + 0.03, z], rx: 0.028, av: 0.03, os: longue ? A : B }], { n, couleur: nuance(m.couleur, '#1d1430', 0.6), bas: false, haut: true }); // de près, on voit l'avant-bras entrer dans la manche
    // Manche retroussée : un bourrelet serré, jamais régulier, plus haut d'un côté
    if (roule) b.rouleau([s * X, bout + 0.006, z - 0.002], 0.0445 * k + 0.008 * a, 0.0505 * k + 0.008 * a, 0.0135 + 0.003 * q.monte, m.couleur, B, { n: niveau(detail, 6, 8, 12), m: niveau(detail, 3, 3, 4), ix: 0.12 + 0.16 * q.tors, iz: (0.1 + 0.12 * q.tors) * s, bosse: 0.22, nuancer: (u, v, p, o) => draperie(o, 0.8 * Math.cos(u * 2 + v + q.ph), 1, 1, p[0], p[2]) });
  }
  if ((m.couleur || '') === t.robe.couleur || t.gilet) b.souder('torse', 'manche', 0.06);
  if (t.gilet) b.souder('gilet', 'manche', 0.03);
}
