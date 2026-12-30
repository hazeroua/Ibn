// Kasbah : cour basse, rampe cavalière, terre-plein de 5 m, donjon et palais aux tuiles vertes, à l'ouest de la ville.
import { C, ton } from './outils.js';
import { OCRE, peauDeRempart, tour } from './enceinte.js';
import { merlons, zellige, arbre, lanterne, palmier, caisse, moucharabieh, jarre } from './elements.js';

const PIED = 0x866748, CLAIR = 0xd8ac74;
const X0 = -167, X1 = -95, Z0 = -61, Z1 = 21, XT = -122, PH = 5, ZP = -8;

function mur(B, L, h, sansDos = false) {
  B.bloc(0, 0, 0, L, h, 1.8, PIED, { haut: CLAIR, dessus: C.pierre, faces: sansDos ? 'EOSH' : 'EOSNH' });
  merlons(B, -L / 2, L / 2, h, 0.6, 0.55, CLAIR, { l: 0.9, h: 0.85, vide: 0.75 });
  peauDeRempart(B, L, 0.4, h, 0.9, L + h);
  for (let x = -L / 2 + 3.4; x < L / 2 - 2; x += 6.8) { B.g.boite(x, h - 4.1, 0.88, 0.62, 1.9, 0.12, ton(C.pierre, 0.95), { faces: 'EOSHB', arr: 0.03 }); B.d.quad([x - 0.09, h - 3.8, 0.95], [x + 0.09, h - 3.8, 0.95], [x + 0.09, h - 2.5, 0.95], [x - 0.09, h - 2.5, 0.95], C.ombre); }
  B.g.boite(0, h - 0.5, 0.9, L, 0.2, 0.16, CLAIR, { faces: 'SHB' });
}

/** Toit de tuiles vertes à quatre pans, avec rangs marqués. */
export function toitTuiles(B, x, y, z, l, p, h, coul = C.tuile) {
  const n = 4, g = B.g;
  g.boite(x, y - 0.2, z, l + 0.5, 0.2, p + 0.5, C.boisSombre, { faces: 'EOSNB' });
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, f = t => [(l / 2 + 0.35) * (1 - t), (p / 2 + 0.35) * (1 - t)], [u0, v0] = f(a), [u1, v1] = f(b), d = i ? 0.1 : 0;
    const q = [[-u0, v0], [u0, v0], [u0, -v0], [-u0, -v0]], s = [[-u1, v1], [u1, v1], [u1, -v1], [-u1, -v1]];
    for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; g.quad([x + q[k][0], y + a * h - d, z + q[k][1]], [x + q[m][0], y + a * h - d, z + q[m][1]], [x + s[m][0], y + b * h, z + s[m][1]], [x + s[k][0], y + b * h, z + s[k][1]], ton(coul, 0.72 + i * 0.09), ton(coul, 0.72 + i * 0.09), ton(coul, 1.1), ton(coul, 1.1)); }
  }
}

export function kasbah(B, sol, r) {
  B.ici(-140, -20).pose(0, sol, 0);
  const g = B.g;
  // Terre-plein et son mur de soutènement
  g.boite((X0 + XT) / 2, 0, (Z0 + Z1) / 2, XT - X0, PH, Z1 - Z0, PIED, { haut: CLAIR, dessus: ton(C.sable, 0.86), faces: 'EH' });
  B.solide((X0 + XT) / 2, 0, (Z0 + Z1) / 2, XT - X0, PH, Z1 - Z0);
  for (const [a, b] of [[Z0, ZP - 3.5], [ZP + 3.5, Z1]]) { B.pose(XT - 0.3, PH, (a + b) / 2, Math.PI / 2); B.bloc(0, 0, 0, b - a, 0.8, 0.6, OCRE, { haut: CLAIR }); merlons(B, -(b - a) / 2, (b - a) / 2, 0.8, 0, 0.6, CLAIR, { l: 0.9, h: 0.7, vide: 0.8 }); B.fin(); }
  // Rampe : pente lisse à l'œil, degrés bas pour les collisions
  const xr = -102, n = 18;
  g.quad([XT, PH, ZP + 3.5], [xr, 0.02, ZP + 3.5], [xr, 0.02, ZP - 3.5], [XT, PH, ZP - 3.5], ton(C.pierreClaire, 0.95), C.pierre, C.pierre, ton(C.pierreClaire, 0.95));
  g.tri([XT, 0, ZP + 3.5], [xr, 0, ZP + 3.5], [XT, PH, ZP + 3.5], PIED, PIED, CLAIR); g.tri([xr, 0, ZP - 3.5], [XT, 0, ZP - 3.5], [XT, PH, ZP - 3.5], PIED, PIED, CLAIR);
  for (let i = 0; i < n; i++) { const w = (xr - XT) / n; B.solide(xr - (i + 0.5) * w, 0, ZP, w + 0.02, PH * (i + 0.8) / n, 7); }
  for (let i = 1; i < 18; i++) { const x = xr - i * (xr - XT) / 18, y = PH * i / 18; B.d.boite(x, y - 0.05, ZP, 0.16, 0.12, 6.8, C.pierreSombre, { faces: 'EH' }); }
  // Murs sur la ville
  B.pose((X0 + X1) / 2, 0, Z0, Math.PI); mur(B, X1 - X0, 10); B.fin();
  B.pose((X0 + X1) / 2, 0, Z1); mur(B, X1 - X0, 10); B.fin();
  for (const [a, b] of [[Z0, ZP - 5.4], [ZP + 5.4, Z1]]) { B.pose(X1, 0, (a + b) / 2, Math.PI / 2); mur(B, b - a, 9); B.fin(); }
  porteKasbah(B);
  for (const [x, z, h] of [[X1 + 0.4, Z0, 13], [X1 + 0.4, Z1, 13], [XT, Z0 - 0.4, 14], [XT, Z1 + 0.4, 14]]) { B.pose(x, 0, z); tour(B, 6, h, 6); B.fin(); }
  // Allées et palmiers du terre-plein, râteliers de lances
  for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) g.quad([XT - 3 - i * 2.4, PH + 0.02, ZP - 1.6 + j * 2.2], [XT - 0.9 - i * 2.4, PH + 0.02, ZP - 1.6 + j * 2.2], [XT - 0.9 - i * 2.4, PH + 0.02, ZP - 3.6 + j * 2.2], [XT - 3 - i * 2.4, PH + 0.02, ZP - 3.6 + j * 2.2], ton(C.pierreClaire, 0.85 + ((i * 2 + j) % 3) * 0.08));
  for (const [x, z] of [[-127, -16], [-127, 1], [-138, -24], [-160, -24]]) { palmier(B, x, PH, z, 7.5 + (z % 2), r); B.rond(x, PH, z, 0.3, 4); }
  for (const x of [-131, -135]) { B.d.poutre([x - 1.4, PH + 1.2, -27], [x + 1.4, PH + 1.2, -27], 0.1, C.bois); for (let i = 0; i < 6; i++) { B.d.poutre([x - 1.2 + i * 0.48, PH, -26.8], [x - 1.2 + i * 0.48, PH + 2.5, -27.1], 0.05, C.boisClair); B.d.tronc(x - 1.2 + i * 0.48, PH + 2.5, -27.1, 0.1, 0.3, 0.06, 0, C.fer, C.blanc); } }
  B.pose(0, PH, 0); donjon(B, -152, -42); palais(B, -148, 3, r); B.fin();
  // Vie de garnison : caisses, jarres, appentis au nord de la cour basse
  B.pose(-108, 0, Z0 + 3.4);
  for (let i = -2; i <= 2; i++) { B.pose(i * 4.2, 0, 1.6); g.murArc({ l: 4.2, h: 3.7, e: 0.5, ouv: 3, hn: 1.9, coul: ton(C.sable, 0.75), haut: C.sable }); B.fin(); B.solide(i * 4.2 + 2.1, 0, 1.6, 1, 3.7, 0.5); }
  B.bloc(0, 3.7, 0, 21, 0.3, 4, ton(C.brique, 0.8), { haut: C.brique, faces: 'EOSNHB' });
  for (let i = 0; i < 9; i++) (i % 3 ? caisse(B, -8 + i * 2, 0, -0.7, 0.9, 0.7, 0.8, C.boisClair, i) : jarre(B, -8 + i * 2, 0, -0.6, 1.2));
  B.fin();
  for (const [x, z] of [[-104, 12], [-114, 15], [-116, -36]]) palmier(B, x, 0, z, 7 + (x % 3), r);
  B.fin();
}

function porteKasbah(B) {
  B.pose(X1, 0, ZP, Math.PI / 2);
  B.g.murArc({ l: 7.6, h: 10.5, e: 4, ouv: 4.6, hn: 3.4, n: 10, coul: ton(OCRE, 0.8), haut: CLAIR, cotes: true });
  for (const s of [-1, 1]) { B.solide(s * 3.05, 0, 0, 1.5, 10.5, 4); B.pose(s * 5.8, 0, 0.6); tour(B, 4.6, 12.5, 5.4); B.fin(); }
  B.solide(0, 6, 0, 4.6, 4.5, 4);
  B.pose(0, 0, 2.01);
  zellige(B, -3.4, 3.4, 6.6, 0.03, 0.7, { tons: [C.vertPorte, C.safran, C.bleu] }); zellige(B, -3.4, 3.4, 8, 0.03, 1, { fond: C.sable, tons: [C.terre, C.vertPorte] });
  merlons(B, -3.4, 3.4, 10.5, -0.3, 0.6, CLAIR, {}); lanterne(B, -2.9, 2.8, 0.4); lanterne(B, 2.9, 2.8, 0.4);
  B.fin().fin();
}

/** Donjon carré à deux corps, bannière au vent. */
function donjon(B, x, z) {
  B.pose(x, 0, z);
  tour(B, 15, 21, 15);
  B.pose(0, 21, 0); B.g.boite(0, 0, 0, 8.4, 5.5, 8.4, OCRE, { haut: CLAIR }); B.solide(0, 0, 0, 8.4, 5.5, 8.4);
  for (let i = 0; i < 4; i++) {
    B.pose(0, 0, 0, i * Math.PI / 2); B.pose(0, 0, 4.2);
    merlons(B, -4.2, 4.2, 5.5, -0.3, 0.6, CLAIR, {});
    B.g.murArc({ l: 2.6, h: 4, e: 0.16, ouv: 1.5, hn: 2, coul: C.chaux, haut: C.blanc }); B.d.quad([-0.75, 0, 0.02], [0.75, 0, 0.02], [0.75, 2.9, 0.02], [-0.75, 2.9, 0.02], C.ombre);
    B.fin();
    B.pose(0, -21, 7.52);
    for (const q of [-4, 0, 4]) { B.pose(q, 12.5, 0); B.g.murArc({ l: 2, h: 3.4, e: 0.2, ouv: 1.2, hn: 1.9, coul: OCRE, haut: CLAIR, cotes: true }); B.d.quad([-0.6, 0, 0.02], [0.6, 0, 0.02], [0.6, 2.5, 0.02], [-0.6, 2.5, 0.02], C.ombre); B.fin(); }
    zellige(B, -7, 7, 17.4, 0.03, 0.9, { fond: C.sable, tons: [C.vertPorte, C.terre] });
    B.fin().fin();
  }
  B.d.poutre([0, 5.5, 0], [0, 14, 0], 0.2, C.boisSombre);
  B.t.tissu([0, 13.8, 0], [4.6, 13.4, 0], [4.6, 11.4, 0], [0, 11.2, 0], 6, 3, (i, j) => ton(C.grenat, j === 1 ? 1.12 : 0.95), 0, u => u * 2.4);
  B.fin().fin();
}

/** Palais du sultan : corps blanc, galerie à arcs, pavillon central à tuiles vertes, jardin de cyprès. */
function palais(B, x, z, r) {
  B.pose(x, 0, z, Math.PI / 2);
  const mur = { haut: C.chaux, dessus: ton(C.sable, 0.95) };
  B.bloc(0, 0, -5, 28, 8.5, 16, ton(C.chaux, 0.66), mur);
  merlons(B, -14, 14, 8.5, 2.7, 0.5, C.chaux, { l: 0.7, h: 0.7, vide: 0.6 });
  B.bloc(0, 8.5, -5, 10, 3.6, 10, ton(C.chaux, 0.8), mur); toitTuiles(B, 0, 12.1, -5, 10, 10, 4.2);
  for (const s of [-1, 1]) toitTuiles(B, s * 9.5, 8.7, -6, 7, 9, 2.6);
  for (let i = -3; i <= 3; i++) {
    B.pose(i * 3.6, 0, 6.2); B.g.murArc({ l: 3.6, h: 5.2, e: 0.55, ouv: 2.6, hn: 2.7, coul: ton(C.chaux, 0.72), haut: C.blanc, cotes: true }); zellige(B, -1.8, 1.8, 4.65, 0.29, 0.4, {}); B.fin();
    B.d.cylindre(i * 3.6 + 1.8, 0, 6.55, 0.22, 2.7, 6, C.pierreClaire); B.solide(i * 3.6 + 1.8, 0, 6.2, 1, 5.2, 0.55);
    B.pose(i * 3.6, 0, 3); B.d.quad([-0.7, 0, 0.03], [0.7, 0, 0.03], [0.7, 2.6, 0.03], [-0.7, 2.6, 0.03], i % 2 ? C.vertPorte : C.bleu); B.fin();
    if (i % 2) { B.pose(i * 3.6, 0, 3); moucharabieh(B, 0, 5.9, { coul: C.vertPorte }); B.fin(); }
  }
  B.solide(-14.4, 0, 6.2, 1, 5.2, 0.55);
  B.bloc(0, 5.2, 4.7, 25.6, 0.3, 3.6, ton(C.tuile, 0.7), { haut: C.tuile, dessus: C.tuile, faces: 'EOSNHB' });
  for (let i = 0; i < 6; i++) arbre(B, -12.5 + i * 5, 0, 13.5, 5.5, r, 'cypres');
  B.g.boite(0, 0, 11, 5, 0.45, 5, C.pierreClaire); B.solide(0, 0, 11, 5, 0.45, 5); B.d.quad([-2.1, 0.47, 13.1], [2.1, 0.47, 13.1], [2.1, 0.47, 8.9], [-2.1, 0.47, 8.9], C.eau);
  B.d.tour(0, 0.45, 11, [[0.3, 0, C.pierre], [0.2, 0.7, C.pierreClaire], [0.8, 0.95, C.blanc], [0.7, 0.9, C.eau], [0, 0.95, C.eau]], 8, C.pierre);
  B.fin();
}
