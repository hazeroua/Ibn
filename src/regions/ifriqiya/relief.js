/**
 * Relief de l'Ifriqiya : lieux, pistes, côte, lac, sebkha, dunes, montagnes.
 * Aucune dépendance à Three.js : terrain.js échantillonne ces fonctions sur sa grille.
 */
import { bruit, fbm, cretes, lisse, melanger, borner } from '../../coeur/hasard.js';
import { creuserOued } from '../../coeur/oueds.js';

export const DEMI = 2000; // demi-côté du monde, en mètres

/** Lieux de la section 3. `plat` : rayon aplati ; `rayon` : étendue utile au jeu. */
export const LIEUX = {
  tunis: { id: 'tunis', nom: 'Tunis', x: 0, z: 0, rayon: 230, plat: 230, y: 12 },
  lac: { id: 'lac', nom: 'Lac de Tunis', x: 620, z: 40, rayon: 190, lx: 190, lz: 150 },
  carthage: { id: 'carthage', nom: 'Ruines de Carthage', x: 1150, z: -750, rayon: 110, plat: 110 },
  sebkha: { id: 'sebkha', nom: 'Sebkha', x: -750, z: -520, rayon: 260 },
  oliveraie: { id: 'oliveraie', nom: 'Oliveraies', x: -350, z: 330, rayon: 120, plat: 45 },
  village: { id: 'village', nom: 'Village de l’Ariana', x: -180, z: -640, rayon: 80, plat: 80 },
  puits: { id: 'puits', nom: 'Le Vieux Puits', x: -420, z: 640, rayon: 45, plat: 45 },
  aqueduc: { id: 'aqueduc', nom: 'Aqueduc de Zaghouan', x: -490, z: 825, rayon: 60, debut: { x: -160, z: 230 }, fin: { x: -820, z: 1420 } },
  montagne: { id: 'montagne', nom: 'Djebel Zaghouan', x: -1000, z: 1550, rayon: 60 },
  campement_armee: { id: 'campement_armee', nom: 'Bivouac abandonné', x: -980, z: 720, rayon: 90, plat: 90 },
  marabout: { id: 'marabout', nom: 'Le marabout', x: 374, z: 459, rayon: 30, plat: 26 },
  nomades: { id: 'nomades', nom: 'Campement des Awlad Mhalhal', x: 640, z: 940, rayon: 80, plat: 80 },
  oasis: { id: 'oasis', nom: 'L’oasis', x: 1180, z: 1280, rayon: 110, plat: 100, source: { x: 1180, z: 1280, r: 15 } },
  caravane: { id: 'caravane', nom: 'La caravane', x: 420, z: 560, rayon: 40, mobile: true },
};
const APLATIS = Object.values(LIEUX).filter((l) => l.plat);

/** Pistes : points de passage, lissés ensuite. Largeur = demi-largeur en mètres. */
const TRACES = [
  { id: 'carthage', largeur: 3.2, points: [[170, 0], [182, 0], [194, -3], [212, -15], [250, -50], [370, -190], [610, -285], [860, -420], [1010, -600], [1105, -700]] },
  { id: 'ariana', largeur: 2.8, points: [[0, -150], [-10, -230], [-75, -380], [-120, -490], [-165, -590]] },
  { id: 'puits', largeur: 3.2, points: [[0, 150], [-15, 230], [-70, 330], [-170, 440], [-300, 545], [-395, 622], [-520, 670], [-700, 690], [-910, 716]] },
  { id: 'oasis', largeur: 3.6, points: [[170, 0], [182, 0], [194, 4], [210, 22], [235, 80], [270, 240], [325, 410], [420, 560], [510, 740], [590, 870], [740, 1005], [930, 1110], [1095, 1215]] },
  { id: 'oliveraie', largeur: 2.2, points: [[-70, 330], [-190, 318], [-310, 325]] },
  { id: 'montagne', largeur: 1.8, points: [[-700, 690], [-735, 860], [-705, 1060], [-745, 1210], [-880, 1265], [-1010, 1310], [-1085, 1400], [-1035, 1470], [-1005, 1535]] },
  { id: 'cote', largeur: 1.8, points: [[-165, -590], [-230, -720], [-190, -900], [-120, -1080], [-140, -1220]] },
];

function lisserTrace(points, pas = 10) {
  const r = [];
  const n = points.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(n - 1, i + 2)];
    const k = Math.max(2, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / pas));
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      const f = (a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3);
      r.push({ x: f(0), z: f(1) });
    }
  }
  r.push({ x: points[n - 1][0], z: points[n - 1][1] });
  return r;
}
export const PISTES = TRACES.map((t) => ({ id: t.id, largeur: t.largeur, points: lisserTrace(t.points) }));

// ─────────────────────────────── Champs de base ───────────────────────────────

/** Distance signée à la mer : positive à terre, négative au large. */
export function interieur(x, z) {
  const zNord = -1330 + 105 * bruit(x / 390, 3.7) + 34 * bruit(x / 120, 8.1);
  const xEst = 1465 + 80 * bruit(z / 330, 12.4) + 26 * bruit(z / 105, 5.2) + lisse(480, 1150, z) * 5000;
  const dn = z - zNord, de = xEst - x;
  const k = 150, h = borner(0.5 + (0.5 * (de - dn)) / k, 0, 1);
  return melanger(de, dn, h) - k * h * (1 - h);
}

/** Distance signée approchée au rivage du lac : négative dans l'eau. */
export function distanceLac(x, z) {
  const dx = (x - 620) / 190, dz = (z - 40) / 150;
  if (dx * dx + dz * dz > 16) return 600;
  return (Math.sqrt(dx * dx + dz * dz) * (1 + 0.09 * bruit(x / 85 + 40, z / 85)) - 1) * 168;
}

/** 0 hors des dunes, 1 au cœur du sud-est. */
export function poidsDunes(x, z) {
  const s = x * 0.62 + z * 0.785 + 70 * bruit(x / 260 + 9, z / 260);
  return lisse(1130, 1420, s) * lisse(380, 760, x + 60 * bruit(z / 200, 77));
}

/** 0 en plaine, 1 dans les massifs de l'ouest et du sud (hors djebel). */
export function poidsMassifs(x, z) {
  const o = lisse(-1420, -2700, x + 130 * bruit(z / 340, 21));
  const s = lisse(1760, 3000, z + 130 * bruit(x / 340, 33)) * (1 - lisse(350, 1100, x));
  return Math.max(o, s) * lisse(-1500, -950, z);
}

const DJ = LIEUX.montagne;
/** Profil du djebel : 0 au pied, 1 au sommet. */
export function profilDjebel(x, z) {
  const dx = x - DJ.x, dz = (z - DJ.z) * 1.08;
  const d = Math.sqrt(dx * dx + dz * dz);
  if (d > 760) return 0;
  const a = Math.atan2(dz, dx);
  const R = 610 + 95 * bruit(a * 1.27 + 50, 4.4) + 40 * bruit(a * 3.1 + 80, 9.9);
  return borner(1 - d / R, 0, 1);
}

/** Dunes barkhanes : pente douce au vent, versant raide sous le vent, crête nette. */
function dunes(x, z) {
  const ax = x * 0.86 + z * 0.51, az = -x * 0.51 + z * 0.86;
  const vague = (lambda, dec, courbure) => {
    const p = ax / lambda + courbure * bruit(az / (lambda * 2.1) + dec, ax / (lambda * 5) + dec);
    const f = p - Math.floor(p);
    return f < 0.7 ? Math.pow(f / 0.7, 1.35) : Math.pow(1 - (f - 0.7) / 0.3, 1.15);
  };
  const g = 0.5 + 0.5 * bruit(x / 230 + 3, z / 230 + 60);
  const p = 0.5 + 0.5 * bruit(x / 90 + 13, z / 90 + 6);
  return vague(128, 4.4, 1.15) * (7 + 19 * g) + vague(46, 31.2, 0.8) * 3.4 * p;
}

/** Longues houles de sable, lisibles de loin, qui prolongent les dunes hors du monde jouable. */
const houle = (x, z) => 22 + 24 * cretes(x / 420 + z / 900, z / 700, 2);

/**
 * Sentier du djebel : points espacés de 5 m, avec la hauteur voulue (pente bornée) et l'écart au relief brut.
 * Vide pendant son propre calcul ; `brut` s'en sert ensuite pour modeler l'éperon et la banquette.
 */
const SENTIER = [];
const PENTE_SENTIER = 0.46;
function tracerSentier() {
  const trace = PISTES.find((p) => p.id === 'montagne').points.filter((p) => p.z > 1235);
  trace.push({ x: DJ.x, z: DJ.z - 6 });
  const pts = [];
  for (let i = 0; i < trace.length - 1; i++) {
    const a = trace[i], b = trace[i + 1], n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 5));
    for (let j = 0; j < n; j++) pts.push({ x: a.x + ((b.x - a.x) * j) / n, z: a.z + ((b.z - a.z) * j) / n, h: 0, ecart: 0 });
  }
  pts.push({ ...trace[trace.length - 1], h: 0, ecart: 0 });
  const bruts = pts.map((p) => brut(p.x, p.z)), h = bruts.slice();
  const denivele = (i) => Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z) * PENTE_SENTIER;
  for (let i = h.length - 1; i > 0; i--) h[i - 1] = Math.max(h[i - 1], h[i] - denivele(i));
  for (let i = h.length - 1; i > 0; i--) h[i - 1] = Math.min(h[i - 1], h[i] + denivele(i));
  for (let i = 0; i < pts.length; i++) {
    let t = 0, n = 0;
    for (let j = Math.max(0, i - 3); j <= Math.min(pts.length - 1, i + 3); j++) { t += h[j]; n++; }
    pts[i].h = t / n; pts[i].ecart = pts[i].h - bruts[i];
  }
  SENTIER.push(...pts);
}
/** Relève ou creuse le flanc autour du sentier, puis aplanit une banquette où l'on marche. */
function modelerSentier(x, z, h) {
  let min = 1e9, somme = 0, haut = 0, ecart = 0, proche = 0;
  for (let i = 0; i < SENTIER.length; i++) {
    const p = SENTIER[i], d2 = (x - p.x) ** 2 + (z - p.z) ** 2, w = 1 / ((d2 + 4) * (d2 + 4));
    if (d2 < min) { min = d2; proche = i; }
    somme += w; haut += p.h * w; ecart += p.ecart * w;
  }
  const d = Math.sqrt(min);
  if (d > 60) return h;
  h += (ecart / somme) * lisse(60, 6, d);
  return melanger(h, haut / somme, lisse(14, 5, d) * lisse(0, 8, proche));
}

/** Relief sans les zones aplaties. */
function brut(x, z) {
  // Plaine vallonnée
  let h = 21 + 11 * fbm(x / 430, z / 430, 2) + 3.6 * bruit(x / 118 + 7, z / 118) + 0.7 * bruit(x / 31, z / 31 + 4);

  // Colline de Carthage et butte du marabout
  let d = Math.hypot(x - 1150, z + 750);
  if (d < 420) h += 30 * lisse(420, 90, d);
  d = Math.hypot(x - 374, z - 459);
  if (d < 130) h += 9 * lisse(130, 22, d);

  // Dunes
  const pd = poidsDunes(x, z);
  if (pd > 0) h = melanger(h, melanger(13 + dunes(x, z), houle(x, z), lisse(-520, -60, Math.max(x, z) - DEMI)), pd);

  // Massifs de l'ouest et du sud
  const pm = poidsMassifs(x, z);
  if (pm > 0) h += pm * (90 + 330 * cretes(x / 640 + 2, z / 640, 3)) + Math.sqrt(pm) * 16 * bruit(x / 70, z / 70);

  // Djebel Zaghouan : éperons rocheux et sommet dégagé
  const pj = profilDjebel(x, z);
  if (pj > 0) {
    const arete = cretes(x / 210 + 11, z / 210 + 3, 3) - 0.62;
    const corps = 258 * Math.pow(pj, 1.55) + arete * 95 * Math.sin(Math.PI * Math.min(1, pj * 1.08)) * lisse(0, 0.25, pj);
    h = melanger(h + corps, 281, lisse(62, 12, Math.hypot(x - DJ.x, z - DJ.z)));
    if (SENTIER.length && z > 1170 && z < 1610 && x > -1160 && x < -740) h = modelerSentier(x, z, h);
  }

  // Couloir de l'aqueduc : la pente y reste régulière pour porter de grandes arches
  const t = ((x + 160) * -660 + (z - 230) * 1190) / (660 * 660 + 1190 * 1190);
  if (t > -0.05 && t < 1.08) {
    const tc = borner(t, 0, 1);
    const da = Math.abs((x + 160) * 1190 + (z - 230) * 660) / 1360.8;
    if (da < 95) {
      const profil = 15 + 9 * lisse(0, 0.75, tc) + 62 * Math.pow(lisse(0.68, 1.12, tc), 1.4);
      h = melanger(h, profil + 1.6 * bruit(x / 60, z / 60), lisse(95, 22, da) * lisse(-0.05, 0.02, t) * lisse(1.08, 1, t));
    }
  }
  return h;
}

/** Rivage : raccorde le relief à la mer, au lac et à la sebkha. */
function rivages(x, z, h) {
  const c = interieur(x, z);
  if (c < 420) {
    const plage = c < 0 ? Math.max(-22, c * 0.075) : c * 0.05;
    h = melanger(plage, h, lisse(14, 330 + 60 * bruit(x / 90, z / 90), c));
  }
  const l = distanceLac(x, z);
  if (l < 175) h = melanger(l < 0 ? Math.max(-4.5, l * 0.07) : l * 0.045, h, lisse(4, 170, l));
  const s = distanceSebkha(x, z);
  if (s < 1.75) h = melanger(2.1 + 0.12 * bruit(x / 40, z / 40), h, lisse(0.98, 1.7, s));
  return h;
}

/** Distance normalisée à la sebkha (1 = bord du sel). */
export function distanceSebkha(x, z) {
  const dx = x + 750, dz = z + 520;
  const d2 = dx * dx + dz * dz;
  if (d2 > 520 * 520) return 9;
  return (Math.sqrt(d2) / 258) * (1 + 0.08 * bruit(x / 95 + 6, z / 95 + 2));
}

tracerSentier();
// Altitude de chaque plateau, prise au relief brut en son centre.
for (const l of APLATIS) l.y ??= Math.round(rivages(l.x, l.z, brut(l.x, l.z)) * 10) / 10;
for (const l of Object.values(LIEUX)) l.y ??= 0;
LIEUX.oasis.source.y = LIEUX.oasis.y - 0.45;

/** Hauteur exacte du monde (utilisée pour remplir la grille du terrain et l'horizon). */
export function hauteurAnalytique(x, z) {
  let h = rivages(x, z, brut(x, z));
  const lit = creuserOued(x, z);
  if (lit > 0) h = Math.max(h - lit, Math.min(h, 0.7)); // le lit s'arrête au niveau de l'eau où il se jette
  for (let i = 0; i < APLATIS.length; i++) {
    const l = APLATIS[i], dx = x - l.x, dz = z - l.z;
    const portee = l.plat * 1.45 + 42, d2 = dx * dx + dz * dz;
    if (d2 < portee * portee) h = melanger(l.y, h, lisse(l.plat, portee, Math.sqrt(d2)));
  }
  // Cuvette de la source de l'oasis
  const s = LIEUX.oasis.source, ds = Math.hypot(x - s.x, z - s.z);
  if (ds < s.r + 7) h -= 1.9 * lisse(s.r + 7, s.r - 8, ds);
  return h;
}

/** Quatre chaînes lointaines au-delà du monde jouable, pour l'horizon. */
export function hauteurHorizon(x, z) {
  let h = hauteurAnalytique(x, z);
  const loin = Math.max(Math.abs(x), Math.abs(z)) - DEMI;
  if (loin <= 0) return h;
  const terre = lisse(0, 500, interieur(x, z));
  const o = lisse(-2300, -4600, x), s = lisse(2500, 5200, z);
  const chaine = Math.max(o * lisse(-3800, -1500, z), s * (1 - lisse(1200, 4200, x)));
  h += terre * chaine * (120 + 620 * Math.pow(cretes(x / 1500 + 5, z / 1500 + 8, 3), 1.6));
  // Mer de dunes : de longues houles régulières, lisibles de loin
  const pd = poidsDunes(x, z) * lisse(0, 500, loin) * terre;
  if (pd > 0) h += loin * 0.012 * pd;
  return h;
}

/** Forêt d'oliviers : 0 à 1, en nappes autour de Tunis. */
export function poidsOliviers(x, z) {
  let p = lisse(430, 230, Math.hypot(x + 350, (z - 330) * 1.05));
  p = Math.max(p, lisse(230, 90, Math.hypot(x + 60, z + 440)) * 0.9);
  p = Math.max(p, lisse(200, 80, Math.hypot(x + 420, z + 60)) * 0.9);
  p = Math.max(p, lisse(240, 110, Math.hypot(x - 330, z + 420)) * 0.8);
  return p;
}

/** Biome dominant en un point : ville, olivier, steppe, cote, sebkha, montagne, dune. */
export function biome(x, z) {
  if (x * x + z * z < 230 * 230) return 'ville';
  if (distanceSebkha(x, z) < 1.06) return 'sebkha';
  if (poidsDunes(x, z) > 0.45) return 'dune';
  if (profilDjebel(x, z) > 0.12 || poidsMassifs(x, z) > 0.14) return 'montagne';
  if (interieur(x, z) < 230 || distanceLac(x, z) < 45) return 'cote';
  if (poidsOliviers(x, z) > 0.4) return 'olivier';
  return 'steppe';
}
