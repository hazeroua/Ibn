// Poses de base d'un humain : repos, marche et course, saut, assis, à cheval, grimpe.
// Une pose est un Float32Array (voir I dans squelette.js) ; les mains sont données dans le
// repère du buste au repos, les chevilles dans celui du personnage (sol à y = 0).
import { I } from './squelette.js';
import { TAU, adoucir, borner, courbe, frac, mixer, onduler } from './maths.js';
import { porterRepos, porterMarche, porterAssis } from './ports.js';
import { FACONS, faconDe } from './assises.js';

/** Écrit la cible d'une main. s = +1 gauche, -1 droite ; x, px, ry, rz comptés vers l'extérieur. */
export function mettreMain(P, s, x, y, z, px, py, pz, rx = 0, ry = 0, rz = 0, doigts = 0.35) {
  const k = s > 0 ? I.BRASG : I.BRASD;
  P[k] = s * x; P[k + 1] = y; P[k + 2] = z;
  P[k + 3] = s * px; P[k + 4] = py; P[k + 5] = pz;
  P[k + 6] = rx; P[k + 7] = s * ry; P[k + 8] = s * rz; P[k + 9] = doigts;
}

/** Fenêtre : monte entre a et b, redescend entre c et d. */
export const fen = (u, a, b, c, d) => adoucir(a, b, u) * (1 - adoucir(c, d, u));
/** Déplace une cible de main d'une position à une autre selon k. */
export function versMain(P, s, k, x, y, z, px, py, pz, rx, ry, rz, doigts) {
  const b = s > 0 ? I.BRASG : I.BRASD;
  P[b] = mixer(P[b], s * x, k); P[b + 1] = mixer(P[b + 1], y, k); P[b + 2] = mixer(P[b + 2], z, k);
  P[b + 3] = mixer(P[b + 3], s * px, k); P[b + 4] = mixer(P[b + 4], py, k); P[b + 5] = mixer(P[b + 5], pz, k);
  P[b + 6] = mixer(P[b + 6], rx, k); P[b + 7] = mixer(P[b + 7], s * ry, k); P[b + 8] = mixer(P[b + 8], s * rz, k); P[b + 9] = mixer(P[b + 9], doigts, k);
}

/** Écrit la cible d'une cheville : position, tangage (pointe en bas > 0), lacet vers l'extérieur, orteils, genou. */
export function mettrePied(P, s, x, y, z, tangage = 0, lacet = 0.12, orteils = 0, kx = 0.12, ky = 0, kz = 1) {
  const k = s > 0 ? I.JAMBEG : I.JAMBED;
  P[k] = s * x; P[k + 1] = y; P[k + 2] = z; P[k + 3] = tangage; P[k + 4] = s * lacet; P[k + 5] = orteils;
  P[k + 6] = s * kx; P[k + 7] = ky; P[k + 8] = kz;
}

/** Dos voûté : le buste s'arrondit, la tête se relève pour regarder devant. */
function vouter(P, v) {
  P[I.V] += v * 0.55; P[I.T] += v * 0.75; P[I.C] -= v * 0.35; P[I.H] -= v * 0.6; P[I.B + 2] -= v * 0.05;
}

export function repos(P, t, c) {
  P.fill(0);
  const r = Math.sin(t * (c.lent ? 1.35 : 1.6) + c.decalage), a = t * (0.105 + 0.05 * frac(c.decalage * 0.37)) + c.decalage;
  // Le poids tient sur une jambe et n'en change que toutes les vingt à trente secondes : la hanche monte d'un côté, l'épaule descend du même.
  const appui = Math.tanh(5 * Math.sin(a)) * (c.garde ? 0.45 : 1), soupir = Math.max(0, Math.sin(t * 0.17 + c.decalage * 2.3)) ** 40;
  P[I.B] = 0.042 * appui; P[I.B + 1] = -0.014 - 0.01 * Math.abs(appui) + 0.0025 * r;
  P[I.BR + 2] = 0.07 * appui; P[I.V + 2] = -0.065 * appui; P[I.T + 2] = -0.045 * appui; P[I.H + 2] = 0.03 * appui;
  P[I.T] = 0.018 * r - 0.05 * soupir; P[I.V] = 0.01; P[I.H] = -0.016 * r + 0.05 * soupir;
  P[I.EG] = P[I.ED] = 0.007 * r + 0.018 * soupir;
  P[I.C + 1] = 0.05 * onduler(t * 0.35, c.decalage); P[I.H + 1] = 0.08 * onduler(t * 0.3, c.decalage + 2);
  const e = c.carrure * 0.232;
  mettreMain(P, 1, e, 0.905, 0.045 + 0.006 * r, 0.35, 0, -1, 0, 0.1, 0, 0.4);
  mettreMain(P, -1, e, 0.905, 0.035 - 0.006 * r, 0.35, 0, -1, 0, 0.1, 0, 0.4);
  mettrePied(P, 1, 0.105, 0.085, 0.03, 0, 0.2); mettrePied(P, -1, 0.105, 0.085, -0.02, 0, 0.24);
  vouter(P, c.voute); porterRepos(P, t, c);
  if (c.garde) mettreMain(P, -1, 0.31, 1.06, 0.24, 0.8, -0.6, -0.5, 0, 0, 0, 0.95);
  else if (c.lent) {
    // Vieillard : mains jointes devant la ceinture.
    mettreMain(P, 1, 0.075, 1.07, 0.185, 0.9, -0.5, -0.2, 0, 0, -0.3, 0.3);
    mettreMain(P, -1, 0.05, 1.06, 0.222, 0.9, -0.5, -0.2, 0, 0, -0.3, 0.32);
  }
}

const FOULEE = [[0, 0.5], [1.4, 1.4], [2.4, 2.0], [4, 2.72], [5.5, 3.3], [7.5, 4.0]];
const APPUI = [[0, 0.7], [1.4, 0.61], [2.2, 0.5], [3, 0.4], [4, 0.35], [5.5, 0.295], [7.5, 0.255]];
/** Distance parcourue en un cycle (deux pas) à la vitesse v : la phase avance de v / foulee(v). */
export const foulee = (v) => courbe(FOULEE, v);
/** Part du cycle pendant laquelle un pied reste au sol. */
export const partAppui = (v) => courbe(APPUI, v);

const p0 = [0, 0, 0], p1 = [0, 0, 0];
/** Position [z, y, tangage] de la cheville à l'appui, s de 0 (pose) à 1 (envol). */
function appui(out, s, ls, course, zc) {
  const zPied = zc + ls * (0.5 - s);
  const pose = -mixer(0.36, 0.06, course) * (1 - adoucir(0, 0.17, s));
  const envol = mixer(0.95, 1.05, course) * adoucir(mixer(0.56, 0.42, course), 1.04, s) ** 1.25;
  const a = pose + envol, c = Math.cos(a), n = Math.sin(a);
  if (a >= 0) { out[1] = 0.085 * c + 0.095 * n; out[0] = zPied + 0.095 + 0.085 * n - 0.095 * c; } else { out[1] = 0.085 * c - 0.055 * n; out[0] = zPied - 0.055 + 0.085 * n + 0.055 * c; }
  out[2] = a;
}

/** Marche et course. p : phase 0..1 (0 = talon gauche posé), v : vitesse en m/s ramenée à 1,75 m. */
export function marche(P, p, v, c) {
  P.fill(0);
  const R = adoucir(2.0, 3.1, v), f = foulee(v), d = courbe(APPUI, v), ls = f * d;
  const zc = mixer(0.015, -0.02, R), pm = d / 2;
  for (let s = 1; s >= -1; s -= 2) {
    const q = frac(p + (s > 0 ? 0 : 0.5)), raide = c.boite && s < 0 ? c.boite : 0;
    let x = mixer(0.078, 0.05, R), y, z, a, o;
    if (q < d) {
      appui(p0, q / d, ls, R, zc);
      z = p0[0]; y = p0[1]; a = p0[2]; o = Math.max(0, a);
    } else {
      const u = (q - d) / (1 - d), w = f * (1 - d);
      appui(p0, 1, ls, R, zc); appui(p1, 0, ls, R, zc);
      // Hermite : le pied quitte et retrouve le sol à la vitesse du sol, sans à-coup.
      const u2 = u * u, u3 = u2 * u;
      z = (2 * u3 - 3 * u2 + 1) * p0[0] - (u3 - 2 * u2 + u) * w * 0.6 + (3 * u2 - 2 * u3) * p1[0] - (u3 - u2) * w * 0.6;
      const lever = mixer(0.045 + 0.02 * v, 0.14 + 0.026 * v, R) * (1 - raide * 0.7);
      y = mixer(p0[1], p1[1], adoucir(0, mixer(0.6, 1, R), u)) + lever * Math.sin(Math.PI * Math.pow(u, 0.72)) ** 1.25;
      a = mixer(p0[2], p1[2], adoucir(0, 0.85, u)) + R * 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.5)) ** 2;
      o = p0[2] * (1 - adoucir(0, 0.3, u));
      x += raide * 0.09 * Math.sin(Math.PI * u) - (1 - raide) * 0.012 * Math.sin(Math.PI * u);
    }
    mettrePied(P, s, x + (raide ? 0.03 : 0), y, z, a, mixer(0.14, 0.04, R), o, mixer(0.1, 0.06, R));
  }
  const haut = Math.cos(2 * TAU * (p - pm)), lat = Math.cos(TAU * (p - pm)), av = Math.cos(TAU * p), n = Math.min(1, v / 1.4);
  P[I.B] = mixer(0.026, 0.008, R) * lat * n;
  P[I.B + 1] = mixer(-0.034 + 0.016 * haut * n, -0.062 - 0.036 * haut, R);
  P[I.BR] = mixer(0.02, 0.13, R); P[I.BR + 1] = -mixer(0.13, 0.17, R) * av * n; P[I.BR + 2] = mixer(0.055, 0.05, R) * lat * n;
  P[I.V] = mixer(0.02, 0.06, R); P[I.V + 1] = mixer(0.1, 0.14, R) * av * n; P[I.V + 2] = -mixer(0.05, 0.045, R) * lat * n;
  P[I.T] = mixer(0.02, 0.07, R) + 0.012 * haut; P[I.T + 1] = mixer(0.12, 0.2, R) * av * n; P[I.T + 2] = -0.02 * lat * n;
  P[I.C] = -mixer(0.01, 0.1, R); P[I.C + 1] = -mixer(0.05, 0.09, R) * av * n;
  P[I.H] = -mixer(0.03, 0.12, R) - 0.012 * haut; P[I.H + 1] = -mixer(0.04, 0.08, R) * av * n;
  const ampli = mixer(0.2, 0.48, Math.min(1, v / 2)) * n;
  for (let s = 1; s >= -1; s -= 2) {
    const b = -s * Math.cos(TAU * (p - 0.03)); // bras opposé à la jambe
    const th = 0.1 + ampli * b, r = 0.51 - 0.02 * Math.max(0, b), k = (b + 1) / 2;
    const mx = c.carrure * (0.228 - 0.025 * Math.max(0, b)), my = 1.408 - r * Math.cos(th), mz = r * Math.sin(th);
    mettreMain(P, s, mixer(mx, mixer(0.27, 0.14, k), R), mixer(my, mixer(1.06, 1.3, k), R), mixer(mz, mixer(-0.05, 0.3, k), R),
      0.35, mixer(0, -0.35, R), -1, 0, 0.1, -0.1 * R, mixer(0.4, 0.95, R));
  }
  vouter(P, c.voute * (1 - 0.4 * R));
  if (c.boite) {
    const g = Math.max(0, -lat) * c.boite * n;
    P[I.B + 1] -= 0.035 * g; P[I.BR + 2] -= 0.1 * g; P[I.V + 2] += 0.04 * g; P[I.T] += 0.06 * g; P[I.B] -= 0.03 * g;
  }
  porterMarche(P, p, c, R);
  if (c.garde && R < 1) {
    const g = 1 - R, k = I.BRASD;
    const m = [-0.31, 1.06 + 0.012 * haut, 0.24 + 0.02 * av, -0.8, -0.6, -0.5, 0, 0, 0, 0.95];
    for (let i = 0; i < 10; i++) P[k + i] = mixer(P[k + i], m[i], g);
  }
}

/** Saut : jambe groupée à la montée, jambes tendues vers le sol à la descente. */
export function saut(P, t, vy, c) {
  P.fill(0);
  const m = adoucir(-3.5, 2.5, vy), w = onduler(t * 5, 1) * 0.02;
  P[I.B + 1] = 0.0; P[I.BR] = mixer(0.12, 0.16, m); P[I.V] = mixer(0.12, 0.0, m); P[I.T] = mixer(0.12, -0.04, m); P[I.H] = mixer(0.1, -0.1, m);
  P[I.T + 1] = 0.12 * m;
  mettrePied(P, 1, 0.1, mixer(0.19, 0.44, m), mixer(0.16, 0.16, m), mixer(0.2, 0.5, m), 0.05);
  mettrePied(P, -1, 0.1, mixer(0.15, 0.2, m), mixer(-0.04, -0.34, m), mixer(0.35, 1.0, m), 0.05, 0.3 * m);
  mettreMain(P, 1, mixer(0.5, 0.36, m), mixer(1.44, 1.2, m) + w, mixer(0.1, 0.02, m), 0.5, -0.5, -0.7, 0, 0.1, 0.2, 0.15);
  mettreMain(P, -1, mixer(0.52, 0.26, m), mixer(1.4, 1.6, m) - w, mixer(0.02, 0.34, m), 0.6, -0.6, -0.5, 0, 0.1, 0.2, 0.15);
  vouter(P, c.voute * 0.4);
}

/** Flexion de réception ajoutée à la pose courante (k de 0 à 1). */
export function amortir(P, k) {
  if (k < 0.004) return;
  P[I.B + 1] -= 0.25 * k; P[I.B + 2] -= 0.09 * k; P[I.BR] += 0.3 * k; P[I.V] += 0.25 * k; P[I.T] += 0.12 * k; P[I.C] -= 0.2 * k; P[I.H] -= 0.25 * k;
  for (const b of [I.BRASG, I.BRASD]) { P[b] *= 1 + 0.5 * k; P[b + 1] += 0.1 * k; P[b + 2] += 0.08 * k; }
}

/** Assis par terre, à sa façon (assises.js), ou sur un siège de hauteur h. */
export function assis(P, t, h, c, facon = h > 0.05 ? 'siege' : faconDe(c)) {
  P.fill(0);
  const r = Math.sin(t * 1.5 + c.decalage);
  P[I.T] = 0.04 + 0.014 * r; P[I.H] = -0.05 - 0.01 * r; P[I.H + 1] = 0.12 * onduler(t * 0.3, c.decalage); P[I.C + 1] = 0.06 * onduler(t * 0.3, c.decalage + 1);
  P[I.EG] = P[I.ED] = 0.004 * r;
  (FACONS[facon] ?? FACONS.tailleur)(P, c, h);
  vouter(P, c.voute * 0.8); if (facon === 'siege' || facon === 'tailleur') porterAssis(P, t, h, c);
}

/**
 * Cavalier. L'origine du personnage est alors l'assise de la selle.
 * m : { phase, vitesse, dromadaire } — le bassin absorbe, le buste reste calme.
 */
export function monte(P, t, phase, v, dromadaire, c) {
  P.fill(0);
  const r = Math.sin(t * 1.6 + c.decalage), a = TAU * phase;
  const pas = adoucir(0.2, 1.2, v) * (1 - adoucir(2.4, 3.4, v)), trot = adoucir(2.4, 3.4, v) * (1 - adoucir(5.5, 7, v)), galop = adoucir(5.5, 7, v), charge = adoucir(10, 14, v);
  // Trot enlevé, galop en suspension.
  P[I.B + 1] = -0.862 + 0.075 * trot * Math.max(0, Math.sin(a)) + galop * (0.075 + 0.03 * charge - 0.035 * Math.cos(a + 0.6));
  P[I.B + 2] = 0.02 * pas * Math.sin(2 * a) + 0.05 * trot * Math.max(0, Math.sin(a)) + 0.045 * galop + 0.02 * galop * Math.sin(a);
  P[I.BR] = 0.05 * pas * Math.sin(2 * a) + 0.1 * trot + galop * (0.22 + 0.16 * charge + 0.07 * Math.sin(a));
  P[I.BR + 2] = 0.045 * pas * Math.sin(a);
  P[I.V] = 0.02 - 0.03 * pas * Math.sin(2 * a) + galop * (0.1 + 0.06 * charge); P[I.V + 2] = -0.03 * pas * Math.sin(a);
  P[I.T] = 0.012 * r + 0.05 * trot + galop * (0.08 - 0.05 * Math.sin(a + 0.4));
  P[I.C] = -0.12 * galop - 0.04 * trot; P[I.H] = -0.05 * trot - galop * (0.24 + 0.1 * charge);
  P[I.H + 1] = 0.08 * onduler(t * 0.4, 1) * (1 - galop);
  if (dromadaire) {
    mettrePied(P, 1, 0.075, -0.3, 0.44, 0.5, 0.1, 0, 1, 0.35, 0.45); mettrePied(P, -1, -0.03, -0.2, 0.47, 0.35, -0.35, 0, 1, 0.45, 0.5); // assis devant la bosse, une cheville posée sur l'autre, au creux du cou
    mettreMain(P, 1, 0.24, 1.08, 0.24, 0.8, -0.5, -0.5, 0, 0, 0, 0.4); mettreMain(P, -1, 0.05, 1.12, 0.3, 0.7, -0.7, -0.4, 0, 0, 0, 0.95);
  } else {
    const y = -0.51 - 0.015 * galop, z = 0.12 - 0.05 * galop; // genoux pliés, mollets contre le ventre du cheval
    mettrePied(P, 1, 0.318, y, z, -0.18, 0.2, 0, 0.42, 0.3, 1); mettrePied(P, -1, 0.318, y, z, -0.18, 0.2, 0, 0.42, 0.3, 1);
    const g = galop * (0.05 + 0.05 * Math.sin(a - 0.3)) + 0.015 * pas * Math.sin(2 * a);
    mettreMain(P, 1, 0.07, 1.13, 0.31 + g, 0.7, -0.8, -0.35, 0, 0, 0, 0.95); mettreMain(P, -1, 0.07, 1.12, 0.3 + g, 0.7, -0.8, -0.35, 0, 0, 0, 0.95);
  }
  vouter(P, c.voute * 0.6);
}

/** Escalade d'une paroi ou d'une échelle, phase 0..1. */
export function grimpe(P, phase, c) {
  P.fill(0);
  const a = TAU * phase, s1 = Math.sin(a);
  P[I.B + 1] = -0.1; P[I.B + 2] = -0.1; P[I.BR + 2] = 0.1 * s1; P[I.T + 2] = -0.08 * s1; P[I.T + 1] = 0.1 * s1; P[I.BR] = 0.05; P[I.H] = -0.35; P[I.C] = -0.15;
  P[I.EG] = 0.04 + 0.04 * s1; P[I.ED] = 0.04 - 0.04 * s1;
  mettreMain(P, 1, 0.19, 1.64 + 0.2 * s1, 0.27, 0.9, -0.6, -0.2, 0, 0.6, 0.35, 0.55); mettreMain(P, -1, 0.19, 1.64 - 0.2 * s1, 0.27, 0.9, -0.6, -0.2, 0, 0.6, 0.35, 0.55);
  mettrePied(P, 1, 0.14, 0.27 - 0.17 * s1, 0.12, 0.25, 0.3, 0.2, 0.7, 0.2, 1); mettrePied(P, -1, 0.14, 0.27 + 0.17 * s1, 0.12, 0.25, 0.3, 0.2, 0.7, 0.2, 1);
}

/** Petits pas sur place quand on pivote à l'arrêt. k : intensité 0..1. */
export function pivoter(P, p, k) {
  for (let s = 1; s >= -1; s -= 2) {
    const j = s > 0 ? I.JAMBEG : I.JAMBED, l = Math.max(0, Math.sin(TAU * p + (s > 0 ? 0 : Math.PI)));
    P[j + 1] += 0.05 * k * l; P[j + 3] += 0.35 * k * l;
  }
  P[I.B] += 0.015 * k * Math.sin(TAU * p + Math.PI);
}

export const melanger = (P, Q, w) => { for (let i = 0; i < I.TAILLE; i++) P[i] += (Q[i] - P[i]) * w; };
export { borner };
