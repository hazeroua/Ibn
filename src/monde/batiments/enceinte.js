// Enceinte de Tunis : courtines crénelées, tours, trois portes monumentales, escalier du rempart.
import { BOUE, C, alea, ton } from './outils.js';
import { PORTES, REMPART } from './plan.js';
import { bandeau, merlons, zellige, lanterne } from './elements.js';
import { coulure, lezarde, plaque, reprise, salpetre } from './accidents.js';

export const OCRE = 0xccab80;
const OCRE_PIED = 0xa08562, OCRE_CLAIR = 0xd9bd93;
const EP = REMPART.epaisseur, H = REMPART.hauteur;

/** Courtine de longueur L centrée ici, extérieur vers +z local. `ouvert` : [a, b] sans parapet intérieur. */
function courtine(B, L, ouvert = null) {
  const g = B.g, e = EP / 2, a = L / 2, n = Math.max(1, Math.round(L / 7));
  for (let i = 0; i < n; i++) { // tronçons à teintes légèrement différentes, fruit au pied
    const x0 = -a + (i / n) * L, x1 = -a + ((i + 1) / n) * L, k = 0.95 + ((i * 7) % 5) * 0.025;
    const pied = ton(OCRE_PIED, k), corps = ton(OCRE, k), clair = ton(OCRE_CLAIR, k);
    g.quad([x0, 0, e + 0.7], [x1, 0, e + 0.7], [x1, 2.2, e], [x0, 2.2, e], pied, pied, corps, corps);
    g.quad([x0, 2.2, e], [x1, 2.2, e], [x1, H + 0.9, e], [x0, H + 0.9, e], corps, corps, clair, clair);
    g.quad([x1, 0, -e], [x0, 0, -e], [x0, H, -e], [x1, H, -e], pied, pied, clair, clair);
    // Terre éboulée au pied
    const tas = x => 0.42 + 0.2 * Math.sin(x * 0.83 + L) + 0.12 * Math.sin(x * 2.1);
    for (let j = 0; j < 3; j++) { const u = x0 + (x1 - x0) * j / 3, v = x0 + (x1 - x0) * (j + 1) / 3, f = x => e + 0.7 - tas(x) * 0.318 + 0.01; g.quad([u, 0, e + 1.5 + tas(u) * 1.6], [v, 0, e + 1.5 + tas(v) * 1.6], [v, tas(v), f(v)], [u, tas(u), f(u)], BOUE); }
    // Trous de boulin et lits de brique : ils donnent l'échelle du mur
    for (let j = 0; j < 3; j++) for (let t = 0; t < 3; t++) {
      const x = x0 + (t + 0.5 + (j % 2) * 0.3) * (x1 - x0) / 3.3, y = 3 + j * 1.8;
      B.d.quad([x - 0.09, y, e + 0.015], [x + 0.09, y, e + 0.015], [x + 0.09, y + 0.18, e + 0.015], [x - 0.09, y + 0.18, e + 0.015], C.boisSombre);
    }
  }
  g.boite(0, H - 0.35, e + 0.06, L, 0.22, 0.14, OCRE_CLAIR, { faces: 'SHB' });
  g.quad([-a, H, e], [a, H, e], [a, H, -e], [-a, H, -e], ton(C.pierre, 0.95));
  g.quad([a, H, e - 0.6], [-a, H, e - 0.6], [-a, H + 0.9, e - 0.6], [a, H + 0.9, e - 0.6], ton(OCRE, 0.8), ton(OCRE, 0.8), OCRE_CLAIR, OCRE_CLAIR);
  g.quad([-a, H + 0.9, e], [a, H + 0.9, e], [a, H + 0.9, e - 0.6], [-a, H + 0.9, e - 0.6], OCRE_CLAIR);
  merlons(B, -a, a, H + 0.9, e - 0.3, 0.6, OCRE_CLAIR, { l: 0.95, h: 0.75, vide: 0.85 });
  B.solide(0, 0, 0, L, H, EP).solide(0, H, e - 0.3, L, 1.4, 0.6);
  const bord = (x0, x1) => { if (x1 - x0 > 0.2) B.bloc((x0 + x1) / 2, H, -e + 0.15, x1 - x0, 0.55, 0.3, OCRE, { haut: OCRE_CLAIR }); };
  if (ouvert) { bord(-a, ouvert[0]); bord(ouvert[1], a); } else bord(-a, a);
}

/**
 * Ce qu'un grand mur de pisé porte sur lui : trous de boulin en quinconce (un bouchon de bois y reste parfois), lits de brique,
 * reprises d'enduit et coulées sous les merlons. Extérieur vers +z, face du mur en z.
 */
export function peauDeRempart(B, L, y0, h, z, graine, glacis = 0) {
  const r = alea(Math.round(graine * 977) + 5), a = L / 2;
  for (let y = y0 + 1.1, j = 0; y < h - 1.6; y += 1.75, j++) {
    B.g.boite(0, y + 0.86, z - 0.03, L, 0.07, 0.1, ton(C.brique, 0.86), { faces: 'SHB', arr: 0.02 });
    for (let x = -a + 0.9 + (j % 2) * 0.95; x < a - 0.4; x += 1.9) {
      const X = x + r.entre(-0.08, 0.08), Y = y + r.entre(-0.05, 0.05); B.d.quad([X - 0.085, Y, z + 0.012], [X + 0.085, Y, z + 0.012], [X + 0.085, Y + 0.17, z + 0.012], [X - 0.085, Y + 0.17, z + 0.012], C.ombre);
      if (r.chance(0.16)) B.d.poutre([X, Y + 0.08, z - 0.1], [X + r.entre(-0.05, 0.05), Y + 0.05, z + r.entre(0.12, 0.4)], 0.1, C.bois);
    }
  }
  // Reprises, lézardes, pans tombés et coulées : peu, tous différents (accidents.js)
  B.pose(0, y0, z + 0.004); const ht = h - y0;
  for (let x = -a + r.entre(0.6, 2); x < a - 0.5; x += r.entre(1.7, 4.2)) { const t = r(), k = r.entre(0.4, 1.1), y = r.entre(0.7, Math.max(0.8, Math.min(ht - 1.2, 4.5))); if (t < 0.4) reprise(B, r, x, y, k, OCRE, ht); else if (t < 0.6) lezarde(B, r, x, ht); else if (t < 0.8) plaque(B, r, x, y, k * 0.9, k * 0.6, OCRE, Infinity, y0, glacis); else if (y0 < 1) salpetre(B, r, x, OCRE); }
  for (let x = -a + r.entre(0.4, 1.6); x < a - 0.3; x += r.entre(2.2, 5)) coulure(B, r, x, ht - 0.1, OCRE); B.fin();
}

/** Tour carrée saillante, plaquée contre la face extérieure de la courtine. */
export function tour(B, l, h, p, z = 0) {
  const g = B.g;
  g.tronc(0, 0, z, l + 1.2, 2.4, p + 1.2, l / (l + 1.2), OCRE_PIED, OCRE); g.tronc(0, 0, z, l + 3, 0.5, p + 3, (l + 1) / (l + 3), BOUE, BOUE);
  g.boite(0, 2.2, z, l, h - 2.2, p, OCRE, { haut: OCRE_CLAIR, dessus: ton(C.pierre, 0.95) });
  g.boite(0, h - 1.5, z, l + 0.3, 0.3, p + 0.3, OCRE_CLAIR, { faces: 'EOSNHB' });
  // Pied taluté et glacis au nu des deux troncs, sans élargir le couronnement.
  B.solide(0, 0, z, l, h, p);
  B.contacts(null,[
    [0,0,z,l+2.45,.46,p+2.45*(p+3)/(l+3)],
    [0,0,z,l+.87,1.03,p+.87*(p+1.2)/(l+1.2)],
    [0,0,z,l+.36,1.91,p+.36*(p+1.2)/(l+1.2)]
  ]);
  for (const [a, d, L] of [[0, p / 2, l], [Math.PI, p / 2, l], [Math.PI / 2, l / 2, p], [-Math.PI / 2, l / 2, p]]) {
    B.pose(0, 0, z, a); B.pose(0, 0, d);
    merlons(B, -L / 2, L / 2, h, -0.28, 0.55, OCRE_CLAIR, { l: 0.85, h: 0.95, vide: 0.65 });
    peauDeRempart(B, L, 2.2, h - 1.5, 0, L * 3.1 + h + a, 1.5);
    for (const x of L > 4 ? [-L / 5, L / 5] : [0]) B.d.quad([x - 0.1, h * 0.55, 0.02], [x + 0.1, h * 0.55, 0.02], [x + 0.1, h * 0.55 + 1.1, 0.02], [x - 0.1, h * 0.55 + 1.1, 0.02], C.ombre);
    B.fin().fin();
  }
}

/** Porte monumentale : deux tours, grand arc outrepassé, couloir voûté libre de 5 m, vantaux ouverts. */
function porteVille(B, i) {
  const l = 11, h = 12, p = 9, ouv = 5.4, g = B.g, bleu = [C.bleu, C.vertPorte, 0x836147][i];
  g.murArc({ l, h, e: p, ouv, hn: 4, n: 10, coul: ton(OCRE, 0.8), haut: OCRE_CLAIR, dedans: ton(OCRE, 0.62), cotes: true, brise: 1.15 });
  for (const s of [-1, 1]) B.solide(s * (l + ouv) / 4, 0, 0, (l - ouv) / 2, h, p);
  B.solide(0, 6.9, 0, ouv, h - 6.9, p);
  for (const s of [1, -1]) {
    B.pose(0, 0, 0, s > 0 ? 0 : Math.PI); B.pose(0, 0, p / 2 + 0.01);
    // Encadrement (alfiz), voussoirs alternés, frises de zellige
    const R0 = ouv / 2;
    bandeau(g, { hn: 4, R: R0, S: R0 + 1, z: 0, ep: 0.12, blocs: 13, brise: 1.15, coul: k => (k % 2 ? ton(C.brique, 0.95) : C.pierreClaire) });
    for (const x of [-1, 1]) for (let k = 0; k < 6; k++) g.boite(x * (R0 + 0.5), k * 0.667, 0.05, 1, 0.667, 0.1, k % 2 ? ton(C.brique, 0.95) : C.pierreClaire, { faces: 'EOS' });
    for (const x of [-1, 1]) g.boite(x * 4.35, 0, 0.14, 0.36, 8.9, 0.28, C.pierreClaire, { faces: 'EOS' });
    g.boite(0, 8.7, 0.14, 9.06, 0.36, 0.28, C.pierreClaire, { faces: 'EOSHB' });
    zellige(B, -4.1, 4.1, 8, 0.05, 0.62, { tons: [bleu, C.turquoise] });
    zellige(B, -4.6, 4.6, 9.6, 0.05, 0.9, { fond: ton(C.sable, 1), tons: [C.terre, bleu] });
    merlons(B, -l / 2, l / 2, h, -0.35, 0.7, OCRE_CLAIR, { l: 0.95, h: 1.15, vide: 0.65 });
    lanterne(B, -3.95, 3.2, 0.5); lanterne(B, 3.95, 3.2, 0.5);
    B.fin().fin();
  }
  for (const s of [-1, 1]) { // vantaux ouverts, rabattus contre le couloir, bardés de fer
    B.d.boite(s * (ouv / 2 - 0.09), 0.05, 1.6, 0.16, 4.6, 2.5, ton(bleu, 0.75), { haut: bleu });
    for (let y = 0; y < 5; y++) B.d.boite(s * (ouv / 2 - 0.2), 0.5 + y * 0.95, 1.6, 0.06, 0.12, 2.4, C.fer);
  }
  for (const s of [-1, 1]) { B.pose(s * 8.1, 0, 1.5); tour(B, 5.4, 14.2, 8.4); B.fin(); B.d.poutre([s * 8.1, 14, 1.5], [s * 8.1, 19.5, 1.5], 0.14, C.bois); }
  // Les drapeaux de ces hampes battent au vent : decors/porte_vivante.js
}

/** Toute l'enceinte. */
export function enceinte(B, sol) {
  B.enMatiere('pise');
  const cotes = [ // milieu, angle extérieur, demi-longueur, demi-largeur occupée par la porte
    { x: 170, z: 0, a: Math.PI / 2, d: 150, porte: true }, { x: 0, z: 150, a: 0, d: 170, porte: true },
    { x: 0, z: -150, a: Math.PI, d: 170, porte: true }, { x: -170, z: 0, a: -Math.PI / 2, d: 150, porte: false },
  ];
  for (const c of cotes) {
    B.pose(c.x, sol, c.z, c.a);
    const creux = c.porte ? 5.4 : 0, L = c.d - creux, n = Math.round(L / 29);
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const x = s * (creux + (i + 0.5) * L / n), m = B.monde(x, 0, 0);
      B.ici(m.x, m.z).pose(x, 0, 0);
      // À l'ouest, x local = z monde : l'escalier débouche entre z = 57,6 et 60
      const ouest = !c.porte && Math.abs(m.z - 58.8) < L / n / 2 ? [57.4 - m.z, 60 - m.z] : null;
      courtine(B, L / n, ouest);
      B.fin();
      if (i < n - 1) { const t = s * (creux + (i + 1) * L / n), q = B.monde(t, 0, 0); B.ici(q.x, q.z).pose(t, 0, EP / 2 + 1.9); tour(B, 6.4, 11.2, 4.4); B.fin(); }
    }
    if (!c.porte) { B.ici(c.x, 0).pose(0, 0, EP / 2 + 1.9); tour(B, 7, 13, 4.4); B.fin(); }
    B.fin();
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { B.ici(x * 170, z * 150).pose(x * 171.2, sol, z * 151.2); tour(B, 8.6, 13.5, 8.6); B.fin(); }
  Object.values(PORTES).forEach((p, i) => { B.ici(p.x, p.z).pose(p.x, sol, p.z, p.angle); porteVille(B, i); B.fin(); });
  // Escalier du rempart ouest, contre la face intérieure
  const { z0, z1 } = REMPART.escalierOuest;
  B.ici(-167, 66).pose(-167.8 + 0.85, sol, 0);
  B.marches(0, 0, z0, H, z1, 1.7, OCRE);
  B.bloc(0, 0, z1 - 1.2, 1.7, H, 2.4, OCRE_PIED, { haut: OCRE_CLAIR, dessus: C.pierre });
  B.fin().enMatiere('chaux');
}
