// Parcours des toits de la mission 1 : onze terrasses, un escalier, deux planches, trois sauts, le toit du serment.
import { C, ton } from './outils.js';
import { TERRASSES, PIGEONNIER } from './plan.js';
import * as E from './elements.js';

const ENDUIT = { t1: C.chaux, t2: 0xf1e2c6, t3: 0xe9d2a6, t4: C.chaux, t5: 0xdfb579, t6: 0xf3dcc4, t7: C.chaux, t8: 0xe6c79a, t9: 0xf6eedd, t10: 0xcea06f, t11: C.blanc };
/** Bords sans parapet : { côté: [de, à] } en coordonnées monde le long du bord. */
const OUVERTURES = {
  t1: { E: [69.6, 72.2], O: [64.6, 68.4] }, t2: { E: [64.2, 68.8], O: 'tout' }, t3: { E: 'tout', O: 'tout' }, t4: { E: 'tout', O: [63, 67] },
  t5: { E: [62.6, 67.4], N: [-46.2, -43.8], O: 'tout' }, t6: { S: [-46.2, -43.8], O: 'tout' }, t7: { E: 'tout', S: [-59.2, -56.8] },
  t8: { N: [-59.2, -56.8], S: 'tout', E: 'tout' }, t9: { N: 'tout', O: [76, 80] }, t10: { E: [75.6, 80.4], O: 'tout' }, t11: { E: [77.7, 79.4] },
};
/** Côtés donnant sur une ruelle : ils reçoivent portes et fenêtres. */
const RUES = { t1: 'O', t2: 'E', t4: 'O', t5: 'EN', t6: 'ES', t7: 'OS', t8: 'ON', t9: 'O', t10: 'E' };

function terrasse(B, t, r) {
  const [x0, x1, z0, z1] = t.r, h = t.h, mur = ENDUIT[t.id], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, lx = x1 - x0, lz = z1 - z0;
  B.ici(cx, cz);
  B.bloc(cx, 0, cz, lx, h, lz, ton(mur, 0.62), { haut: ton(mur, 1.02), dessus: C.sable });
  // Carreaux de terre cuite usés
  E.carrelage(B, x0, x1, z0, z1, h + 0.012, [0xd9a878, 0xe3c394, 0xc5946a][TERRASSES.indexOf(t) % 3], 1.15, r);
  const HP = t.id === 't11' ? 0.5 : 0.62, e = 0.3, ouv = OUVERTURES[t.id] || {};
  const bord = { N: [x0, x1, s => [s, z0 + e / 2]], S: [x0, x1, s => [s, z1 - e / 2]], O: [z0, z1, s => [x0 + e / 2, s]], E: [z0, z1, s => [x1 - e / 2, s]] };
  for (const k of ['N', 'S', 'O', 'E']) {
    if (ouv[k] === 'tout') continue;
    const [a, b, f] = bord[k];
    for (const [u, v] of ouv[k] ? [[a, ouv[k][0]], [ouv[k][1], b]] : [[a, b]]) {
      if (v - u < 0.3) continue;
      const [x, z] = f((u + v) / 2), long = k === 'N' || k === 'S';
      B.bloc(x, h - 0.13, z, (long ? v - u : e) + 0.04, HP + 0.13, (long ? e : v - u) + 0.04, ton(mur, 0.85), { haut: ton(mur, 1.06), dessus: [C.tuile, C.brique, C.chaux][TERRASSES.indexOf(t) % 3] });
    }
  }
  for (const k of RUES[t.id] || '') {
    const [a, b, f] = bord[k], L = b - a, m = f((a + b) / 2), ang = { N: Math.PI, S: 0, O: -Math.PI / 2, E: Math.PI / 2 }[k];
    B.pose(k === 'O' ? x0 : k === 'E' ? x1 : m[0], 0, k === 'N' ? z0 : k === 'S' ? z1 : m[1], ang);
    E.porte(B, L * 0.18, r, { l: 1.25, h: 1.85 }); E.fenetre(B, -L * 0.22, 1.7, { l: 0.6, h: 0.8 }); if (h > 6.3) E.fenetre(B, -L * 0.1, 4.4, { allumee: true });
    E.jarre(B, L * 0.18 + 1.4, 0, 0.35, 0.8); B.fin();
  }
}

/** Planche de z0 à z1, en pente, avec collisions fines. */
function planche(B, x, z0, z1, y0, y1) {
  const n = 10, dz = (z1 - z0) / n;
  for (const s of [-0.28, 0.28]) B.d.poutre([x + s, y0 - 0.03, z0 - Math.sign(dz) * 0.5], [x + s, y1 + 0.02, z1 + Math.sign(dz) * 0.4], 0.09, C.boisSombre);
  for (let i = 0; i < 13; i++) { const t = (i + 0.5) / 13; B.pose(x + (i % 3 - 1) * 0.03, y0 + (y1 - y0) * t - 0.02, z0 + (z1 - z0) * t, (i % 4 - 1.5) * 0.03, -Math.atan2(y1 - y0, z1 - z0)); B.d.boite(0, 0, 0, 1.15, 0.06, Math.abs(z1 - z0) / 13.6, i % 2 ? C.boisClair : C.bois, { faces: 'EOSNHB' }); B.fin(); }
  for (let i = 0; i < n; i++) B.solide(x, y0 + (y1 - y0) * (i + 0.6) / n - 0.2, z0 + (i + 0.5) * dz, 1.2, 0.22, Math.abs(dz) + 0.02);
}
const marchepied = (B, x, y, z, lx, lz, c = C.boisClair) => { E.caisse(B, x, y, z, lx, 0.44, lz, c); B.solide(x, y, z, lx, 0.44, lz); };

export function toits(B, sol, r) {
  B.pose(0, sol, 0);
  for (const t of TERRASSES) terrasse(B, t, r);
  const H = Object.fromEntries(TERRASSES.map(t => [t.id, t.h]));
  // Escalier d'accès au fond de l'impasse
  B.ici(16, 70).pose(0, 0, 70.95, -Math.PI / 2); B.marches(0, 0, -19.7, H.t1, -12.4, 1.5, C.pierreClaire); B.fin();
  E.jarre(B, 20.4, 0, 69, 0.9);
  // T1 : un muret à franchir, une cage à poules, du linge à droite du passage
  B.ici(4, 68).bloc(4, H.t1, 68, 0.35, 0.8, 13.4, ton(C.chaux, 0.8), { haut: C.blanc }); marchepied(B, 4.75, H.t1, 69.6, 0.8, 1.6);
  B.pose(0, H.t1, 0); E.linge(B, [5.4, 2, 62.4], [11.6, 2, 62.4], r, 5); for (const x of [5.4, 11.6]) B.d.boite(x, 0, 62.4, 0.1, 2.1, 0.1, C.bois); E.treille(B, 0, 0, 72.6, 3.4, 2.6, 2.3, r); for (let i = 0; i < 4; i++) E.jarre(B, 10.8 - i * 0.7, 0, 74.3, 0.9, i % 2 ? C.terre : C.turquoise); E.tapis(B, 0, 0.01, 72.6, 2, 2.2, C.bleu, C.sable); B.fin();
  // T2 : le linge qu'on traverse
  B.ici(-13, 66).pose(0, H.t2, 0); for (const [z, n] of [[62, 6], [70.6, 6]]) { E.linge(B, [-17.8, 2.1, z], [-8.4, 2.1, z], r, n); for (const x of [-17.8, -8.4]) B.d.boite(x, 0, z, 0.1, 2.2, 0.1, C.bois); }
  B.t.tissu([-16.5, 2.5, 64.4], [-11.5, 2.5, 64.4], [-11.5, 2.4, 68.8], [-16.5, 2.4, 68.8], 6, 3, i => (i % 2 ? C.paille : C.sable), 0.35, (u, v) => Math.sin(Math.PI * u) * Math.sin(Math.PI * v)); for (const x of [-16.5, -11.5]) for (const z of [64.4, 68.8]) B.d.boite(x, 0, z, 0.09, 2.5, 0.09, C.boisSombre);
  marchepied(B, -18.55, 0, 64, 0.85, 2); B.fin();
  // T3 et T4 : jarres, foin, coupole
  B.ici(-24, 64).pose(0, H.t3, 0); B.g.coupole(-22, 0, 60.6, 1.7, 1.35, 10, 4, C.chaux, C.blanc); B.rond(-22, 0, 60.6, 1.7, 1.3); for (let i = 0; i < 6; i++) E.jarre(B, -20 - i * 0.75, 0, 69.2, r.entre(0.7, 1.15), r.parmi([C.terre, C.sable, C.brique])); marchepied(B, -27.55, 0, 66, 0.85, 1.8, C.bois); B.fin();
  B.ici(-31, 66).pose(0, H.t4, 0); for (let i = 0; i < 5; i++) B.d.tronc(-29.2 - i * 0.9, 0, 70.9, 0.9, 0.6 + (i % 2) * 0.3, 0.9, 0.6, C.paille, ton(C.paille, 1.2)); E.tapis(B, -31.4, 0.01, 62.2, 2.6, 1.6, C.grenat, C.safran); B.fin();
  // T5 : l'auvent où l'on atterrit
  B.ici(-43, 64).pose(-41.4, H.t5, 65); for (const x of [-1.6, 1.6]) for (const z of [-2, 2]) { B.d.boite(x, 0, z, 0.11, 2.4 + (x > 0 ? 0.35 : 0), 0.11, C.bois); }
  for (let i = 0; i < 9; i++) B.d.poutre([-1.9, 2.42, -2.2 + i * 0.55], [1.9, 2.8, -2.2 + i * 0.55], 0.08, i % 2 ? C.boisClair : C.paille); B.t.tissu([-1.8, 2.5, -2.2], [1.8, 2.86, -2.2], [1.8, 2.86, 2.2], [-1.8, 2.5, 2.2], 4, 5, (i, j) => (j % 2 ? C.terre : C.sable), 0.05, () => 0.1); B.fin();
  B.pose(0, H.t5, 0); for (let i = 0; i < 4; i++) E.panier(B, -48 + i * 0.8, 0, 69, 0.36, 0.36, C.paille, r.parmi([C.safran, C.grenat, C.olive])); B.fin();
  planche(B, -45, 58, 54, H.t5, H.t6);
  // T6 : figues qui sèchent
  B.ici(-45, 48).pose(0, H.t6, 0); for (let i = 0; i < 4; i++) { B.d.boite(-40 - i * 2, 0.25, 44, 1.6, 0.06, 2.4, C.paille, { faces: 'EOSNH' }); for (const s of [-1, 1]) B.d.boite(-40 - i * 2 + s * 0.6, 0, 44, 0.08, 0.26, 2, C.bois, { faces: 'EOSN' }); for (let k = 0; k < 14; k++) B.d.tronc(-40 - i * 2 + r.entre(-0.6, 0.6), 0.3, 44 + r.entre(-1, 1), 0.15, 0.09, 0.15, 0.5, 0x6b3a5c, 0x8f5a70); B.solide(-40 - i * 2, 0, 44, 1.6, 0.35, 2.4); }
  marchepied(B, -51.55, 0, 48, 0.85, 2); E.linge(B, [-39.6, 2, 52.8], [-39.6, 2, 46.4], r, 4, 0); B.fin();
  B.ici(-58, 47).pose(0, H.t7, 0); E.treille(B, -61.6, 0, 43.6, 3.6, 5, 2.3, r); E.tapis(B, -61.6, 0.01, 43.6, 2.2, 3.4, C.terre, C.sable); B.g.coupole(-54.6, 0, 42.8, 1.7, 1.4, 10, 4, C.chaux, C.blanc); B.rond(-54.6, 0, 42.8, 1.7, 1.4); B.fin();
  planche(B, -58, 54, 58, H.t7, H.t8);
  // T8 : écheveaux du tisserand ; T9 : cages à pigeons
  B.ici(-58, 66).pose(0, H.t8, 0); for (let i = 0; i < 3; i++) { const z = 61 + i * 3.4; for (const x of [-63.4, -60.4]) B.d.boite(x, 0, z, 0.1, 2, 0.1, C.bois);
    B.d.poutre([-63.49,1.95,z],[-60.31,1.95,z],.073,C.bois);
    for(const x of [-63.4,-60.4]) {
      B.d.boite(x,0,z,.156,.118,.156,C.boisSombre,{arr:.014,plein:true});
      for(let j=0;j<3;j++)B.d.cylindre(x,1.86+.018*j,z,.073,.016,9,C.paille);
    }
    for (let k=0;k<5;k++) {
      const t=k*7.7+i*2.46, x=-63+k*.56, l=.43+.067*Math.sin(t), bas=.68+.24*Math.cos(t);
      const c=[C.grenat,C.safran,0x354977,C.turquoise,C.terre][(k+i)%5];
      B.t.tissu([x,1.95,z],[x+l,1.95,z],[x+l,bas+.062*Math.cos(t),z],
        [x,bas,z],1,2,c,0,(u,v)=>v*.44,null,null,true);
    }
  }
  marchepied(B, -58, 0, 71.55, 2, 0.85, C.bois); B.fin();
  B.ici(-56, 78).pose(0, H.t9, 0); for (let i = 0; i < 3; i++) { B.d.boite(-50.5 - i * 1.6, 0.5, 82.8, 1.3, 1, 0.9, C.bois, { haut: C.boisClair }); B.d.quad([-51 - i * 1.6, 0.65, 82.34], [-50 - i * 1.6, 0.65, 82.34], [-50 - i * 1.6, 1.35, 82.34], [-51 - i * 1.6, 1.35, 82.34].map(v => v), C.ombre); } B.solide(-52.1, 0, 82.8, 4.6, 1.5, 0.9);
  B.bloc(-49.6, 0, 75, 2.4, 2.5, 3, ton(C.chaux, 0.8), { haut: C.blanc }); E.jarre(B, -61.8, 0, 83, 1.1); E.jarre(B, -61, 0, 83.1, 0.8, C.turquoise); B.fin();
  // Pigeonnier : tour percée de boulins, qui ferme le raccourci
  const [a, b, c, d] = PIGEONNIER; B.ici(-50, 65).bloc((a + b) / 2, 0, (c + d) / 2, b - a, 12, d - c, ton(C.sable, 0.6), { haut: C.sable });
  for (const [x, s] of [[a - 0.01, -1], [b + 0.01, 1]]) { B.pose(x, 0, (c + d) / 2, s * Math.PI / 2); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const u = -5 + i * 1.25, y = 9.3 + j * 0.8; B.d.tri([u - 0.18, y, 0.02], [u + 0.18, y, 0.02], [u, y + 0.36, 0.02], C.ombre); B.d.boite(u, y - 0.06, 0.08, 0.46, 0.05, 0.16, C.boisClair, { faces: 'SHB' }); } B.fin(); }
  // T10 : dernier escalier, contre le mur du toit du serment
  B.ici(-73, 79).pose(-78.2, 0, 0); B.marches(0, H.t10, 84.8, H.t11, 79.4, 1.6, C.pierreClaire); B.bloc(0, H.t10, 78.55, 1.6, H.t11 - H.t10, 1.7, ton(C.chaux, 0.8), { haut: C.blanc, arr: 0 }); B.fin();
  B.pose(0, H.t10, 0); E.linge(B, [-69, 2, 72], [-76, 2, 72], r, 5); for (const x of [-69, -76]) B.d.boite(x, 0, 72, 0.1, 2.1, 0.1, C.bois); for (let i = 0; i < 3; i++) E.panier(B, -69 - i * 0.8, 0, 86, 0.34, 0.4, C.paille, C.safran); B.fin();
  // Pots fleuris et piments qui sèchent, un peu partout
  for (const [id, x, z, k] of [['t1', 8.6, 61.6, 0], ['t1', -4, 61.7, 1], ['t1', 11.8, 74, 1], ['t2', -7.7, 60.7, 0], ['t2', -7.8, 72.3, 1], ['t3', -27.3, 58.7, 1], ['t4', -33.8, 60.7, 0], ['t4', -33.8, 71.2, 1], ['t5', -37.9, 58.7, 1], ['t5', -48.3, 58.7, 0], ['t6', -38.7, 42.2, 1], ['t7', -63.7, 53.3, 0], ['t8', -63.7, 58.7, 1], ['t9', -63.7, 83.3, 0], ['t10', -68, 86.2, 1], ['t11', -93.3, 86.4, 0], ['t11', -79.7, 68.7, 1], ['t11', -93.3, 70.6, 1]]) {
    B.ici(x, z); B.d.boite(x, H[id], z, 0.5, 0.42, 0.5, C.terre, { dessus: C.boisSombre }); E.feuillage(B, x, H[id] + 0.62, z, 0.42, r, 1.1, k ? C.feuille : 0xac5d70); E.feuillage(B, x + 0.14, H[id] + 0.95, z, 0.24, r, 1, k ? 0xd59273 : C.feuille);
  }
  for (const [id, x, z, c] of [['t1', 8.4, 72.6, 0xbd7a66], ['t3', -24, 67.4, C.safran], ['t8', -56, 60.6, 0xbd7a66], ['t10', -72, 83.6, 0xb06d5f]]) { B.ici(x, z); B.d.boite(x, H[id] + 0.02, z, 2.2, 0.03, 1.6, C.paille); for (let i = 0; i < 16; i++) B.d.tronc(x + r.entre(-0.95, 0.95), H[id] + 0.05, z + r.entre(-0.65, 0.65), 0.22, 0.08, 0.12, 0.4, c, ton(c, 1.3)); }
  serment(B, H.t11, r);
  B.fin();
}

/** Le toit du serment : le plus haut, dégagé vers l'ouest. Tapis usés, vieux divan, pavillon ajouré, bannières fanées. */
function serment(B, h, r) {
  B.ici(-87, 78).pose(0, h, 0);
  E.tapis(B, -91.2, 0.01, 77.5, 2.6, 3.8, C.grenat, C.safran); E.tapis(B, -88.4, 0.01, 74.6, 1.8, 2.8, C.bleu, C.sable, 0.4);
  B.bloc(-93.1, 0, 73.4, 0.9, 0.42, 3, ton(C.chaux, 0.8), { haut: C.blanc }); for (const [z, c] of [[72.6, C.terre], [73.6, C.safran], [74.4, C.turquoise]]) B.d.coussin(-93.1, 0.42, z, .348, .154 + .018*Math.sin(z*12), c);
  // Pavillon à quatre arcs, coupole blanche, au sud-est : visible de toute la ville
  B.pose(-83.4, 0, 83.4); const w = 4.2;
  for (let i = 0; i < 4; i++) { B.pose(0, 0, 0, i * Math.PI / 2); B.pose(0, 0, w / 2 - 0.2); B.g.murArc({ cotes: true, l: w, h: 3.5, e: 0.4, ouv: 2.8, hn: 1.7, coul: ton(C.chaux, 0.82), haut: C.blanc }); E.zellige(B, -2, 2, 3.05, 0.21, 0.34, {}); B.fin(); B.solide(w / 2 - 0.3, 0, w / 2 - 0.3, 0.6, 3.5, 0.6); B.fin(); }
  B.g.boite(0, 3.5, 0, w + 0.3, 0.2, w + 0.3, C.tuile, { faces: 'EOSNHB' }); B.g.coupole(0, 3.7, 0, 1.9, 1.9, 14, 5, C.chaux, C.blanc); B.d.tour(0, 5.6, 0, [[0.05, 0], [0.18, 0.25], [0.05, 0.5], [0, 0.9]], 6, C.laiton); B.solide(0, 3.5, 0, w, 1.6, w);
  E.suspendue(B,0,3,0,1.15,0xffc061); B.d.poutre([0,2.96,0],[0,3.6,0],.014,C.boisClair); B.fin();
  // Voile d'ombre, plateau de cuivre et coussins, trois lanternes pendues à une corde : leur royaume
  B.t.tissu([-85.4, 3.3, 81.2], [-85.4, 3.3, 85.4], [-90.4, 2.5, 84.6], [-90.4, 2.5, 81.8], 6, 5, i => (i % 2 ? C.sable : C.terre), 0.3, (u, v) => Math.sin(Math.PI * u) * 0.5 * v);
  for (const z of [81.8, 84.6]) B.d.poutre([-90.4, 0, z], [-90.4, 2.55, z], 0.09, C.bois);
  E.tapis(B, -88, 0.01, 83.2, 2.6, 3.2, 0x4f3d3c, C.safran, Math.PI / 2); B.d.tour(-88, 0.05, 83.2, [[0.3, 0, C.boisSombre], [0.3, 0.26, C.bois], [0.5, 0.28, C.cuivre], [0.52, 0.33, C.laiton], [0, 0.31, C.laiton]], 24, C.laiton); E.jarre(B, -88.1, 0.34, 83.3, 0.34, C.turquoise);
  for (const [x, z, c] of [[-89.2, 82.6, C.grenat], [-89, 84.1, C.turquoise], [-86.8, 84.2, C.safran], [-90.6, 76.4, C.terre], [-90.4, 78.8, C.bleu]]) B.d.coussin(x, 0.03, z, 0.36, 0.23, c);
  const fil = t => [-93.4,4.2-Math.sin(Math.PI*t)*1.1,69+17*t];
  const corde = (m,n) => {
    for (let i=0;i<n;i++) m.poutre(fil(i/n),fil((i+1)/n),.009,C.boisClair,C.paille);
  };
  B.d.seul(m=>corde(m,32)).lointain(m=>corde(m,8));
  for (const i of [1,2,3]) E.suspendue(B,...fil(i/4),i===2?.84:.78,ton(0xffb04a,2));
  for (const [z, c] of [[69, C.safran], [86, C.grenat]]) { B.d.poutre([-93.4, 0, z], [-93.4, 5.2, z], 0.1, C.bois); B.t.tissu([-93.4, 5.2, z], [-91.4, 5.1, z], [-91.6, 4.5, z], [-93.4, 4.35, z], 4, 1, c, 0, u => u * 1.8); }
  for (let i = 0; i < 3; i++) E.jarre(B, -80 - i * 0.7, 0, 68.9, 0.9 + (i % 2) * 0.3, i % 2 ? C.turquoise : C.terre); E.caisse(B, -86.5, 0, 69, 0.9, 0.6, 0.7, C.bois, 0.2);
  B.fin();
}
