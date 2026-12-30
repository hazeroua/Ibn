/**
 * Ce qu'une armée laisse derrière elle : foyers, couches de paille tassée, abris d'épines, piquets arrachés, lignes à chevaux.
 * Chaque objet : (A, options), base en y = 0. Statut [P].
 */
import { fbm } from '../../coeur/hasard.js';
import { lisse, meler, ton } from '../damas/mailleur.js';
import { MAT as m } from './etabli.js';
import { OBJETS as O } from './catalogue.js';

const PI2 = Math.PI * 2, PIERRES = [0x9a8768, 0x8a7a60, 0xa89474, 0x7c6e5a], CORDE = 0x7d6a48, BOIS = 0x5a4632;

/**
 * Un feu éteint : terre roussie, cendre, tisons, cercle de pierres.
 * forme : rond | double (deux rangs) | fosse (creusé, terre rejetée autour) | abri (grandes pierres du côté du vent) | petit
 * pousse : part des pierres écartées à coups de pied.
 */
export function foyer_eteint(A, { forme = 'rond', k = 0.62, pousse = 0.12, tisons = 5, vent = 0 } = {}) {
  const g = A.r(0, 60), loin = A.finesse > 1; if (forme === 'petit') k *= 0.72;
  A.matiere(m.terre).nappe(loin ? 12 : 22, 3, (u, v) => { const a = u * PI2, q = k * (0.8 + 1.5 * v * (1 + 0.35 * fbm(Math.cos(a) * 2 + g, Math.sin(a) * 2, 2))); return [Math.cos(a) * q, 0.022 - 0.03 * v * v, Math.sin(a) * q]; }, (x, y, z, u, v) => meler(0x1c1712, 0x6d5a42, lisse(0.1, 0.95, v + 0.3 * fbm(x * 4 + g, z * 4, 2))));
  A.matiere(m.sable).nappe(loin ? 12 : 20, loin ? 4 : 8, (u, v) => { const a = u * PI2, q = k * v * (1 + 0.16 * fbm(Math.cos(a) * 2 + g, Math.sin(a) * 2, 2)); return [Math.cos(a) * q, 0.03 + (forme === 'fosse' ? -0.02 : 0.05) * (1 - v * v) + 0.012 * fbm(a * 4, v * 8 + g, 2), Math.sin(a) * q]; }, (x, y, z, u, v) => meler(0xa39c90, 0x24201d, lisse(0.35, 1, v + 0.55 * fbm(x * 6 + g, z * 6, 2))));
  if (forme === 'fosse') A.matiere(m.terre).nappe(loin ? 14 : 26, 5, (u, v) => { const a = u * PI2, q = k * (1.05 + 0.75 * v), b = 0.75 + 0.5 * fbm(Math.cos(a) * 2 + g, Math.sin(a) * 2 + 4, 2); return [Math.cos(a) * q, 0.17 * b * Math.sin(Math.PI * Math.min(1, v * 1.05)) - 0.01, Math.sin(a) * q]; }, (x, y) => ton(0x7a6244, 0.75 + 2.2 * y));
  // Les pierres : jamais deux fois la même, noircies du côté du feu
  const rangs = forme === 'double' ? 2 : 1, [, b, c, d] = A.sale; A.salir(0.12, 0.4, d / 255);
  for (let j = 0; j < rangs; j++) for (let a = A.r(0, 1); a < PI2 + 0.2; ) {
    const grand = forme === 'abri' ? 1 + 0.9 * Math.max(0, Math.cos(a - vent)) : 1, t = k * A.r(0.16, 0.27) * grand * (j ? 0.8 : 1), pas = (t * 2.05) / k; if (a + pas * 0.5 > PI2 + 0.1) break;
    const parti = A.r() < pousse, q = k * (parti ? A.r(1.4, 2.1) : A.r(0.98, 1.1) + (forme === 'fosse' ? 0.3 : 0)), aa = a + pas * 0.5 + (parti ? A.r(-0.3, 0.3) : 0); a += pas * A.r(0.95, 1.15); if (parti && A.r() < 0.4) continue;
    const y = (forme === 'fosse' && !parti ? 0.1 : 0) + (j ? t * 0.95 : 0); A.poser(Math.cos(aa) * q, y, Math.sin(aa) * q, A.r(0, 6), A.r(-0.2, 0.2), A.r(-0.2, 0.2));
    A.matiere(m.pierre).masse(0, t * 0.42, 0, t * A.r(0.85, 1.25), t * A.r(0.6, 0.95) * (forme === 'abri' ? grand * 0.8 : 1), t * A.r(0.7, 1), ton(A.parmi(PIERRES), A.r(0.75, 1.15)), { n: loin ? 5 : 8, bosse: 0.3 }); A.fin();
  }
  A.sale = [0, b, c, d]; A.matiere(m.ecorce);
  for (let i = 0; i < tisons; i++) { const a = A.r(0, PI2), q = A.r(0.1, 0.5) * k, l = A.r(0.25, 0.6) * k; A.poser(Math.cos(a) * q, 0.09, Math.sin(a) * q, A.r(0, 6), A.r(-0.12, 0.12)); A.tube([[-l, 0, 0, 0.018], [0, 0.012, 0, A.r(0.028, 0.045)], [l, 0, 0.02, 0.025]], loin ? 4 : 7, (x) => ton(x > l * 0.55 ? 0x6a5640 : 0x1c1917, 1)); A.fin(); }
}

/** Couche d'un homme : paille (ou herbe, ou terre nue) tassée, avec le creux du corps. l : longueur. */
export function couche(A, { l = 1.75, w = 0.62, sorte = 'paille' } = {}) {
  const g = A.r(0, 90), loin = A.finesse > 1, c = { paille: 0xd8bd78, herbe: 0xb0a266, terre: 0x9a8262, alfa: 0xc4ae7a }[sorte] ?? 0xd8bd78, e = sorte === 'terre' ? 0.05 : 0.15, H = A.r(-0.06, 0.06);
  A.matiere(sorte === 'terre' ? m.terre : m.poil).nappe(loin ? 9 : 16, loin ? 3 : 6, (u, v) => {
    const a = u * PI2, q = v * (1 + 0.32 * fbm(Math.cos(a) * 2.2 + g, Math.sin(a) * 2.2, 2)), x = Math.cos(a) * w * 0.5 * q, z = Math.sin(a) * l * 0.5 * q, corps = Math.exp(-((x - H) ** 2) * 34 - z * z * 1.7);
    return [x, e * (1 - v ** 3) * (0.8 + 0.5 * fbm(x * 7 + g, z * 5, 2)) - e * 0.72 * corps + 0.012 - 0.025 * v ** 6, z];
  }, (x, y, z, u, v) => ton(c, Math.max(0.5, 0.82 + 2.4 * Math.max(0, y) + 0.4 * fbm(x * 12 + g, z * 4, 2) - 0.2 * v)));
  if (!loin && sorte !== 'terre') { A.poser(0, 0, 0).taille(w, 1, l * 0.62); O.brins(A, { k: 1, n: A.finesse ? 17 : 70, l: 0.22, couleur: c, h: 0.07 }); A.fin(); }
}

/** Abri d'épines en croissant : on tournait le dos au vent, et aux autres. Ouvert vers +z. */
export function epineux(A, { k = 2.2, ouvert = 1.5, h = 0.75 } = {}) {
  const n = A.finesse > 1 ? 9 : 16, brins = A.finesse > 1 ? 4 : A.finesse ? 7 : 11; A.matiere(m.bois);
  for (let i = 0; i < n; i++) {
    if (A.r() < 0.08) continue; const a = Math.PI / 2 + ouvert / 2 + ((i + A.r(0.2, 0.8)) / n) * (PI2 - ouvert), q = k * A.r(0.94, 1.08), x = Math.cos(a) * q, z = Math.sin(a) * q;
    for (let j = 0; j < brins; j++) { const b = A.r(0, PI2), l = A.r(0.35, 0.75), y = A.r(0.02, h * 0.55), dx = Math.cos(b) * l, dz = Math.sin(b) * l, e = (A.finesse > 1 ? 0.02 : 0.011) * A.r(0.7, 1.4), X = x + A.r(-0.2, 0.2), Z = z + A.r(-0.2, 0.2), H = A.r(0.1, h * 0.7); A.tube([[X, y, Z, e], [X + dx * 0.5, y + H * 0.7, Z + dz * 0.5, e * 0.8], [X + dx, y + H * 0.8, Z + dz, e * 0.35]], A.finesse > 1 ? 3 : 4, ton(0x6a5a44, A.r(0.6, 1.25))); }
  }
}

/** Piquet arraché : couché, bout pointu encore terreux ; à côté, le trou et sa motte. */
export function piquet_arrache(A, { h = 0.85, trou = true } = {}) {
  A.poser(0.3, 0.035, 0, A.r(-0.7, 0.7)); A.matiere(m.bois).tube([[-0.05, 0, 0, 0.004], [0.14, 0, 0, 0.034], [h, 0.012, 0, 0.032]], 6, (x) => ton(x < 0.3 ? 0x4e3c2c : 0x7a6248, 1)); A.fin(); if (!trou) return;
  A.matiere(m.terre).nappe(9, 3, (u, v) => { const a = u * PI2; return [Math.cos(a) * 0.15 * v, 0.045 * Math.sin(Math.PI * v) - 0.004 + (v ? 0 : 0.006), Math.sin(a) * 0.15 * v]; }, (x, y, z, u, v) => ton(v < 0.4 ? 0x2a2018 : 0x8a7050, 1));
}

/** Place d'un cheval à l'attache, tête vers -z : foin qui reste, sol gratté, crottin derrière. */
export function place_cheval(A, { foin = true } = {}) {
  if (foin && A.r() < 0.6) { A.poser(A.r(-0.2, 0.2), 0, -0.95); O.brins(A, { k: 0.32, n: A.finesse > 1 ? 6 : 16, l: 0.2, couleur: 0x8f7c46, h: 0.03 }); A.fin(); }
  if (A.finesse > 1) return; // de loin, une empreinte ne se voit pas
  for (const s of [-1, 1]) { A.poser(s * 0.17 + A.r(-0.05, 0.05), 0, -0.45 + A.r(-0.1, 0.1), A.r(-0.3, 0.3)); A.matiere(m.terre).nappe(7, 3, (u, v) => { const a = u * PI2; return [Math.cos(a) * 0.12 * v, 0.03 * Math.sin(Math.PI * v) * (Math.sin(a) > 0 ? 1.4 : 0.2) + 0.003, Math.sin(a) * 0.24 * v]; }, (x, y) => ton(0x5e4b38, 0.75 + 12 * Math.max(0, y))); A.fin(); }
  if (A.r() < 0.86) { A.poser(A.r(-0.15, 0.15), 0, 1.15 + A.r(-0.15, 0.2)).taille(A.r(1.5, 2)); O.crottin(A, { n: A.finesse > 1 ? 4 : 8 }); A.fin(); }
}

/** Galets alignés par dizaines. rangs : nombre de galets de chaque rang. Une baguette est restée au bout. */
export function galets(A, { rangs = [10, 10], pas = 0.13 } = {}) {
  A.matiere(m.pierre_lisse); rangs.forEach((n, j) => { for (let i = 0; i < n; i++) A.masse((i - 4.5) * pas + A.r(-0.012, 0.012), 0.016, j * pas * 1.35 + A.r(-0.012, 0.012), A.r(0.034, 0.048), A.r(0.022, 0.03), A.r(0.03, 0.04), ton(A.parmi([0xcfc6b4, 0xb8ab96, 0xd8d0c0]), A.r(0.8, 1.05)), { n: 8, bosse: 0.14 }); });
  A.matiere(m.bois).tube([[0.02, 0.012, rangs.length * pas * 1.35 + 0.02, 0.009], [0.55, 0.014, rangs.length * pas * 1.35 + 0.16, 0.006]], 5, 0x6e5a40);
}

/** Licol tranché d'un coup de couteau : la têtière, l'anneau, et le bout de longe trop net. */
export function licol_coupe(A) {
  const boucle = (x, z, rx, rz, y = 0.018) => A.matiere(m.cuir).tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * PI2; return [x + Math.cos(a) * rx, y + 0.012 * Math.sin(a * 2), z + Math.sin(a) * rz, 0.011]; }), 5, 0x7a3a28, { corde: 14 });
  boucle(0, 0, 0.17, 0.12); boucle(0.12, 0.13, 0.11, 0.09, 0.026); A.matiere(m.metal).tube(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * PI2; return [0.2 + Math.cos(a) * 0.035, 0.03, 0.05 + Math.sin(a) * 0.035, 0.006]; }), 5, 0x3a3734);
  A.matiere(m.cuir).tube([[0.23, 0.02, 0.05, 0.011], [0.42, 0.016, -0.02, 0.011], [0.56, 0.016, 0.1, 0.011], [0.71, 0.016, 0.08, 0.011]], 6, 0x7a3a28, { corde: 14, sub: 3 }); A.matiere(m.laine).nappe(6, 1, (u, v) => [0.712, 0.016 + Math.cos(u * PI2) * 0.012 * v, 0.08 + Math.sin(u * PI2) * 0.012 * v], 0xc0a078);
}

/** Un dé d'os, un peu gros, face six dessus. */
export function de(A, { k = 0.034 } = {}) { A.poser(0, 0, 0, 0.5, 0.05, 0.08); A.matiere(m.ivoire).boite(0, k / 2, 0, k, k, k, 0xd8ccb0, { k: k * 0.12 }); A.matiere(m.bois); for (const x of [-0.24, 0.24]) for (const z of [-0.3, 0, 0.3]) A.masse(x * k, k, z * k, k * 0.09, k * 0.03, k * 0.09, 0x15100c, { n: 6, bosse: 0 }); A.fin(); }

/** Marmite de terre pleine d'une bouillie figée, une louche dedans ; ou percée, jetée sur le flanc. */
export function marmite_camp(A, { percee = false, k = 0.24 } = {}) {
  const h = k * 1.25, prof = [[0, 0.01], [k * 0.6, 0], [k * 0.98, h * 0.35], [k, h * 0.55], [k * 0.8, h * 0.92], [k * 0.9, h], [k * 0.84, h], [k * 0.74, h * 0.9]];
  if (percee) A.poser(0, k * 0.92, 0, 0, 1.45, 0.1).poser(0, -h * 0.5, 0); A.matiere(m.terre).tour(0, 0, 0, prof, 20, (x, y) => ton(0x5c3e2c, 0.35 + 0.75 * lisse(0, h * 0.8, y)), { sub: 2 });
  if (percee) { A.matiere(m.terre).nappe(9, 1, (u, v) => { const a = u * PI2, q = 0.07 * (1 + 0.35 * Math.sin(a * 3 + 1)) * v; return [Math.cos(a) * q, h * 0.45 + Math.sin(a) * q, -k * 1.005]; }, 0x080605, { envers: true }); A.fin().fin(); O.tessons(A, { n: 7, k: 0.35 }); return; }
  A.matiere(m.sable).nappe(16, 4, (u, v) => { const a = u * PI2; return [Math.cos(a) * k * 0.8 * v, h * 0.84 + 0.02 * fbm(a * 2, v * 6, 2) - 0.012 * v, Math.sin(a) * k * 0.8 * v]; }, (x, y) => ton(0x9a7e4c, 0.7 + 0.5 * A.r()));
  A.matiere(m.bois).tube([[0.04, h * 0.7, 0, 0.022], [0.15, h * 1.15, 0.05, 0.011], [0.34, h * 1.65, 0.1, 0.012]], 6, 0x6e583c);
}

/** Tapis de selle ou haillon roulé, corde de tente abandonnée, marque de tente : le carré de sol resté clair. */
export function marque_tente(A, { l = 3.2, p = 2.6 } = {}) {
  const g = A.r(0, 50), loin = A.finesse > 1; A.matiere(m.sable).nappe(loin ? 5 : 10, loin ? 5 : 10, (u, v) => { const b = 1 + 0.07 * fbm(u * 5 + g, v * 5, 2), e = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2; return [(u - 0.5) * l * b, 0.018 - 0.035 * e ** 8, (v - 0.5) * p * b]; }, (x, y, z) => ton(0x9a8258, 0.9 + 0.25 * fbm(x * 2 + g, z * 2, 2)), { envers: true });
  // La rigole creusée autour contre la pluie
  A.matiere(m.terre).tube([[-l * 0.56, 0, p * 0.4, 0.05], [-l * 0.56, 0.01, -p * 0.56, 0.07], [l * 0.1, 0.01, -p * 0.58, 0.06], [l * 0.56, 0.01, -p * 0.54, 0.07], [l * 0.57, 0, p * 0.3, 0.04]], 6, 0x6e5840);
}
/** Corde qui traîne, cassée. */
export function corde_trainee(A, { l = 5 } = {}) { const g = A.r(0, 40); A.matiere(m.cuir).tube(Array.from({ length: 12 }, (_, i) => [(i / 11 - 0.5) * l, 0.014, 0.5 * fbm(i * 0.4 + g, 3, 2) * Math.min(1, l * 0.3), 0.012]), 5, CORDE, { corde: 12 }); }
/** Corde de vêtement, haillon de couleur noué à un piquet : chaque groupe a la sienne. */
export function chiffon_noue(A, { couleur = 0x7a2a22, h = 0.8 } = {}) { O.piquet(A, { h }); A.poser(0.01, h * 0.86, 0, A.r(0, 6)); A.matiere(m.laine).nappe(5, 6, (u, v) => [0.035 + 0.3 * v, 0.05 - 0.24 * v * v + (u - 0.5) * 0.12 * (1 - 0.3 * v), 0.05 * Math.sin(v * 5 + u * 2)], ton(couleur, 1)); A.matiere(m.laine).tour(0, -0.02, 0, [[0.036, 0], [0.043, 0.03], [0.036, 0.06]], 8, couleur); A.fin(); }
