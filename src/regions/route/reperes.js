/** Les grands repères de la route : tentes de la steppe, pont coupé, tour de guet de la trouée, le vieil arbre du balcon. Statut [P]. */
import { C, ton, melange } from '../../monde/batiments/outils.js';
import * as E from '../../monde/batiments/elements.js';
import { eboulis } from '../../monde/batiments/murs.js';
import { tenteNomade } from '../../monde/batiments/steppe.js';

const PIERRE = 0xb49a74, SOMBRE = 0x7f6a50, CLAIR = 0xcdb48a;

/** Cinq tentes dans l'herbe rase. G(x, z) : sol local. */
export function tentes(B, r, G) {
  const L = [[0, 0, 0.3, 12, 6, 3], [-17, 9, 1.0, 9, 5, 2.6], [16, 12, -0.8, 10, 5.4, 2.8], [4, -18, 0.1, 9, 5, 2.6], [-14, -13, 0.7, 8, 4.8, 2.5]];
  L.forEach(([x, z, a, l, p, h], i) => { B.pose(x, G(x, z), z, a); tenteNomade(B, l, p, h, r, { ouverte: i !== 3, bandes: [[C.grenat, C.sable], [C.terre, C.blanc], [C.safran, C.grenat]][i % 3] }); B.fin(); });
  for (let i = 0; i < 6; i++) { const x = 5 + i * 0.6, z = 8 + (i % 2) * 0.4; E.jarre(B, x, G(x, z), z, r.entre(0.6, 0.95)); }
  B.lampe(0, G(0, 9) + 0.9, 9, 9);
}

/**
 * Le pont dont il ne reste qu'une arche. Repère : milieu du lit, la route selon z. y = 0 au niveau de la route.
 * On passe à côté, par le gué, comme tout le monde depuis la crue.
 */
export function pontCoupe(B, r, G) {
  const l = 3.6;
  for (const s of [-1, 1]) { // culées, avec leurs murs en aile
    const z = s * 12.4; B.g.tronc(0, -3.4, z, l + 1.6, 3.8, 6.4, 0.9, ton(SOMBRE, 0.9), PIERRE); B.solide(0, -3.4, z, l + 1.2, 3.75, 6);
    for (const q of [-1, 1]) { B.g.boite(q * (l / 2 + 0.35), 0.3, z, 0.42, 0.7, 6, ton(PIERRE, 0.85), { haut: CLAIR }); B.solide(q * (l / 2 + 0.35), 0.3, z, 0.42, 0.7, 6); }
  }
  for (const s of [-1, 1]) { // les rampes de terre : on monte encore jusqu'au vide
    const w = (l + 1.6) / 2, z0 = s * 15, z1 = s * 27, c = ton(SOMBRE, 0.95), P = (x, y, z) => [x * s, y, z];
    B.g.quad(P(-w, -3.7, z1), P(w, -3.7, z1), P(w, 0.42, z0), P(-w, 0.42, z0), PIERRE);
    for (const q of [-1, 1]) { const a = [q * w * s, -3.9, z1], b = [q * w * s, -3.9, z0], h = [q * w * s, 0.42, z0], k = [q * w * s, -3.7, z1]; if (q > 0) B.g.quad(a, b, h, k, c, c, PIERRE, PIERRE); else B.g.quad(b, a, k, h, c, c, PIERRE, PIERRE); }
    const haut = (d) => 0.42 - d * 0.343; // le tablier descend vers la terre
    for (const q of [-1, 1]) for (let k = 0; k < 6; k++) { // assises de pierre, posées par des gens différents
      const y = -0.3 - k * 0.6; let d = 0.15 + (k % 2) * 0.4;
      for (;;) { const L = r.entre(0.6, 1.15); if (haut(d + L) < y + 0.6) break; if (!r.chance(0.1)) B.d.boite(q * w, y, z0 + s * (d + L / 2), 0.12, r.entre(0.48, 0.57), L, ton(melange(SOMBRE, CLAIR, r.entre(0.1, 0.75)), 0.92), { faces: 'EOSNHB', arr: 0.04 }); d += L + 0.05; }
      if (k % 2 === 0) B.planter('caprier', q * (w + 0.06), -0.6 - k * 0.35, z0 + s * r.entre(0.5, 3), r.entre(0.8, 1.3), 0);
    }
    for (let i = 0; i < 46; i++) { const d = r.entre(0.3, 11.4), e = r.entre(0.35, 0.8); B.pose(r.entre(-w + 0.4, w - 0.4), haut(d) - 0.03, z0 + s * d, r.entre(-0.2, 0.2), s * 0.33); B.d.boite(0, 0, 0, e * 1.3, 0.08, e, ton(melange(PIERRE, CLAIR, r()), r.entre(0.78, 1)), { faces: 'EOSNH', arr: 0.03 }); B.fin(); }
    for (let i = 0; i < 14; i++) B.solide(0, -4, z0 + s * (i + 0.5) * 0.86, l + 1.4, 4.42 - (i + 0.5) * 0.294, 0.9);
  }
  B.pose(0, -3.4, 6.6, Math.PI / 2); // la première arche tient encore
  B.g.murArc({ l: 5.6, h: 3.85, e: l + 0.6, ouv: 4.4, hn: 1.1, coul: SOMBRE, haut: PIERRE, brise: 1.05, cotes: true });
  for (const s of [-1, 1]) { B.pose(0, 0, 0, s > 0 ? 0 : Math.PI); E.bandeau(B.d, { hn: 1.1, R: 2.2, S: 2.62, z: (l + 0.6) / 2, ep: 0.05, blocs: 15, brise: 1.05, coul: (k) => ton(k % 2 ? CLAIR : PIERRE, 0.95) }); B.fin(); }
  B.fin(); B.solide(0, -0.2, 6.6, l + 0.6, 0.6, 5.6); B.solide(0, -3.4, 3.7, l + 0.6, 3.6, 1.2);
  B.g.tronc(0, -3.4, 3.4, l + 1, 3.3, 2.2, 0.82, ton(SOMBRE, 0.85), PIERRE); // pile, arrachée au départ de la seconde arche
  for (let i = 0; i < 6; i++) { B.pose(r.entre(-1.6, 1.6), -0.35 - i * 0.3, 2.6 - i * 0.28, r() * 6, r.entre(-0.4, 0.4)); eboulis(B, r.entre(0.6, 1.1), SOMBRE, PIERRE); B.fin(); }
  for (let i = 0; i < 26; i++) { const x = r.entre(-9, 10), z = r.entre(-7, 1.5), e = r.entre(0.3, 1.5); B.pose(x, G(x, z) - e * 0.25, z, r() * 6, r.entre(-0.4, 0.4), r.entre(-0.4, 0.4)); eboulis(B, e, SOMBRE, melange(PIERRE, CLAIR, r())); B.fin(); if (e > 1) B.rond(x, G(x, z), z, e * 0.5, e * 0.6); }
}

/** Tour de guet carrée, à demi ruinée, d'où l'on compte ceux qui passent. */
export function vigie(B, r, G) {
  const h = 11.5;
  B.g.tronc(0, -2, 0, 7, h + 2, 7, 0.86, ton(SOMBRE, 0.92), CLAIR); B.solide(0, -2, 0, 6.6, h + 2, 6.6);
  for (let k = 0; k < 4; k++) {
    B.pose(0, 0, 0, (k * Math.PI) / 2); const R = (y) => 3.5 * (1 - 0.14 * (y + 2) / (h + 2));
    if (k !== 2) E.merlons(B, -2.7, k === 1 ? 0.6 : 2.7, h - 0.05, 2.65, 0.55, CLAIR, { l: 0.95, h: 0.9, vide: 0.6 });
    B.d.boite(0, 7, R(7) - 0.04, 0.28, 1.1, 0.12, C.ombre, { faces: 'S' }); for (const x of [-1.5, 1.5]) B.d.boite(x, 4.1, R(4.1) - 0.04, 0.24, 0.9, 0.12, C.ombre, { faces: 'S' });
    for (let i = -3; i <= 3; i++) if ((i + k) % 3) B.d.boite(i * 0.82, 9.6, R(9.6) + 0.04, 0.34, 0.34, 0.16, ton(PIERRE, 0.85), { faces: 'EOSHB' });
    B.fin();
  }
  B.pose(0, 0, 3.42); E.porte(B, 0, r, { l: 1.05, h: 1.6, coul: 0x54443a, cadre: PIERRE }); B.fin();
  for (let i = 0; i < 16; i++) { const a = r.entre(-0.6, 2.2), d = r.entre(3.6, 7.5), x = Math.cos(a) * d, z = -Math.sin(a) * d; B.pose(x, G(x, z) - 0.15, z, r() * 6, r.entre(-0.3, 0.3)); eboulis(B, r.entre(0.4, 1.4), SOMBRE, melange(PIERRE, CLAIR, r())); B.fin(); }
  // Mur d'enclos et appentis du guetteur
  for (const [x, z, l, a, H] of [[-7.5, 4, 8, 0.1, 1.5], [-11.4, 0, 8, Math.PI / 2, 1.2]]) { const y = G(x, z); B.pose(x, y - 0.4, z, a); B.g.boite(0, 0, 0, l, H + 0.4, 0.6, ton(SOMBRE, 0.95), { haut: PIERRE, arr: 0.12 }); B.solide(0, 0, 0, l, H + 0.4, 0.6); B.fin(); }
  B.d.poutre([0, h, 0], [0, h + 4.4, 0], 0.11, C.bois); B.t.tissu([0, h + 4.3, 0], [2.4, h + 4.1, 0], [2, h + 3, 0], [0, h + 3.1, 0], 5, 2, C.safran, 0, (u) => u * 2);
  B.lampe(0, h + 1, 2, 5);
}

/** Le balcon : un vieil olivier couché par le vent, et de quoi s'asseoir. */
export function balcon(B, r, G) {
  B.planter('olivier', 0, G(0, 0) - 0.2, 0, 1.55, 0.7, [0.9, 0.95, 0.8]); B.rond(0, G(0, 0), 0, 0.6, 4);
  B.pose(4.6, G(4.6, 1.2), 1.2, 0.15); E.banc(B, 0, 0, 2.6, PIERRE); B.fin();
}
/** Vergers de l'ouest, en lignes un peu fausses, plantés à la main. */
export function vergers(B, r, H, route) {
  for (let i = 0; i < 90; i++) {
    const x = r.entre(-1560, -1130), z = r.entre(-230, 330), d = route.pres(x, z).d; if (d < 14 || d > 170) continue;
    const X = Math.round(x / 9) * 9 + r.entre(-1.4, 1.4), Z = Math.round(z / 10) * 10 + r.entre(-1.4, 1.4); if (route.pres(X, Z).d < 11) continue;
    B.planter(r.chance(0.82) ? 'olivier' : 'oranger', X, H(X, Z) - 0.12, Z, r.entre(0.85, 1.25), r() * 6, [r.entre(0.85, 1.05), 1, r.entre(0.8, 0.95)]);
  }
  for (const [x, z] of [[-1296, 88], [-1300, 92], [-1304, 95], [-1309, 97]]) B.planter('cypres', x, H(x, z) - 0.1, z, r.entre(0.9, 1.2), r() * 6, [0.95, 1, 0.9]);
}
