// Tête et mains : la vraie forme vient de ressources/corps.bin, la vie vient d'ici.
// Teint, cernes, lèvres, barbe sous la peau, rides, yeux humides.
import { ARTICULATIONS, EXPRESSIONS, NOMS_EXPRESSIONS, lireTete, lireMain } from './donnees.js';
import { MATIERES, teinte, virer, eclat } from './batisseur.js';
import { RELIEFS, deplier } from './reliefs.js';
import { adoucir, bosse, mixer } from './maths.js';
import { teteFine, mainFine } from './subdiviser.js';
import { bouche } from './bouche.js';
import { OS_DOIGTS } from './squelette.js';
import { section } from './vetements.js';

export { YT, YEUX, surface, azimut } from './crane.js';

const g2 = (x, y, rx, ry) => Math.exp(-((x / rx) ** 2) - (y / ry) ** 2);
/** Bruit lent de position : taches du teint, jamais uniforme. */
const tache = (x, y, z, f) => Math.sin(x * f + 1.7 * Math.sin(y * f * 0.7)) * Math.sin(y * f * 1.3 + 2 * Math.sin(z * f)) * Math.sin(z * f * 0.9 + x * f * 0.4);

/** Part de saleté d'un métier en un point de la main ou du bras : poussière prise par plaques, forte au bout des doigts. dos : 1 au dos de la main, 0 dans la paume. */
export function salissure(o, x, y, z, dos) {
  const h = o.haut ?? 0.9, plaques = adoucir(-0.5, 0.4, tache(x, y, z, 70));
  return o.force * adoucir(h + 0.06, h - 0.05, y) * (0.22 + 0.78 * adoucir(0.875, 0.8, y)) * (0.4 + 0.6 * plaques) * (0.45 + 0.55 * dos) * (o.doigts ? adoucir(0.83, 0.79, y) : 1);
}
/** Bord supérieur de la barbe sur la joue, puis présence de la barbe (0 à 1) en un point du visage de référence. */
export function zoneBarbe(style, x, y, z, flou = 0) {
  if (!style) return 0;
  const a = Math.abs(x);
  const levres = 1 - adoucir(0.8, 1.15, Math.hypot(a / 0.0265, (y - 1.5745) / 0.0105));
  const moustache = adoucir(0.034, 0.027, a) * adoucir(1.583, 1.5865, y) * adoucir(1.598, 1.592, y) * adoucir(0.09, 0.098, z) * (1 - 0.6 * bosse(a * a, 0.0035));
  if (style === 'moustache') return moustache;
  const bouc = adoucir(0.03, 0.022, a) * adoucir(1.5635, 1.557, y) * adoucir(1.512, 1.522, y) * adoucir(0.04, 0.065, z);
  if (style === 'bouc') return Math.max(moustache * 0.9, bouc);
  // Collier : la barbe suit la mâchoire, joues et lèvre rasées
  if (style === 'collier') return adoucir(1.56 + 0.055 * adoucir(0.036, 0.074, a), 1.55 + 0.05 * adoucir(0.036, 0.074, a), y) * adoucir(1.5, 1.52, y) * adoucir(-0.012, 0.012, z) * (z < 0.04 ? adoucir(1.5, 1.545, y) : 1) * (1 - levres);
  const haut = a < 0.036 ? 1.5745 + (a > 0.024 ? 0.012 * (a - 0.024) / 0.012 : -0.016 * (1 - a / 0.024)) : 1.5865 + 0.05 * adoucir(0.036, 0.078, a);
  const joue = adoucir(haut + 0.009 + flou, haut - 0.007 - flou, y) * adoucir(1.5, 1.52, y) * adoucir(-0.012, 0.012, z) * (z < 0.04 ? adoucir(1.5, 1.545, y) : 1);
  return Math.max(moustache, joue) * (1 - levres);
}
/** Cuir chevelu : front dégagé, tempes, nuque. recul : calvitie du front (m). */
export function zoneCheveux(x, y, z, recul = 0, flou = 0) {
  const a = Math.abs(x), front = 1.704 + recul + 0.006 * Math.cos(a * 90) - (flou ? 0.018 : 0.035) * adoucir(0.05, 0.07, a) * adoucir(0.0, 0.03, z);
  const ligne = z > -0.02 ? 1.598 + (front - 1.598) * (flou ? adoucir(-0.012, 0.056, z) : adoucir(0.012, 0.042, z)) : 1.566 + 0.032 * adoucir(-0.055, -0.02, z);
  const oreille = flou ? 1 - adoucir(0.058, 0.07, a) * adoucir(1.15, 0.7, Math.hypot((y - 1.625) / 0.034, (z + 0.006) / 0.024)) : a > 0.066 ? adoucir(0.85, 1.12, Math.hypot((y - 1.636) / 0.043, (z + 0.006) / 0.03)) : 1;
  return adoucir(ligne - 0.005 - flou, ligne + 0.009 + flou, y) * oreille;
}

const BOUTONS = [[0.021, 1.684, 0.002], [-0.031, 1.691, 0.0016], [-0.038, 1.601, 0.0021], [0.034, 1.587, 0.0017], [0.009, 1.549, 0.0019], [-0.012, 1.676, 0.0014], [0.046, 1.606, 0.0015]];
const CACHE = { calotte: 1.735, foulard: 1.71, turban: 1.698, cheche: 1.698, casque: 1.7, bonnet: 1.712, chechia: 1.712, voile: 1.716 };

/** Peint et pose la tête. finesse : 4 (gros plan, sans les yeux), 3 (héros), 2, 1, 0. */
export function sculpterTete(b, t, finesse) {
  const v = t.visage, q = finesse > 3 ? teteFine(v.forme) : lireTete(v.forme, finesse === 2 && !t.coiffe ? 3 : finesse), n = q.nb, C = q.canon, p = q.p.slice(0, 3 * n), c = new Float32Array(3 * n), si = new Uint8Array(4 * n), sw = new Float32Array(4 * n), m = new Float32Array(n).fill(MATIERES.peau), r = new Float32Array(3 * n);
  const peau = teinte(t.peau), os = ['tete', 'cou', 'torse'].map((x) => b._os(x)), age = v.age || 0, k = [0, 0, 0], [couche, force] = v.rides || [0, 0], barbe = t.barbe, gris = v.jeune ? 0 : 1;
  const sang = Math.min(1, 0.25 + 4.5 * (0.2126 * peau[0] + 0.7152 * peau[1] + 0.0722 * peau[2])); // sur une peau sombre, le rouge affleure moins
  for (let i = 0; i < n; i++) {
    const x = C[3 * i], y = C[3 * i + 1], z = C[3 * i + 2], a = Math.abs(x), f = z > 0.02 ? 1 : 0;
    k[0] = peau[0]; k[1] = peau[1]; k[2] = peau[2];
    eclat(k, 1 + (finesse > 3 ? 0.04 : 0.1) * tache(x, y, z, 60) + 0.06 * tache(x + 1, y, z, 170));
    if (f) {
      // Le sang affleure : nez, pommettes, oreilles ; le front tanne.
      virer(k, '#8f3f30', sang * (0.3 * g2(a, y - 1.6, 0.017, 0.014) + (v.petit ? 0.24 : 0.16 + 0.1 * age) * g2(a - 0.045, y - 1.609, 0.017, 0.013) + 0.1 * g2(a, y - 1.54, 0.016, 0.01)));
      eclat(k, 1 - 0.1 * g2(a, y - 1.69, 0.05, 0.016));
      // Cernes et creux de l'orbite
      const creux = 1 - 0.6 * (v.petit || 0); virer(k, '#3f2230', creux * (0.16 + 0.34 * age + (v.cernes || 0)) * g2(a - 0.027, y - 1.6275, 0.015, 0.0062) + creux * 0.22 * g2(a - 0.017, y - 1.638, 0.006, 0.008) + creux * (0.12 + 0.16 * age) * g2(a - 0.032, y - 1.6525, 0.017, 0.006));
      // Lèvres : couleur sourde, ligne de bouche sombre
      const lv = Math.hypot(a / 0.0245, (y - (1.5748 + 0.0012 * Math.cos(a * 260))) / (v.femme && y > 1.5748 ? 0.0066 : 0.0092)), dans = adoucir(1.12, 0.86, lv);
      virer(k, sang < 0.75 ? '#4a2824' : v.femme ? '#7e3b36' : '#6f3a33', dans * (v.femme ? 0.5 : v.jeune ? 0.3 : 0.5 - 0.18 * age));
      if (finesse > 0) eclat(k, 1 - (0.55 - 0.3 * (v.petit || 0)) * adoucir(0.111, 0.103, z) * adoucir(0.8, 0.3, lv));
      if (finesse < 2) { // modèles allégés : trop peu de relief pour faire de l'ombre, on la peint sur les sommets qui restent
        const fort = finesse ? 0.7 : 1;
        virer(k, '#1f110d', fort * ((finesse ? 0.62 : 0.85) * g2(a - 0.0295, y - (finesse ? 1.647 : 1.6455), 0.021, finesse ? 0.0085 : 0.011) + 0.3 * g2(a, y - 1.5955, 0.015, 0.0035)));
        virer(k, '#2a100d', fort * (0.72 - 0.42 * adoucir(0.008, 0.024, a)) * adoucir(0.0045, 0.002, Math.abs(y - 1.572)) * adoucir(0.027, 0.0235, a));
      }
      // Bord des paupières, un peu rouge et humide
      const d = Math.hypot(a - 0.0298, y - 1.642, z - 0.078);
      virer(k, '#5e2a26', 0.55 * adoucir(0.0166, 0.0148, d));
      if (v.jeune || v.femme) virer(k, '#1c1210', 0.55 * adoucir(0.0163, 0.0148, d) * adoucir(1.641, 1.644, y));
    } else virer(k, '#8f3f30', 0.22 * g2(a - 0.083, y - 1.635, 0.01, 0.03));
    // Ombre du sourcil sous ses poils : de loin, il reste d'un seul trait
    if (f && y > 1.65 && y < 1.68) {
      const u = (a - 0.0105) / 0.04, h = y - ((v.pose ? 1.6586 + 0.0082 * Math.sin(Math.PI * Math.min(1, Math.max(0, u * 0.78 + 0.03))) : 1.6595 + 0.0085 * Math.sin(Math.PI * Math.min(1, Math.max(0, u * 0.86 + 0.08)))) - 0.003 * u);
      virer(k, t.poil, (finesse > 3 ? 0.42 : finesse > 1 ? 0.62 : finesse ? 0.75 : 0.9) * adoucir(-0.08, 0.1, u) * adoucir(finesse > 1 ? 1.08 : 1.25, 0.8, u) * Math.exp(-((h / (finesse ? (finesse > 1 ? 0.0034 : 0.0055) * (v.sourcil ?? 1) : 0.0095)) ** 2)));
    }
    // Taches de l'âge, sel de la barbe rasée
    if (age > 0.6) virer(k, '#4e2f22', (t.heros ? 0.3 : 0.17) * adoucir(0.42, 0.6, tache(x + 0.3, y, z, 260)) * adoucir(1.6, 1.66, y));
    if (gris) virer(k, '#2c2624', (v.femme ? 0 : 0.2) * zoneBarbe('courte', x, y, z));
    else if (finesse > 3 && !v.femme && !v.petit) { // quinze ans : une ombre sur la lèvre, quelques boutons
      virer(k, '#33241d', 0.3 * zoneBarbe('moustache', x, y, z));
      for (const [bx, by, br] of BOUTONS) virer(k, '#8a3a2c', 0.42 * Math.exp(-((x - bx) ** 2 + (y - by) ** 2) / (br * br)) * f);
    }
    if (v.rase) virer(k, '#2c2624', v.rase * zoneCheveux(x, y, z, v.calvitie)); // crâne rasé : l'ombre du poil
    if (v.farine) virer(k, '#c9bfa8', v.farine * Math.min(1, 1.3 * g2(a, y - 1.603, 0.009, 0.01) * f + 0.55 * adoucir(0.25, 0.8, tache(x, y + 0.2, z, 60)) * (g2(a - 0.042, y - 1.615, 0.018, 0.016) + g2(a - 0.02, y - 1.69, 0.03, 0.012)))); // le bout du nez, une pommette, le front essuyé du poignet
    // Sous la barbe et les cheveux, la peau prend la teinte du poil et gonfle : pas de peau entre les mèches.
    const flou = finesse === 2 ? 0.008 : 0, zb = zoneBarbe(barbe, x, y, z, flou), zc = t.cheveux ? zoneCheveux(x, y, z, v.calvitie, flou) * (t.coiffe && t.cheveux === 'longs' ? adoucir(0.03, 0.0, z) : 1) : 0, poil = Math.max(zb * (barbe === 'courte' ? 0.75 : 0.9) * (y > 1.58 && a < 0.036 && finesse > 1 ? 0.45 : 1), zc * 0.95);
    if (poil > 0.02) {
      virer(k, zb > zc ? t.poilBarbe || t.poil : t.poil, poil * (finesse > 3 ? (zc > zb ? 0.94 : zb > zc && barbe !== 'moustache' ? { courte: 0.66, collier: 0.72, pleine: 0.84, longue: 0.84 }[barbe] ?? 0.6 : 0.45) : finesse > 2 ? 0.6 : 0.92)); eclat(k, 1 - (finesse > 3 ? 0.35 : finesse > 2 ? 0.55 : 0.45) * poil);
      if (poil > 0.5 && finesse < 2) m[i] = finesse && !t.heros && zc > zb && t.cheveux === 'boucles' ? MATIERES.laine + 0.4 : MATIERES.poil; // boucles : la toison mate au contour effiloché, déjà dans la matière
      const menton = g2(a, y - 1.535, 0.03, 0.02) * f, e = finesse > 3 ? 0 : zb * (finesse > 1 ? 0.002 : { courte: 0.006, pleine: 0.013, longue: 0.016, bouc: 0.008, moustache: 0.005 }[barbe] ?? 0.004) + zc * (finesse > 1 ? (t.cheveux === 'boucles' && !t.heros && finesse < 3 ? 0.0055 + 0.0035 * tache(x, y, z, 150) : 0.002) : t.cheveux === 'boucles' ? (t.heros ? 0.008 : 0.0085 + 0.003 * Math.sin(i * 2.4)) : 0.008); // boucles courtes : une toison bosselée
      for (let w = 0; w < 3; w++) p[3 * i + w] += q.n[3 * i + w] * e;
      if (finesse < 2 && zb > 0.3) p[3 * i + 1] -= menton * ({ longue: 0.15, pleine: 0.035, bouc: 0.05 }[barbe] || 0);
    }
    const cou = adoucir(1.56, 1.535, y), fond = finesse > 3 ? 0.62 + 0.14 * cou : 0.34 + 0.34 * cou; eclat(k, fond + (1 - fond) * Math.min(1, q.ao[i] / (finesse > 3 ? 225 : 235)));
    if (y < 1.55) eclat(k, 1 - (finesse > 3 ? 0.1 : 0.14) * adoucir(1.55, 1.47, y));
    c.set(k, 3 * i);
    for (let w = 0; w < 3; w++) { si[4 * i + w] = os[w]; sw[4 * i + w] = q.poids[3 * i + w] / 255; }
    if (finesse > 1) { const uv = deplier(x, y, z); r[3 * i] = uv[0]; r[3 * i + 1] = uv[1]; r[3 * i + 2] = couche + Math.min(0.99, force * adoucir(-0.005, 0.03, z) * (1 - 0.8 * zb)); }
  }
  if (!finesse) for (let i = 0; i < n; i++) if (q.ao[i] < 80 && Math.abs(C[3 * i + 1] - 1.572) < 0.009 && C[3 * i + 2] > 0.05 && C[3 * i + 2] < 0.098) { p[3 * i] *= 0.45; p[3 * i + 2] -= 0.02; } // l'intérieur de la bouche percerait la joue simplifiée
  // Sous un voile, l'oreille est couchée : sa pointe percerait l'étoffe.
  if (finesse < 4 && t.coiffe?.type === 'voile') for (let i = 0; i < n; i++) if (Math.abs(p[3 * i]) > 0.073 && C[3 * i + 1] > 1.58) p[3 * i] = Math.sign(p[3 * i]) * 0.073;
  if (finesse < 4 && t.coiffe?.style) for (let i = 0; i < n; i++) { const k = 0.009 * adoucir(1.7, 1.714, C[3 * i + 1]); if (k > 0) for (let w = 0; w < 3; w++) p[3 * i + w] -= q.n[3 * i + w] * k; } // le crâne rentre sous le voile serré
  // Le cou s'évase vers les trapèzes et passe sous l'étoffe : resserré dans le col, il faisait une tête de poupée. Sa grosseur suit le corps.
  const gros = t.cou ?? 1, gorge = Math.min(0.058, section(t, 1.474).av * 0.82 - 0.006); // un petit col ne reçoit pas une gorge d'adulte
  for (let i = 0; i < n; i++) {
    const y = C[3 * i + 1]; if (y > 1.57) continue;
    const ev = Math.max(0, 1.54 - y), large = 1 + (gros - 1) * adoucir(1.57, 1.53, y) * Math.max(adoucir(1.535, 1.5, y), adoucir(0.065, 0.02, p[3 * i + 2])), X = p[3 * i] * large, z = (p[3 * i + 2] + 0.012) * large; // le menton garde sa ligne
    const rx = (0.0595 + 0.33 * Math.min(0.056, ev)) * gros, rz = z < 0 ? (0.056 + 0.36 * Math.min(0.056, ev)) * gros : 0.066 * gros, R = Math.hypot(X / rx, z / rz);
    let q = 1; if (R > 1) q = 1 + (1 + 0.05 * Math.min(0.5, R - 1)) / R * adoucir(1.538, 1.497, y) - adoucir(1.538, 1.497, y);
    p[3 * i] = X * q; p[3 * i + 2] = z * q - 0.012;
    // La gorge avance jusqu'à l'étoffe : rien de creux dans l'encolure
    if (z > 0 && y < 1.5) p[3 * i + 2] = Math.max(p[3 * i + 2], mixer(p[3 * i + 2], gorge * Math.sqrt(Math.max(0, 1 - (p[3 * i] / 0.09) ** 2)), adoucir(1.5, 1.468, y)));
  }
  // Sous le col, le cou reste dans l'habit, tout autour. La mesure se fait tête agrandie et os abaissés, comme humain.js les pose.
  const gl = t.tete / (t.large ?? 1) - 1, gz = t.tete / (1 + ((t.large ?? 1) - 1) * 0.8) - 1, baisse = 0.008 + 0.02 + 0.026 * (v.petit || 0);
  for (let i = 0; i < n; i++) {
    const y = p[3 * i + 1]; if (C[3 * i + 1] > 1.55) continue;
    const h = q.poids[3 * i] / 255, sx = 1 + h * gl, sz = 1 + h * gz, X = p[3 * i] * sx, Z = p[3 * i + 2] * sz, ca = Z / (Math.hypot(X, Z) || 1), Y = y + h * ((y - 1.535) * (t.tete - 1) - baisse) - (q.poids[3 * i + 1] / 255) * 0.02;
    const col = Y + 0.011 + 0.021 * ca, k = Math.max(adoucir(1.532, 1.496, col), adoucir(1.56, 1.504, col) * adoucir(0.75, 0.25, ca)) * (1 - adoucir(0.55, 0.9, h) * adoucir(0.2, 0.6, ca)); if (k <= 0) continue; // hauteur correspondante sur l'habit, dont le col descend devant et monte derrière
    const e = section(t, Math.min(1.474, Math.max(1.3, col))), s = 1 - 0.24 * adoucir(1.458, 1.502, col), R = Math.hypot(X / (e.rx * s - 0.006), Z / ((Z > 0 ? e.av : e.ar) * s - 0.007)); // passé le bord, le col se referme : la peau aussi
    if (R > 1) { const m = 1 + (1 / R - 1) * k; p[3 * i] *= m; p[3 * i + 2] *= m; }
  }
  // Ce que la coiffe cache n'est pas dessiné.
  let index = [];
  const sousCol = (i) => finesse < 4 && C[3 * i + 1] < 1.443;
  for (let i = 0; i < q.index.length; i += 3) if (!sousCol(q.index[i]) || !sousCol(q.index[i + 1]) || !sousCol(q.index[i + 2])) index.push(q.index[i], q.index[i + 1], q.index[i + 2]);
  const seuil = t.coiffe && (t.coiffe.style ? 1.735 : CACHE[t.coiffe.type]);
  if (seuil) { const l = []; for (let i = 0; i < index.length; i += 3) if (Math.min(C[3 * index[i] + 1], C[3 * index[i + 1] + 1], C[3 * index[i + 2] + 1]) < seuil) l.push(index[i], index[i + 1], index[i + 2]); index = l; }
  const cibles = finesse > 3 ? null : finesse > 1 ? NOMS_EXPRESSIONS.map((nom) => { const e = EXPRESSIONS[nom], rangs = [], d = []; for (let i = 0; i < e.rangs.length; i++) if (e.rangs[i] < n) { rangs.push(e.rangs[i]); for (let w = 0; w < 3; w++) d.push(e.d[3 * i + w] * q.echelle); } return { rangs, d }; }) : null;
  b.brut({ n, p, no: q.n.subarray(0, 3 * n), c, si, sw, m, r, index, cibles });
  if (finesse > 1) jupeDuCou(b, { n, p, no: q.n, c, si, sw, index });
  if (finesse > 1) { const d = bouche(q, os[0], MATIERES.peau, age); if (d) b.brut(d); }
  if (finesse < 4) q.yeux.forEach((y, i) => oeil(b, y, i ? 'oeilD' : 'oeilG', t.iris, finesse, age));
}

/** Prolonge sous l'étoffe le bord du bas du cou, là où la maille finit au-dessus du col : sans cela, il se découpe en dents de scie. */
function jupeDuCou(b, { n, p, no, c, si, sw, index }) {
  const aretes = new Map(), rang = new Map(), src = [], P = [], N = [], K = [], S = [], W = [], f = [];
  for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) aretes.set(index[i + k] * n + index[i + ((k + 1) % 3)], [index[i + k], index[i + ((k + 1) % 3)]]);
  const poser = (v, bas) => { const cle = v * 2 + bas; let r = rang.get(cle); if (r !== undefined) return r; r = src.length; rang.set(cle, r); src.push(v); for (let w = 0; w < 3; w++) { P.push(bas ? (w === 1 ? Math.min(1.415, p[3 * v + 1] - 0.01) : p[3 * v + w] * 0.98) : p[3 * v + w]); N.push(no[3 * v + w]); K.push(c[3 * v + w] * (bas ? 0.8 : 1)); } for (let w = 0; w < 4; w++) { S.push(si[4 * v + w]); W.push(sw[4 * v + w]); } return r; };
  for (const [u, v] of aretes.values()) if (!aretes.has(v * n + u) && p[3 * u + 1] < 1.52 && p[3 * v + 1] < 1.52) { const a = poser(u, 0), d = poser(v, 0), A = poser(u, 1), D = poser(v, 1); f.push(d, a, A, d, A, D); }
  if (f.length) b.brut({ n: src.length, p: new Float32Array(P), no: new Float32Array(N), c: new Float32Array(K), si: new Uint8Array(S), sw: new Float32Array(W), m: new Float32Array(src.length).fill(MATIERES.peau), index: f });
}

/** Globe : pupille, iris rayonné cerclé de sombre, blanc terni ; le haut reste dans l'ombre de la paupière. */
function oeil(b, { c, r }, os, iris, finesse, age) {
  const n = [6, 8, 10, 14][finesse], T = finesse > 1 ? [0, 0.13, 0.165, 0.3, 0.42, 0.455, 0.5, 0.8, 1.3] : [0, 0.22, 0.46, 0.5, 1.5];
  const l = b.matiere, tissu = b.tissu; b.matiere = MATIERES.oeil; b.tissu = null;
  const I = teinte(iris), ombrage = b.ombrage; b.ombrage = null;
  b.grille(T.length - 1, n, (i, j) => { const a = (j / n) * Math.PI * 2, t = T[i], q = r * 0.985 + 0.0007 * Math.max(0, 1 - (t / 0.5) ** 2); return [c[0] + q * Math.sin(t) * Math.sin(a), c[1] + q * Math.sin(t) * Math.cos(a), c[2] + q * Math.cos(t)]; }, '#b3a596', os, {
    nuancer(i, j, p, k) {
      const t = T[i], y = (p[1] - c[1]) / r;
      if (t < 0.24) k[0] = k[1] = k[2] = 0.003;
      else if (t < 0.48) { const e = (0.55 + 0.75 * ((j * 7919) % 11) / 11) * (t > 0.44 ? 0.3 : t > 0.35 ? 1.0 : 1.5); k[0] = I[0] * e; k[1] = I[1] * e; k[2] = I[2] * e; } else virer(k, '#6e2f28', 0.12 + 0.35 * adoucir(0.6, 1.1, t) + 0.12 * age);
      eclat(k, 1 - 0.6 * adoucir(0.08, 0.45, y) - 0.2 * adoucir(-0.25, -0.5, y));
      k.neige = -1; k.disque = [(p[0] - c[0]) / (0.46 * r), (p[1] - c[1]) / (0.46 * r)]; // signale l'œil au matériau, et la place dans l'iris
    },
  });
  b.matiere = l; b.tissu = tissu; b.ombrage = ombrage;
}

const JOINTURES = Object.entries(ARTICULATIONS).filter(([k]) => /^[2-5]-[12]$/.test(k)).map((e) => e[1]);
/** Milieu des ongles (main gauche), pour les mains sans ongles modelés : un peu après la dernière articulation. */
const ONGLES = [1, 2, 3, 4, 5].map((d) => { const a = ARTICULATIONS[d + '-2'], b = ARTICULATIONS[d + '-3']; return b.map((x, k) => x + (x - a[k]) * 0.62); });
const OS_MAIN = ['avantBras', 'main', ...OS_DOIGTS];
/** Pose les deux mains. nu : avant-bras découverts jusqu'au coude. */
export function poserMains(b, t, finesse, nu) {
  const q = finesse > 3 ? mainFine(t.main || 'adulte') : lireMain(t.main || 'adulte', finesse), n = q.nb, peau = teinte(t.peau), k = [0, 0, 0], vieux = t.main === 'vieux', g = t.mains || 1;
  for (const s of [1, -1]) {
    const rangs = OS_MAIN.map((o) => b._os(o + (s > 0 ? 'G' : 'D'))), p = new Float32Array(3 * n), no = new Float32Array(3 * n), c = new Float32Array(3 * n), si = new Uint8Array(4 * n), sw = new Float32Array(4 * n);
    for (let i = 0; i < n; i++) {
      const x = q.p[3 * i], y = q.p[3 * i + 1], z = q.p[3 * i + 2], e = y < 0.884 ? g : 1;
      p[3 * i] = s * (0.176 + (x - 0.176) * e); p[3 * i + 1] = 0.884 + (y - 0.884) * e; p[3 * i + 2] = -0.005 + (z + 0.005) * e;
      no[3 * i] = s * q.n[3 * i]; no[3 * i + 1] = q.n[3 * i + 1]; no[3 * i + 2] = q.n[3 * i + 2];
      k[0] = peau[0]; k[1] = peau[1]; k[2] = peau[2];
      eclat(k, 0.97 + 0.04 * tache(x, y, z, 120));
      const dos = adoucir(-0.1, 0.6, q.n[3 * i]);
      virer(k, '#8f3f30', 0.2 * (1 - dos) + 0.3 * adoucir(0.72, 0.7, y)); // paume et bouts des doigts
      if (vieux) { virer(k, '#4e2f22', 0.35 * dos * adoucir(0.35, 0.6, tache(x + 0.5, y, z, 330))); virer(k, '#3a2a33', 0.16 * dos * adoucir(0.2, 0.7, Math.sin(z * 420 + 3 * Math.sin(y * 90)))); }
      if (finesse > 2) { // jointures plus rouges, ongles pâles, peau entre les doigts plus sombre
        for (const j of JOINTURES) virer(k, '#7a3227', 0.3 * dos * Math.exp(-((x - j[0]) ** 2 + (y - j[1]) ** 2 + (z - j[2]) ** 2) / 0.00009));
        if (q.ongle ? q.ongle[i] : dos > 0.45 && ONGLES.some((o) => (x - o[0]) ** 2 + (y - o[1]) ** 2 + (z - o[2]) ** 2 < 0.0001)) virer(k, '#b98a78', 0.55);
      }
      if (t.tache) virer(k, t.tache.couleur, salissure(t.tache, x, y, z, dos) * (0.45 + 0.55 * Math.min(1, q.ao[i] / 225))); // les plis gardent la peau
      // argile, encre, indigo : le métier reste sur la peau
      if (finesse > 3 && !nu) eclat(k, 1 - 0.72 * adoucir(0.885, 0.965, y)); // l'avant-bras s'enfonce dans l'ombre de la manche
      eclat(k, (finesse > 1 ? 0.58 : 0.4) + (finesse > 1 ? 0.42 : 0.6) * Math.min(1, q.ao[i] / 225));
      c.set(k, 3 * i);
      for (let w = 0; w < 4; w++) { si[4 * i + w] = rangs[q.os[4 * i + w]]; sw[4 * i + w] = q.poids[4 * i + w] / 255; }
    }
    const index = [];
    for (let i = 0; i < q.index.length; i += 3) {
      const [u, v, w] = [q.index[i], q.index[i + 1], q.index[i + 2]];
      if (!nu && Math.min(q.p[3 * u + 1], q.p[3 * v + 1], q.p[3 * w + 1]) > (finesse > 3 ? 1.09 : finesse > 2 && t.heros ? 1.02 : 0.955)) continue; // sous la manche
      if (s > 0) index.push(u, v, w); else index.push(u, w, v);
    }
    b.brut({ n, p, no, c, si, sw, m: new Float32Array(n).fill(MATIERES.peau), index, ongle: q.ongle });
  }
}
export { RELIEFS };
