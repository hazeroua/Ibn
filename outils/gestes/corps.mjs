// Ramène un mouvement enregistré à notre corps : une pose du jeu (voir I dans src/personnages/corps/squelette.js) par image.
// On garde les directions des membres de la personne filmée, avec nos longueurs à nous ; la cinématique inverse du jeu retrouve ensuite les mêmes coudes et les mêmes genoux.
import { fois, inverse, tourner, rx, ry, rz, plus, moins, scal, vect, long, unit } from './bvh.mjs';

/** Copie de D (squelette.js) : à tenir à jour si le squelette change. */
export const D = { hanche: [0.09, 0.925, 0], epaule: [0.176, 1.408, -0.005], bassin: 0.96, ventre: 1.06, torse: 1.2, cou: 1.435, tete: 1.507, cuisse: 0.435, tibia: 0.405, bras: 0.276, avant: 0.248, cheville: 0.085 };
export const I = { B: 0, BR: 3, V: 6, T: 9, C: 12, H: 15, EG: 18, ED: 19, BRASG: 20, BRASD: 30, JAMBEG: 40, JAMBED: 49, TAILLE: 58 };
const borner = (x, a, b) => (x < a ? a : x > b ? b : x), lisse = (a, b, x) => { const t = borner((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Angles d'Euler dans l'ordre YXZ, comme le jeu. */
export const euler = (R) => [Math.asin(borner(-R[5], -1, 1)), Math.atan2(R[2], R[8]), Math.atan2(R[3], R[4])];
export const depuis = (x, y, z) => fois(ry(y), fois(rx(x), rz(z)));
const colonnes = (a, b, c) => [a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]];
/** Les capteurs font pencher toutes les têtes d'environ 14 degrés : on les redresse. */
const TETE = 0.24, COU = 0.1;
const COTES =[['Left', 1, I.BRASG, I.JAMBEG, I.EG], ['Right', -1, I.BRASD, I.JAMBED, I.ED]];

/** Le calcul de bras de squelette.js : épaule, but, direction du coude → position du coude et repères des os. */
export function plier(ep, but, pole, a, b) {
  let u = moins(but, ep); const d = long(u), L = borner(d, Math.abs(a - b) + 0.02, (a + b) * 0.9995); u = unit(u);
  let w = plus(pole, u, -scal(pole, u)); if (long(w) < 1e-3) w = plus([0, 0, 1], u, -u[2]); w = unit(w);
  const c = borner((a * a + L * L - b * b) / (2 * a * L), -1, 1), s = Math.sqrt(1 - c * c), dir = plus([u[0] * c, u[1] * c, u[2] * c], w, s);
  const flex = Math.PI - Math.acos(borner((a * a + b * b - L * L) / (2 * a * b), -1, 1)), axe = unit(vect(u, w)), haut = dir.map((x) => -x);
  const Rb = colonnes(axe, haut, vect(axe, haut));
  return { coude: plus(ep, dir, a), poignet: plus(ep, u, L), Rb, Ra: fois(Rb, rx(-flex)), flex, manque: d - L };
}

/** Les os de notre corps pour une pose, dans le repère du personnage : sert aux contacts, aux planches et aux contrôles. */
export function etaler(P) {
  const Rh = depuis(P[3], P[4], P[5]), Rv = fois(Rh, depuis(P[6], P[7], P[8])), Rt = fois(Rv, depuis(P[9], P[10], P[11])), Rc = fois(Rt, depuis(P[12], P[13], P[14])), Rq = fois(Rc, depuis(P[15], P[16], P[17]));
  const bassin = [P[0], D.bassin + P[1], P[2]], ventre = plus(bassin, tourner(Rh, [0, D.ventre - D.bassin, 0])), torse = plus(ventre, tourner(Rv, [0, D.torse - D.ventre, 0])), cou = plus(torse, tourner(Rt, [0, D.cou - D.torse, -0.008])), tete = plus(cou, tourner(Rc, [0, D.tete - D.cou, 0.008]));
  const o = { bassin: { p: bassin, r: Rh }, torse: { p: torse, r: Rt }, cou: { p: cou, r: Rc }, tete: { p: tete, r: Rq } };
  for (const [, s, k, j, e] of COTES) {
    const c = s > 0 ? 'G' : 'D', ep = [s * (D.epaule[0] - Math.max(0, P[e]) * 0.25), D.epaule[1] - D.torse + P[e], D.epaule[2]], m = plier(ep, [P[k], P[k + 1] - D.torse, P[k + 2]], [P[k + 3], P[k + 4], P[k + 5]], D.bras, D.avant), monde = (v) => plus(torse, tourner(Rt, v));
    const Ra = fois(Rt, m.Ra);
    o['bras' + c] = { p: monde(ep), r: fois(Rt, m.Rb) }; o['avantBras' + c] = { p: monde(m.coude), r: Ra }; o['main' + c] = { p: monde(m.poignet), r: fois(Ra, depuis(P[k + 6], P[k + 7], P[k + 8])) }; o['flex' + c] = m.flex;
    const h = plus(bassin, tourner(Rh, [s * D.hanche[0], D.hanche[1] - D.bassin, 0])), g = plier(h, [P[j], P[j + 1], P[j + 2]], [P[j + 6], P[j + 7], P[j + 8]], D.cuisse, D.tibia);
    o['cuisse' + c] = { p: h }; o['tibia' + c] = { p: g.coude }; o['pied' + c] = { p: g.poignet, r: depuis(P[j + 3], P[j + 4], 0), manque: g.manque };
  }
  return o;
}

/** Longueur de jambe de la personne filmée → la nôtre. */
export function echelleDe(m) { const l = (n) => long(m.repos[n]); return (D.cuisse + D.tibia) / ((l('LeftLeg') + l('RightLeg') + l('LeftFoot') + l('RightFoot')) / 2); }

/**
 * @param m mouvement (lireBvh)  @param {{ de: number, a: number, ips: number, repere?: { x: number, z: number, angle: number }, sol?: number }} o passage, en secondes
 * @returns {{ P: Float64Array[], repere: { x, z, angle }, appuis: boolean[][] }}
 */
export function ramener(m, { de, a, ips = 30, repere = null, assis = false, bascule = 0, elan = false }) {
  const n = Math.round((a - de) * ips) + 1, k = echelleDe(m), images = [];
  for (let i = 0; i < n; i++) images.push(m.pose(Math.round((de + i / ips) * 120)));
  // Le sol sous chaque pied : la hauteur basse de la cheville sur tout l'enregistrement
  const sol = {};
  for (const c of ['Left', 'Right']) { const h = []; for (let i = 0; i < m.n; i += 6) h.push(m.pose(i).p[c + 'Foot'][1]); h.sort((x, y) => x - y); sol[c] = h[Math.floor(h.length * 0.08)]; }
  // Le repère de la personne : sa place et la direction de son bassin au début du passage
  const debut = images.slice(0, 4), nb = debut.length;
  let sx = 0, sz = 0, cx = 0, cz = 0;
  for (const { p, r } of debut) { const f = unit([r.Hips[2], 0, r.Hips[8]]); sx += f[0]; sz += f[2]; cx += (p.LeftFoot[0] + p.RightFoot[0]) / 2 / nb; cz += (p.LeftFoot[2] + p.RightFoot[2]) / 2 / nb; }
  const R = repere ?? { x: cx * k, z: cz * k, angle: Math.atan2(sx, sz) }, Y = ry(-R.angle), local = (v) => tourner(Y, [v[0] * k - R.x, v[1] * k, v[2] * k - R.z]);
  const sortie = images.map(({ p, r }) => {
    const P = new Float64Array(I.TAILLE), g = (nom) => fois(Y, r[nom]), Rh = fois(g('Hips'), rx(-bascule)), Rs = g('Spine'), Rt = g('Spine1'), Rn = fois(g('Neck1'), rx(-COU)), Rq = fois(g('Head'), rx(-TETE)); // `bascule` : calage du bassin de cette personne
    [[I.BR, Rh], [I.V, fois(inverse(Rh), Rs)], [I.T, fois(inverse(Rs), Rt)], [I.C, fois(inverse(Rt), Rn)], [I.H, fois(inverse(Rn), Rq)]].forEach(([q, M]) => euler(M).forEach((x, i) => { P[q + i] = x; }));
    // Bassin : le milieu des hanches, à la hauteur que donnent nos jambes
    const hG = local(p.LeftUpLeg), hD = local(p.RightUpLeg), bas = (sol.Left + sol.Right) / 2 * k, mil = [(hG[0] + hD[0]) / 2, (hG[1] + hD[1]) / 2 - bas + D.cheville, (hG[2] + hD[2]) / 2], b = plus(mil, tourner(Rh, [0, D.bassin - D.hanche[1], 0]));
    P[0] = b[0]; P[1] = b[1] - D.bassin; P[2] = b[2];
    const It = inverse(Rt), It0 = inverse(r.Spine1);
    for (const [c, s, q, j, e] of COTES) {
      const v = (n1, n2) => unit(tourner(It0, moins(p[c + n2], p[c + n1])));
      // L'épaule qui se hausse : son écart au repos, mesuré dans le buste
      const rep = m.repos[c + 'Arm'], bouge = moins(tourner(It0, moins(p[c + 'Arm'], p[c + 'Shoulder'])), rep); P[e] = borner(bouge[1] * k, -0.03, 0.09);
      const ep = [s * (D.epaule[0] - Math.max(0, P[e]) * 0.25), D.epaule[1] - D.torse + P[e], D.epaule[2]], d1 = v('Arm', 'ForeArm'), d2 = v('ForeArm', 'Hand'), co = plus(ep, d1, D.bras), po = plus(co, d2, D.avant);
      // Direction du coude : vraie dès que le bras plie ; presque droit, on lit la torsion du bras
      const axe = unit(moins(po, ep)), w = plus(moins(co, ep), axe, -scal(moins(co, ep), axe)), pli = long(w), torsion = tourner(It0, tourner(r[c + 'Arm'], [0, 0, -1])), t2 = unit(plus(torsion, axe, -scal(torsion, axe))), f = lisse(0.015, 0.05, pli), pole = unit(plus(t2.map((x) => x * (1 - f)), unit(w), f));
      P[q] = po[0]; P[q + 1] = po[1] + D.torse; P[q + 2] = po[2]; P[q + 3] = pole[0]; P[q + 4] = pole[1]; P[q + 5] = pole[2];
      // La main : même orientation que la vraie. Au repos des fichiers le bras est à l'horizontale, chez nous il pend.
      const l = plier(ep, po, pole, D.bras, D.avant), Rm = fois(It, fois(g(c + 'Hand'), rz(s * Math.PI / 2))), h = euler(fois(inverse(l.Ra), Rm));
      P[q + 6] = borner(h[0], -1, 1); P[q + 7] = h[1]; P[q + 8] = borner(h[2], -0.6, 0.6); P[q + 9] = 0.3;
      const pied = local(p[c + 'Foot']), av = tourner(g(c + 'Foot'), [0, 0, 1]), ge = local(p[c + 'Leg']), ha = local(p[c + 'UpLeg']);
      P[j] = pied[0]; P[j + 1] = Math.max(D.cheville * 0.9, pied[1] - sol[c] * k + D.cheville); P[j + 2] = pied[2]; P[j + 3] = -Math.asin(borner(av[1], -1, 1)); P[j + 4] = Math.atan2(av[0], av[2]);
      const ax = unit(moins(pied, ha)), wg = plus(moins(ge, ha), ax, -scal(moins(ge, ha), ax)), cg = tourner(g(c + 'UpLeg'), [0, 0, 1]), t3 = unit(plus(cg, ax, -scal(cg, ax))), fg = lisse(0.03, 0.09, long(wg)), pg = unit(plus(t3.map((x) => x * (1 - fg)), unit(wg), fg));
      P[j + 6] = pg[0]; P[j + 7] = pg[1]; P[j + 8] = pg[2];
    }
    return P;
  });
  if (!assis && !elan) redresser(sortie);
  derouler(sortie); lisser(sortie, assis ? 2 : 1);
  return { P: sortie, repere: R, appuis: ancrer(sortie, ips) };
}

/** Les capteurs avancent aussi le bassin de quelques centimètres : debout, on aurait l'air de skier. En moyenne, il revient à sa place au-dessus des chevilles ; les mouvements restent. */
function redresser(L) {
  let m = 0; const avance = (P) => { const c = Math.cos(P[I.BR + 1]), s = Math.sin(P[I.BR + 1]); return (P[0] - (P[I.JAMBEG] + P[I.JAMBED]) / 2) * s + (P[2] - (P[I.JAMBEG + 2] + P[I.JAMBED + 2]) / 2) * c; };
  for (const P of L) m += avance(P) / L.length;
  const d = borner(m - 0.04, 0, 0.1); if (!d) return;
  for (const P of L) { const x = avance(P), h = D.bassin + P[1] - D.cheville; P[0] -= d * Math.sin(P[I.BR + 1]); P[2] -= d * Math.cos(P[I.BR + 1]); P[1] += Math.sqrt(h * h + x * x) - Math.sqrt(h * h + (x - d) * (x - d)); }
}

const ANGLES = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 26, 27, 28, 36, 37, 38, 43, 44, 52, 53];
/** Les angles passent par -π sans sauter. */
function derouler(L) {
  for (const i of ANGLES) for (let k = 1; k < L.length; k++) { const d = L[k][i] - L[k - 1][i]; L[k][i] -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); }
  // La torsion de la main reste dans ce qu'un poignet et un avant-bras peuvent faire
  for (const i of [I.BRASG + 7, I.BRASD + 7]) { let m = 0; for (const P of L) m += P[i] / L.length; const t = 2 * Math.PI * Math.round(m / (2 * Math.PI)); for (const P of L) P[i] = borner(P[i] - t, -1.9, 1.9); }
}
/** Un tout petit lissage : les enregistrements tremblent un peu, le geste garde son élan. */
function lisser(L, fois2 = 1) { for (let f = 0; f < fois2; f++) { const C = L.map((P) => P.slice()); for (let k = 1; k < L.length - 1; k++) for (let i = 0; i < I.TAILLE; i++) L[k][i] = 0.25 * C[k - 1][i] + 0.5 * C[k][i] + 0.25 * C[k + 1][i]; } }

/** Un pied posé ne bouge plus d'un millimètre : on repère les appuis, on les fige, on raccorde de chaque côté. */
function ancrer(L, ips) {
  const appuis = [];
  for (const j of [I.JAMBEG, I.JAMBED]) {
    const n = L.length, pose = new Array(n).fill(false);
    for (let k = 0; k < n; k++) {
      const a = L[Math.max(0, k - 1)], b = L[Math.min(n - 1, k + 1)], dt = (Math.min(n - 1, k + 1) - Math.max(0, k - 1)) / ips || 1;
      pose[k] = Math.hypot(b[j] - a[j], b[j + 2] - a[j + 2]) / dt < 0.22 && Math.abs(b[j + 1] - a[j + 1]) / dt < 0.18 && L[k][j + 1] < D.cheville + 0.05;
    }
    for (let k = 1; k < n - 1; k++) if (!pose[k] && pose[k - 1] && (pose[k + 1] || pose[k + 2])) pose[k] = true;
    const O = L.map((P) => P.slice(j, j + 6)), blocs = [];
    for (let k = 0; k < n; k++) if (pose[k]) { let f = k; while (f + 1 < n && pose[f + 1]) f++; if (f - k >= 2) blocs.push([k, f]); else for (let i = k; i <= f; i++) pose[i] = false; k = f; }
    const cibles = blocs.map(([d, f]) => { const m = [0, 0, 0, 0]; for (let k = d; k <= f; k++) [0, 2, 3, 4].forEach((c, i) => { m[i] += O[k][c] / (f - d + 1); }); let y = 0; for (let k = d; k <= f; k++) y += O[k][1] / (f - d + 1); const plat = y < D.cheville + 0.03 || f - d > 0.5 * ips; // posé longtemps : il est au sol, quoi que dise le capteur
      return [m[0], plat ? D.cheville : y, m[1], plat ? 0 : m[2], m[3]]; });
    // Hors appui, l'écart à la vraie trajectoire se rattrape pendant que le pied est en l'air
    for (let k = 0; k < n; k++) {
      const dans = blocs.findIndex(([d, f]) => k >= d && k <= f); if (dans >= 0) { for (let i = 0; i < 5; i++) L[k][j + i] = cibles[dans][i]; continue; }
      const av = blocs.findLastIndex(([, f]) => f < k), ap = blocs.findIndex(([d]) => d > k), ta = av >= 0 ? k - blocs[av][1] : 1e9, tb = ap >= 0 ? blocs[ap][0] - k : 1e9, R = 6;
      for (let i = 0; i < 5; i++) { let v = O[k][i]; if (av >= 0) v += (cibles[av][i] - O[blocs[av][1]][i]) * (1 - lisse(0, Math.min(R, ta + tb), ta)); if (ap >= 0) v += (cibles[ap][i] - O[blocs[ap][0]][i]) * (1 - lisse(0, Math.min(R, ta + tb), tb)); L[k][j + i] = v; }
    }
    for (const P of L) P[j + 5] = P[j + 1] < 0.2 ? borner(P[j + 3], 0, 0.7) : 0; // sur la pointe, les orteils restent à plat
    appuis.push(pose);
  }
  return appuis;
}

/** Où en est le corps : milieu des pieds et direction du bassin. */
export const placeDe = (P) => [(P[I.JAMBEG] + P[I.JAMBED]) / 2, (P[I.JAMBEG + 2] + P[I.JAMBED + 2]) / 2, P[I.BR + 1]];
/** Échange la gauche et la droite. */
export function retourner(P) {
  const Q = P.slice();
  for (const i of [0, 4, 5, 7, 8, 10, 11, 13, 14, 16, 17]) Q[i] = -P[i];
  Q[18] = P[19]; Q[19] = P[18];
  for (const [d, n, neg] of [[20, 10, [0, 3, 7, 8]], [40, 9, [0, 4, 6]]]) for (let i = 0; i < n; i++) { const e = neg.includes(i) ? -1 : 1; Q[d + i] = e * P[d + n + i]; Q[d + n + i] = e * P[d + i]; }
  return Q;
}
/** Boucle : pendant les n dernières images, la fin rejoint la première. */
export function boucler(L, n) {
  const z = L.length - 1;
  for (let k = 0; k <= n; k++) { const w = lisse(0, n, k), P = L[z - n + k]; for (let i = 0; i < I.TAILLE; i++) P[i] += w * (L[0][i] - P[i]); }
}

/** Contrôles : glissement des appuis, jambes trop courtes, mains dans le corps, coudes en avant. */
export function controler(L, appuis, ips) {
  let glisse = 0, manque = 0, dedans = 0, coude = 0, poignet = 0;
  L.forEach((P, k) => {
    const o = etaler(P);
    [I.JAMBEG, I.JAMBED].forEach((j, c) => { if (k && appuis[c][k] && appuis[c][k - 1]) glisse = Math.max(glisse, Math.hypot(P[j] - L[k - 1][j], P[j + 2] - L[k - 1][j + 2])); });
    manque = Math.max(manque, o.piedG.manque, o.piedD.manque);
    for (const [, s, q] of COTES) { const y = P[q + 1]; if (y > 0.85 && y < 1.4 && Math.hypot(P[q] / 0.17, P[q + 2] / 0.13) < 1) dedans++; if (P[q + 5] > 0.75 && P[q + 4] > 0) coude++; if (Math.abs(P[q + 7]) > 1.7) poignet++; }
  });
  return { glisse: +(glisse * 1000).toFixed(1), manque: +(manque * 100).toFixed(1), dedans, coude, poignet };
}
