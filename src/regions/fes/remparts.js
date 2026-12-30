/**
 * Remparts et portes [H pour le tracé d'ensemble et les noms ; P pour le détail] : pisé très clair, riche en chaux, qui suit la pente
 * par gradins ; tours carrées ; portes en fer à cheval entre deux tours. Fès la Neuve a une double enceinte.
 */
import { C, ton, melange, alea } from '../../monde/batiments/outils.js';
import * as E from '../../monde/batiments/elements.js';
import { eboulis, pise } from '../../monde/batiments/murs.js';
import { BRIQUE, PISE, PISE_BAS, VERT } from './formes.js';
import { distanceContour } from './plan.js';

/** Une courtine entre deux points du monde, en tronçons posés chacun sur son sol. `trou(x, z)` : vrai où le mur s'interrompt. */
function courtine(B, H, a, b, h, trou, graine, { ep = 1.5, tours = 40, hTour = 3.2 } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 9)), l = L / n, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, ang = Math.atan2(-dz, dx);
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) * l, x = a[0] + dx * s, z = a[1] + dz * s; if (trou(x, z)) continue;
    const y0 = H(x - dx * l / 2, z - dz * l / 2), y1 = H(x + dx * l / 2, z + dz * l / 2), bas = Math.min(y0, y1, H(x, z)) - 0.9, haut = Math.max(y0, y1) + h, g = graine + i * 3;
    B.ici(x, z).pose(x, bas, z, ang); const t = haut - bas, clair = ton(PISE, 0.97 + 0.06 * Math.sin(g * 2.1)); B.enMatiere('pise');
    pise(B, l + 0.3, ep, () => t, PISE_BAS, clair, { graine: g, pas: 2.2 }); B.solide(0, 0, 0, l + 0.1, t, ep);
    E.merlons(B, -l / 2 + 0.2, l / 2 - 0.2, t - 0.05, -0.3, 0.5, clair, { l: 0.85, h: 0.85, vide: 0.6 });
    for (let j = 0; j < 3; j++) for (let k = 0; k < 4; k++) if ((g + j * 5 + k * 3) % 4) B.f.boite(-l / 2 + 1 + k * 2.2, 2.6 + j * 1.5, -ep / 2 - 0.05, 0.12, 0.12, 0.08, C.ombre, { faces: 'N' });
    B.fin();
  }
  const nt = Math.max(1, Math.round(L / tours)); for (let i = 0; i < nt; i++) { const x = a[0] + (dx * L * i) / nt, z = a[1] + (dz * L * i) / nt; if (!trou(x, z)) tour(B, H, x, z, ang, h + hTour, graine + i); }
}
function tour(B, H, x, z, ang, h, g, c = 6.2) {
  let bas = 1e9, haut = -1e9; for (const [u, v] of [[-3, -3], [3, -3], [3, 3], [-3, 3], [0, 0]]) { const y = H(x + u, z + v); bas = Math.min(bas, y); haut = Math.max(haut, y); }
  B.ici(x, z).pose(x, bas - 0.8, z, ang); const t = haut - bas + h + 0.8, clair = ton(PISE, 0.98 + 0.05 * Math.sin(g)); B.g.tronc(0, 0, 0, c, t, c, 0.9, PISE_BAS, clair); B.solide(0, 0, 0, c * 0.96, t, c * 0.96);
  for (let k = 0; k < 4; k++) { B.pose(0, 0, 0, (k * Math.PI) / 2); const R = (c / 2) * 0.93; E.merlons(B, -R + 0.1, R - 0.1, t - 0.05, R - 0.45, 0.5, clair, { l: 0.8, h: 0.85, vide: 0.5 }); B.d.boite(0, t - 3.4, R + 0.02, 0.24, 0.95, 0.1, C.ombre, { faces: 'S' }); for (let i = -2; i <= 2; i++) B.d.boite(i * 0.95, t - 1.5, R + 0.01, 0.42, 0.42, 0.06, ton(BRIQUE, i % 2 ? 1 : 0.8), { faces: 'EOSHB' }); B.fin(); }
  B.fin();
}
/** Porte monumentale. Repère : l'extérieur vers +z, y = 0 au passage. */
function porte(B, H, p, r, { l = 11, h = 10.4, vert = false } = {}) {
  const e = 5.4, f = e / 2; B.enMatiere('pise');
  B.pose(0, -1.2, 0); B.g.murArc({ l, h: h + 1.2, e, ouv: 4.2, hn: 4.4, coul: ton(PISE, 0.8), haut: ton(PISE, 1.04), brise: 1.22, cotes: true }); B.fin(); for (const s of [-1, 1]) B.solide(s * (l / 4 + 1.05), -1.2, 0, l / 2 - 2.1, h + 1.2, e); B.solide(0, 6, 0, 4.2, h - 6, e);
  for (const s of [0, Math.PI]) {
    B.pose(0, 0, 0, s); E.bandeau(B.d, { hn: 3.2, R: 2.12, S: 2.75, z: f, ep: 0.12, blocs: 19, brise: 1.22, coul: (k) => (k % 2 ? ton(BRIQUE, 0.95) : ton(0xd8c4a0, 1)) }); E.bandeau(B.d, { hn: 3.2, R: 2.85, S: 3.12, z: f, ep: 0.16, blocs: 31, brise: 1.2, coul: (k) => (vert && k % 2 ? 0x4f7a5e : ton(0xd8c4a0, 0.92)) });
    for (const q of [-1, 1]) B.d.boite(q * 3.7, 0, f + 0.05, 0.4, 7.9, 0.2, ton(BRIQUE, 0.85), { haut: BRIQUE, faces: 'EOS' }); B.d.boite(0, 7.6, f + 0.05, 7.8, 0.34, 0.2, BRIQUE, { faces: 'EOSHB' });
    for (let i = -4; i <= 4; i++) for (let j = 0; j < 2; j++) B.d.boite(i * 0.8 + (j ? 0.4 : 0), 8.1 + j * 0.42, f + 0.02, 0.36, 0.36, 0.1, ton(j ? 0xd8c4a0 : BRIQUE, 0.9 + ((i + 4) % 3) * 0.06), { faces: 'EOSHB' }); // entrelacs de brique
    if (vert) E.zellige(B, -3.4, 3.4, 9.0, f + 0.02, 0.55, { tons: [VERT] }); E.merlons(B, -l / 2 + 0.2, l / 2 - 0.2, h - 0.04, f - 0.45, 0.6, PISE, { l: 0.85, h: 0.9, vide: 0.55 }); for (const q of [-1, 1]) E.lanterne(B, q * 2.9, 2.7, f + 0.4); B.fin();
  }
  for (const s of [-1, 1]) { B.pose(s * 2.05, 0.05, -f + 0.4, s * 1.5); B.d.boite(-s * 1.0, 0, 0, 2.0, 5.0, 0.15, 0x4a3526, { haut: 0x5e4632, faces: 'EOSNH' }); for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) for (const q of [-1, 1]) B.f.boite(-s * 1.0 + (i - 1.5) * 0.48, 0.4 + j * 0.66, q * 0.09, 0.08, 0.08, 0.05, C.fer); B.fin(); B.solide(s * 1.95, 0, -f - 0.6, 0.2, 4.5, 2); }
}

const autour = (P) => P.map((p, i) => [p, P[(i + 1) % P.length]]);

/** L'enceinte de la vieille ville. eau(x, z) : distance à l'oued. */
export function remparts(B, H, contour, portes, eau) {
  const r = alea(1069), trou = (x, z) => portes.some((p) => Math.hypot(x - p.x, z - p.z) < 9.4) || eau(x, z) < 9.5;
  autour(contour).forEach(([a, b], i) => courtine(B, H, a, b, 6.8, trou, i * 11 + 1));
  for (const p of portes) {
    const y = H(p.x, p.z), dx = Math.cos(p.angle), dz = -Math.sin(p.angle); B.ici(p.x, p.z).pose(p.x, y, p.z, p.angle); porte(B, H, p, r); B.fin();
    for (const s of [-1, 1]) tour(B, H, p.x + s * dx * 8.2, p.z + s * dz * 8.2, p.angle, 10.6, s + 3, 6.8);
  }
  // Là où l'oued passe sous le mur : une arche basse et ses grilles de bois
  autour(contour).forEach(([a, b]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); let m = null, d = 9; for (let s = 0; s < L; s += 1) { const x = a[0] + ((b[0] - a[0]) * s) / L, z = a[1] + ((b[1] - a[1]) * s) / L, e = eau(x, z); if (e < d) { d = e; m = [x, z]; } } if (!m || d > 1.6) return;
    const y = H(m[0], m[1]) - 0.4; B.ici(...m).pose(m[0], y, m[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])); B.enMatiere('pise'); B.g.murArc({ l: 22, h: 12.5, e: 2.2, ouv: 11, hn: 2.2, coul: PISE_BAS, haut: PISE, brise: 0.95, cotes: true }); for (const s of [-1, 1]) B.solide(s * 8.2, 0, 0, 5.4, 12.5, 2.2); B.solide(0, 8, 0, 11, 4.5, 2.2);
    for (let i = -5; i <= 5; i++) B.d.poutre([i, 1.4, 0], [i, 8, 0], 0.14, 0x5e4632); E.merlons(B, -10.8, 10.8, 12.45, 0.5, 0.55, PISE, { l: 0.85, h: 0.85, vide: 0.6 }); B.fin(); });
  // Un pan que la crue de 1325 a emporté, remonté d'une autre couleur [H pour la crue]
  for (let i = 0; i < 16; i++) { const x = 96 + r.entre(-10, 14), z = -190 - r.entre(1, 6); B.ici(x, z).pose(x, H(x, z) - 0.25, z, r() * 6, r.entre(-0.3, 0.3)); eboulis(B, r.entre(0.4, 1.5), PISE_BAS, melange(PISE_BAS, PISE, r())); B.fin(); }
}
/** Double enceinte de Fès la Neuve : une basse devant, une haute derrière. */
export function doubleEnceinte(B, H, contour, portes) {
  const c = contour.reduce((s, p) => [s[0] + p[0] / contour.length, s[1] + p[1] / contour.length], [0, 0]), dehors = contour.map(([x, z]) => { const l = Math.hypot(x - c[0], z - c[1]); return [x + ((x - c[0]) / l) * 12, z + ((z - c[1]) / l) * 12]; });
  const trou = (x, z) => portes.some((p) => Math.hypot(x - p.x, z - p.z) < 10) , trou2 = (x, z) => portes.some((p) => distanceContour(contour, x, z) < 40 && Math.hypot(x - p.x, z - p.z) < 17), r = alea(1276);
  autour(contour).forEach(([a, b], i) => courtine(B, H, a, b, 9, trou, i * 7 + 2, { tours: 34, hTour: 3.6 })); autour(dehors).forEach(([a, b], i) => courtine(B, H, a, b, 4.6, trou2, i * 5 + 90, { ep: 1.2, tours: 900, hTour: 1.5 }));
  for (const p of portes) { const dx = Math.cos(p.angle), dz = -Math.sin(p.angle); B.ici(p.x, p.z).pose(p.x, H(p.x, p.z), p.z, p.angle); porte(B, H, p, r, { l: 13, h: 12.4, vert: true }); B.fin(); for (const s of [-1, 1]) tour(B, H, p.x + s * dx * 9.6, p.z + s * dz * 9.6, p.angle, 13.4, s + 5, 7.4); }
}
