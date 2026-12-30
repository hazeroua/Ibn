// Grande mosquée de la Zitouna (état médiéval : minaret carré sobre, coupole côtelée) et sa place.
// Emprise [-46.5, 14] × [-30.5, 22.5]. On y entre par la place (deux portes) : cour, galerie, salle.
// Salle : mosquee_salle.js ; ce qui la garnit : mosquee_mobilier.js ; mesures : mosquee_plan.js.
import { C, ton } from './outils.js';
import * as E from './elements.js';
import { coupoleCotelee } from './murs.js';
import { salle } from './mosquee_salle.js';
import { mobilier } from './mosquee_mobilier.js';
import { ouvrirAtelier } from './mosquee_atelier.js';
import { parasol } from './toiles.js';
import { COUR, SALLE } from './mosquee_plan.js';
import { cour, porteOuverte } from './mosquee_cour.js';

const PIERRE = 0xd9b98a, PIED = 0x9c7c55, CLAIR = 0xefd9b0;

export function zitouna(B, sol, r) {
  B.enMatiere('pierre_lisse');
  B.ici(-16, -4).pose(0, sol, 0);
  const g = B.g, x0 = -46, x1 = 9.4, z0 = -30, z1 = 22, zc = -2, h = 7.6, cx = -18.3;
  const A = ouvrirAtelier(B, { x0: SALLE.x0, x1: SALLE.x1, tranches: 5, suie: true, zone: { x0: SALLE.x0, x1: SALLE.x1, z0: COUR.z0, z1: SALLE.z1 } }); salle(B, A); mobilier(B, A);
  coupole(B, cx, h, zc + 3.2, 3.1); coupole(B, cx, h + 1.4, z1 - 3.6, 2.6);
  // Murs de la cour
  const mur = (x, z, L, a, H = 6.4) => { B.pose(x, 0, z, a); B.bloc(0, 0, 0, L, H, 0.8, PIED, { haut: CLAIR }); E.merlons(B, -L / 2, L / 2, H, 0, 0.6, CLAIR, { l: 0.7, h: 0.55, vide: 0.55 }); B.fin(); };
  mur((x0 + x1) / 2, z0 + 0.4, x1 - x0, Math.PI); mur(x0 + 0.4, (z0 + zc) / 2, zc - z0, -Math.PI / 2);
  cour(B);
  facadePlace(B, x1, z0, z1, h);
  minaret(B, x0 + 4.4, z0 + 4.4);
  // Lanternes de la rue des libraires, au dos du mur de prière
  for (let i = 0; i < 6; i++) B.chez(x0 + 5.6 + i * 9, z1, () => { B.pose(x0 + 5.6 + i * 9, 0, z1); E.lanterne(B, 0, 2.7); B.fin(); });
  for (let i = 0; i < 3; i++) { B.pose(x0, 0, 3 + i * 7, -Math.PI / 2); baie(B, 0, 4.2); B.fin(); }
  // Échoppes adossées au mur nord : libraires et notaires
  for (let i = 0; i < 6; i++) { B.pose(-32 + i * 6.4, 0, z0, Math.PI); E.auvent(B, 0, 3, 2.6, 0.9, i % 2 ? C.vertPorte : C.grenat, C.blanc, r); B.d.quad([-1.1, 0.7, 0.03], [1.1, 0.7, 0.03], [1.1, 2.5, 0.03], [-1.1, 2.5, 0.03], C.ombre); E.caisse(B, 0, 0, 0.3, 2.3, 0.72, 0.5, C.bois); for (let k = 0; k < 5; k++) B.d.boite(-0.8 + k * 0.4, 0.72, 0.3, 0.3, 0.08 + (k % 3) * 0.07, 0.36, [C.grenat, C.vertPorte, C.terre, C.indigo, C.safran][k], { dessus: C.blanc }); B.fin(); }
  B.fin().enMatiere('chaux');
}

/** Baie de la salle : claustra de plâtre dans son embrasure, appui de pierre. */
function baie(B, x, y) {
  E.fenetre(B, x, y, { l: 0.9, h: 1.75, coul: C.blanc, genre: 'claustra' }); B.d.boite(x, y - 0.2, 0.1, 1.4, 0.14, 0.2, C.blanc, { faces: 'EOSHB', arr: 0.02 });
}
/** Baie haute : fond sombre qui s'éclaircit vers l'appui et, de près, un treillis de bois. */
function ajour(B, l, h) {
  B.d.quad([-l / 2, 0, 0.02], [l / 2, 0, 0.02], [l / 2, h, 0.02], [-l / 2, h, 0.02], ton(C.ombre, 1.5), ton(C.ombre, 1.5), C.ombre, C.ombre);
  B.f.seul((m) => { for (let i = 1; i < 4; i++) m.poutre([l * (i / 4 - 0.5), 0, 0.055], [l * (i / 4 - 0.5), h, 0.055], 0.05, C.boisSombre); for (let j = 1; j < h / 0.36; j++) m.poutre([-l / 2, j * 0.36, 0.075], [l / 2, j * 0.36, 0.075], 0.045, C.bois); });
}

/** Coupole côtelée sur tambour à arcatures. */
function coupole(B, x, y, z, R) {
  const g = B.g;
  B.pose(x, y, z);
  g.boite(0, 0, 0, R * 2.3, 1.6, R * 2.3, PIERRE, { haut: CLAIR });
  g.cylindre(0, 1.6, 0, R * 1.02, 1.5, 16, ton(C.chaux, 0.85), R * 1.02, C.blanc);
  for (let i = 0; i < 8; i++) { B.pose(0, 1.7, 0, i * Math.PI / 4); B.pose(0, 0, R * 1.03 - 0.02); ajour(B, 0.5, 1.05); B.fin(); B.fin(); }
  coupoleCotelee(g, 3.1, R, R * 1.05);
  B.d.tour(0, 3 + R * 1.05, 0, [[0.06, 0], [0.24, 0.35], [0.08, 0.6], [0.16, 0.8], [0, 1.3]], 6, C.laiton);
  B.solide(0, 0, 0, R * 2, 5, R * 2).ajoure(0.55); // les baies du tambour
  B.fin();
}

/** Façade sur la place : galerie surélevée à colonnes antiques, trois portes, degrés. */
function facadePlace(B, x, z0, z1, h) {
  const L = z1 - z0, g = B.g;
  B.pose(x, 0, (z0 + z1) / 2, Math.PI / 2);
  // Mur du fond (devant la cour) puis soubassement et marches
  for (const [a, b] of [[1.92, 9.62], [13.46, 26]]) B.bloc((a + b) / 2, 0, -0.4, b - a, h, 0.8, PIED, { haut: CLAIR });
  for (const X of [0, 11.54]) porteOuverte(B, X, h); E.merlons(B, -L / 2, L / 2, h, -0.3, 0.5, CLAIR, { l: 0.7, h: 0.7, vide: 0.55 });
  for (let i = 0; i < 3; i++) { const p = 4.4 - i * 0.45; g.boite(0, i * 0.24, p / 2, L - i * 0.6, 0.24, p, ton(C.pierre, 0.84), { haut: C.pierreClaire, faces: 'EOSH' }); B.solide(0, i * 0.24, p / 2, L - i * 0.6, 0.24, p); }
  const y = 0.72, n = 13, w = (L - 2) / n;
  B.pose(0, y, 0);
  for (let i = 0; i < n; i++) {
    const X = -L / 2 + 1 + (i + 0.5) * w, milieu = i === 6;
    B.chez(X, 3.1, () => {
    B.pose(X, 0, 3.1);
    B.g.murArc({ l: w, h: 5.2 + (milieu ? 1.2 : 0), e: 0.5, ouv: w - 0.7, hn: 2.8, n: 8, coul: ton(C.chaux, 0.82), haut: C.blanc, cotes: milieu });
    E.bandeau(B.d, { hn: 2.8, R: (w - 0.7) / 2, S: (w - 0.7) / 2 + 0.34, z: 0.25, ep: 0.06, blocs: 9, coul: k => (k % 2 ? ton(C.brique, 0.95) : C.chaux) });
    B.fin();
    B.d.cylindre(X + w / 2, 0.25, 3.1, 0.27, 2.25, 14, 0xd8c3a5, 0.23, 0xf0e2c8); B.d.boite(X + w / 2, 0, 3.1, 0.7, 0.25, 0.7, C.pierreClaire); B.d.tronc(X + w / 2, 2.5, 3.1, 0.46, 0.34, 0.46, 1.7, C.pierreClaire, C.blanc);
    B.solide(X + w / 2, 0, 3.1, 0.55, 5.2, 0.55);
    if (i === 6 || i === 9) { /* porte ouverte, voir mosquee_cour.js */ } else if (i % 3 === 0) { B.pose(X, 0, 0.02); portail(B, milieu ? 1.25 : 1); B.fin(); } else { B.pose(X, 0, 0); baie(B, 0, 2.2); B.fin(); }
    if (i % 2) E.lanterne(B, X, 3.7, 2.2);
    });
  }
  B.solide(-L / 2 + 1, 0, 3.1, 0.55, 5.2, 0.55);
  g.boite(0, 5.2, 1.6, L - 2, 0.35, 3.6, C.boisSombre, { dessus: ton(C.tuile, 0.95), haut: C.tuile, faces: 'EOSHB' }); B.solide(0, 5.2, 1.6, L - 2, 0.35, 3.6);
  E.merlons(B, -L / 2 + 1, L / 2 - 1, 5.55, 3.1, 0.35, C.blanc, { l: 0.55, h: 0.35, vide: 0.45 });
  B.fin().fin();
}
function portail(B, e) {
  B.pose(0, 0, 0, 0, 0, 0, e);
  E.zellige(B, -1.45, 1.45, 3.3, 0.04, 0.42, {});
  for (const s of [-1, 1]) for (let j = 0; j < 7; j++) B.d.boite(s * 1.25, j * 0.47, 0.09, 0.4, 0.47, 0.18, j % 2 ? ton(C.brique, 0.95) : C.chaux, { faces: 'EOS' });
  E.porte(B, 0, null, { l: 1.7, h: 2.1, coul: 0x684e38, cadre: C.blanc });
  B.fin();
}

/** Minaret de type ancien : fût carré de pierre, bandeaux, second corps, lanternon. */
function minaret(B, x, z) {
  const g = B.g;
  B.pose(x, 0, z);
  const H = 27; g.boite(0, 0, 0, 8, H, 8, PIED, { haut: PIERRE, dessus: C.pierre }); B.solide(0, 0, 0, 8, H, 8);
  B.pose(0, H - 22, 0); g.boite(0, 22, 0, 4.6, 6, 4.6, PIERRE, { haut: CLAIR }); g.boite(0, 27.7, 0, 5, 0.6, 5, CLAIR);
  g.coupole(0, 28.3, 0, 2, 2.1, 12, 4, ton(C.chaux, 0.9), C.blanc);
  B.d.poutre([0, 30.2, 0], [0, 33.4, 0], 0.09, C.laiton); for (const [y, e] of [[31, 0.7], [31.8, 0.5], [32.4, 0.34]]) B.d.tour(0, y, 0, [[0, -e / 2], [e / 2, 0], [0, e / 2]], 8, C.laiton); B.fin();
  for (let i = 0; i < 4; i++) {
    B.pose(0, 0, 0, i * Math.PI / 2); B.pose(0, 0, 4);
    for (const y of [6.4, 13, 19.4, 24]) g.boite(0, y, 0.08, 8.3, 0.3, 0.2, CLAIR, { faces: 'EOSHB' });
    for (let j = 0; j < H; j++) { const u = j % 2 ? 0.55 : 0.9; for (const s of [-1, 1]) B.d.quad([s * 4 - (s > 0 ? u : 0), j, 0.012], [s * 4 + (s > 0 ? 0 : u), j, 0.012], [s * 4 + (s > 0 ? 0 : u), j + 0.92, 0.012], [s * 4 - (s > 0 ? u : 0), j + 0.92, 0.012], ton(PIERRE, 0.85 + (j % 3) * 0.1)); }
    for (const y of [8.4, 14.8, 20.4]) for (const q of [-1.1, 1.1]) { B.pose(q, y, 0); B.g.murArc({ l: 1.7, h: 3, e: 0.16, ouv: 1, hn: 1.7, n: 6, coul: CLAIR, haut: C.chaux, cotes: true }); ajour(B, 1, 2.25); B.fin(); }
    E.zellige(B, -3.9, 3.9, 25, 0.03, 0.8, { fond: C.sable, tons: [C.turquoise, C.terre] });
    E.merlons(B, -4, 4, H, -0.3, 0.5, CLAIR, { l: 0.8, h: 0.8, vide: 0.5 });
    B.fin();
    B.pose(0, H, 2.3); B.g.murArc({ l: 2.4, h: 4.6, e: 0.16, ouv: 1.4, hn: 2.6, coul: C.chaux, haut: C.blanc, cotes: true }); ajour(B, 1.4, 3.4); E.merlons(B, -2.4, 2.4, 6.3, -0.3, 0.35, C.blanc, { l: 0.5, h: 0.5, vide: 0.4 }); B.fin();
    B.fin();
  }
  B.fin();
}

/** Place de la Zitouna : fontaine, oliviers, marchands, estrade du conteur. */
export function place(B, sol, r) {
  B.ici(34, -4).pose(0, sol, 0);
  const g = B.g;
  // Fontaine octogonale couverte
  B.pose(30, 0, -14);
  g.tour(0, 0, 0, [[2.5, 0, ton(C.pierre, 0.8)], [2.5, 0.65, C.pierreClaire], [2.1, 0.65, C.pierreClaire], [2.1, 0.4, C.eau], [0, 0.4, C.eau]], 72, C.pierre);
  B.d.tour(0, 0, 0, [[0.35, 0.3, C.pierre], [0.22, 1.2, C.pierreClaire], [0.95, 1.5, C.blanc], [0.85, 1.42, C.eau], [0, 1.46, C.eau]], 40, C.pierre);
  B.rond(0, 0, 0, 2.5, 0.7); B.rond(0, 0, 0, 0.6, 1.6); B.fin();
  // Oliviers et bancs ronds
  for (const [x, z] of [[20.5, 14], [47, 15.5], [44, -13]]) {
    g.tour(x, 0, z, [[1.5, 0, ton(C.chaux, 0.7)], [1.5, 0.5, C.chaux], [1.05, 0.5, C.chaux], [1.05, 0.42, C.bois], [0, 0.42, C.bois]], 10, C.chaux);
    B.rond(x, 0, z, 1.5, 0.5); B.rond(x, 0, z, 0.35, 3); olivier(B, x, 0.4, z, 1.5, r);
  }
  // Estrade basse et tapis du conteur
  B.bloc(38, 0, 11.6, 5, 0.3, 3, ton(C.boisClair, 0.7), { haut: C.boisClair, dessus: C.boisClair }); E.tapis(B, 38, 0.3, 11.6, 4.2, 2.3, C.grenat, C.safran, 0);
  for (const s of [-1, 1]) B.d.poutre([38 + s * 2.7, 0, 13.4], [38 + s * 2.7, 3.7, 13.4], 0.12, C.bois); E.voile(B, [35.3, 3.6, 13.4], [40.7, 3.6, 13.4], 2.6, 0xa3906e);
  for (const [x, z] of [[34, 8.2], [35.4, 6.6], [40.6, 6.7], [42.3, 8.6]]) E.tapis(B, x, 0.05, z, 1, 1.4, r.parmi(E.COULEURS_TISSUS), r.parmi(E.COULEURS_TISSUS), r() * 3);
  // Marchands en plein air : parasols, paniers
  for (const [x, z, c, k] of [[23, -22, 0x74574a, 0], [30, -23.4, 0x5d6769, 1], [49.5, -5, 0xa3906e, 2], [24, 4, 0x6b736a, 3], [48.8, 6.6, 0x93785f, 4]]) {
    E.tapis(B, x, 0.05, z, 2.6, 2, r.parmi(E.COULEURS_TISSUS), C.sable, k * 0.3); B.d.poutre([x, 0, z], [x, 3, z], 0.09, C.boisClair);
    parasol(B, x, z, c);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + k, X = x + Math.cos(a) * 0.95, Z = z + Math.sin(a) * 0.7; if ((i + k) % 3) E.panier(B, X, 0, Z, 0.32, 0.32, C.paille, r.parmi([0xce8e6f, C.olive, C.safran, C.grenat, 0xdcc677, 0x7b924f])); else E.jarre(B, X, 0, Z, 0.7, r.parmi([C.terre, C.turquoise, C.sable])); }
    B.solide(x, 0, z, 0.3, 2.6, 0.3);
  }
  // Piquets d'attache des chevaux, abreuvoir et foin
  for (const x of [43.5, 46, 48.5]) B.d.poutre([x, 0, -26.4], [x, 1.25, -26.4], 0.14, C.boisSombre); B.d.poutre([43.3, 1.1, -26.4], [48.7, 1.1, -26.4], 0.1, C.bois); B.solide(46, 0, -26.4, 5.4, 1.2, 0.2);
  g.boite(51, 0, -26, 2.2, 0.6, 0.9, C.pierre, { dessus: C.eau }); B.solide(51, 0, -26, 2.2, 0.6, 0.9);
  E.charrette(B, 18.6, -14, 0.5, r); E.charrette(B, 51.4, 18.6, 2.6, r);
  B.fin();
}

/** Olivier du socle. Consomme autant de tirages qu’avant, pour ne pas changer la ville. */
export function olivier(B, x, y, z, e, r) {
  B.planter('olivier', x, y, z, e * 0.72, r() * 6); r.passer(27);
}
