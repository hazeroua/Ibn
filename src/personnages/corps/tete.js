// Tête : crâne sculpté, yeux, paupières, sourcils, nez, bouche, oreilles, barbes, cheveux.
// Repère de repos absolu ; le centre du crâne est à YT.
import { nuance } from './batisseur.js';
import { courbe } from './maths.js';

export const YT = 1.62;
export const YEUX = { x: 0.0325, y: YT + 0.026, z: 0.0845 };

// y (relatif à YT), demi-largeur, avant, arrière
const PROFIL = [
  [-0.128, 0.02, 0.07, 0.0],
  [-0.114, 0.042, 0.094, -0.03],
  [-0.094, 0.056, 0.101, -0.055],
  [-0.068, 0.066, 0.099, -0.078],
  [-0.04, 0.0715, 0.098, -0.093],
  [-0.008, 0.0755, 0.096, -0.104],
  [0.026, 0.0775, 0.092, -0.111],
  [0.054, 0.0785, 0.098, -0.114],
  [0.086, 0.076, 0.094, -0.111],
  [0.114, 0.064, 0.076, -0.094],
  [0.134, 0.04, 0.045, -0.06],
];
const L = PROFIL.map((r) => [r[0], r[1]]);
const AV = PROFIL.map((r) => [r[0], r[2]]);
const AR = PROFIL.map((r) => [r[0], r[3]]);

/** Point de la surface du crâne à la hauteur y et à l'angle a (0 = face), écarté de `e`. */
export function surface(y, a, e = 0, v = null) {
  const l = courbe(L, y) * (v ? 1 + (v.largeur - 1) * (y < 0.03 ? 1 : 0.5) : 1);
  const av = courbe(AV, y), ar = courbe(AR, y);
  const c = (av + ar) / 2, p = (av - ar) / 2;
  const s = Math.sin(a), k = Math.cos(a);
  const q = 2 / 2.35;
  return [
    Math.sign(s) * Math.abs(s) ** q * (l + e),
    YT + y,
    c + Math.sign(k) * Math.abs(k) ** q * (p + e),
  ];
}

/** Os suivi par la peau du bas du visage : la mâchoire tire le menton. */
const osPeau = (y, a) => {
  const m = Math.max(0, Math.cos(a)) * Math.min(1, Math.max(0, (-0.062 - y) / 0.03));
  return m > 0.02 ? ['machoire', m * 0.9, 'tete', 1 - m * 0.9] : 'tete';
};

/**
 * @param {import('./batisseur.js').Batisseur} b
 * @param {object} v visage : { peau, poil, iris, largeur, nez, age, sourcil, femme }
 */
export function sculpterTete(b, v, detail, coiffe = false) {
  const n = detail ? 16 : 8;
  const ombre = nuance(v.peau, '#6b2f2a', 0.28);
  const joue = nuance(v.peau, '#b0483a', v.femme ? 0.2 : 0.12);
  const rangs = detail ? (coiffe ? PROFIL.slice(0, 10) : PROFIL) : [PROFIL[0], PROFIL[2], PROFIL[5], PROFIL[7], PROFIL[9]];

  b.grille(rangs.length - 1, n, (i, j) => {
    const y = rangs[i][0], a = (j / n) * Math.PI * 2;
    const p = surface(y, a, 0, v);
    if (detail) {
      // Orbites creusées, pommettes saillantes, joues creuses avec l'âge.
      const dx = Math.abs(p[0]) - YEUX.x, dy = p[1] - YEUX.y;
      if (p[2] > 0) {
        p[2] -= 0.011 * Math.exp(-(dx * dx + dy * dy) / 0.0005);
        const jy = p[1] - (YT - 0.045);
        p[2] -= (v.age || 0) * 0.008 * Math.exp(-((Math.abs(p[0]) - 0.05) ** 2 + jy * jy) / 0.0006);
      }
    }
    return p;
  }, (i, j) => {
    if (!detail) return v.peau;
    const cote = Math.min(j, n - 1 - j);
    if (i === 5 && cote === 1) return joue;
    if (i === 6 && cote <= 1) return nuance(v.peau, ombre, 0.55);
    return v.peau;
  }, (i, j) => osPeau(rangs[i][0], (j / n) * Math.PI * 2), { bas: true, haut: coiffe ? false : [0, 0.008, 0] });

  yeux(b, v, detail);
  nez(b, v, detail);
  if (!detail) return;
  bouche(b, v);
  // Oreilles
  for (const s of [1, -1]) {
    b.boule([s * 0.079 * (0.5 + v.largeur / 2), YT + 0.012, -0.012], 0.0095, 0.03, 0.018, v.peau, 'tete', 5, 3);
  }
}

function yeux(b, v, detail) {
  const { x, y, z } = YEUX, o = v.oeil || 1;
  if (!detail) {
    for (const s of [1, -1]) {
      b.boite([s * x, y, 0.094], 0.026, 0.012, 0.006, '#2a1712', 'tete');
      b.boite([s * x, y + 0.03, 0.098], 0.036, 0.008, 0.008, v.poil, 'tete');
    }
    return;
  }
  const paupiere = nuance(v.peau, '#6b2f2a', 0.2);
  for (const s of [1, -1]) {
    const ex = s * x;
    b.boule([ex, y, z], 0.0195 * o, 0.0135 * o, 0.012, '#f3ece0', 'tete', 6, 4);
    // Iris et pupille : petits disques bombés posés sur l'œil, déplacés par le regard.
    disque(b, [ex, y - 0.0005, z + 0.0105], 0.0092 * o, 0.003, v.iris, 'yeux', 8);
    disque(b, [ex, y - 0.0005, z + 0.0124], 0.0052 * o, 0.0016, '#120b0a', 'yeux', 6);
    b.boite([ex + 0.003, y + 0.0036, z + 0.0142], 0.0028, 0.0028, 0.001, '#ffffff', 'yeux');
    // Paupière supérieure : quart de coque qui tourne autour de l'axe des yeux (z reculé pour couvrir).
    const nb = 6, na = 4, r = 0.0165 * (0.5 + o * 0.5);
    b.grille(na, nb, (i, j) => {
      const t = Math.PI * (0.095 + (i === 0 ? 0 : 0.03 + (0.72 * i) / na)), u = -1 + (2 * j) / nb;
      const e = Math.sqrt(Math.max(0, 1 - u * u * 0.86));
      return [ex + u * 0.0225 * o, y + Math.sin(t) * r * e * (0.4 + 0.6 * o), z + Math.cos(t) * r * e + 0.0006];
    }, (i) => (i === 0 ? '#2b1613' : paupiere), 'paupieres', { ferme: false });
    // Paupière inférieure
    b.grille(1, 6, (i, j) => {
      const u = -1 + j / 3, e = Math.sqrt(1 - u * u * 0.8);
      return [ex + u * 0.0215 * o, y - (i ? 0.0165 : 0.0108) * e * o, z + (i ? 0.0062 : 0.0118) * e];
    }, v.femme ? '#3a1d1a' : paupiere, 'tete', { ferme: false });
    // Sourcil : lame facettée, plus épaisse près du nez.
    const ep = v.sourcil ?? 1, os = s > 0 ? 'sourcilG' : 'sourcilD';
    const pts = [[0.0125, 0.0225, 0.0068], [0.026, 0.0285, 0.0074], [0.041, 0.027, 0.0056], [0.0545, 0.0185, 0.002]];
    b.grille(3, 4, (i, j) => {
      const q = pts[i], g = q[2] * ep;
      const zs = 0.1005 - i * i * 0.0021;
      return [s * q[0], y + q[1] + [g, g, -g, -g][j] * 0.62, zs + [0, 0.0062, 0.0062, 0][j]];
    }, v.poil, os, { bas: true, haut: true });
  }
}

function disque(b, c, r, bombe, couleur, os, n) {
  b.grille(1, n, (i, j) => {
    const a = (j / n) * Math.PI * 2, q = i ? r * 0.55 : r;
    return [c[0] + Math.sin(a) * q, c[1] + Math.cos(a) * q, c[2] + (i ? bombe : 0)];
  }, couleur, os, { haut: true });
}

function nez(b, v, detail) {
  const k = v.nez ?? 1, l = (v.femme ? 0.85 : 1) * (0.7 + 0.3 * k);
  const clair = nuance(v.peau, '#ffd9b0', 0.12);
  const r = [
    [0.05, 0.0075, 0.1], [0.024, 0.0082, 0.1025 + 0.008 * k],
    [0.0, 0.0105, 0.108 + 0.012 * k], [-0.016, 0.016, 0.1115 + 0.0145 * k], [-0.027, 0.0155, 0.104 + 0.011 * k],
  ];
  const rr = detail ? r : [r[0], r[3], r[4]];
  // Section en toit : arête, ailes, base enfouie dans le visage.
  b.grille(rr.length - 1, 5, (i, j) => {
    const [y, w, z] = rr[i];
    const sx = [0, 0.62, 1, -1, -0.62][j], zz = [z, z - 0.007, 0.084, 0.084, z - 0.007][j];
    return [sx * w * l * (j === 2 || j === 3 ? 1.25 : 1), YT + y, zz];
  }, clair, 'tete', { bas: true, haut: true });
}

function bouche(b, v) {
  const y = YT - 0.062, levre = nuance(v.peau, '#8a2f33', v.femme ? 0.62 : 0.42);
  const w = v.femme ? 0.021 : 0.0245;
  // Fond sombre, invisible bouche fermée.
  b.grille(1, 4, (i, j) => {
    const u = -1 + j / 2;
    return [u * w * 0.9, y + (i ? 0.004 : -0.005), 0.1042 - 0.005 * u * u];
  }, '#32100f', (i) => (i ? 'tete' : 'machoire'), { ferme: false });
  b.grille(2, 4, (i, j) => {
    const u = -1 + j / 2, m = 1 - u * u;
    const e = [[0.0005, 0.104], [0.0048, 0.1072], [0.0085, 0.1015]][i];
    return [u * w, y + e[0] * (0.35 + 0.65 * m) + (j === 2 && i === 2 ? -0.0015 : 0), e[1] - 0.007 * u * u];
  }, levre, 'tete', { ferme: false });
  b.grille(2, 4, (i, j) => {
    const u = -1 + j / 2, m = 1 - u * u;
    const e = [[-0.0002, 0.104], [-0.0056, 0.1072], [-0.0105, 0.1005]][i];
    return [u * w * 0.94, y + e[0] * (0.2 + 0.8 * m), e[1] - 0.007 * u * u];
  }, nuance(levre, v.peau, 0.2), 'machoire', { ferme: false });
}

/**
 * Barbe en coque autour du visage.
 * style : 'naissante' | 'courte' | 'pleine' | 'longue' | 'bouc' | 'moustache'
 */
export function poserBarbe(b, style, couleur, detail, v) {
  const clair = nuance(couleur, '#8a5a3a', 0.12), n = detail ? 10 : 6;
  const S = {
    courte: { arc: 1.75, bas: -0.13, ep: 0.012, pointe: 0.02 },
    pleine: { arc: 1.75, bas: -0.15, ep: 0.02, pointe: 0.05 },
    longue: { arc: 1.7, bas: -0.16, ep: 0.024, pointe: 0.2 },
    bouc: { arc: 0.42, bas: -0.13, ep: 0.012, pointe: 0.07 },
  }[style];
  if (S) {
    const m = detail ? 6 : 4;
    const point = (i, j) => {
      const u = -1 + (2 * j) / n, a = u * S.arc, t = i / m, au = Math.abs(u);
      // Le bord supérieur descend sous la lèvre et remonte vers les oreilles.
      const h = style === 'bouc' ? -0.08 : au < 0.3 ? -0.0785 : -0.0785 + 0.105 * ((au - 0.3) / 0.7) ** 1.15;
      const y = h + (S.bas - h) * Math.min(1, t * 1.6);
      const ep = S.ep * Math.sin(Math.PI * Math.min(1, 0.12 + t * 1.1) * 0.62);
      const p = surface(Math.max(y, -0.114), a, ep, v);
      p[1] = YT + y;
      const chute = Math.max(0, t - 0.45) / 0.55; // sous le menton : mèche qui tombe
      if (chute > 0) {
        const f = 1 - 0.75 * chute * (S.pointe > 0.1 ? 0.8 : 1);
        p[0] *= f;
        p[1] -= chute ** 1.2 * S.pointe * (1 - 0.75 * au ** 1.4);
        p[2] = p[2] * (1 - chute * 0.25) + chute * (S.pointe > 0.1 ? 0.028 : 0.012) * (1 - au);
      }
      return p;
    };
    const os = (i) => {
      const t = i / m;
      return t > 0.5 && S.pointe > 0.1 ? ['barbe', (t - 0.5) * 1.8, 'machoire', 1 - (t - 0.5) * 1.8] : ['machoire', 0.5, 'tete', 0.5];
    };
    b.grille(m, n, point, (i, j) => ((i + j) % 3 ? couleur : clair), os, { ferme: false });
  }
  if (style === 'naissante' || !detail) return;
  // Moustache : deux mèches qui retombent.
  const ep = style === 'moustache' ? 1.35 : 1;
  for (const s of [1, -1]) {
    const q = [[0.001, -0.046, 0.0045], [0.014, -0.0485, 0.0068], [0.028, -0.059, 0.005], [0.034, -0.0745, 0.002]];
    b.grille(3, 4, (i, j) => {
      const g = q[i][2] * ep, z = 0.1075 - i * i * 0.0022;
      return [s * q[i][0], YT + q[i][1] + [g, g, -g, -g][j] * 0.8, z + [-0.006, 0.0045, 0.0045, -0.006][j]];
    }, clair, 'tete', { bas: true, haut: true });
  }
}

/** Cheveux : 'boucles' (ébouriffés), 'courts', 'longs' (nuque couverte). */
export function poserCheveux(b, style, couleur, detail, alea, v, sousCoiffe = false) {
  const n = detail ? (sousCoiffe ? 12 : 14) : 8, m = detail && !sousCoiffe ? 6 : 3;
  const clair = nuance(couleur, '#8a5a3a', 0.25);
  const ep = { boucles: 0.026, courts: 0.01, longs: 0.014 }[style];
  const bosse = [];
  for (let k = 0; k < (m + 1) * n; k++) bosse.push(alea());
  b.grille(m, n, (i, j) => {
    const a = (j / n) * Math.PI * 2, t = i / m, f = Math.cos(a);
    // Implantation : front dégagé, tempes, nuque basse.
    const h = f > 0.3 ? 0.083 : f > -0.2 ? 0.03 : style === 'longs' ? -0.1 : -0.062;
    const y = h + ((sousCoiffe ? 0.092 : 0.134) - h) * t;
    const e = ep * (0.55 + 0.75 * bosse[i * n + j]) * (i === 0 ? 0.25 : 1);
    const p = surface(y, a, e, v);
    if (!sousCoiffe) p[1] += t * ep * 0.9 * (0.6 + 0.6 * bosse[i * n + j]);
    return p;
  }, (i, j) => (bosse[i * n + j] > 0.62 ? clair : couleur), 'tete', { haut: sousCoiffe ? false : [0, 0.012 + ep * 0.4, 0] });
  if (style === 'boucles' && detail) {
    for (let k = 0; k < 9; k++) {
      const a = -1.15 + (2.3 * k) / 8;
      const p = surface(0.083 + 0.014 * Math.cos(k * 2.3), a, 0.014, v);
      b.boule(p, 0.017, 0.015 + 0.008 * alea(), 0.014, k % 2 ? couleur : clair, 'tete', 5, 3);
    }
  }
}
