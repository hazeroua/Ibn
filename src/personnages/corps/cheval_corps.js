// Modelé des équidés (cheval barbe, âne, mule) : la peau posée sur la chair (cheval_chair.js), la robe, la tête, les sabots.
// Les crins sont dans cheval_crins.js, le harnachement et le bât dans harnais.js.
import { Batisseur, MATIERES, eclat, niveau, nuance, teinte, virer } from './batisseur.js';
import { planOs, MEMBRES } from './quadrupede.js';
import { TAU, adoucir, bosse, courbeDouce, hasard } from './maths.js';
import { MORCEAUX, TETE, TRONC, bruit, hautTete, longCou, longTete, muscle, pente, peser, poser, surMorceau, surTete } from './cheval_chair.js';
import { crinsPleins, crinsMeches } from './cheval_crins.js';
import { bat, harnais } from './harnais.js';

export { TETE, surTete };
export const INCL = -0.6435;

/** Mesures du cheval barbe : 1,50 m au garrot, dos court, encolure rouée. */
export const MESURES = {
  hanche: [0, 1.22, -0.5], epaule: [0, 1.18, 0.4], dos: [1.2, -0.05], selle: [1.435, 0],
  cou: [[1.22, 0.54], [1.54, 0.8]], tete: [1.775, 0.93], machoire: [1.62, 1.0], oreille: [0.043, 1.8, 0.905], oeil: [0.08, 1.672, 1.03],
  queue: [[1.29, -0.71], [1.08, -0.83], [0.78, -0.88]], couche: 0.42,
  ant: { x: 0.145, y: [0.93, 0.5, 0.175, 0.075], z: [0.38, 0.42, 0.41, 0.47] },
  post: { x: 0.14, y: [1.12, 0.83, 0.56, 0.18, 0.075], z: [-0.5, -0.33, -0.67, -0.62, -0.555] },
  extras: [['crin1', 'cou1', 0, 1.45, 0.62], ['crin2', 'cou2', 0, 1.72, 0.83], ['toupet', 'tete', 0, 1.8, 0.95], ['renes', 'tronc', 0, 1.56, 0.24]],
};

export const poidsCorps = (x, y, z) => {
  if (z < -0.42) return 'bassin';
  if (z < -0.12) { const t = (z + 0.42) / 0.3; return ['bassin', 1 - t, 'tronc', t]; }
  if (z < 0.12) return 'tronc';
  if (z < 0.36) { const t = (z - 0.12) / 0.24; return ['tronc', 1 - t, 'poitrail', t]; }
  return 'poitrail';
};
const PROFIL = TRONC.map(([y, z, , rx, h, b]) => [z, y, rx, h, b]);
/** Point de la surface du corps, sans les membres, à l'abscisse z et à l'angle a (0 = dos), écarté de e. */
export const surfaceCorps = (z, a, e = 0) => {
  const c = Math.cos(a), p = [Math.sin(a) * courbeDouce(PROFIL, z, 2), courbeDouce(PROFIL, z, 1) + c * courbeDouce(PROFIL, z, c > 0 ? 3 : 4), z];
  return poser(p, e, 0.09, true);
};
/** Point de la peau de la tête à la longueur l et à l'angle a (0 = chanfrein), écarté de e. */
export const surfaceTete = (l, a, e = 0) => {
  const c = Math.cos(a);
  return poser(surTete(l, c * courbeDouce(TETE, l, c > 0 ? 2 : 3), Math.sin(a) * courbeDouce(TETE, l, 1)), e, 0.04);
};

/** Pose une maille sur la chair le long d'un morceau. anneaux : [place, resserrement, avancée] ; n : côtés ; s : 1 à gauche, -1 à droite ; tout : garde les faces cachées (de loin, peu de côtés : les raccords s'ouvriraient). */
function peau(b, T, anneaux, n, robe, { s = 1, fin = false, debut = false, tout = false } = {}) {
  const p = [], no = [], c = [], si = [], sw = [], v = [], index = [], q = [0, 0, 0], haut = T.length - 1;
  const sommet = (P) => {
    poser(P, 0, 0.075); const g = pente(P[0], P[1], P[2]), os = peser(P[0], P[1], P[2]); let w = 0;
    p.push(P[0], P[1], P[2]); no.push(g[0], g[1], g[2]); v.push(g[3]); const k = robe(P[0], P[1], P[2], g[0], g[1], g[2]); c.push(k[0], k[1], k[2]);
    for (let i = 1; i < os.length; i += 2) w += os[i];
    for (let i = 0; i < 4; i++) { si.push(os[2 * i] ? b.rang.get(os[2 * i]) : 0); sw.push(os[2 * i] ? os[2 * i + 1] / w : 0); }
  };
  const axe = (u, d) => { const x = surMorceau(T, Math.max(0, u - 0.3), 0, s, 0), y = surMorceau(T, Math.min(haut, u + 0.3), 0, s, 0), l = Math.hypot(y[1] - x[1], y[2] - x[2]); q[1] = ((y[1] - x[1]) / l) * d; q[2] = ((y[2] - x[2]) / l) * d; };
  for (const [u, k = 1, d = 0] of anneaux) { axe(u, d); for (let j = 0; j < n; j++) { const P = surMorceau(T, u, (j / n) * TAU, s, k); P[1] += q[1]; P[2] += q[2]; sommet(P); } }
  const face = (a, d, e) => {
    if (!tout && v[a] < -0.012 && v[d] < -0.012 && v[e] < -0.012) return; // tout entière sous la peau d'un autre morceau
    const A = 3 * a, D = 3 * d, F = 3 * e, x1 = p[D] - p[A], y1 = p[D + 1] - p[A + 1], z1 = p[D + 2] - p[A + 2], x2 = p[F] - p[A], y2 = p[F + 1] - p[A + 1], z2 = p[F + 2] - p[A + 2];
    const X = y1 * z2 - z1 * y2, Y = z1 * x2 - x1 * z2, Z = x1 * y2 - y1 * x2; if (X * X + Y * Y + Z * Z < 1e-14) return;
    if (X * (no[A] + no[D] + no[F]) + Y * (no[A + 1] + no[D + 1] + no[F + 1]) + Z * (no[A + 2] + no[D + 2] + no[F + 2]) > 0) index.push(a, d, e); else index.push(a, e, d);
  };
  const m = anneaux.length;
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, d = i * n + ((j + 1) % n), e = a + n, f = d + n; face(a, d, f); face(a, f, e); }
  for (const [oui, i, sens] of [[debut, 0, -1], [fin, m - 1, 1]]) if (oui) {
    const [u, , d = 0] = anneaux[i], P = surMorceau(T, u, 0, s, 0); axe(u, d + sens * 0.015); P[1] += q[1]; P[2] += q[2]; sommet(P); const k = p.length / 3 - 1; for (let j = 0; j < n; j++) face(k, i * n + j, i * n + ((j + 1) % n));
  }
  const N = p.length / 3; b.brut({ n: N, p, no, c, si, sw, m: new Float32Array(N).fill(MATIERES.poil), index });
}

/** Robe : teinte d'un point de la peau d'après sa place, le muscle qu'il couvre et son orientation. */
function peindre(c, o, graine) {
  const fonce = nuance(c.robe, '#120b0a', 0.42), clair = c.robeClaire || nuance(c.robe, '#c98a4c', 0.25), nez = c.nez || '#2a1c1a', feu = nuance(c.robe, '#8a4e26', 0.3), poussiere = nuance(c.robe, '#a08660', 0.75), blanc = '#b9ae98', k = [0, 0, 0], g = graine * 3.7;
  return (x, y, z, nx, ny) => {
    const t = teinte(c.robe), m = muscle(x, y, z), b1 = bruit(x * 6 + g, y * 6, z * 6), b2 = bruit(x * 22, y * 22 + g, z * 22), ax = Math.abs(x);
    k[0] = t[0]; k[1] = t[1]; k[2] = t[2];
    // Dos brûlé, flancs plus chauds, ventre et plis plus clairs
    virer(k, fonce, 0.5 * adoucir(0.55, 1, ny) * adoucir(1.2, 1.4, y)); virer(k, feu, 0.4 * b1 * adoucir(0.6, -0.2, ny)); virer(k, clair, 0.75 * adoucir(-0.25, -0.9, ny) + 0.35 * adoucir(0.35, 0.8, b1) * adoucir(0.5, 0.0, Math.abs(ny)));
    if (c.pommele && y > 0.7) { const p = Math.sin(x * 60 + 3 * b1 + z * 22) * Math.sin(y * 62 + 4 * b2) * Math.sin(z * 58 + 3 * b1 + 1); virer(k, clair, 0.8 * adoucir(-0.05, 0.4, p)); virer(k, c.membres, 0.35 * adoucir(0.05, -0.35, p)); }
    if (o.ane) virer(k, fonce, Math.min(1, 0.75 * bosse(x * x, 0.02) * adoucir(1.2, 1.35, y) + 0.6 * bosse((z - 0.32) ** 2, 0.022) * adoucir(1.12, 1.25, y))); // croix de Saint-André
    const tete = longTete(y, z), h = hautTete(y, z), q = z > 0.72 && y > 1.2 ? adoucir(0.02, 0.1, tete) * adoucir(0.2, 0.14, Math.abs(h)) : 0;
    if (q > 0) {
      virer(k, fonce, 0.45 * q * bosse((tete - 0.3) ** 2, 0.09) * bosse((h - 0.06) ** 2, 0.05)); virer(k, nez, q * adoucir(0.33, 0.47, tete + 0.03 * (b2 - 0.5)));
      virer(k, nez, 0.85 * q * bosse((tete - 0.155) ** 2 + (h - 0.02) ** 2, 0.032) * adoucir(0.05, 0.07, ax)); // peau nue autour de l'œil
      eclat(k, 1 - 0.55 * q * bosse((tete - 0.497) ** 2 + (h - 0.018) ** 2, 0.013) * adoucir(0.03, 0.045, ax));
    } else if (y < 0.86) {
      // Extrémités foncées : le noir monte en langues irrégulières, sans trait
      const av = z > -0.1, bord = (b1 - 0.5) * 0.16 + (b2 - 0.5) * 0.05, monte = adoucir(av ? 0.7 : 0.76, av ? 0.44 : 0.5, y + bord), n = (av ? 'A' : 'P') + (x > 0 ? 'G' : 'D'); virer(k, c.membres, 0.93 * monte);
      if (c.balzanes?.includes(n)) { const lim = (av ? 0.2 : 0.3) + 0.05 * Math.sin(Math.atan2(x - (x > 0 ? 0.14 : -0.14), z + (av ? -0.41 : 0.63)) * 2 + graine) + 0.035 * (b2 - 0.5); virer(k, blanc, 0.94 * adoucir(lim + 0.016, lim - 0.016, y)); }
      virer(k, poussiere, (0.12 + 0.3 * b1) * adoucir(0.42, 0.06, y));
    }
    // Sueur séchée sous la sangle et au creux de l'encolure
    virer(k, fonce, 0.4 * bosse((z - 0.15) ** 2, 0.09) * adoucir(1.0, 0.85, y) * (0.5 + b2)); if (z > 0.45 && y > 1.2) virer(k, fonce, 0.3 * bosse((longCou(y, z) - 0.25) ** 2, 0.16) * b1);
    eclat(k, (1 + 9 * Math.max(-0.03, Math.min(0.025, m))) * (0.9 + 0.2 * b2)); eclat(k, 1 - 0.28 * adoucir(0.13, 0.03, ax) * adoucir(1.0, 0.8, y) * adoucir(0.5, 0.8, y)); // creux entre les cuisses
    return k;
  };
}

const suite = (n, pas) => Array.from({ length: Math.round(n * pas) + 1 }, (_, i) => [Math.min(n, i / pas)]);
const places = (l) => l.map((u) => [u]);
/**
 * @param {object} c couleurs { robe, robeClaire, crins, membres, nez, liste, balzanes, pommele, harnais, tapis, or }
 * @param {{ harnache?: boolean, ane?: boolean, bat?: boolean }} o
 * @param {0|1|2} detail
 */
export function modelerEquide(c, o = {}, graine = 1, detail = 2) {
  const b = new Batisseur(planOs(MESURES).map((l) => l[0])), r = hasard(graine), robe = peindre(c, o, graine), N = (a, m, p) => niveau(detail, a, m, p), L = places, M = MORCEAUX, loin = detail < 2;
  b.matiere = MATIERES.poil; b.parCouleur = { '#1a0f0c': MATIERES.oeil, '#2c211d': MATIERES.cuir, '#7d6a52': MATIERES.cuir };
  peau(b, M.tronc, [...N([[0, 0.7, -0.03]], [[0, 0.75, -0.03]], [[0, 0.6, -0.045], [0, 0.88, -0.02]]), ...N(L([1, 2.6, 5, 7.8, 10.3]), L([0.6, 1.5, 2.5, 3.6, 5, 6.4, 7.7, 9, 10.5]), suite(11, 3.4)), ...N([], [], [[11, 0.6, 0.03]])], N(7, 12, 34), robe, { debut: true, fin: true, tout: loin });
  peau(b, M.cou, N(L([0.8, 2, 3.4, 5]), L([0.6, 1.4, 2.3, 3.2, 4.2, 5.6]), suite(6, 3.8)), N(5, 8, 26), robe, { tout: loin });
  peau(b, M.tete, [...N(L([0.4, 3, 6, 9.4]), L([0.3, 1.6, 2.8, 4, 5.2, 6.6, 8.4, 9.6]), suite(10, 3.6)), ...N([], [], [[10, 0.7, 0.008]])], N(6, 8, 28), robe, { debut: true, fin: true });
  for (const n of MEMBRES) {
    const av = n[0] === 'A', s = n[1] === 'G' ? 1 : -1;
    const A = av ? N(L([2, 4, 6.7, 10, 12.3, 15]), L([1.2, 2.4, 3.6, 5, 6.6, 8.4, 10.6, 12.1, 13.6, 15]), suite(15, 2.8)) : N(L([0.5, 2.6, 5.4, 7.2, 10, 12.3, 15]), L([0.7, 2, 3.1, 4.2, 5.4, 6.8, 8.2, 10.4, 12.1, 13.6, 15]), suite(15, 2.8));
    peau(b, av ? M.ant : M.post, A, N(4, 6, 16), robe, { s, tout: loin }); sabot(b, n, s, c, detail);
  }
  visage(b, c, o, detail);
  crinsPleins(b, c, r, o, detail);
  if (o.harnache) harnais(b, c, detail);
  if (o.bat) bat(b, r, detail);
  const g = b.geometrie(); if (o.ane) alourdir(g, o.mule ? 0.45 : 1);
  if (detail > 1) { g.userData.crins = crinsMeches(b.rang, c, r, o); g.userData.triangles += g.userData.crins.index.count / 3; }
  return g;
}

/** L'âne n'a pas la ligne du barbe : ventre rond et bas, museau large. k : 1 pour l'âne, moins pour la mule. */
function alourdir(g, k) {
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), v = k * adoucir(-0.5, -0.12, z) * adoucir(0.4, 0.12, z) * adoucir(0.6, 0.75, y), l = z > 0.72 && y > 1.2 ? longTete(y, z) : 0, m = k * adoucir(0.26, 0.42, l);
    P.setXYZ(i, x * (1 + 0.14 * v * adoucir(1.35, 1.1, y) + 0.24 * m), y - 0.11 * v * adoucir(1.25, 0.85, y), z);
  }
}

/** Sabot évasé : couronne, paroi rayée, pince usée. */
function sabot(b, n, s, c, detail) {
  const av = n[0] === 'A', x = s * (av ? 0.145 : 0.14), z = av ? 0.468 : -0.56, corne = c.balzanes?.includes(n) ? '#7d6a52' : '#2c211d', k = av ? 1 : 0.95;
  const R = [[0.088, -0.003, 0.037, 0.038, 0.035], [0.076, 0, 0.0415, 0.043, 0.038], [0.064, 0.004, 0.0425, 0.046, 0.039], [0.01, 0.014, 0.053, 0.062, 0.046], [0, 0.013, 0.051, 0.058, 0.045]];
  b.fuseau((detail > 1 ? R : [R[0], [0, 0.013, 0.052, 0.061, 0.046]]).map(([y, dz, rx, a, ar]) => ({ c: [x, y, z + dz], rx: rx * k, av: a, ar })), {
    n: niveau(detail, 4, 6, 16), bas: false, haut: true, couleur: corne, os: 'sabot' + n,
    nuancer: (q, a, p, l) => { eclat(l, 0.85 + 0.25 * Math.sin(a * 13 + p[1] * 30) * Math.sin(p[1] * 160 + n.charCodeAt(1)) + 0.3 * bosse((p[1] - 0.076) ** 2, 0.008)); virer(l, '#8f7a58', 0.45 * adoucir(0.05, 0, p[1])); },
  });
}

/** Ganache mobile, yeux, paupières, naseaux, oreilles, tache du chanfrein. */
function visage(b, c, o, detail) {
  const nez = c.nez || '#2a1c1a', fonce = nuance(c.robe, '#120b0a', 0.42), N = (a, m, p) => niveau(detail, a, m, p);
  if (detail) b.fuseau([[0.3, 0.034, 0.03, 0.03, -0.068], [0.38, 0.034, 0.03, 0.029, -0.053], [0.445, 0.034, 0.028, 0.028, -0.046], [0.49, 0.031, 0.022, 0.027, -0.045], [0.52, 0.021, 0.013, 0.017, -0.04]].slice(detail > 1 ? 0 : 1).map(([l, rx, av, ar, v]) => ({ c: surTete(l, v), rx, av, ar, incl: INCL })), { n: N(5, 6, 14), sub: N(1, 1, 3), couleur: nez, os: 'machoire', haut: 'rond', nuancer: (q, a, p, k) => virer(k, c.robe, 0.6 * adoucir(0.42, 0.34, longTete(p[1], p[2]))) });
  for (const s of [1, -1]) {
    const oe = poser(surTete(0.156, 0.022, s * 0.085), -0.0075, 0.05), nb = N(3, 4, 10), nl = N(1, 1, 4);
    b.boule(oe, 0.0165, 0.0205, 0.0235, '#1a0f0c', 'tete', N(4, 6, 14), N(3, 4, 9));
    if (detail > 1) b.boule([oe[0] + s * 0.0145, oe[1] + 0.0075, oe[2] + 0.008], 0.0018, 0.0028, 0.0028, '#d8d0c4', 'tete', 6, 4);
    // Paupière du haut, lourde et plissée, puis celle du bas
    const lid = (q0, q1, e, os, haut) => b.grille(nl, nb, (i, j) => { const u = -1 + (2 * j) / nb, q = q0 + (i / nl) * (q1 - q0), w = Math.sqrt(1 - u * u * 0.9); return [oe[0] + s * (0.0175 + e) * Math.max(0.12, Math.cos(q)) * (0.35 + 0.65 * w), oe[1] + (0.0225 + e) * Math.sin(q) * w - 0.0035 * u, oe[2] + u * (0.0275 + e)]; }, nuance(nez, c.robe, 0.35), os, { ferme: false, nuancer: (i, j, p, k) => eclat(k, haut && i === 1 ? 0.7 : 1.05) });
    if (detail) lid(0.42, 1.45, 0.002, 'paupieres', true);
    if (detail > 1) { lid(-0.62, -1.4, 0.0015, 'tete', false); b.boule(poser(surTete(0.496, 0.017, s * 0.06), -0.004, 0.05), 0.005, 0.011, 0.009, '#0c0707', 'tete', 8, 5); }
    // Oreille en feuille roulée, creux clair vers l'avant
    const lo = o.mule ? 0.22 : o.ane ? 0.26 : 0.145, e0 = MESURES.oreille, w = o.mule ? 0.042 : o.ane ? 0.052 : 0.028, creux = nuance(c.robe, o.ane ? '#dccbb0' : '#c79a76', o.ane ? 0.75 : 0.3), P = (d, t, z, rx, av) => ({ c: [s * (e0[0] + d + (o.ane ? 0.03 * Math.max(0, t) : 0)), e0[1] + lo * t, e0[2] + z], rx: w * rx, av: w * av });
    b.fuseau(detail > 1 ? [P(-0.004, -0.2, -0.004, 0.72, 0.62), P(0.001, 0.05, 0, 0.8, 0.62), P(0.008, 0.3, -0.005, 1.0, 0.6), P(0.012, 0.55, -0.005, 0.92, 0.48), P(0.009, 0.8, 0.004, 0.55, 0.32), P(0.004, 0.95, 0.012, 0.2, 0.15), P(0.002, 1, 0.015, 0.05, 0.05)] : [P(0, -0.18, 0, 0.62, 0.55), P(0.009, 0.4, -0.004, 0.98, 0.52), P(0.007, 0.85, 0.006, 0.4, 0.26), P(0.004, 1, 0.013, 0.07, 0.07)], {
      n: N(3, 5, 16), sub: N(1, 1, 2), couleur: c.robe, os: s > 0 ? 'oreilleG' : 'oreilleD', bas: false, forme: (a) => 1 - (detail > 1 ? 0.95 : 0.55) * bosse((Math.cos(a) - 1) ** 2, 0.22),
      nuancer: (q, a, p, k) => { virer(k, creux, 0.8 * adoucir(0.6, 0.92, Math.cos(a))); eclat(k, 1 - 0.6 * adoucir(0.86, 1, Math.cos(a)) * adoucir(e0[1] + lo * 0.7, e0[1] + lo * 0.2, p[1])); if (o.ane) virer(k, fonce, 0.85 * bosse((Math.cos(a) - 0.5) ** 2, 0.16)); virer(k, fonce, 0.75 * adoucir(e0[1] + lo * 0.6, e0[1] + lo, p[1])); },
    });
  }
  if (c.liste) liste(b, c, detail);
  if (detail > 1 && !o.ane) for (const [z, a, l, d] of [[-0.6, 1.0, 0.05, 0.6], [0.42, 1.25, 0.035, -0.4], [-0.52, 0.85, 0.028, 0.2]]) { // petites cicatrices : le poil a repoussé clair
    b.grille(5, 2, (i, j) => { const t = i / 5 - 0.5, w = 0.003 * Math.cos(t * 2.8) * (j - 1); return surfaceCorps(z + l * t * Math.cos(d) + w * Math.sin(d), a + (l * t * Math.sin(d) - w * Math.cos(d)) * 4, 0.0012); }, nuance(c.robe, '#b5a48c', 0.4), (i, j, p) => peser(p[0], p[1], p[2]), { ferme: false });
  }
}

/** Tache blanche du chanfrein : à fleur de poil, son bord irrégulier se perd dans la robe. */
function liste(b, c, detail) {
  // Longueur, écart, demi-largeur. Barq : une étoile qui file de travers, comme un éclair, et s'éteint sur le nez.
  const Z = c.liste === 'eclair' ? [[0.04, 0.006, 0.006], [0.075, -0.003, 0.022], [0.11, -0.012, 0.026], [0.145, -0.008, 0.024], [0.175, 0.008, 0.02], [0.215, 0.006, 0.015], [0.25, -0.006, 0.013], [0.3, -0.002, 0.01], [0.37, 0.003, 0.003]] : [[0.05, 0, 0.004], [0.09, 0.002, 0.017], [0.13, 0.001, 0.014], [0.22, -0.002, 0.01], [0.34, 0.001, 0.009], [0.44, 0, 0.003]];
  const n = niveau(detail, 4, 6, 34), m = niveau(detail, 1, 2, 10), l0 = Z[0][0], l1 = Z[Z.length - 1][0];
  b.grille(n, m, (i, j) => {
    const l = l0 + ((l1 - l0) * i) / n, u = (2 * j) / m - 1, x = courbeDouce(Z, l, 1), w = courbeDouce(Z, l, 2) * (detail > 1 ? 1.3 : 1); // la frange déborde, fondue
    return poser(surTete(l, 0.068, x + u * w), 0.0014, 0.05);
  }, '#b9ae9a', 'tete', { ferme: false, nuancer: (i, j, p, k) => {
    if (detail < 2) return; const u = Math.abs((2 * j) / m - 1), v = Math.min(i, n - i) / n; virer(k, c.robe, Math.min(1, adoucir(0.5, 0.98, u + 0.35 * (bruit(p[0] * 160, p[1] * 60, p[2] * 60) - 0.5)) + adoucir(0.1, 0, v)));
  } });
}
