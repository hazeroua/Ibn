// Lecture de ressources/corps.bin : têtes, mains et expressions fabriquées hors ligne
// (outils/fabriquer_corps.mjs). Chargé une fois, avant la création du premier personnage.
import { rajeunir } from './enfance.js';
const rep = await fetch(new URL('../../../ressources/corps.bin', import.meta.url));
if (!rep.ok) throw new Error('ressources/corps.bin introuvable : ' + rep.status);
const tampon = await rep.arrayBuffer(), debut = new DataView(tampon).getUint32(0, true) + 4;
const D = JSON.parse(new TextDecoder().decode(new Uint8Array(tampon, 4, debut - 4)));
const TYPES = { Uint8Array, Int8Array, Uint16Array, Int16Array };
const lire = (r) => new TYPES[r.type](tampon, debut + r.debut, r.n);
function positions(r) {
  const q = lire(r), p = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) p[i] = r.min[i % 3] + (q[i] / 65535) * (r.max[i % 3] - r.min[i % 3]);
  return p;
}
const normales = (r) => Float32Array.from(lire(r), (x) => x / 127);

const formes = new Map();
function forme(famille, nom) {
  const cle = famille + nom;
  let f = formes.get(cle);
  if (!f) {
    if (famille === 'tete' && nom.includes(':')) f = melangerVisage(nom);
    else { const s = D[famille].formes[nom] || D[famille].formes[famille === 'tete' ? 'homme1' : 'adulte']; f = { ...s, p: positions(s.positions), n: normales(s.normales) }; }
    formes.set(cle, f);
  }
  return f;
}
/**
 * Un visage à soi, tiré de plusieurs : 'homme1:60,savant:40/nez:2,joues:-3'. Avant la barre, les parts de chaque visage
 * (toutes les têtes ont les mêmes sommets) ; après, des retouches en millimètres : nez, narines, joues, machoire, menton, long, levres, coins, yeux, front,
 * enfant (0 à 1, voir enfance.js), arete (nez busqué), pointe (bout du nez levé ou tombant), aile (nez épais), arcade, pommettes, larg (visage large), gras (joues et menton double), tempes, bouche (large), mentl (menton large), oreilles.
 */
function melangerVisage(nom) {
  const [parts, traits = ''] = nom.split('/'), L = parts.split(',').map((x) => { const [n, k] = x.split(':'); return [forme('tete', n), +k]; }), S = L.reduce((s, l) => s + l[1], 0), T = {};
  for (const x of traits.split(',')) { const [n, k] = x.split(':'); if (n) T[n] = +k / 1000; }
  const nb = L[0][0].p.length, p = new Float32Array(nb), n = new Float32Array(nb), g = (x, y, rx, ry) => Math.exp(-((x / rx) ** 2) - (y / ry) ** 2);
  for (const [f, k] of L) for (let i = 0; i < nb; i++) { p[i] += (f.p[i] * k) / S; n[i] += (f.n[i] * k) / S; }
  const yeux = L[0][0].yeux.map((y, e) => ({ ...y, c: [0, 1, 2].map((w) => L.reduce((s, [f, k]) => s + (f.yeux[e].c[w] * k) / S, 0)), r: L.reduce((s, [f, k]) => s + (f.yeux[e].r * k) / S, 0) }));
  for (let i = 0; i < nb; i += 3) {
    const x = canon[i], y = canon[i + 1], z = canon[i + 2], a = Math.abs(x), s = Math.sign(x), f = z > 0.03 ? 1 : 0, l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l;
    if (f) {
      if (T.nez) p[i + 2] += T.nez * g(a, y - 1.608, 0.011, 0.017) * (z > 0.088 ? 1 : 0.2);
      if (T.narines) p[i] += s * T.narines * g(a - 0.014, y - 1.601, 0.009, 0.008);
      if (T.menton) { const k = T.menton * g(a, y - 1.541, 0.02, 0.015); p[i + 2] += k; p[i + 1] -= 0.5 * k; }
      if (T.coins) p[i + 1] += T.coins * g(a - 0.024, y - 1.576, 0.011, 0.009);
      if (T.yeux) p[i + 1] += T.yeux * g(a - 0.046, y - 1.637, 0.012, 0.014);
      if (T.front) p[i + 2] += T.front * g(a, y - 1.69, 0.05, 0.022);
      if (T.levres) { const k = T.levres * g(a, y - 1.575, 0.02, 0.008); p[i + 2] += k; p[i + 1] += 0.45 * k * (y > 1.5748 ? 1 : -1); }
      if (T.arete) p[i + 2] += T.arete * g(a, y - 1.6285, 0.009, 0.011) * (z > 0.085 ? 1 : 0);
      if (T.pointe) p[i + 1] += T.pointe * g(a, y - 1.603, 0.013, 0.012) * (z > 0.1 ? 1 : 0.15);
      if (T.aile) p[i] += s * T.aile * g(a - 0.0095, y - 1.612, 0.008, 0.016) * (z > 0.085 ? 1 : 0);
      if (T.arcade) { const k = T.arcade * g(a - 0.026, y - 1.667, 0.026, 0.0085); p[i + 2] += k; p[i + 1] -= 0.35 * k; }
      if (T.bouche) p[i] += s * T.bouche * g(a - 0.022, y - 1.575, 0.013, 0.008);
      if (T.mentl) p[i] += s * T.mentl * g(a - 0.019, y - 1.542, 0.015, 0.014);
    }
    if (T.pommettes) { const k = T.pommettes * g(a - 0.057, y - 1.619, 0.018, 0.013) * (z > 0.01 ? 1 : 0); p[i] += s * 0.8 * k; p[i + 2] += 0.5 * k; }
    if (T.tempes) p[i] += s * T.tempes * g(z - 0.045, y - 1.676, 0.035, 0.022) * (a > 0.04 ? 1 : a / 0.04);
    if (T.larg) p[i] += s * T.larg * Math.min(1, a / 0.05) * Math.exp(-(((y - 1.6) / 0.075) ** 4));
    if (T.oreilles && a > 0.0765 && y > 1.585 && y < 1.675 && z < 0.03) p[i] += s * T.oreilles * Math.min(1, (a - 0.0765) / 0.012);
    if (T.gras) { // les joues tombent, la mâchoire s'efface, un pli se forme sous le menton ; en creux, l'os paraît
      const k = T.gras * (z > -0.01 ? 1 : 0.4), j = k * g(a - 0.047, y - 1.574, 0.024, 0.026), m = k * g(a - 0.05, y - 1.545, 0.026, 0.02), d = Math.max(0, T.gras) * g(a, y - 1.524, 0.042, 0.015) * (z > 0.01 ? 1 : 0);
      p[i] += s * (0.85 * j + 0.9 * m); p[i + 2] += 0.45 * j + 0.75 * d; p[i + 1] -= 0.35 * Math.max(0, j) + 0.7 * d;
    }
    if (T.joues) { const k = T.joues * g(a - 0.05, y - 1.585, 0.02, 0.021) * (z > 0 ? 1 : 0); p[i] += s * 0.7 * k; p[i + 2] += 0.55 * k; }
    if (T.machoire) p[i] += s * T.machoire * g(a - 0.058, y - 1.556, 0.02, 0.02);
    if (T.long && y < 1.63) { const h = Math.min(1, (1.63 - y) / 0.1), q = y < 1.53 ? Math.max(0, (y - 1.485) / 0.045) : 1; p[i + 1] -= T.long * h * q; }
  }
  const paupieres = T.enfant ? rajeunir(p, canon, yeux, T.enfant * 1000) : 1;
  renormaler(p, n);
  return { p, n, yeux, echelle: paupieres * L.reduce((s, [f, k]) => s + (f.echelle * k) / S, 0) };
}
/** Redresse les normales sur la forme retouchée : sans cela un nez busqué ou une joue creuse ne se verrait que de profil. Le bord coupé du cou garde les siennes. */
function renormaler(p, n) {
  const I = lire(D.tete.index[0]), q = new Float32Array(p.length);
  for (let f = 0; f < I.length; f += 3) {
    const a = 3 * I[f], b = 3 * I[f + 1], c = 3 * I[f + 2], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; q[a] += x; q[a + 1] += y; q[a + 2] += z; q[b] += x; q[b + 1] += y; q[b + 2] += z; q[c] += x; q[c + 1] += y; q[c + 2] += z;
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(q[i], q[i + 1], q[i + 2]); if (l < 1e-12 || canon[i + 1] < 1.45) continue; const x = q[i] / l, y = q[i + 1] / l, z = q[i + 2] / l; if (x * n[i] + y * n[i + 1] + z * n[i + 2] < 0.35) continue; n[i] = x; n[i + 1] = y; n[i + 2] = z; }
}
/** Libère un visage mélangé dont plus personne ne se sert. */
export function oublierVisage(nom) { if (nom.includes(':')) formes.delete('tete' + nom); }
/** Finesse 4 (maillage entier), 3 (héros), 2 (proche), 1 (moyen), 0 (foule) : rang dans les listes du fichier. */
const rang = (detail) => 4 - detail;

const canon = positions(D.tete.canon), poids = lire(D.tete.poids), aoTete = lire(D.tete.ao);
/** Tête : { p, n, canon, poids (tete, cou, torse sur 255), ao, yeux, echelle, index, nb } ; les sommets d'un niveau sont les premiers. */
export function lireTete(nom, detail) {
  const f = forme('tete', nom);
  return { p: f.p, n: f.n, canon, poids, ao: aoTete, yeux: f.yeux, echelle: f.echelle, index: lire(D.tete.index[rang(detail)]), nb: D.tete.sommets[rang(detail)] };
}
/** Expressions : nom -> { rangs, d } (écarts en mètres), dans l'ordre des cibles de forme. */
export const EXPRESSIONS = Object.fromEntries(Object.entries(D.tete.expressions).map(([k, e]) => [k, { rangs: lire(e.rangs), d: Float32Array.from(lire(e.deltas), (x) => x * 1e-6) }]));
export const NOMS_EXPRESSIONS = Object.keys(EXPRESSIONS);

const osMain = lire(D.mains.os), poidsMain = lire(D.mains.poids), aoMain = lire(D.mains.ao);
/** Bord des paupières : rangs de sommets du nez vers la tempe (hautG, basG, hautD, basD). */
export const CILS = D.tete.cils;

/** Main gauche et avant-bras : os 0 avant-bras, 1 main, 2-4 pouce, 5-7 index, 8-10 majeur, 11-13 annulaire, 14-16 auriculaire. */
export const ARTICULATIONS = D.mains.formes.adulte.articulations;
export function lireMain(nom, detail) {
  const f = forme('mains', nom);
  return { p: f.p, n: f.n, os: osMain, poids: poidsMain, ao: aoMain, index: lire(D.mains.index[rang(detail)]), nb: D.mains.sommets[rang(detail)] };
}
