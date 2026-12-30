/**
 * Relief du pays de Fès : un plateau, un oued qui s'y enfonce, la ville au fond du creux, le Zalagh au nord,
 * et le Moyen Atlas au bout du regard vers le sud. Mêmes fonctions que le relief d'Ifriqiya.
 */
import { bruit, fbm, cretes, lisse, melanger, borner } from '../../coeur/hasard.js';
import { creerChamp, creerLigne, lisser, lieuxAbsents, PISTE_ABSENTE } from '../trace.js';
import { OUEDS } from '../oueds.js';
import { ENCEINTE, FES_JDID, RUES, TERRASSES, distanceContour } from './plan.js';

export const DEMI = 2000;

/** Altitude de l'eau à chaque point du tracé de l'oued : il perd quarante mètres en traversant la ville. */
const NIVEAUX = [92, 90, 87, 84, 82, 75, 58, 43.5, 33, 26.5, 23, 20.5, 17.5, 13.5, 10, 7.5, 5, 3];
export const OUED = creerLigne(OUEDS.fes[0].points.map((p, i) => [p[0], p[1], NIVEAUX[i]]), 12);
const LIT = 4.6;
/** Moulins : [x, z, rive]. Chacun a sa chute, juste en amont de la roue. */
export const MOULINS = [[-196, 108, 1], [-140, 90, -1], [-22, 48, 1], [70, -30, 1], [87, -92, 1], [101, -138, -1], [206, -285, -1], [240, -313, 1], [270, -338, -1], [302, -357, 1]];
/**
 * L'oued descend par paliers : des bassins presque plats, retenus par des seuils de pierre. La vallée, elle, garde sa pente (o.y).
 * CHUTES : { s abscisse, haut, bas } d'amont en aval.
 */
const FIL = (() => { const P = OUED.points, S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z)); return S; })();
const PENTE = 0.004, MARCHE = 1.7;
/** Point du fil de l'eau à l'abscisse s : { x, z, y (vallée), dx, dz }. */
export function auFil(s) {
  const P = OUED.points; let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (FIL[m] <= s) a = m; else b = m; }
  const l = FIL[a + 1] - FIL[a] || 1, t = borner((s - FIL[a]) / l, 0, 1), p = P[a], q = P[a + 1]; return { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, y: p.y + (q.y - p.y) * t, dx: (q.x - p.x) / l, dz: (q.z - p.z) / l };
}
export const CHUTES = (() => {
  const fin = OUED.longueur, F = [0, ...MOULINS.map(([x, z]) => OUED.pres(x, z).s - 3).sort((a, b) => a - b), fin], C = [];
  for (let k = 0; k < F.length - 1; k++) {
    const ya = auFil(F[k]).y, yb = auFil(F[k + 1]).y, n = Math.max(1, Math.round((ya - yb) / MARCHE)); if (k) C.push(F[k]); let s = F[k];
    for (let i = 1; i < n; i++) { const y = ya + ((yb - ya) * i) / n; while (s < F[k + 1] && auFil(s).y > y) s += 0.5; if (s > (C[C.length - 1] ?? 0) + 5 && s < F[k + 1] - 5) C.push(s); }
  }
  // Un bassin est au niveau de la vallée à son bout aval, et ne monte que de quelques millimètres par mètre
  return C.map((s, i) => ({ s, haut: auFil(s).y, bas: 0, long: (C[i + 1] ?? fin) - s })).map((c, i, L) => ({ ...c, bas: Math.min(c.haut - 0.15, auFil(i + 1 < L.length ? L[i + 1].s : fin).y + c.long * PENTE) }));
})();
/** Niveau de l'eau à l'abscisse s. */
export function niveau(s) {
  let a = -1, b = CHUTES.length; while (b - a > 1) { const m = (a + b) >> 1; if (CHUTES[m].s <= s) a = m; else b = m; }
  const aval = b < CHUTES.length ? CHUTES[b] : null, y = aval ? aval.haut : auFil(OUED.longueur).y, long = (aval ? aval.s : OUED.longueur) - s, haut = a >= 0 ? CHUTES[a].bas : 1e9; return Math.min(haut, y + long * PENTE);
}

export const LIEUX = lieuxAbsents({
  fes: { id: 'fes', nom: 'Fès', x: 0, z: 0, rayon: 240, y: 40 },
  fes_jdid: { id: 'fes_jdid', nom: 'Fès la Neuve', x: FES_JDID.x, z: FES_JDID.z, rayon: 130, y: FES_JDID.y },
  colline: { id: 'colline', nom: 'La colline du cimetière', x: -70, z: -405, rayon: 60, y: 0 },
  moulins: { id: 'moulins', nom: 'Les moulins de l’oued', x: 262, z: -322, rayon: 50, y: 0 },
  zalagh: { id: 'zalagh', nom: 'Le Zalagh', x: 240, z: -1480, rayon: 80, y: 0 },
  borj: { id: 'borj', nom: 'La colline du sud', x: 150, z: 400, rayon: 50, y: 0 },
});

const TRACES = [
  { id: 'tunis', largeur: 3.4, points: [[232, 4], [330, 30], [470, 10], [640, -90], [860, -150], [1150, -120], [1480, -200], [1990, -240]] },
  { id: 'marrakech', largeur: 3.2, points: [[-254, 14], [-330, 20], [-420, 14], [-484, 8]] },
  { id: 'saiss', largeur: 3.0, points: [[-98, 172], [-130, 250], [-210, 380], [-330, 560], [-420, 820], [-460, 1200], [-520, 1980]] },
  { id: 'colline', largeur: 2.0, points: [[-30, -192], [-10, -240], [-50, -310], [-20, -360], [-60, -398]] },
  { id: 'meknes', largeur: 3.2, points: [[-694, 10], [-820, 40], [-1100, 60], [-1500, 20], [-1990, 60]] },
  { id: 'borj', largeur: 1.8, points: [[132, 152], [170, 220], [120, 300], [165, 350], [150, 392]] },
];
export const PISTES = [...TRACES.map((t) => ({ id: t.id, largeur: t.largeur, points: lisser(t.points).map(({ x, z }) => ({ x, z })) })), PISTE_ABSENTE];

export const interieur = () => 3000;
export const distanceLac = () => 600;
export const distanceSebkha = () => 9;
export const poidsDunes = () => 0;
export const profilDjebel = () => 0;

/** Le Zalagh au nord, puis les premières marches de l'Atlas très loin au sud. */
export function poidsMassifs(x, z) {
  const u = (x - 240) * 0.96 + (z + 1480) * 0.28, v = -(x - 240) * 0.28 + (z + 1480) * 0.96;
  const zal = lisse(1, 0.18, Math.hypot(u / 1050, v / 430) + 0.13 * bruit(x / 210, z / 210 + 14));
  return Math.max(zal, lisse(2100, 3300, z + 160 * bruit(x / 420, 33)));
}

const bosse = (x, z, cx, cz, r) => { const d = Math.hypot(x - cx, z - cz) / r; return d >= 1 ? 0 : (1 - d * d) * (1 - d * d); };

/** Relief sans terrasses ni lit : c'est lui que suivent les rues. */
function brut(x, z) {
  const o = OUED.pres(x, z), d = o.d;
  // Plateau de Saïs à l'ouest et au sud, collines plus basses vers le Sebou
  const plateau = melanger(92, 58, lisse(-420, 900, x)) + 9 * fbm(x / 380, z / 380, 2) + 3 * bruit(x / 110 + 7, z / 110);
  const versant = o.y + 1.3 + 0.27 * (Math.sqrt(d * d + 62 * 62) - 62);
  let h = melanger(versant, Math.max(plateau, o.y + 3), lisse(120, 520, d));
  h += 34 * bosse(x, z, -70, -420, 250) + 27 * bosse(x, z, 150, 420, 240) + 16 * bosse(x, z, 420, 240, 260) + 14 * bosse(x, z, 420, -640, 300);
  const pm = poidsMassifs(x, z);
  if (pm > 0) h += pm * (70 + 270 * cretes(x / 560 + 2, z / 560, 3)) + Math.sqrt(pm) * 13 * bruit(x / 70, z / 70);
  // Fès la Neuve : table arasée par les bâtisseurs
  const j = distanceContour(FES_JDID.contour, x, z);
  return j < 70 ? melanger(FES_JDID.y, h, lisse(6, 70, j)) : h;
}

for (const t of TERRASSES) t.y ??= Math.round(brut(t.x, t.z) * 10) / 10;
export { TERRASSES };

/** Distance au bord d'une terrasse, 0 dessus. */
const horsTerrasse = (t, x, z) => Math.hypot(Math.max(0, Math.abs(x - t.x) - t.l / 2), Math.max(0, Math.abs(z - t.z) - t.p / 2));

/**
 * Le sol des quartiers : huit siècles de pas l'ont adouci. Grille de 2 m calculée au premier appel :
 * relief et terrasses, fondus sur quelques mètres, puis chaque rue mise à plat en travers.
 */
const VX = -310, VZ = -226, VP = 2, VNX = 281, VNZ = 218;
let sols = null;
function batirSols() {
  const n = VNX * VNZ, F = new Float32Array(n), T = new Float32Array(n), rues = RUES.map((r) => ({ l: r.l / 2, ligne: creerLigne(r.p, 5) }));
  for (let j = 0, k = 0; j < VNZ; j++) for (let i = 0; i < VNX; i++, k++) {
    const x = VX + i * VP, z = VZ + j * VP; let h = brut(x, z);
    for (const t of TERRASSES) { const d = horsTerrasse(t, x, z); if (d < t.marge) h = melanger(t.y, h, lisse(0.5, t.marge, d)); }
    F[k] = h;
  }
  for (let tour = 0; tour < 3; tour++) { // trois flous de boîte : presque une cloche
    const R = 4;
    for (const [a, b, u, v, pu, pv] of [[F, T, VNX, VNZ, 1, VNX], [T, F, VNZ, VNX, VNX, 1]]) for (let q = 0; q < v; q++) for (let p = 0; p < u; p++) {
      let s = 0; for (let e = -R; e <= R; e++) s += a[q * pv + borner(p + e, 0, u - 1) * pu]; b[q * pv + p * pu] = s / (2 * R + 1);
    }
  }
  const lire = (x, z) => { const u = borner((x - VX) / VP, 0, VNX - 1.01), v = borner((z - VZ) / VP, 0, VNZ - 1.01), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * VNX + i; return (F[k] * (1 - a) + F[k + 1] * a) * (1 - b) + (F[k + VNX] * (1 - a) + F[k + VNX + 1] * a) * b; };
  for (let j = 0, k = 0; j < VNZ; j++) for (let i = 0; i < VNX; i++, k++) {
    const x = VX + i * VP, z = VZ + j * VP; let m = 3.4, axe = 0;
    for (const r of rues) { const p = r.ligne.pres(x, z), d = p.d - r.l; if (d < m) { m = d; axe = lire(p.x, p.z); } }
    T[k] = m < 3.4 ? melanger(axe, F[k], lisse(0.6, 3.4, m)) : F[k];
  }
  sols = T;
}
/** Sol de la ville, sans les terrasses ni le lit. */
function solVille(x, z) {
  if (!sols) batirSols();
  const u = borner((x - VX) / VP, 0, VNX - 1.01), v = borner((z - VZ) / VP, 0, VNZ - 1.01), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * VNX + i;
  return (sols[k] * (1 - a) + sols[k + 1] * a) * (1 - b) + (sols[k + VNX] * (1 - a) + sols[k + VNX + 1] * a) * b;
}

const grand = creerChamp(brut, 8), ecart = creerChamp((x, z) => OUED.pres(x, z).d, 14);

/** Hauteur exacte du monde. */
export function hauteurAnalytique(x, z) {
  let h = grand(x, z);
  const bord = Math.min(x - VX, VX + (VNX - 1) * VP - x, z - VZ, VZ + (VNZ - 1) * VP - z);
  if (bord > 0) {
    h = melanger(h, solVille(x, z), lisse(0, 26, bord));
    for (let i = 0; i < TERRASSES.length; i++) { const t = TERRASSES[i], d = horsTerrasse(t, x, z); if (d < 4) h = melanger(t.y, h, lisse(0.4, 4, d)); }
  }
  const o = ecart(x, z) < LIT + 22 ? OUED.pres(x, z) : null;
  if (o && o.d < LIT + 9) { const fond = Math.min(niveau(o.s), niveau(o.s + 5)) - 0.8 + 0.2 * bruit(x / 3, z / 3); // le lit plonge avant la chute : aucune facette du sol ne perce le bassin du bas
    h = melanger(fond, h, lisse(LIT - 1, LIT + (Math.abs(x) < 230 ? 4.4 : 8.5), o.d)); }
  return h;
}

/** Au-delà du monde jouable : la plaine, puis la muraille bleue du Moyen Atlas. */
export function hauteurHorizon(x, z) {
  let h = hauteurAnalytique(x, z);
  if (Math.max(Math.abs(x), Math.abs(z)) <= DEMI) return h;
  const s = lisse(3000, 6400, z + 0.18 * Math.abs(x)), n = lisse(-2600, -5200, z);
  h += s * (170 + 420 * cretes(x / 4300 + 5, z / 3100 + 8, 2) + 70 * fbm(x / 1500, z / 1500 + 7, 2)) + n * (60 + 330 * cretes(x / 3300 + 9, z / 2600 + 3, 2));
  return h;
}

/** Collines d'oliviers tout autour de la ville, percées de clairières. */
export function poidsOliviers(x, z) {
  const c = Math.hypot(x * 0.92, z), couronne = lisse(215, 290, c) * lisse(900, 620, c + 90 * bruit(x / 170, z / 170 + 3));
  return borner(couronne * (0.72 + 0.6 * bruit(x / 120 + 11, z / 120)), 0, 1) * lisse(0.12, 0.02, poidsMassifs(x, z));
}

export function biome(x, z) {
  if (Math.hypot(x, z) < 260 && distanceContour(ENCEINTE, x, z) < 2) return 'ville';
  if (poidsMassifs(x, z) > 0.14) return 'montagne';
  return poidsOliviers(x, z) > 0.4 ? 'olivier' : 'steppe';
}

/** Dans les murs, le sol est tenu par le pavé ; dehors, il garde ses mottes et ses ornières. */
export function calme(x, z) {
  const d = Math.hypot(x, z);
  if (d < 130) return 0;
  if (d < 290) return lisse(0, 5, distanceContour(ENCEINTE, x, z));
  return Math.abs(x - FES_JDID.x) < 150 && Math.abs(z) < 160 ? lisse(0, 5, distanceContour(FES_JDID.contour, x, z)) : 1;
}

/** Part de ce qui traîne que le balai et les pieds ont enlevée : 0 en campagne, 1 dans une cour de mosquée. */
export function balaye(x, z) {
  if (Math.abs(x) > 700 || Math.abs(z) > 200) return 0;
  for (let i = 0; i < TERRASSES.length; i++) { const t = TERRASSES[i]; if (horsTerrasse(t, x, z) < 1.4) return t.id === 'boujloud' ? 0.6 : t.id === 'bou_inania' ? 0.7 : 1; }
  return distanceContour(ENCEINTE, x, z) < 3 ? 0.84 : distanceContour(FES_JDID.contour, x, z) < 3 ? 0.8 : 0;
}
/** Terres que personne ne laboure : les abords des portes et des murs. */
export const friche = (x, z) => distanceContour(ENCEINTE, x, z) < 62 || distanceContour(FES_JDID.contour, x, z) < 45;

for (const l of Object.values(LIEUX)) if (!l.y) l.y = Math.round(hauteurAnalytique(l.x, l.z) * 10) / 10;
