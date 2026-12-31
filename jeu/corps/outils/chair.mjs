// La chair : un corps MakeHuman entier (CC0), d'un seul tenant, posé sur le squelette du jeu, bras le long du corps.
// Tête, cou, épaules, bras et mains restent la même maille : il n'y a aucun raccord à cacher. La peau sous l'habit n'est pas gardée.
import { composer, ouvrir } from '../../../outils/makehuman.mjs';
import { EXPRESSIONS } from '../../../outils/morphologies.mjs';
import { adoucir, borner, courbe, croix, fois, long, mixer, moins, plus, point, qAxe, qBase, qMul, qVec, qVers, torsion, unite } from './maths.mjs';
import { AVANT, BRAS, CUISSE, J, NOMS_DOIGTS, RANG, TIBIA } from './squelette.mjs';

const BRAS_RANGS = new Set(Object.entries(RANG).filter(([n]) => /^(bras|avantBras|radius|main|pouce|index|majeur|annulaire|auriculaire)/.test(n)).map((e) => e[1]));
let mh, poidsDe, corps, tris, N0;
/** Ouvre les sources ; à appeler une fois. */
export function charger(dossier) {
  mh = ouvrir(dossier); corps = mh.base.groupes.get('body'); poidsDe = new Map();
  for (const [os, l] of Object.entries(mh.poids)) for (const [i, w] of l) { if (!poidsDe.has(i)) poidsDe.set(i, []); poidsDe.get(i).push([os, w]); }
  tris = mh.base.faces.filter((f) => f.g === 'body').flatMap(({ v }) => (v.length === 4 ? [[v[0], v[1], v[2]], [v[0], v[2], v[3]]] : [v])).filter((t) => new Set(t).size === 3);
  N0 = mh.base.sommets.length / 3; peser(); preparerVisage();
  return { corps, tris, nombre: N0, poids: P4, canon };
}

// ——— Pesée : os de MakeHuman -> os du jeu ———
/** Par sommet : [[rang d'os, poids], ...], quatre au plus, somme 1. */
let P4;
function versOs(o) {
  const m = /^(.*?)\.([LR])$/.exec(o), n = m ? m[1] : o, c = m ? (m[2] === 'L' ? 'G' : 'D') : ''; let f;
  if ((f = /^finger(\d)-(\d)/.exec(n))) return [[NOMS_DOIGTS[3 * (f[1] - 1) + (f[2] - 1)] + c, 1]];
  if (/^(wrist|metacarpal)/.test(n)) return [['main' + c, 1]];
  if (n === 'lowerarm02') return [['radius' + c, 1]]; if (n === 'lowerarm01') return [['avantBras' + c, 1]];
  if (/^upperarm/.test(n)) return [['bras' + c, 1]]; if (/^(clavicle|shoulder)/.test(n)) return [['epaule' + c, 1]];
  if (/^upperleg/.test(n)) return [['cuisse' + c, 1]]; if (/^lowerleg/.test(n)) return [['tibia' + c, 1]]; if (n === 'foot') return [['pied' + c, 1]]; if (/^toe/.test(n)) return [['orteils' + c, 1]];
  if (/^(root|pelvis|spine05)/.test(n)) return [['bassin', 1]]; if (n === 'spine04') return [['bassin', 0.4], ['ventre', 0.6]]; if (n === 'spine03') return [['ventre', 0.7], ['torse', 0.3]];
  if (/^(spine|breast)/.test(n)) return [['torse', 1]]; if (n === 'neck01') return [['cou', 0.5], ['torse', 0.5]]; if (n === 'neck02') return [['cou', 0.85], ['torse', 0.15]]; if (n === 'neck03') return [['tete', 0.5], ['cou', 0.5]];
  return [['tete', 1]];
}
/** Garde les quatre os qui comptent, somme 1. */
export function quatre(s) { const l = Object.entries(s).filter((x) => x[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4), t = l.reduce((a, x) => a + x[1], 0) || 1; return l.map(([o, w]) => [RANG[o], w / t]); }
function peser() {
  P4 = new Array(N0); const cache = new Map();
  for (const i of corps) { const s = {}; for (const [o, w] of poidsDe.get(i)) { let L = cache.get(o); if (!L) cache.set(o, (L = versOs(o))); for (const [n, k] of L) s[n] = (s[n] || 0) + w * k; } P4[i] = quatre(s); }
}

// ——— Visage de référence : les mêmes coordonnées pour tous (yeux à y 1,642 et z 0,078), pour peindre sourcils, lèvres et barbe ———
let canon, ecarts;
const milieu = (p, g) => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const i of mh.base.groupes.get(g)) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], p[3 * i + k]); b[k] = Math.max(b[k], p[3 * i + k]); } return { c: a.map((x, k) => (x + b[k]) / 2), r: (b[1] - a[1]) / 2 }; };
function preparerVisage() {
  const p = composer(mh, { age: 1.1, origines: { caucasian: 1 } }), G = milieu(p, 'helper-l-eye'), D = milieu(p, 'helper-r-eye'), tete = corps.filter((i) => p[3 * i + 1] > 7.2);
  let haut = -1e9, menton = 1e9; for (const i of tete) { haut = Math.max(haut, p[3 * i + 1]); if (p[3 * i + 2] > G.c[2] - 0.25 && Math.abs(p[3 * i]) < 0.12) menton = Math.min(menton, p[3 * i + 1]); }
  const e = 0.234 / (haut - menton), oy = (G.c[1] + D.c[1]) / 2, oz = (G.c[2] + D.c[2]) / 2;
  canon = new Float64Array(3 * N0); for (const i of corps) { canon[3 * i] = p[3 * i] * e; canon[3 * i + 1] = 1.642 + (p[3 * i + 1] - oy) * e; canon[3 * i + 2] = 0.078 + (p[3 * i + 2] - oz) * e; }
  ecarts = {}; for (const [nom, l] of Object.entries(EXPRESSIONS)) { const d = new Float64Array(3 * N0); for (const [c, k] of Object.entries(l)) { const t = mh.cible(c); for (let j = 0; j < t.length; j += 4) for (let q = 0; q < 3; q++) d[3 * t[j] + q] += t[j + 1 + q] * k; } ecarts[nom] = d; }
}

/** Repère d'une main : Y vers le coude, Z du côté du pouce. */
const repere = (dir, avant) => { const y = fois(unite(dir), -1), z = unite(moins(avant, fois(y, point(avant, y)))); return [croix(y, z), y, z]; };
/** Rotation qui amène les axes R sur ceux du monde. */
const redresser = ([a, b, c]) => qBase([a[0], b[0], c[0]], [a[1], b[1], c[1]], [a[2], b[2], c[2]]);

/**
 * Compose une personne et la pose sur le squelette. m : morphologie de makehuman.mjs, plus `traits` (variantes de visage, voir gens.mjs).
 * Rend { P (positions), yeux [{c, r}], expr (nom -> écarts en mètres), echelle, taille vraie }.
 */
export function incarner(m, plusDe = {}) {
  const p = composer(mh, m), os = (n) => mh.os(p, n).tete; let a = 1e9, b = -1e9;
  for (const i of corps) { a = Math.min(a, p[3 * i + 1]); b = Math.max(b, p[3 * i + 1]); }
  const e = 1.75 / (b - a), M = (q) => [q[0] * e, (q[1] - a) * e, q[2] * e], o = (n) => M(os(n)), G = {};
  // Tronc : épaules et hanches tombent sur celles du squelette ; au-dessus, la tête garde sa vraie taille
  const cl = o('clavicle.L'), ep0 = o('upperarm01.L'), ha = o('upperleg01.L'), aC = 0.2, dE = moins(ep0, cl), ep = [cl[0] + dE[0] * Math.cos(aC) + dE[1] * Math.sin(aC), cl[1] - dE[0] * Math.sin(aC) + dE[1] * Math.cos(aC), ep0[2]];
  const V = [[ha[1] - 0.2, J.hanche[1] - 0.2], [ha[1], J.hanche[1]], [ep[1], J.epaule[1]], [ep[1] + 1, J.epaule[1] + 1]], ZV = [[ha[1], -ha[2]], [ep[1], J.epaule[2] - ep[2]]];
  const tronc = (q) => [q[0], courbe(V, q[1]), q[2] + courbe(ZV, q[1])];
  for (const n of ['bassin', 'ventre', 'torse', 'cou', 'tete']) G[n] = tronc;
  // Un ventre ou des hanches larges écartent les bras : décalage de l'épaule, du coude et du poignet sur le squelette commun
  let flanc = 0, hanche = 0; for (const i of corps) { if (P4[i].some(([r, w]) => BRAS_RANGS.has(r) && w > 0.15)) continue; const q = tronc(M([p[3 * i], p[3 * i + 1], p[3 * i + 2]])); if (q[1] > 1.04 && q[1] < 1.16) flanc = Math.max(flanc, q[0]); else if (q[1] > 0.8 && q[1] < 0.92) hanche = Math.max(hanche, q[0]); }
  const vaste = m.serre ? [ep[0], ep[0], ep[0]] : [ep[0], Math.max(ep[0], ep[0] + flanc - 0.152), Math.max(ep[0], ep[0] + flanc - 0.152, ep[0] + hanche - 0.15)];
  for (const [s, c, L] of [[1, 'G', '.L'], [-1, 'D', '.R']]) {
    // Clavicule : elle redescend ; bras : ramené à la verticale ; avant-bras : la torsion se répartit jusqu'au poignet
    const mir = (v) => [s * v[0], v[1], v[2]], j = (n) => mir(o(n + L)), qC = qAxe([0, 0, 1], -aC), K = j('clavicle'), E0 = j('upperarm01'), C0 = j('lowerarm01'), W0 = j('wrist');
    const cote = (f) => (q) => mir(f(mir(q)));
    const claviculer = (q) => tronc(plus(K, qVec(qC, moins(q, K))));
    const E = claviculer(E0), axer = (O, but, qR, k) => (q) => { const v = qVec(qR, moins(q, O)); return [but[0] + v[0], but[1] + v[1] * k, but[2] + v[2]]; };
    const Cb = [vaste[1], J.coude[1], J.coude[2]], Wb = [vaste[2], J.poignet[1], J.poignet[2]], bas = [0, -1, 0], dB = moins(C0, E0), dA = moins(W0, C0);
    const avant = moins(j('finger2-1'), j('finger5-1')), qB = qVers(dB, moins(Cb, E)), qA = qVers(dA, moins(Wb, Cb)), plein = redresser(repere(dA, avant)), tau = torsion(qMul(plein, [-qA[0], -qA[1], -qA[2], qA[3]]), [0, 1, 0]), tourne = (k) => qMul(qAxe([0, 1, 0], tau * k), qA);
    const qM = redresser(repere(moins(j('finger3-1'), W0), avant)), main = axer(W0, Wb, qM, 1);
    G['epaule' + c] = cote(claviculer); G['bras' + c] = cote(axer(E0, E, qB, BRAS / long(dB)));
    G['avantBras' + c] = cote(axer(C0, Cb, tourne(0.35), AVANT / long(dA))); G['radius' + c] = cote(axer(C0, Cb, tourne(0.8), AVANT / long(dA)));
    G['main' + c] = cote(main); for (const n of NOMS_DOIGTS) G[n + c] = G['main' + c];
    const H = j('upperleg01'), Gn = j('lowerleg01'), Ch = j('foot'), Or = j('toe2-1'), dC = moins(Gn, H), dT = moins(Ch, Gn), dP = moins(Or, Ch), lacet = -Math.atan2(dP[0], dP[2]);
    G['cuisse' + c] = cote(axer(H, J.hanche, qVers(dC, bas), CUISSE / long(dC))); G['tibia' + c] = cote(axer(Gn, J.genou, qVers(dT, bas), TIBIA / long(dT)));
    G['pied' + c] = G['orteils' + c] = cote(axer(Ch, J.cheville, qAxe([0, 1, 0], lacet), J.cheville[1] / Ch[1]));
  }
  const noms = Object.keys(RANG), T = noms.map((n) => G[n]), P = new Float64Array(3 * N0);
  for (const i of corps) { const q = M([p[3 * i], p[3 * i + 1], p[3 * i + 2]]); let x = 0, y = 0, z = 0; for (const [r, w] of P4[i]) { const v = T[r](q); x += v[0] * w; y += v[1] * w; z += v[2] * w; } P[3 * i] = x; P[3 * i + 1] = y; P[3 * i + 2] = z; }
  // Réduction homothétique autour des yeux, fondue dans le cou.
  // Le portrait Three a déjà son propre crâne de 234 mm.
  if(m.echelleTete){
    const G=milieu(p,'helper-l-eye'),D=milieu(p,'helper-r-eye');
    const centre=tronc(M(fois(plus(G.c,D.c),.5)));
    for(const i of corps){
      const f=adoucir(1.46,1.515,P[3*i+1])*(1-m.echelleTete);
      P[3*i+1]=mixer(P[3*i+1],centre[1],f);
      const dose=adoucir(1.53,1.57,P[3*i+1])*f;
      for(const j of [0,2])P[3*i+j]=mixer(P[3*i+j],centre[j],dose);
    }
  }
  const yeux = ['helper-l-eye', 'helper-r-eye'].map((g) => { const q = milieu(p, g); return { c: tronc(M(q.c)), r: q.r * e }; }), expr = {};
  for (const [n, d] of Object.entries({ ...ecarts, ...plusDe })) expr[n] = Float64Array.from(d, (x) => x * e);
  return { P, yeux, expr, echelle: e, taille: (b - a) / 10, epaule: ep[0], bras: vaste, axe: (y) => courbe([[J.poignet[1], vaste[2]], [J.coude[1], vaste[1]], [J.epaule[1], vaste[0]]], y) };
}

/** Écarts d'une liste de cibles (dm), pour faire varier un visage pendant le jeu. */
export function variante(cibles) { const d = new Float64Array(3 * N0); for (const [n, k] of Object.entries(cibles)) for (const x of n.includes('*') ? [n.replace('*', 'l'), n.replace('*', 'r')] : [n]) { const t = mh.cible(x); for (let j = 0; j < t.length; j += 4) for (let q = 0; q < 3; q++) d[3 * t[j] + q] += t[j + 1 + q] * k; } return d; }

export function normales(P, T) {
  const N = new Float64Array(P.length);
  for (const [a, b, c] of T) {
    const ux = P[3 * b] - P[3 * a], uy = P[3 * b + 1] - P[3 * a + 1], uz = P[3 * b + 2] - P[3 * a + 2], vx = P[3 * c] - P[3 * a], vy = P[3 * c + 1] - P[3 * a + 1], vz = P[3 * c + 2] - P[3 * a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const i of [a, b, c]) { N[3 * i] += x; N[3 * i + 1] += y; N[3 * i + 2] += z; }
  }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return N;
}

/** Densité du poil de barbe au point (x, y, z) du visage de référence : joues, moustache, menton, dessous de la mâchoire ; jamais les lèvres. */
export function barbeEn(x, y, z) {
  const a = Math.abs(x), levre = adoucir(1, 1.25, Math.hypot(a / 0.027, (y - 1.5745) / 0.0095)), ligne = mixer(1.592, 1.642, adoucir(0.042, 0.07, a));
  const joue = adoucir(ligne + 0.006, ligne - 0.012, y) * adoucir(-0.005, 0.02, z) * adoucir(1.505, 1.53, y + 0.25 * Math.max(0, z)), nez = adoucir(1.5975, 1.5925, y + 0.1 * a);
  return borner(joue * levre * (a < 0.034 ? nez : 1), 0, 1);
}
/** Densité des cheveux. */
export function cheveuxEn(x, y, z) { const a = Math.abs(x), front = mixer(1.713, 1.7, adoucir(0, 0.05, a)); return adoucir(front - 0.004, front + 0.012, y + 0.9 * Math.max(0, 0.045 - z)) * adoucir(1.545, 1.575, y) * (a > 0.072 && y < 1.675 && y > 1.58 && z > -0.03 ? 0 : 1); }
