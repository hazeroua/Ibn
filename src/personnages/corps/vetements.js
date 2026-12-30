// Corps et vêtements : robes, manches, jambes, babouches, burnous, cotte, gilet.
// Tout est modelé au repos (bras le long du corps) puis pesé sur les os.
import { MATIERES, nuance, niveau, virer, eclat } from './batisseur.js';
import { RELIEFS } from './reliefs.js';
import { PIECE } from './etoffes.js';
import { D, JUPE } from './squelette.js';
import { adoucir, bosse, courbeDouce, mixer } from './maths.js';
import { jambeNue, largeurEpaule, troncHabille, vraieForme } from './carrures.js';

const TAU = Math.PI * 2, OMBRE = '#0f0b10', POUSSIERE = '#7a6448';
/** Relief fin des étoffes : plis tombants ou froissement (voir reliefs.js). */
const TOMBE_FIN = { couche: RELIEFS.plis, force: 0.36, ku: 1, kv: 0.6 }, FROISSE = { couche: RELIEFS.froisse, force: 0.6, ku: 1, kv: 2.6 }, MAILLES = { couche: RELIEFS.mailles, force: 0.95, ku: 8, kv: 7 };
/** Neige prise dans la laine : note sur la teinte du sommet la part de neige (le matériau en fait des plaques). q : pente vers le haut (0 à 1). */
export function neiger(c, neige, q, x, y, z) {
  if (!neige) return;
  c.neige = neige * q * (0.72 + 0.4 * Math.sin(x * 31 + 3 * Math.sin(z * 23 + y * 19)) * Math.sin(z * 37 + 2 * Math.sin(x * 17)));
}

/** Pesée d'un sommet de robe sous la taille : bassin, puis couronnes du genou et de l'ourlet. */
function poidsJupe(x, y, z) {
  const a = ((Math.atan2(x, z) / TAU) * JUPE.n + JUPE.n) % JUPE.n;
  const k = Math.floor(a) % JUPE.n, l = (k + 1) % JUPE.n, f = a - Math.floor(a);
  if (y >= JUPE.milieu) {
    const h = Math.min(1, Math.max(0, (0.95 - y) / (0.95 - JUPE.milieu))) ** 0.8;
    // La rangée du genou suit déjà un peu l'ourlet : assis, le pli s'arrondit au lieu de casser net.
    if (h > 0.985) return ['m' + k, 0.8 * (1 - f), 'm' + l, 0.8 * f, 'o' + k, 0.2 * (1 - f), 'o' + l, 0.2 * f];
    return h < 0.02 ? 'bassin' : ['bassin', 1 - h, 'm' + k, h * (1 - f), 'm' + l, h * f];
  }
  const t = 0.2 + 0.8 * Math.min(1, (JUPE.milieu - y) / (JUPE.milieu - JUPE.ourlet));
  return ['m' + k, (1 - t) * (1 - f), 'm' + l, (1 - t) * f, 'o' + k, t * (1 - f), 'o' + l, t * f];
}

/** Pesée générale du buste ; `bras` : part laissée au bras sur les côtés. */
export function poidsBuste(x, y, z, bras = 0) {
  if (y < 0.94) return poidsJupe(x, y, z);
  if (y < 1.0) return 'bassin';
  if (y < 1.12) { const t = (y - 1.0) / 0.12; return ['bassin', 1 - t, 'ventre', t]; }
  if (y < 1.24) { const t = (y - 1.12) / 0.12; return ['ventre', 1 - t, 'torse', t]; }
  const cou = 0.55 * adoucir(1.435, 1.465, y);
  const cote = adoucir(0.1, 0.2, Math.abs(x)) * bras * adoucir(1.24, 1.32, y) * (1 - cou);
  if (cou > 0.02) return ['torse', 1 - cou - cote, 'cou', cou, 'bras' + (x > 0 ? 'G' : 'D'), cote];
  return cote > 0.02 ? ['torse', 1 - cote, 'bras' + (x > 0 ? 'G' : 'D'), cote] : 'torse';
}

// Buste au repos : hauteur, demi-largeur, avant, arrière. Le trapèze descend du cou vers l'épaule.
const BUSTE = [
  [0.94, 0.158, 0.118, 0.122], [1.0, 0.156, 0.116, 0.116], [1.08, 0.146, 0.108, 0.097], [1.2, 0.157, 0.119, 0.102], [1.31, 0.17, 0.121, 0.109], [1.37, 0.176, 0.111, 0.107],
  [1.408, 0.165, 0.097, 0.103], [1.434, 0.139, 0.085, 0.099], [1.455, 0.108, 0.075, 0.092], [1.474, 0.08, 0.066, 0.083],
];
/** Gabarit horizontal du buste à la hauteur y, pour un corps de carrure `g` et de ventre `v`. */
function buste(y, g, v, ep, f = 0, prof = 1, cou = 1) {
  // Le ventre pend : il naît doucement sous la poitrine et rentre vite au-dessus de l'aine.
  const col = adoucir(1.47, 1.4, y), large = mixer(cou, g, col), saillie = v * bosse((y - 1.045) ** 2, y > 1.045 ? 0.15 : 0.12), epais = large * mixer(1, prof, adoucir(1.0, 1.2, y) * col);
  // f : hanches plus larges, taille prise, épaules tombantes
  const hanche = f ? 0.15 * bosse((y - 0.93) ** 2, 0.085) - 0.1 * bosse((y - 1.13) ** 2, 0.07) : 0;
  return {
    rx: courbeDouce(BUSTE, y, 1) * large * mixer(1, ep, adoucir(1.2, 1.36, y) * col) * (1 + f * hanche) + saillie * 0.3,
    av: courbeDouce(BUSTE, y, 2) * epais * (1 + f * (0.3 * hanche + 0.1 * bosse((y - 1.29) ** 2, 0.06))) + saillie,
    ar: courbeDouce(BUSTE, y, 3) * epais * (1 + f * 1.2 * hanche),
  };
}

/** Le buste d'un personnage, à la hauteur y : un vrai corps mesuré, plus l'aisance de l'habit (carrures.js) ; au col, l'encolure suit la grosseur du cou. */
function busteDe(t, y) {
  if (!t.corps) return buste(y, t.carrure, t.ventre, t.epaules, t.feminin, t.prof ?? 1, t.cou ?? 1);
  const q = troncHabille(t, y), k = adoucir(1.445, 1.474, y); if (k <= 0) return q;
  const c = buste(y, t.cou, 0, 1, 0, 1, t.cou); return { rx: mixer(q.rx, c.rx, k), av: mixer(q.av, c.av, k), ar: mixer(q.ar, c.ar, k) };
}
/** Vraie forme de la tranche plutôt qu'une ellipse ; elle s'efface dans le col et sous les hanches. */
const modele = (t, y, a) => (t.corps ? mixer(1, vraieForme(t, y, a), adoucir(1.474, 1.45, y) * adoucir(0.8, 0.92, y)) : 1);

/** Dimensions utiles à l'animation (collision des mains, robe tendue). */
export function gabarit(t) {
  const g = t.carrure, r = t.robe;
  const ventre = busteDe(t, 1.08);
  const bas = r.bas ?? 0.13, amp = r.ampleur ?? 1;
  // La jupe tombe des hanches et des fesses : c'est leur largeur qui la commande
  const h = t.corps && busteDe(t, 0.92), ouvre = amp > 1 ? 1 + 0.3 * (amp - 1) : amp, mx = h ? h.rx * (t.feminin ? 0.95 : 1.05) * ouvre + 0.006 : 0.176 * g * amp + 0.006, mz = h ? (h.av + h.ar) * 0.6 * ouvre + 0.004 : 0.152 * g * amp + t.ventre * 0.5;
  return {
    corps: { marge: t.corps ? -0.002 : 0.012, rx: ventre.rx + (t.corps ? 0.03 : 0.04), av: t.corps ? ventre.av + 0.02 : Math.max(ventre.av, 0.118 * g) + 0.035, ar: t.corps ? busteDe(t, 1.2).ar + 0.025 : 0.13 * g, manche: t.manches.longue === false ? 0.06 : Math.max(0.005, Math.min(t.burnous && !t.burnous.rejete ? 0.01 : 0.03, ((t.manches.ample ?? 1) - 0.4) * 0.04)) },
    jupe: bas > 0.8 ? null : { mx, mz, ox: mx * 1.14 + 0.01, oz: mz * 1.2 + 0.01, jeu: t.jambes.bottes ? 0.092 : 0.08 },
  };
}

/** Section du corps habillé à toute hauteur : buste, puis jupe évasée. */
export function section(t, y) {
  if (y >= 0.94) return busteDe(t, y);
  const J = gabarit(t).jupe || { mx: 0.17, mz: 0.15, ox: 0.18, oz: 0.16 }, h = busteDe(t, 0.94);
  const k = adoucir(0, 1, (0.94 - y) / 0.44) * 0.35 + ((0.94 - y) / 0.44) * 0.65, q = (0.5 - y) / 0.4;
  if (y >= 0.5) return { rx: mixer(h.rx, J.mx, k), av: mixer(h.av, J.mz, k), ar: mixer(h.ar, J.mz, k) };
  return { rx: mixer(J.mx, J.ox, q), av: mixer(J.mz, J.oz, q), ar: mixer(J.mz, J.oz, q) };
}

/** Demi-largeur `l` d'une étoffe posée sur les épaules : elle descend avec elles (`e` au-dessus) au lieu de finir en coin. */
const pentu = (t, y, l, e) => mixer(l, Math.min(l, Math.max(0.085, largeurEpaule(t, y - e) + 0.3 * e)), adoucir(1.34, 1.39, y));
/** Relief des plis : ondes continues, irrégulières, qui naissent sous la taille. Vaut entre -1 et 1. */
const plisser = (a, y, n) => {
  const d = a + 0.16 * Math.sin(a * 2 + y * 2.3) + 0.09 * Math.sin(a * 5 - y * 3.1);
  // Tuyaux larges aux creux pincés : une laine lourde ne fait pas de sinusoïde.
  const u = Math.cos(d * n + 1.2 * y), v = Math.cos(d * (n - 3) + 2.1 - 1.6 * y);
  return (0.62 * (u > 0 ? u ** 0.8 : -((-u) ** 1.6)) + 0.38 * v) * (0.62 + 0.38 * Math.sin(a * 2.3 + 1.1 + y * 2));
};
/** Teinte d'une étoffe : creux ombrés, crêtes claires, ourlet poussiéreux. */
export function draperie(c, k, y, sale = 1, x = 0, z = 0) {
  if (k < 0) virer(c, OMBRE, Math.min(0.6, -k * 0.42)); else eclat(c, 1 + k * 0.12);
  // Usure : taches larges, bas crotté, crêtes blanchies par le frottement.
  const t = Math.sin(x * 13 + 2 * Math.sin(y * 9)) * Math.sin(z * 11 + 1.7 * Math.sin(x * 7 + y * 5));
  eclat(c, 1 + 0.16 * t * sale);
  // Sur une étoffe sombre, la poussière reste un voile : à pleine force, l'ourlet prend la couleur du sol et la robe semble transparente
  const clair = 0.3 + 0.7 * Math.min(1, 4 * (0.34 * c[0] + 0.5 * c[1] + 0.16 * c[2])); virer(c, POUSSIERE, clair * sale * (0.34 * adoucir(0.5, 0.06, y + 0.07 * t) + 0.1 * adoucir(0.3, 0.8, k)));
}

/** Taches de métier : { couleur, force }, jamais unies. */
export function tacher(c, o, p, k) { if (k > 0) virer(c, o.couleur, k * o.force * (0.55 + 0.45 * Math.sin(p[0] * 41 + 2 * Math.sin(p[1] * 37)) * Math.sin(p[1] * 53 + p[2] * 29))); }
/** Colonnes régulières, avec des bords imposés (galons) : renvoie des positions de 0 à 1. */
function colonnes(n, bords) {
  const l = Array.from({ length: n + 1 }, (_, i) => i / n);
  for (const x of bords) {
    let k = 1;
    for (let i = 1; i < l.length - 1; i++) if (Math.abs(l[i] - x) < Math.abs(l[k] - x)) k = i;
    if (Math.abs(l[k] - x) < 0.45 / n && !bords.includes(l[k])) l[k] = x; else if (!l.includes(x)) l.push(x);
    l.sort((p, q) => p - q);
  }
  return l;
}

/**
 * Robe complète (djellaba, qamis, tunique, manteau) : buste et jupe d'un seul tenant.
 * r : { couleur, parement, bas, ampleur, plis, fente, rayures, bord, col }
 */
export function robe(b, t, detail) {
  const r = t.robe, bas = r.bas ?? 0.13, bord = r.bord ?? 0.035, longue = r.fente === 'longue' || r.devant, col = r.fente === 'col';
  const ys = niveau(detail, [1.474, 1.43, 1.35, 1.08, 0.92, 0.5], [1.474, 1.45, 1.415, 1.35, 1.24, 1.08, 0.94, 0.72, 0.5, 0.3], t.heros ? [1.478, 1.462, 1.44, 1.41, 1.37, 1.32, 1.26, 1.19, 1.12, 1.07, 1.01, 0.94, 0.85, 0.74, 0.62, 0.5, 0.36, 0.24] : [1.474, 1.458, 1.436, 1.405, 1.36, 1.3, 1.24, 1.16, 1.07, 0.98, 0.88, 0.74, 0.6, 0.47, 0.32]);
  // Ce que cache un gilet ou un manteau est modelé plus simplement.
  const couvert = (y) => t.gilet && y > 1.09 && y < 1.39 && (t.gilet.ferme || detail < 2 ? y !== 1.24 : y < 1.24 && y > 1.1);
  const liste = [...ys.filter((y) => y > bas + bord + 0.035 && !couvert(y)), bas + bord, bas];
  const plis = r.plis ?? 0.05, n = niveau(detail, r.rayures ? 9 : 8, r.rayures ? (r.rayures === 'large' ? 12 : 18) : 12, r.rayures === 'large' ? 24 : t.burnous && !t.burnous.rejete ? 22 : t.heros ? 32 : 24);
  // Bords des galons, en fraction de tour ; la fente de poitrine s'arrête au sternum.
  const g0 = longue ? 0.036 : 0, g1 = longue ? 0.055 : 0.0175, bords = !detail || !(longue || col) ? [] : longue ? [g0, g1, 1 - g1, 1 - g0] : [g1, 1 - g1];
  const cols = colonnes(n, bords), par = r.parement || r.couleur, dernier = liste.length - 2, nb = detail > 1 ? 8 : 5;
  const raye = r.rayures === 'large' ? 12 : 9;
  b.zone = 'torse'; b.matiere = MATIERES.laine; b.tissu = detail ? TOMBE_FIN : null;
  // Sous un manteau, l'épaule de la robe n'est pas tissée : on ne la voit jamais, et elle ne peut pas percer quand le corps se plie.
  const cachee = (i, a) => t.corps && t.burnous && detail > 0 && liste[i] < 1.468 && liste[i + 1] > 1.3 && Math.min(a, TAU - a) > ouverture(t.burnous, liste[i + 1]) + 0.3;
  b.fuseau(liste.map((y) => ({ c: [0, y, 0], ...section(t, y) })), {
    angles: cols, bas: true, haut: false, pli: 70, sub: detail > 2 ? 2 : 1,
    // Relevée : un pan remonté dans la ceinture découvre une jambe ; de travers : l'ourlet penche, comme toute robe portée.
    deplacer: (p, a) => { if (p[1] > 1.4) { const k = adoucir(1.4, 1.474, p[1]); p[1] -= k * (0.021 * Math.cos(a) + (r.gorge || 0) * Math.max(0, Math.cos(a)) ** 9); return; } if (p[1] >= 0.92 || !(r.releve || r.travers)) return; const e = r.releve ? r.releve[1] * adoucir(1.35, 0.25, Math.abs(((a - r.releve[0] + 3 * Math.PI) % TAU) - Math.PI)) : 0; p[1] += (e + (r.travers || 0) * Math.sin(a + 1)) * ((0.92 - p[1]) / (0.92 - bas)); },
    // Plis tombants sous la taille ; au buste, l'étoffe tire de l'épaule vers la ceinture.
    forme: (a, q) => { if (!detail) return modele(t, q.c[1], a); const y = q.c[1], h = bosse((y - 1.19) ** 2, 0.1) * 0.32; const dessous = t.gilet?.ferme ? 0.07 * adoucir(1.42, 1.36, y) * adoucir((t.gilet.bas ?? 1) + 0.02, (t.gilet.bas ?? 1) + 0.12, y) : 0; return modele(t, y, a) - dessous + plis * 1.25 * (adoucir(1.06, 0.62, y) * plisser(a, y, nb) + h * plisser(a * 1 + 0.6 * Math.sin(a) * (y - 1.1) * 4, y * 3, nb + 1)); },
    couleur: (i, j, q, a) => {
      const u = a / TAU, m = Math.min(u, 1 - u), y = liste[i];
      if (cachee(i, a)) return null;
      if (i === dernier) return par;
      if (i === 0) return r.col || par;
      if (longue && detail) { if (m < g0) return r.devant || r.couleur; if (m < g1) return par; }
      if (longue && !detail && m < 0.06) return r.devant || par;
      if (col && detail && m < g1 && y > 1.241) return par;
      if (r.rayures && y < 1.44 && (r.rayures === 'large' ? Math.floor(u * raye) % 2 === 0 : (u * raye) % 1 < 0.3)) return r.rayure;
      return r.couleur;
    },
    nuancer: (q, a, p, c, m) => { draperie(c, detail ? (m - modele(t, q.c[1], a)) / (plis * 1.25) : 0, p[1], r.sale ?? 1, p[0], p[2]); if (r.tache) tacher(c, r.tache, p, adoucir(0.02, 0.09, p[2]) * adoucir(0.45, 0.75, p[1]) * adoucir(1.4, 1.2, p[1])); neiger(c, t.neige, adoucir(1.36, 1.44, p[1]), ...p); },
    os: (x, y, z) => poidsBuste(x, y, z, 0.35),
  });
  b.tissu = null;
  if (col && detail > 1) for (let k = 0; k < 4; k++) {
    const y = 1.41 - k * 0.045;
    const p = [0, y, section(t, y).av + 0.002]; b.accrocher(p, 0.002, [PIECE.robe], () => b.boule(p, 0.0075, 0.0075, 0.006, nuance(par, '#8f846f', 0.35), 'torse', 6, 3));
  }
  b.zone = '';
}

/** Jambe nue : hauteur, demi-largeur, avant, arrière. Rotule, creux du jarret, mollet haut et rond, cheville sèche. */
const JAMBE_NUE = [[0.62, 0.056, 0.06, 0.062], [0.545, 0.0485, 0.054, 0.048], [0.495, 0.0465, 0.056, 0.043], [0.45, 0.042, 0.046, 0.045], [0.375, 0.0485, 0.04, 0.0655], [0.3, 0.0435, 0.037, 0.057], [0.21, 0.0325, 0.033, 0.038], [0.135, 0.0275, 0.031, 0.031], [0.09, 0.0335, 0.034, 0.036], [0.06, 0.031, 0.036, 0.037]];
/** Os et muscles sous la peau : rotule, arête du tibia, ventre du mollet vers l'intérieur, malléoles. s : côté ; a : angle, 0 devant. */
function modelerJambe(s, a, y) {
  const x = Math.sin(a) * s, z = Math.cos(a), dv = Math.max(0, z) ** 3, dr = Math.max(0, -z);
  return 1 + 0.075 * bosse((y - 0.497) ** 2, 0.024) * dv - 0.05 * bosse((y - 0.458) ** 2, 0.02) * dv + 0.05 * bosse((y - 0.435) ** 2, 0.014) * dv + 0.05 * adoucir(0.43, 0.36, y) * adoucir(0.13, 0.22, y) * Math.max(0, z) ** 12
    + bosse((y - 0.365) ** 2, 0.06) * dr * (0.09 * Math.max(0, -x) - 0.05 * Math.max(0, x)) - 0.07 * bosse((y - 0.5) ** 2, 0.03) * dr * (1 - Math.abs(x)) + bosse((y - (x > 0 ? 0.083 : 0.094)) ** 2, 0.014) * 0.17 * Math.abs(x) ** 6 + 0.06 * bosse((y - 0.13) ** 2, 0.045) * dr ** 8;
}

/** Jambes (pantalon bouffant ou mollets nus) et babouches. j : { couleur, nues, ample, chausses, bottes } */
export function jambes(b, t, detail) {
  const j = t.jambes, n = niveau(detail, 4, 5, (t.robe.bas ?? 0.13) < 0.3 ? 7 : j.bottes ? 8 : 11), k = t.jambe ?? (0.8 + 0.2 * t.carrure) * (1 + 0.1 * (t.gras || 0)), vraie = (y, r) => (t.corps ? jambeNue(t, y) : r.map((x) => x * k));
  // Sous une robe longue, le haut des jambes ne se voit jamais : on l'allège.
  const cachee = (t.robe.bas ?? 0.13) < 0.3 || j.bottes, sub = niveau(detail, 1, 1, cachee ? 1 : 2);
  for (const s of [1, -1]) {
    const c = s > 0 ? 'G' : 'D', x = s * D.hanche[0];
    const Q = 'cuisse' + c, T = 'tibia' + c, P = 'pied' + c, O = 'orteils' + c;
    const nu = j.nues, am = nu ? 1 : j.ample ?? 1, tissu = nu ? t.peau : j.couleur, bas = j.bottes || t.peau, bo = j.bottes ? 0.8 : 1;
    const an = [
      { c: [x * 0.8, 0.95, -0.005], rx: 0.05 * k, av: 0.066 * k, os: ['bassin', 0.6, Q, 0.4], coul: j.couleur },
      { c: [x * 0.88, 0.8, 0], rx: 0.054 * k, av: 0.062 * k, os: Q, coul: j.couleur },
      { c: [x, D.genou + 0.05, 0.002], rx: 0.054 * k * am, av: 0.059 * k * am, os: [Q, 0.75, T, 0.25], coul: tissu },
      { c: [x, D.genou - 0.05, 0], rx: 0.049 * k * am, av: 0.053 * k * am, os: [Q, 0.25, T, 0.75], coul: tissu },
      { c: [x, 0.33, -0.012], rx: 0.05 * bo * k * am, av: 0.046 * bo * k, ar: 0.058 * bo * k, os: T, coul: tissu },
      { c: [x, 0.16, -0.004], rx: nu || j.bottes ? 0.032 : 0.044 * am, av: nu || j.bottes ? 0.034 : 0.048 * am, os: T, coul: bas },
      { c: [x, 0.07, -0.004], rx: 0.0315, av: 0.036, os: [T, 0.4, P, 0.6], coul: bas },
    ];
    if (!detail) { an.splice(3, 1); an.splice(1, 1); } else if (cachee && (t.robe.bas ?? 0.13) < 0.3) an.splice(0, 2);
    b.matiere = MATIERES.laine; b.parCouleur = { [t.peau]: MATIERES.peau, [j.bottes]: MATIERES.cuir, [j.chausses]: MATIERES.cuir };
    if (nu && detail) {
      const l = JAMBE_NUE.map(([y, ...r]) => [y, ...vraie(y, r)]).map(([y, rx, av, ar]) => ({ c: [x, y, y > 0.4 ? 0 : -0.004], rx, av, ar, os: y > 0.5 ? [Q, adoucir(0.42, 0.56, y), T, 1 - adoucir(0.42, 0.56, y)] : y > 0.12 ? [T, 1 - adoucir(0.42, 0.56, y), Q, adoucir(0.42, 0.56, y)] : [T, adoucir(0.04, 0.12, y), P, 1 - adoucir(0.04, 0.12, y)] }));
      b.fuseau(an.slice(0, 2).concat({ ...l[0], coul: j.couleur }), { n: niveau(detail, 4, 5, 8), couleur: j.couleur, bas: false, haut: false }); // la culotte s'arrête au-dessus du genou
      b.fuseau(detail > 1 ? l : l.filter((_, i) => i % 2 === 0 || i === 7), { n: detail > 1 ? 12 : 7, sub: detail > 1 ? 2 : 1, couleur: t.peau, bas: false, haut: false, forme: (a, r) => modelerJambe(s, a, r.c[1]),
        // Peau tannée au tibia, sombre au genou ; la poussière des rues monte en s'effaçant et s'arrête net par endroits
        nuancer: (r, a, p, q, m) => { eclat(q, 1 + 1.1 * (m - 1)); virer(q, '#4a2c1c', 0.24 * bosse((p[1] - 0.497) ** 2, 0.03) * Math.max(0, Math.cos(a)) + 0.12 * adoucir(0.42, 0.2, p[1])); virer(q, '#8a7356', 0.62 * adoucir(0.31, 0.04, p[1] + 0.05 * Math.sin(a * 3 + t.graine) + 0.03 * Math.sin(p[1] * 90 + a * 2))); } });
    } else b.fuseau(an, { n, sub, couleur: (i) => an[i].coul, bas: false, haut: false, nuancer: (r, a, p, q) => virer(q, POUSSIERE, 0.2 * adoucir(0.4, 0.08, p[1])) });
    pied(b, x, s, P, O, T, j, t, detail);
  }
}

function pied(b, x, s, P, O, T, j, t, detail) {
  const g = t.pieds ?? 1, c = j.chausses || '#c98a3c', bout = j.bottes ? 0 : 1, n = niveau(detail, 5, 6, 9);
  if (j.bottes && detail > 1) {
    b.fuseau([{ c: [x, 0.365, -0.01], rx: 0.06, av: 0.063 }, { c: [x, 0.335, -0.01], rx: 0.058, av: 0.061 }, { c: [x, 0.2, -0.008], rx: 0.045, av: 0.05 }, { c: [x, 0.05, 0], rx: 0.042, av: 0.05 }],
      { n: niveau(detail, 5, 6, 12), couleur: (i) => (i ? j.bottes : nuance(j.bottes, '#6b5533', 0.3)), os: (px, py) => (py > 0.18 ? T : [T, adoucir(0.02, 0.18, py), P, 1 - adoucir(0.02, 0.18, py)]), haut: false, bas: false });
  }
  // z, demi-largeur, base, sommet
  const r = [
    [-0.07, 0.016, 0.006, 0.04], [-0.05, 0.0295, 0, 0.06], [-0.005, 0.0315, 0, 0.074], [0.045, 0.036, 0, 0.066], [0.074, 0.0415, 0, 0.0535],
    [0.082, 0.0455, 0, 0.0545], [0.112, 0.0465, 0, 0.0435], [0.143, 0.037, 0.001, 0.034], [0.166, 0.021, 0.004, 0.028], [0.183 + 0.008 * bout, 0.0065, 0.013 + 0.009 * bout, 0.026 + 0.011 * bout], // le cuir commence à 0,082, par un bord franc ; la pointe se relève
  ];
  const semelle = nuance(c, '#14100c', 0.6);
  b.parCouleur[semelle] = MATIERES.cuir;
  b.fuseau((detail > 1 ? r : detail ? [r[0], r[1], r[3], r[5], r[7], r[9]] : [r[0], r[2], r[7]]).map(([z, l, y0, y1]) => ({ c: [x + s * 0.006 * adoucir(-0.02, 0.08, z), (y0 + y1) / 2, z * g], rx: l * g, av: (y1 - y0) / 2, os: z > 0.1 ? O : z > 0.09 ? [P, 0.5, O, 0.5] : P })), {
    n, axe: 'z', carre: 2.25, bas: detail > 1 ? 'rond' : true, haut: detail > 1 ? 'rond' : true, pli: 95,
    couleur: (i, k, q, a) => (Math.cos(a) < -0.78 ? semelle : i <= 5 && detail > 1 && bout && Math.cos(a) > (i <= 1 ? -0.25 : 0.12) ? t.peau : c), // pied nu dans la babouche, talon écrasé
    nuancer: (q, a, p, o) => { if (p[2] > 0.077 && p[2] < 0.09) eclat(o, 0.72); eclat(o, 0.8 + 0.3 * adoucir(0.0, 0.05, p[1])); virer(o, '#8a7356', 0.16 + 0.36 * adoucir(0.055, 0.0, p[1] + 0.012 * Math.sin(p[2] * 60 + t.graine))); },
  });
}

// Burnous : hauteur, demi-largeur, avant, arrière. L'étoffe part du cou, suit la pente de l'épaule, puis tombe droit en s'ouvrant à peine.
const CAPE = [
  [1.2, 0.256, 0.146, 0.166], [1.3, 0.246, 0.137, 0.155], [1.35, 0.23, 0.128, 0.146], [1.386, 0.205, 0.119, 0.139], [1.418, 0.17, 0.108, 0.128], [1.448, 0.132, 0.096, 0.114], [1.474, 0.099, 0.082, 0.1],
];
const TOMBE = [[0.1, 0.326, 0.238, 0.272], [0.3, 0.31, 0.218, 0.252], [0.5, 0.294, 0.199, 0.23], [0.7, 0.281, 0.183, 0.21], [0.9, 0.27, 0.17, 0.194], [1.08, 0.262, 0.157, 0.179], [1.2, 0.256, 0.146, 0.166]];
/**
 * Burnous ou cape ouverte devant. c : { couleur, bord, bas, ouverture, capuche, large, rejete }
 * rejete : les pans passent derrière les bras au lieu de les couvrir.
 */
const ouverture = (c, y) => mixer(c.ouverture ?? 0.62, 2.14, c.rejete ? adoucir(1.405, 1.25, y) : 0);
export function burnous(b, t, detail) {
  const c = t.burnous, k = mixer(1, t.carrure, 0.5) * (c.large ?? 1), n = niveau(detail, 7, 9, t.heros ? 27 : 18), bas = c.bas ?? 0.26, o = c.ouverture ?? 0.62;
  const ys = niveau(detail, [1.474, 1.405, 1.33, 0.95, 0.55], [1.474, 1.442, 1.4, 1.345, 1.24, 1.0, 0.6], t.heros ? [1.474, 1.456, 1.434, 1.408, 1.376, 1.335, 1.28, 1.2, 1.1, 0.99, 0.87, 0.74, 0.6, 0.45, 0.3] : [1.474, 1.445, 1.408, 1.36, 1.27, 1.02, 0.62]);
  const liste = [...ys.filter((y) => y > bas + 0.075), bas + 0.03, bas], lire = (y, q) => courbeDouce(y > 1.2 ? CAPE : TOMBE, y, q);
  // Rejeté, le manteau se resserre dans le dos sous l'épaule.
  const recul = (y) => (c.rejete ? adoucir(1.405, 1.25, y) : 0);
  // Jamais plus étroit que le ventre, la ceinture ou la robe qu'il couvre
  const tour = (y, q) => { const l = lire(y, q) * k; if (c.rejete && y > 1.24 && !t.corps) return l; const s = section(t, y), u = Math.max(adoucir(1.24, 1.12, y), 0.98 * adoucir(1.468, 1.42, y)), m = q === 1 ? (t.corps ? pentu(t, y, s.rx + 0.03 + (c.rejete ? 0 : 0.022 * adoucir(1.34, 1.2, y)), 0.012) : s.rx + 0.03) : (q === 2 ? s.av : s.ar) + mixer(0.034, 0.022, adoucir(1.24, 1.36, y)) + (t.corps && !c.rejete && q === 2 ? 0.042 * adoucir(1.36, 1.2, y) : 0); return t.corps && q === 1 && y > 1.36 ? mixer(Math.max(l, m), m, adoucir(1.36, 1.39, y)) : Math.max(l, mixer(l, m, u)); };
  const flanc = (y) => (t.corps ? Math.max(0.975 * lire(y, 1), Math.min(section(t, y).rx + 0.01, largeurEpaule(t, y) + 0.004), (largeurEpaule(t, y - 0.005) + 0.007) * adoucir(1.34, 1.38, y) * adoucir(1.474, 1.45, y)) : 0.975 * lire(y, 1)); // rejeté, il repose sur la vraie épaule
  const arc = (r) => { const a = ouverture(c, r.c[1]); return [a, TAU - a]; };
  const peser = (x, y, z) => {
    if (y > 0.98) {
      const cou = 0.4 * adoucir(1.44, 1.47, y), cote = adoucir(0.1, 0.24, Math.abs(x)) * (c.rejete ? 0.9 * adoucir(1.24, 1.35, y) : mixer(0.42, 0.84, adoucir(1.06, 1.34, y))) * (1 - cou), h = adoucir(1.24, 1.0, y);
      return cou > 0.02 ? ['torse', 1 - cou - cote, 'cou', cou, 'bras' + (x > 0 ? 'G' : 'D'), cote] : ['torse', (1 - cote) * (1 - h), 'bassin', (1 - cote) * h, 'bras' + (x > 0 ? 'G' : 'D'), cote];
    }
    return poidsBuste(x, y, z);
  };
  const lb = 0.02;
  b.matiere = MATIERES.laine; b.tissu = detail ? { ...TOMBE_FIN, ku: 2 } : null;
  b.fuseau(liste.map((y) => { const q = recul(y); return { c: [0, y, -0.012 - 0.016 * q], rx: (detail ? 1 : 1.05) * mixer(c.rejete ? flanc(y) : tour(y, 1), lire(y, 1) * (0.9 - 0.2 * bosse((y - 1.06) ** 2, 0.2) + 0.2 * adoucir(0.95, 0.4, y)), q), av: Math.max(tour(y, 2), lire(y, 2) * k + t.ventre * 0.6) + (c.rejete ? 0.018 : 0) + (detail ? 0 : 0.012), ar: tour(y, 3) + 0.03 * q }; }), {
    angles: detail ? colonnes(n, [lb, 1 - lb]) : colonnes(n, []), arc, sub: detail > 2 ? 2 : 1,
    // Les plis naissent à l'épaule et s'élargissent en tombant ; le bord de l'ouverture s'épaissit.
    forme: (a, r) => 1 + (detail ? (0.018 * adoucir(1.43, 1.36, r.c[1]) + (c.rejete ? 0.17 : 0.085) * adoucir(1.36, 0.8, r.c[1])) * plisser(a + 0.4, r.c[1] * 0.7, 9) : 0) + 0.02 * adoucir(0.3, 0.6, Math.cos(a)),
    couleur: (i, j, r, a) => { const [a0, a1] = arc(r), u = (a - a0) / (a1 - a0); return i === liste.length - 2 || (detail && Math.min(u, 1 - u) < lb) ? c.bord || c.couleur : c.couleur; },
    nuancer: (r, a, p, q, m) => { draperie(q, detail ? (m - 1) * 11 * adoucir(1.42, 1.25, p[1]) : 0, p[1], 0.8, p[0], p[2]); neiger(q, t.neige, adoucir(1.3, 1.42, p[1]), ...p); },
    os: peser,
  });
  b.tissu = null;
  // Bord épais : un bourrelet cousu le long de l'ouverture et de l'ourlet.
  if (detail > 1) {
    const F = (a, y) => { const q = recul(y), z0 = -0.012 - 0.016 * q, rx = mixer(c.rejete ? flanc(y) : tour(y, 1), lire(y, 1) * (0.9 - 0.2 * bosse((y - 1.06) ** 2, 0.2) + 0.2 * adoucir(0.95, 0.4, y)), q), av = Math.max(tour(y, 2), lire(y, 2) * k + t.ventre * 0.6) + (c.rejete ? 0.018 : 0), ar = tour(y, 3) + 0.03 * q, C = Math.cos(a), m = 1 + (0.018 * adoucir(1.43, 1.36, y) + (c.rejete ? 0.17 : 0.085) * adoucir(1.36, 0.8, y)) * plisser(a + 0.4, y * 0.7, 9) + 0.02 * adoucir(0.3, 0.6, C); return [Math.sin(a) * rx * m, y, z0 + C * (C > 0 ? av : ar) * m]; };
    const L = liste.filter((y, i) => i % 2 === 0 || y > 1.35 || i === liste.length - 1);
    for (const s of [0, 1]) b.meche(L.map((y) => { const A = arc({ c: [0, y, 0] }), p = F(A[s], y); return [p[0], p[1], p[2] + 0.0004, 0.0075, peser(...p)]; }), { n: detail > 2 ? 8 : 4, sub: detail > 2 ? 2 : 1, couleur: c.bord || c.couleur, bouts: true });
  }
  // Deux fibules rondes, sans cordon : avec la fente de poitrine, une barre horizontale dessinerait une croix.
  if (detail) for (const s of [-1, 1]) {
    const y = t.fourrure ? 1.335 : 1.4, a = o + (t.fourrure ? 0.09 : 0.05), x = Math.sin(a) * tour(y, 1), z = -0.012 + Math.cos(a) * tour(y, 2);
    b.accrocher([s * x, y, z + 0.004], 0.004, [PIECE.burnous], () => b.boule([s * x, y, z + 0.004], 0.0135, 0.0135, 0.007, c.bord || c.couleur, 'torse', niveau(detail, 5, 5, 12), niveau(detail, 3, 3, 4), (i, j, p, q) => eclat(q, 1 + 0.25 * adoucir(0, 0.012, p[2] - z))));
  }
  if (c.capuche !== false) capuche(b, c, detail);
}

/** Capuche tombée sur les épaules ('basse') ou relevée sur la tête ('haute'). */
function capuche(b, c, detail) {
  if (c.capuche === 'haute') {
    // Arcs successifs de l'ouverture du visage vers la pointe arrière.
    const R = [[0.115, 0.122, 0.142, 1.625], [0.07, 0.134, 0.158, 1.625], [0.0, 0.138, 0.165, 1.62], [-0.07, 0.122, 0.15, 1.61], [-0.13, 0.076, 0.1, 1.6], [-0.17, 0.022, 0.04, 1.6]];
    const lire = (i, k) => { const u = (i / (niveau(detail, 5, 5, 10))) * 5, q = Math.min(4, Math.floor(u)); return mixer(R[q][k], R[q + 1][k], adoucir(0, 1, u - q) * 0.3 + (u - q) * 0.7); };
    b.grille(niveau(detail, 5, 5, 10), niveau(detail, 8, 12, 22), (i, j) => {
      const a = -2.35 + (4.7 * j) / niveau(detail, 8, 12, 22), q = adoucir(1.6, 2.2, Math.abs(a));
      const nuque = adoucir(0.0, -0.13, lire(i, 0)) * adoucir(1.2, 2.1, Math.abs(a)); // derrière, l'étoffe descend jusqu'au col : on ne voit pas la nuque
      return [adoucir(-0.172, -0.15, lire(i, 0)) * mixer(Math.sin(a) * lire(i, 1) * (1 + q * 0.2), Math.sin(a) * 0.09 * (1 - adoucir(1.95, 2.34, Math.abs(a))) * adoucir(-0.17, -0.11, lire(i, 0)) - Math.sign(a) * 0.014 * adoucir(2.1, 2.34, Math.abs(a)), nuque), mixer(lire(i, 3) + Math.cos(a) * lire(i, 2) * (1 + 0.35 * q), 1.452, nuque), mixer(lire(i, 0), Math.max(lire(i, 0), -0.118), nuque) + 0.012 * adoucir(0.6, 1, Math.cos(a))];
    }, (i) => (i === 0 ? c.bord || c.couleur : c.couleur), (i, j, p) => (p[1] < 1.5 ? ['torse', 0.6, 'tete', 0.4] : 'tete'), { ferme: false });
    return;
  }
  const ombrer = (t, a, p, q) => { draperie(q, -0.9 * bosse((t - 2.6) ** 2, 0.9) + 0.3 * Math.cos(a * 6), 1, 0); neiger(q, b.neige, adoucir(0.2, 1.2, t), ...p); };

  b.tissu = detail ? { couche: RELIEFS.froisse, force: 0.7, ku: 3, kv: 1, long: true } : null;
  b.rouleau([0, 1.457, -0.022], 0.109, 0.098, 0.023, c.couleur, ['torse', 0.9, 'cou', 0.1], { n: niveau(detail, 7, 9, 22), m: niveau(detail, 3, 3, detail > 2 ? 6 : 5), arcTube: [-2.02, 2.08], ix: 0.44, aplat: 1.25, bosse: 0.16, nuancer: ombrer });
  // Poche qui retombe entre les omoplates
  b.fuseau([
    { c: [0, 1.462, -0.1], rx: 0.086, av: 0.03 }, { c: [0, 1.41, -0.152], rx: 0.1, av: 0.034, ar: 0.045 },
    { c: [0, 1.33, -0.178], rx: 0.076, av: 0.03, ar: 0.046 }, { c: [0, 1.24, -0.188], rx: 0.038, av: 0.02, ar: 0.03 }, { c: [0, 1.175, -0.184], rx: 0.012, av: 0.009 },
  ].filter((_, i) => detail || i % 2 === 0), { n: niveau(detail, 4, 6, 10), sub: niveau(detail, 1, 1, 2), couleur: c.couleur, os: 'torse', haut: true, forme: (a) => 1 + (detail ? 0.05 * Math.cos(a * 5) : 0), nuancer: (r, a, p, q, m) => { draperie(q, (m - 1) * 14 - 0.5 * adoucir(1.43, 1.47, p[1]), 1, 0); neiger(q, b.neige, adoucir(1.3, 1.4, p[1]), ...p); } });
  b.zone = ''; b.tissu = null;
}

/** Ceinture enroulée, avec pan qui tombe. */
export function ceinture(b, t, detail) {
  const q = busteDe(t, 1.075), c = t.ceinture, G = t.gilet && (t.gilet.bas ?? 1) < 1.07 ? 0.012 : 0;
  const os = ['bassin', 0.4, 'ventre', 0.6], n = niveau(detail, 7, 11, 20), zc = (q.av - q.ar) / 2, ix = t.corps ? 0.26 * adoucir(0.02, 0.09, t.ventre) : 0, sous = q.av * Math.sin(ix);
  b.matiere = c.cuir ? MATIERES.cuir : MATIERES.laine;
  if (c.cuir) {
    const l = (y, e) => ({ c: [0, y, 0], incl: ix, rx: q.rx + e + G, av: q.av + e + G, ar: q.ar + e + G });
    b.fuseau(detail > 1 ? [l(1.046, 0.004), l(1.052, 0.013), l(1.075, 0.016), l(1.098, 0.013), l(1.104, 0.004)] : [l(1.05, 0.013), l(1.1, 0.013)], { n, couleur: c.couleur, os, bas: false, haut: false, nuancer: (r, a, p, k) => eclat(k, 0.8 + 0.25 * bosse((p[1] - 1.075) ** 2, 0.02)) });
    b.parCouleur['#8a6b35'] = MATIERES.metal;
    if (detail) b.coussin([0, 1.075 - sous, q.av + G + 0.018], 0.054, 0.046, 0.014, c.boucle || '#8a6b35', os, { n: niveau(detail, 8, 8, 14), m: niveau(detail, 3, 4, 6) });
    b.matiere = MATIERES.laine;
    return;
  }
  const creuser = (d) => (u, a, p, k) => draperie(k, 0.55 * Math.cos(u * 3 + a * 2 + d) - 0.35, 1, 0), arcTube = [-1.75, 1.75], m = niveau(detail, 2, 2, 3);
  b.rouleau([0, detail > 1 ? 1.092 : 1.078, zc], q.rx + 0.002 + G, (q.av + q.ar) / 2 + 0.004 + G, detail > 1 ? 0.0185 : 0.023, c.couleur, os, { n, m, ix, iz: 0.05, arcTube, nuancer: creuser(0) });
  if (detail > 1) b.rouleau([0, 1.062, zc + 0.002], q.rx + 0.003 + G, (q.av + q.ar) / 2 + 0.006 + G, 0.0185, c.couleur, os, { n, m, ix, iz: -0.05, arcTube, nuancer: creuser(2) });
  if (detail && c.pan !== false) {
    const z = q.av + 0.02 + G;
    b.boule([0.066, 1.075 - sous, z + 0.004], 0.021, 0.023, 0.014, c.couleur, os, niveau(detail, 5, 5, 8), niveau(detail, 3, 3, 4), (i, j, p, k) => draperie(k, 0.5 * Math.cos((p[0] + p[1]) * 260), 1, 0));
    b.ruban([[0.068, 1.07 - sous, z, 0.014, -0.005, os], [0.075, 0.99 - 0.6 * sous, z + 0.012, 0.024, -0.007, 'bassin'], [0.08, 0.88, z + 0.026, 0.029, -0.008, ['bassin', 0.8, 'm0', 0.12, 'm1', 0.08]], [0.084, 0.75, z + 0.04, 0.034, -0.01, ['bassin', 0.42, 'm0', 0.36, 'm1', 0.22]]], c.couleur, os, { sub: niveau(detail, 1, 1, 2), galbe: 0.006, nuancer: (i, j, p, k) => draperie(k, j % 2 ? -0.5 : 0.3, 1, 0) });
  }
}

/** Gilet ou plastron par-dessus la robe. g : { couleur, bord, bas, maille, plaques } */
export function gilet(b, t, detail) {
  const g = t.gilet, n = niveau(detail, 8, 11, 22), bas = g.bas ?? 1.0;
  const ys = niveau(detail, [1.44, 1.35, 1.08], [1.448, 1.415, 1.35, 1.2, 1.06, 0.88], [1.45, 1.432, 1.408, 1.37, 1.31, 1.22, 1.1, 0.98, 0.84]).filter((y) => y > bas + 0.045);
  ys.push(bas + 0.022, bas);
  const a0 = g.ferme ? 0 : t.robe.devant ? 0.325 : 0.36, lb = 0.022;
  const an = ys.map((y) => { const q = section(t, y), e = 0.013 + 0.013 * adoucir(1.05, 0.9, y) + 0.007 * adoucir(1.24, 1.36, y) + (detail ? 0 : 0.012); return { c: [0, y, 0], rx: t.corps ? pentu(t, y, q.rx + e, 0.009) : q.rx + e, av: q.av + e, ar: q.ar + e }; });
  // Emmanchure : sous l'épaule, le gilet rentre sous la robe et la manche en sort tout entière, bras baissé ou levé
  const emmanchure = (a, y) => (g.ferme ? 0 : 0.17 * adoucir(0.66, 0.4, Math.abs(Math.abs(a > Math.PI ? a - TAU : a) - Math.PI / 2)) * adoucir(1.225, 1.3, y) * adoucir(1.455, 1.36, y));
  b.zone = 'gilet'; b.matiere = g.maille ? MATIERES.metal : g.plaques ? MATIERES.cuir : MATIERES.laine;
  b.tissu = !detail || g.plaques ? null : g.maille ? MAILLES : FROISSE;
  b.fuseau(an, {
    angles: detail && !g.ferme ? colonnes(n, [lb, 1 - lb]) : colonnes(n, []), arc: g.ferme ? null : [a0, TAU - a0], bas: false, haut: false, sub: detail > 2 ? 2 : 1,
    forme: (a, r) => 1 - emmanchure(a, r.c[1]) + (detail ? adoucir(1.02, 0.7, r.c[1]) * 0.03 * plisser(a, r.c[1], 8) : 0),
    couleur: (i, j, r, a) => { const u = (a - a0) / (TAU - 2 * a0); return i === an.length - 2 || (!g.ferme && detail && Math.min(u, 1 - u) < lb) ? g.bord || g.couleur : g.couleur; },
    // Mailles ou lanières : un simple jeu de lumière continu, sans damier.
    nuancer: (r, a, p, c, m) => { draperie(c, (m + emmanchure(a, r.c[1]) - 1) * 22 + (g.maille ? -0.25 : g.plaques ? 0.45 * Math.cos(a * 8) - 0.1 : 0.2 * Math.cos(a * 3)), p[1], 0.6, p[0], p[2]); neiger(c, t.neige, adoucir(1.34, 1.43, p[1]), ...p); },
    os: (x, y, z) => poidsBuste(x, y, z, 0.35),
  });
  b.zone = ''; b.matiere = MATIERES.laine; b.tissu = null;
}
