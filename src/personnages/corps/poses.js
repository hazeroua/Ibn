// Poses de base d'un humain : repos, marche et course, saut, assis, à cheval, grimpe.
// Une pose est un Float32Array (voir I dans squelette.js) ; les mains sont données dans le
// repère du buste au repos, les chevilles dans celui du personnage (sol à y = 0).
import { I, D } from './squelette.js';
import { TAU, adoucir, borner, courbe, frac, mixer, onduler } from './maths.js';
import { porterRepos, porterMarche, porterAssis } from './ports.js';
import { FACONS, faconDe } from './assises.js';
import { lireClip } from './gestes_donnees.js';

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

const FOULEE = [[0, 0.5], [1.4, 1.4], [2.4, 1.64], [4, 2.6], [5.5, 3.3], [7.5, 4.0]];
const APPUI = [[0, 0.62], [1.6, 0.62], [2.3, 0.55], [3, 0.38], [4, 0.3], [5.5, 0.25], [7.5, 0.21]];
/** Distance parcourue en un cycle (deux pas) à la vitesse v : la phase avance de v / foulee(v). */
export const foulee = (v) => courbe(FOULEE, v);
/** Part du cycle pendant laquelle un pied reste au sol. */
export const partAppui = (v) => courbe(APPUI, v);
/** Avance et hauteur de la cheville quand le pied roule de a radians, sur le talon (a < 0) ou sur la pointe. */
export const rouler = (a) => (a >= 0 ? 0.095 + 0.085 * Math.sin(a) - 0.095 * Math.cos(a) : -0.055 + 0.085 * Math.sin(a) + 0.055 * Math.cos(a));
export const lever = (a) => 0.085 * Math.cos(a) + (a >= 0 ? 0.095 : -0.055) * Math.sin(a);

const JAMBES = [I.JAMBEG, I.JAMBED], AMPLES = [I.BR + 1, I.V + 1, I.T + 1, I.C + 1, I.BRASG + 2, I.BRASD + 2], X = new Float32Array(I.TAILLE), p0 = [0, 0, 0], p1 = [0, 0, 0];
/** Marche et course. p : phase 0..1 (0 = talon gauche posé), v : vitesse en m/s ramenée à 1,75 m. */
export function marche(P, p, v, c) {
  const R = c.film ? adoucir(2.0, 3.63, v) : 1;
  if (R < 1) { marcher(P, p, v, c); if (R > 0) { courir(X, p, v, c); melanger(P, X, R); } } else courir(P, p, v, c);
  vouter(P, c.voute * (1 - 0.4 * R)); porterMarche(P, p, c, R);
  if (c.garde && R < 1) versMain(P, -1, 1 - R, 0.31, 1.06, 0.24, 0.8, -0.6, -0.5, 0, 0, 0, 0.95);
}
/** Hauteur du bassin (écart au repos) quand la jambe c, longue de L, est posée sur son pied. */
export function hauteur(P, c, L) { const j = JAMBES[c], s = c ? -1 : 1, r = P[I.BR + 2], dx = P[j] - P[I.B] - s * D.hanche[0], dz = P[j + 2] - P[I.B + 2]; return P[j + 1] + Math.sqrt(Math.max(0.3, L * L - dx * dx - dz * dz)) - D.hanche[1] - s * D.hanche[0] * Math.sin(r); }
/** Les pas d'une vraie personne (outils/gestes/marche.mjs) ; plus vite, ils s'allongent. Dans le film, un pied dit l'avance de sa plante et sa hauteur au-dessus du sol. */
function marcher(P, p, v, c) {
  const f = c.film, m = f.moy, F = foulee(v) * c.demarche.court, F0 = f.fin[0], k = Math.min(1.3, F / F0), b = I.B + 1;
  lireClip(f, p * f.duree, P);
  for (let i = 0; i < AMPLES.length; i++) { const q = AMPLES[i]; P[q] = m[q] + (P[q] - m[q]) * k; }
  P[b] = m[b] - 0.0038 + 0.0043 * k * k * Math.cos(2 * TAU * (p - 0.256)) + 0.007 * (F * F - F0 * F0); /* le bassin filmé tombait trop sec sur le talon */ P[I.B + 2] += 0.2 * Math.max(0, F - 1.2); /* plus vite, le corps passe en avant de ses pieds */ P[I.BRASG] *= c.carrure; P[I.BRASD] *= c.carrure;
  if (c.boite) { const e = Math.sin(Math.PI * borner((frac(p + 0.5) - 0.62) / 0.38, 0, 1)), g = c.boite * Math.max(0, -Math.cos(TAU * (p - 0.31))), j = I.JAMBED; P[j] -= c.boite * (0.03 + 0.09 * e); P[j + 1] *= 1 - 0.7 * c.boite; P[b] -= 0.035 * g; P[I.BR + 2] -= 0.1 * g; P[I.T] += 0.06 * g; } // Tamerlan : la jambe droite, raide, passe par le côté
  for (let i = 0; i < 2; i++) { const j = JAMBES[i], a = (P[j + 3] *= Math.min(1, k)); P[j + 1] += lever(a); P[j] += rouler(a) * Math.sin(P[j + 4]); P[j + 2] = P[j + 2] * F + rouler(a) * Math.cos(P[j + 4]); }
}

/** Position [z, y, tangage] de la cheville d'un coureur à l'appui, s de 0 (pose) à 1 (envol). */
function appui(out, s, ls) { const a = -0.06 * (1 - adoucir(0, 0.17, s)) + 1.05 * adoucir(0.42, 1.04, s) ** 1.25; out[0] = -0.1 + ls * (0.5 - s) + rouler(a); out[1] = lever(a); out[2] = a; }
function courir(P, p, v, c) {
  P.fill(0);
  const f = foulee(v) * c.demarche.court, d = partAppui(v), ls = f * d, g = adoucir(0.8, 2, v); // g : sans gestes.bin, on marche avec la course, à petits pas ras
  for (let s = 1; s >= -1; s -= 2) {
    const q = frac(p + (s > 0 ? 0 : 0.5));
    if (q < d) { appui(p0, q / d, ls); mettrePied(P, s, 0.05, p0[1], p0[0], p0[2], 0.04, Math.max(0, p0[2]), 0.06); continue; }
    // Hermite : le pied quitte et retrouve le sol à la vitesse du sol, sans à-coup.
    const u = (q - d) / (1 - d), w = f * (1 - d), u2 = u * u, u3 = u2 * u; appui(p0, 1, ls); appui(p1, 0, ls);
    mettrePied(P, s, 0.05 - 0.012 * Math.sin(Math.PI * u), mixer(p0[1], p1[1], adoucir(0, 1, u)) + (0.04 + g * (0.1 + 0.026 * v)) * Math.sin(Math.PI * Math.pow(u, 0.72)) ** 1.25,
      (2 * u3 - 3 * u2 + 1) * p0[0] - (u3 - 2 * u2 + u) * w * 0.6 + (3 * u2 - 2 * u3) * p1[0] - (u3 - u2) * w * 0.35,
      mixer(p0[2], p1[2], adoucir(0, 0.85, u)) + 0.45 * g * Math.sin(Math.PI * Math.min(1, u * 1.5)) ** 2, 0.04, p0[2] * (1 - adoucir(0, 0.3, u)), 0.06);
  }
  const haut = Math.cos(2 * TAU * (p - d / 2)), lat = Math.cos(TAU * (p - d / 2)), av = Math.cos(TAU * p);
  P[I.B] = 0.008 * lat; P[I.B + 1] = -0.047 - 0.021 * haut;
  P[I.BR] = 0.03 + 0.1 * g; P[I.BR + 1] = -0.17 * av; P[I.BR + 2] = 0.05 * lat; P[I.V] = 0.06; P[I.V + 1] = 0.14 * av; P[I.V + 2] = -0.045 * lat;
  P[I.T] = 0.07 + 0.012 * haut; P[I.T + 1] = 0.2 * av; P[I.T + 2] = -0.02 * lat; P[I.C] = -0.1; P[I.C + 1] = -0.09 * av; P[I.H] = -0.12 - 0.012 * haut; P[I.H + 1] = -0.08 * av;
  for (let s = 1; s >= -1; s -= 2) { const k = (1 - s * Math.cos(TAU * (p - 0.03))) / 2; mettreMain(P, s, mixer(0.27, 0.14, k), mixer(1.06, 1.3, k), mixer(-0.05, 0.3, k), 0.35, -0.35, -1, 0, 0.1, -0.1, 0.95); } // bras opposé à la jambe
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

export const melanger = (P, Q, w) => { for (let i = 0; i < I.TAILLE; i++) P[i] += (Q[i] - P[i]) * w; };
