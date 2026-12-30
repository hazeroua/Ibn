// La mosquée de quartier où l'on entre, rue des Andalous : trois nefs basses, six colonnes de remploi, un mihrab de chaux et de plâtre.
// [H] des dizaines d'oratoires dans la Tunis hafside ; [F] celui-ci. Elle prend la place d'une maison : la rue et ses voisines ne bougent pas.
// Repère local : x le long de la façade, z vers la rue, y = 0 au sol. Le mur de prière est au bout -x, à onze degrés près le plein sud du jeu.
import { C, alea, ton } from './outils.js';
import * as E from './elements.js';
import { lutrin } from './interieurs.js';
import { mq, ouvrirAtelier } from './mosquee_atelier.js';
import { TOURNE_MUR, TOURNE_SOL } from './mosquee_matieres.js';
import { choisirColonne } from './mosquee_colonnes.js';
import { dallage, natte, nattesDeMur, solPlat, tapisLaine } from './mosquee_nattes.js';
import { niche } from './mosquee_mihrab.js';
import { arcFer, claustra, coupoleInterieure } from './mosquee_salle.js';
import { lampeVerre } from './mosquee_mobilier.js';

export const NOM = 'mosquée des Andalous';
/** Salle, en mètres locaux. `porte` : milieu de la porte ; `rangs` : lignes où l'on se tient, du mihrab vers le fond. */
export const PETITE = { x0: -4.95, x1: 5.6, z0: -4.3, z1: 4.3, haut: 5, porte: 1.65, coupole: -3.63, rangs: [-2.95, -1.65, -0.35, 0.95], imam: -4.1, colonnes: [] };
const { x0, x1, z0, z1, haut, porte } = PETITE, PAS = (x1 - x0) / 4, NEF = 1.45, IMP = 2.75, CHAUX = mq('chaux', 1.02), BAS = mq('chaux', 0.94);
for (let i = 1; i < 4; i++) for (const s of [-1, 1]) PETITE.colonnes.push({ x: x0 + i * PAS, z: s * NEF, i, s });

/** Maison dont elle prend la place : la grande maison sur rue la plus proche du point voulu. */
export function maisonCreusee(maisons) {
  let m = null, note = 1e9; for (const q of maisons) { if (!q.facade || q.l < 12 || q.l > 14 || q.p < 9.4 || q.p > 11) continue; const d = Math.hypot(q.x - 93.1, q.z - 21.4); if (d < note) { note = d; m = q; } }
  return note < 12 ? m : null;
}
/** Bâtit sans rien laisser : les tirages au sort de la ville gardent leur suite, la maison ne se voit pas. */
export function sansTrace(B, f) {
  const garde = { cases: B.cases, solides: B.solides, lampes: B.lampes, collisions: B.collisions, plantation: B.plantation }, q = B.q;
  Object.assign(B, { cases: new Map(), solides: [], lampes: [], collisions: null, plantation: null }); try { f(); } finally { Object.assign(B, garde); B.entrer(q); }
}

/** Les maisons de cœur d'îlot se chevauchent dans leurs murs ; ici cela se verrait de dedans : elles reculent d'autant, vers l'intérieur de l'îlot. */
function ecarter(m, maisons) {
  const c = Math.cos(m.a), s = Math.sin(m.a), a = m.l / 2 - 0.55, b = m.p / 2;
  for (const q of maisons) {
    if (q === m || q.facade || Math.hypot(q.x - m.x, q.z - m.z) > 16) continue; const C = Math.cos(q.a), S = Math.sin(q.a); let fond = -b;
    for (let i = 0; i <= 24; i++) for (let j = 0; j <= 24; j++) { const u = (i / 24 - 0.5) * (q.l + 0.4), v = (j / 24 - 0.5) * (q.p + 0.4), X = q.x + u * C + v * S - m.x, Z = q.z - u * S + v * C - m.z, x = X * c - Z * s, z = X * s + Z * c; if (Math.abs(x) < a && z > fond && z < b) fond = z; }
    const d = fond + b - 0.25; if (d > 0 && d < 3) { q.x -= s * d; q.z -= c * d; }
  }
}
/** Bâtit toutes les maisons ; celle dont la mosquée prend la place ne laisse que ses tirages, et une façade réservée au portail. */
export function maisonsEtMosquee(B, maisons, batir) {
  const c = maisonCreusee(maisons); if (c) ecarter(c, maisons); for (const m of maisons) if (m === c) { sansTrace(B, () => batir(m)); m.patio = false; m.mosquee = NOM; m.enduit = C.chaux; m.pris = [[porte - 2.9, porte + 2.9], [-m.l / 2, -2.6]]; } else batir(m);
}

/** Murs, salle et ce qui la garnit. Le portail, le minaret et la coupole du dehors sont dans mosquee_quartier.js. À appeler dans le repère de la maison. */
export function salleAndalous(B, m) {
  const A = ouvrirAtelier(B, { x0: m.x - 7, x1: m.x + 7, portee: 34 }), r = alea(1911);
  murs(B, A, m); plafond(B, A, m.h); colonnes(B, A); garnir(B, A, r); return A;
}

function murs(B, A, m) {
  const a = m.l / 2, b = m.p / 2, H = m.h + 0.6, g = A.g, pied = ton(C.chaux, 0.74), clair = ton(C.chaux, 1.02), teinte = (y) => (y < 1 ? pied : clair);
  /** Pan de mur : `dehors` et `dedans`, faces montrées de chaque côté. */
  const pan = (xa, xb, za, zb, ya, yb, dehors, dedans, plein = true) => {
    const x = (xa + xb) / 2, z = (za + zb) / 2, lx = xb - xa, lz = zb - za; if (dedans && ya < haut) g.boite(x, ya, z, lx, Math.min(yb, haut) - ya, lz, ya < 1 ? BAS : CHAUX, { haut: CHAUX, faces: dedans, arr: 0 });
    if (dehors) B.g.boite(x, ya, z, lx, yb - ya, lz, teinte(ya), { haut: clair, faces: dehors, arr: 0 }); if (plein) B.solide(x, ya, z, lx, yb - ya, lz);
  };
  // Façade : deux petites baies de part et d'autre du portail, la porte entre les deux
  const baies = [-3.2, 4.95], W = 0.4, y0 = 3.15, y1 = 4.4, coupes = [-a, baies[0] - W, baies[0] + W, porte - 1.2, porte + 1.2, baies[1] - W, baies[1] + W, a];
  for (let k = 0; k < 7; k++) {
    const u = coupes[k], v = coupes[k + 1]; if (k === 3) continue;
    if (k === 1 || k === 5) { pan(u, v, z1, b, 0, y0, 'S', 'NH'); pan(u, v, z1, b, y1, H, 'S', 'NB'); claustra(A, (u + v) / 2, y0, y1, b - 0.12, W, k === 1 ? 1 : 0); } else pan(u, v, z1, b, 0, H, 'S', 'NEO');
  }
  B.pose(porte, 0, (z1 + b) / 2); g.murArc({ l: 2.4, h: haut, e: b - z1, ouv: 1.7, hn: 2.05, n: 14, coul: BAS, haut: CHAUX, dedans: mq('chaux', 0.86), brise: 1 }); g.boite(0, 0.02, 0, 1.7, 0.03, b - z1 + 0.06, mq('marbre', 0.8), { faces: 'SNH', arr: 0.01 }); B.fin();
  pan(porte - 1.2, porte + 1.2, z1, b, 3.05, H, 'S', ''); for (const s of [-1, 1]) B.solide(porte + s * 1.025, 0, (z1 + b) / 2, 0.35, 3.05, b - z1);
  // Vantaux rabattus contre le mur, cloutés, un peu de travers
  for (const s of [-1, 1]) { B.pose(porte + s * 1.32, 0.04, z1 - 0.07, s * 0.05); const c = mq('bois', 1.4, null, TOURNE_MUR); g.boite(0, 0, 0, 0.84, 2.3, 0.055, c, { faces: 'EONHB', arr: 0.012 }); for (const y of [0.25, 1.1, 1.95]) { g.boite(0, y, -0.035, 0.8, 0.09, 0.03, mq('bois', 0.85), { faces: 'EONHB', arr: 0.008 }); for (let k = -3; k < 4; k++) A.d.boite(k * 0.115, y + 0.03, -0.055, 0.026, 0.026, 0.016, mq('laiton', 0.4), { faces: 'EONHB', arr: 0 }); } B.fin(); }
  pan(-a, a, -b, z0, 0, H, 'N', 'S'); pan(x1, a, z0, z1, 0, H, 'E', 'O');
  // Mur de prière, percé de la niche
  pan(-a, x0, z0, -0.8, 0, H, 'O', 'ES'); pan(-a, x0, 0.8, z1, 0, H, 'O', 'EN'); pan(-a, x0, -0.8, 0.8, 3.2, H, 'O', 'E'); pan(-a, -a + 0.08, -0.8, 0.8, 0, 3.2, 'O', 'E');
  for (const [x, z, lx, lz] of [[0, b - 0.13, m.l, 0.26], [0, 0.13 - b, m.l, 0.26], [a - 0.13, 0, 0.26, m.p - 0.52], [0.13 - a, 0, 0.26, m.p - 0.52]]) B.g.boite(x, m.h, z, lx, 0.6, lz, ton(C.chaux, 0.9), { haut: clair, faces: 'EOSNH', arr: 0.04 });
  B.g.quad([-a, m.h, b], [a, m.h, b], [a, m.h, -b], [-a, m.h, -b], ton(C.chaux, 0.84));
  dallage(A, x0, x1, z0, z1, [1, 0.94, 0.84], 0.74); solPlat(B, x0, x1, z0, z1);
}

function plafond(B, A, h) {
  const g = A.g, xc = PETITE.coupole, R = 1.14;
  for (const [za, zb, xa] of [[z0, -NEF, x0], [-NEF, NEF, x0 + PAS], [NEF, z1, x0]]) {
    g.quad([xa, haut, za], [x1, haut, za], [x1, haut, zb], [xa, haut, zb], mq('bois', 1.15, [1, 0.94, 0.85], TOURNE_SOL)); const n = Math.round((x1 - xa) / 0.52);
    for (let k = 0; k < n; k++) { const x = xa + (k + 0.5) * (x1 - xa) / n, c = mq('bois', 1.25 + ((k * 7) % 5) * 0.16, [1, 0.92, 0.82]); g.poutre([x, haut - 0.07, za], [x + ((k * 3) % 4 - 1.5) * 0.02, haut - 0.07, zb], 0.13, c); } // rondins de thuya, jamais droits
  }
  coupoleInterieure(A, xc, 0, R, NEF, { y0: haut, lx: PAS / 2 }); g.boite(x0 + PAS, haut - 0.02, 0, 0.3, 0.3, 2 * NEF, CHAUX, { faces: 'EOB', arr: 0 });
  // Le toit arrête le ciel ; la coupole en laisse passer
  const toit = (xa, xb, za, zb, jour) => { B.solide((xa + xb) / 2, haut + 0.15, (za + zb) / 2, xb - xa, h - haut - 0.15, zb - za); if (jour) B.ajoure(jour); };
  toit(x0 + PAS, x1, z0, z1); toit(x0, x0 + PAS, z0, -NEF); toit(x0, x0 + PAS, NEF, z1); // sous la coupole, rien : ses baies laissent tomber le jour sur le mihrab
}

/** Deux files de trois colonnes, toutes de provenance différente, et leurs arcs vers le mihrab. */
function colonnes(B, A) {
  const g = A.g, faites = [], h = (i, j) => { const v = Math.sin(i * 41.3 + j * 17.9) * 43758.5; return v - Math.floor(v); };
  for (const c of PETITE.colonnes) {
    const p = B.monde(c.x, 0, c.z), k = choisirColonne({ x: p.x, z: p.z, r: 0.15 + 0.03 * h(c.i, c.s), t: h(c.i, c.s + 4), u: h(c.i + 7, c.s) }, p.y + 0.026, p.y + IMP - 0.18, faites); faites.push(k); k.x = p.x; k.z = p.z; A.colonnes.push(k);
    const q = mq(c.i % 2 ? 'travertin' : 'marbre', 0.9); g.boite(c.x, IMP - 0.18, c.z, 0.56, 0.18, 0.56, q, { faces: 'EOSNHB', arr: 0.022 }); B.rond(c.x, 0, c.z, k.r + 0.07, IMP);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) { B.pose(x0 + (i + 0.5) * PAS, IMP, s * NEF); arcFer(g, { l: PAS + 0.012, h: haut - IMP + 0.02, e: 0.42, R: 1.06 + 0.03 * h(i, s), coul: mq('chaux', 0.98 + 0.05 * h(i, s + 2)), haut: CHAUX, dedans: BAS, n: 22 }); B.fin(); }
    for (const x of [x0 + 0.1, x1 - 0.1]) g.boite(x, 0, s * NEF, 0.24, IMP, 0.52, BAS, { haut: CHAUX, faces: 'EOSN', arr: 0.03 });
    for (let i = 1; i < 4; i++) g.poutre([x0 + i * PAS, IMP + 0.03, s * NEF], [x0 + i * PAS, IMP + 0.05, s * z1], 0.11, mq('bois', 1.4 + 0.4 * h(i, s))); for (let i = 1; i < 4; i++) { g.boite(x0 + i * PAS, IMP - 0.1, s * (z1 - 0.11), 0.17, 0.09, 0.22, mq('bois', 1.2), { faces: 'EOSNB', arr: 0.02 }); g.boite(x0 + i * PAS, IMP - 0.17, s * (z1 - 0.07), 0.15, 0.075, 0.14, mq('bois', 1.05), { faces: 'EOSNB', arr: 0.02 }); } g.poutre([x0, IMP + 0.04, s * NEF], [x1, IMP + 0.04, s * NEF], 0.12, mq('bois', 1.6, null, TOURNE_SOL));
  }
  for (let i = 1; i < 4; i++) g.poutre([x0 + i * PAS, IMP + 0.04, -NEF], [x0 + i * PAS, IMP + 0.04, NEF], 0.12, mq('bois', 1.5));
}

function garnir(B, A, r) {
  B.pose(x0 + 0.01, 0, 0, Math.PI / 2); niche(A, { R: 0.66, y1: 1.95, large: 2.5, haut: 3.3, riche: false }); B.fin();
  // Nattes en travers des nefs ; le passage de la porte est râpé, on y a mis les plus vieilles
  for (let k = 0; k < 8; k++) { const x = -4.3 + k * 1.3; for (const [zc, l] of [[-2.88, 2.9], [0, 3.05], [2.88, 2.9]]) { if (k === 7 && r() < 0.5) continue; natte(A, r, { x: x + (r() - 0.5) * 0.08, z: zc + (r() - 0.5) * 0.08, l, w: 1.3 * (0.95 + r() * 0.12), a: Math.PI / 2 + (r() - 0.5) * 0.05, y: 0.036 + (k % 3) * 0.0035 + r() * 0.002 }); } }
  tapisLaine(A, r, { x: PETITE.imam + 0.15, z: 0, w: 1.1, l: 1.7, a: Math.PI / 2 + 0.03, y: 0.051 }); tapisLaine(A, r, { x: -1.9, z: 2.9, w: 1, l: 1.8, a: 0.05, y: 0.051 });
  nattesDeMur(A, r, x0 + 0.01, -2.85, 2.7, Math.PI / 2); nattesDeMur(A, r, x0 + 0.01, 2.85, 2.7, Math.PI / 2); nattesDeMur(A, r, 0.3, z0 + 0.01, 10.2, 0);
  for (const [x, z, y] of [[PETITE.coupole, 0, 2.75], [-0.99, 0, 2.5], [1.65, 0, 2.55], [-1, -2.9, 2.4], [1.65, 2.9, 2.5], [4.2, -2.9, 2.4]]) lampeVerre(B, A, r, x, y, z, x < -3 ? 7.4 : haut, 2.3);
  // Niche à livres creusée au plâtre, lutrin, coffre, gargoulette et son gobelet, balai de palme, planchettes d'écoliers
  { const g = A.g, y = 1.25, X = x1 - 0.01; for (const [Y, Z, h, l] of [[y, 0, 0.05, 1.5], [y + 0.95, 0, 0.09, 1.5], [y, -0.72, 0.95, 0.09], [y, 0.72, 0.95, 0.09], [y + 0.46, 0, 0.04, 1.4]]) g.boite(X - 0.12, Y, Z, 0.24, h, l, mq('chaux', 1), { faces: 'EOSNHB', arr: 0.012 }); for (const Y of [y + 0.05, y + 0.5]) for (let z = -0.56; z < 0.6; z += 0.27) if (r() < 0.75) for (let k = 0, h = Y, n = 1 + Math.floor(r() * 3); k < n; k++) { const e = 0.035 + r() * 0.03, c = r.parmi([C.grenat, C.vertPorte, C.terre, 0x5a3a2a, C.indigo]); B.pose(X - 0.13, h, z, (r() - 0.5) * 0.3); B.d.boite(0, 0, 0, 0.2, e, 0.22, c, { arr: 0.005 }); B.d.boite(-0.008, e * 0.18, 0, 0.195, e * 0.64, 0.21, C.blanc, { faces: 'OSN', arr: 0 }); B.fin(); h += e; } }
  lutrin(B, 3.6, 0.05, -1.05, 1.9); B.pose(5.35, 0.04, -3.2, -Math.PI / 2); E.coffre(B, 1.1, 0.55, 0.5, ton(C.bois, 0.8), ton(C.laiton, 0.7)); B.solide(0, 0, 0, 1.1, 0.55, 0.5); B.fin();
  E.jarre(B, 5.3, 0.04, 3.3, 0.72, 0x9a7354); B.rond(5.3, 0, 3.3, 0.26, 0.7); B.d.tour(5, 0.045, 3.75, [[0.03, 0, C.cuivre], [0.042, 0.07, C.cuivre], [0.034, 0.066, C.ombre], [0, 0.01, C.ombre]], 9, C.cuivre);
  B.d.poutre([5.2, 0.05, 1.9], [5.62, 1.2, 2.1], 0.026, C.boisClair); for (let k = 0; k < 9; k++) B.d.poutre([5.2, 0.2, 1.9], [5.05 + k * 0.03, 0.05, 1.8 + (k % 3) * 0.05], 0.014, C.paille);
  const c = PETITE.colonnes[4]; for (let k = 0; k < 3; k++) { B.pose(c.x + 0.33 + k * 0.045, 0.24, c.z + (r() - 0.5) * 0.12, 0.1 * k, 0, 0.2 + k * 0.05); B.d.boite(0, -0.19, 0, 0.016, 0.4, 0.25, [C.boisClair, C.bois, C.sable][k], { arr: 0.006 }); B.fin(); }
  for (let k = 0; k < 22; k++) { const a = k * 0.29, R = 0.07 + 0.02 * Math.sin(a * 3); E.bille(B.f, -2.1 + Math.cos(a) * R, 0.062, -1.9 + Math.sin(a) * R * 1.5, 0.009, C.boisSombre, 5); } // un chapelet oublié
}
