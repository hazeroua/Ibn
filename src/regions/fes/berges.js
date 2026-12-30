/**
 * Les berges de l'oued [P] : les maisons qui lui tournent le dos lui montrent leur vraie vie.
 * Loges de cèdre au-dessus de l'eau, linge, gargouilles et coulures sombres, câpriers dans les fentes ; en bas, lauriers-roses, joncs et blocs roulés.
 */
import { C, ton, melange, alea } from '../../monde/batiments/outils.js';
import * as E from '../../monde/batiments/elements.js';
import { auFil, CHUTES, niveau, OUED } from './relief.js';
import { bloc, MOULINS } from './eaux.js';

const CEDRE = 0x6b4a30, CEDRE_CLAIR = 0x8a6440, BRIQUE = 0xa8764f, PIERRE = 0x9a8568;
const COTES = [[0, 'l', 'p'], [Math.PI / 2, 'p', 'l'], [Math.PI, 'l', 'p'], [-Math.PI / 2, 'p', 'l']];

/** Note dans chaque maison les côtés qui donnent sur l'eau, sans voisine devant. */
export function marquerRives(maisons, eau) {
  const dedans = (x, z, sauf) => maisons.some((m) => { if (m === sauf || Math.abs(m.x - x) > 9 || Math.abs(m.z - z) > 9) return false; const c = Math.cos(m.a), s = Math.sin(m.a), dx = x - m.x, dz = z - m.z; return Math.abs(dx * c - dz * s) < m.l / 2 && Math.abs(dx * s + dz * c) < m.p / 2; });
  for (const m of maisons) {
    if (m.l * m.p < 14) continue;
    for (const [ry, , P] of COTES) {
      if (m.facade && ry === 0) continue; const nx = Math.sin(m.a + ry), nz = Math.cos(m.a + ry), x = m.x + nx * m[P] / 2, z = m.z + nz * m[P] / 2, d = eau(x, z);
      if (d > 15 || eau(x + nx * 2, z + nz * 2) > d - 1.2 || dedans(x + nx * 1.6, z + nz * 1.6, m)) continue; (m.rive ??= []).push(ry);
    }
  }
}

/** Habille un côté sur l'eau. Repère : celui de la maison. */
export function surLeau(B, m, ry) {
  const r = alea(m.i * 53 + Math.round(ry * 10) + 11), cote = COTES.find((c) => c[0] === ry), l = m[cote[1]], a = l / 2, h = m.h, bas = m.bas - m.porte; if (l < 3) return;
  B.pose(0, 0, 0, ry); B.pose(0, 0, m[cote[2]] / 2);
  const loge = l > 4.4 && h > 5.4 && r.chance(0.6), L = loge ? r.entre(2.1, Math.min(3.4, l - 1.6)) : 0, xl = loge ? r.entre(-a + L / 2 + 0.4, a - L / 2 - 0.4) : 99, yl = h - r.entre(2.7, 3.1), libre = (x, y, e = 0.6) => Math.abs(x - xl) > L / 2 + e || y < yl - 1.6;
  if (loge) galerie(B, xl, yl, L, r);
  for (let y = Math.max(1.4, bas + 3) + r.entre(0, 0.5); y < h - 1; y += r.entre(2.5, 3)) for (let i = 0, n = Math.max(1, Math.round(l / 2.4)); i < n; i++) {
    const x = -a + ((i + 0.5) / n) * l + r.entre(-0.4, 0.4), v = r(); if (!libre(x, y) || Math.abs(x) > a - 0.4) continue;
    if (v < 0.14 && l > 4) E.moucharabieh(B, x, y - 0.2, { l: r.entre(1, 1.3), h: 1.45, p: 0.45, coul: CEDRE }); else if (v < 0.72) E.fenetre(B, x, y, { l: r.entre(0.42, 0.66), h: r.entre(0.6, 0.9), coul: r.chance(0.7) ? CEDRE : CEDRE_CLAIR, allumee: r.chance(0.45) });
  }
  // La gargouille de terre cuite, et ce qu'elle a laissé sur le mur en deux cents ans
  for (let k = r.entier(1, 2); k--;) {
    const x = r.entre(-a + 0.5, a - 0.5), y = h - r.entre(0.15, 0.4), y0 = Math.max(bas, y - r.entre(3, 7)), t = ton(m.mur, 0.52), c = ton(m.mur, 0.74); if (!libre(x, y, 0.2)) continue;
    B.d.poutre([x, y, -0.05], [x, y - 0.1, 0.42], 0.13, BRIQUE); B.g.quad([x - 0.02, y0, 0.012], [x + 0.04, y0, 0.012], [x + 0.13, y - 0.1, 0.012], [x - 0.1, y - 0.1, 0.012], c, c, t, t);
  }
  // Le linge des jours de vent, d'un clou à l'autre
  if (r.chance(0.42) && l > 3.6) { const y = Math.max(2.4, Math.min(h - 1.2, bas + r.entre(4, 6))); for (const s of [-1, 1]) B.d.poutre([s * (a - 0.5), y, 0], [s * (a - 0.5), y + 0.1, 0.8], 0.07, CEDRE); if (!loge || y < yl - 1.5) E.linge(B, [-a + 0.5, y + 0.08, 0.76], [a - 0.5, y + 0.08, 0.76], r, Math.max(2, Math.round(l / 1.5))); }
  // L'enduit tombé, et le câprier qui s'est mis dans la fente
  const x = r.entre(-a + 1, a - 1), y = r.entre(Math.max(0.2, bas + 1), Math.max(0.5, h - 4)), n = r.entier(5, 11);
  for (let i = 0; i < n; i++) B.d.boite(x + r.entre(-0.18, 0.18), y + i * 0.13, 0.008, r.entre(0.7, 2.1) * (1 - Math.abs(i / (n - 1) - 0.5) * 0.9), 0.1, 0.03, ton(BRIQUE, r.entre(0.7, 1.02)), { faces: 'S' });
  if (r.chance(0.55)) B.planter('caprier', x + r.entre(-0.4, 0.4), y + n * 0.1, 0.08, r.entre(0.9, 1.5), 0); if (r.chance(0.3)) B.planter('lierre', r.entre(-a + 0.6, a - 0.6), Math.max(0, bas + 0.2), 0.06, r.entre(1, 1.6), 0);
  // Contrefort de pierre quand la berge est raide
  if (bas < -1.2 || r.chance(0.25)) for (const s of [-1, 1]) if (r.chance(0.7)) B.g.tronc(s * (a - 0.45), bas - 0.8, 0.3, 0.85, Math.min(h - 1, 3.4 - bas), 1.0, 0.35, ton(PIERRE, 0.66), ton(PIERRE, 0.95));
  B.fin().fin();
}

/** Une galerie de cèdre au-dessus de l'eau : plancher sur consoles, garde-corps ajouré, petit toit de tuiles brunes. */
function galerie(B, x, y, l, r) {
  const p = 0.95, n = Math.max(3, Math.round(l / 0.8)), H = 2.15;
  B.d.boite(x, y - 0.12, p / 2, l, 0.12, p, ton(CEDRE_CLAIR, 0.8), { faces: 'EOSHB' }); B.solide(x, y - 0.12, p / 2, l, 1, p);
  B.d.quad([x - 0.45, y, 0.02], [x + 0.45, y, 0.02], [x + 0.45, y + 1.75, 0.02], [x - 0.45, y + 1.75, 0.02], C.ombre);
  for (let i = 0; i <= n; i++) { const u = x - l / 2 + 0.06 + (i / n) * (l - 0.12); B.d.poutre([u, y - 0.95, 0.02], [u, y - 0.14, p - 0.1], 0.11, ton(CEDRE, 0.85)); B.d.poutre([u, y, p - 0.05], [u, y + H, p - 0.05], 0.09, CEDRE); }
  for (const t of [0.14, 0.92]) B.d.boite(x, y + t, p - 0.05, l, 0.08, 0.08, CEDRE, { faces: 'EOSNHB' });
  for (let i = 1, k = Math.round(l / 0.16); i < k; i++) B.f.poutre([x - l / 2 + (i / k) * l, y + 0.2, p - 0.05], [x - l / 2 + (i / k) * l, y + 0.94, p - 0.05], 0.035, CEDRE_CLAIR);
  const t = ton(0x8c6246, r.entre(0.8, 1)); B.d.boite(x, y + H, p / 2 + 0.04, l + 0.2, 0.09, p + 0.22, ton(CEDRE, 0.9), { faces: 'EOSB' }); B.g.quad([x - l / 2 - 0.14, y + H + 0.1, p + 0.2], [x + l / 2 + 0.14, y + H + 0.1, p + 0.2], [x + l / 2 + 0.14, y + H + 0.48, 0], [x - l / 2 - 0.14, y + H + 0.48, 0], ton(t, 0.8), ton(t, 0.8), t, t);
  if (r.chance(0.6)) B.t.tissu([x - l * 0.3, y + 0.98, p + 0.02], [x + l * 0.12, y + 0.98, p + 0.02], [x + l * 0.12, y + 0.1, p + 0.06], [x - l * 0.3, y + 0.1, p + 0.06], 3, 3, r.parmi([0x7a3f34, 0x8b6f3e, 0x4d5a4a, 0x9c9078]), 0, (u, v) => v, 0.04); // un tapis qui prend l'air
  else E.jarre(B, x + l / 2 - 0.4, y, p - 0.4, 0.6, C.terre);
}

/** Ceux qui travaillent au ras de l'eau : [x, z, rive, habit, geste, assis, nom]. Chacun sur sa pierre plate, au milieu d'un bassin. */
const AU_BORD = [[31, 21, 1, 10, 'marteler', true, 'Une laveuse'], [36, 16, 1, 12, 'etendre', false, 'Une laveuse'], [39.5, 12.5, 1, 21, 'jongler', false, 'Une petite qui devait aider'], [24, 26, -1, 28, 'reflechir', true, 'Un pêcheur sans poisson'], [-14, 45, 1, 26, 'puiser', false, 'Un rinceur de laine'], [-18.5, 47, 1, 27, 'tirer', false, 'Un rinceur de laine'], [78, -40, -1, 9, 'puiser', false, 'Une porteuse d’eau'], [-60, 62, -1, 6, 'puiser', false, 'Le garçon du moulin'],
  [-100, 76, 1, 11, 'marteler', true, 'Une laveuse'], [-104.5, 77.5, 1, 22, 'rire', false, 'Une petite aux pieds mouillés'], [60, -12, -1, 16, 'jongler', false, 'Un gamin qui fait des ricochets'], [-168, 99, 1, 20, 'baton', false, 'Le petit gardien d’ânes']];
/** Où les ânes boivent : [x, z, rive]. */
const ABREUVOIRS = [[-172, 100, 1], [-165, 97, 1], [84, -66, -1]];
/** Une place au bord : la pierre plate et celui qui s'y tient. Jamais sous une chute. */
function auRas(H, x, z, c, d = 5.3) {
  let s = OUED.pres(x, z).s; for (const k of CHUTES) if (s > k.s - 1.6 && s < k.s + 3.4) s = k.s + (s < k.s ? -2.2 : 3.8);
  const p = auFil(s), nx = -p.dz * c, nz = p.dx * c, n = niveau(s), y = Math.max(n + 0.14, Math.min(n + 0.5, H(p.x + nx * 6, p.z + nz * 6))); return { x: p.x + nx * d, z: p.z + nz * d, y, n, angle: Math.atan2(-nx, -nz), nx, nz };
}
export const gensDeLeau = (H) => AU_BORD.map(([x, z, c, habit, geste, siege, nom]) => ({ ...auRas(H, x, z, c), habit, geste, siege, nom, plages: [[6.8, 12], [13.4, 18.4]] }));
export const anesQuiBoivent = (H) => ABREUVOIRS.map(([x, z, c]) => auRas(H, x, z, c, 5.7));

/** Une touffe de cannes : lames minces, courbées, et quelques plumeaux secs. Elles prennent le vent. */
function cannes(B, x, y, z, n, h, r) {
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, q = r.entre(0, 0.42), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q, H = h * r.entre(0.6, 1.1), p = r.entre(0.12, 0.42) * H, b = r() * 6.28, w = r.entre(0.009, 0.02), u = Math.cos(b + 1.57) * w, v = Math.sin(b + 1.57) * w, k = r.parmi([0x5f6a38, 0x6f7440, 0x7f7a48, 0x9a8a58]);
    B.t.tissu([X - u, y, Z - v], [X + u, y, Z + v], [X + Math.cos(b) * p + u * 0.2, y + H, Z + Math.sin(b) * p + v * 0.2], [X + Math.cos(b) * p - u * 0.2, y + H, Z + Math.sin(b) * p - v * 0.2], 1, 2, (I, j) => ton(k, 0.6 + 0.4 * j), 0, (s, t) => t * t * 0.5);
    if (i % 4 === 0) for (const s of [-1, 1]) { // le plumeau : deux brins de soie qui retombent, jamais un bâton
      const x0 = X + Math.cos(b) * p * 0.9, z0 = Z + Math.sin(b) * p * 0.9, a1 = b + s * 0.5, q = r.entre(0.1, 0.19), t = r.parmi([0x8d7a62, 0x9a8468, 0x7c6858]), e = 0.03; B.t.tissu([x0 - u * 0.8, y + H * 0.9, z0 - v * 0.8], [x0 + u * 0.8, y + H * 0.9, z0 + v * 0.8], [x0 + Math.cos(a1) * q, y + H * 0.94 + q * 1.2, z0 + Math.sin(a1) * q], [x0 + Math.cos(a1) * q, y + H * 0.94 + q * 1.2, z0 + Math.sin(a1) * q], 1, 2, (I, j) => ton(t, 0.8 + 0.2 * j), e, (s, t) => 0.4 + t * 0.5);
    }
  }
}
/** Trois planches d'une rive à l'autre, sur deux tréteaux de branches : le raccourci des gamins. */
function passerelle(B, H, x, z, r) {
  const o = OUED.pres(x, z), s = o.s, p = auFil(s), n = niveau(s), l = 6.7, a = Math.atan2(-p.dz, p.dx), ya = H(p.x + p.dz * l, p.z - p.dx * l), yb = H(p.x - p.dz * l, p.z + p.dx * l), y = Math.max(n + 0.8, Math.min(n + 2, (ya + yb) / 2 + 0.05));
  B.ici(p.x, p.z).pose(p.x, y, p.z, a); for (const k of [-1, 0, 1]) B.d.boite(k * 0.27, -0.07, r.entre(-0.3, 0.3), 0.25, 0.07, l * 2 + r.entre(0, 0.7), ton(CEDRE_CLAIR, r.entre(0.6, 0.95)), { faces: 'EOSNHB' });
  for (const k of [-2.3, 2.3]) { for (const c of [-1, 1]) B.d.poutre([c * 0.75, n - y - 0.9, k], [c * 0.3, 0, k], 0.12, ton(CEDRE, 0.7)); B.d.poutre([-0.55, -0.12, k], [0.55, -0.12, k], 0.13, CEDRE); } B.solide(0, -0.1, 0, 0.95, 0.11, l * 2 + 0.4); B.fin();
}

/** Ce qui pousse et ce qui roule au bord de l'eau, par bouquets : jamais une haie. Repère du monde. */
export function berges(B, H, ponts) {
  const r = alea(289), P = OUED.points, G = gensDeLeau(H); let s = 0;
  // Les pierres plates où l'on bat le linge et où les bêtes descendent boire
  for (const q of [...G, ...anesQuiBoivent(H)]) { B.ici(q.x, q.z).pose(q.x, q.y, q.z, q.angle); for (let i = -1; i <= 1; i++) { const l = r.entre(0.95, 1.2), h = r.entre(-0.03, 0), k = ton(PIERRE, r.entre(0.62, 0.82)); B.g.boite(i * 1.05, -1.5, r.entre(-0.15, 0.1) - 0.25, l, 1.5 + h, r.entre(1.9, 2.4), ton(k, 0.4), { haut: ton(k, 0.75), dessus: k, arr: 0.1 }); } B.solide(0, -1.5, -0.25, 3.2, 1.5, 2.1); B.fin(); }
  passerelle(B, H, -84, 71, r); passerelle(B, H, 57, -8, r);
  G.forEach((q, i) => { // le couffin de linge ou de laine, posé à côté, et ce qui sèche déjà sur les pierres
    const x = q.x - q.nz * 0.9 + q.nx * 0.4, z = q.z + q.nx * 0.9 + q.nz * 0.4; if (q.siege || i === 2) return; B.ici(x, z).pose(x, q.y, z, i); E.panier(B, 0, 0, 0, 0.3, 0.32, 0x9a7a4a, i < 2 ? 0xc9c0ac : [0xb9a88c, 0x7a3f34, 0x4d5a62][i % 3]); B.fin();
  });
  for (let i = 1; i < P.length; i++) {
    const p = P[i], q = P[i - 1], n = Math.hypot(p.x - q.x, p.z - q.z) || 1, dx = (p.x - q.x) / n, dz = (p.z - q.z) / n; if (Math.abs(p.x) > 300 || Math.abs(p.z) > 260) continue;
    for (let t = 0; t < n; t += 1.7) for (const c of [-1, 1]) {
      s += 1.7; const x0 = q.x + dx * t, z0 = q.z + dz * t, dru = Math.sin(s * 0.043 + c) + Math.sin(s * 0.11 + c * 2.3) * 0.7, v = r(), d = r.entre(5.2, 7.4), x = x0 - dz * c * d, z = z0 + dx * c * d, y = H(x, z); B.ici(x, z);
      if (G.some((k) => Math.hypot(k.x - x, k.z - z) < 2.6)) continue;
      const n = niveau(OUED.pres(x0, z0).s); // les pierres du lit d'abord : elles affleurent, plus serrées au bord
      if (r.chance(0.42)) { const w = r.chance(0.72) ? r.entre(4.2, 5.4) : r.entre(0.4, 4), X = x0 - dz * c * w, Z = z0 + dx * c * w, e = r.entre(0.16, w > 4.1 ? 0.55 : 0.42); B.pose(X, n - e * r.entre(0.2, 0.55), Z, r() * 6); bloc(B, 0, 0, 0, e, r); B.fin(); }
      if (ponts.some((k) => Math.hypot(k.x - x, k.z - z) < k.l / 2 + 1.5) || MOULINS.some((k) => Math.hypot(k[0] - x, k[1] - z) < 12)) continue;
      if (dru > 0.1 && v < 0.66) { const w = r.entre(4.7, 5.5); cannes(B, x0 - dz * c * w, n - 0.25, z0 + dx * c * w, 16 + ((v * 26) | 0), r.entre(1.1, 2.3), r); }
      else if (dru > 0.3 && v < 0.78) for (let k = 0, n = 1 + ((v * 10) | 0) % 2; k < n; k++) { const X = x + r.entre(-1.1, 1.1) * k * 0.7, Z = z + r.entre(-1.1, 1.1) * k * 0.7; if (OUED.pres(X, Z).d > 4.9) B.planter('laurier', X, H(X, Z) - 0.12, Z, r.entre(0.45, 1.2), r() * 6, [r.entre(0.85, 1), 1, r.entre(0.85, 1)]); }
      else if (dru > -0.6 && v < 0.34) for (let k = 0; k < 3; k++) { const X = x + r.entre(-0.8, 0.8) * k, Z = z + r.entre(-0.8, 0.8) * k; if (OUED.pres(X, Z).d > 4.7) B.planter('touffe', X, H(X, Z) - 0.12, Z, r.entre(0.22, 0.6), r() * 6, [0.95, 1, r.entre(0.55, 0.85)]); }
      else if (v > 0.8) { const X = x0 - dz * c * (d - 1.3), Z = z0 + dx * c * (d - 1.3), e = r.entre(0.25, 0.75), k = ton(melange(PIERRE, 0x6e675c, r()), r.entre(0.7, 1)); B.pose(X, H(X, Z) - e * 0.35, Z, r() * 6); B.g.tour(0, 0, 0, [[e * 0.9, 0, ton(k, 0.55)], [e * r.entre(0.95, 1.1), e * 0.3, k], [e * r.entre(0.6, 0.8), e * 0.7, ton(k, 1.08)], [e * 0.2, e * 0.86, ton(k, 1.14)], [0, e * 0.87, ton(k, 1.14)]], 7, k); B.fin(); }
    }
  }
}
