// Ce qui garnit la Zitouna : lampes de verre, livres, claire-voie des femmes, et ce que les gens y laissent. Mihrab et chaire :
// mosquee_mihrab.js ; nattes : mosquee_nattes.js.
// Aucun texte nulle part : motifs géométriques et floraux seulement. [P] nattes, lampes et place des livres ; [H] mihrab, chaire de bois.
import { C, alea, de, ton } from './outils.js';
import * as E from './elements.js';
import { lutrin } from './interieurs.js';
import { mq } from './mosquee_atelier.js';
import { chaire, niche } from './mosquee_mihrab.js';
import { nattes, nattesDeMur } from './mosquee_nattes.js';
import { CHAIRE, COLONNES, FEMMES, LIGNES, MIHRAB, NEFS, SALLE } from './mosquee_plan.js';

const JONC = [0xb09a70, 0xa28a60, 0xb9a47c, 0x99835a].map((c) => de(c, 'tapis'));

export function mobilier(B, A) {
  const r = alea(737), m = alea(411); nattes(A);
  A.en(MIHRAB.x); B.pose(MIHRAB.x, 0, MIHRAB.z - 0.02, Math.PI); niche(A, {}); B.solide(0, 0, 0.1, 3.1, 3.9, 0.2); B.fin();
  chaire(A, B, CHAIRE); lampes(B, A, r); clairevoie(B); livresEtCoffres(B, r); oublis(B, r); petitesChoses(B, A, m);
  for (const n of NEFS) if (!n.axiale && Math.abs(n.cx - CHAIRE.x) > 1.4) nattesDeMur(A, m, n.cx, SALLE.z1, n.l, Math.PI); nattesDeMur(A, m, SALLE.x0, 13.5, 14, Math.PI / 2); for (const [z, l] of [[0.6, 3.2], [5.8, 2.6], [11.2, 4.4], [17.4, 4]]) nattesDeMur(A, m, SALLE.x1, z, l, -Math.PI / 2);
}

const VERRES = [[0.62, 0.78, 0.66], [0.72, 0.8, 0.78], [0.8, 0.74, 0.5], [0.5, 0.68, 0.7]];
/** Une lampe : pied, panse, col évasé, trois chaînettes et sa flamme, pendue de `haut` à la hauteur y. */
export function lampeVerre(B, A, r, x, y, z, haut, force = 2.1) {
  const fer = mq('noir', 0.3), laiton = mq('laiton', 0.55), v = r.parmi(VERRES), e = 0.9 + r() * 0.3, V = (k) => mq('verre', k, v), g = A.g; g.poutre([x, y + 0.5, z], [x, haut, z], 0.016, fer);
    A.d.tour(x, y + 0.48, z, [[0.012, 0], [0.05, 0.02], [0.02, 0.05], [0.012, 0.09]], 8, laiton); for (let i = 0; i < 3; i++) { const a = i * 2.094 + x; A.d.poutre([x, y + 0.5, z], [x + Math.cos(a) * 0.125 * e, y + 0.17, z + Math.sin(a) * 0.125 * e], 0.008, laiton); }
    // Pied, panse, col évasé ; l'huile se devine au fond
    g.tour(x, y - 0.04, z, [[0, -0.02, V(0.5)], [0.045 * e, 0, V(0.5)], [0.02, 0.03, V(0.5)], [0.085 * e, 0.075, V(0.62)], [0.112 * e, 0.13, V(0.75)], [0.085 * e, 0.175, V(0.7)], [0.06 * e, 0.195, V(0.7)], [0.1 * e, 0.25, V(0.9)], [0.142 * e, 0.3, V(1.1)]], 14, V(0.8), 0, 2); g.tour(x, y - 0.04, z, [[0.14 * e, 0.3, V(1)], [0.09 * e, 0.24, V(0.7)], [0, 0.21, mq('verre', 0.4, [0.9, 0.6, 0.2])]], 14, V(0.8));
    B.chez(x, z, () => { B.l.tour(x, y + 0.2, z, [[0.012, 0, ton(0xffb45a, 0.9)], [0.022, 0.03, ton(0xffb45a, 2.4)], [0.013, 0.085, ton(0xffd28a, 3)], [0, 0.135, ton(0xffd28a, 2)]], 6, 0xffb45a); B.lampe(x, y + 0.1, z, force); });
}
/** Lampes de verre à huile, suspendues aux tirants par trois chaînettes ; une couronne de lampes devant le mihrab. */
function lampes(B, A, r) {
  const verres = VERRES, fer = mq('noir', 0.3), laiton = mq('laiton', 0.55);
  const lampe = (x, y, z, haut) => { A.lampes.push({ x, z, force: 1 }); lampeVerre(B, A.en(x), r, x, y, z, haut); };
  for (let i = 1; i < 14; i++) for (let j = 0; j < 5; j++) { if ((i + j) % 2 || NEFS[i].axiale) continue; lampe(NEFS[i].cx + (r() - 0.5) * 0.1, 2.66 + r() * 0.22, SALLE.z0 + (j + 0.5) * 3.48, 6.1); }
  for (let j = 0; j < 5; j++) lampe(SALLE.axe, 3.2, SALLE.z0 + (j + 0.5) * 3.48, j ? 7.95 : 11);
  // Couronne : cercle de laiton et dix godets de verre
  const { x } = MIHRAB, z = LIGNES[4] + 2.2, y = 3.7, R = 0.75, g = A.en(x).g, p = (i, n, h = 0, k = 1) => [x + Math.cos(i / n * 6.2832) * R * k, y + h, z + Math.sin(i / n * 6.2832) * R * k]; A.lampes.push({ x, z, force: 2 });
  for (let i = 0; i < 36; i++) { g.poutre(p(i, 36), p(i + 1, 36), 0.03, laiton); g.poutre(p(i, 36, 0.09), p(i + 1, 36, 0.09), 0.018, laiton); A.d.poutre(p(i, 36), p(i + (i % 2 ? 1 : -1), 36, 0.09), 0.01, laiton); } for (let i = 0; i < 4; i++) g.poutre(p(i, 4, 0.09), [x, y + 1.4, z], 0.012, fer); g.poutre([x, y + 1.4, z], [x, 11, z], 0.022, fer); g.tour(x, y + 1.36, z, [[0, 0], [0.06, 0.03], [0.02, 0.08]], 10, laiton);
  for (let i = 0; i < 10; i++) { const q = p(i + 0.4, 10), v = verres[i % 4]; g.tour(q[0], q[1] - 0.04, q[2], [[0, -0.05], [0.02, -0.03], [0.045, 0.03], [0.06, 0.12]], 10, mq('verre', 0.8, v)); B.chez(x, z, () => B.l.tour(q[0], q[1] + 0.05, q[2], [[0.016, 0, ton(0xffb45a, 2)], [0.02, 0.03, ton(0xffb45a, 2.4)], [0, 0.1, ton(0xffd28a, 3)]], 5, 0xffb45a)); }
  B.chez(x, z, () => B.lampe(x, y, z, 9));
}

/** Claire-voie de bois : derrière, les femmes ont leurs rangs, avec leur propre passage par la galerie. */
function clairevoie(B) {
  const { x0, x1, z0, z1 } = FEMMES, b = de(0x6b4c33, 'bois'), h = 1.55;
  const pan = (ax, az, bx, bz) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 1.7), a = Math.atan2(-(bz - az), bx - ax);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, l = L / n; B.chez(x, z, () => { B.pose(x, 0, z, a); for (const y of [0.08, 0.72, h - 0.07]) B.g.boite(0, y, 0, l, 0.07, 0.06, b, { faces: 'SNHB', arr: 0 }); B.g.boite(-l / 2, 0, 0, 0.09, h + 0.08, 0.09, b, { arr: 0.012 }); const m = Math.round(l / 0.105); for (let k = 1; k < m; k++) B.d.boite(-l / 2 + k * l / m, 0.1, 0, 0.035, h - 0.12, 0.03, ton(b, 0.85 + (k % 3) * 0.1), { faces: 'EOSN', arr: 0 }); B.solide(0, 0, 0, l, h, 0.1).ajoure(0.55); B.fin(); }); }
  };
  pan(x0, z1, x1, z1); pan(x1, z1, x1, z0 + 1.7);
}

/** Livres au pied des colonnes du fond, lutrins bas, coffres des nattes et de l'huile. */
function livresEtCoffres(B, r) {
  const livre = (x, y, z, a) => { B.pose(x, y, z, a); const c = r.parmi([C.grenat, C.vertPorte, C.terre, 0x5a3a2a, C.indigo]), e = 0.035 + r() * 0.03; B.d.boite(0, 0, 0, 0.21, e, 0.29, c, { arr: 0.006 }); B.d.boite(0.012, e * 0.18, 0, 0.2, e * 0.64, 0.275, C.blanc, { faces: 'ESN', arr: 0 }); B.fin(); return e; };
  // Niches à livres dans le mur est, là où se tiennent les cercles d'étude
  for (const z of [3.6, 8, 14.4]) B.chez(SALLE.x1, z, () => {
    B.pose(SALLE.x1 - 0.02, 0, z, -Math.PI / 2); for (const s of [-1, 1]) B.d.boite(s * 0.86, 0, 0.17, 0.06, 2.24, 0.35, ton(C.bois, 0.8), { arr: 0.008 }); B.d.boite(0, 0, 0.16, 1.66, 0.35, 0.3, ton(C.bois, 0.7), { faces: 'S', arr: 0 }); B.d.boite(0, 2.1, 0.33, 1.66, 0.13, 0.03, ton(C.bois, 0.8), { faces: 'SB', arr: 0 }); B.d.boite(0, 2.2, 0.18, 1.86, 0.08, 0.4, ton(C.bois, 0.95), { arr: 0.02 }); B.d.boite(0, 2.25, 0.18, 1.94, 0.06, 0.45, ton(C.bois, 0.8), { arr: 0.01 }); B.d.quad([-0.83, 0.37, 0.02], [0.83, 0.37, 0.02], [0.83, 2.23, 0.02], [-0.83, 2.23, 0.02], ton(C.boisSombre, 0.4)); B.solide(0, 0, 0.17, 1.7, 2.3, 0.34);
    for (let j = 0; j < 4; j++) { const y = 0.35 + j * 0.46; B.d.boite(0, y, 0.17, 1.66, 0.045, 0.33, C.bois, { faces: 'SHB', arr: 0 }); for (let u = -0.68; u < 0.62; u += 0.3) if (r() < 0.8) { let h = y + 0.05; for (let k = 0, nb = 1 + Math.floor(r() * 4); k < nb; k++) h += livre(u, h, 0.17, (r() - 0.5) * 0.3); } }
    B.fin();
  });
  for (const [x, z, a] of [[3.4, 4.4, 1.2], [2.2, 9.9, -0.6], [6.7, 11.5, 2], [-41.6, 12.4, 0.5], [-24.6, 20.4, 0.1], [-12.9, 20.5, -0.15]]) B.chez(x, z, () => { lutrin(B, x, 0.05, z, a); });
  for (const [x, z, a, l] of [[8.1, 18.6, -Math.PI / 2, 1.3], [-44.7, 19.2, Math.PI / 2, 1.5], [-44.7, 16.9, Math.PI / 2, 1.1]]) B.chez(x, z, () => { B.pose(x, 0.04, z, a); E.coffre(B, l, 0.62, 0.55, ton(C.bois, 0.8), ton(C.laiton, 0.7)); B.solide(0, 0, 0, l, 0.6, 0.55); B.fin(); });
  for (const [x, z] of [[4.2, 3.9], [1.6, 10.4], [7.6, 12]]) B.chez(x, z, () => { let h = 0.05; for (let k = 0; k < 3; k++) h += livre(x, h, z, r() * 0.8); });
}

/** De quoi boire, de quoi écrire, et les traces d'un pigeon. */
function petitesChoses(B, A, r) {
  const pres = (i, j) => COLONNES.find((c) => c.i === i && c.j === j), Y = 0.055;
  // L'eau fraîche : deux gargoulettes suantes sur leur support, un gobelet au bout d'une ficelle, la natte tachée
  for (const [x, z] of [[7.9, 1.9], [-23.9, 0.1], [-44.5, 9.2]]) B.chez(x, z, () => {
    for (const s of [-0.26, 0.26]) for (const q of [-0.16, 0.16]) B.d.poutre([x + q, Y, z + s - 0.2], [x + q * 0.8, 0.42, z + s * 0.9], 0.04, C.bois); for (const s of [-0.24, 0.24]) { B.d.boite(x, 0.38, z + s, 0.42, 0.045, 0.42, C.bois, { arr: 0.01 }); E.jarre(B, x, 0.42, z + s, 0.46, s < 0 ? 0xa07a58 : 0x8a6248); } B.solide(x, 0, z, 0.5, 0.8, 0.95);
    B.d.tour(x + 0.3, Y, z + 0.5, [[0.03, 0, C.cuivre], [0.042, 0.07, C.cuivre], [0.034, 0.066, C.ombre], [0, 0.01, C.ombre]], 9, C.cuivre);
  });
  // Planchettes d'écoliers lavées, contre leur colonne ; calames et encrier. Rien n'y est écrit
  for (const [i, j, n] of [[11, 1, 4], [4, 2, 2], [6, 3, 3]]) { const c = pres(i, j); B.chez(c.x, c.z, () => { for (let k = 0; k < n; k++) { B.pose(c.x + 0.34 + k * 0.045, Y + 0.19, c.z + 0.1 + (r() - 0.5) * 0.16, (r() - 0.5) * 0.3, 0, 0.2 + k * 0.05); B.d.boite(0, -0.19, 0, 0.016, 0.4 + r() * 0.05, 0.25, [C.boisClair, C.bois, C.sable][k % 3], { arr: 0.006 }); B.d.boite(0, 0.2, 0, 0.016, 0.07, 0.07, C.bois, { arr: 0.006 }); B.fin(); } B.d.tour(c.x + 0.45, Y, c.z - 0.3, [[0.034, 0, C.terre], [0.04, 0.03, C.terre], [0.022, 0.045, C.terre], [0, 0.02, C.ombre]], 9, C.terre); for (let k = 0; k < 3; k++) B.d.poutre([c.x + 0.52, Y + 0.006, c.z - 0.36 + k * 0.03], [c.x + 0.66, Y + 0.006, c.z - 0.3 + k * 0.05], 0.007, C.paille); }); }
  // Sous les tirants où nichent les pigeons : quelques plumes grises, et le balai de palme du gardien, posé là
  for (let k = 0; k < 5; k++) { const x = NEFS[10].x0 + 0.4 + (r() - 0.5) * 1.4, z = 1.1 + (r() - 0.5) * 1.6, a = r() * 6.28, l = 0.07 + r() * 0.05, c = Math.cos(a), s = Math.sin(a), g = mq('chaux', 0.5 + r() * 0.3, [0.8, 0.86, 0.95]); const P = (u, v, h) => [x + c * u * l - s * v, Y + 0.004 + h, z + s * u * l + c * v]; A.tisser(P(0, 0.012, 0), P(1, 0.004, 0.012), P(1, -0.004, 0.012), P(0, -0.012, 0), [0, 0], [0.1, 0], [0.1, 0.02], [0, 0.02], g); }
  { const c = pres(9, 0); B.chez(c.x, c.z, () => { B.d.poutre([c.x - 0.5, Y, c.z - 0.5], [c.x - c.r - 0.02, 1.15, c.z - 0.06], 0.026, C.boisClair); for (let k = 0; k < 9; k++) B.d.poutre([c.x - 0.5, Y + 0.16, c.z - 0.48], [c.x - 0.62 + k * 0.03, Y, c.z - 0.56 + (k % 3) * 0.05], 0.014, C.paille); }); }
  // Un manteau plié qui garde une place, une paire de babouches qu'on n'a pas osé laisser dehors
  for (const [x, z, a, k] of [[-14.2, 14.75, 0.2, 0x6a5a48], [-29.1, 17.2, -0.4, 0x7d7a70]]) B.chez(x, z, () => { B.pose(x, Y, z, a); for (let q = 0; q < 3; q++) B.d.boite((q - 1) * 0.008, q * 0.032, 0, 0.34 - q * 0.02, 0.032, 0.26 - q * 0.015, ton(k, 0.85 + q * 0.12), { arr: 0.013 }); B.fin(); });
}

/** Ce qu'on laisse, ce qu'on répare, ce qui s'use [couches 4 et 5 de la section 10]. */
function oublis(B, r) {
  // Rouleaux de nattes neuves contre le mur ouest ; l'échelle, la cruche d'huile et l'entonnoir du gardien des lampes
  B.chez(-44.4, 12, () => { for (let i = 0; i < 4; i++) B.d.poutre([-44.8 + (i % 3) * 0.3, 0.17 + Math.floor(i / 3) * 0.25, 10.6], [-44.8 + (i % 3) * 0.3 + (i > 2 ? 0.15 : 0), 0.17 + Math.floor(i / 3) * 0.25, 12.4 + r() * 0.2], 0.3, JONC[i % 4]); });
  B.chez(-34.6, 20.8, () => {
    for (const s of [-0.24, 0.24]) B.d.poutre([-34.6 + s, 0.05, 19.7], [-34.6 + s * 0.8, 3.7, 21.1], 0.055, C.bois); for (let i = 1; i < 11; i++) { const t = i / 11; B.d.poutre([-34.85, 0.05 + t * 3.65, 19.7 + t * 1.4], [-34.35, 0.05 + t * 3.65, 19.7 + t * 1.4], 0.035, C.boisClair); }
    E.jarre(B, -33.8, 0.05, 20.6, 0.62, 0x8a5f45); B.d.tour(-33.45, 0.05, 20.2, [[0.07, 0, C.cuivre], [0.1, 0.1, C.cuivre], [0.05, 0.2, C.cuivre], [0.07, 0.25, C.laiton]], 18, C.cuivre); B.d.boite(-33.1, 0.05, 20.6, 0.3, 0.012, 0.22, C.blanc, { arr: 0 });
  });
  // Chapelets, un bâton de vieil homme contre une colonne, un châle oublié, une planchette d'écolier
  const pres = (i, j) => COLONNES.find((c) => c.i === i && c.j === j); let c = pres(10, 1);
  B.chez(c.x, c.z, () => { B.d.poutre([c.x + 0.42, 0.05, c.z + 0.3], [c.x + c.r + 0.02, 1.25, c.z + 0.04], 0.034, C.bois); });
  c = pres(12, 2); B.chez(c.x, c.z, () => { B.d.tour(c.x + 0.5, 0.05, c.z - 0.2, [[0.2, 0, 0x6a5a6a], [0.17, 0.05, 0x77677a], [0.06, 0.07, 0x5e4f60], [0, 0.06, 0x5e4f60]], 9, 0x6a5a6a, 0.4); });
  c = pres(13, 3); B.chez(c.x, c.z, () => { B.pose(c.x - 0.42, 0.2, c.z, 0, 0, 0.35); B.d.boite(0, -0.15, 0, 0.02, 0.38, 0.24, C.boisClair, { arr: 0.006 }); B.fin(); });
  for (const [i, j] of [[9, 0], [5, 3], [3, 4]]) { c = pres(i, j); B.chez(c.x, c.z, () => { for (let k = 0; k < 22; k++) { const a = k * 0.29, R = 0.07 + 0.02 * Math.sin(a * 3); E.bille(B.f, c.x + 0.4 + Math.cos(a) * R, 0.062, c.z - 0.34 + Math.sin(a) * R * 1.5, 0.009, C.boisSombre, 5); } }); }
}
