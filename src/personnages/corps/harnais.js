// Harnachement du cheval (tapis, selle à haut troussequin, bride, collier) et bât de l'âne.
import { MATIERES, eclat, niveau, nuance, virer } from './batisseur.js';
import { poidsCorps, surfaceCorps, surfaceTete } from './cheval_corps.js';
import { degager } from './cheval_chair.js';
import { TAU, adoucir, bosse, courbeDouce } from './maths.js';

const FER = '#4a3d30'; // fer noirci des étriers, mat comme un cuir
const peser = (i, j, p) => poidsCorps(p[0], p[1], p[2]);

export function harnais(b, c, detail) {
  const cuir = c.harnais || '#46291f', or = c.or || '#7a6035', tapis = c.tapis || '#4a302b', fond = nuance(tapis, '#1d1430', 0.25), fin = detail > 1;
  b.matiere = MATIERES.laine; Object.assign(b.parCouleur, { [cuir]: MATIERES.cuir, [or]: MATIERES.metal, [FER]: MATIERES.cuir, [nuance(cuir, '#1d1430', 0.25)]: MATIERES.cuir });
  // Tapis brodé : liseré d'or, bande claire, champ grenat et filet bleu, tous parallèles au bord.
  const A = 1.72, Z = niveau(detail, [-0.4, -0.35, 0.19, 0.24], [-0.4, -0.37, -0.33, -0.08, 0.17, 0.21, 0.24], [-0.4, -0.375, -0.335, -0.3, -0.28, -0.15, 0.0, 0.12, 0.14, 0.175, 0.215, 0.24]);
  const U = niveau(detail, [0, 0.07, 0.3, 0.7, 0.93, 1], [0, 0.045, 0.11, 0.3, 0.5, 0.7, 0.89, 0.955, 1], [0, 0.04, 0.1, 0.16, 0.19, 0.29, 0.4, 0.5, 0.6, 0.71, 0.81, 0.84, 0.9, 0.96, 1]), n = U.length - 1, m = Z.length - 1;
  b.grille(m, n, (i, j) => surfaceCorps(Z[i], -A + 2 * A * U[j], 0.017 + 0.006 * Math.abs(2 * U[j] - 1) ** 4), (i, j) => {
    const k = Math.min(j, n - 1 - j, i, m - 1 - i);
    if (k === 0) return '#7d5f30'; // galon de laine safran
    if (!detail) return tapis;
    if (k === 1) return '#a09580';
    return fin && k === 3 ? '#2f4c5c' : tapis;
  }, peser, { ferme: false, nuancer: (i, j, p, k) => eclat(k, 1 - 0.18 * adoucir(0.25, 0, Math.min(U[j], 1 - U[j]))) });
  if (fin) for (const s of [1, -1]) for (let i = 0; i < 9; i++) {
    // Glands de laine au bas du tapis
    const z = -0.385 + (i * 0.61) / 8, p = surfaceCorps(z, s * A, 0.022);
    b.meche([[p[0], p[1] + 0.006, z, 0.006], [p[0] * 1.02, p[1] - 0.03, z, 0.0135], [p[0] * 1.025, p[1] - 0.066, z, 0.009]], { n: 4, sub: 1, couleur: i % 2 ? '#7d5f30' : tapis, os: poidsCorps(0, 0, z) });
  }
  selle(b, cuir, or, fond, detail);
  for (const s of [1, -1]) {
    // Quartiers, étrivières et larges étriers barbes
    const q = niveau(detail, 1, 3, 5);
    b.grille(q, q, (i, j) => { const u = i / q, v = j / q; return surfaceCorps(-0.13 + 0.3 * v + (0.5 - v) * 0.1 * u, s * (0.62 + 1.24 * u - 0.12 * (2 * v - 1) ** 2 * u), 0.034); }, (i) => (i === q - 1 && detail ? or : cuir), peser, { ferme: false, nuancer: (i, j, p, k) => eclat(k, 0.85 + 0.25 * Math.sin((Math.PI * j) / q)) });
    b.ruban([[s * 0.262, 1.32, 0.02, 0, 0.014], [s * 0.306, 1.08, 0.035, 0, 0.012], [s * 0.32, 0.895, 0.075, 0, 0.012]], cuir, 'tronc', { sub: niveau(detail, 1, 1, 3) });
    etrier(b, s, detail);
  }
  // Sangle, collier de poitrail à pompons
  const ns = niveau(detail, 5, 8, 14), nc = niveau(detail, 4, 8, 18);
  const large = niveau(detail, 1, 1, 4);
  b.grille(large, ns, (i, j) => surfaceCorps(0.055 + (0.075 * i) / large, 1.6 + (3.08 * j) / ns, large > 1 && (i === 0 || i === large) ? 0.004 : 0.012), cuir, 'tronc', { ferme: false, nuancer: (i, j, p, k) => eclat(k, i % large ? 1.1 : 0.7) });
  const collier = (a, e = 0) => [Math.sin(a) * (0.232 + e - 0.012 * Math.cos(a)), 1.2 - 0.13 * Math.cos(a), 0.27 + 0.415 * Math.max(0, Math.cos(a)) ** 0.8 + e];
  b.grille(nc, 2, (i, j) => { const p = collier(-1.55 + (3.1 * i) / nc, j === 1 ? 0.007 : 0); p[1] += (j - 1) * 0.02; return degager(p, j === 1 ? 0.012 : 0.004); }, cuir, 'poitrail', { ferme: false });
  if (detail) for (let k = -2; k <= 2; k += fin ? 1 : 2) { const p = degager(collier(k * 0.42, 0.004), 0.016); gland(b, p, [p[0] * 1.02, p[1] - 0.085, p[2] + 0.004], 0.021, k % 2 ? '#7d5f30' : '#6b2f26', 'poitrail', detail); }
  bride(b, cuir, or, detail);
}

/** Gland de laine : attache fine, houppe ronde qui s'évase. */
function gland(b, a, z, r, couleur, os, detail) {
  const p = (t) => [0, 1, 2].map((k) => a[k] + (z[k] - a[k]) * t);
  b.meche([[...p(0), r * 0.35], [...p(0.3), r * 0.6], [...p(0.7), r], [...p(1), r * 0.8]], { n: niveau(detail, 3, 4, 7), sub: 1, couleur, os });
}

/** Selle : siège creux, pommeau dressé, haut troussequin enveloppant. */
function selle(b, cuir, or, fond, detail) {
  // z, demi-largeur, hauteur
  const S = [[-0.335, 0.105, 1.575], [-0.31, 0.13, 1.556], [-0.27, 0.153, 1.52], [-0.2, 0.174, 1.468], [-0.1, 0.171, 1.432], [0.02, 0.155, 1.428], [0.1, 0.125, 1.455], [0.15, 0.093, 1.545], [0.178, 0.07, 1.588], [0.195, 0.052, 1.6]];
  const n = niveau(detail, 5, 7, 15), m = niveau(detail, 4, 4, 10), clair = nuance(cuir, '#6b4530', 0.45), Z = (i) => -0.335 + 0.53 * (i / n);
  const point = (i, j, e) => {
    const z = Z(i), w = courbeDouce(S, z, 1) + e, y = courbeDouce(S, z, 2), u = -1 + (2 * j) / m;
    return [u * w, y - Math.abs(u) ** 2.2 * 0.1 - e, z + 0.075 * u * u * adoucir(-0.2, -0.32, z) - 0.03 * u * u * adoucir(0.13, 0.18, z)];
  };
  b.grille(n, m, (i, j) => point(i, j, 0), (i, j) => (i === 0 || i === n - 1 || j === 0 || j === m - 1 ? or : cuir), 'tronc', { ferme: false, nuancer: (i, j, p, k) => { if (i > 1 && i < n - 1 && j > 0 && j < m) virer(k, clair, 0.8 * bosse((Z(i) + 0.06) ** 2, 0.12)); } });
  // Dessous et bourrelets : la selle prend de l'épaisseur jusqu'au tapis.
  b.grille(n, 4, (i, j) => { const p = point(i, (j * m) / 4, 0.006), u = -1 + j / 2, sol = surfaceCorps(p[2], u * 0.72, 0.018); return [p[0] + u * 0.004, Math.min(sol[1], p[1] - 0.012), p[2]]; }, fond, 'tronc', { ferme: false });
  if (detail) for (const u of [0, 1]) b.meche(Array.from({ length: 7 }, (_, j) => [...point(u ? n : 0, (j / 6) * m, 0), 0.009]), { n: niveau(detail, 3, 3, 6), sub: niveau(detail, 1, 1, 2), couleur: or, os: 'tronc' });
}

/** Étrier barbe : large semelle et deux joues découpées en courbe. */
function etrier(b, s, detail) {
  const n = niveau(detail, 3, 6, 12), x = s * 0.32;
  b.grille(n, niveau(detail, 1, 1, 2), (i, j) => {
    // Une seule feuille de métal pliée en U : joue, semelle, joue.
    const a = -1 + (2 * i) / n, m = niveau(detail, 1, 1, 2), v = -1 + (2 * j) / m, h = Math.max(0, Math.abs(a) - 0.45) / 0.55, f = 1 - 0.62 * h ** 1.5;
    return [x + Math.sign(a) * Math.min(1, Math.abs(a) / 0.5) ** 0.7 * 0.05 * (1 - 0.25 * h), 0.813 + 0.105 * h ** 1.15 + 0.006 * Math.min(1, Math.abs(a) / 0.45) ** 4, 0.09 + v * 0.084 * f];
  }, FER, 'tronc', { ferme: false, pli: 100, nuancer: (i, j, p, k) => eclat(k, 0.8 + 0.3 * adoucir(0.815, 0.915, p[1])) });
}

/** Bride : têtière, frontal, muserolle, montants cousus, boucles, pompons, et rênes qui pendent en courbe. */
function bride(b, cuir, or, detail) {
  const fin = detail > 1, fil = nuance(cuir, '#b89a6a', 0.45), n = niveau(detail, 3, 3, 5);
  const cercle = (l, coul, large) => {
    const m = fin ? 4 : 1, t = niveau(detail, 6, 9, 24);
    b.grille(m, t, (i, j) => { const a = (j / t) * TAU, c = Math.cos(a); return surfaceTete(l + (i / m - 0.5) * large, a, (fin && (i === 0 || i === m) ? 0.002 : 0.0065) + (l > 0.3 && c < 0 ? 0.024 * c * c : 0)); }, coul, 'tete', { nuancer: (i, j, p, k) => { if (fin && (i === 1 || i === 3)) virer(k, fil, j % 2 ? 0.5 : 0.1); } });
  };
  cercle(0.075, '#6b2f26', 0.024); cercle(0.36, cuir, 0.026);
  for (const s of [1, -1]) {
    b.meche((fin ? [0.075, 0.14, 0.2, 0.26, 0.31, 0.36, 0.415] : [0.08, 0.2, 0.36]).map((l) => [...surfaceTete(l, s * (1.72 - 0.25 * bosse((l - 0.2) ** 2, 0.1)), 0.005), fin ? 0.0095 : 0.007]), { n, sub: niveau(detail, 1, 1, 2), couleur: cuir, os: 'tete', aplat: 0.4, ref: [s, 0, 0], nuancer: fin ? (u, a, p, k) => eclat(k, 0.85 + 0.3 * Math.abs(Math.sin(a))) : null });
    if (detail) { const p = surfaceTete(0.1, s * 1.75, 0.012); gland(b, p, [p[0] + s * 0.012, p[1] - 0.115, p[2] - 0.005], 0.018, '#6b2f26', 'tete', detail); }
    const mors = surfaceTete(0.425, s * 1.95, 0.007); if (fin) { b.rouleau(mors, 0.004, 0.02, 0.0042, or, 'tete', { n: 14, m: 5, iz: Math.PI / 2, bosse: 0 }); b.boule(surfaceTete(0.36, s * 1.72, 0.011), 0.004, 0.011, 0.011, or, 'tete', 8, 4); } else b.boule(mors, 0.008, 0.016, 0.016, or, 'tete', niveau(detail, 3, 5, 8), niveau(detail, 2, 3, 5));
    // Rênes : du mors à la main, elles passent au large de l'encolure et ploient sous leur poids
    const R = fin ? [[0.085, 1.4, 1.0], [0.125, 1.385, 0.8], [0.14, 1.415, 0.6], [0.11, 1.49, 0.41]] : [[0.13, 1.4, 0.66]], N = R.length + 1;
    const pts = [mors, ...R.map(([x, y, z]) => degager([s * x, y, z], 0.014, true)), [s * 0.03, 1.56, 0.24]];
    b.meche(pts.map((p, i) => { const t = i / N; return [...p, 0.0072, i === 0 ? 'tete' : i === N ? 'renes' : ['tete', (1 - t) ** 1.5, 'cou1', 1 - t ** 2 - (1 - t) ** 1.5 > 0 ? 1 - t ** 2 - (1 - t) ** 1.5 : 0.01, 'renes', t ** 2]]; }), { n, sub: niveau(detail, 1, 1, 4), couleur: cuir, aplat: 0.55, ref: [s, 0, 0] });
  }
}

/** Bât d'âne et deux couffins chargés. */
export function bat(b, r, detail) {
  b.matiere = MATIERES.laine;
  const paille = '#c79a58', f = '#8f6534', m = niveau(detail, 4, 10, 22), L = niveau(detail, 2, 4, 6);
  const raies = ['#94866a', '#63432f', '#63432f', '#4a302b', '#63432f'];
  b.grille(L, m, (i, j) => surfaceCorps(-0.34 + (i * 0.5) / L, -1.35 + (2.7 * j) / m, 0.025), (i, j) => raies[Math.min(j, m - 1 - j) % 5], peser, { ferme: false });
  const fruits = ['#8a5a2a', '#555a3a', '#86692f', '#4a302b'], nb = niveau(detail, 3, 6, 9);
  for (const s of [1, -1]) {
    // Couffin tressé : la vannerie se lit dans un fin jeu d'ombre.
    b.fuseau([{ c: [s * 0.36, 0.84, -0.08], rx: 0.07, av: 0.14 }, { c: [s * 0.375, 0.9, -0.08], rx: 0.115, av: 0.195 }, { c: [s * 0.39, 1.06, -0.08], rx: 0.142, av: 0.222 }, { c: [s * 0.4, 1.24, -0.08], rx: 0.152, av: 0.236 }], { n: niveau(detail, 7, 12, 22), sub: niveau(detail, 1, 1, 3), couleur: paille, os: 'tronc', haut: false, bas: true, nuancer: (q, a, p, k) => virer(k, f, 0.35 + 0.3 * Math.sin(p[1] * 95) * Math.cos(a * 13)) });
    if (detail) b.rouleau([s * 0.4, 1.24, -0.08], 0.15, 0.234, 0.014, f, 'tronc', { n: niveau(detail, 7, 12, 22), m: niveau(detail, 3, 3, 5) });
    for (let i = 0; i < nb; i++) {
      const a = i * 2.4, q = Math.sqrt((i + 0.5) / nb), y = r() * 0.02;
      b.boule([s * 0.4 + Math.sin(a) * q * 0.105, 1.262 - q * 0.035 + y, -0.08 + Math.cos(a) * q * 0.185], 0.052, 0.048, 0.052, fruits[(i + (s > 0 ? 1 : 0)) % 4], 'tronc', niveau(detail, 4, 5, 8), niveau(detail, 3, 3, 5));
    }
  }
  b.tige([-0.3, 1.27, -0.08], [0.3, 1.27, -0.08], 0.018, 0.018, f, 'tronc', niveau(detail, 4, 5, 10));
}
