// Le maintien de chacun : ce que font ses mains, ses pieds et sa tête quand il ne fait rien. Deux inconnus n'attendent jamais pareil.
// t.port (variete.js) : { mains, pied, a, b, c, d } ; a à d, de 0 à 1, décalent tout d'un rien. Sans port, la pose de base reste.
import { I } from './squelette.js';
import { mixer, onduler } from './maths.js';

/** Écrit la cible d'une main (même écriture que poses.js, qui importe ce fichier). */
function main(P, s, x, y, z, px, py, pz, rx, ry, rz, doigts, w = 1) {
  const k = s > 0 ? I.BRASG : I.BRASD, m = (i, v) => { P[k + i] = mixer(P[k + i], v, w); };
  m(0, s * x); m(1, y); m(2, z); m(3, s * px); m(4, py); m(5, pz); m(6, rx); m(7, s * ry); m(8, s * rz); m(9, doigts);
}
/** Mains au repos. w : dosage ; s : côté préféré de la personne. */
function mains(P, t, c, w) {
  const q = c.port, s = q.a > 0.5 ? 1 : -1, z = c.saillie, k = c.carrure, r = 0.004 * onduler(t * 0.7, q.b * 9), e = (q.b - 0.5) * 0.03;
  if (q.tient && q.tient !== 'droit') return tenir(P, q, z, k, e, w);
  switch (q.couvert && (q.mains === 5 || q.mains === 6) ? 2 : q.mains) { // sous un manteau fermé, un coude très plié percerait l'étoffe : mains jointes, bas
    case 1: main(P, s, 0.2 * k, 1.075 + e, 0.03, 1, 0.1, -0.35, 0.3, 0.6, 0.9, 0.35, w); break; // le poing sur la hanche
    case 2: main(P, 1, 0.03, 0.98 + e, 0.2 + z, 0.9, -0.4, -0.3, 0, 0, -0.3, 0.4, w); main(P, -1, 0.035, 0.955 + e, 0.225 + z, 0.9, -0.4, -0.3, 0, 0, -0.3, 0.45, w); break; // une main dans l'autre, bas devant
    case 3: main(P, 1, 0.02, 0.99 + e, -0.2, 1, 0.1, -0.5, 0, 0.4, 0.2, 0.4, w); main(P, -1, 0.05, 1.01 + e, -0.215, 1, 0.1, -0.5, 0, 0.4, 0.2, 0.5, w); break; // les mains dans le dos
    case 4: main(P, s, 0.105 * k, 1.06 + e, 0.165 + z, 0.95, -0.3, -0.4, 0.15, 0.1, -0.2, 0.75, w); break; // le pouce dans la ceinture
    case 5: main(P, s, -0.03, 1.13 + e, 0.21 + z, 0.95, -0.5, 0, 0, 0, -0.1, 0.45, w); main(P, -s, 0.2 * k, 0.93, 0.08, 0.5, 0, -1, 0, 0.1, 0, 0.35, w); break; // un avant-bras contre la taille
    case 6: main(P, s, 0.045, 1.3 + e, 0.175 + z, 0.7, -0.9, -0.1, 0, 0.3, 0.1, 0.8, w); if (!q.couvert) main(P, -s, 0.06, 1.08, 0.2 + z, 0.9, -0.5, -0.1, 0, 0, -0.1, 0.4, w); break; // la main retient l'étoffe sur la poitrine ; sous un manteau, l'autre bras pend : plié, son coude percerait
    case 7: main(P, 1, 0.05, 1.1 + e, 0.195 + z, 0.9, -0.5, -0.2, 0, 0, -0.3, 0.35, w); main(P, -1, 0.035, 1.085 + e, 0.222 + z, 0.9, -0.5, -0.2, 0, 0, -0.3, 0.4, w); break; // les mains croisées à la ceinture
    case 8: main(P, s, -0.02, 1.27 + e, 0.17 + z, 0.8, -0.8, 0, 0, 0.2, -0.1, 0.55, w); break; // la main sur le bord du manteau
    case 9: main(P, -s, 0.02, 1.09 + e, 0.2 + z, 0.9, -0.5, 0, 0, 0, -0.1, 0.4, w); main(P, s, 0.1, 1.42 + e, 0.15, 0.6, -1, 0, 0, 0.4, -0.2, 0.55, w); break; // un coude dans la main, l'autre main à la joue
    case 10: main(P, 1, 0.2 * k, 1.07 + e, 0.03, 1, 0.1, -0.35, 0.3, 0.6, 0.9, 0.35, w); main(P, -1, 0.2 * k, 1.08 - e, 0.02, 1, 0.1, -0.35, 0.3, 0.6, 0.9, 0.35, w); break; // les deux poings sur les hanches
    case 11: main(P, s, -0.085, 1.185 + e, 0.165 + z, 0.95, -0.55, -0.1, 0, 0.35, 0, 0.3, w); main(P, -s, -0.075, 1.15 + e, 0.198 + z, 0.95, -0.55, -0.1, 0, 0.35, 0, 0.45, w); break; // les bras croisés
    case 12: main(P, s, 0.035, 1.425 + e, 0.155, 0.75, -0.95, 0, 0, 0.3, -0.1, 0.5, w); break; // la main au menton, l'autre bras pend
    default: { const o = 0.03 * (q.a - 0.5); P[I.BRASG] += 0.03 * q.b; P[I.BRASD] -= 0.03 * q.c; P[I.BRASG + 2] += o; P[I.BRASD + 2] -= o; } // bras pendants, jamais au même endroit
  }
  P[(s > 0 ? I.BRASG : I.BRASD) + 1] += r;
}
/** Les mains de qui porte quelque chose (affaires.js). z : avancée du ventre ; k : carrure ; e : un rien, propre à chacun. */
function tenir(P, q, z, k, e, w) {
  switch (q.tient) {
    case 'canne': main(P, -1, 0.27 * k, 0.99, 0.17 + z * 0.5, 0.8, -0.6, -0.5, 0, 0, 0, 0.95, w); if (q.mains % 3 === 1) main(P, 1, 0.02, 1.0 + e, -0.2, 1, 0.1, -0.5, 0, 0.4, 0.2, 0.4, w); break; // l'autre main au dos, parfois
    case 'couffin': main(P, 1, 0.275 * k, 0.875, 0.035, 0.4, 0, -1, 0, 0.1, 0, 0.8, w); break;
    case 'livre': main(P, 1, 0.215 * k, 1.045, 0.15, 0.65, -0.1, -1, 0, 0.3, 0, 0.5, w); break;
    case 'epaule': main(P, -1, 0.17 * k, 1.5, 0.19, 0.95, -0.55, -0.1, 0, 0.2, 0.1, 0.55, w); break;
    case 'sangles': for (const s of [1, -1]) main(P, s, 0.178 * k, 1.2 + e * s, 0.17 + z * 0.4, 0.75, -0.25, 0.55, 0, 0.1, -0.2, 0.85, w); break;
    case 'noeud': main(P, 1, 0.02, 1.27 + e, 0.185 + z * 0.4, 0.85, -0.7, -0.1, 0, 0.2, -0.1, 0.7, w); break;
    case 'tete': { const s = q.a > 0.5 ? 1 : -1; main(P, s, 0.215, 1.765, 0.03, 0.95, -0.15, 0.1, 0, 0.1, 0.25, 0.4, w); break; }
  }
}
/** Une charge sur la tête : le cou reste droit, le regard à l'horizon. */
function porterDroit(P, q) { if (q.tient !== 'tete' && q.tient !== 'droit') return; P[I.H] *= 0.2; P[I.H + 2] *= 0.15; P[I.C + 2] *= 0.2; P[I.T + 2] *= 0.3; P[I.BR + 2] *= 0.5; }
/** L'allure propre à chacun, par-dessus tout le reste : buste tourné, tête penchée, jambes plus ou moins ouvertes, mains plus hautes ou plus basses. */
export function nuancer(P, q, w, mainsAussi) {
  P[I.T + 1] += (q.c - 0.5) * 0.3 * w; P[I.T] += (q.b - 0.5) * 0.09 * w; P[I.H + 1] += (0.5 - q.a) * 0.34 * w; P[I.H + 2] += (q.d - 0.5) * 0.2 * w; P[I.H] += (q.a - 0.5) * 0.14 * w;
  if (mainsAussi) { const y = (q.d - 0.5) * 0.09 * w, z = (q.b - 0.5) * 0.05 * w; P[I.BRASG + 1] += y; P[I.BRASD + 1] += y; P[I.BRASG + 2] += z; P[I.BRASD + 2] += z; }
}
/** Debout, sans rien faire. */
export function porterRepos(P, t, c) {
  const q = c.port; if (!q) return;
  mains(P, t, c, 1); nuancer(P, q, 1.3, true); P[I.JAMBEG] += (q.b - 0.35) * 0.05; P[I.JAMBED] -= (q.b - 0.35) * 0.05; P[I.JAMBEG + 2] += (q.c - 0.5) * 0.1; P[I.JAMBED + 2] -= (q.c - 0.5) * 0.1;
  const s = q.c > 0.5 ? 1 : -1, g = s > 0 ? I.JAMBEG : I.JAMBED, h = s > 0 ? I.JAMBED : I.JAMBEG;
  if (q.pied === 1) { P[g + 2] += 0.13 + 0.05 * q.d; P[g] += s * 0.02; P[h + 2] -= 0.05; P[I.B] -= 0.025 * s; P[I.BR + 2] -= 0.04 * s; P[I.T + 2] += 0.035 * s; } // une jambe en avant, le poids sur l'autre
  else if (q.pied === 2) { P[I.JAMBEG] += 0.055; P[I.JAMBED] -= 0.055; P[I.B + 1] -= 0.012; P[I.JAMBEG + 4] += 0.15; P[I.JAMBED + 4] -= 0.15; } // bien campé
  else if (q.pied === 3) { P[g + 4] += s * 0.55; P[g + 2] -= 0.05; P[I.BR + 1] += 0.09 * s; } // un pied en dehors
  else if (q.pied === 4) { P[I.JAMBEG] -= 0.035; P[I.JAMBED] += 0.035; } // les pieds joints
  P[I.H + 2] += (q.b - 0.5) * 0.2; P[I.H] += (q.d - 0.45) * 0.17; P[I.H + 1] += (q.a - 0.5) * 0.3; P[I.T + 1] += (q.c - 0.5) * 0.17; P[I.V] += (q.d - 0.5) * 0.05; P[I.T + 2] += (q.a - 0.5) * 0.05; porterDroit(P, q);
}
/** En marchant : certains gardent une main au dos, à la ceinture ou au voile ; chacun a son port de tête. */
export function porterMarche(P, t, c, course) {
  const q = c.port; if (!q) return; const w = 0.9 * (1 - course);
  if (w > 0.01 && !(q.couvert && q.mains === 6 && !q.tient) && ((q.tient && q.tient !== 'droit') || q.mains === 3 || q.mains === 4 || q.mains === 6 || q.mains === 8 || q.mains === 5 || q.mains === 7 || q.mains === 9)) mains(P, t, c, w);
  P[I.H + 2] += (q.b - 0.5) * 0.12; P[I.H] += (q.d - 0.4) * 0.14; P[I.T] += (q.d - 0.5) * 0.08; P[I.T + 2] *= 0.7 + 1.1 * q.a; P[I.B] *= 0.7 + 0.9 * q.c;
  nuancer(P, q, 1.35 * (1 - course), false);
  const ampli = 0.55 + 0.9 * q.a; for (const k of [I.BRASG, I.BRASD]) P[k + 2] = 0.03 + (P[k + 2] - 0.03) * (q.mains ? 0.75 : ampli);
  porterDroit(P, q);
}
/** Assis : les mains aux genoux, jointes, un coude au genou ; le dos plus ou moins rond. */
export function porterAssis(P, t, h, c) {
  const q = c.port; if (!q) return; const m = q.mains % 5, s = q.a > 0.5 ? 1 : -1;
  if (m === 1) { main(P, 1, 0.04, 1.03, 0.25 + c.saillie, 0.55, -0.7, -0.35, 0, 0, -0.3, 0.4); main(P, -1, 0.03, 1.02, 0.275 + c.saillie, 0.55, -0.7, -0.35, 0, 0, -0.3, 0.45); }
  else if (m === 2) { P[I.V] += 0.2; P[I.T] += 0.1; P[I.H] -= 0.12; main(P, s, 0.09, 1.38, 0.22, 0.7, -1, 0.1, 0, 0.4, -0.2, 0.6); } // la joue dans la main
  else if (m === 3 && !q.couvert) { P[I.BR] -= 0.1; P[I.V] -= 0.06; main(P, s, 0.3, 0.885, -0.13, 0.8, 0.2, -0.6, 0, 0.3, 0, 0.1); } // appuyé en arrière sur une main, sauf sous un manteau : elle le percerait
  else if (m === 4) main(P, s, 0.02, 1.12, 0.22 + c.saillie, 0.9, -0.5, 0, 0, 0, -0.1, 0.4);
  P[I.V] += (q.d - 0.4) * 0.16; P[I.H + 2] += (q.b - 0.5) * 0.18; P[I.H + 1] += (q.a - 0.5) * 0.4; P[I.T + 1] += (q.c - 0.5) * 0.2;
}
