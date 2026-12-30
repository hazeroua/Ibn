// Petites mosquées de quartier : une porte sur la rue, une coupole basse, un minaret court. Elles s'installent sur des maisons déjà bâties, sans rien déplacer.
// [H] des dizaines d'oratoires dans la Tunis hafside ; [F] ces trois-là, leur place et leur forme.
import { C, alea, de, ton } from './outils.js';
import * as E from './elements.js';
import { NOM, PETITE, salleAndalous } from './mosquee_andalous.js';

/** Où les chercher : un point de rue ; la meilleure maison toute proche est choisie. */
const VOEUX = [{ nom: 'mosquée des Andalous', x: 100, z: 26 }, { nom: 'mosquée de Bab Souika', x: 6, z: -100 }, { nom: 'mosquée des Teinturiers', x: -84, z: -66 }];
/** Rempli à la construction : { nom, porte: { x, z, dx, dz }, minaret: { x, y, z } }. */
export const QUARTIERS = [];
const PIERRE = 0xd9bd8c, CLAIR = 0xefd9b0;

/** À appeler quand les maisons sont bâties. */
export function mosqueesDeQuartier(B, maisons, sol) {
  QUARTIERS.length = 0;
  for (const v of VOEUX) {
    let m = maisons.find((q) => q.mosquee === v.nom) ?? null, note = m ? 0 : 1e9; if (!m) for (const q of maisons) { if (!q.facade || q.patio || q.l < 6.4 || q.p < 5 || q.mosquee) continue; const d = Math.hypot(q.x - v.x, q.z - v.z) - q.l * 0.6; if (d < note) { note = d; m = q; } }
    if (m && note < 40) { m.mosquee = v.nom; oratoire(B, m, sol, v.nom); }
  }
}

function oratoire(B, m, sol, nom) {
  const ouverte = nom === NOM, px = ouverte ? PETITE.porte : 0, { l, p, h } = m, a = l / 2, b = p / 2, W = Math.min(l - 0.3, 5.6), H = Math.max(4.3, Math.min(h + 0.9, 5.4)), r = alea(Math.round(m.x * 7 + m.z)), monde = (x, z) => ({ x: m.x + x * Math.cos(m.a) + z * Math.sin(m.a), z: m.z - x * Math.sin(m.a) + z * Math.cos(m.a) });
  B.ici(m.x, m.z).pose(m.x, sol, m.z, m.a); const g = B.g; if (ouverte) salleAndalous(B, m); B.pose(px, 0, 0);
  // Portail : un mur de pierre blanchie, un arc, un vantail entrouvert sur l'ombre fraîche
  const f = b + (ouverte ? 0.25 : 0.32); B.pose(0, 0, f); g.murArc({ l: W, h: H, e: 0.5, ouv: 1.7, hn: 2.05, coul: ton(C.chaux, 0.82), haut: C.blanc, cotes: true }); B.fin();
  if (!ouverte) {
  g.quad([-0.95, 0, b + 0.09], [0.95, 0, b + 0.09], [0.95, 3.2, b + 0.09], [-0.95, 3.2, b + 0.09], ton(C.ombre, 0.7));
  B.d.boite(-0.62, 0.05, b + 0.2, 0.6, 2.2, 0.07, de(0x4f3623, 'bois'), { arr: 0.01 }); B.pose(0.86, 0.05, b + 0.2, 1.1); B.d.boite(-0.3, 0, 0, 0.6, 2.2, 0.07, de(0x4f3623, 'bois'), { arr: 0.01 }); B.fin();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) B.d.boite(-0.8 + i * 0.18, 0.35 + j * 0.5, b + 0.245, 0.035, 0.035, 0.03, C.laiton);
  }
  g.boite(0, 0, f + 0.55, 2.6, 0.14, 0.62, ton(C.pierre, 0.85), { dessus: C.pierreClaire }); B.solide(0, 0, f + 0.55, 2.6, 0.14, 0.62);
  for (const s of [-1, 1]) B.solide(s * (W / 4 + 0.45), 0, f, W / 2 - 0.9, H, 0.5);
  E.zellige(B, -W / 2 + 0.4, W / 2 - 0.4, 3.35, f + 0.27, 0.42, { fond: C.sable, tons: [C.turquoise, C.terre] });
  E.merlons(B, -W / 2, W / 2, H, f - 0.2, 0.42, CLAIR, { l: 0.5, h: 0.42, vide: 0.4 }); B.pose(0, 0, f + 0.25); for (const s of W > 4.6 ? [-1, 1] : [1]) E.lanterne(B, s * 1.45, 2.55, 0.3); B.fin(); // au nu du mur : leur bras part de z = 0
  // Cruche d'eau pour les ablutions, balai de palme oublié
  E.jarre(B, W / 2 - 0.45, 0, f + 0.6, 0.85, C.terre); B.d.poutre([-W / 2 + 0.4, 0.05, f + 0.62], [-W / 2 + 0.55, 1.25, f + 0.34], 0.03, C.bois); B.d.tour(-W / 2 + 0.4, 0, f + 0.64, [[0.13, 0, C.paille], [0.04, 0.34, C.paille]], 7, C.paille);
  B.fin();
  // Coupole basse, au-dessus de la salle
  const R = Math.min(1.7, l / 4), cx = ouverte ? PETITE.coupole : -a + R + 0.7, cz = ouverte ? 0 : -b + R + 0.7; g.cylindre(cx, h, cz, R + 0.18, 0.9, 12, ton(C.chaux, 0.86), R + 0.18, C.blanc); g.coupole(cx, h + 0.9, cz, R, R * 0.82, 14, 5, ton(C.chaux, 0.9), C.blanc); B.rond(cx, h, cz, R + 0.18, R + 1.1);
  // Minaret court et carré, à l'angle de la rue
  const X = a - 1.35, Z = b - 1.4, h0 = h - 0.4, HM = 5.6 + r() * 1.2, T = h + HM; g.boite(X, h0, Z, 2.4, T - h0, 2.4, PIERRE, { haut: CLAIR, dessus: C.pierre }); B.solide(X, h0, Z, 2.4, T - h0, 2.4);
  for (const y of [h + 1.6, T - 1.5]) g.boite(X, y, Z, 2.54, 0.16, 2.54, CLAIR);
  g.boite(X, T, Z, 1, 2.1, 1, C.chaux, { haut: C.blanc }); g.boite(X, T + 2.02, Z, 1.24, 0.2, 1.24, CLAIR); g.coupole(X, T + 2.2, Z, 0.5, 0.55, 10, 4, ton(C.chaux, 0.9), C.blanc); B.d.poutre([X, T + 2.7, Z], [X, T + 3.7, Z], 0.05, C.laiton); for (const [y, e] of [[2.95, 0.3], [3.3, 0.2]]) B.d.tour(X, T + y, Z, [[0, -e / 2], [e / 2, 0], [0, e / 2]], 8, C.laiton);
  for (let i = 0; i < 4; i++) {
    B.pose(X, 0, Z, i * Math.PI / 2); B.pose(0, T - 3.1, 1.2); for (const q of [-0.42, 0.42]) { B.pose(q, 0, 0); g.murArc({ l: 0.72, h: 1.3, e: 0.1, ouv: 0.42, hn: 0.72, n: 5, coul: CLAIR, haut: C.chaux, cotes: true }); B.d.quad([-0.22, 0, 0.012], [0.22, 0, 0.012], [0.22, 0.98, 0.012], [-0.22, 0.98, 0.012], C.ombre); B.fin(); } B.fin();
    E.merlons(B, -1.2, 1.2, T, 1.06, 0.28, CLAIR, { l: 0.42, h: 0.62, vide: 0.18 }); B.d.quad([-0.3, T, 0.512], [0.3, T, 0.512], [0.3, T + 1.65, 0.512], [-0.3, T + 1.65, 0.512], C.ombre); B.fin();
  }
  B.fin();
  const o = monde(px, f + 1.3), i = monde(px, b - 0.4), t = monde(X, Z); QUARTIERS.push({ nom, ouverte, x: m.x, z: m.z, angle: m.a, porte: { x: o.x, z: o.z, dx: i.x, dz: i.z }, minaret: { x: t.x, y: sol + T, z: t.z } });
}
