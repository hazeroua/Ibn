// Intérieurs ouverts : maison familiale (patio, bibliothèque, terrasse), madrasa, funduq, boutique d'apothicaire.
import { puisage, balle } from './puisage.js';
import { bassinRond, vantail } from './charpente.js';
import { C, de, ton } from './outils.js';
import { EMPRISES } from './plan.js';
import * as E from './elements.js';
import { toitTuiles } from './kasbah.js';

/** Rayonnage de livres reliés, posé contre z = 0. */
export function livres(B, x, y, l, h, r) {
  B.d.boite(x, y, 0.18, l, h, 0.36, C.boisSombre, { faces: 'EOH' }); B.d.quad([x - l / 2, y, 0.03], [x + l / 2, y, 0.03], [x + l / 2, y + h, 0.03], [x - l / 2, y + h, 0.03], ton(C.boisSombre, 0.5));
  const n = Math.round(h / 0.48);
  for (let j = 0; j <= n; j++) B.d.boite(x, y + (j / n) * h - 0.03, 0.18, l, 0.05, 0.38, C.bois, { faces: 'SHB' });
  for (let j = 0; j < n; j++) for (let u = x - l / 2 + 0.08; u < x + l / 2 - 0.25;) {
    const w = r.entre(0.16, 0.34), c = r.parmi([C.grenat, C.vertPorte, C.terre, C.indigo, C.safran, C.bois, 0x663737]);
    if (r.chance(0.86)) { const e = r.entre(0.07, 0.3); B.d.boite(u + w / 2, y + (j / n) * h + 0.02, 0.19, w * 0.92, e, 0.28, c, { faces: 'EOSH', dessus: ton(c, 1.2) }); B.d.boite(u + w / 2, y + (j / n) * h + 0.02 + e * 0.25, 0.335, w * 0.8, e * 0.5, 0.01, C.blanc, { faces: 'S' }); }
    u += w + 0.03;
  }
}
/** Lutrin de bois croisé avec un livre ouvert. */
export function lutrin(B, x, y, z, a = 0) {
  B.pose(x, y, z, a);
  for (const s of [-1, 1]) B.d.quad([-0.22, 0, s * 0.18], [0.22, 0, s * 0.18], [0.22, 0.42, -s * 0.2], [-0.22, 0.42, -s * 0.2], C.bois), B.d.quad([0.22, 0, s * 0.18], [-0.22, 0, s * 0.18], [-0.22, 0.42, -s * 0.2], [0.22, 0.42, -s * 0.2], C.bois);
  for (const s of [-1, 1]) B.d.quad([-0.2, 0.36, 0], [0.2, 0.36, 0], [0.2, 0.47, s * 0.26], [-0.2, 0.47, s * 0.26], C.blanc), B.d.quad([0.2, 0.36, 0], [-0.2, 0.36, 0], [-0.2, 0.47, s * 0.26], [0.2, 0.47, s * 0.26], C.blanc);
  B.fin();
}
const coussin = (B, x, y, z, c) => B.d.coussin(x, y, z, 0.34, 0.22, c);

/** Maison des Ibn Khaldoun. Emprise [57, 77] × [48.4, 68] ; porte au nord ; terrasse à 4,4 m. */
export function maisonFamiliale(B, sol, r) {
  const [x0, x1, z0, z1] = EMPRISES.maison, H = 4.4, HP = 0.85, mur = C.chaux, bas = ton(C.chaux, 0.66);
  const P = { a: 62.4, b: 71.4, c: 54, d: 62.6 }; // patio
  B.ici(67, 58).pose(0, sol, 0);
  const g = B.g;
  // Murs extérieurs, porte au nord en x = 67
  for (const [cx, cz, lx, lz] of [[x0 + 0.25, (z0 + z1) / 2, 0.5, z1 - z0], [x1 - 0.25, (z0 + z1) / 2, 0.5, z1 - z0], [(x0 + x1) / 2, z1 - 0.25, x1 - x0, 0.5], [(x0 + 66) / 2, z0 + 0.25, 66 - x0, 0.5], [(68 + x1) / 2, z0 + 0.25, x1 - 68, 0.5]])
    B.bloc(cx, 0, cz, lx, H + HP, lz, bas, { haut: C.blanc });
  g.boite(67, 2.6, z0 + 0.25, 2, H + HP - 2.6, 0.5, mur, { haut: C.blanc, faces: 'NSBH' }); B.solide(67, 2.6, z0 + 0.25, 2, H + HP - 2.6, 0.5);
  // Encadrement et vantaux ouverts vers l'intérieur
  B.pose(67, 0, z0, Math.PI);
  for (const s of [-1, 1]) { g.boite(s * 1.2, 0, 0.1, 0.4, 2.6, 0.2, C.pierreClaire); vantail(B, s * 0.93, 0.02, -1.05, 0.95, 2.45, 0.09, C.bleu, -s); }
  g.boite(0, 2.6, 0.1, 2.8, 0.45, 0.2, C.pierreClaire, { faces: 'EOSHB' }); E.zellige(B, -1.3, 1.3, 3.15, 0.03, 0.4, {});
  E.lanterne(B, 1.75, 2.5); for (const x of [-6.6, 6.4]) E.fenetre(B, x, 2.2, { l: 0.8, h: 1, allumee: x > 0 }); E.moucharabieh(B, -3.9, 2, { l: 1.5, h: 1.7, coul: C.bleu }); E.banc(B, 4.4, 0.27, 2.2);
  E.jarre(B, 2.4, 0, 0.4, 1.1); E.jarre(B, -2, 0, 0.35, 0.8, C.turquoise);
  B.fin();
  // Terrasse : anneau autour du patio (dalle, plafond, collisions), murets
  const dalle = (a, b, c, d) => { const cx = (a + b) / 2, cz = (c + d) / 2; g.boite(cx, H - 0.3, cz, b - a, 0.3, d - c, ton(C.boisClair, 0.55), { haut: mur, dessus: ton(C.sable, 0.98), faces: 'EOSNHB' }); B.solide(cx, H - 0.3, cz, b - a, 0.3, d - c); };
  dalle(x0 + 0.5, x1 - 0.5, z0 + 0.5, P.c); dalle(x0 + 0.5, x1 - 0.5, P.d, z1 - 0.5); dalle(x0 + 0.5, P.a, P.c, P.d); dalle(P.b, x1 - 0.5, P.c, P.d);
  for (const [a, b, c, d] of [[x0 + 0.5, x1 - 0.5, z0 + 0.5, P.c], [x0 + 0.5, x1 - 0.5, P.d, z1 - 0.5], [x0 + 0.5, P.a, P.c, P.d], [P.b, x1 - 0.5, P.c, P.d]]) E.carrelage(B, a, b, c, d, H + 0.012, 0xdba47a, 1.1, r);
  const garde = (cx, cz, lx, lz) => { B.bloc(cx, H, cz, lx, 0.75, lz, mur, { haut: C.blanc }); B.d.boite(cx, H + 0.75, cz, lx + 0.08, 0.07, lz + 0.08, C.tuile); };
  garde(66.9 + 0.75, P.c - 0.12, 7.6, 0.24); garde(66.9, P.d + 0.12, 9.2, 0.24); garde(P.a - 0.12, 58.9, 0.24, 7.4); garde(P.b + 0.12, 58.3, 0.24, 8.6);
  patioFamilial(B, P, H, r); bibliotheque(B, P, x1, z0, H, r); terrasseFamiliale(B, H, r);
  for (let i = 0; i < 19; i++) for (let j = 0; j < 14; j++) { const X = x0 + 0.5 + i, Z = z0 + 0.5 + j; if (X + 0.5 > P.a && X + 0.5 < P.b && Z + 0.5 > P.c && Z + 0.5 < P.d) continue; g.quad([X, 0.05, Z + 1], [X + 1, 0.05, Z + 1], [X + 1, 0.05, Z], [X, 0.05, Z], ton(0xbf8b67, 0.82 + ((i * 7 + j * 3) % 5) * 0.07)); }
  // Pièces closes au sud et à l'ouest, entrée au nord-ouest
  B.bloc((x0 + 0.5 + x1 - 0.5) / 2, 0, (P.d + 1.6 + z1 - 0.5) / 2, x1 - x0 - 1, H - 0.3, z1 - 0.5 - P.d - 1.6, bas, { haut: mur, faces: 'N' });
  B.bloc((x0 + 0.5 + P.a - 1.5) / 2, 0, 56.3, P.a - 1.5 - x0 - 0.5, H - 0.3, 14.8, bas, { haut: mur, faces: 'EN' });
  for (const x of [60.6, 65, 69.4]) { B.pose(x, 0, P.d + 1.6, Math.PI); E.porte(B, 0, r, { l: 1.2, h: 1.9, coul: C.vertPorte }); B.fin(); }
  B.fin();
}

function patioFamilial(B, P, H, r) {
  const g = B.g, cx = (P.a + P.b) / 2, cz = (P.c + P.d) / 2, l = P.b - P.a, p = P.d - P.c;
  // Terre cuite usée, et un tapis de zellige autour du bassin
  const plan = (a, b, c, d, y, k) => B.d.quad([a, y, d], [b, y, d], [b, y, c], [a, y, c], k);
  plan(P.a, P.b, P.c, P.d, 0.07, de(0xb98f68, 'pierre_lisse')); plan(cx - 2.6, cx + 3.2, P.c + 0.9, P.d - 1.6, 0.078, de(C.turquoise, 'zellige'));
  // Arcades du patio
  const cote = (x, z, L, a, n) => { B.pose(x, 0, z, a); const w = L / n; for (let i = 0; i < n; i++) { const X = -L / 2 + (i + 0.5) * w; B.pose(X, 0, 0); g.murArc({ l: w, h: H - 0.3, e: 0.36, retrait: [i === 0 ? .18 : 0, i === n-1 ? .18 : 0], ouv: w - 0.5, hn: 2.15, n: 6, coul: ton(C.chaux, 0.85), haut: C.blanc }); B.fin(); if (i) { B.d.cylindre(X - w / 2, 0, 0, 0.19, 2.1, 12, C.pierreClaire, 0.16, C.blanc); B.solide(X - w / 2, 0, 0, 0.4, H - 0.3, 0.36); } } E.zellige(B, -L / 2, L / 2, H - 0.62, 0.19, 0.3, {}); B.fin(); };
  cote(cx, P.d, l, Math.PI, 3); cote(P.b, cz, p, -Math.PI / 2, 3); cote(P.a, cz, p, Math.PI / 2, 3); cote(cx, P.c, l, 0, 3);
  // Les deux travées viennent mourir sur le même dé, sans jour ni peau superposée.
  for (const x of [P.a, P.b]) for (const z of [P.c, P.d]) {
    g.boite(x, 0, z, .36, H-.3, .36, ton(C.chaux,.85), { haut: C.blanc, arr: 0, faces: 'EOSNHB' });
    // Les deux jambages débordent de 7 cm du côté des ouvertures.
    B.solide(x+.035*Math.sign(cx-x),0,z+.035*Math.sign(cz-z),.43,H-.3,.43);
  }
  // Bassin et oranger
  bassinRond(B, 68.2, 57, 1.05, 0.5); B.rond(68.2, 0, 57, 1.05, 0.5);
  E.pot(B, 69.8, 0, 61, 0.52, 0.55); E.arbre(B, 69.8, 0.3, 61, 4.3, r, 'oranger'); B.solide(69.8, 0, 61, 1, 0.5, 1);
  for (let i = 0; i < 4; i++) E.jarre(B, 65 + i * 0.7, 0.07, 62, r.entre(0.6, 1), r.parmi([C.terre, C.turquoise, C.sable]));
  // Escalier le long du côté ouest
  B.pose(63.1, 0, 0); B.marches(0, 0, 62.2, H, 55.4, 1.3, C.pierreClaire); B.bloc(0, 0, 54.7, 1.3, H, 1.4, ton(C.chaux, 0.7), { haut: C.blanc }); B.fin();
}

function bibliotheque(B, P, x1, z0, H, r) {
  // Longue pièce à l'est, ouverte sur le patio : rayonnages, écritoire, tapis, lampe
  const X = x1 - 0.5;
  B.pose(X, 0, 55.6, -Math.PI / 2); livres(B, 0, 0.1, 6.4, 3.4, r); livres(B, -4.9, 0.1, 2.6, 3.4, r); B.solide(-1, 0, 0.2, 9.4, 3.5, 0.4); B.fin();
  B.pose(73.8, 0, z0 + 0.5); livres(B, 0.6, 0.1, 4, 3.4, r); B.solide(0.6, 0, 0.2, 4, 3.5, 0.4); B.fin();
  E.tapis(B, 73.6, 0.052, 55.8, 2.6, 5.2, C.grenat, C.safran); E.tapis(B, 73.4, 0.052, 51.2, 2.2, 2.4, C.bleu, C.sable);
  B.d.boite(74.6, 0, 57.4, 0.8, 0.42, 1.5, C.bois, { dessus: C.boisClair }); B.solide(74.6, 0, 57.4, 0.8, 0.42, 1.5);
  for (const [z, c, a] of [[57, C.blanc, 0.2], [57.6, C.sable, -0.3]]) { B.pose(74.6, 0.43, z, a); B.d.boite(0, 0, 0, 0.4, 0.05, 0.34, c); B.fin(); }
  B.d.cylindre(74.8, 0.42, 58, 0.05, 0.1, 6, C.indigo); B.d.poutre([74.8, 0.5, 58], [74.9, 0.72, 58.1], 0.02, C.blanc);
  lutrin(B, 72.6, 0.05, 55, 1.2); coussin(B, 73.8, 0.04, 57.3, C.safran); coussin(B, 73.4, 0.05, 50.6, C.turquoise); coussin(B, 74.2, 0.05, 51.6, C.grenat);
  B.d.poutre([73.4, 3, 55], [73.4, H - 0.3, 55], 0.03, C.fer); E.suspendue(B,73.4,3.04,55,.98,0xffc061);
}

function terrasseFamiliale(B, H, r) {
  B.pose(0, H, 0);
  E.treille(B, 73.9, 0, 65, 4.2, 3.6, 2.4, r, true); E.tapis(B, 73.9, 0.01, 65, 3, 2.4, C.grenat, C.safran); for (const [x, z, c] of [[72.8, 66.3, C.bleu], [74, 66.4, C.safran], [75.2, 66.3, C.terre]]) coussin(B, x, 0.03, z, c);
  B.d.boite(73.9, 0, 65, 0.9, 0.3, 0.9, C.boisClair, { dessus: C.laiton }); lutrin(B, 72.7, 0.03, 64.3, 0.4);
  E.linge(B, [58.2, 2.1, 63.6], [58.2, 2.1, 52], r, 6); for (const z of [63.6, 52]) B.d.boite(58.2, 0, z, 0.1, 2.2, 0.1, C.bois);
  for (let i = 0; i < 5; i++) E.jarre(B, 59 + i * 0.75, 0, 67, r.entre(0.6, 1), r.parmi([C.terre, C.turquoise, C.brique]));
  // Chambre haute, coupole blanche au sud-ouest
  B.bloc(60.2, 0, 51.4, 4.2, 2.9, 4, ton(C.chaux, 0.75), { haut: C.blanc }); B.g.coupole(60.2, 2.9, 51.4, 1.75, 1.5, 12, 4, C.chaux, C.blanc);
  B.pose(62.3, 0, 51.4, Math.PI / 2); E.porte(B, 0, r, { l: 1.1, h: 1.7, coul: C.bleu }); E.lanterne(B, 1.2, 1.8, 0.3); B.fin();
  for (let i = 0; i < 4; i++) { const x = 66 + i * 2.6; B.d.boite(x, 0, 49.4, 0.8, 0.35, 0.5, C.terre); E.feuillage(B, x, 0.55, 49.4, 0.42, r, 1, i % 2 ? 0xac5d70 : C.feuille); }
  B.fin();
}

/** Bâtiment à cour : façade vers +z, corridor central, galeries à deux niveaux. Sert à la madrasa et au funduq. */
function corpsACour(B, { l, p, h, d, dFront, mur, porteL = 3, porteH = 3.6, travees = 4, cote = 3, niveaux = 2, garde, iwan = 0 }) {
  const g = B.g, bas = ton(mur, 0.66), haut = ton(mur, 1.05), a = l / 2, b = p / 2, opt = { haut, dessus: ton(C.sable, 0.92) };
  const zc0 = -b + d, zc1 = b - dFront, lc = l - 2 * d, pc = zc1 - zc0, zm = (zc0 + zc1) / 2;
  for (const s of [-1, 1]) { B.bloc(s * (a - d / 2), 0, 0, d, h, p, bas, opt); const w = a - d - porteL / 2; B.bloc(s * (porteL / 2 + w / 2), 0, b - dFront / 2, w, h, dFront, bas, opt); }
  B.bloc(0, porteH + 1.4, b - dFront / 2, porteL, h - porteH - 1.4, dFront, mur, { ...opt, faces: 'NSHB' });
  if (iwan) { for (const s of [-1, 1]) { const w = (lc - iwan) / 2; B.bloc(s * (iwan / 2 + w / 2), 0, -b + d / 2, w, h, d, bas, opt); } B.bloc(0, 0, -b + 0.3, iwan, h, 0.6, bas, opt); B.bloc(0, 5, -b + d / 2, iwan, h - 5, d, mur, { ...opt, faces: 'SHB' }); } else B.bloc(0, 0, -b + d / 2, lc, h, d, bas, opt);
  for (const [cx, cz, L, ang] of [[0, b, l, 0], [0, -b, l, Math.PI], [a, 0, p, Math.PI / 2], [-a, 0, p, -Math.PI / 2]]) { B.pose(cx, h, cz, ang); E.merlons(B, -L / 2, L / 2, 0, -0.2, 0.36, haut, { l: 0.65, h: 0.5, vide: 0.5, solides: true }); B.fin(); }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const u = lc / 8, v = pc / 8, x = -lc / 2 + i * u, z = zc0 + j * v, k = ton((i + j) % 2 ? 0xe2c194 : 0xcf9f72, 0.9 + ((i * 5 + j * 3) % 4) * 0.05); g.quad([x, 0.07, z + v], [x + u, 0.07, z + v], [x + u, 0.07, z], [x, 0.07, z], k); }
  // Galeries
  const G = 1.9, H1 = 3.7;
  const rang = (x, z, L, ang, n, saut = -1) => {
    B.pose(x, 0, z, ang); const w = L / n;
    for (let i = 0; i < n; i++) {
      const X = -L / 2 + (i + 0.5) * w;
      B.pose(X, 0, G); g.murArc({ l: w, h: H1, e: 0.34, ouv: w - 0.55, hn: 2, n: 6, coul: ton(mur, 0.8), haut }); B.fin();
      if (i) { B.d.cylindre(X - w / 2, 0, G + 0.12, 0.2, 2, 6, C.pierreClaire); } B.solide(X - w / 2, 0, G, 0.5, H1, 0.4); B.solide(X + w / 2, 0, G, 0.5, H1, 0.4);
      if (i !== saut) { B.pose(X, 0, 0.02); E.porte(B, 0, null, { l: 1.1, h: 1.75, coul: garde, cadre: C.pierreClaire }); B.fin(); }
      if (niveaux > 1) {
        B.d.boite(X - w / 2, H1 + 0.2, G, 0.16, h - H1 - 0.3, 0.16, C.bois, { faces: 'EOSN' }); B.d.boite(X, H1 + 1.1, G, w, 0.09, 0.12, C.boisClair, { faces: 'SNHB' });
        for (let k = 1; k < 7; k++) B.d.boite(X - w / 2 + (k / 7) * w, H1 + 0.2, G, 0.05, 0.9, 0.05, C.bois, { faces: 'EOSN' });
        E.fenetre(B, X, H1 + 1, { l: 0.8, h: 1.2, coul: garde, allumee: i % 2 === 0 });
      }
    }
    B.bloc(0, H1, G / 2 + 0.1, L, 0.22, G + 0.3, ton(C.boisClair, 0.6), { faces: 'SHB' });
    if (niveaux > 1) {
      // Même pente et même tuile de dessus, avec le chant et le soffite joints.
      const avant = G+.5, a = L/2, z = h-.35, t = h+.25;
      const bois = C.boisSombre, terre = ton(C.tuile,.8);
      g.quad([-a,z,avant],[a,z,avant],[a,t,0],[-a,t,0],terre,terre,C.tuile,C.tuile);
      g.quad([a,z-.08,avant],[-a,z-.08,avant],[-a,t-.08,0],[a,t-.08,0],bois);
      g.quad([-a,z-.08,avant],[a,z-.08,avant],[a,z,avant],[-a,z,avant],terre);
      g.quad([a,t-.08,0],[-a,t-.08,0],[-a,t,0],[a,t,0],bois);
      for(const s of [-1,1]) {
        const x=s*a;
        g.quad(...(s>0?[[x,z-.08,avant],[x,t-.08,0],[x,t,0],[x,z,avant]]:
                      [[x,z,avant],[x,t,0],[x,t-.08,0],[x,z-.08,avant]]),terre);
      }
    }
    B.fin();
  };
  rang(-lc / 2, zm, pc, Math.PI / 2, cote); rang(lc / 2, zm, pc, -Math.PI / 2, cote);
  if (!iwan) rang(0, zc0, lc - 2 * G, 0, travees);
  return { zc0, zc1, lc, pc, zm };
}

export function madrasa(B, sol, r) {
  const [x0, x1, z0, z1] = EMPRISES.madrasa, l = z1 - z0, p = x1 - x0, h = 7.8;
  B.ici(66, -14).pose((x0 + x1) / 2, sol, (z0 + z1) / 2, -Math.PI / 2);
  const g = B.g; // après ici() : la couche dépend du quartier
  const c = corpsACour(B, { l, p, h, d: 3.6, dFront: 4, mur: C.chaux, cote: 4, garde: C.vertPorte, iwan: 5.4 });
  // Portail de pierre et de zellige sur la place
  B.pose(0, 0, p / 2);
  B.pose(0, 0, 0.2); g.murArc({ l: 5.2, h: 6.9, e: 0.4, ouv: 3, hn: 2.6, coul: ton(C.pierreClaire, 0.8), haut: C.pierreClaire, cotes: true }); B.fin();
  for (const s of [-1,1]) B.solide(s*2.05,0,.2,1.1,6.9,.40);
  E.zellige(B, -2.5, 2.5, 5, 0.42, 0.55, { tons: [C.vertPorte, C.bleu, C.safran] }); E.zellige(B, -2.5, 2.5, 5.7, 0.42, 0.8, { fond: C.chaux, tons: [C.turquoise, C.grenat] });
  toitTuiles(B, 0, 7, 0.5, 5.4, 1.4, 0.8);
  for (const s of [-1, 1]) { E.lanterne(B, s * 2.1, 2.7, 0.75); E.banc(B, s * 4.4, 0.3, 2.6); E.fenetre(B, s * 4.3, 4.6, { l: 0.9, h: 1.3, coul: C.vertPorte, allumee: true }); E.fenetre(B, s * 7, 4.6, { l: 0.9, h: 1.3, coul: C.vertPorte }); }
  B.fin();
  // Iwan d'étude : tapis, livres, lutrins ; bassin au milieu de la cour
  const zi = -p / 2 + 0.6;
  E.tapis(B, 0, 0.085, zi + 1.5, 5, 2.8, C.grenat, C.safran); B.pose(0, 0, zi); livres(B, -1.7, 0.1, 1.8, 3, r); livres(B, 1.7, 0.1, 1.8, 3, r); for (let j = 0; j < 4; j++) E.zellige(B, -0.75, 0.75, 0.3 + j * 0.36, 0.02, 0.36, {}); B.solide(0, 0, 0.2, 5.4, 3, 0.4); B.fin();
  B.pose(0, 0, c.zc0 + 0.05); g.murArc({ l: 5.6, h: 6.6, e: 0.3, ouv: 4.6, hn: 2.6, coul: C.chaux, haut: C.blanc, cotes: true }); E.zellige(B, -2.7, 2.7, 5.7, 0.17, 0.5, {}); B.fin();
  for (const [x, z] of [[-1.4, c.zc0 + 1.8], [0.2, c.zc0 + 2.1], [1.6, c.zc0 + 1.6]]) { E.tapis(B, x, 0.08, z, 1, 1.3, r.parmi(E.COULEURS_TISSUS), C.sable); lutrin(B, x, 0.1, z - 0.3); }
  g.tour(0, 0, c.zc1 - 3.2, [[1.2, 0, C.pierre], [1.2, 0.5, C.blanc], [0.95, 0.5, C.blanc], [0.95, 0.38, C.eau], [0, 0.38, C.eau]], 24, C.pierre); B.rond(0, 0, c.zc1 - 3.2, 1.2, 0.5);
  B.fin();
}

export function funduq(B, sol, r) {
  const [x0, x1, z0, z1] = EMPRISES.funduq, l = z1 - z0, p = x1 - x0, h = 7.4;
  B.ici(69, 16).pose((x0 + x1) / 2, sol, (z0 + z1) / 2, -Math.PI / 2);
  const c = corpsACour(B, { l, p, h, d: 4, dFront: 5, mur: 0xe6c08a, porteL: 3.4, porteH: 3.6, travees: 3, cote: 4, garde: C.bleu });
  B.pose(0, 0, p / 2); B.pose(0, 0, 0.15); B.g.murArc({ l: 5.4, h: 6, e: 0.3, ouv: 3.4, hn: 2.6, coul: ton(C.brique, 0.8), haut: C.brique, cotes: true }); B.fin();
  for (const s of [-1,1]) B.solide(s*2.2,0,.15,1,6,.30);
  for (const s of [-1, 1]) { E.lanterne(B, s * 2.3, 2.7, 0.6); E.fenetre(B, s * 5, 4.4, { l: 0.9, h: 1.2 }); E.fenetre(B, s * 8, 4.4, { l: 0.9, h: 1.2, allumee: true }); for (let i = 0; i < 3; i++) E.jarre(B, s * (3.6 + i * 0.7), 0, 0.4, r.entre(0.8, 1.2), r.parmi([C.terre, C.sable, C.brique])); }
  E.auvent(B, -7, 3.1, 3.4, 1.3, C.bleu, C.blanc, r); E.auvent(B, 7.4, 3.1, 3.4, 1.3, C.grenat, C.blanc, r); B.fin();
  // Ballots, amphores et charrette dans la cour
  for (let i = 0; i < 10; i++) { const x = -c.lc / 2 + 3 + (i % 5) * 0.9, z = c.zc0 + 3.2 + Math.floor(i / 5) * 0.9, k = r.parmi(E.COULEURS_TISSUS); B.pose(x, 0, z, r.entre(-0.3, 0.3)); balle(B,k,i); B.fin(); }
  B.solide(-c.lc / 2 + 4.8, 0, c.zc0 + 3.6, 4.4, 0.62, 1.6);
  E.charrette(B, c.lc / 2 - 3.4, c.zc1 - 3.5, 2.4, r); for (let i = 0; i < 6; i++) E.sac(B, c.lc / 2 - 2.6 - (i % 3) * 0.7, 0.05, c.zc0 + 3 + Math.floor(i / 3) * 0.8, 1.25, r.parmi([C.paille, C.safran, C.terre]));
  puisage(B,0,c.zm-1);
  B.fin();
}

/** Apothicaire : boutique ouverte sur la place, façade vers +z. */
export function boutique(B, sol, r) {
  const [x0, x1, z0, z1] = EMPRISES.boutique, l = x1 - x0, p = z1 - z0, a = l / 2, h = 6.4, mur = 0xf1e2c6;
  B.ici((x0 + x1) / 2, (z0 + z1) / 2).pose((x0 + x1) / 2, sol, (z0 + z1) / 2);
  const g = B.g;
  for (const s of [-1, 1]) B.bloc(s * (a - 0.25), 0, 0, 0.5, h, p, ton(mur, 0.66), { haut: mur });
  B.bloc(0, 0, -p / 2 + 0.25, l - 1, h, 0.5, ton(mur, 0.6), { haut: mur });
  B.pose(0, 0, p / 2 - 0.25); g.murArc({ l: l - 1, h, e: 0.5, ouv: 4.6, hn: 2, coul: ton(mur, 0.75), haut: C.blanc, brise: 0.75 }); for (const s of [-1, 1]) B.solide(s * (2.3 + (l - 5.6) / 4), 0, 0, (l - 5.6) / 2, h, 0.5); B.solide(0, 4, 0, 4.6, h - 4, 0.5);
  E.zellige(B, -3.6, 3.6, 4.6, 0.27, 0.6, {}); E.lanterne(B, -3.2, 2.6, 0.7); E.lanterne(B, 3.2, 2.6, 0.7); E.merlons(B, -a, a, h, 0, 0.4, C.blanc, { l: 0.6, h: 0.4, vide: 0.45 }); B.fin();
  B.bloc(0, 4, -0.2, l - 1, 0.3, p - 0.6, ton(C.boisClair, 0.5), { dessus: ton(C.sable, 0.9), faces: 'BH' });
  for (let i = 0; i < 7; i++) B.d.boite(0, 3.85, -p / 2 + 1 + i * 1.15, l - 1, 0.15, 0.15, C.boisSombre, { faces: 'SNB' });
  // Bocaux, comptoir, herbes suspendues, balance
  for (const [cx, cz, ang, L] of [[0, -p / 2 + 0.5, 0, 7], [-a + 0.5, -0.4, Math.PI / 2, 6.4], [a - 0.5, -0.4, -Math.PI / 2, 6.4]]) {
    B.pose(cx, 0, cz, ang); B.solide(0, 0, 0.2, L, 3.2, 0.4);
    for (const y of [0.5, 1.15, 1.8, 2.45]) { B.d.boite(0, y, 0.2, L, 0.06, 0.4, C.bois, { faces: 'SHB' }); for (let k = 0; k < L / 0.42 - 1; k++) { const t = r.parmi([C.turquoise, C.bleu, C.blanc, C.terre, C.safran, 0x9fc4c4]); B.d.tour(-L / 2 + 0.3 + k * 0.42, y + 0.06, 0.2, [[0.1, 0, ton(t, 0.7)], [0.15, 0.2, t], [0.08, 0.36, ton(t, 1.1)], [0.11, 0.42, C.bois], [0, 0.44, C.bois]], 16, t); } }
    B.fin();
  }
  B.bloc(0, 0, -1.6, 4.4, 0.95, 0.8, C.bois, { haut: C.boisClair, dessus: C.boisClair }); B.pose(0, 0.95, -1.6);
  for (let i = 0; i < 4; i++) E.sac(B, -1.7 + i * 0.6, -0.1, 0, 0.6, POUDRE[i]); B.d.poutre([1.4, 0, 0], [1.4, 0.7, 0], 0.04, C.laiton); B.d.poutre([1.05, 0.66, 0], [1.75, 0.66, 0], 0.03, C.laiton); for (const s of [-1, 1]) B.d.cylindre(1.4 + s * 0.35, 0.2, 0, 0.13, 0.03, 7, C.laiton); B.fin();
  for (let i = 0; i < 9; i++) E.feuillage(B, -3 + i * 0.75, 3.45, 0.6 + (i % 2) * 0.8, 0.28, r, 1.5); E.tapis(B, 0, 0.02, 1.2, 3.6, 2.4, C.bleu, C.safran);
  B.fin();
}
const POUDRE = [0xcea26f, 0xac695d, 0x798347, 0xdcc177];
