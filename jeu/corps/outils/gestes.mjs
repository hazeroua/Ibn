// Les animations : vrais gestes de Carnegie Mellon (ressources/gestes.bin) quand ils existent, poses calculées sinon.
// Chaque clip : { nom, duree, boucle, n, poses: [{ L, bassin }] }. Marche et course durent 1 s : le jeu règle leur cadence sur la vitesse.
import fs from 'node:fs';
import { adoucir, borner, courbe, frac, mixer, moins, plus, qBase, qInv, qMul, qVec, qYXZ } from './maths.mjs';
import { I, RANG, deployer, resoudre } from './squelette.mjs';

const TAU = 2 * Math.PI, vide = () => new Float32Array(I.TAILLE), poser = (P, k, l) => l.forEach((x, i) => { P[k + i] = x; });
let CLIPS, ips;
function ouvrirGestes(fichier) {
  const b = fs.readFileSync(fichier), d = b.readUInt32LE(0) + 4, D = JSON.parse(b.subarray(4, d).toString()); ips = D.ips; CLIPS = D.clips;
  const q = new Uint16Array(b.buffer.slice(b.byteOffset + d, b.byteOffset + b.length)); for (const s of Object.values(CLIPS)) s.q = q.subarray(s.debut, s.debut + s.n * s.voies.length);
}
/** Pose d'un film au temps t (secondes). */
function film(nom, t) {
  const s = CLIPS[nom], x = borner(t * ips, 0, s.n - 1), k = Math.min(s.n - 2, Math.floor(x)), f = x - k, nv = s.voies.length, P = vide();
  for (const [i, v] of s.fixe) P[i] = v; s.voies.forEach(([i, a, e], v) => { P[i] = a + (mixer(s.q[k * nv + v], s.q[(k + 1) * nv + v], f) / 65535) * e; }); return P;
}
function moyenne(nom) { const s = CLIPS[nom], M = vide(); for (let k = 0; k < s.n; k++) { const P = film(nom, k / ips); for (let i = 0; i < I.TAILLE; i++) M[i] += P[i] / s.n; } return M; }

/** Main s (1 gauche, -1 droite) : place, coude, poignet, doigts, comptés vers l'extérieur. */
const main = (P, s, x, y, z, px, py, pz, rx = 0, ry = 0, rz = 0, doigts = 0.35) => poser(P, s > 0 ? I.BRASG : I.BRASD, [s * x, y, z, s * px, py, pz, rx, s * ry, s * rz, doigts]);
const pied = (P, s, x, y, z, tangage = 0, lacet = 0.12, orteils = 0, kx = 0.12, ky = 0, kz = 1) => poser(P, s > 0 ? I.JAMBEG : I.JAMBED, [s * x, y, z, tangage, s * lacet, orteils, s * kx, ky, kz]);

// ——— Marcher, courir ———
/** Distance d'un cycle (deux pas) à la vitesse v. Le jeu lit la même table : corps.gd. */
export const FOULEE = [[0, 0.5], [0.8, 1.24], [1.4, 1.4], [1.9, 1.48], [3.4, 2.4], [5.4, 3.26]];
export const foulee = (v) => courbe(FOULEE, v);
/** Part du cycle où un pied porte. */
export const APPUI = [[0, 0.6], [1.4, 0.59], [1.9, 0.58], [3.4, 0.36], [5.4, 0.27]];
const rouler = (a) => (a >= 0 ? 0.095 + 0.085 * Math.sin(a) - 0.095 * Math.cos(a) : -0.055 + 0.085 * Math.sin(a) + 0.055 * Math.cos(a));
const lever = (a) => 0.085 * Math.cos(a) + (a >= 0 ? 0.095 : -0.055) * Math.sin(a);
// Le pied roule sur deux pivots fixes, aux mêmes cotes que PiedsAuSol.
// La cuisse et le tibia donnent ensuite la hauteur du bassin, et non l'inverse.
// Courbes sagittales et repères du cycle dans foule/VIE.md.
const RAD = Math.PI / 180;
const genou = [[0, 7], [.045, 12], [.12, 16], [.18, 12], [.25, 6.4], [.32, 6], [.39, 8], [.45, 16], [.5, 26]];
const cheville = [[0, -17], [.04, -8], [.09, 0], [.35, 0], [.42, 5], [.5, 20], [.56, 46], [.605, 60], [.68, 55], [.75, 39], [.82, 18], [.9, -4], [.96, -13], [1, -17]];
function derouler(f, u, e) {
  const a = RAD * courbe(cheville, u) * e;
  let y = lever(a), z = f * (.25 - u) + rouler(a);
  if (u > .54) {
    // De la plante aux orteils, puis retour du talon à la verticale du pas.
    y += .012 * adoucir(.54, .58, u);
    z += f * adoucir(.5625, 1, u) + .019 * adoucir(.5625, .68, u) * (1 - adoucir(.72, .98, u));
  }
  return [z, y, a];
}
const enVol = [[.57, 32], [.625, 46], [.69, 59], [.72, 61], [.75, 59], [.81, 49], [.875, 33], [.94, 15], [.98, 7], [1, 7]];
function marcher(nom, v, p, m) {
  const P = film(nom, frac(p) * ((CLIPS[nom].n - 1) / ips));
  const f = foulee(v), e = Math.min(1.05, f / 1.4), u = frac(2 * p) / 2, appui = p < .5 ? 1 : -1;
  const transfert = Math.sin(TAU * p), torsion = Math.cos(TAU * (p - .012));
  const large = m === MAINTIENS.large || m === MAINTIENS.ventre;
  const x = large ? .083 : .066;
  P[I.B] = (large ? .032 : .025) * transfert;
  P[I.B + 2] = 0;
  // Inclinaison du bassin compensée par les lombaires. Le cou reste vertical.
  const dos = m === MAINTIENS.voute ? .108 : .069;
  poser(P, I.BR, [.105, -.091 * torsion * e, .024 * transfert,
    -.039, .077 * torsion * e, -.020 * transfert, dos - .066 + .006 * Math.cos(2 * TAU * p), .087 * torsion * e, -.017 * transfert,
    -dos + .035, -.041 * torsion, .006 * transfert, -.035, -.031 * torsion, .006 * transfert]);
  for (const s of [appui, -appui]) {
    const phase = frac(p + (s === 1 ? 0 : .5));
    const [z, y, a] = derouler(f, phase, e);
    const h = qVec(qYXZ(P[I.BR], P[I.BR + 1], P[I.BR + 2]), [s * .09, -.035, 0]);
    const porte = s === appui;
    const k = RAD * (porte ? courbe(genou, u) : courbe(enVol, phase) * (.55 + .45 * e));
    const l2 = .435 ** 2 + .405 ** 2 + 2 * .435 * .405 * Math.cos(k);
    const vertical = Math.sqrt(l2 - (h[0] + P[0] - x * s) ** 2 - (h[2] - z) ** 2);
    if (porte) P[I.B + 1] = y - .96 - h[1] + vertical;
    const vol = adoucir(.555, .612, phase) * (1 - adoucir(.96, 1, phase));
    const hauteur = mixer(y, Math.max(lever(a) + .012, .96 + P[I.B + 1] + h[1] - vertical), vol);
    // Le pivot de l'orteil est 25 mm au-dessus de la plante. Compenser
    // son arc sans quoi le bout passe sous la semelle à la levée du talon.
    const pointe = Math.max(0, a + .36 * (1 - Math.cos(a)) + .005 * a);
    pied(P, s, x, hauteur, z, a, .058, pointe * (1 - adoucir(.59, .71, phase)), .055);
  }
  // Le héros utilise ces rotations directement. La foule habille les mêmes
  // pistes de ses variations individuelles à la préparation de la réserve.
  const pose = resoudre(P);
  for (const [s, c] of [[1, 'G'], [-1, 'D']]) {
    const arc = s * .36 * e * Math.cos(TAU * (p - .025));
    pose.L[RANG['epaule' + c]] = qYXZ(0, 0, -.018 * s);
    pose.L[RANG['bras' + c]] = qYXZ(arc + .02, s * .06, s * .115);
    pose.L[RANG['avantBras' + c]] = qYXZ(-.22 + .16 * arc, 0, 0);
    pose.L[RANG['main' + c]] = qYXZ(.08, -.12 * s, 0);
    pose.L[RANG['radius' + c]] = qYXZ(0, -.072 * s, 0);
    pose.L[RANG['coude' + c]] = qYXZ(-.11 + .08 * arc, 0, 0);
    pose.L[RANG['deltoide' + c]] = qYXZ(.5 * arc + .01, .03 * s, .057 * s);
  }
  return pose;
}
const moyennes = {};
/** Cheville d'un coureur à l'appui, s de 0 (pose) à 1 (envol) : [avance, hauteur, tangage]. */
function appuyer(s, ls) { const a = -0.06 * (1 - adoucir(0, 0.17, s)) + 1.05 * adoucir(0.42, 1.04, s) ** 1.25; return [-0.1 + ls * (0.5 - s) + rouler(a), lever(a), a]; }
function courir(v, p) {
  const P = vide(), f = foulee(v), d = courbe(APPUI, v), ls = f * d, g = adoucir(1.5, 4.5, v);
  for (const s of [1, -1]) {
    const q = frac(p + (s > 0 ? 0 : 0.5)); if (q < d) { const [z, y, a] = appuyer(q / d, ls); pied(P, s, 0.055, y, z, a, 0.05, Math.max(0, a), 0.06); continue; }
    const u = (q - d) / (1 - d), w = f * (1 - d), u2 = u * u, u3 = u2 * u, A = appuyer(1, ls), B = appuyer(0, ls);
    pied(P, s, 0.055, mixer(A[1], B[1], adoucir(0, 1, u)) + (0.05 + g * (0.08 + 0.03 * v)) * Math.sin(Math.PI * u ** 0.72) ** 1.25, (2 * u3 - 3 * u2 + 1) * A[0] - (u3 - 2 * u2 + u) * w * 0.6 + (3 * u2 - 2 * u3) * B[0] - (u3 - u2) * w * 0.35,
      mixer(A[2], B[2], adoucir(0, 0.85, u)) + 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.5)) ** 2, 0.05, Math.max(A[2] * (1 - adoucir(0, 0.3, u)), 0.5 * Math.sin(Math.PI * u)), 0.06);
  }
  const haut = Math.cos(2 * TAU * (p - d / 2)), lat = Math.cos(TAU * (p - d / 2)), av = Math.cos(TAU * p);
  P[I.B] = 0.008 * lat; P[I.B + 1] = -0.05 - 0.021 * haut; poser(P, I.BR, [0.05 + 0.08 * g, -0.17 * av, 0.05 * lat, 0.06, 0.14 * av, -0.045 * lat, 0.07 + 0.012 * haut, 0.2 * av, -0.02 * lat, -0.1, -0.09 * av, 0, -0.12 - 0.012 * haut, -0.08 * av, 0]);
  for (const s of [1, -1]) { const k = (1 - s * Math.cos(TAU * (p - 0.03))) / 2; main(P, s, mixer(0.27, 0.15, k), mixer(1.05, 1.27, k), mixer(-0.06, 0.29, k), 0.35, -0.35, -1, 0, 0.1, -0.1, 0.75); }
  return P;
}

// ——— Tenir debout, s'asseoir, monter ———
/** Le vrai maintien de quelqu'un qui attend ; le poids passe lentement d'une jambe à l'autre, la poitrine respire. */
function attendre(u, fixe = false) {
  const P = Float32Array.from((moyennes.repos ??= moyenne('attendre_vrai'))), a = fixe ? 0 : Math.sin(TAU * u), r = Math.sin(3 * TAU * u);
  P[I.B] += 0.022 * a; P[I.B + 1] += 0.0025 * r - 0.004 * Math.abs(a); P[I.BR + 2] += 0.035 * a; P[I.V + 2] -= 0.03 * a; P[I.T + 2] -= 0.022 * a; P[I.T] += 0.018 * r; P[I.H] -= 0.014 * r; P[I.EG] += 0.006 * r; P[I.ED] += 0.006 * r;
  P[I.C + 1] += 0.06 * Math.sin(TAU * u + 1); P[I.H + 1] += 0.09 * Math.sin(TAU * (u + 0.2)); P[I.BRASG + 2] += 0.008 * r; P[I.BRASD + 2] -= 0.006 * r; return P;
}
function sauter(m) {
  const P = vide(); poser(P, I.BR, [mixer(0.12, 0.16, m), 0, 0, mixer(0.12, 0, m), 0, 0, mixer(0.12, -0.04, m), 0.12 * m, 0, 0, 0, 0, mixer(0.1, -0.1, m)]);
  pied(P, 1, 0.1, mixer(0.19, 0.44, m), 0.16, mixer(0.2, 0.5, m), 0.05); pied(P, -1, 0.1, mixer(0.15, 0.2, m), mixer(-0.04, -0.34, m), mixer(0.35, 1, m), 0.05, 0.3 * m);
  main(P, 1, mixer(0.48, 0.36, m), mixer(1.36, 1.18, m), mixer(0.1, 0.02, m), 0.5, -0.5, -0.7, 0, 0.1, 0.2, 0.2); main(P, -1, mixer(0.48, 0.27, m), mixer(1.32, 1.5, m), mixer(0.02, 0.33, m), 0.6, -0.6, -0.5, 0, 0.1, 0.2, 0.2); return P;
}
function tailleur(u) {
  const P = vide(), r = Math.sin(3 * TAU * u); P[I.B + 1] = -0.835; P[I.B + 2] = -0.08; P[I.BR] = -0.08; P[I.V] = 0.14; P[I.T] = 0.04 + 0.014 * r; P[I.H] = -0.05 - 0.01 * r; P[I.H + 1] = 0.12 * Math.sin(TAU * u); P[I.C + 1] = 0.05 * Math.sin(TAU * u + 1);
  pied(P, 1, -0.08, 0.108, 0.245, 0.2, -1.1, 0, 1, 0.3, 0.35); pied(P, -1, -0.1, 0.108, 0.175, 0.2, -1.1, 0, 1, 0.3, 0.35); for (const s of [1, -1]) main(P, s, 0.25, 1.28, 0.24 + 0.01 * s, 0.42, -0.7, -0.45, -0.9, 0, 0, 0.35); return P;
}
function siege(u) {
  const P = vide(), r = Math.sin(3 * TAU * u); P[I.B + 1] = -0.405; P[I.B + 2] = -0.06; P[I.BR] = -0.06; P[I.V] = 0.1; P[I.T] = 0.03 + 0.014 * r; P[I.H + 1] = 0.12 * Math.sin(TAU * u);
  pied(P, 1, 0.13, 0.085, 0.37, 0, 0.2, 0, 0.25, 0.6, 1); pied(P, -1, 0.13, 0.085, 0.33, 0, 0.25, 0, 0.25, 0.6, 1); for (const s of [1, -1]) main(P, s, 0.17, 1.22, 0.24, 0.45, -0.6, -0.5, -0.9, 0.1, 0, 0.3); return P;
}
/** La selle de Barq (mesures de cheval/), vue de l'origine du corps, +Z devant : siège, semelle de l'étrier, prise des rênes. */
export const SELLE = { siege: 0.716, etrier: [0.32, 0.065, 0.14], renes: [0.06, 0.95, 0.28], flanc: 0.28 };
/** Milieu de la paume, la main c étant déployée. */
export const paume = (d, c) => plus(d.p[RANG['main' + c]], qVec(d.q[RANG['main' + c]], [0, -0.085, 0]));
/** Cavalier. g : 0 au pas, 1 au galop. Les pieds restent dans les étriers, les mains aux rênes ; le bassin suit le cheval. */
function monter(g, u) {
  const P = vide(), a = TAU * u, pas = 1 - g, r = Math.sin(a); P[I.B + 1] = SELLE.siege - 0.862 + g * (0.075 - 0.035 * Math.cos(a + 0.6)); P[I.B + 2] = 0.045 * g + 0.02 * g * r + 0.012 * pas * Math.sin(2 * a);
  P[I.BR] = 0.03 * pas * Math.sin(2 * a) + g * (0.22 + 0.07 * r); P[I.BR + 2] = 0.03 * pas * r; P[I.V] = 0.02 - 0.02 * pas * Math.sin(2 * a) + 0.1 * g; P[I.V + 2] = -0.02 * pas * r; P[I.T] = 0.012 + g * (0.08 - 0.05 * Math.sin(a + 0.4)); P[I.C] = -0.12 * g; P[I.H] = -0.24 * g;
  // La plante sur la semelle, le talon un peu plus bas qu'elle
  const t = -0.12 - 0.06 * g, l = 0.1, recul = 0.085 * Math.sin(t) - 0.095 * Math.cos(t), [ex, ey, ez] = SELLE.etrier;
  for (const c of [1, -1]) pied(P, c, ex + recul * Math.sin(l), ey + 0.085 * Math.cos(t) + 0.095 * Math.sin(t), ez + recul * Math.cos(l), t, l, 0, 0.75 + 0.75 * g, 0.3, 1);
  // Les paumes aux rênes : le buste bouge, elles à peine
  const but = [SELLE.renes[0], SELLE.renes[1] + 0.02 * g, SELLE.renes[2] + g * (0.03 + 0.03 * Math.sin(a - 0.3)) + 0.008 * pas * Math.sin(2 * a)], m = { G: [0.08, 1.12, 0.22], D: [0.08, 1.12, 0.22] };
  for (let k = 0; k < 14; k++) {
    for (const [c, n] of [[1, 'G'], [-1, 'D']]) main(P, c, ...m[n], 0.7, -0.8, -0.35, 0, 0, 0, 0.95);
    const d = deployer(resoudre(P)); for (const [c, n] of [[1, 'G'], [-1, 'D']]) { const e = qVec(qInv(d.q[RANG.torse]), moins([c * but[0], but[1], but[2]], paume(d, n))); m[n][0] += 0.8 * c * e[0]; m[n][1] += 0.8 * e[1]; m[n][2] += 0.8 * e[2]; }
  }
  return P;
}

// ——— La prière (suite malikite, voir src/personnages/priere/poses.js ; à faire relire). Mains dans le repère du personnage ———
const axes = (X, Y, Z) => ({ G: qBase(X, Y, Z), D: qBase([X[0], -X[1], -X[2]], [-Y[0], Y[1], Y[2]], [-Z[0], Z[1], Z[2]]) });
const AU_SOL = axes([0, 1, 0], [0, 0, -1], [-1, 0, 0]), AU_GENOU = axes([0, 0, 1], [0, 1, 0], [-1, 0, 0]), LEVEES = axes([0, 0, -1], [0, -1, 0], [-1, 0, 0]), DROITES = { G: [0, 0, 0, 1], D: [0, 0, 0, 1] };
const deux = (P, ...v) => { main(P, 1, ...v); main(P, -1, ...v); }, aGenoux = (P, d) => { for (const s of [1, -1]) pied(P, s, 0.105, mixer(0.06, 0.12, d), -0.2 - 0.03 * (1 - d), mixer(1.6, 1.05, d), 0.02, mixer(0.2, 1, d), 0.16, -0.55, 1); };
const ATTITUDES = {
  debout(P) { P[I.B + 1] = -0.012; P[I.H] = 0.2; P[I.C] = 0.1; deux(P, 0.235, 0.875, 0.03, 0.35, 0, -1); for (const s of [1, -1]) pied(P, s, 0.115, 0.085, 0, 0, 0.12); return DROITES; },
  mains(P) { ATTITUDES.debout(P); P[I.H] = 0.1; deux(P, 0.24, 1.36, 0.14, 0.7, -0.9, -0.2, 0, 0, 0, 0.05); return LEVEES; },
  incline(P) { P[I.B + 1] = -0.04; P[I.B + 2] = -0.2; P[I.BR] = 1.2; P[I.V] = 0.2; P[I.T] = 0.1; P[I.H] = 0.06; for (const s of [1, -1]) pied(P, s, 0.115, 0.085, 0, 0, 0.12); deux(P, 0.12, 0.56, 0.0, 1, 0.3, 0.1, 0, 0, 0, 0.12); return AU_GENOU; },
  flechi(P) { P[I.B + 1] = -0.3; P[I.B + 2] = -0.17; P[I.BR] = 0.5; P[I.V] = 0.2; P[I.T] = 0.1; P[I.H] = 0.1; for (const s of [1, -1]) pied(P, s, 0.112, 0.13, -0.08, 0.5, 0.08, 0.5, 0.2, -0.1, 1); deux(P, 0.17, 0.66, 0.2, 1, 0.1, -0.4, 0, 0, 0, 0.15); return AU_SOL; },
  genoux(P) { P[I.B + 1] = -0.44; P[I.B + 2] = 0.13; P[I.BR] = 0.12; P[I.V] = 0.1; P[I.T] = 0.1; P[I.H] = 0.15; aGenoux(P, 1); deux(P, 0.24, 0.58, 0.28, 0.8, 0, -1, 0, 0, 0, 0.25); return AU_SOL; },
  prosterne(P) { P[I.B + 1] = -0.52; P[I.B + 2] = 0.04; P[I.BR] = 1.62; P[I.V] = 0.2; P[I.T] = 0.35; P[I.C] = -0.1; P[I.H] = -0.1; aGenoux(P, 1); deux(P, 0.235, 0.028, 0.5, 1, 0.7, -0.35, 0, 0, 0, 0); return AU_SOL; },
  talons(P) { P[I.B + 1] = -0.73; P[I.B + 2] = -0.24; P[I.BR] = 0.04; P[I.V] = 0.08; P[I.T] = 0.06; P[I.C] = 0.1; P[I.H] = 0.2; aGenoux(P, 0.25); deux(P, 0.12, 0.225, 0.02, 0.9, 0.25, -0.5, 0, 0, 0, 0.02); return AU_SOL; },
};
/** Une unité de prière puis une autre : [instant, attitude] ; entre deux instants, on passe de l'une à l'autre. */
const SUITE = [[0, 'debout'], [1.5, 'debout'], [2.4, 'mains'], [3.1, 'mains'], [4.2, 'debout'], [12, 'debout'], [13.5, 'incline'], [17, 'incline'], [18.4, 'debout'], [20, 'debout'], [20.9, 'flechi'], [21.6, 'genoux'], [22.7, 'prosterne'], [26.5, 'prosterne'], [27.8, 'talons'], [30, 'talons'], [31.3, 'prosterne'], [35, 'prosterne'], [36.1, 'genoux'], [36.8, 'flechi'], [37.8, 'debout'], [40, 'debout']];
const melange = (a, b, t) => { const s = a.reduce((x, y, i) => x + y * b[i], 0) < 0 ? -1 : 1, q = a.map((x, i) => mixer(x, s * b[i], t)), l = Math.hypot(...q); return q.map((x) => x / l); };
function attitude(t, S = SUITE) {
  let i = 0; while (i < S.length - 2 && t >= S[i + 1][0]) i++; const A = vide(), B = vide(), ma = ATTITUDES[S[i][1]](A), mb = ATTITUDES[S[i + 1][1]](B), k = adoucir(S[i][0], S[i + 1][0], t), P = A.map((x, j) => mixer(x, B[j], k));
  P[I.T] += 0.01 * Math.sin(t * 1.57); return resoudre(P, { G: melange(ma.G, mb.G, k), D: melange(ma.D, mb.D, k) });
}

// Le film garde les appuis, le regard et le rythme du buste. Ses poignets
// sortaient de la portée des bras, surtout au début de la conversation.
function ponctuer(P, t, vente) {
  const accent = (a, b, c, d) => adoucir(a, b, t) * (1 - adoucir(c, d, t));
  // La droite s'ouvre vers le voisin, la gauche répond vers soi.
  // À l'étal on désigne d'abord la marchandise avant de l'offrir.
  const offre = vente ? accent(0.85, 1.58, 2.26, 3.15) : accent(0.12, 0.72, 1.02, 1.85);
  const rappel = vente ? accent(3.9, 4.42, 4.66, 5.41) : accent(4.62, 5.16, 5.54, 6.35);
  const autre = vente ? accent(0.08, 0.52, 0.88, 1.54) : accent(2.07, 2.74, 3.16, 4.04);
  const droit = offre + rappel;
  const inflexion = Math.sin(t * 7.5) * droit;
  P[I.EG] *= 0.26; P[I.ED] *= 0.26;
  main(P, -1, 0.225 - 0.058 * offre + 0.044 * rappel, 0.94 + (vente ? 0.20 : 0.28) * offre + 0.32 * rappel + 0.026 * inflexion,
    0.092 + (vente ? 0.25 : 0.20) * offre + 0.15 * rappel, 0.32, -0.85, -0.54, -0.09 * droit, 0.12 + 0.72 * offre, -0.14 * rappel, 0.39 - 0.28 * droit);
  main(P, 1, 0.218 - 0.125 * autre, 0.95 + (vente ? 0.12 : 0.26) * autre,
    0.10 + (vente ? 0.19 : 0.13) * autre, 0.38, -0.76, -0.48, -0.16 * autre, 0.13 - 0.44 * autre, 0.15 * autre, 0.38 - 0.18 * autre);
  return P;
}

// ——— Les métiers ———
const pencher = (P, k) => { P[I.BR] += 0.4 * k; P[I.V] += 0.35 * k; P[I.T] += 0.25 * k; P[I.B + 2] -= 0.12 * k; };
/** Le marteau monte lentement, tombe vite, et rebondit. */
function marteler(u, maintien) {
  const P = attendre(0, true);
  const h = u < 0.62 ? adoucir(0, 0.62, u) : 1 - adoucir(0.62, 0.76, u) + 0.1 * Math.sin(Math.PI * borner((u - 0.76) / 0.16, 0, 1));
  pencher(P, 0.36 - 0.16 * h);
  P[I.H] += 0.24; P[I.T + 1] += 0.08 * h;
  tenir(P, maintien, 'marteler');
  // Le manche prolonge le pouce. La table reste à la même hauteur,
  // même quand le dos se redresse. La gauche reste hors de la frappe.
  main(P, -1, 0.15 + 0.06 * h, 1.09 + 0.25 * h, 0.33 - 0.07 * h, 0.34, -0.76, -0.7, 0, 0, 0, 0.95);
  main(P, 1, 0.12, 1.03, 0.39, 0.36, -0.58, -0.5, 0, 0, 0, 0.53);
  return resoudre(P, { D: qYXZ(-1.22 * h, 0.18, 0), G: qYXZ(-0.74, 0, 0) });
}
/** Pétrir : les deux paumes poussent, le dos suit. */
function petrir(u) { const P = attendre(0, true), a = 0.5 - 0.5 * Math.cos(TAU * u), l = Math.sin(TAU * u); pencher(P, 0.65 + 0.22 * a); P[I.H] += 0.2; for (const s of [1, -1]) main(P, s, 0.09 + 0.015 * l * s, 1.0 - 0.02 * a, 0.36 + 0.09 * a, 0.8, -0.4, -0.5, -0.5, 0.15, 0, 0.3); return P; }
/** Balayer, tirer l'eau, remuer la teinture : les deux mains sur un manche. */
function balayer(u) { const P = attendre(0, true), l = Math.sin(TAU * u), c = Math.cos(TAU * u); pencher(P, 0.4 + 0.06 * c); P[I.T + 1] += 0.16 * l; P[I.BR + 1] += 0.07 * l; P[I.H] += 0.24; main(P, 1, 0.02 + 0.13 * l, 1.18, 0.33 + 0.03 * c, 0.8, -0.5, -0.3, 0, 0, 0, 0.95); main(P, -1, 0.05 - 0.16 * l, 0.98, 0.36 + 0.04 * c, 0.8, -0.5, -0.4, 0, 0, 0, 0.95); return P; }

/**
 * Le maintien : ce que la carrure et l'âge font au dos, à la tête, aux bras et aux pieds. Angles en radians, positifs vers l'avant ; écarts en mètres.
 * dos (bassin, ventre, poitrine, cou, tête), baisse du bassin, bras écartés, mains avancées, pieds écartés et ouverts, balancement.
 */
export const MAINTIENS = {
  droit: { dos: [0, 0, 0, 0, 0], baisse: 0, bras: 0.028, mains: 0, pieds: 0, ouvre: 0, balance: 1 },
  voute: { dos: [0.02, 0.12, 0.3, 0.16, -0.4], baisse: 0.022, bras: 0.05, mains: 0.05, pieds: 0.012, ouvre: 0.06, balance: 1 },
  ventre: { dos: [-0.05, -0.07, 0.02, 0.05, 0.03], baisse: 0.004, bras: 0.035, mains: 0.01, pieds: 0.032, ouvre: 0.16, balance: 1.6 },
  large: { dos: [0, 0.0, -0.05, 0.05, 0.02], baisse: 0, bras: 0.055, mains: 0.02, pieds: 0.025, ouvre: 0.08, balance: 1.35 },
  frele: { dos: [-0.03, 0.06, 0.12, 0.12, -0.2], baisse: 0, bras: 0.045, mains: 0.02, pieds: -0.006, ouvre: -0.03, balance: 0.9 },
};
const LIBRES = /^(repos|marche|trot|course|assis|marteler|petrir|balayer|parler|ecouter|attendre|vendre)/;
function tenir(P, m, nom) {
  if (!m || !LIBRES.test(nom)) return P; const assis = nom.startsWith('assis'), debout = !assis, k = /^(marteler|petrir|balayer)/.test(nom) ? 0.6 : nom === 'course' || nom === 'trot' ? 0.7 : 1;
  if (nom.startsWith('marche')) return P;
  [I.BR, I.V, I.T, I.C, I.H].forEach((r, i) => { P[r] += m.dos[i] * (assis && i === 0 ? 0 : k); });
  for (const [s, b] of [[1, I.BRASG], [-1, I.BRASD]]) { P[b] += s * m.bras * k; if (k === 1) P[b + 2] += m.mains; }
  if (debout) { P[I.B + 1] -= m.baisse; P[I.B] *= m.balance; P[I.BR + 2] *= m.balance; for (const [s, j] of [[1, I.JAMBEG], [-1, I.JAMBED]]) { P[j] += s * m.pieds; if (!/^marche|trot|course/.test(nom)) P[j + 4] += s * m.ouvre; } }
  return P;
}

export function fabriquerGestes(fichier, maintien = 'droit') {
  const M = MAINTIENS[maintien], vieux = maintien === 'voute';
  ouvrirGestes(fichier); const S = [], clip = (nom, duree, n, f, boucle = true) => { const poses = []; for (let k = 0; k <= n; k++) { const x = f(boucle ? (k % n) / n : k / n); poses.push(x.L ? x : resoudre(tenir(x, M, nom))); } S.push({ nom, duree, boucle, n: n + 1, poses }); };
  const filme = (nom, source) => {
    const s = CLIPS[source], d = (s.n - 1) / ips;
    clip(nom, d, Math.round(d * 15), (u) => {
      const P = film(source, u * d);
      return nom === 'parler' || nom === 'vendre' ? ponctuer(P, u * d, nom === 'vendre') : P;
    }, !!s.boucle);
  };
  clip('repos', 9, 72, (u) => attendre(u));
  for (const [nom, v] of [['marche_lente', 0.8], ['marche', 1.4], ['marche_vive', 1.9]]) clip(nom, 1, 32, (u) => marcher(vieux && v < 1.5 ? 'marche_vieux' : 'marche_adulte', v, u, M));
  clip('marche_vieux', 1, 32, (u) => marcher('marche_vieux', 0.8, u, M)); clip('trot', 1, 32, (u) => courir(3.4, u)); clip('course', 1, 32, (u) => courir(5.4, u));
  clip('monter', 0.4, 2, () => sauter(1)); clip('tomber', 0.4, 2, () => sauter(0)); clip('assis', 9, 72, tailleur); clip('assis_siege', 9, 72, siege); clip('en_selle', 1, 24, (u) => monter(0, u)); clip('en_selle_galop', 1, 24, (u) => monter(1, u));
  clip('priere', SUITE.at(-1)[0], 400, (u) => attitude(u * SUITE.at(-1)[0])); clip('marteler', 1.1, 28, u => marteler(u, M)); clip('petrir', 1.7, 28, petrir); clip('balayer', 1.9, 28, balayer);
  filme('parler', 'parler_vrai'); filme('ecouter', 'ecouter_vrai'); filme('attendre', 'attendre_hanche'); filme('vendre', 'parler_vif');
  for (const [nom,v] of [['marche_lente',.8],['marche',1.4],['marche_vive',1.9],['trot',3.4],['course',5.4]]) {
    S.find(g=>g.nom===nom).appui = courbe(APPUI,v);
  }
  return S;
}
export { qMul, qYXZ };
