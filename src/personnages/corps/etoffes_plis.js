// La couture : reprend les habits modelés par le batisseur, arrondit ce qui est anguleux, y creuse de vrais plis,
// pose l'ombre d'une couche sur l'autre et note l'étoffe de chaque pièce (attribut aTissu : étoffe, souplesse, mètres en travers, rayures).
// Vaut pour toutes les coupes : elle ne connaît que la pièce (robe, manche, gilet, burnous, voile) et la forme du corps.
import * as THREE from 'three';
import { PIECE, GALON, etoffeDe } from './etoffes.js';
import { D, NOMS_OS } from './squelette.js';
import { teinte } from './batisseur.js';
import { facon, ourlet } from './etoffes_voile.js';
import { envelopper } from './etoffes_mains.js';
import { poserSurEtoffe } from './etoffes_pose.js';
import { ajouterOmbre } from './ombre_legere.js';
import { adoucir, bosse, hasard } from './maths.js';

const TAU = Math.PI * 2, X = D.epaule[0], NOMS_PIECES = Object.keys(PIECE), DRAPE = new Set([PIECE.robe, PIECE.manche, PIECE.gilet, PIECE.burnous, PIECE.voile]);
const tour = (d) => d - TAU * Math.round(d / TAU);
/** Un pli d'étoffe lourde : dos large et rond, creux serré de chaque côté. */
const dos = (g) => Math.exp(-g * g) - 0.62 * Math.exp(-(((Math.abs(g) - 1.45) / 0.5) ** 2));

/** Tire les plis d'une personne : jamais deux fois les mêmes, jamais réguliers. */
function tirer(t) {
  const r = hasard(t.graine * 1.31 + t.nom.length * 17 + 5), e = (a, b) => a + (b - a) * r();
  const tuyaux = (n, y0, y1, w0, w1, a0, a1) => Array.from({ length: n }, (_, k) => ({ a: ((k + e(-0.36, 0.36)) / n) * TAU, y: e(y0, y1), w: e(w0, w1), A: e(a0, a1) * (r() < 0.25 ? 0.45 : 1), v: e(-0.35, 0.35) }));
  // Plis tendus : partent de l'épaule ou de l'aisselle et filent vers la ceinture, devant et dans le dos
  const tendus = [];
  for (const face of [1, -1]) for (const s of [1, -1]) for (let k = 0; k < 4; k++) {
    const x0 = s * e(0.085, 0.165), y0 = e(1.3, 1.4), x1 = s * e(-0.05, 0.11), y1 = e(1.05, 1.15), l = Math.hypot(x1 - x0, y1 - y0);
    tendus.push({ face, x: x0, y: y0, dx: (x1 - x0) / l, dy: (y1 - y0) / l, l, w: e(0.014, 0.025), A: e(0.006, 0.012), c: e(-0.025, 0.025) });
  }
  return { jupe: tuyaux(12, 0.76, 1.03, 0.12, 0.22, 0.012, 0.025), fronces: tuyaux(19, 0, 1, 0.07, 0.12, 0.004, 0.0085), cape: tuyaux(13, 1.2, 1.42, 0.1, 0.19, 0.015, 0.032), voile: tuyaux(14, 1.3, 1.43, 0.08, 0.16, 0.009, 0.021), tendus, ph: [r() * 6, r() * 6, r() * 6, r() * 6], poignet: tuyaux(5, 0, 1, 0.38, 0.6, 0.004, 0.009), raide: t.plisse ?? 1 };
}

/** Somme de tuyaux qui naissent à la hauteur p.y et s'ouvrent en tombant sur `chute` mètres. */
function tomber(l, a, y, chute) {
  let f = 0;
  for (const p of l) { const o = adoucir(0, 1, (p.y - y) / chute); if (o > 0.002) f += p.A * o * dos(tour(a - p.a - p.v * (p.y - y)) / (p.w * (0.72 + 0.38 * o))); }
  return f;
}

/** Relief d'une pièce en un point du corps au repos, en mètres vers l'extérieur. */
function relief(piece, x, y, z, S, t) {
  const a = Math.atan2(x, z);
  if (piece === PIECE.manche) {
    const s = x > 0 ? 1 : -1, b = Math.atan2(z - D.epaule[2], (x - s * X) * s), ph = S.ph[s > 0 ? 0 : 1], ample = t.manches.ample ?? 1, longue = t.manches.longue !== false, vie = adoucir(1.375, 1.28, y);
    // Au pli du coude, l'étoffe s'empile à l'intérieur ; au-dessus, elle tourne autour du bras
    const coude = longue ? bosse((y - D.coude - 0.01) ** 2, 0.085) * (0.3 + 0.7 * Math.max(0, Math.sin(b + 0.35))) : 0, q = Math.sin((y + 0.02 * Math.cos(b * 1.0 + ph) + 0.006 * Math.sin(b * 3 + ph)) * 158 + ph);
    let f = 0.0078 * coude * (q > 0 ? q * q : 0.75 * q) + vie * 0.0038 * (0.6 + 0.4 * ample) * Math.sin(2 * b + (1.4 - y) * 21 * s + ph + 0.8 * Math.sin(y * 13 + ph)) * (1 - 0.6 * coude);
    f += vie * 0.0024 * Math.sin(b * 3 - y * 47 * s + ph * 2);
    // Plis tirés de l'aisselle, en éventail vers le dehors du bras
    const e = Math.abs(tour(b - Math.PI)); f += 0.0052 * bosse((y - 1.27) ** 2, 0.062) * adoucir(2.5, 0.7, e) * Math.sin((y - 1.34) * 105 / (0.7 + 0.35 * e) + 1.6 * e + ph);
    if (longue) for (const p of S.poignet) f += p.A * (0.35 + 0.65 * Math.min(1.4, ample)) * adoucir(1.1, 0.94, y) * dos(tour(b - p.a - ph) / p.w);
    // Sous un voile, la manche est tassée : elle ne perce pas l'étoffe du dessus
    if (t.coiffe?.type === 'voile') { const k = adoucir(ourlet(t) - 0.02, ourlet(t) + 0.08, y); f = f * (1 - 0.7 * k) - k * (0.015 + 0.009 * adoucir(1.24, 1.34, y) + 0.005 * bosse((y - D.coude) ** 2, 0.09)); } else if (t.burnous && !t.burnous.rejete) f = (t.heros ? 0.4 - 0.25 * adoucir(1.02, 0.95, y) : 0.4) * f - 0.009 - 0.014 * adoucir(1.24, 1.16, y) * (t.heros ? 1 - 0.6 * adoucir(1.02, 0.95, y) : 1) - 0.006 * adoucir(1.25, 1.33, y); // sous un manteau aussi
    return f;
  }
  if (piece === PIECE.burnous) return tomber(S.cape, a, y, 0.55) + 0.003 * Math.sin(a * 7 + y * 26 + S.ph[2]) * adoucir(1.42, 1.3, y);
  if (piece === PIECE.voile) {
    const h = adoucir(1.4, 1.46, y), nuque = Math.abs(a);
    // Sur la tête l'étoffe est tendue ; au cou elle se tasse en guirlandes ; sur les épaules elle tombe
    let f = tomber(S.voile, a, y, 0.3) * (1 - h);
    f += 0.0058 * bosse((y - 1.485) ** 2, 0.052) * Math.sin((y - 0.055 * Math.cos(a) + 0.01 * Math.sin(a * 3 + S.ph[0])) * 172 + S.ph[1]) * (0.55 + 0.45 * Math.cos(a));
    f += 0.0034 * adoucir(1.5, 1.58, y) * adoucir(1.77, 1.7, y) * Math.sin(nuque * 5.2 + (y - 1.6) * 34 + S.ph[2] + (a > 0 ? 1.7 : 0)) * adoucir(0.75, 1.4, nuque);
    // De dos : trois ou quatre plis tombent du sommet et s'écartent, un creux marque la nuque
    const arriere = adoucir(1.45, 2.2, nuque) * adoucir(1.76, 1.67, y); if (arriere > 0) { const v = Math.PI - nuque, c = 0.5 + 0.5 * Math.cos((a > 0 ? v : -v) * 5.2 + S.ph[2] + 3.4 * (1.7 - y) * Math.sin(S.ph[0])); f += arriere * ((0.012 * c * c - 0.003) * adoucir(1.3, 1.46, y) - 0.013 * bosse((y - 1.535) ** 2, 0.05)); }
    if (!t.coiffe?.style && facon(t) === 'ouvert') f += 0.022 * adoucir(1.34, 1.24, y) * adoucir(0.1, 0.18, Math.abs(x)); // la place du coude, sans gonfler en ballon
    if (t.coiffe?.style) f += 0.024 * adoucir(1.43, 1.35, y) * adoucir(0.1, 0.19, Math.abs(x)); // un châle ajusté laisse la place du bras : la manche ne perce plus
    return f;
  }
  // Robe et gilet : le même corps dessous
  const gilet = piece === PIECE.gilet, serre = t.ceinture ? 1 : 0; let f = 0;
  if (y < 1.05) f += tomber(S.jupe, a, y, 0.42) * (gilet ? 0.5 : 1) * adoucir(1.05, 0.98, y) * Math.min(1.5, (t.robe.plis ?? 0.07) / 0.07);
  if (y > 0.96 && serre) {
    const c = adoucir(0, 1, Math.abs(y - 1.077) / 0.03) * bosse((y - 1.077) ** 2, 0.1);
    for (const p of S.fronces) f += p.A * c * dos(tour(a - p.a - p.v * 0.4 * (y - 1.077)) / p.w);
    f += 0.013 * bosse((y - 1.142) ** 2, 0.038) * (0.75 + 0.25 * Math.sin(a * 3 + S.ph[0])) * (gilet ? 0.4 : 1); // l'étoffe bouffe au-dessus de la ceinture
  }
  if (y > 1.02) {
    const face = z > 0 ? 1 : -1, plat = adoucir(0.02, 0.075, Math.abs(z)), k = adoucir(1.44, 1.39, y) * plat * (gilet ? 0.6 : 1) * (serre ? 1 : 0.8);
    if (k > 0.01) for (const p of S.tendus) {
      if (p.face !== face) continue;
      const u = x - p.x, v = y - p.y, q = (u * p.dx + v * p.dy) / p.l; if (q < -0.1 || q > 1.1) continue;
      f += k * p.A * Math.sin(Math.PI * Math.min(1, Math.max(0, (q + 0.1) / 1.2))) * dos((u * p.dy - v * p.dx + p.c * q * q) / (p.w * (0.6 + 0.6 * q)));
    }
  }
  if (y > 1.09 && f < 0) f *= 0.45; // au buste, un creux profond ferait un trou noir et non un pli
  // Sous un gilet, un manteau ou un voile, la robe est plaquée
  if (!gilet && t.gilet && y > (t.gilet.bas ?? 1) - 0.01) f = f * 0.1 - 0.003;
  if (t.burnous || t.coiffe?.type === 'voile') f = Math.min(f, y > 1 ? 0.004 : 0.012);
  if (t.manteau && (t.manteau.croise || x * (t.manteau.cote ?? 1) > -0.05)) f = Math.min(f, y > 1 ? 0.004 : 0.008);
  if (t.coiffe?.type === 'voile') f -= 0.022 * adoucir(1.26, 1.36, y) * adoucir(0.09, 0.14, Math.abs(x));
  return f;
}

/** L'ourlet n'est jamais une ligne droite : il pend plus ici que là. */
function pendre(piece, x, y, z, S, t) {
  const a = Math.atan2(x, z), bas = piece === PIECE.robe ? t.robe.bas ?? 0.13 : piece === PIECE.burnous ? t.burnous.bas ?? 0.26 : piece === PIECE.gilet ? t.gilet.bas ?? 1 : null;
  if (bas === null) return 0;
  const k = adoucir(bas + 0.24, bas, y); if (k <= 0) return 0;
  const e = piece === PIECE.burnous ? 0.022 : piece === PIECE.gilet ? 0.011 : 0.012;
  return k * e * (0.6 * Math.sin(a * 2 + S.ph[3]) + 0.4 * Math.sin(a * 5 + S.ph[1]) + 0.3 * Math.sin(a * 9 + S.ph[2]));
}

/** Ombre d'une couche sur celle du dessous, juste sous son bord. */
function sousCouche(piece, x, y, z, t) {
  let o = 1; const voile = t.coiffe?.type === 'voile' ? ourlet(t) - 0.03 : 0, sous = (bord, h, f) => { if (y < bord + 0.004) o *= 1 - f * adoucir(bord - h, bord - 0.004, y); };
  if (piece === PIECE.robe) {
    if (t.gilet) sous(t.gilet.bas ?? 1, 0.075, 0.55);
    if (voile) { sous(voile, 0.12, 0.5); if (y > voile) o *= 1 - 0.3 * adoucir(0.35, 0.8, Math.abs(Math.atan2(x, z))); }
    if (t.burnous && y > (t.burnous.bas ?? 0.26)) o *= 1 - 0.4 * adoucir(0.55, 0.95, Math.abs(Math.atan2(x, z)));
  }
  if ((piece === PIECE.robe || piece === PIECE.gilet) && t.ceinture) o *= 1 - 0.5 * bosse((y - 1.077) ** 2, 0.036);
  if (piece === PIECE.manche) { o *= 1 - 0.42 * adoucir(0.02, -0.05, (Math.abs(x) - X)) * adoucir(0.94, 1.02, y) * adoucir(1.34, 1.24, y); if (voile) sous(voile, 0.1, 0.45); }
  return o;
}

const LARGEUR = { [PIECE.robe]: 1.07, [PIECE.manche]: 0.42, [PIECE.gilet]: 1.07, [PIECE.burnous]: 0.78, [PIECE.voile]: 1.3, [PIECE.ceinture]: 1, [PIECE.coiffe]: 0.13, [PIECE.foulard]: 0.3, [PIECE.jambes]: 0.3 };
const code15 = (hex) => { const c = teinte(hex); return Math.round(31 * Math.sqrt(c[0])) * 1024 + Math.round(31 * Math.sqrt(c[1])) * 32 + Math.round(31 * Math.sqrt(c[2])); };
/** Qui porte des habits rapiécés : une personne sur n garde une robe intacte (0), les autres ont une pièce cousue (1 à 3). */
const RAPIECES = { porteur: 4, nomade: 4, femme: 2, marchand: 2, vieux_rachid: 3 };
const PAN = NOMS_OS.indexOf('pan');

/** Normale moyenne des sommets confondus d'une même pièce, tournée vers le dehors ; 0 pour un fond d'ourlet. */
function dehors(P, N, H, n) {
  const E = new Float32Array(3 * n), somme = new Map(), cles = new Array(n);
  for (let i = 0; i < n; i++) {
    const h = H[i] & 15; if (!DRAPE.has(h)) continue;
    const x = P[3 * i], z = P[3 * i + 2], cx = h === PIECE.manche ? (x > 0 ? X : -X) : 0, rx = x - cx, l = Math.hypot(rx, z) || 1;
    const c = cles[i] = h + ',' + Math.round(x * 2e4) + ',' + Math.round(P[3 * i + 1] * 2e4) + ',' + Math.round(z * 2e4);
    if ((N[3 * i] * rx + N[3 * i + 2] * z) / l < 0.12 && N[3 * i + 1] < 0.55) continue;
    const s = somme.get(c); if (s) { s[0] += N[3 * i]; s[1] += N[3 * i + 1]; s[2] += N[3 * i + 2]; } else somme.set(c, [N[3 * i], N[3 * i + 1], N[3 * i + 2]]);
  }
  for (let i = 0; i < n; i++) { const s = cles[i] && somme.get(cles[i]); if (!s) continue; const l = Math.hypot(s[0], s[1], s[2]) || 1; E[3 * i] = s[0] / l; E[3 * i + 1] = s[1] / l; E[3 * i + 2] = s[2] / l; }
  return E;
}

/** Écart, en mètres, au-delà duquel une arête mérite d'être coupée en deux. */
const TOLERANCE = 0.0021;
/** Sous le manteau ou dans le dos du voile, personne ne verra la robe. */
const cache = (piece, x, y, z, t) => piece === PIECE.robe && z < 0 && ((t.burnous && y > (t.burnous.bas ?? 0.26) + 0.12) || (t.coiffe?.type === 'voile' && y > ourlet(t) + 0.1)) && Math.abs(Math.atan2(x, z)) > 1.75;

/** Coupe les facettes d'habit là où un pli ou une rondeur le demande, en suivant ce que disent les normales. S'arrête souvent. */
function* arrondir(A, H, index, E, S, t) {
  const n = A.p.length / 3, neufs = [], cle = new Map(), I = [];
  const milieu = (a, b) => { const k = a < b ? a * 262144 + b : b * 262144 + a; let m = cle.get(k); if (m === undefined) { if (utile(a, b)) { m = n + neufs.length / 2; neufs.push(a, b); } else m = -1; cle.set(k, m); } return m; };
  const F = new Float32Array(n).fill(9), P = A.p, plisEn = (i) => (F[i] < 9 ? F[i] : (F[i] = relief(H[i] & 15, P[3 * i], P[3 * i + 1], P[3 * i + 2], S, t)));
  // La réponse ne dépend que de la place des deux bouts : deux morceaux cousus bord à bord se coupent au même endroit
  const utile = (a, b) => {
    const ea = E[3 * a] || E[3 * a + 1] || E[3 * a + 2], eb = E[3 * b] || E[3 * b + 1] || E[3 * b + 2]; if (!ea || !eb) return false;
    const x = (P[3 * a] + P[3 * b]) / 2, y = (P[3 * a + 1] + P[3 * b + 1]) / 2, z = (P[3 * a + 2] + P[3 * b + 2]) / 2, h = H[a] & 15; if (cache(h, x, y, z, t)) return false;
    let da = 0, db = 0; for (let k = 0; k < 3; k++) { const d = (P[3 * b + k] - P[3 * a + k]) / 2; da += d * E[3 * a + k]; db -= d * E[3 * b + k]; }
    let r = 0; for (let k = 0; k < 3; k++) r += (da * E[3 * a + k] + db * E[3 * b + k]) ** 2;
    const rond = 0.36 * Math.sqrt(r); return rond > TOLERANCE || rond + Math.abs(relief(h, x, y, z, S, t) - (plisEn(a) + plisEn(b)) / 2) > TOLERANCE;
  };
  for (let f = 0; f < index.length; f += 3) {
    const a = index[f], b = index[f + 1], c = index[f + 2]; if (f % 1800 === 1797) yield;
    if (!DRAPE.has(H[a] & 15) || !DRAPE.has(H[b] & 15) || !DRAPE.has(H[c] & 15)) { I.push(a, b, c); continue; }
    const x = milieu(a, b), y = milieu(b, c), z = milieu(c, a), nb = (x >= 0) + (y >= 0) + (z >= 0);
    if (nb === 3) I.push(a, x, z, x, b, y, z, y, c, x, y, z); else if (!nb) I.push(a, b, c); else if (nb === 1) { if (x >= 0) I.push(a, x, c, x, b, c); else if (y >= 0) I.push(b, y, a, y, c, a); else I.push(c, z, b, z, a, b); } else if (x < 0) I.push(c, z, y, z, a, y, a, b, y); else if (y < 0) I.push(a, x, z, x, b, z, b, c, z); else I.push(b, y, x, y, c, x, c, a, x);
  }
  const m = neufs.length / 2, total = n + m, R = {}, agrandir = (s, k) => { const r = new s.constructor(total * k); r.set(s); return r; };
  for (const [nom, k] of [['p', 3], ['no', 3], ['c', 3], ['ri', 4], ['ma', 1], ['si', 4], ['sw', 4]]) R[nom] = agrandir(A[nom], k);
  const h = agrandir(H, 1), e = agrandir(E, 3), os = new Map();
  for (let q = 0; q < m; q++) {
    if (q % 1500 === 1499) yield; const a = neufs[2 * q], b = neufs[2 * q + 1], i = n + q; let da = 0, db = 0;
    for (let k = 0; k < 3; k++) { const d = (A.p[3 * b + k] - A.p[3 * a + k]) / 2; da += d * E[3 * a + k]; db -= d * E[3 * b + k]; }
    let lo = 0, le = 0;
    for (let k = 0; k < 3; k++) {
      // Le milieu, ramené sur les plans tangents des deux bouts (Phong) : l'arête devient un arc
      R.p[3 * i + k] = (A.p[3 * a + k] + A.p[3 * b + k]) / 2 - 0.36 * (da * E[3 * a + k] + db * E[3 * b + k]);
      const v = A.no[3 * a + k] + A.no[3 * b + k]; R.no[3 * i + k] = v; lo += v * v; const w = E[3 * a + k] + E[3 * b + k]; e[3 * i + k] = w; le += w * w;
      R.c[3 * i + k] = (A.c[3 * a + k] + A.c[3 * b + k]) / 2;
    }
    lo = Math.sqrt(lo) || 1; le = Math.sqrt(le) || 1; for (let k = 0; k < 3; k++) { R.no[3 * i + k] /= lo; e[3 * i + k] /= le; }
    for (let k = 0; k < 4; k++) R.ri[4 * i + k] = (A.ri[4 * a + k] + A.ri[4 * b + k]) / 2;
    R.ma[i] = A.ma[a]; h[i] = H[a] & GALON && H[b] & GALON ? H[a] : H[a] & 15;
    os.clear(); for (const s of [a, b]) for (let k = 0; k < 4; k++) { const w = A.sw[4 * s + k]; if (w > 0) os.set(A.si[4 * s + k], (os.get(A.si[4 * s + k]) || 0) + w / 2); }
    const l = [...os].sort((u, v) => v[1] - u[1]).slice(0, 4), s = l.reduce((x, y) => x + y[1], 0) || 1; l.forEach(([o, w], k) => { R.si[4 * i + k] = o; R.sw[4 * i + k] = w / s; });
  }
  return { A: R, H: h, E: e, index: I, total };
}

/**
 * Coud une géométrie sortie du batisseur (elle porte userData.pieces). detail : 0 foule (teintes seules), 1 moyen (plis au sommet), 2 et 3 proche.
 * Par étapes : `yield*` depuis une fabrique (humain.js), qui répartit le travail sur plusieurs images.
 */
export function* coudre(g, t, detail) {
  let H = g.userData.pieces; delete g.userData.pieces; if (!H) return g;
  const at = g.attributes, S = tirer(t); let A = { p: at.position.array, no: at.normal.array, c: at.color.array, ri: at.aRide.array, ma: at.aMat.array, si: at.skinIndex.array, sw: at.skinWeight.array }, n = at.position.count, index = g.index.array, E = dehors(A.p, A.no, H, n); if (detail) yield;
  if (detail > 1) { ({ A, H, E, index, total: n } = yield* arrondir(A, H, index, E, S, t)); yield; }
  const T = new Float32Array(4 * n), { p, no, c } = A, connus = new Map(), etoffe = NOMS_PIECES.map((nom, i) => (i ? etoffeDe(t, nom) : 0));
  const rayure = t.robe.motif ? { fine: 1, large: 2, groupe: 3 }[t.robe.motif] * 32768 + code15(t.robe.rayure || t.robe.parement || '#3a2a20') : 0, h = 0.004, bas = t.robe.bas ?? 0.13, reprise = RAPIECES[t.nom] ? Math.floor(t.graine) % RAPIECES[t.nom] : 0;
  for (let i = 0; i < n; i++) {
    if (detail && i % 1200 === 1199) yield; const q = H[i], piece = q & 15; if (!piece) continue;
    const x = p[3 * i], y = p[3 * i + 1], z = p[3 * i + 2], ku = piece === PIECE.burnous ? 0.5 : 1;
    if (A.ma[i] === 16 || A.ma[i] === 6 || A.ma[i] === 17) continue; // peau, cuir, métal : pas une étoffe
    T[4 * i] = etoffe[piece] + (q & GALON ? 16 : 0) + (piece <= PIECE.gilet ? 32 : 0) + (piece === PIECE.robe ? 64 * reprise : 0); T[4 * i + 2] = A.ri[4 * i] * ku * (LARGEUR[piece] || 1); T[4 * i + 3] = piece === PIECE.robe ? rayure || Math.round(1000 * bas) : piece === PIECE.manche ? rayure : piece === PIECE.burnous ? Math.round(1000 * (t.burnous.bas ?? 0.26)) : 0; // sans rayure : hauteur de l'ourlet, qui s'effiloche
    if (piece === PIECE.burnous) T[4 * i + 1] = 0.75 * adoucir(1.15, 0.3, y); else if (piece === PIECE.voile) T[4 * i + 1] = 0.5 * adoucir(1.38, 1.0, y); else if (piece === PIECE.robe) T[4 * i + 1] = 0.32 * adoucir(0.6, bas, y);
    else if (piece === PIECE.manche) T[4 * i + 1] = 0.3 * adoucir(1.05, 0.92, y) * Math.min(1.3, t.manches.ample ?? 1) * (t.burnous && !t.burnous.rejete ? 0.12 : 1); else if (piece === PIECE.ceinture) T[4 * i + 1] = 0.8 * adoucir(1.03, 0.78, y);
    else if (piece === PIECE.coiffe) for (let k = 0; k < 4; k++) if (A.si[4 * i + k] === PAN) T[4 * i + 1] = 0.9 * A.sw[4 * i + k];
    if (piece === PIECE.jambes && detail && bas < 0.42) { const k = 0.013 * adoucir(bas + 0.02, bas + 0.12, y); p[3 * i] -= k * no[3 * i]; p[3 * i + 2] -= k * no[3 * i + 2]; } // sous la robe, la culotte ne frotte plus l'étoffe
    if (!DRAPE.has(piece)) continue;
    const ex = E[3 * i], ey = E[3 * i + 1], ez = E[3 * i + 2]; if (!ex && !ey && !ez) { T[4 * i + 1] *= -1; const o = sousCouche(piece, x, y, z, t) * 0.7; c[3 * i] *= o; c[3 * i + 1] *= o; c[3 * i + 2] *= o; p[3 * i + 1] += pendre(piece, x, y, z, S, t); continue; }
    // Les sommets confondus (couture, changement de couleur) bougent ensemble : le calcul ne dépend que de la place et de la pièce
    const cle = piece + ',' + Math.round(x * 2e4) + ',' + Math.round(y * 2e4) + ',' + Math.round(z * 2e4); let R = connus.get(cle);
    if (!R) {
      const f = relief(piece, x, y, z, S, t); let ux = ez, uy = 0, uz = -ex; const l = Math.hypot(ux, uz); if (l < 1e-3) { ux = 1; uz = 0; } else { ux /= l; uz /= l; }
      const vx = ey * uz - ez * uy, vy = ez * ux - ex * uz, vz = ex * uy - ey * ux;
      R = [f, (relief(piece, x + ux * h, y + uy * h, z + uz * h, S, t) - f) / h, (relief(piece, x + vx * h, y + vy * h, z + vz * h, S, t) - f) / h, ux, uy, uz, vx, vy, vz, pendre(piece, x, y, z, S, t)]; connus.set(cle, R);
    }
    const f = R[0], du = R[1] * 1.15, dv = R[2] * 1.15; if (detail || f < -0.009) { p[3 * i] += ex * f; p[3 * i + 1] += ey * f + R[9]; p[3 * i + 2] += ez * f; }
    if (detail) { let nx = no[3 * i] - du * R[3] - dv * R[6], ny = no[3 * i + 1] - du * R[4] - dv * R[7], nz = no[3 * i + 2] - du * R[5] - dv * R[8]; const l = Math.hypot(nx, ny, nz) || 1; no[3 * i] = nx / l; no[3 * i + 1] = ny / l; no[3 * i + 2] = nz / l; }
    const o = sousCouche(piece, x, y, z, t) * (1 - (y > 1.09 && (piece === PIECE.robe || piece === PIECE.gilet) ? 0.2 : 0.4) * adoucir(0, 0.0095, -f) + 0.12 * adoucir(0.003, 0.015, f)); c[3 * i] *= o; c[3 * i + 1] *= o * (o < 1 ? 0.985 : 1); c[3 * i + 2] *= o * (o < 1 ? 0.97 : 1);
  }
  if ((t.burnous && !t.burnous.rejete) || t.coiffe?.type === 'voile') g.userData.enveloppe = envelopper(p, H, index); // la place que l'étoffe laisse aux mains
  if (g.userData.accroches) { if (detail) poserSurEtoffe(g.userData.accroches, p, A.si, A.sw, H, index); delete g.userData.accroches; }
  const r = new THREE.BufferGeometry(), F = (a, k) => new THREE.BufferAttribute(a, k);
  r.setAttribute('aMat', F(A.ma, 1)); r.setAttribute('aRide', F(A.ri, 4)); r.setAttribute('aTissu', F(T, 4)); r.setAttribute('position', F(p, 3)); r.setAttribute('normal', F(no, 3)); r.setAttribute('color', F(c, 3)); r.setAttribute('skinIndex', F(A.si, 4)); r.setAttribute('skinWeight', F(A.sw, 4));
  if (g.morphAttributes.position) { r.morphAttributes.position = g.morphAttributes.position.map((a) => { const d = new Float32Array(3 * n); d.set(a.array); return F(d, 3); }); r.morphTargetsRelative = true; }
  if (detail > 1) { yield; r.setIndex(new THREE.BufferAttribute(ajouterOmbre(p, index, H, DRAPE), 1)); r.setDrawRange(0, index.length); r.userData.visibles = index.length; } else r.setIndex(g.index);
  Object.assign(r.userData, g.userData, { triangles: index.length / 3, habits: detail ? H : null }); // habits : la pièce de chaque sommet, pour l'assise (etoffes_assis.js)
  return r;
}
