/**
 * Les maisons de Fès [P] : hautes, serrées, presque aveugles, en brique et terre sous un enduit de chaux et de sable.
 * Rien des façades de Tunis : peu de blanc, pas de bleu ; du cèdre, des étais d'une maison à l'autre, des terrasses en escalier.
 * Le bas des murs suit la pente ; la porte est toujours au niveau de la rue.
 */
import { C, ton, melange, alea } from '../../monde/batiments/outils.js';
import * as E from '../../monde/batiments/elements.js';
import { coque } from '../../monde/batiments/murs.js';
import { creerLigne } from '../trace.js';
import { ENCEINTE, RUES, TERRASSES, distanceContour } from './plan.js';
import { METIERS, boutique } from './boutiques.js';
import { marquerRives, surLeau } from './berges.js';

const ENDUITS = [0xe2d8c2, 0xdcd2be, 0xd5cbb6, 0xcfc4ac, 0xc9ab82, 0xd2b790, 0xbf9d75, 0xc4a68a, 0xb8956c, 0xd6c19d, 0xc7b193, 0xb58c66, 0xcdb084, 0xd9c8a8];
const CEDRE = 0x6b4a30, CEDRE_CLAIR = 0x8a6440, BRIQUE = 0xa8764f;
export const rues = RUES.map((r) => ({ ...r, ligne: creerLigne(r.p, 5) }));

/** Implante : d'abord les façades le long des rues, puis le cœur des îlots. `eau(x, z)` : distance à l'axe de l'oued. */
export function implanter(H, eau, graine = 1354) {
  const r = alea(graine), maisons = [], CASE = 12, cases = new Map();
  const cle = (i, j) => i * 1000 + j;
  const ranger = (m) => { const R = Math.hypot(m.l, m.p) / 2; for (let i = Math.floor((m.x - R) / CASE); i <= Math.floor((m.x + R) / CASE); i++) for (let j = Math.floor((m.z - R) / CASE); j <= Math.floor((m.z + R) / CASE); j++) { const k = cle(i, j); if (!cases.has(k)) cases.set(k, []); cases.get(k).push(m); } };
  /** Points de contrôle d'un rectangle tourné, tous les 1,6 m environ, bord compris. */
  const points = (m, marge) => { const l = m.l / 2 - marge, p = m.p / 2 - marge, c = Math.cos(m.a), s = Math.sin(m.a), nx = Math.max(1, Math.round((l * 2) / 1.6)), nz = Math.max(1, Math.round((p * 2) / 1.6)), o = []; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { if (i && j && i < nx && j < nz && (i + j) % 3) continue; const u = -l + (2 * l * i) / nx, v = -p + (2 * p * j) / nz; o.push([m.x + u * c + v * s, m.z - u * s + v * c]); } return o; };
  const dansMaison = (x, z, marge) => { const l = cases.get(cle(Math.floor(x / CASE), Math.floor(z / CASE))); if (l) for (const m of l) { const c = Math.cos(m.a), s = Math.sin(m.a), dx = x - m.x, dz = z - m.z; if (Math.abs(dx * c - dz * s) < m.l / 2 + marge && Math.abs(dx * s + dz * c) < m.p / 2 + marge) return true; } return false; };
  const libre = (x, z) => {
    if (distanceContour(ENCEINTE, x, z) > -4.2 || eau(x, z) < 7.4) return false;
    for (const t of TERRASSES) if (Math.abs(x - t.x) < t.l / 2 + 1 && Math.abs(z - t.z) < t.p / 2 + 1) return false;
    return true;
  };
  const horsRue = (x, z, marge) => { for (const u of rues) if (u.ligne.pres(x, z).d < u.l / 2 + marge) return false; return true; };
  const essayer = (m, marge = 0.35) => { for (const [x, z] of points(m, marge)) if (!libre(x, z) || !horsRue(x, z, 0) || dansMaison(x, z, -0.12)) return false; return true; };
  const garder = (m) => {
    const P = points(m, 0.2); let bas = 1e9, haut = -1e9; for (const [x, z] of P) { const h = H(x, z); if (h < bas) bas = h; if (h > haut) haut = h; }
    m.bas = bas; m.haut = haut; m.i = maisons.length; maisons.push(m); ranger(m); return m;
  };
  // Le long des rues, des deux côtés
  for (const u of rues) {
    const P = u.ligne.points; let L = 0; const S = [0]; for (let i = 1; i < P.length; i++) S.push((L += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z)));
    const a = (s) => { let i = 0; while (i < S.length - 2 && S[i + 1] < s) i++; const t = (s - S[i]) / (S[i + 1] - S[i]), dx = P[i + 1].x - P[i].x, dz = P[i + 1].z - P[i].z, l = Math.hypot(dx, dz) || 1; return { x: P[i].x + dx * t, z: P[i].z + dz * t, dx: dx / l, dz: dz / l }; };
    for (const c of [1, -1]) for (let s = r.entre(0, 2); s < L - 1.5;) {
      let pose = null;
      for (const l of [r.entre(6.2, 9.4), 5.4, 4.2, 3.1]) {
        if (s + l > L + 1.5) continue; const m0 = a(s + l / 2), nx = -m0.dz * c, nz = m0.dx * c;
        for (const p of [r.entre(7, 10.5), 6, 4.2]) { const d = u.l / 2 + p / 2 + r.entre(0, 0.22), m = { x: m0.x + nx * d, z: m0.z + nz * d, l, p, a: Math.atan2(-nx, -nz), facade: true, large: u.l, rue: u.id }; if (essayer(m)) { pose = garder(m); pose.porte = H(m0.x + nx * (u.l / 2 - 0.4), m0.z + nz * (u.l / 2 - 0.4)); break; } }
        if (pose) break;
      }
      s += pose ? pose.l + 0.02 : 1.2;
    }
  }
  // Le cœur des îlots : tout ce qui reste se remplit, du plus grand au plus petit
  for (const [pas, l, p] of [[7.5, 9, 8], [6, 7, 6.4], [4.5, 5, 4.6], [3.4, 3.6, 3.4]]) for (let z = -186; z < 172; z += pas) for (let x = -232; x < 214; x += pas) {
    const X = x + r.entre(-1, 1), Z = z + r.entre(-1, 1); if (!libre(X, Z) || dansMaison(X, Z, 1)) continue;
    let v = null, d = 1e9; for (const u of rues) { const q = u.ligne.pres(X, Z); if (q.d < d) { d = q.d; v = Math.atan2(q.dx, q.dz); } }
    const m = { x: X, z: Z, l: l * r.entre(0.9, 1.1), p: p * r.entre(0.9, 1.1), a: v + r.entre(-0.07, 0.07), facade: false }; if (essayer(m, 0.5)) { garder(m); m.porte = m.haut; }
  }
  for (const m of maisons) { // assez haute pour que la pente ne la mange pas ; les voisines ne s'alignent jamais
    const petit = m.l * m.p < 24, v = r(); let h = petit ? r.entre(3.2, 6.4) : v < 0.16 ? r.entre(4.2, 5.4) : v < 0.72 ? r.entre(6.8, 8.6) : r.entre(9.4, 11.8);
    if (Math.hypot((m.x + 31) / 72, (m.z + 15) / 66) < 1) h = Math.min(h, 5.9 + (m.i % 5) * 0.35); // personne ne bâtit plus haut que la mosquée
    m.h = Math.max(h, m.haut - m.porte + 2.7); m.mur = r.parmi(ENDUITS);
  }
  marquerRives(maisons, eau); return maisons;
}

/** Remplit une zone sans rues tracées : des maisons basses en rangs un peu faux. zone [x0, x1, z0, z1]. */
export function implanterZone(H, libre, [x0, x1, z0, z1], graine) {
  const r = alea(graine), L = [];
  for (let z = z0; z < z1; z += 8.6) for (let x = x0 + r.entre(0, 5); x < x1; x += r.entre(8.4, 11)) {
    const l = r.entre(6.6, 8.6), p = r.entre(6, 7.6), X = x, Z = z + r.entre(-0.5, 0.5) + (Math.round((z - z0) / 8.6) % 2 ? -0.7 : 0.7); let ok = true; for (const [u, v] of [[-l / 2, -p / 2], [l / 2, -p / 2], [l / 2, p / 2], [-l / 2, p / 2], [0, 0]]) if (!libre(X + u, Z + v)) ok = false; if (!ok || r.chance(0.08)) continue;
    const y = H(X, Z); L.push({ x: X, z: Z, l, p, a: (Math.round((z - z0) / 8.6) % 2 ? Math.PI : 0) + r.entre(-0.05, 0.05), facade: true, large: 6, rue: 'jdid', bas: y - 0.4, haut: y, porte: y, h: r.chance(0.6) ? r.entre(6.4, 8.2) : r.entre(3.8, 4.8), mur: r.parmi(ENDUITS), i: L.length + 5000 });
  }
  return L;
}

/** Bâtit une maison. Repère local : façade vers +z, y = 0 au seuil. */
export function maison(B, m, r) {
  B.ici(m.x, m.z).pose(m.x, m.porte, m.z, m.a);
  const { l, p, h } = m, creux = Math.min(0, m.bas - m.porte) - 0.5, vieux = r.chance(0.45), mur = m.mur, pied = melange(ton(mur, 0.62), 0x7a5f45, 0.45), hp = r.entre(0.5, 1.05), e = 0.26, a = l / 2, b = p / 2;
  if (creux < -0.55) B.g.boite(0, creux, 0, l - 0.04, -creux + 0.02, p - 0.04, ton(0x8f7758, 0.7), { haut: ton(0x9b8160, 0.86), faces: 'EOSN', arr: 0 }); // soubassement de pierre côté pente
  if (l * p < 14) { B.g.boite(0, 0, 0, l, h, p, pied, { haut: mur, dessus: ton(mur, 1.05) }); B.solide(0, creux, 0, l, h - creux, p); B.fin(); return; }
  B.enMatiere(vieux ? 'pise' : 'chaux'); coque(B, { l, p, h, hp, e, mur, pied, soub: m.facade ? r.entre(0.5, 0.95) : 0.01, facade: m.facade, couvre: r.chance(0.3) ? BRIQUE : ton(mur, 1.08), i: m.i });
  B.solide(0, creux, 0, l, h - creux, p); for (const s of [-1, 1]) { B.solide(0, h, s * (b - e / 2), l, hp, e); B.solide(s * (a - e / 2), h, 0, e, hp, p - 2 * e); }
  toit(B, m, r, mur, a - e, b - e); if (m.facade) { facade(B, m, r, mur, vieux); flancs(B, m); } else if (l > 5) aveugle(B, m, r);
  if (m.rive) for (const ry of m.rive) surLeau(B, m, ry);
  B.enMatiere('chaux').fin();
}

/** Terrasse habitée : on y sèche, on y range, on y descend dans la maison par un puits de lumière. */
function toit(B, m, r, mur, i, j) {
  const g = B.g, h = m.h, sol = ton(melange(mur, 0xb39a78, 0.5), r.entre(0.82, 1.02)), U = Math.min(1.5, i * 0.42), V = Math.min(1.7, j * 0.42), puits = i > 3.1 && j > 3 && r.chance(0.6);
  if (!puits) g.quad([-i, h, j], [i, h, j], [i, h, -j], [-i, h, -j], sol, ton(sol, 1.06), sol, ton(sol, 0.9));
  else { // le puits du patio, bordé de tuiles : on devine la cour, trois étages plus bas
    const O = [[-i, j], [i, j], [i, -j], [-i, -j]], T = [[-U, V], [U, V], [U, -V], [-U, -V]];
    for (let k = 0; k < 4; k++) { const q = (k + 1) % 4, n = 0.32, W = [T[k], T[q]].map(([x, z]) => [x + Math.sign(x) * n, z + Math.sign(z) * n]); g.quad([O[k][0], h, O[k][1]], [O[q][0], h, O[q][1]], [T[q][0], h, T[q][1]], [T[k][0], h, T[k][1]], sol); g.quad([T[q][0], h - 3.6, T[q][1]], [T[k][0], h - 3.6, T[k][1]], [T[k][0], h, T[k][1]], [T[q][0], h, T[q][1]], ton(mur, 0.16), ton(mur, 0.16), ton(mur, 0.8), ton(mur, 0.8)); g.quad([W[0][0], h + 0.42, W[0][1]], [W[1][0], h + 0.42, W[1][1]], [T[q][0], h + 0.26, T[q][1]], [T[k][0], h + 0.26, T[k][1]], ton(BRIQUE, 0.9), ton(BRIQUE, 1.05)); g.quad([W[0][0], h, W[0][1]], [W[1][0], h, W[1][1]], [W[1][0], h + 0.42, W[1][1]], [W[0][0], h + 0.42, W[0][1]], ton(mur, 0.85)); }
    g.quad([-U, h - 3.6, V], [U, h - 3.6, V], [U, h - 3.6, -V], [-U, h - 3.6, -V], 0x15110f); B.solide(0, h, 0, U * 2 + 0.7, 0.44, V * 2 + 0.7);
    if (m.i % 3 === 0) B.planter('oranger', 0, h - 3.5, 0, 1.25 + (m.i % 7) * 0.09, m.i, [0.85 + (m.i % 4) * 0.05, 1, 0.85]); // l'oranger du patio dépasse des toits
  }
  const v = r();
  if (v < 0.42 && i > 2) { const x = (r.chance(0.5) ? 1 : -1) * (i - 1.15), z = -j + 1.05, H = r.entre(2, 2.7); g.boite(x, h, z, 2.1, H, 2, ton(mur, 0.86), { haut: ton(mur, 1.05), dessus: ton(mur, 1.08) }); B.solide(x, h, z, 2.1, H, 2); B.d.quad([x - 0.4, h, z + 1.02], [x + 0.4, h, z + 1.02], [x + 0.4, h + 1.65, z + 1.02], [x - 0.4, h + 1.65, z + 1.02], ton(CEDRE, 0.8), ton(CEDRE, 0.8), CEDRE, CEDRE); }
  else if (v < 0.6 && i > 2.4) E.linge(B, [-i + 0.3, h + 1.8, j - 0.7], [i - 0.3, h + 1.8, j - 1.1], r, r.entier(3, 5));
  else if (v < 0.7) { for (let k = 0; k < 4; k++) B.d.poutre([-i + 0.3 + k * 0.22, h + 0.1, -j + 0.4], [-i + 0.5 + k * 0.22, h + 0.12, Math.min(j - 0.3, 1.6)], 0.11, CEDRE_CLAIR); }
  else if (v < 0.8) B.d.quad([-1.3, h + 0.03, j - 0.5], [0.5, h + 0.03, j - 0.5], [0.5, h + 0.03, j - 2], [-1.3, h + 0.03, j - 2], r.parmi([0x9a7a3c, 0x7a3f2c, 0x8a8058, 0x5e4a34])); // figues, laine ou grain au soleil
  if (r.chance(0.2)) for (let k = 0; k < r.entier(1, 3); k++) E.jarre(B, i - 0.4 - k * 0.55, h, j - 0.45, r.entre(0.55, 0.9), r.parmi([C.terre, C.brique, 0x8d7a5e]));
}

function facade(B, m, r, mur, vieux) {
  const { l, h } = m, a = l / 2, etroite = m.large < 3.9, px = l > 4.6 ? r.entre(-a + 1.5, a - 1.5) * 0.85 : 0; B.pose(0, 0, m.p / 2);
  const vend = METIERS[m.rue]; if (vend && !m.pont && l > 3 && r.chance(l > 5 ? 0.86 : 0.7)) { // rue marchande : des échoppes au lieu d'une porte
    const n = l > 5.4 ? 2 : 1, u = l / n; for (let i = 0; i < n; i++) boutique(B, -a + (i + 0.5) * u, Math.min(2.5, u - 0.75), r.parmi(vend), r, m);
    if (h > 5.6) { for (let i = 0, k = Math.round(l / 0.6); i < k; i++) B.d.boite(-a + ((i + 0.5) / k) * l, 3.25, 0.07, 0.16, 0.16, 0.2, ton(CEDRE, 0.9), { faces: 'EOSB' }); ouvertures(B, l, h, r, CEDRE); } if (r.chance(0.4)) E.lanterne(B, a - 0.3, 2.6); B.fin(); return;
  }
  const bois = r.parmi([CEDRE, CEDRE_CLAIR, 0x5a4030, 0x55624a]), cadre = r.parmi([0xb79a72, BRIQUE, 0xa88c66]), noble = r.chance(0.16) && l > 5.4;
  if (m.sansPorte) E.fenetre(B, px, 2.1, { l: 0.55, h: 0.75, coul: bois, allumee: true }); else E.porte(B, px, r, { l: r.entre(1.0, 1.45), h: r.entre(1.7, 2.05), coul: bois, cadre });
  if (noble) auventCedre(B, px, 3.05, 2.5, true); else if (r.chance(0.22)) auventCedre(B, px, 2.95, 1.9, false);
  // Le bas : presque rien, pour garder la fraîcheur et ses secrets. Une niche, un banc, des jarres
  for (const [x0, x1] of [[-a + 0.4, px - 1.15], [px + 1.15, a - 0.4]]) {
    const L = x1 - x0, c = (x0 + x1) / 2, v = r(); if (L < 0.9) continue;
    if (v < 0.2) E.fenetre(B, c, 2.15, { l: 0.42, h: 0.5, coul: bois, allumee: r.chance(0.5) }); else if (v < 0.34 && L > 1.3) E.banc(B, c, 0.26, Math.min(L, 2), ton(mur, 0.92));
    else if (v < 0.46) for (let i = 0; i < Math.min(3, L / 0.6); i++) E.jarre(B, x0 + 0.35 + i * 0.6, 0, 0.32, r.entre(0.55, 1), r.parmi([C.terre, C.brique, 0x8d7a5e]));
    else if (v < 0.56 && L > 1.3) { B.d.boite(c, 0, 0.24, 1.2, 0.1, 0.45, ton(CEDRE_CLAIR, 0.8)); for (let i = 0; i < 6; i++) B.d.poutre([c - 0.55 + i * 0.2, 0.1, 0.12], [c - 0.62 + i * 0.22, r.entre(1.2, 2.1), 0.03], 0.09, i % 2 ? CEDRE_CLAIR : CEDRE); }
    else if (v < 0.64) { E.fondArc(B.d, c, 0.7, 0.7, 0.6, 0.02, C.ombre); E.pot(B, c, 0.72, 0.12, 0.13, 0.24); }
  }
  if (h > 5.6) {
    const saillie = l > 5 && r.chance(0.36) ? (etroite ? 0.5 : 0.8) : 0, y = 3.3;
    if (saillie) { // étage porté par des corbeaux de cèdre : la rue se referme en haut
      const L = l * r.entre(0.55, 0.96), x = r.entre(-1, 1) * (l - L) * 0.45, n = Math.max(3, Math.round(L / 0.75));
      B.g.boite(x, y, saillie / 2, L, h - y - 0.02, saillie, ton(mur, 0.84), { haut: ton(mur, 1.03), faces: 'EOSHB' }); B.solide(x, y, saillie / 2, L, h - y, saillie);
      for (let i = 0; i <= n; i++) { const u = x - L / 2 + 0.15 + (i / n) * (L - 0.3); B.d.poutre([u, y - 0.1, -0.1], [u, y - 0.1, saillie + 0.12], 0.16, CEDRE); if (i % 2 === 0) B.d.poutre([u, y - 0.75, 0.02], [u, y - 0.16, saillie - 0.1], 0.1, ton(CEDRE, 0.85)); }
      B.pose(x, 0, saillie); ouvertures(B, L, h, r, bois); B.fin();
    } else { ouvertures(B, l, h, r, bois); if (r.chance(0.4)) for (let i = 0, n = Math.round(l / 0.6); i < n; i++) B.d.boite(-a + ((i + 0.5) / n) * l, 3.25, 0.07, 0.16, 0.16, 0.2, ton(CEDRE, 0.9), { faces: 'EOSB' }); }
  }
  // Usure : l'enduit tombé montre la brique, posée en lits
  if (vieux && l > 4) for (let k = 0; k < 2; k++) { const x = r.entre(-a + 0.8, a - 0.8), y = r.entre(2.4, Math.max(2.6, h - 2)), n = r.entier(3, 6); if (Math.abs(x - px) < 1.6 && y < 4) continue; for (let i = 0; i < n; i++) { const w = r.entre(0.5, 1.5) * (1 - Math.abs(i / (n - 1) - 0.5) * 0.9); B.d.boite(x + r.entre(-0.12, 0.12), y + i * 0.13, 0.008, w, 0.1, 0.03, ton(BRIQUE, r.entre(0.72, 1.02)), { faces: 'S' }); } }
  if (r.chance(0.3)) E.lanterne(B, px + (px > 0 ? -1.1 : 1.1), 2.35);
  // Étais de cèdre d'un mur à l'autre, au-dessus des têtes
  if (etroite && h > 7 && r.chance(0.3)) { const y = r.entre(4.2, 5.6); for (const d of [0, 0.5]) B.d.poutre([d - 0.2, y + d * 0.1, 0], [d - 0.3, y + 0.15, m.large + 0.3], 0.15, CEDRE); }
  B.fin();
}
/** Les côtés d'une maison de rue, quand la voisine est plus basse ou en retrait : une fenêtre, un bout de brique, un câprier. */
function flancs(B, m) {
  const r = alea(m.i * 31 + 7), P = m.p; if (P < 4 || m.l < 4) return;
  for (const s of [-1, 1]) {
    if (m.rive?.includes(s * Math.PI / 2)) continue; B.pose(s * m.l / 2, 0, 0, s * Math.PI / 2);
    for (let y = r.entre(3, 3.8); y < m.h - 1.1; y += 2.9) if (r.chance(0.7)) E.fenetre(B, r.entre(-P / 2 + 0.8, P / 2 - 0.8), y, { l: r.entre(0.4, 0.55), h: r.entre(0.5, 0.75), coul: CEDRE, allumee: r.chance(0.3) });
    if (r.chance(0.5)) { const x = r.entre(-P / 2 + 1.2, P / 2 - 1.2), y = r.entre(0.7, 2.2), n = r.entier(4, 8); for (let i = 0; i < n; i++) B.d.boite(x + r.entre(-0.14, 0.14), y + i * 0.13, 0.008, r.entre(0.6, 1.7) * (1 - Math.abs(i / (n - 1) - 0.5) * 0.9), 0.1, 0.03, ton(BRIQUE, r.entre(0.72, 1.02)), { faces: 'S' }); }
    if (r.chance(0.45)) for (let i = 0, n = Math.round(P / 0.62); i < n; i++) B.d.boite(-P / 2 + ((i + 0.5) / n) * P, 3.2, 0.05, 0.15, 0.15, 0.16, ton(CEDRE, 0.9), { faces: 'EOSB' });
    if (r.chance(0.2)) B.planter('caprier', r.entre(-P / 3, P / 3), r.entre(2.4, 4), 0.08, r.entre(0.9, 1.4), 0);
    B.fin();
  }
}
/** Petites fenêtres hautes et grillées, une loge de cèdre ajourée de temps en temps. Jamais au même rang que la voisine. */
function ouvertures(B, l, h, r, bois) {
  for (let y = 4.1 + r.entre(-0.2, 0.3); y < h - 1.3; y += r.entre(2.7, 3.1)) {
    const n = Math.max(1, Math.floor(l / 2.7)), loge = r.chance(0.4) ? r.entier(0, n - 1) : -1;
    for (let i = 0; i < n; i++) { const x = -l / 2 + ((i + 0.5) / n) * l + r.entre(-0.25, 0.25); if (i === loge) E.moucharabieh(B, x, y - 0.2, { l: r.entre(1.1, 1.6), h: 1.5, p: 0.42, coul: CEDRE }); else if (r.chance(0.72)) E.fenetre(B, x, y, { l: r.entre(0.42, 0.62), h: r.entre(0.6, 0.85), coul: bois, allumee: r.chance(0.4) }); }
  }
}
/** Auvent de cèdre à consoles, tuiles vernies vertes pour ceux qui en ont le droit. */
export function auventCedre(B, x, y, l, vert) {
  for (const s of [-1, 1]) { B.d.poutre([x + s * (l / 2 - 0.15), y - 0.55, 0.02], [x + s * (l / 2 - 0.15), y - 0.02, 0.6], 0.11, CEDRE); B.d.boite(x + s * (l / 2 - 0.15), y - 0.06, 0.35, 0.13, 0.13, 0.72, CEDRE, { faces: 'EOSB' }); }
  B.d.boite(x, y + 0.05, 0.36, l, 0.1, 0.76, ton(CEDRE_CLAIR, 0.8), { faces: 'EOSHB' }); tuiles(B, x, l + 0.1, 0.8, y + 0.16, y + 0.55, vert ? 0x3f6a52 : 0x8c6246);
}
/** Un pan de tuiles rondes : de l'égout (z = saillie, y0) au faîte (z = 0, y1). */
export function tuiles(B, x, l, saillie, y0, y1, coul, pas = 0.24) {
  const n = Math.max(2, Math.round(l / pas)), w = l / n, dz = saillie, dy = y1 - y0, k = Math.hypot(dz, dy), ny = dz / k, nz = dy / k;
  B.g.seul((g) => {
    for (let i = 0; i < n; i++) {
      const c = x - l / 2 + (i + 0.5) * w, t = ton(coul, 0.86 + ((i * 7) % 5) * 0.06), q = [[-0.5, 0], [-0.26, 0.075], [0, 0.105], [0.26, 0.075], [0.5, 0]];
      for (let j = 0; j < 4; j++) { const [u, o] = q[j], [v, p] = q[j + 1], N = (s) => [s * 0.8, ny * 0.75, nz * 0.75]; g.pan([c + u * w, y0 + o * ny, dz + o * nz], [c + v * w, y0 + p * ny, dz + p * nz], [c + v * w, y1 + p * ny, p * nz], [c + u * w, y1 + o * ny, o * nz], N(u * 2), N(v * 2), N(v * 2), N(u * 2), ton(t, 0.82), ton(t, 0.82), t, t); }
    }
  });
  B.g.lointain((g) => g.quad([x - l / 2, y0 + 0.06, dz], [x + l / 2, y0 + 0.06, dz], [x + l / 2, y1 + 0.06, 0], [x - l / 2, y1 + 0.06, 0], ton(coul, 0.8), ton(coul, 0.8), coul, coul));
}
/** Une maison sans rue : on la voit des terrasses et des collines. Deux ou trois trous dans le mur. */
function aveugle(B, m, r) {
  for (const [ry, L, P] of [[0, m.l, m.p], [Math.PI / 2, m.p, m.l], [Math.PI, m.l, m.p], [-Math.PI / 2, m.p, m.l]]) { if (r.chance(0.2) || m.rive?.includes(ry)) continue; B.pose(0, 0, 0, ry); B.pose(0, 0, P / 2); if (r.chance(0.4)) { const x = r.entre(-L / 2 + 1.1, L / 2 - 1.1), y = r.entre(0.5, Math.max(0.6, m.h - 2.2)), n = r.entier(4, 9); for (let i = 0; i < n; i++) B.d.boite(x + r.entre(-0.14, 0.14), y + i * 0.13, 0.008, r.entre(0.7, 1.8) * (1 - Math.abs(i / (n - 1) - 0.5) * 0.9), 0.1, 0.03, ton(BRIQUE, r.entre(0.72, 1.02)), { faces: 'S' }); } for (let i = 0; i < 3; i++) if (r.chance(0.6)) { const x = r.entre(-L / 2 + 0.7, L / 2 - 0.7), y = m.h - r.entre(1.4, 2.6); if (r.chance(0.25)) E.fenetre(B, x, y, { l: 0.45, h: 0.6, coul: CEDRE, allumee: true }); else B.d.quad([x - 0.22, y, 0.02], [x + 0.22, y, 0.02], [x + 0.22, y + 0.55, 0.02], [x - 0.22, y + 0.55, 0.02], C.ombre); } B.fin().fin(); }
}
