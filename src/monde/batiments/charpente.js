/**
 * Petites pièces de charpente et de maçonnerie qui sortent des murs : bouts de poutres, gargouilles, vasques, vantaux d'ais.
 * De près, du bois rond et de la terre cuite creuse ; de loin, la même silhouette en quelques facettes. Rien ne tire au hasard commun.
 */
import { C, de, rvb, ton } from './outils.js';
import { grain } from './toiles.js';
import { tourne } from './poteries.js';

const PI2 = Math.PI * 2;
/** Bout de poutre du plancher : un tronc à peine équarri, plus ou moins long, scellé dans un bourrelet d'enduit ; un sur neuf a cassé court. */
export function boutPoutre(B, x, y, long, e = 0.14, mur = C.chaux) {
  const g = grain(B, x, y, 0, 3), h = grain(B, x, y, 0, 4), casse = g > 0.89, L = casse ? 0.07 : long * (0.72 + 0.5 * h), k = e * (0.82 + 0.35 * g), c = ton(C.boisSombre, 0.85 + 0.5 * h), dx = (h - 0.5) * 0.09, Y = y + e / 2;
  B.d.lointain((m) => m.boite(x, y, L / 2, k, k, L, C.boisSombre, { faces: 'EOSHB' }));
  B.d.seul((m) => m.poutre([x, Y, -0.04], [x + dx * L, Y - 0.05 * L * g, L], k * 1.12, ton(c, 0.7), ton(c, casse ? 1.9 : 1.25)));
  B.f.seul((m) => { const n = 7, R = k * 0.62, P = (i, r, z) => { const a = (i / n) * PI2; return [x + Math.cos(a) * r * (1 + 0.12 * Math.sin(i * 2.6 + g * 20)), Y + Math.sin(a) * r * (1 + 0.1 * Math.sin(i * 1.9 + h * 20)), z]; }, N = (i, z) => { const a = (i / n) * PI2; return [Math.cos(a), Math.sin(a), z]; }, clair = ton(mur, 0.98), sombre = ton(mur, 0.6); for (let i = 0; i < n; i++) m.pan(P(i, R * 1.75, 0.003), P(i + 1, R * 1.75, 0.003), P(i + 1, R * 0.95, 0.03), P(i, R * 0.95, 0.03), N(i, 1), N(i + 1, 1), N(i, 0.6), N(i, 0.6), clair, clair, sombre, sombre); });
}
/** Gargouille : deux tuiles creuses emboîtées, en pente, sur leur corbeau de bois. */
export function gargouille(B, x, y) {
  const g = grain(B, x, y, 0, 5), c = ton(de(0xa9694a, 'chaux_lisse'), 0.9 + 0.2 * g), R = 0.078, n = 6;
  B.d.lointain((m) => m.poutre([x, y + 0.04, 0], [x, y - 0.06, 0.42], 0.13, C.terre, C.brique));
  B.d.seul((m) => {
    m.poutre([x, y - 0.1, -0.03], [x, y - 0.085, 0.2], 0.07, C.boisSombre, C.bois);
    for (const [z0, z1, y0, r, f] of [[-0.03, 0.24, y + 0.045, R, 0.9], [0.18, 0.47 + 0.07 * g, y - 0.005, R * 0.9, 1.05]]) {
      const P = (i, k, t) => { const a = Math.PI * (1 + i / n), q = (k ? r - 0.016 : r) * (1 - 0.1 * t); return [x + Math.cos(a) * q, y0 + Math.sin(a) * q - 0.05 * t, z0 + (z1 - z0) * t]; }, N = (i, s) => { const a = Math.PI * (1 + i / n); return [Math.cos(a) * s, Math.sin(a) * s, 0]; }, Z = [0, 0, 1], H = [0, 1, 0], ext = ton(c, f), int = ton(c, f * 0.55);
      for (let i = 0; i < n; i++) { m.pan(P(i, 0, 0), P(i + 1, 0, 0), P(i + 1, 0, 1), P(i, 0, 1), N(i, 1), N(i + 1, 1), N(i + 1, 1), N(i, 1), ext); m.pan(P(i, 1, 0), P(i + 1, 1, 0), P(i + 1, 1, 1), P(i, 1, 1), N(i, -1), N(i + 1, -1), N(i + 1, -1), N(i, -1), int); m.pan(P(i, 0, 1), P(i + 1, 0, 1), P(i + 1, 1, 1), P(i, 1, 1), Z, Z, Z, Z, ton(c, 1.2)); }
      for (const i of [0, n]) m.pan(P(i, 0, 0), P(i, 0, 1), P(i, 1, 1), P(i, 1, 0), H, H, H, H, ton(c, 1.15));
    }
  });
}
/** Bassin rond de cour : margelle bombée, usée où l'on s'assied, filet d'eau dans une vasque à côtes. */
export function bassinRond(B, x, z, R, h) {
  const p = C.pierreClaire, bord = (a) => 1 + 0.006 * Math.sin(a * 3 + 1) + 0.004 * Math.sin(a * 7);
  B.g.lointain((m) => m.tour(x, 0, z, [[R, 0, C.pierre], [R, h, C.blanc], [R - 0.23, h, C.blanc], [R - 0.23, h - 0.14, C.eau], [0, h - 0.14, C.eau]], 16, C.pierre));
  B.g.seul((m) => { tourne(m, x, 0, z, [[R + 0.05, 0, ton(p, 0.55)], [R + 0.05, 0.07, ton(p, 0.8)], [R - 0.03, 0.11, ton(p, 0.7)], [R - 0.05, 0.16, ton(p, 0.85)], [R - 0.05, h - 0.13, p], [R - 0.02, h - 0.1, ton(p, 0.8)], [R + 0.02, h - 0.06, C.blanc], [R + 0.015, h - 0.015, C.blanc], [R - 0.03, h, ton(C.blanc, 1.06)], [R - 0.17, h - 0.004, C.blanc], [R - 0.21, h - 0.035, ton(p, 0.9)], [R - 0.215, h - 0.14, ton(C.eau, 0.8)]], 40, p, bord, 1); m.tour(x, 0, z, [[R - 0.2, h - 0.14, C.eau], [R * 0.4, h - 0.138, ton(C.eau, 1.15)], [0, h - 0.14, C.eau]], 24, C.eau); });
  B.d.lointain((m) => m.tour(x, 0.3, z, [[0.14, 0, C.pierre], [0.1, 0.5, C.blanc], [0.36, 0.65, C.blanc], [0, 0.6, C.eau]], 7, C.pierre));
  B.d.seul((m) => {
    tourne(m, x, 0.3, z, [[0.17, 0, ton(p, 0.6)], [0.17, 0.06, p], [0.12, 0.1, ton(p, 0.8)], [0.085, 0.18, p], [0.105, 0.28, ton(p, 1.05)], [0.08, 0.38, ton(p, 0.9)], [0.075, 0.44, p], [0.12, 0.47, ton(p, 0.85)]], 16, p, () => 1, 1);
    tourne(m, x, 0.3, z, [[0.1, 0.46, ton(p, 0.6)], [0.22, 0.51, ton(p, 0.85)], [0.33, 0.6, p], [0.385, 0.67, C.blanc], [0.375, 0.69, ton(C.blanc, 1.06)], [0.335, 0.675, C.blanc], [0.31, 0.645, ton(C.eau, 1.1)]], 40, p, (a, t) => 1 + 0.045 * Math.abs(Math.cos(a * 5)) * Math.min(1, t * 2) - 0.02, 1);
    m.tour(x, 0.3, z, [[0.325, 0.648, C.eau], [0.06, 0.652, ton(C.eau, 1.3)], [0.03, 0.68, C.laiton], [0.016, 0.75, C.laiton], [0, 0.76, C.laiton]], 14, C.eau);
  });
}
/** Vantail ouvert, vu par ses deux faces : cinq ais à jours, trois pentures de fer clouées, une barre en écharpe. Plan yz, épaisseur e autour de x. */
export function vantail(B, x, y, z, l, h, e, coul, dedans) {
  const FER = de(0x746556, 'metal'), n = 5, w = l / n;
  B.d.lointain((m) => m.boite(x, y, z, e, h, l, coul));
  B.d.seul((m) => { for (let i = 0; i < n; i++) { const q = Math.sin(i * 4.3 + x * 5); m.boite(x + 0.006 * q, y + 0.012 * Math.abs(q), z - l / 2 + (i + 0.5) * w, e * 0.6, h - 0.02 * Math.abs(q), w - 0.008, ton(coul, 0.8 + 0.14 * q), { haut: ton(coul, 1 + 0.12 * q), faces: 'EOSNH', arr: 0.014 }); } });
  B.f.seul((m) => {
    for (const s of [-1,1]) for (const Y of [.3,h*.5,h-.35]) {
      const t=y+Y+.03, X=x+s*(e*.36+.008);
      if(s!==dedans){
        m.boite(X,t-.03,z,.023,.06,l*.94,ton(coul,.68),{arr:.006});
        continue;
      }
      // Fer aminci en feuille, épaule roulée autour de l'axe du gond.
      const Z=z+l*.49;
      m.boite(X,t-.032,z+.055,.027,.064,l*.84,FER,{arr:.006,haut:ton(FER,1.42)});
      const rive=z-l*.35;
      m.poutre([X,t,rive],[X,t+.052,rive-.052],.024,FER);
      m.poutre([X,t,rive],[X,t-.052,rive-.052],.024,FER);
      m.poutre([X,t+.052,rive-.052],[X,t,rive-.108],.024,FER);
      m.poutre([X,t-.052,rive-.052],[X,t,rive-.108],.024,FER);
      m.tour(X,t-.094,Z,[[.019,0],[.034,.015],[.034,.066],[.026,.071],
        [.036,.076],[.036,.15],[.027,.158],[.027,.18],[0,.189]],10,FER);
      for(let i=1;i<=n;i++){
        m.pose(X+s*.01,t+.004*Math.sin(7*i+Y),Z-i*l*.145,0,0,-s*Math.PI/2);
        m.tour(0,0,0,[[.019,0,ton(FER,.68)],[.016,.01,FER],[0,.018,ton(FER,1.9)]],7,FER);
        m.fin();
      }
    }
    m.poutre([x - dedans * e * 0.36, y + 0.34, z - l * 0.42], [x - dedans * e * 0.36, y + h * 0.5, z + l * 0.42], 0.05, ton(rvb(coul), 0.62));
  });
}
