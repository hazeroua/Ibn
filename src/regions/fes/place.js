/**
 * La place des caravanes, devant Bab Mahrouk [P] : on y dort sous la tente noire, on y abreuve, on y attend l'ouverture de la porte.
 * Tentes en poil de chèvre, auge de pierre, piquets d'attache, bois à vendre, trois vieux oliviers qui font l'ombre.
 */
import { C, ton, alea } from '../../monde/batiments/outils.js';
import * as E from '../../monde/batiments/elements.js';

const CEDRE = 0x6b4a30, PIERRE = 0x9a8568, POIL = [0x3a2f28, 0x4a3a2e, 0x33302c];
/** Tentes : [x, z, angle, longueur]. L'ouverture regarde la place. */
const TENTES = [[-279, -3, 1.1, 6.4], [-283.5, 7.5, 1.6, 7.4], [-289, 35, 2.1, 6], [-268, 37, 2.9, 5.4]];

/** Une tente basse : faîte sur trois mâts, deux pans qui tombent presque à terre, un tapis dessous. Repère : ouverture vers +z. */
function tente(B, l, r) {
  const a = l / 2, h = r.entre(2, 2.3), k = r.parmi(POIL), raie = ton(k, 1.9), bande = (i) => (i % 5 === 2 ? raie : ton(k, 0.9 + 0.08 * (i % 3)));
  for (const x of [-a * 0.62, 0, a * 0.62]) B.d.poutre([x, 0, 0], [x + r.entre(-0.06, 0.06), h - (x ? 0.18 : 0), 0], 0.09, CEDRE);
  for (const s of [-1, 1]) { // le pan de derrière touche terre, celui de devant est relevé sur des perches
    const z = s > 0 ? 2.1 : -2.3, y = s > 0 ? 1.45 : 0.12;
    B.t.tissu([-s * a, h - 0.45, 0], [s * a, h - 0.45, 0], [s * (a + 0.3), y, z], [-s * (a + 0.3), y, z], 14, 6, (i, j) => bande(j), 0.14, (u, v) => 0.22 * v);
  }
  for (const x of [-a * 0.9, 0, a * 0.9]) { B.d.poutre([x, 0, 2.05], [x, 1.5, 2.08], 0.07, CEDRE); B.d.poutre([x, 1.46, 2.1], [x * 1.15, 0.02, 3.5], 0.025, C.paille); }
  for (const s of [-1, 1]) B.d.poutre([s * a, h - 0.45, 0], [s * (a + 1.7), 0.02, 0.1], 0.025, C.paille);
  B.d.quad([-a * 0.8, 0.05, 1.6], [a * 0.7, 0.05, 1.6], [a * 0.7, 0.05, -1.3], [-a * 0.8, 0.05, -1.3], r.parmi([0x7a3f34, 0x6b5a3a, 0x5a3a34]));
  for (let i = 0; i < 4; i++) B.d.coussin(-a * 0.6 + i * 0.75, 0.05, -1.1, 0.3, 0.4, r.parmi([0x8a6a44, 0x6a4a3a, 0x9a8a64])); E.jarre(B, a * 0.6, 0.03, -0.8, 0.7, C.terre); E.sac(B, a * 0.35, 0.03, -1, 0.9, 0xc9a35c);
  for (const x of [-a * 0.62, 0, a * 0.62]) B.rond(x, 0, 0, 0.12, 2);
}

export function placeCaravanes(B, H) {
  const r = alea(1354), ici = (x, z, a) => B.ici(x, z).pose(x, H(x, z), z, a);
  for (const [x, z, a, l] of TENTES) { ici(x, z, a); tente(B, l, r); B.fin(); }
  // L'auge, son eau, la pierre usée par les longes
  ici(-258, 24, 0.35); B.enMatiere('pierre_lisse'); for (const s of [-1, 1]) { B.g.boite(0, -0.3, s * 0.52, 5.2, 0.95, 0.24, ton(PIERRE, 0.7), { haut: PIERRE, dessus: ton(PIERRE, 1.12), arr: 0.05 }); B.g.boite(s * 2.5, -0.3, 0, 0.24, 0.95, 1.1, ton(PIERRE, 0.7), { haut: PIERRE, dessus: ton(PIERRE, 1.12), arr: 0.05 }); }
  B.d.quad([-2.4, 0.48, 0.42], [2.4, 0.48, 0.42], [2.4, 0.48, -0.42], [-2.4, 0.48, -0.42], C.eau); B.solide(0, -0.3, 0, 5.3, 0.95, 1.3); B.enMatiere('chaux'); B.fin();
  // Piquets et corde d'attache
  for (const [x, z, a] of [[-272, 15.5, 1.5], [-252, 38, 0.2]]) { ici(x, z, a); for (let i = 0; i < 5; i++) { const u = (i - 2) * 1.9; B.d.poutre([u, -0.2, 0], [u + r.entre(-0.08, 0.08), r.entre(0.8, 1.05), r.entre(-0.06, 0.06)], 0.11, CEDRE); if (i) B.d.poutre([u - 1.9, 0.74, 0], [u, 0.74, 0], 0.03, C.paille); } B.fin(); }
  // Le bois à vendre, en fagots
  ici(-246, 20, -0.4); for (let i = 0; i < 16; i++) { const y = 0.12 + Math.floor(i / 6) * 0.24, z = ((i % 6) - 2.5) * 0.3 + (i > 5 ? 0.15 : 0); B.d.poutre([-0.9 + r.entre(-0.15, 0.15), y, z], [0.9 + r.entre(-0.15, 0.15), y + r.entre(-0.03, 0.03), z], r.entre(0.14, 0.22), ton(0x7a5c40, r.entre(0.75, 1.1))); } B.solide(0, 0, 0, 1.9, 0.75, 1.8); B.fin();
  for (const [x, z, e] of [[-290, 20, 1.25], [-263, 44, 1.05], [-247, -14, 1.15]]) { ici(x, z, 0); B.planter('olivier', 0, -0.15, 0, e, x, [0.95, 1, 0.85]); B.rond(0, 0, 0, 0.45, 3); B.fin(); }
}
