/**
 * Un magot, le singe du Maghreb : pas de queue, un pelage fauve et gris, une face nue et sombre. Assis ; il regarde, se gratte, tend la main,
 * désigne, croque, se cache les yeux. [H] l'animal vit dans les montagnes d'Ifriqiya et du Maghreb ; [P] qu'on en montre à Tunis.
 * Un seul maillage à os, et le pelage de près. Aucune allocation par image.
 */
import { Group, Quaternion, Vector3 } from 'three';
import { Batisseur, MATIERES, habiller, virer } from '../../corps/batisseur.js';
import { TAU, adoucir, suivre } from '../../corps/maths.js';
import { fbm } from '../../../coeur/hasard.js';
import { vetirPelage } from '../../../faune/corps/pelage.js';

const ROBE = '#6d5b40', PEAU = '#5e4239', NOIR = '#130c09', IRIS = '#5e3a12', BRAS = [0.08, 0.318, 0.012], COUDE = [0.118, 0.203, 0.03], MAIN = [0.108, 0.09, 0.105], TETE = [0, 0.425, 0.052], OEIL = [0.0165, 0.437, 0.1035];
const PLAN = [
  ['racine', null, 0, 0.02, -0.04], ['torse', 'racine', 0, 0.12, -0.045], ['tete', 'torse', 0, 0.375, 0.028], ['machoire', 'tete', 0, 0.408, 0.07], ['paupieres', 'tete', 0, OEIL[1], OEIL[2] - 0.006],
  ...[['G', 1], ['D', -1]].flatMap(([c, s]) => [['bras' + c, 'torse', s * BRAS[0], BRAS[1], BRAS[2]], ['avant' + c, 'bras' + c, s * COUDE[0], COUDE[1], COUDE[2]], ['main' + c, 'avant' + c, s * MAIN[0], MAIN[1], MAIN[2]]]),
];
const cloche = (x, y, z, a, b, c, l) => { const n = Math.hypot(a, b, c), d = 1 - (x * a + y * b + z * c) / n; return Math.exp(-d / l); };
/** Tête : une direction donne une distance. Arcade forte, orbites creuses et proches, museau court, joues larges. */
function crane(x, y, z) {
  const ax = Math.abs(x); let r = 1 / Math.sqrt((x / 0.05) ** 2 + (y / 0.05) ** 2 + (z / 0.058) ** 2);
  r += 0.031 * cloche(x, y, z, 0, -0.42, 0.9, 0.085) + 0.008 * cloche(ax, y, z, 0.36, 0.36, 0.86, 0.022) + 0.006 * cloche(x, y, z, 0, 0.36, 0.93, 0.02);
  r -= 0.009 * cloche(ax, y, z, 0.31, 0.16, 0.93, 0.013); r += 0.008 * cloche(ax, y, z, 0.86, -0.3, 0.3, 0.09) + 0.0035 * cloche(x, y, z, 0, -0.12, 0.99, 0.005) - 0.0032 * cloche(ax, y, z, 0.1, -0.7, 0.72, 0.004);
  return r;
}
/** La face nue : un masque étroit, du front au menton. */
const nu = (x, y, z) => z > 0.2 && Math.hypot(x / (y > 0.1 ? 0.6 : 0.56), (y + 0.14) / (y > -0.14 ? 0.56 : 0.72)) < 1;

function modeler(leger = false) {
  const b = new Batisseur(PLAN.map((e) => e[0]));
  if (leger) { // les mêmes formes, avec moitié moins de côtés et d'anneaux
    const m = (v, bas) => Math.max(bas, Math.round(v / 2)), { fuseau, meche, boule, rouleau } = b;
    b.fuseau = (a, o) => fuseau.call(b, a, { ...o, n: m(o.n, 6), sub: m(o.sub ?? 1, 1) }); b.meche = (p, o) => meche.call(b, p, { ...o, n: m(o.n, 4), sub: 1 });
    b.boule = (c, x, y, z, k, os, n = 8, q = 5, nuancer) => boule.call(b, c, x, y, z, k, os, m(n, 6), m(q, 4), nuancer); b.rouleau = (c, x, z, t, k, os, o) => rouleau.call(b, c, x, z, t, k, os, { ...o, n: m(o.n, 8), m: m(o.m, 4) });
  } b.matiere = MATIERES.poil; b.parCouleur = { [PEAU]: MATIERES.cuir, [NOIR]: MATIERES.cuir, [IRIS]: MATIERES.oeil, '#050303': MATIERES.oeil };
  const robe = (p, c, k = 1) => { const n = fbm(p[0] * 26 + 3, p[1] * 30 + p[2] * 22, 3); virer(c, '#2b251e', Math.min(0.85, Math.max(0, 0.3 + n * 1.6)) * k); virer(c, '#9a8259', Math.min(0.6, Math.max(0, 0.05 - n) * 1.6)); };
  // Le tronc : tassé, le dos rond, le ventre clair
  b.fuseau([[0.004, -0.05, 0.07, 0.055, 0.075], [0.035, -0.052, 0.098, 0.075, 0.088], [0.11, -0.05, 0.102, 0.088, 0.088], [0.19, -0.036, 0.092, 0.078, 0.082], [0.265, -0.014, 0.09, 0.064, 0.078], [0.32, 0.004, 0.078, 0.052, 0.066], [0.36, 0.018, 0.052, 0.042, 0.052], [0.395, 0.03, 0.04, 0.036, 0.04]].map(([y, z, rx, av, ar]) => ({ c: [0, y, z], rx, av, ar })), {
    n: 30, sub: 4, couleur: ROBE, bas: 'rond', os: (x, y) => { const k = adoucir(0.06, 0.17, y), t = adoucir(0.35, 0.4, y); return ['racine', 1 - k, 'torse', k * (1 - t) + 0.001, 'tete', t]; },
    nuancer(r, a, p, c) { robe(p, c); virer(c, '#a99a80', 0.75 * adoucir(0.35, 0.9, Math.cos(a)) * adoucir(0.33, 0.25, p[1])); virer(c, '#30261b', 0.35 * adoucir(-0.4, -1, Math.cos(a))); },
  });
  // La tête, sculptée d'un bloc
  const NU = leger ? 20 : 40, NV = leger ? 24 : 48, dir = (i, j) => { const t = -Math.PI / 2 + (Math.PI * i) / NU, a = (j / NV) * TAU; return [Math.cos(t) * Math.sin(a), Math.sin(t), Math.cos(t) * Math.cos(a)]; };
  b.grille(NU, NV, (i, j) => { const d = dir(i, j), r = crane(...d); return d.map((v, k) => TETE[k] + v * r); }, (i, j) => (nu(...dir(i + 0.5, j + 0.5)) ? PEAU : ROBE), 'tete', { pli: 170, nuancer(i, j, p, c) {
    const d = dir(i, j), f = nu(...d); if (!f) { robe(p, c, 0.8); virer(c, '#b39a6c', 0.4 * cloche(Math.abs(d[0]), d[1], d[2], 0.86, -0.25, 0.4, 0.08)); virer(c, '#4a3822', 0.45 * adoucir(0.5, 0.95, d[1])); return; }
    const n = fbm(p[0] * 120, p[1] * 120 + p[2] * 60, 2); virer(c, '#2a1a15', 0.6 * cloche(Math.abs(d[0]), d[1], d[2], 0.31, 0.16, 0.93, 0.02) + Math.max(0, n) * 0.4); virer(c, '#8a6455', 0.5 * cloche(d[0], d[1], d[2], 0, -0.45, 0.9, 0.05)); virer(c, '#3a2820', 0.4 * adoucir(0.38, 0.58, Math.hypot(d[0], d[1] + 0.14)));
  } });
  // La lèvre du bas et le menton suivent la mâchoire
  b.boule([0, 0.3905, 0.112], 0.0205, 0.0088, 0.0225, PEAU, 'machoire', 18, 10, (i, j, p, c) => virer(c, '#7c5a4c', 0.35)); b.boule([0, 0.3965, 0.114], 0.0175, 0.0045, 0.0195, NOIR, ['tete', 0.5, 'machoire', 0.5], 14, 6);
  for (const s of [1, -1]) {
    const c = s > 0 ? 'G' : 'D', o = [s * OEIL[0], OEIL[1], OEIL[2]];
    b.boule(o, 0.0068, 0.0068, 0.0068, IRIS, 'tete', 16, 10); b.boule([o[0], o[1], o[2] + 0.0036], 0.0034, 0.0034, 0.0036, '#050303', 'tete', 12, 8);
    b.boule([o[0], o[1] + 0.0052, o[2] - 0.0005], 0.0088, 0.0036, 0.0082, PEAU, 'paupieres', 14, 8, (i, j, p, k) => virer(k, '#8a6656', 0.35)); b.boule([o[0], o[1] - 0.0066, o[2] - 0.001], 0.0084, 0.0026, 0.0072, PEAU, 'tete', 12, 6);
    b.meche([[s * 0.0042, 0.4205, 0.1335, 0.0016], [s * 0.0068, 0.4175, 0.133, 0.0019], [s * 0.0076, 0.4155, 0.1315, 0.0008]], { n: 5, sub: 2, couleur: NOIR, os: 'tete' });
    // L'oreille : petite, plate, à demi noyée dans le poil
    const e = [s * 0.0485, 0.43, 0.03]; b.boule(e, 0.0052, 0.0135, 0.0105, PEAU, 'tete', 14, 10); b.boule([e[0] + s * 0.0035, e[1], e[2] + 0.003], 0.0032, 0.0078, 0.0056, NOIR, 'tete', 10, 6);
    // La jambe repliée, le genou haut, le pied à plat
    b.meche([[s * 0.052, 0.062, -0.045, 0.05], [s * 0.076, 0.104, 0.02, 0.051], [s * 0.1, 0.148, 0.086, 0.037], [s * 0.104, 0.158, 0.112, 0.029], [s * 0.099, 0.12, 0.122, 0.0265], [s * 0.09, 0.062, 0.116, 0.021], [s * 0.086, 0.026, 0.114, 0.0165]], { n: 16, sub: 4, couleur: ROBE, os: 'racine', bouts: true, nuancer: (t, a, p, k) => { robe(p, k); virer(k, '#a5906a', 0.25 * t); } });
    b.meche([[s * 0.086, 0.02, 0.098, 0.014], [s * 0.088, 0.017, 0.13, 0.0165], [s * 0.093, 0.013, 0.165, 0.0165], [s * 0.095, 0.009, 0.186, 0.012]], { n: 12, sub: 3, couleur: PEAU, os: 'racine', aplat: 0.62, bouts: true });
    for (let i = 0; i < 5; i++) { const k = i - 1.6, l = [0.016, 0.03, 0.034, 0.03, 0.023][i], x = s * (0.0945 + k * 0.0068), w = i ? 0 : 0.028; b.meche([[x - s * (i ? 0 : 0.005), 0.0095, 0.178 - w, 0.0052], [x + s * k * 0.0022, 0.0105, 0.178 + l * 0.55 - w, 0.0048], [x + s * k * 0.004, 0.0052, 0.178 + l - w, 0.0036]], { n: 7, sub: 3, couleur: PEAU, os: 'racine', bouts: true }); }
    // Le bras, puis la main : quatre doigts longs, un pouce court
    const B = 'bras' + c, A = 'avant' + c, M = 'main' + c, L = (p, q, t) => [0, 1, 2].map((k) => (k ? 1 : s) * (p[k] + (q[k] - p[k]) * t));
    b.meche([[...L([0.052, 0.326, 0.008], BRAS, 0), 0.03, ['torse', 1]], [...L(BRAS, COUDE, 0.12), 0.041, ['torse', 0.4, B, 0.6]], [...L(BRAS, COUDE, 0.5), 0.0335, B], [...L(BRAS, COUDE, 0.86), 0.0265, [B, 0.8, A, 0.2]], [...L(COUDE, MAIN, 0.1), 0.0262, [B, 0.25, A, 0.75]], [...L(COUDE, MAIN, 0.42), 0.024, A], [...L(COUDE, MAIN, 0.8), 0.0165, A], [...L(COUDE, MAIN, 1), 0.0128, [A, 0.5, M, 0.5]]], { n: 16, sub: 4, couleur: ROBE, os: B, bouts: true, nuancer: (t, a, p, k) => robe(p, k) });
    const D = [s * (MAIN[0] - COUDE[0]), MAIN[1] - COUDE[1], MAIN[2] - COUDE[2]], l = Math.hypot(...D), u = D.map((v) => v / l), m = (av, cote, h) => [s * MAIN[0] + u[0] * av + s * cote, MAIN[1] + u[1] * av + 0.55 * h, MAIN[2] + u[2] * av + 0.84 * h];
    b.meche([[...m(-0.004, 0, 0), 0.0115], [...m(0.016, 0, 0), 0.0142], [...m(0.032, 0, 0), 0.0125]], { n: 12, sub: 3, couleur: PEAU, os: M, aplat: 0.55, ref: [0, 0.55, 0.84], bouts: true });
    for (let i = 0; i < 4; i++) { const k = (i - 1.5) * 0.0062, q = [0.029, 0.034, 0.032, 0.024][i]; b.meche([[...m(0.028, k, 0), 0.0045], [...m(0.028 + q * 0.5, k * 1.25, 0.002), 0.0042], [...m(0.028 + q, k * 1.35, -0.005), 0.003]], { n: 7, sub: 3, couleur: PEAU, os: M, bouts: true }); }
    b.meche([[...m(0.008, -0.01, 0), 0.0046], [...m(0.018, -0.019, -0.003), 0.0042], [...m(0.028, -0.022, -0.006), 0.003]], { n: 7, sub: 3, couleur: PEAU, os: M, bouts: true });
  }
  // Le collier de laine ; la corde part de là
  b.matiere = MATIERES.laine; b.rouleau([0, 0.368, 0.021], 0.047, 0.046, 0.006, '#6b2a20', ['torse', 0.6, 'tete', 0.4], { n: 30, m: 8, ix: -0.3 });
  return b.geometrie();
}
const poil = (x, y, z) => {
  const dx = x - TETE[0], dy = y - TETE[1], dz = z - TETE[2]; if (y > 0.375) return Math.hypot(dx, dy, dz) > 0.1 ? 0 : 0.011 + 0.007 * adoucir(0.02, 0.05, Math.abs(dx)) - 0.008 * adoucir(0.02, 0.05, dz);
  if (z > 0.1 && y < 0.1) return 0.006; return 0.016 + 0.009 * adoucir(0.2, 0.32, y);
};

/** Chaque posture : mains gauche et droite [x, y, z], tête [tangage, lacet, roulis], buste [tangage, lacet], mâchoire, paupières. Repère du singe. */
const POSES = {
  repos: { G: [0.1, 0.18, 0.135], D: [-0.1, 0.18, 0.135], t: [0, 0, 0], b: [0, 0], m: 0, p: 0 },
  gratte: { G: [0.1, 0.18, 0.135], D: [-0.085, 0.45, 0.02], t: [0.1, 0.1, -0.3], b: [0.05, 0.05], m: 0, p: 0.5, vif: [0.012, 21] },
  tend: { G: [0.1, 0.18, 0.135], D: [-0.05, 0.27, 0.25], t: [-0.12, 0, 0.1], b: [0.2, 0.1], m: 0, p: 0 },
  montre: { G: [0.1, 0.18, 0.135], D: [-0.05, 0.09, 0.255], t: [0.35, 0, 0], b: [0.38, 0], m: 0, p: 0.2 },
  croque: { G: [0.022, 0.37, 0.165], D: [-0.022, 0.37, 0.165], t: [0.12, 0, 0], b: [0.02, 0], m: 0.35, p: 0.25, mache: true },
  yeux: { G: [0.02, 0.41, 0.155], D: [-0.02, 0.41, 0.155], t: [0.22, 0, 0], b: [0.1, 0], m: 0, p: 1 },
  crie: { G: [0.12, 0.2, 0.15], D: [-0.12, 0.2, 0.15], t: [-0.3, 0, 0], b: [0.12, 0], m: 0.75, p: 0, vif: [0.01, 14] },
  tete: { G: [0.05, 0.47, 0.03], D: [-0.05, 0.47, 0.03], t: [0.15, 0, 0.15], b: [0.05, 0], m: 0, p: 0.4 },
};
/** Le bond : tout tendu vers ce qu'il prend. L'épaule : une main sur la tête du maître, l'autre au beignet. */
Object.assign(POSES, { bond: { G: [0.05, 0.27, 0.4], D: [-0.07, 0.24, 0.38], t: [-0.3, 0, 0], b: [0.45, 0], m: 0.3, p: 0 }, epaule: { G: [0.012, 0.37, 0.165], D: [-0.14, 0.27, 0.04], t: [0.1, 0, 0], b: [0.04, 0], m: 0.35, p: 0.1, mache: true } });
let forme = null, legere = null;

export function creerSinge() {
  forme ??= modeler(); legere ??= modeler(true); const { maille, os } = habiller(forme, PLAN, 0.6, 0.25), groupe = new Group(); groupe.add(maille); const S = { groupe, maille, os, triangles: [forme.userData.triangles, legere.userData.triangles] }; vetirPelage(S, poil, () => legere);
  /** De près, la forme fine et son pelage ; au-delà de huit mètres on n'en verrait rien. */
  S.regler = (d) => { const g = d < 8 ? forme : legere; if (maille.geometry !== g) maille.geometry = g; S.pelage(d < 6.5); };
  const vec = (a, c, s) => new Vector3(s * (a[0] - c[0]), a[1] - c[1], a[2] - c[2]), torse0 = new Vector3(0, 0.12, -0.045);
  const cotes = [['G', 1], ['D', -1]].map(([c, s]) => { const h = vec(COUDE, BRAS, s), l = vec(MAIN, COUDE, s); return { s, cle: c, bras: os['bras' + c], avant: os['avant' + c], main: os['main' + c], L1: h.length(), L2: l.length(), d1: h.normalize(), d2: l.normalize(), ep: new Vector3(s * BRAS[0], BRAS[1], BRAS[2]).sub(torse0), but: new Vector3(s * 0.1, 0.18, 0.135) }; });
  const u = new Vector3(), v = new Vector3(), w = new Vector3(), q1 = new Quaternion(), q2 = new Quaternion(), qi = new Quaternion(), A = { tx: 0, ty: 0, tz: 0, bx: 0, by: 0, m: 0, p: 0, ry: 0, rx: 0 };
  let pose = POSES.repos, reste = 0, t = 3.7, regard = 0, saut = 0, clin = 2, vers = 0, haut = 0, montreX = 0;

  /** Une posture pendant `duree` secondes, puis le repos. x : où il désigne, de -0.12 à 0.12. */
  S.faire = (nom, duree = 2, x = 0) => { pose = POSES[nom] ?? POSES.repos; reste = duree; montreX = x; };
  /** Regarde vers cet angle (repère du singe), à cette hauteur relative. */
  S.regarder = (angle, tangage = 0) => { vers = Math.max(-1.25, Math.min(1.25, Math.atan2(Math.sin(angle), Math.cos(angle)))); haut = tangage; };
  S.maj = (dt) => {
    t += dt; if (reste > 0 && (reste -= dt) <= 0) pose = POSES.repos; const P = pose, repos = P === POSES.repos;
    // Un singe ne tourne pas la tête : il la jette, puis il ne bouge plus
    if ((saut -= dt) < 0) { saut = 0.5 + Math.random() * 2.2; regard = Math.random() < 0.6 ? 0 : (Math.random() - 0.5) * 1.7; if (repos && Math.random() < 0.1) S.faire('gratte', 1.6 + Math.random()); }
    if ((clin -= dt) < -0.12) clin = 1.4 + Math.random() * 3; const k = repos || P === POSES.tend || P === POSES.crie ? 1 : 0.15, vit = P.vif ? P.vif[0] * Math.sin(t * P.vif[1]) : 0;
    A.ry = suivre(A.ry, (vers + (repos ? regard : 0)) * k, 16, dt); A.rx = suivre(A.rx, haut * k, 12, dt); A.tx = suivre(A.tx, P.t[0], 10, dt); A.ty = suivre(A.ty, P.t[1], 10, dt); A.tz = suivre(A.tz, P.t[2], 10, dt); A.bx = suivre(A.bx, P.b[0], 8, dt); A.by = suivre(A.by, P.b[1], 8, dt);
    A.m = suivre(A.m, P.mache ? P.m * (0.5 + 0.5 * Math.sin(t * 17)) : P.m, 20, dt); A.p = suivre(A.p, clin < 0 ? 1 : P.p, 30, dt);
    const souffle = 0.012 * Math.sin(t * 2.6); os.torse.rotation.set(A.bx + souffle, A.by + A.ry * 0.22, 0); os.tete.rotation.set(A.tx + A.rx - A.bx * 0.6 - souffle, A.ty + A.ry * 0.78, A.tz + vit, 'YXZ'); os.machoire.rotation.x = A.m * 0.6; os.paupieres.rotation.x = A.p * 1.15;
    qi.copy(os.torse.quaternion).invert();
    for (const c of cotes) {
      const b = P[c.cle]; u.set(b[0] + (P === POSES.montre && c.s < 0 ? montreX + 0.05 : 0), b[1] + (c.s < 0 ? vit * 2 : 0), b[2]); c.but.lerp(u, 1 - Math.exp(-11 * dt)); u.copy(c.but).sub(torse0).applyQuaternion(qi).sub(c.ep);
      const d = Math.min(c.L1 + c.L2 - 0.003, Math.max(0.05, u.length())); u.normalize(); const co = (c.L1 * c.L1 + d * d - c.L2 * c.L2) / (2 * c.L1 * d), si = Math.sqrt(Math.max(0, 1 - co * co));
      v.set(c.s * 0.75, -0.55, -0.35).addScaledVector(u, -(c.s * 0.75 * u.x - 0.55 * u.y - 0.35 * u.z)).normalize(); // le coude part en dehors et vers le bas
      w.copy(u).multiplyScalar(c.L1 * co).addScaledVector(v, c.L1 * si); u.multiplyScalar(d).sub(w).normalize(); w.normalize();
      q1.setFromUnitVectors(c.d1, w); q2.setFromUnitVectors(c.d2, u); c.bras.quaternion.copy(q1); c.avant.quaternion.copy(q1.invert()).multiply(q2);
    }
  };
  S.maj(0.01); return S;
}
