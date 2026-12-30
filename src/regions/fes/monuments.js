/** Mosquées de quartier, mosquée des Andalous, fondouk, et Fès la Neuve avec son palais. Places [H], dessin [P]. */
import { C, ton, alea } from '../../monde/batiments/outils.js';
import * as E from '../../monde/batiments/elements.js';
import { TUILE, BRIQUE, CEDRE, CHAUX, PISE, PLATRE, VERT, VERT_USE, minaret, mur, nattes, pavement, toitPyramide, toitVert, auventPorte } from './formes.js';
import { implanterZone, maison } from './maisons.js';
import { FES_JDID, distanceContour } from './plan.js';

/** Mosquée de quartier, l × p : deux ou trois nefs vertes, une courette, un minaret carré jamais au même angle. */
export function petiteMosquee(B, l, p, r, { h = 15, coin = 0, porte = 0 } = {}) {
  const a = l / 2, b = p / 2, H = 4.6, P = [[], [], [], []]; P[porte] = [{ t: (porte % 2 ? p : l) / 2 + 0.6, l: 1.9, noble: true, hn: 2.2 }];
  mur(B, -a, b, a, b, H, P[0], { e: 0.6 }); mur(B, a, b, a, -b, H, P[1], { e: 0.6 }); mur(B, a, -b, -a, -b, H, P[2], { e: 0.6 }); mur(B, -a, -b, -a, b, H, P[3], { e: 0.6 });
  const n = Math.max(2, Math.round((p * 0.62) / 3.7)), d = (p * 0.62) / n;
  for (let k = 0; k < n; k++) {
    const z = b - (k + 0.5) * d, m = Math.max(2, Math.round((l - 0.6) / 3.6)), t = (l - 0.6) / m; toitVert(B, 0, H - 0.25, z, l, d + 0.08, 1.35, { coul: k % 2 ? VERT_USE : VERT }); nattes(B, -a + 0.5, a - 0.5, z - d / 2 + 0.3, z + d / 2 - 0.3, 0.03);
    for (let i = 0; i < m; i++) { const x = -a + 0.3 + (i + 0.5) * t; B.pose(x, 0, z - d / 2); const arc = (g) => g.murArc({ l: t, h: H - 0.3, e: 0.5, ouv: t - 1.1, hn: 2, coul: ton(CHAUX, 0.9), haut: CHAUX, brise: 1.05 }); if (k === n - 1) arc(B.g); else B.g.seul(arc); B.fin(); if (i) B.solide(x - t / 2, 0, z - d / 2, 1, H, 0.5); }
  }
  pavement(B, -a + 0.4, a - 0.4, -b + 0.4, b - n * d - 0.3, 0.03, 0xd3ccb6); const zc = -b + (p * 0.38) / 2; B.g.tour(a * 0.3, 0, zc, [[0.9, 0, 0xb5a98f], [0.88, 0.4, 0xcfc4ae], [0.7, 0.42, 0xcfc4ae], [0.68, 0.24, 0x55706a]], 8, 0xcfc4ae, 0, 0); B.d.tour(a * 0.3, 0.3, zc, [[0.7, 0, C.eau], [0, 0.001, C.eau]], 8, C.eau); B.rond(a * 0.3, 0, zc, 0.9, 0.4);
  E.fondArc(B.d, 0, 0, 0.01, 0.01, 0, C.ombre); B.pose(0, 0, b - 0.32, Math.PI); E.fondArc(B.d, 0, 0.03, 1.2, 1.7, 0.02, 0x5e4c3a); E.bandeau(B.d, { hn: 1.7, R: 0.62, S: 0.95, z: 0.02, ep: 0.08, blocs: 13, coul: (k) => (k % 2 ? PLATRE : 0xc9b07c) }); B.fin(); B.lampe(0, 2.4, 1, 5); E.corpsLanterne(B, 0, 2.6, b - d, 2);
  const sx = coin & 1 ? 1 : -1; B.pose(sx * (a - 1.55), 0, -b + 1.55); minaret(B, { c: 3, h, coul: ton(CHAUX, r.entre(0.9, 1)), zellige: [r.parmi([0x3f6f5b, 0x4a6478, 0x5f7f55])] }); B.fin();
}

/** Le fondouk des marchands : cour, galeries de bois sur deux étages, ballots partout. 24 × 22 m. */
export function fondouk(B, r) {
  B.enMatiere('chaux'); const a = 11.8, b = 10.8, H = 9.2, coul = 0xcbb086; mur(B, -a, b, a, b, H, [{ t: a, l: 2.8, noble: true, hn: 3, tuile: TUILE }], { coul }); mur(B, a, b, a, -b, H, [], { coul }); mur(B, a, -b, -a, -b, H, [], { coul }); mur(B, -a, -b, -a, b, H, [], { coul });
  for (const [ang, L, d] of [[0, 23, b], [Math.PI, 23, b], [Math.PI / 2, 21, a], [-Math.PI / 2, 21, a]]) {
    B.pose(0, 0, 0, ang); const n = 5, l = (L - 7.6) / n, z = -d + 3.6;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * l; B.pose(x, 0, z); B.g.murArc({ l, h: 3.9, e: 0.6, ouv: l - 0.9, hn: 2.1, coul: ton(coul, 0.85), haut: coul, brise: 0.9 }); for (const y of [3.9, 6.6]) { B.d.boite(0, y, 0, l, 0.22, 0.4, CEDRE, { faces: 'SNHB' }); if (y < 5) { B.d.poutre([-l / 2, y + 1.15, 0.1], [l / 2, y + 1.15, 0.1], 0.09, 0x8d6844); for (let k = 0; k < 8; k++) B.f.poutre([-l / 2 + (k + 0.5) * l / 8, y + 0.2, 0.1], [-l / 2 + (k + 0.5) * l / 8, y + 1.15, 0.1], 0.05, 0x8d6844); } } B.d.poutre([-l / 2, 4.1, 0], [-l / 2, 6.6, 0], 0.22, CEDRE); if (i === 0) B.d.poutre([l * 4.5, 4.1, 0], [l * 4.5, 6.6, 0], 0.22, CEDRE); B.fin();
      B.solide(x - l / 2, 0, z, 0.9, 3.9, 0.6); B.pose(x, 0, -d + 0.42); if (ang !== Math.PI || i !== 2) {
        if (r.chance(0.42)) { E.fondArc(B.d, 0, 0.02, 1.5, 1.6, 0.02, 0x3a2e25, 0x5a4836); for (let k = 0; k < 3; k++) if (r.chance(0.8)) E.sac(B, -0.5 + k * 0.5, 0, 0.42, r.entre(0.7, 0.9), r.parmi([0xc9a35c, 0xd8c69a, 0x8a6a44, 0xb5762f])); }
        else E.porte(B, 0, r, { l: r.entre(0.95, 1.3), h: r.entre(1.6, 1.9), coul: r.parmi([CEDRE, 0x5c6a55, 0x54443a, 0x8d6844, 0x6e4a3a]), cadre: r.parmi([BRIQUE, 0xb79a72, 0x9c8a6a]) });
      } B.pose(0, 4.0, 0); E.porte(B, 0, r, { l: 0.95, h: 1.6, coul: CEDRE, cadre: BRIQUE }); if (r.chance(0.5)) E.lanterne(B, 0.95, 1.6); B.fin(); B.fin();
    }
    B.g.boite(0, 3.86, -d + 2, L, 0.24, 3.4, ton(CEDRE, 0.7), { haut: 0xa98f68, faces: 'EOSNHB' }); B.solide(0, 3.86, -d + 2, L, 0.24, 3.4); B.pose(0, 0, z + 0.2); auventPorte(B, L - 7.2, 6.95, -0.1, TUILE); B.fin(); B.g.boite(0, 7.4, -d + 1.9, L, 0.25, 4, ton(CEDRE, 0.6), { haut: 0xb39a72, faces: 'SHB' }); B.solide(0, 7.4, -d + 1.9, L, 0.3, 4); B.fin();
  }
  pavement(B, -8, 8, -7, 7, 0.02, 0xb39c78); E.carrelage(B, -7.8, 7.8, -6.8, 6.8, 0.025, 0xa89272, 1.1, r); B.g.tour(0, 0, 0, [[1.4, 0, 0xa08d6e], [1.35, 0.5, 0xc4b390], [1.1, 0.52, 0xc4b390], [1.08, 0.3, 0x55706a]], 8, 0xc4b390, 0, 0); B.d.tour(0, 0.38, 0, [[1.1, 0, C.eau], [0, 0.001, C.eau]], 8, C.eau); B.rond(0, 0, 0, 1.4, 0.5);
}

/** Portes de Fès la Neuve [H]. */
export const PORTES_JDID = [{ id: 'semmarine', nom: 'Bab Semmarine', x: -486, z: 8, angle: Math.PI / 2 }, { id: 'sebaa', nom: 'Bab es-Sebaa', x: -585, z: -128, angle: Math.PI }, { id: 'amer', nom: 'Bab al-Amer', x: -694, z: 4, angle: -Math.PI / 2 }];

/** Fès la Neuve : la grande mosquée au milieu, le palais et ses pavillons verts au sud-ouest, les maisons des soldats autour. */
export function fesJdid(A, B, H) {
  const r = alea(1276), y = FES_JDID.y, zones = [];
  const dans = (x, z, l, p, a, f) => { zones.push([x, z, Math.max(l, p) / 2 + 3]); B.ici(x, z).pose(x, y, z, a); f(); B.fin(); };
  dans(-566, -52, 34, 28, 0, () => petiteMosquee(B, 34, 28, r, { h: 23, coin: 1, porte: 2 })); // la grande mosquée [H : vers 1276]
  // Le palais : une enceinte à lui, trois pavillons autour d'un bassin long
  dans(-624, 46, 84, 74, 0, () => {
    mur(B, -40, 34, 40, 34, 8, [], { coul: PISE, merlons: true }); mur(B, 40, 34, 40, -34, 8, [{ t: 34, l: 3.2, noble: true, hn: 3 }], { coul: PISE, merlons: true }); mur(B, 40, -34, -40, -34, 8, [{ t: 30, l: 3.2, noble: true, hn: 3 }], { coul: PISE, merlons: true }); mur(B, -40, -34, -40, 34, 8, [], { coul: PISE, merlons: true });
    for (const [x, z, c, h] of [[0, 21, 13, 7.4], [-24, -6, 10, 6.2], [23, -12, 9, 5.6]]) { for (let k = 0; k < 4; k++) { B.pose(x, 0, z, (k * Math.PI) / 2); for (let i = -1; i <= 1; i++) { B.pose((i * c) / 3, 0, c / 2); B.g.murArc({ l: c / 3, h, e: 0.6, ouv: c / 3 - 1, hn: h * 0.45, coul: ton(CHAUX, 0.9), haut: CHAUX, brise: 1.15, cotes: true }); E.bandeau(B.d, { hn: h * 0.45, R: c / 6 - 0.5, S: c / 6 - 0.2, z: 0.3, ep: 0.06, blocs: 13, brise: 1.15, coul: () => PLATRE }); B.fin(); } auventPorte(B, c + 0.6, h - 0.2, c / 2 + 0.2); B.fin(); } toitPyramide(B, x, h + 0.55, z, c + 1.4, c * 0.42); B.solide(x, 0, z, c * 0.5, h, c * 0.5); }
    pavement(B, -5, 5, -22, 12, 0.03, 0x4f7a86); B.d.quad([-3.6, 0.06, 11], [3.6, 0.06, 11], [3.6, 0.06, -21], [-3.6, 0.06, -21], C.eau);
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, z = -22 + Math.floor(i / 2) * 2.8; B.planter(i % 4 < 2 ? 'cypres' : 'oranger', s * r.entre(6.6, 7.6), 0, z, i % 4 < 2 ? r.entre(0.8, 1.15) : r.entre(0.9, 1.1), r() * 6, [0.95, 1, 0.9]); }
    for (let i = 0; i < 34; i++) { const x = r.entre(-37, 37), z = r.entre(-31, 31); if (Math.abs(x) < 9.5 || Math.hypot(x + 24, z + 6) < 9 || Math.hypot(x - 23, z + 12) < 8 || Math.abs(z - 21) < 9 && Math.abs(x) < 10) continue; B.planter(r.parmi(['oranger', 'cypres', 'oranger', 'palmier']), x, 0, z, r.entre(0.8, 1.2), r() * 6, [r.entre(0.85, 1), 1, 0.9]); }
  });
  const axe = (x, z) => Math.min(Math.abs(z - 6) + (x < -580 ? 9 : 0), Math.abs(x + 585) + (z > 0 ? 9 : 0)) < 5; // la grand-rue et la rue du Lion restent libres
  const libre = (x, z) => distanceContour(FES_JDID.contour, x, z) < -7 && !axe(x, z) && !zones.some(([a, b, R], i) => (i === 1 ? Math.abs(x - a) < 42 && Math.abs(z - b) < 36 : Math.abs(x - a) < 19 && Math.abs(z - b) < 16));
  const L = implanterZone(H, libre, [-690, -484, -124, 108], 77); for (const m of L) maison(B, m, r);
  return L.length;
}
