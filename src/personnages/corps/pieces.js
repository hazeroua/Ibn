// Pièces de la garde-robe des habitants : voile drapé, linge sur le turban, calotte, foulard noué, tablier, manteau sur l'épaule.
// Chaque pièce est modelée au repos puis pesée sur les os, comme vetements.js ; la couture (etoffes_plis.js) y creuse les plis.
import { MATIERES, nuance, niveau, plein, virer, eclat } from './batisseur.js';
import { PIECE } from './etoffes.js';
import { YT, surface } from './crane.js';
import { poidsBuste, section, tacher } from './vetements.js';
import { adoucir, bosse, courbeDouce, mixer } from './maths.js';

const TAU = Math.PI * 2, OMBRE = '#120d11', u01 = (r) => adoucir(YT + 0.1, YT - 0.1, r.c[1]);
/** Repousse un point hors du crâne : jamais de peau à travers l'étoffe. */
function horsDuCrane(p, e, forme) {
  if (p[1] < YT - 0.11 || p[1] > YT + 0.118) return p;
  const a = Math.atan2(p[0], p[2] + 0.01), s = surface(p[1] - YT, a, e, forme), r = Math.hypot(p[0], p[2] + 0.01), R = Math.hypot(s[0], s[2] + 0.01);
  if (r < R) { p[0] = s[0]; p[2] = s[2]; }
  return p;
}
/** Hauteur d'un pli (-1 creux, 1 crête) au point (u, s) d'une laize. */
export const onde = ({ n, g }, u, s) => Math.cos(s * n * Math.PI + g + 0.9 * Math.sin(u * 0.8 + g) + 0.5 * Math.sin(s * 3.1 + g));
/** Une laize le long d'un chemin : points [x, y, z, demi-largeur (x, y, z), os], lus en courbe douce. */
export function laize(b, P, nu, nv, couleur, { nuancer = null, galbe = 0, mouler = (p) => p, plis = null } = {}) {
  // plis : { creux (m), n (plis dans la largeur), g (graine) } : chaque pli ondule en descendant, les bouts tombent de travers
  const plisser = (p, u, s) => {
    const { creux, n, g } = plis, bout = Math.min(u, P.length - 1 - u), h = creux * (0.5 + 0.5 * onde(plis, u, s)) * (0.75 + 0.25 * Math.sin(u * 1.7 + g)), haut = adoucir(1.37, 1.45, p[1]), r = Math.hypot(p[0], p[2]) || 1;
    p[0] += (p[0] / r) * h * (1 - haut); p[2] += (p[2] / r) * h * (1 - haut); p[1] += h * haut - adoucir(0.9, 0, bout) * (0.02 * Math.sin(s * 1.9 + g + u) + 0.007 * Math.sin(s * n * 2.4 + g));
    return p;
  };
  const T = P.map((p, i) => [i, ...p.slice(0, 6)]), L = P.length - 1, debut = b.f.length;
  b.grille(nu, nv, (i, j) => { const u = (i / nu) * L, s = (2 * j) / nv - 1, q = (k) => courbeDouce(T, u, k), g = galbe * (1 - s * s), r = Math.hypot(q(1), q(3)) || 1; const p = mouler([q(1) + s * q(4) + (q(1) / r) * g, q(2) + s * q(5), q(3) + s * q(6) + (q(3) / r) * g]); return plis ? plisser(p, u, s) : p; }, couleur, (i, j, p) => { const o = P[Math.min(L, Math.round((i / nu) * L))][6]; return typeof o === 'function' ? o(...p) : o; }, { ferme: false, nuancer });
  // L'endroit regarde dehors : une nappe ouverte n'a pas de volume pour le dire
  const { f, p } = b; let s = 0;
  for (let i = debut; i < f.length; i += 3) { const [A, B, C] = [3 * f[i], 3 * f[i + 1], 3 * f[i + 2]], ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], vx = p[C] - p[A], vy = p[C + 1] - p[A + 1], vz = p[C + 2] - p[A + 2]; s += (uy * vz - uz * vy) * p[A] + (uz * vx - ux * vz) * Math.max(0, p[A + 1] - 1.3) + (ux * vy - uy * vx) * p[A + 2]; }
  if (s < 0) for (let i = debut; i < f.length; i += 3) { const k = f[i + 1]; f[i + 1] = f[i + 2]; f[i + 2] = k; }
}

// Corps sous le voile : hauteur, demi-largeur, avant, arrière
const EPAULES = [[0.2, 0.32, 0.225, 0.262], [0.5, 0.292, 0.2, 0.224], [0.8, 0.283, 0.18, 0.205], [1.0, 0.274, 0.166, 0.182], [1.12, 0.268, 0.162, 0.17], [1.24, 0.262, 0.155, 0.16], [1.34, 0.244, 0.142, 0.148], [1.4, 0.206, 0.125, 0.132], [1.44, 0.148, 0.107, 0.117], [1.47, 0.102, 0.093, 0.104], [1.5, 0.09, 0.09, 0.1]];
/**
 * Voile d'une seule étoffe : il part du front, passe sur le crâne, se referme sous le menton et s'étale en châle.
 * c : { couleur, accent, bas (longueur dans le dos), style: 'chale'|'long'|'court', visage: bas du visage couvert, recul: découvre les cheveux }
 */
export function voile(b, c, detail, t) {
  const n = niveau(detail, 12, 18, 30), m1 = niveau(detail, 3, 4, 7), m2 = niveau(detail, 3, 4, 7), M = m1 + 1 + m2, bord = c.accent || c.couleur, long = c.style === 'long', bas = c.bas ?? (long ? 0.4 : c.style === 'court' ? 1.2 : 0.98), recul = c.recul ?? 0;
  const large = mixer(1, t.carrure * (t.epaules ?? 1), 0.8), cx = 0, cy = 1.632, cz = -0.004;
  const lache = 0.011 + 0.004 * Math.sin(t.graine * 1.7), penche = 0.05 * Math.sin(t.graine * 2.3);
  /** Point sur la tête : f tourne autour du visage (0 en haut), s va du bord (0) vers la nuque (1). */
  const tete = (f, s) => {
    const co = Math.cos(f), si = Math.abs(Math.sin(f)), h = Math.max(0, co), b0 = Math.max(0, -co);
    const t0 = mixer(1.1, 0.7 + recul, h ** 1.3) - 0.05 * b0, t1 = mixer(2.15, 3.55, h ** 0.8) - 0.95 * b0 ** 1.2, a = mixer(t0, t1, s ** 0.9), e = lache + 0.012 * s * (1 - h * 0.6), S = Math.sin(a), large2 = 0.8 * adoucir(1.7, 2.7, a), C = Math.cos(a) * Math.sqrt(1 - (Math.sin(f) * large2) ** 2);
    const p = [cx + (0.077 + e) * Math.max(S, large2) * Math.sin(f), cy + (co > 0 ? 0.121 + e : 0.121 + 0.35 * e) * S * co, cz + (C > 0 ? 0.093 + e * (0.4 + 0.6 * b0) : 0.108 + e) * C];
    if (s < 0.01) p[1] += 0.004 * Math.sin(f * 3 + t.graine); // le bord n'est jamais un arc parfait
    p[2] -= 0.012 * si * adoucir(0, 0.3, s) * b0;
    return horsDuCrane(p, 0.0185 + 0.003 * s, b.forme);
  };
  const ourlet = (a) => { const q = Math.abs(a), d = 0.035 * Math.sin(a + t.graine); return long ? mixer(mixer(1.2, 1.1, adoucir(0.2, 1.1, q)), bas, adoucir(1.75, 2.3, q)) + d : mixer(mixer(bas + 0.16, bas + 0.2, adoucir(0.3, 1.3, q)), bas - 0.05, adoucir(1.5, 2.6, q)) + d; };
  const corps = (a, y) => { const s = Math.sin(a), k = Math.cos(a), col = adoucir(1.49, 1.4, y), g = mixer(1, large, col), q = t.ventre * bosse((y - 1.06) ** 2, 0.13); const S = section(t, Math.max(0.94, y)), libre = adoucir(1.47, 1.42, y), x0 = courbeDouce(EPAULES, y, 1) * g, z0 = courbeDouce(EPAULES, y, k > 0 ? 2 : 3) * g + (k > 0 ? q : 0); // jamais plus étroit que le corps
    return [s * mixer(x0, Math.max(x0, S.rx + 0.035), libre), y, k * mixer(z0, Math.max(z0, (k > 0 ? S.av : S.ar) + 0.036), libre) - 0.004]; };
  const point = (i, j) => {
    const f = (j / n) * TAU + penche * Math.sin((j / n) * TAU), a = Math.PI - f;
    if (i <= m1) return tete(f, i / m1);
    const haut = tete(f, 1), y0 = 1.478 - 0.012 * Math.cos(a), yh = ourlet(a), col = corps(a, y0);
    if (i === m1 + 1) { // la gorge : l'étoffe se resserre, puis s'ouvre
      const q = 0.62, r = [0, 1, 2].map((w) => mixer(haut[w], col[w], q)); r[0] *= 0.985; if (Math.abs(a) < 1.2) r[2] += 0.006; return r;
    }
    const v = (i - m1 - 1) / m2; return corps(a, mixer(y0, yh, v ** 1.15));
  };
  const plis = (i, j, p, k) => { virer(k, OMBRE, 0.32 * bosse((p[1] - 1.5) ** 2, 0.03) * adoucir(-0.02, 0.05, p[2]) + (i === 0 ? 0.1 : 0)); };
  b.zone = 'voile';
  b.grille(M, n, point, (i, j) => { const f = ((j + 0.5) / n) * TAU; return (i === M - 1 || (i === 0 && detail > 1 && Math.cos(f) > -0.2)) ? bord : c.couleur; }, (i, j, p) => {
    if (i <= m1) { const k = 0.45 * adoucir(1.56, 1.5, p[1]) * (p[2] > -0.02 ? 0.6 : 1); return k > 0.01 ? ['tete', 1 - k, 'cou', k] : 'tete'; }
    if (i === m1 + 1) return ['tete', 0.42, 'cou', 0.4, 'torse', 0.18];
    const y = p[1]; if (y > 1.36) { const o = 0.55 * adoucir(1.42, 1.48, y), w = Math.min(0.5, Math.max(0, Math.abs(p[0]) - 0.06) * 2.6) * (1 - o); return ['torse', 1 - o - w, 'cou', o, 'bras' + (p[0] > 0 ? 'G' : 'D'), w]; }
    return poidsBuste(...p, long && y < 1.1 ? 0.2 : 0.85);
  }, { nuancer: plis });
  b.zone = '';
  // Le bout jeté en travers de la gorge, par-dessus l'épaule : c'est lui qui ferme le voile
  if (detail && c.style !== 'court') {
    const s = t.graine % 2 ? 1 : -1, g = large, E = (x, y, z, lx, ly, lz, os) => [s * x * g, y, z, s * lx, ly, lz, os], B = 'bras' + (s > 0 ? 'G' : 'D');
    laize(b, [E(-0.135, 1.375, 0.137, 0.02, 0.05, 0, 'torse'), E(-0.075, 1.432, 0.122, 0.012, 0.047, 0.004, 'torse'), E(0.01, 1.462, 0.114, 0.004, 0.043, 0.006, ['torse', 0.7, 'cou', 0.3]), E(0.085, 1.458, 0.078, 0.034, 0.004, 0.012, ['torse', 0.8, 'cou', 0.2]), E(0.132, 1.442, 0.0, 0.044, -0.03, 0.002, ['torse', 0.7, B, 0.3]), E(0.138, 1.405, -0.088, 0.05, -0.03, 0, ['torse', 0.8, B, 0.2]), E(0.14, 1.31, -0.166, 0.062, 0, 0.012, 'torse'), E(0.13, 1.17, -0.187, 0.068, 0, 0.014, 'torse'), E(0.125, 1.03, -0.196, 0.073, 0.012, 0.014, ['bassin', 0.6, 'ventre', 0.4])],
      niveau(detail, 8, 8, 16), niveau(detail, 2, 2, 4), c.couleur, { galbe: 0.007, nuancer: (i, j, p, k) => virer(k, OMBRE, 0.14 * Math.abs((2 * j) / niveau(detail, 2, 2, 4) - 1) ** 2) });
  }
  // Bas du visage couvert : seuls les yeux paraissent
  if (c.visage && detail) {
    const N = niveau(detail, 8, 8, 16), Q = niveau(detail, 3, 3, 6);
    b.grille(Q, N, (i, j) => { const a = -1.2 + (2.4 * j) / N, v = i / Q, y = mixer(0.0 - 0.012 * Math.abs(a), -0.15, v), p = surface(Math.max(y, -0.105), a, 0.011 + 0.014 * v, b.forme); p[1] = YT + y; if (Math.abs(a) < 0.5) p[2] = Math.max(p[2], 0.106 - 0.012 * v + 0.016 * bosse(a * a, 0.25) * (1 - v)); return p; }, c.visage, 'tete', { ferme: false, nuancer: (i, j, p, k) => virer(k, OMBRE, 0.12 + 0.12 * Math.sin(j * 1.9)) });
  }
}

/** Linge replié par-dessus le turban : signe des savants, des marchands et des artisans de Tunis. */
export function linge(b, c, detail, t) {
  const v = c.volume ?? 1, w = v * Math.max(1, c.haut ?? 1), n = niveau(detail, 8, 12, 26), l = c.linge, L = t.burnous ? l.longueur ?? 0.2 : Math.max(0.17, l.longueur ?? 0.2), d = 0.02 * Math.sin(t.graine);
  // Hauteur au-dessus des yeux, demi-largeur, demi-profondeur
  const rentre = t.burnous ? 0.72 : 1, R = [[0.107 + 0.073 * w, 0.002, 0.002], [0.102 + 0.068 * w, 0.07, 0.082], [0.098 + 0.052 * w, 0.093 + 0.008 * v, 0.108 + 0.01 * v], [0.09 + 0.012 * v, 0.103 + 0.013 * v, 0.121 + 0.014 * v], [0.045, 0.099 + 0.011 * v, 0.119 + 0.012 * v], [-0.03, 0.094, 0.121], [-0.095, 0.09, 0.115], [mixer(-0.1, -0.12 - L, 0.55), 0.108 * rentre, 0.118 * rentre], [-0.12 - L, 0.132 * rentre, 0.133 * rentre]];
  const O = [0, 0.62, 1.0, 1.24, 1.42, 1.6, 1.7, 1.74, 1.86, 1.86].map((o) => o + (l.ouvert ?? 0));
  // Ouverture du linge à la hauteur y : lue entre deux anneaux, le bord coule au lieu de faire des marches
  const ouvre = (y) => { const h = y - YT; let i = 0; while (i < R.length - 2 && h < R[i + 1][0]) i++; const u = Math.min(1, Math.max(0, (R[i][0] - h) / (R[i][0] - R[i + 1][0]))); return O[i] + (O[i + 1] - O[i]) * u * u * (3 - 2 * u); };
  // Sous la nuque, l'étoffe se pose sur le dos et l'épaule : ses rangs en prennent la largeur
  if (!t.burnous) { R.splice(8, 0, [-0.12 - 0.8 * L, 0.124, 0.127]); for (const q of R) if (q[0] < -0.12) { const s = section(t, YT + q[0]), k = adoucir(1.5, 1.42, YT + q[0]); q[1] = mixer(q[1], Math.min(0.175, Math.max(q[1], s.rx * 0.95)), k); q[2] = mixer(q[2], Math.max(q[2] * 0.9, s.ar + 0.034 + 0.03 * (t.voute || 0)), k); } }
  const fond = YT - 0.12 - L, tombe = (y) => adoucir(YT + 0.06, fond, y), tuyau = (a) => 0.62 * Math.sin(a * 7 + t.graine) + 0.38 * Math.sin(a * 12.3 + t.graine * 1.7), rang = (k) => (detail ? k : k * 2), A = (detail ? R : R.filter((_, i) => i % 2 === 0)).map(([y, rx, rz], i) => ({ c: [0, YT + y, -0.012], rx, av: rz, k: rang(i) }));
  // Le poids tire deux plis du sommet vers la nuque, de travers, jamais jumeaux
  const g0 = t.graine || 1, pan = (a, y) => { const h = adoucir(YT + 0.17, YT + 0.06, y), c1 = Math.PI - 0.42 + 0.14 * Math.sin(g0) - (YT - y) * 0.9, c2 = Math.PI + 0.5 + 0.12 * Math.sin(g0 * 2.3) + (YT - y) * 0.5; return h * (0.055 * bosse((a - c1) ** 2, 0.17) - 0.06 * bosse((a - c1 - 0.34) ** 2, 0.15) + 0.045 * bosse((a - c2) ** 2, 0.15) - 0.05 * bosse((a - c2 - 0.3) ** 2, 0.14)); };
  // De près, l'ourlet se retourne vers l'intérieur : l'étoffe a une épaisseur
  if (detail > 1) { const d = A[A.length - 1]; A.push({ ...d, c: [0, d.c[1] + 0.001, -0.012], rx: d.rx - 0.006, av: d.av - 0.006 }, { ...d, c: [0, d.c[1] + 0.022, -0.012], rx: d.rx - 0.0075, av: d.av - 0.0075 }); }
  b.tissu = null;
  b.fuseau(A, {
    n, sub: niveau(detail, 1, 1, 2), arc: (r) => { const o = ouvre(r.c[1]); return [o + d, TAU - o + d]; }, couleur: (i) => (i >= (detail ? R.length : 5) - 2 && l.bord ? l.bord : l.couleur),
    // Rien ne tient l'étoffe sous le turban : elle tombe en tuyaux, de plus en plus creusés, et ses deux bords se referment sur la nuque
    forme: (a, r) => { if (!detail) return 1; const o = ouvre(r.c[1]), q = Math.min(a - d - o, TAU - o + d - a); return 1 + 0.08 * tombe(r.c[1]) * (tuyau(a) + 0.35) - 0.07 * adoucir(0.3, 0, q) * adoucir(YT + 0.05, YT - 0.05, r.c[1]) + pan(a, r.c[1]) - 0.13 * bosse((r.c[1] - YT + 0.065) ** 2, 0.045) * adoucir(1.7, 2.6, Math.min(a, TAU - a)); },
    // Le bas s'arrondit, plus long au milieu du dos, jamais droit ; il se pose sur l'épaule au lieu d'y entrer
    deplacer: (p, a) => {
      const u = adoucir(YT - 0.06, fond + 0.03, p[1]); if (u <= 0 || !detail) return;
      p[1] += u * (0.07 * (1 + Math.cos(a)) - 0.012 + 0.007 * Math.sin(a * 3 + t.graine) + 0.004 * tuyau(a));
    },
    nuancer: (r, a, p, k) => { if (detail) { const g = pan(a, r.c[1]); virer(k, OMBRE, Math.max(0, -g) * 7); if (g > 0.02) eclat(k, 1.05); if (r.c[1] < fond + 0.012) virer(k, OMBRE, 0.22); } virer(k, OMBRE, 0.1 + 0.05 * u01(r) + 0.2 * Math.max(0, -tuyau(a)) * tombe(r.c[1])); if (tuyau(a) > 0.35) eclat(k, 1 + 0.07 * tombe(r.c[1])); },
    os: (x, y) => { const k = adoucir(YT - 0.07, YT - 0.22, y); return k > 0.01 ? ['tete', 1 - k, 'cou', 0.45 * k, 'torse', 0.55 * k] : 'tete'; },
  });
}

/** Calotte de feutre ou de laine tricotée, ajustée au crâne. c.pointe : bonnet de laine plus haut, un peu affaissé. */
export function calotte(b, c, detail) {
  const n = niveau(detail, 8, 12, 22), h = c.pointe ?? 0, bas = c.pointe ? 0.062 : 0.084, R = [[bas, 1], [bas + 0.016, 1.01], [0.112, 0.99], [0.13 + 0.25 * h, 0.8 + h], [0.143 + 0.7 * h, 0.52 + 1.2 * h], [0.148 + h, 0.2]];
  b.fuseau(R.map(([y, k]) => { const q = Math.min(y, 0.098), L = surface(q, Math.PI / 2, 0.006, b.forme), F = surface(q, 0, 0.006, b.forme), D = surface(q, Math.PI, 0.013, b.forme); return { c: [0, YT + y, -0.01 - 0.8 * h * adoucir(0.1, 0.15, y)], rx: L[0] * k, av: (F[2] + 0.01) * k, ar: (-D[2] - 0.01) * k }; }), {
    n, sub: niveau(detail, 1, 1, 2), couleur: (i) => (i === 0 && c.accent ? c.accent : c.couleur), os: 'tete', bas: false, haut: [0, 0.001, 0],
    // L'arrière descend sur la nuque, l'avant dégage le front
    deplacer: (p, a) => { p[1] += 0.013 * Math.cos(a) * adoucir(YT + 0.14, YT + 0.07, p[1]); horsDuCrane(p, 0.0085, b.forme); }, nuancer: (r, a, p, k) => eclat(k, 0.72 + 0.34 * adoucir(YT + 0.07, YT + 0.13, p[1]) + (c.pointe ? 0.07 * Math.sin(a * 16) : 0)),
  });
}

/** Foulard noué sur la nuque : femmes au travail, artisans en sueur. */
export function foulardTete(b, c, detail, t) {
  const n = niveau(detail, 10, 14, 24), m = niveau(detail, 3, 4, 6), g = t.graine;
  b.grille(m, n, (i, j) => {
    const a = (j / n) * TAU, u = (i / m) ** 0.85, h = 0.02 + 0.058 * Math.cos(a) + (Math.cos(a) < 0 ? 0.035 * Math.cos(a) : 0) + 0.004 * Math.sin(a * 3 + g), y = h + (0.143 - h) * Math.sin((u * Math.PI) / 2), k = Math.sqrt(Math.max(0, 1 - (Math.max(0, y - 0.095) / 0.0485) ** 2));
    const p = surface(Math.min(0.095, y), a, 0.008 + 0.0035 * Math.sin(a * 7 + u * 5 + g) * adoucir(0, 0.3, u) + 0.007 * adoucir(1.8, 3, Math.abs(a > Math.PI ? a - TAU : a)), b.forme); return [p[0] * k, YT + y, (p[2] + 0.01) * k - 0.01];
  }, (i) => (i === 0 && c.accent ? c.accent : c.couleur), 'tete', { haut: [0, 0.002, 0], nuancer: (i, j, p, k) => virer(k, OMBRE, 0.1 + 0.14 * Math.sin((j / n) * TAU * 7 + (i / m) * 5 + g + 1.4)) });
  if (!detail) return;
  const y = YT - 0.035, z = surface(-0.035, Math.PI, 0.012, b.forme)[2]; // le nœud s'appuie sur la nuque, quelle que soit la tête
  const dos = (h, e) => Math.min(z - e, -section(t, h).ar - 0.014); // les pans tombent devant le dos, jamais dedans
  b.boule([0.004, y, z], 0.021, 0.017, 0.015, c.couleur, 'tete', niveau(detail, 5, 6, 9), 4);
  for (const s of [1, -1]) b.ruban([[s * 0.008, y, z - 0.004, 0.009, 0, 'tete'], [s * 0.022, y - 0.05, z - 0.014, 0.018, 0.003, ['tete', 0.5, 'cou', 0.5]], [s * 0.03, y - 0.11 - 0.02 * s, dos(y - 0.11 - 0.02 * s, 0.012), 0.024, 0.004, 'torse'], [s * 0.034, y - 0.15 - 0.03 * s, dos(y - 0.15 - 0.03 * s, 0.014), 0.021, 0.004, 'torse']], c.couleur, 'torse', { sub: niveau(detail, 1, 1, 2), galbe: -0.005, nuancer: (i, j, p, k) => virer(k, OMBRE, j % 2 ? 0.24 : 0.05) });
}

/** Tablier : toile nouée à la taille, ou cuir à bavette. t.tablier : { couleur, cuir, bas, bavette, tache } */
export function tablier(b, t, detail) {
  const q = t.tablier, bas = q.bas ?? 0.5, haut = q.bavette ? 1.33 : 1.1, ys = niveau(detail, [haut, 1.09, 0.8], [haut, 1.2, 1.09, 0.9, 0.7], [haut, 1.26, 1.18, 1.09, 1.0, 0.9, 0.77, 0.64]).filter((y) => y <= haut && y > bas + 0.05), lien = nuance(q.couleur, OMBRE, 0.35), e = t.gilet ? 0.036 : 0.022;
  b.piece = PIECE.aucune; b.matiere = q.cuir ? MATIERES.cuir : MATIERES.laine; b.tissu = null;
  const an = [...ys, bas].map((y) => { const s = section(t, y), x = e + (y < 1 ? 0.014 : y > 1.12 ? 0.013 : 0.004); return { c: [0, y, 0], rx: s.rx + x, av: s.av + x, ar: s.ar + x }; });
  const arc = (r) => { const y = r.c[1], o = y > 1.1 ? mixer(0.98, 0.5, adoucir(1.12, 1.3, y)) : 1.15; return [-o, o]; };
  b.fuseau(an, { n: niveau(detail, 4, 8, 14), arc, bas: false, haut: false, couleur: (i) => (i === 0 && !q.cuir ? lien : q.couleur), forme: (a, r) => 1 + (q.cuir ? 0.006 : 0.02) * Math.sin(a * 7 + t.graine) * adoucir(1.05, 0.7, r.c[1]),
    deplacer: (p, a) => { p[1] += 0.016 * Math.sin(a * 1.7 + t.graine) * adoucir(0.9, bas, p[1]); }, os: (x, y, z) => poidsBuste(x, y, z, 0.1), nuancer: (r, a, p, k) => { eclat(k, 0.9 + 0.12 * Math.sin(a * 7 + t.graine + 1)); if (q.tache) tacher(k, q.tache, p, adoucir(0.5, 0.8, p[1]) * adoucir(1.3, 1.1, p[1])); } });
  if (!detail) return;
  const s = section(t, 1.085), k = niveau(detail, 10, 12, 22);
  b.rouleau([0, 1.085, (s.av - s.ar) / 2], s.rx + e + 0.003, (s.av + s.ar) / 2 + e + 0.003, 0.0085, lien, ['bassin', 0.4, 'ventre', 0.6], { n: k, m: 3 });
  if (q.bavette) for (const c of [1, -1]) { const g = t.carrure; b.meche([[c * 0.075 * g, 1.325, section(t, 1.325).av + e + 0.013, 0.0065, 'torse'], [c * 0.08 * g, 1.385, section(t, 1.385).av + e - 0.002, 0.0075, 'torse'], [c * 0.088 * g, 1.442, 0.088, 0.0075, 'torse'], [c * 0.096 * g, 1.471, 0.004, 0.0075, 'torse'], [c * 0.08 * g, 1.44, -0.098, 0.0075, 'torse'], [c * 0.045 * g, 1.35, -section(t, 1.35).ar - e, 0.0075, 'torse'], [-c * 0.03 * g, 1.2, -section(t, 1.2).ar - e, 0.0075, 'torse'], [-c * 0.07 * g, 1.09, -section(t, 1.09).ar - e + 0.004, 0.0075, 'torse']], { n: 5, sub: 3, couleur: lien, bouts: true }); }
}

/** Manteau ou drap jeté sur une épaule. t.manteau : { couleur, bord, bas (dos), devant, cote, croise : le pan traverse la poitrine } */
export function manteau(b, t, detail) {
  const c = t.manteau, s = c.cote ?? 1, g = t.carrure, dos = c.bas ?? 0.6, av = c.devant ?? 0.9, B = 'bras' + (s > 0 ? 'G' : 'D'), e = 0.028 + (t.gilet ? 0.012 : 0);
  const face = (x, y, l, k, signe) => { const q = section(t, y), a = Math.min(0.95, Math.abs(x) / (q.rx + e)), z = Math.sqrt(1 - a * a) * ((signe > 0 ? q.av : q.ar) + e); return [s * x, y, signe * z, s * l, k, 0, (X, Y, Z) => poidsBuste(X, Y, Z, 0.3)]; };
  const pan = c.croise ? [face(-0.1 * g, 1.0, 0.075, 0.05, 1), face(-0.055 * g, 1.13, 0.075, 0.06, 1), face(0.02 * g, 1.27, 0.07, 0.055, 1)] : [face(0.075 * g, av, 0.085, 0, 1), face(0.08 * g, (av + 1.3) / 2, 0.08, 0, 1), face(0.09 * g, 1.29, 0.075, 0.01, 1)];
  const P = [...pan, [s * 0.122 * g, 1.432, 0.096, s * 0.07, -0.026, 0.004, ['torse', 0.94, B, 0.06]], [s * 0.15 * g, 1.455, -0.005, s * 0.078, -0.036, 0, ['torse', 0.65, B, 0.35]], [s * 0.118 * g, 1.405, -0.1, s * 0.078, -0.02, 0.012, ['torse', 0.85, B, 0.15]], face(0.042 * g, 1.26, 0.078, 0, -1), face(0.012 * g, 1.1, 0.082, 0, -1), face(0.012 * g, mixer(1.1, dos, 0.5), 0.1, 0, -1), face(0.02 * g, dos, 0.13, 0.02, -1)];
  b.piece = PIECE.ceinture; b.matiere = MATIERES.laine; let nu, nv; const mesurer = () => { nu = niveau(detail, 8, 14, 24); nv = niveau(detail, 2, 6, 12); }; if (detail > 1) plein(mesurer); else mesurer();
  const plis = detail ? { creux: detail > 1 ? 0.02 : 0.012, n: 3, g: t.graine || 1 } : null;
  laize(b, P, nu, nv, (i) => ((i === 0 || i === nu - 1) && c.bord ? c.bord : c.couleur), { galbe: 0.012, plis, mouler: (p) => { if (p[1] > 1.45) return p; const q = section(t, p[1]), f = (e + 0.012 * adoucir(1.0, 0.7, p[1])) + (p[2] > 0 ? 0.022 : 0.008) * adoucir(1.24, 1.38, p[1]), R = Math.hypot(p[0] / (q.rx + f), p[2] / ((p[2] > 0 ? q.av : q.ar) + f)) || 1; if (R < 1) { p[0] /= R; p[2] /= R; } return p; }, nuancer: (i, j, p, k) => { const q = plis ? onde(plis, (i / nu) * (P.length - 1), (2 * j) / nv - 1) : 0; virer(k, OMBRE, 0.15 - 0.15 * q); if (q > 0.4) eclat(k, 1.06); } });
}
