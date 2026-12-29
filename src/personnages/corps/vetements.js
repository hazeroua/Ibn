// Corps et vêtements : robes, manches, jambes, babouches, burnous, cotte, gilet.
// Tout est modelé au repos (bras le long du corps) puis pesé sur les os.
import { nuance } from './batisseur.js';
import { D, JUPE } from './squelette.js';
import { adoucir, mixer } from './maths.js';

const TAU = Math.PI * 2;

/** Pesée d'un sommet de robe sous la taille : bassin, puis couronnes du genou et de l'ourlet. */
function poidsJupe(x, y, z) {
  const a = ((Math.atan2(x, z) / TAU) * JUPE.n + JUPE.n) % JUPE.n;
  const k = Math.floor(a) % JUPE.n, l = (k + 1) % JUPE.n, f = a - Math.floor(a);
  if (y >= JUPE.milieu) {
    const h = Math.min(1, Math.max(0, (0.95 - y) / (0.95 - JUPE.milieu))) ** 0.8;
    return h < 0.02 ? 'bassin' : ['bassin', 1 - h, 'm' + k, h * (1 - f), 'm' + l, h * f];
  }
  const t = Math.min(1, (JUPE.milieu - y) / (JUPE.milieu - JUPE.ourlet));
  return ['m' + k, (1 - t) * (1 - f), 'm' + l, (1 - t) * f, 'o' + k, t * (1 - f), 'o' + l, t * f];
}

/** Pesée générale du buste ; `bras` : part laissée au bras sur les côtés. */
export function poidsBuste(x, y, z, bras = 0) {
  if (y < 0.94) return poidsJupe(x, y, z);
  if (y < 1.0) return 'bassin';
  if (y < 1.12) { const t = (y - 1.0) / 0.12; return ['bassin', 1 - t, 'ventre', t]; }
  if (y < 1.24) { const t = (y - 1.12) / 0.12; return ['ventre', 1 - t, 'torse', t]; }
  if (y > 1.445) return ['torse', 0.45, 'cou', 0.55];
  const cote = adoucir(0.1, 0.2, Math.abs(x)) * bras * (y > 1.28 ? 1 : 0.6);
  return cote > 0.02 ? ['torse', 1 - cote, 'bras' + (x > 0 ? 'G' : 'D'), cote] : 'torse';
}

/** Gabarit horizontal du buste à la hauteur y, pour un corps de carrure `g` et de ventre `v`. */
function buste(y, g, v, ep) {
  const T = [
    [0.94, 0.158, 0.118, 0.122], [1.0, 0.156, 0.116, 0.116], [1.08, 0.142, 0.106, 0.094], [1.2, 0.155, 0.116, 0.1],
    [1.32, 0.172, 0.118, 0.106], [1.385, 0.186, 0.098, 0.1], [1.42, 0.158, 0.078, 0.09], [1.448, 0.092, 0.066, 0.076], [1.478, 0.06, 0.056, 0.058],
  ];
  let i = 1;
  while (i < T.length - 1 && T[i][0] < y) i++;
  const a = T[i - 1], b = T[i], t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0])));
  const col = adoucir(1.46, 1.4, y);
  const large = mixer(1, g, col), saillie = v * Math.exp(-(((y - 1.06) / 0.13) ** 2));
  return {
    rx: mixer(a[1], b[1], t) * large * mixer(1, ep, adoucir(1.2, 1.36, y) * col) + saillie * 0.35,
    av: mixer(a[2], b[2], t) * large + saillie,
    ar: mixer(a[3], b[3], t) * large,
  };
}

/** Dimensions utiles à l'animation (collision des mains, robe tendue). */
export function gabarit(t) {
  const g = t.carrure, r = t.robe;
  const ventre = buste(1.08, g, t.ventre, t.epaules);
  const bas = r.bas ?? 0.13, amp = r.ampleur ?? 1;
  const mx = 0.176 * g * amp + 0.006, mz = 0.152 * g * amp + t.ventre * 0.5;
  return {
    corps: { rx: ventre.rx + 0.04, av: Math.max(ventre.av, 0.118 * g) + 0.035, ar: 0.13 * g },
    jupe: bas > 0.8 ? null : { mx, mz, ox: mx * 1.14 + 0.01, oz: mz * 1.2 + 0.01, jeu: t.jambes.bottes ? 0.092 : 0.08 },
  };
}

/**
 * Robe complète (djellaba, qamis, tunique, manteau) : buste et jupe d'un seul tenant.
 * r : { couleur, parement, bas, ampleur, plis, fente, rayures, bord, col }
 */
export function robe(b, t, detail) {
  const r = t.robe, G = gabarit(t), n = detail ? 18 : 10, bas = r.bas ?? 0.13;
  const ys = [1.478, 1.448, 1.42, 1.385, 1.31, 1.2, 1.08, 0.95];
  const jupe = detail ? [0.8, 0.64, 0.5, 0.32] : [0.72, 0.5];
  const liste = [...(detail ? ys : [1.478, 1.42, 1.32, 1.08, 0.94])];
  for (const y of jupe) if (y > bas + 0.06) liste.push(y);
  const bord = r.bord ?? 0.035;
  liste.push(bas + bord, bas);
  const J = G.jupe || { mx: 0.17, mz: 0.15, ox: 0.18, oz: 0.16 };
  const h0 = buste(0.94, t.carrure, t.ventre, t.epaules);
  const anneaux = liste.map((y) => {
    let q;
    if (y >= 0.94) q = buste(y, t.carrure, t.ventre, t.epaules);
    else if (y >= 0.5) {
      const k = (0.94 - y) / 0.44;
      q = { rx: mixer(h0.rx, J.mx, k), av: mixer(h0.av, J.mz, k), ar: mixer(h0.ar, J.mz, k) };
    } else {
      const k = (0.5 - y) / 0.4;
      q = { rx: mixer(J.mx, J.ox, k), av: mixer(J.mz, J.oz, k), ar: mixer(J.mz, J.oz, k) };
    }
    return { c: [0, y, 0], ...q, y };
  });
  const plis = r.plis ?? 0.05;
  const forme = (a, i) => {
    const y = anneaux[i].y, j = Math.round((a / TAU) * n);
    const p = adoucir(1.02, 0.45, y) * plis;
    return 1 + (j % 2 ? -p : p) * (0.8 + 0.4 * Math.sin(j * 2.4));
  };
  const c2 = nuance(r.couleur, '#5a3a4a', 0.1);
  const par = r.parement || r.couleur, devant = r.devant;
  const dernier = anneaux.length - 2;
  b.fuseau(anneaux, {
    n, forme, bas: true, haut: false,
    couleur: (i, j) => {
      const y = anneaux[i].y;
      if (i === dernier) return par;
      if (i === 0) return r.col || par;
      if (devant && (j === 0 || j === n - 1)) return devant;
      if (r.rayures && y < 1.44 && (r.rayures === 'large' ? j % 4 < 2 : j % 5 === 2)) return r.rayure;
      return j % 2 && y < 0.9 ? c2 : r.couleur;
    },
    os: (i, j, p) => poidsBuste(p[0], p[1], p[2], 0.35),
  });
  if (detail && r.fente) galons(b, r, par, anneaux, forme, n);
  // Cou
  b.fuseau([{ c: [0, 1.44, -0.004], rx: 0.05, av: 0.048 }, { c: [0, 1.55, 0.002], rx: 0.044, av: 0.046 }], {
    n: detail ? 8 : 6, couleur: nuance(t.peau, '#6b2f2a', 0.14), os: (i) => (i ? 'tete' : ['cou', 0.6, 'torse', 0.4]), bas: false, haut: false,
  });
}

/** Galons brodés : fente de poitrine à boutons, ou deux galons sur toute la longueur. */
function galons(b, r, par, anneaux, forme, n) {
  const longue = r.fente === 'longue' || r.devant, bas = longue ? 0 : 1.24;
  const A = anneaux.map((q, i) => [q, i]).filter(([q]) => q.y >= bas - 0.001 && q.y < 1.47);
  if (!longue) A.push([{ y: bas, rx: 0.16, av: buste(bas, 1, 0, 1).av + 0.002 }, 5]);
  const pas = (Math.PI * 2) / n;
  for (const s of longue ? [1, -1] : [0]) {
    b.grille(A.length - 1, 1, (k, j) => {
      const [q, i] = A[k], a = s * pas + (j ? 1 : -1) * (longue ? 0.055 : 0.1 * (q.av > 0.09 ? 1 : 1.4));
      // Reste sur la corde de la facette, à peine décollé.
      const m = forme(s * pas, i, q) + 0.035;
      return [Math.sin(a) * q.rx * m, q.y, Math.cos(a) * q.av * m + 0.002];
    }, par, (k, j, p) => poidsBuste(p[0], p[1], p[2], 0.35), { ferme: false });
  }
  if (!longue) for (let k = 0; k < 4; k++) {
    const y = 1.4 - k * 0.045, q = buste(y, 1, 0, 1);
    b.boule([0, y, q.av * 1.05 + 0.006], 0.0075, 0.0075, 0.006, nuance(par, '#ffffff', 0.35), 'torse', 5, 3);
  }
}

/** Manches et mains. m : { couleur, parement, ample, longue } */
export function manches(b, t, detail) {
  const m = t.manches, a = m.ample ?? 1, k = 0.85 + 0.15 * t.carrure;
  const bout = m.longue === false ? 1.19 : 0.925, n = detail ? 7 : 5;
  for (const s of [1, -1]) {
    const c = s > 0 ? 'G' : 'D', x = s * D.epaule[0], z = D.epaule[2];
    const B = 'bras' + c, A = 'avantBras' + c, M = 'manche' + c;
    const rangs = [
      [1.436, 0.018, ['torse', 0.7, B, 0.3]], [1.422, 0.042, ['torse', 0.4, B, 0.6]], [1.385, 0.06, [B, 0.9, 'torse', 0.1]], [1.29, 0.058 + 0.006 * a, B],
    ];
    if (bout < 1.1) {
      rangs.push([D.coude + 0.035, 0.055 + 0.009 * a, [B, 0.8, A, 0.2]], [D.coude - 0.035, 0.053 + 0.012 * a, [B, 0.2, A, 0.8]]);
      if (detail && a > 1.2) rangs.push([1.01, 0.05 + 0.021 * a, [A, 0.65, M, 0.35]]);
      rangs.push([bout + 0.022, 0.044 + 0.036 * a, M], [bout, 0.045 + 0.039 * a, M]);
    } else rangs.push([bout + 0.02, 0.062 + 0.012 * a, B], [bout, 0.063 + 0.014 * a, B]);
    const an = rangs.map(([y, r, os]) => ({ c: [x, y, z], rx: r * k * 0.96, av: r * k, os }));
    an.push({ c: [x, bout + 0.03, z], rx: 0.03, av: 0.03, os: bout < 1.1 ? A : B });
    const fin = an.length - 2, sombre = nuance(m.couleur, '#1d1430', 0.6);
    b.fuseau(an, {
      n, bas: true, haut: false,
      couleur: (i) => (i === fin ? sombre : i === fin - 1 ? m.parement || m.couleur : m.couleur),
    });
    main(b, t, s, c, x, z, bout < 1.1 ? 0.99 : 1.24, detail);
  }
}

function main(b, t, s, c, x, z, haut, detail) {
  const p = t.gants || t.peau, A = 'avantBras' + c, M = 'main' + c, F = 'doigts' + c;
  const w = D.poignet, k = t.mains || 1;
  const an = [];
  if (haut > 1.1) an.push({ c: [x, haut, z], rx: 0.036, av: 0.04, os: 'bras' + c }, { c: [x, D.coude, z], rx: 0.031, av: 0.034, os: ['bras' + c, 0.5, A, 0.5] });
  an.push({ c: [x, Math.min(haut, 1.0), z], rx: 0.029, av: 0.032, os: A }, { c: [x, w + 0.01, z], rx: 0.02 * k, av: 0.027 * k, os: [A, 0.5, M, 0.5] },
    { c: [x, w - 0.03, z + 0.002], rx: 0.019 * k, av: 0.039 * k, os: M }, { c: [x, w - 0.088, z + 0.001], rx: 0.0155 * k, av: 0.042 * k, os: M });
  b.fuseau(an, { n: 6, couleur: p, bas: false, haut: true });
  if (!detail) { b.boite([x, w - 0.125, z], 0.024, 0.08, 0.07, p, F, 1.1); return; }
  const lg = [0.078, 0.088, 0.083, 0.064];
  for (let i = 0; i < 4; i++) {
    const zz = z + (0.031 - i * 0.0206) * k, l = lg[i] * k;
    b.grille(2, 4, (r, j) => {
      const q = r / 2, e = 0.0088 * k * (1 - 0.35 * q);
      return [x + [e, e, -e, -e][j] - s * 0.012 * q * q, w - 0.084 - l * q, zz + [-e, e, e, -e][j]];
    }, p, (r) => (r ? F : [M, 0.6, F, 0.4]), { haut: true });
  }
  // Pouce, vers l'avant
  b.tige([x - s * 0.004, w - 0.032, z + 0.03 * k], [x - s * 0.018, w - 0.092, z + 0.06 * k], 0.013 * k, 0.0085 * k, p, M, 5);
}

/** Jambes (pantalon bouffant ou mollets nus) et babouches. j : { couleur, nues, ample, chausses, bottes } */
export function jambes(b, t, detail) {
  const j = t.jambes, n = detail ? 6 : 5, k = 0.8 + 0.2 * t.carrure;
  for (const s of [1, -1]) {
    const c = s > 0 ? 'G' : 'D', x = s * D.hanche[0];
    const Q = 'cuisse' + c, T = 'tibia' + c, P = 'pied' + c, O = 'orteils' + c;
    const am = j.ample ?? 1, haut = j.nues ? 0.6 : 0.0;
    const an = [
      { c: [x * 0.8, 0.95, -0.005], rx: 0.05 * k, av: 0.066 * k, os: ['bassin', 0.6, Q, 0.4], coul: j.couleur },
      { c: [x * 0.88, 0.8, 0], rx: 0.054 * k, av: 0.062 * k, os: Q, coul: j.couleur },
      { c: [x, D.genou + 0.05, 0.002], rx: 0.056 * k * (haut ? 1 : am), av: 0.06 * k * (haut ? 1 : am), os: [Q, 0.75, T, 0.25], coul: haut ? t.peau : j.couleur },
      { c: [x, D.genou - 0.05, 0], rx: 0.05 * k * (haut ? 1 : am), av: 0.055 * k * (haut ? 1 : am), os: [Q, 0.25, T, 0.75], coul: haut ? t.peau : j.couleur },
      { c: [x, 0.32, -0.012], rx: (j.bottes ? 0.04 : 0.05) * k * (haut ? 1 : am), av: (j.bottes ? 0.036 : 0.048) * k, ar: (j.bottes ? 0.04 : 0.058) * k, os: T, coul: haut ? t.peau : j.couleur },
      { c: [x, 0.15, -0.004], rx: haut || j.bottes ? 0.032 : 0.044 * am, av: haut || j.bottes ? 0.034 : 0.048 * am, os: T, coul: j.bottes || t.peau },
      { c: [x, 0.07, -0.004], rx: 0.032, av: 0.036, os: [T, 0.4, P, 0.6], coul: j.bottes || t.peau },
    ];
    b.fuseau(an, { n, bas: false, haut: false });
    pied(b, x, s, P, O, T, j, t, detail);
  }
}

function pied(b, x, s, P, O, T, j, t, detail) {
  const c = j.chausses || '#c98a3c', bout = j.bottes ? 0 : 1, n = 6;
  if (j.bottes && detail) {
    b.fuseau([{ c: [x, 0.36, -0.01], rx: 0.062, av: 0.064 }, { c: [x, 0.33, -0.01], rx: 0.057, av: 0.06 }, { c: [x, 0.05, 0], rx: 0.042, av: 0.05 }],
      { n: 8, couleur: (i) => (i ? j.bottes : nuance(j.bottes, '#e9a21b', 0.3)), os: (i) => (i < 2 ? T : [T, 0.3, P, 0.7]), haut: false, bas: false });
  }
  // z, demi-largeur, base, sommet
  const r = [
    [-0.062, 0.016, 0.006, 0.045], [-0.045, 0.031, 0, 0.066], [0.0, 0.034, 0, 0.078], [0.05, 0.037, 0, 0.066],
    [0.095, 0.044, 0, 0.048], [0.14, 0.036, 0.002, 0.036], [0.178 + 0.008 * bout, 0.012, 0.006 + 0.01 * bout, 0.026 + 0.014 * bout],
  ];
  const rr = detail ? r : [r[0], r[2], r[4], r[6]];
  const semelle = nuance(c, '#2a1712', 0.6);
  b.fuseau(rr.map(([z, l, y0, y1]) => ({ c: [x + s * (z > 0.02 ? 0.006 : 0), (y0 + y1) / 2, z], rx: l, av: (y1 - y0) / 2, os: z > 0.1 ? O : z > 0.09 ? [P, 0.5, O, 0.5] : P })), {
    n, axe: 'z', carre: 2.7, couleur: (i, k) => (k === n / 2 || k === n / 2 - 1 ? semelle : i <= 1 && detail && bout && (k < 1 || k > n - 2) ? t.peau : c),
  });
}

/**
 * Burnous ou cape ouverte devant. c : { couleur, doublure, bord, bas, ouverture, capuche }
 */
export function burnous(b, t, detail) {
  const c = t.burnous, k = t.carrure * (c.large ?? 1), n = detail ? 16 : 9, bas = c.bas ?? 0.26, o = c.ouverture ?? 0.62;
  const T = [
    [1.47, 0.07, 0.066, 0.082], [1.435, 0.142, 0.088, 0.112], [1.385, 0.226, 0.112, 0.135], [1.26, 0.278, 0.135, 0.158],
    [1.08, 0.292, 0.15, 0.17], [0.9, 0.285, 0.165, 0.185], [0.7, 0.262, 0.178, 0.2], [0.5, 0.272, 0.19, 0.215], [bas + 0.04, 0.29, 0.21, 0.235], [bas, 0.295, 0.214, 0.24],
  ];
  const rangs = T.filter((_, i) => (detail ? i !== 5 : i % 2 === 0 || i === 9)).filter((r, i, l) => i >= l.length - 2 || r[0] > bas + 0.08);
  const fonce = nuance(c.couleur, '#1d1430', 0.2);
  const peser = (x, y, z) => {
    if (y > 0.98 && y < 1.44) {
      const cote = adoucir(0.12, 0.24, Math.abs(x)) * (y > 1.3 ? 0.62 : 0.45);
      const h = adoucir(1.24, 1.0, y);
      return ['torse', (1 - cote) * (1 - h), 'bassin', (1 - cote) * h, 'bras' + (x > 0 ? 'G' : 'D'), cote];
    }
    return poidsBuste(x, y, z);
  };
  b.fuseau(rangs.map(([y, rx, av, ar]) => ({ c: [0, y, -0.012], rx: rx * k, av: av * k + t.ventre * 0.6, ar: ar * k })), {
    n, arc: [o, TAU - o],
    forme: (a, i) => {
      const j = Math.round(((a - o) / (TAU - 2 * o)) * n), p = adoucir(1.3, 0.6, rangs[i][0]) * 0.045;
      return 1 + (j % 2 ? p : -p) + (Math.cos(a) > 0.3 ? 0.02 : 0);
    },
    couleur: (i, j) => {
      if (i === rangs.length - 2 || j === 0 || j === n - 1) return c.bord || c.couleur;
      return j % 2 ? fonce : c.couleur;
    },
    os: (i, j, p) => peser(p[0], p[1], p[2]),
  });
  // Deux fibules rondes, sans cordon : avec la fente de poitrine, une barre horizontale dessinerait une croix.
  for (const c0 of [-1, 1]) b.boule([c0 * 0.092 * k, 1.4, 0.09 * k + 0.01], 0.02, 0.02, 0.009, c.bord || c.couleur, 'torse', 7, 4);
  if (c.capuche === false) return;
  capuche(b, c, detail);
}

/** Capuche tombée sur les épaules ('basse') ou relevée sur la tête ('haute'). */
function capuche(b, c, detail) {
  const fonce = nuance(c.couleur, '#1d1430', 0.32);
  if (c.capuche === 'haute') {
    const n = detail ? 12 : 8;
    // Arcs successifs de l'ouverture du visage vers la pointe arrière.
    const R = [[0.115, 0.118, 0.142, 1.625], [0.07, 0.128, 0.158, 1.625], [0.0, 0.132, 0.165, 1.62], [-0.07, 0.118, 0.15, 1.61], [-0.13, 0.07, 0.1, 1.6], [-0.17, 0.02, 0.04, 1.6]];
    b.grille(R.length - 1, n, (i, j) => {
      const a = -2.35 + (4.7 * j) / n, [z, rx, ry, y] = R[i];
      const bas = Math.abs(a) > 1.9 ? 1 : 0;
      return [Math.sin(a) * rx * (1 + bas * 0.2), y + Math.cos(a) * ry * (bas ? 1.35 : 1), z + (Math.cos(a) > 0.8 ? 0.012 : 0)];
    }, (i, j) => (i === 0 ? c.bord || c.couleur : j % 2 ? c.couleur : nuance(c.couleur, fonce, 0.4)), (i, j, p) => (p[1] < 1.5 ? ['torse', 0.6, 'tete', 0.4] : 'tete'), { ferme: false });
    return;
  }
  b.rouleau([0, 1.452, -0.03], 0.098, 0.09, 0.027, c.couleur, ['torse', 0.8, 'cou', 0.2], { n: detail ? 12 : 8, m: 4, ix: -0.42, aplat: 1.1, bosse: 0.14 });
  // Poche qui retombe entre les omoplates
  b.fuseau([
    { c: [0, 1.46, -0.105], rx: 0.085, av: 0.03 }, { c: [0, 1.41, -0.155], rx: 0.098, av: 0.034, ar: 0.045 },
    { c: [0, 1.33, -0.178], rx: 0.074, av: 0.03, ar: 0.046 }, { c: [0, 1.23, -0.185], rx: 0.034, av: 0.02, ar: 0.03 }, { c: [0, 1.17, -0.18], rx: 0.007, av: 0.006 },
  ], { n: detail ? 9 : 6, couleur: (i, j) => (i === 0 ? fonce : j % 3 === 0 ? fonce : c.couleur), os: 'torse' });
}

/** Ceinture enroulée, avec pan qui tombe. */
export function ceinture(b, t, detail) {
  const q = buste(1.075, t.carrure, t.ventre, t.epaules), c = t.ceinture;
  const os = ['bassin', 0.4, 'ventre', 0.6], n = detail ? 14 : 8;
  if (c.cuir) {
    b.fuseau([1.05, 1.1].map((y) => ({ c: [0, y, 0], rx: q.rx + 0.01, av: q.av + 0.012, ar: q.ar + 0.012 })), { n, couleur: c.couleur, os, bas: false, haut: false });
    b.boite([0, 1.075, q.av + 0.014], 0.05, 0.045, 0.014, c.boucle || '#d8a93f', os);
    return;
  }
  b.rouleau([0, 1.09, 0], q.rx + 0.004, (q.av + q.ar) / 2 + 0.006, 0.018, c.couleur, os, { n, m: 3, iz: 0.05 });
  b.rouleau([0, 1.062, 0.002], q.rx + 0.005, (q.av + q.ar) / 2 + 0.008, 0.018, nuance(c.couleur, '#1d1430', 0.18), os, { n, m: 3, iz: -0.05 });
  if (detail && c.pan !== false) {
    const z = q.av + 0.022;
    b.ruban([[0.07, 1.07, z, 0.022, -0.006, os], [0.078, 0.92, z + 0.02, 0.03, -0.008, 'bassin'], [0.084, 0.76, z + 0.036, 0.034, -0.01, ['bassin', 0.45, 'm0', 0.35, 'm1', 0.2]], [0.084, 0.73, z + 0.038, 0.034, -0.01, ['bassin', 0.4, 'm0', 0.4, 'm1', 0.2]]], c.couleur, os);
  }
}

/** Gilet ou plastron par-dessus la robe. g : { couleur, bord, bas, maille, plaques } */
export function gilet(b, t, detail) {
  const g = t.gilet, n = detail ? 16 : 8, bas = g.bas ?? 1.0;
  const ys = [1.425, 1.385, 1.3, 1.2, 1.1, 1.0, 0.94, 0.8, 0.66].filter((y) => y > bas + 0.03);
  ys.push(bas + 0.02, bas);
  const a0 = g.ferme ? 0 : 0.36, J = gabarit(t).jupe || { mx: 0.17, mz: 0.15 };
  const h0 = buste(0.94, t.carrure, t.ventre, t.epaules);
  const an = ys.map((y) => {
    let q = buste(Math.max(y, 0.94), t.carrure, t.ventre, t.epaules);
    if (y < 0.94) { const k = (0.94 - y) / 0.44; q = { rx: mixer(h0.rx, J.mx, k), av: mixer(h0.av, J.mz, k), ar: mixer(h0.ar, J.mz, k) }; }
    const e = 0.016 + (y < 1 ? 0.012 : 0);
    return { c: [0, y, 0], rx: q.rx + e, av: q.av + e, ar: q.ar + e };
  });
  const c2 = g.maille ? nuance(g.couleur, '#ffffff', 0.045) : nuance(g.couleur, '#1d1430', 0.14);
  b.fuseau(an, {
    n, arc: [a0, TAU - a0 + (g.ferme ? 1e-4 : 0)],
    couleur: (i, j) => {
      if (i === an.length - 2 || (!g.ferme && (j === 0 || j === n - 1))) return g.bord || g.couleur;
      if (g.maille) return (i + j) % 2 ? c2 : g.couleur;
      if (g.plaques) return j % 2 ? g.couleur : c2;
      return g.couleur;
    },
    os: (i, j, p) => poidsBuste(p[0], p[1], p[2], 0.35),
  });
}
