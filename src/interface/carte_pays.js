/**
 * Carte du pays où l'on se trouve, dessinée d'après son vrai relief, dans l'esprit d'al-Idrissi : mer striée d'écume,
 * montagnes en chapelets colorés. Celle d'Ifriqiya n'a pas changé ; les autres régions utilisent les mêmes pinceaux.
 */
import { toile, hasard, peindreParchemin, tracerEtoile, friseZellige } from './ornements.js';
import { vignette, palmier, olivier, montagne } from './vignettes.js';
import { dessinerVille } from './carte_villes.js';
import { REGION } from '../regions/region.js';
import { tr, langue } from '../langue/langue.js';

export const L = 1560, H = 1182;
const MONDE = 4000, N = 170;
const ECH = L / MONDE * 0.94;                                     // la carte est en largeur : on montre le monde entier, serré en hauteur
const EY = H / MONDE * 0.94;
const TONS = [['#c48a58', '#9c6644'], ['#b58aa2', '#8c647c'], ['#86a08c', '#5f7f70'], ['#cda35c', '#a57d3f'], ['#a9746a', '#824f4a']];

/** Noms écrits, et taille des miniatures. `forme` : miniature de carte_villes.js ; `pic` : montagnes peintes. */
const PAYS = {
  ifriqiya: {
    titre: 'Le pays de Tunis', mot: 'Al-Idrissi mettait le sud en haut. Rachid dit qu’il la tenait à l’envers.', grand: 'tunis',
    noms: { tunis: 'Tunis', lac: 'Lac de Tunis', carthage: 'Carthage', sebkha: 'La sebkha', oliveraie: 'Oliveraies', village: 'L’Ariana', puits: 'Le Vieux Puits', aqueduc: 'L’aqueduc', montagne: 'Djebel Zaghouan', campement_armee: 'Le bivouac', marabout: 'Le marabout', nomades: 'Awlad Mhalhal', oasis: 'L’oasis' },
    tailles: { tunis: 150, carthage: 96, aqueduc: 0, montagne: 0, oasis: 92, nomades: 80, sebkha: 78, lac: 78, village: 80, puits: 78, oliveraie: 78, campement_armee: 74, marabout: 74 }, formes: {},
  },
  route: {
    titre: 'La route de l’ouest', mot: 'Vingt-sept jours de Tunis à Fès. Le cartographe n’en a dessiné qu’un : il était fatigué.', grand: '',
    noms: { depart: 'La steppe', gue: 'Le gué sec', caravanserail: 'Le caravansérail', trouee: 'La trouée de Taza', balcon: 'Le balcon', arrivee: 'Vers Fès' },
    tailles: { depart: 0, gue: 0, caravanserail: 112, trouee: 0, balcon: 0, arrivee: 84 }, formes: { caravanserail: 'fort', arrivee: 'fes' },
  },
  fes: {
    titre: 'Le pays de Fès', mot: 'La ville est au fond du creux. Où que tu sois, si tu descends, tu y arrives.', grand: 'fes',
    noms: { fes: 'Fès', fes_jdid: 'Fès la Neuve', colline: 'La colline aux tombes', moulins: 'Les moulins', zalagh: 'Le Zalagh', borj: 'La colline du sud' },
    tailles: { fes: 176, fes_jdid: 104, colline: 0, moulins: 0, zalagh: 0, borj: 0 }, formes: { fes: 'fes', fes_jdid: 'fort' },
  },
};
export const LE_PAYS = PAYS[REGION];
const NOMS = LE_PAYS.noms, TAILLES = LE_PAYS.tailles;

/** Projection monde -> planche ; `sud` retourne la carte. */
export const projeter = (x, z, sud) => { const s = sud ? -1 : 1; return [L / 2 + s * x * ECH, H / 2 + s * z * EY]; };
/** Endroit où la miniature d'un lieu est dessinée. */
export function placeDe(l, sud) {
  if (REGION === 'ifriqiya') { if (l.id === 'aqueduc') { const [x, y] = projeter(-700, 1180, sud); return [x + (sud ? 92 : -92), y - 34]; } if (l.id === 'oliveraie') return projeter(-470, 330, sud); }
  return projeter(l.x, l.z, sud);
}
export const tailleDe = (id) => TAILLES[id] || 60;
export const estNomme = (id) => id in NOMS;

function relever(terrain) {
  const h = new Float32Array(N * N), b = new Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = ((i + 0.5) / N - 0.5) * MONDE, z = ((j + 0.5) / N - 0.5) * MONDE;
    h[j * N + i] = terrain.hauteur(x, z); b[j * N + i] = terrain.biome(x, z);
  }
  const k = (x, z) => Math.min(N - 1, Math.max(0, Math.floor((z / MONDE + 0.5) * N))) * N + Math.min(N - 1, Math.max(0, Math.floor((x / MONDE + 0.5) * N)));
  return { h, b, haut: (x, z) => h[k(x, z)], biome: (x, z) => b[k(x, z)] };
}

/** Segments de rivage par « marching squares » : un trait net plutôt que des pixels. */
function rivage(r, sud) {
  const seg = [], P = (i, j) => projeter(((i + 0.5) / N - 0.5) * MONDE, ((j + 0.5) / N - 0.5) * MONDE, sud), S = 0.15;
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
    const v = [r.h[j * N + i], r.h[j * N + i + 1], r.h[(j + 1) * N + i + 1], r.h[(j + 1) * N + i]], c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], pts = [];
    for (let k = 0; k < 4; k++) { const a = v[k] - S, b = v[(k + 1) % 4] - S; if (a * b < 0) { const t = a / (a - b), p = c[k], q = c[(k + 1) % 4]; pts.push(P(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)); } }
    if (pts.length >= 2) seg.push([pts[0], pts[1]]);
  }
  return seg;
}

function peindreFond(ctx, sud) {
  const c = toile(L, H), g = c.getContext('2d'), al = hasard(77), t = ctx.terrain, r = relever(t), chezNous = REGION === 'ifriqiya', plancher = chezNous ? 52 : 150;
  peindreParchemin(g, L, H, 21); g.lineJoin = g.lineCap = 'round';
  // Lavis par biome, dessinés en petit puis agrandis : les bords bavent comme de l'aquarelle.
  const p = toile(N, N), q = p.getContext('2d'), im = q.createImageData(N, N), eau = toile(N, N), qe = eau.getContext('2d'), ie = qe.createImageData(N, N);
  const lavis = { olivier: [150, 158, 92, 90], steppe: chezNous ? [205, 176, 104, 60] : REGION === 'fes' ? [172, 170, 96, 90] : [210, 172, 100, 80], dune: [226, 160, 78, 120], sebkha: [255, 252, 240, 230], montagne: [176, 132, 96, 80], cote: [232, 205, 146, 90], ville: [196, 120, 80, 40] };
  for (let k = 0; k < N * N; k++) {
    const o = (sud ? N * N - 1 - k : k) * 4, l = lavis[r.b[k]] || lavis.steppe;
    im.data.set(l, o); const m = Math.min(1, Math.max(0, (0.5 - r.h[k]) / 1.2));
    ie.data.set([52, 112, 138, 255 * m], o);
  }
  q.putImageData(im, 0, 0); qe.putImageData(ie, 0, 0);
  const ox = (L - MONDE * ECH) / 2, oy = (H - MONDE * EY) / 2;
  g.imageSmoothingQuality = 'high'; g.filter = 'blur(9px)'; g.drawImage(p, ox - 14, oy - 14, L - 2 * ox + 28, H - 2 * oy + 28); g.filter = 'blur(1.5px)'; g.drawImage(eau, ox, oy, L - 2 * ox, H - 2 * oy); g.filter = 'none';
  // Écume : lignes blanches ondulées, la signature des cartes d'al-Idrissi.
  g.lineWidth = 2; g.strokeStyle = 'rgba(240,248,244,.72)';
  for (let y = oy + 10; y < H - oy; y += 17) {
    let trace = false; g.beginPath();
    for (let x = ox; x < L - ox; x += 6) {
      const s = sud ? -1 : 1, wx = (s * (x - L / 2)) / ECH, wz = (s * (y - H / 2)) / EY;
      if (r.haut(wx, wz) < -0.4) { const yy = y + Math.sin(x * 0.13 + y) * 3.6; if (trace) g.lineTo(x, yy); else g.moveTo(x, yy); trace = true; } else trace = false;
    }
    g.stroke();
  }
  const seg = rivage(r, sud);
  for (const [w, coul] of [[8, 'rgba(176,96,52,.5)'], [2.6, '#3a2413']]) { g.lineWidth = w; g.strokeStyle = coul; g.beginPath(); for (const [a, b] of seg) { g.moveTo(...a); g.lineTo(...b); } g.stroke(); }
  // L'oued qui coule, dans les régions qui en ont un
  const cours = ctx.tunis?.oued; if (cours) for (const [w, coul] of [[13, '#3a2413'], [9.5, '#4a8494'], [2, 'rgba(236,246,240,.8)']]) { g.lineWidth = w; g.strokeStyle = coul; g.beginPath(); cours.forEach((k, i) => { const [x, y] = projeter(k.x, k.z, sud); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); }
  // Pistes : pointillés rouges.
  const lieux = t.LIEUX || {}, pistes = t.PISTES ? t.PISTES.map((k) => k.points).filter((k) => Math.abs(k[0].x ?? k[0][0]) < 5000) : [];
  g.setLineDash([11, 9]); g.lineWidth = 3.6; g.strokeStyle = '#a03a2c';
  for (const pts of pistes) { g.beginPath(); pts.forEach((k, i) => { const [x, y] = projeter(k.x ?? k[0], k.z ?? k[1], sud); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); }
  g.setLineDash([]);
  // Symboles semés, puis peints du haut vers le bas pour qu'ils se recouvrent bien.
  const places = Object.values(lieux).map((l) => ({ p: projeter(l.x, l.z, sud), r: l.id === LE_PAYS.grand ? 92 : 56 }));
  const libre = (x, y, m = 0) => places.every((l) => Math.hypot(l.p[0] - x, (l.p[1] - y) * 1.15) > l.r + m);
  const symboles = [];
  for (let j = 0; j < 40; j++) for (let i = 0; i < 52; i++) {
    const x = ox + 24 + ((i + 0.2 + al() * 0.6) / 52) * (L - 2 * ox - 48), y = oy + 30 + ((j + 0.2 + al() * 0.6) / 40) * (H - 2 * oy - 50), s = sud ? -1 : 1, wx = (s * (x - L / 2)) / ECH, wz = (s * (y - H / 2)) / EY, h = r.haut(wx, wz), b = r.biome(wx, wz);
    if (h < 0.6) continue;
    if (h > plancher && b !== 'dune' && (i + j) % 3 === 0 && al() < 0.9) symboles.push({ y, f: () => { const k = TONS[Math.floor(al() * TONS.length)], e = 24 + Math.min(62, (h - plancher + 52) * 0.22); montagne(g, x, y + e * 0.3, e * 1.5, e, k[0], k[1]); } });
    else if (b === 'olivier' && al() < 0.42 && libre(x, y)) symboles.push({ y, f: () => olivier(g, x, y + 10, 23) });
    else if (b === 'dune' && al() < 0.4 && libre(x, y)) symboles.push({ y, f: () => { g.strokeStyle = '#a8672c'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x - 20, y + 5); g.quadraticCurveTo(x - 5, y - 13, x + 5, y - 3); g.quadraticCurveTo(x + 12, y + 3, x + 23, y + 5); g.stroke(); } });
    else if (b === 'steppe' && al() < 0.075 && libre(x, y)) symboles.push({ y, f: () => { g.strokeStyle = '#7c7a42'; g.lineWidth = 2; for (const k of [-6, 0, 6]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + k, y - 11); g.stroke(); } } });
    else if (b === 'cote' && al() < 0.035 && libre(x, y)) symboles.push({ y, f: () => palmier(g, x, y, 36) });
  }
  symboles.sort((a, b) => a.y - b.y).forEach((s) => s.f());
  if (!chezNous) return { toile: c, g };
  // L'aqueduc relie la montagne à la ville.
  const [a0x, a0y] = projeter(-160, 230, sud), [a1x, a1y] = projeter(-820, 1420, sud);
  for (let i = 0; i <= 26; i++) { const x = a0x + ((a1x - a0x) * i) / 26, y = a0y + ((a1y - a0y) * i) / 26; g.fillStyle = '#e2bd7d'; g.strokeStyle = '#3a2413'; g.lineWidth = 1.5; g.fillRect(x - 5, y - 13, 10, 14); g.strokeRect(x - 5, y - 13, 10, 14); g.fillStyle = '#5a3a22'; g.beginPath(); g.arc(x, y - 4, 2.8, Math.PI, 0); g.lineTo(x + 2.8, y + 1); g.lineTo(x - 2.8, y + 1); g.fill(); }
  return { toile: c, g };
}

function peindreLieux(g, ctx, sud) {
  const lieux = ctx.terrain.LIEUX || {}, ecrits = [];
  for (const id in NOMS) {
    const l = lieux[id]; if (!l) continue;
    const [x, y] = placeDe(l, sud), s = TAILLES[id];
    if (s) {
      g.globalAlpha = 0.6; const d = g.createRadialGradient(x, y, 0, x, y, s * 0.72); d.addColorStop(0, '#f6e8c6'); d.addColorStop(0.7, '#f6e8c6'); d.addColorStop(1, '#f6e8c600'); g.fillStyle = d; g.fillRect(x - s, y - s, 2 * s, 2 * s);
      g.globalAlpha = 1; if (LE_PAYS.formes[id]) dessinerVille(g, LE_PAYS.formes[id], x, y - s * 0.05, s * 0.86); else vignette(g, id, x, y - s * 0.05, s);
    }
    const ty = y + (id === 'montagne' ? 34 : s * 0.5 + 20), grand = id === LE_PAYS.grand;
    const nom = tr(NOMS[id]); ecrits.push(() => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = grand ? '700 46px Amiri' : '700 27px Amiri'; g.lineWidth = 7; g.strokeStyle = 'rgba(246,232,198,.92)'; g.strokeText(nom, x, ty); g.fillStyle = grand ? '#8c2f39' : '#2b1d12'; g.fillText(nom, x, ty); });
  }
  for (const f of ecrits) f();
}

function peindreCadre(g, sud) {
  const b = 30;
  friseZellige(g, 0, 0, L, b); friseZellige(g, 0, H - b, L, b); friseZellige(g, 0, b, b, H - 2 * b); friseZellige(g, L - b, b, b, H - 2 * b);
  g.strokeStyle = '#e3bb5d'; g.lineWidth = 5; g.strokeRect(b + 2, b + 2, L - 2 * b - 4, H - 2 * b - 4);
  for (const [t, x, y] of [[sud ? 'Sud' : 'Nord', L / 2, b + 4], [sud ? 'Nord' : 'Sud', L / 2, H - b - 4], [sud ? 'Est' : 'Ouest', b + 4, H / 2], [sud ? 'Ouest' : 'Est', L - b - 4, H / 2]]) {
    g.fillStyle = '#8c2f39'; tracerEtoile(g, x, y, 44); g.fill(); g.strokeStyle = '#e3bb5d'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#f7e8c4'; g.font = '700 23px Amiri'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tr(t), x, y + 1);
  }
}

const fonds = {};
export function planchePays(ctx, sud) {
  const cle = (sud ? 's' : 'n') + langue();
  if (!fonds[cle]) { const { toile: c, g } = peindreFond(ctx, sud); peindreLieux(g, ctx, sud); peindreCadre(g, sud); fonds[cle] = c; }
  return fonds[cle];
}
