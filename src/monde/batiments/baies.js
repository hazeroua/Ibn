/**
 * Baies : fenêtres, portes et niches creusées pour de vrai dans l'épaisseur des murs.
 *
 * Un mur de maison (murs.js, `coque`) n'est dessiné qu'à la fin du chantier : d'ici là, chaque baie y inscrit son trou (`creuser`).
 * La lumière entre donc dans l'embrasure, de près comme de loin, et une façade lointaine garde ses fenêtres.
 * Là où le mur n'attend pas (souk, monuments, terrasses), la même baie s'entoure d'un encadrement d'enduit en saillie.
 * Repère : plan du mur z = 0, extérieur vers +z. Les détails viennent de la position : aucun tirage du hasard commun.
 */
import * as THREE from 'three';
import { C, de, melange, rvb, ton } from './outils.js';
import { grain } from './toiles.js';

const Z = [0, 0, 1], PI = Math.PI, M4 = new THREE.Matrix4(), V = new THREE.Vector3();

// Le badigeon s'arrête aux ouvertures réellement réservées dans le mur.
// Évaluer le contour dans le repère de la coque, même en façade oblique.
export function enduitDisponible(B, points, n) {
  const m = B.perce;
  if (!m?.trous?.length) return true;
  const e = M4.multiplyMatrices(m.inverse,B.repere.m).elements;
  const nx = Math.round(e[8]), nz = Math.round(e[10]);
  if (Math.abs(nx) + Math.abs(nz) !== 1) return true;
  let a = Infinity, b = -Infinity, bas = Infinity, haut = -Infinity;
  for (let i=0; i<n; i++) {
    V.set(...points[i]).applyMatrix4(M4);
    const s = nx ? V.z : V.x;
    a = Math.min(a,s); b = Math.max(b,s);
    bas = Math.min(bas,V.y); haut = Math.max(haut,V.y);
  }
  return !m.trous.some(o => o.nx===nx && o.nz===nz &&
    a<o.s1 && b>o.s0 && bas<o.y1 && haut>o.y0);
}

/** Note que le repère courant est celui d'une maison dont le mur attend ses trous. */
export function attendre(B, m) { m.trous = []; m.inverse = B.repere.m.clone().invert(); return m; }
/** Inscrit un trou rectangulaire (centre x, pied y) dans le mur de `B.perce`. Répond faux si le mur ne s'y prête pas. */
export function creuser(B, x, y, l, h) {
  const m = B.perce; if (!m?.inverse) return false;
  V.set(x, y, 0).applyMatrix4(M4.multiplyMatrices(m.inverse, B.repere.m)); const e = M4.elements, nx = Math.round(e[8]), nz = Math.round(e[10]); if (Math.abs(nx) + Math.abs(nz) !== 1 || Math.abs(e[8] - nx) + Math.abs(e[10] - nz) > 0.01) return false;
  const large = nx ? m.p : m.l, prof = nx ? m.l : m.p, s = nx ? V.z : V.x; if (Math.abs((nx ? V.x * nx : V.z * nz) - prof / 2) > 0.02 || Math.abs(s) + l / 2 > large / 2 - 0.34 || V.y + h > m.h - 0.12) return false;
  const t = { nx, nz, s0: s - l / 2, s1: s + l / 2, y0: V.y, y1: V.y + h }; for (const o of m.trous) if (o.nx === nx && o.nz === nz && o.s0 < t.s1 + 0.04 && o.s1 > t.s0 - 0.04 && o.y0 < t.y1 + 0.04 && o.y1 > t.y0 - 0.04) return false;
  m.trous.push(t); return true;
}

/**
 * Pan de mur percé. A, D : pied et tête du bord gauche ; b, d : ceux du droit ; chacun [x, y, z]. sa, sb : abscisses des deux bords le
 * long du mur ; trous : ceux de ce côté ; coupes : abscisses où couper (les mêmes à chaque rang, pour qu'aucun joint ne bâille).
 */
export function panPerce(m, A, b, d, D, na, nb, nd, nD, ka, kd, sa, sb, trous, coupes) {
  const w = (s) => (s - sa) / (sb - sa), mel = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], L = [0, ...coupes.map(w).filter((t) => t > 1e-4 && t < 1 - 1e-4).sort((p, q) => p - q), 1];
  for (let i = 0; i < L.length - 1; i++) {
    const t0 = L[i], t1 = L[i + 1], c = sa + (sb - sa) * (t0 + t1) / 2, bas = [mel(A, b, t0), mel(A, b, t1)], haut = [mel(D, d, t0), mel(D, d, t1)], n = [mel(na, nb, t0), mel(na, nb, t1)], N = [mel(nD, nd, t0), mel(nD, nd, t1)];
    const pan = (Y0, Y1) => { const q = (k, Y) => { const h = haut[k][1] - bas[k][1], u = h > 1e-6 ? Math.min(1, Math.max(0, (Y - bas[k][1]) / h)) : 0, c = mel(ka, kd, u); c.m = ka.m; return [mel(bas[k], haut[k], u), mel(n[k], N[k], u), c]; }, [a, x, e] = q(0, Y0), [f, g, h] = q(1, Y0), [r, s, o] = q(1, Y1), [v, y, z] = q(0, Y1); if (a[1] < v[1] - 1e-5 || f[1] < r[1] - 1e-5) m.pan(a, f, r, v, x, g, s, y, e, h, o, z); };
    let y = -99; for (const o of trous.filter((o) => o.s0 < c && o.s1 > c).sort((p, q) => p.y0 - q.y0)) { pan(y, o.y0); y = o.y1; } pan(y, 999);
  }
}

/** Embrasure : joues en biais, arête d'enduit ronde, fond. R > 0 : le haut est un plein cintre de rayon l / 2. */
function embrasure(m, x, y, l, h, z0, z1, mur, fond, { cintre = false, evase = 0, bas = true } = {}) {
  const R = l / 2, H = cintre ? h - R : h, n = m.simple ? 5 : 12, L = [[-R, 0, 1, 0], [-R, H, 1, 0]]; if (cintre) { L[1] = [-R, H, 1, 0]; for (let i = 1; i < n; i++) { const a = PI * (1 - i / n); L.push([Math.cos(a) * R, H + Math.sin(a) * R, -Math.cos(a), -Math.sin(a)]); } L.push([R, H, -1, 0], [R, 0, -1, 0]); } else L.push([-R, H, 0, -1], [R, H, 0, -1], [R, H, -1, 0], [R, 0, -1, 0]); if (bas) L.push([R, 0, 0, 1], [-R, 0, 0, 1]);
  const clair = ton(mur, 0.86), sombre = ton(mur, 0.42), f = rvb(fond), P = (p, z, k) => [x + p[0] - p[2] * k, y + p[1] - p[3] * k, z];
  for (let i = 0; i < L.length - 1; i++) {
    const p = L[i], q = L[i + 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-4) continue; const u = [p[2], p[3], 0.12], v = [q[2], q[3], 0.12];
    m.pan(P(p, z0, 0), P(q, z0, 0), P(q, z1, -evase), P(p, z1, -evase), u, v, v, u, clair, clair, sombre, sombre);
  }
  // Porte appliquée : la feuillure s'avance hors du gros mur. Raccorder
  // la lèvre au revers en longeant le cintre au lieu de laisser le bord
  // ajouré dans chaque joint des pierres du jambage.
  if (cintre && !bas && z1 > 0) {
    const ar = [0, 0, -1], arriere = -.012, b = .018;
    for (let i = 1; i < L.length; i++) {
      const p = L[i - 1], q = L[i], n = [-p[2], -p[3], 0], v = [-q[2], -q[3], 0];
      m.pan(P(p,z0,0),P(q,z0,0),P(q,z0,b),P(p,z0,b),Z,Z,Z,Z,clair);
      m.pan(P(p,z0,b),P(q,z0,b),P(q,arriere,b),P(p,arriere,b),n,v,v,n,sombre);
      m.facette(P(p,arriere,b),P(q,arriere,b),[x,y,arriere],ar,ar,ar,sombre,sombre,sombre);
    }
    const basP = [0,-1,0];
    m.pan([x-R-b,y,arriere],[x+R+b,y,arriere],[x+R+b,y,z1],[x-R-b,y,z1],basP,basP,basP,basP,sombre);
    for(const s of [-1,1]) {
      const U=x+s*R,V=U+s*b;
      m.pan([U,y,z1],[V,y,z1],[V,y,z0],[U,y,z0],basP,basP,basP,basP,sombre);
    }
  }
  const e = -evase; if (!cintre) m.pan([x - R - e, y - e, z1], [x + R + e, y - e, z1], [x + R + e, y + H + e, z1], [x - R - e, y + H + e, z1], Z, Z, Z, Z, f);
  else { m.pan([x - R, y, z1], [x + R, y, z1], [x + R, y + H, z1], [x - R, y + H, z1], Z, Z, Z, Z, f); for (let i = 1; i < L.length - 2; i++) if (L[i][1] >= H && L[i + 1][1] >= H) m.facette(P(L[i], z1, 0), P(L[i + 1], z1, 0), [x, y + H, z1], Z, Z, Z, f, f, f); }
}
/** Les deux écoinçons d'un trou rectangulaire dont l'ouverture est cintrée. */
function ecoincons(m, x, y, l, h, z, coul) {
  const R = l / 2, H = h - R, n = m.simple ? 5 : 12, c = rvb(coul); for (const s of [-1, 1]) for (let i = 0; i < n / 2; i++) { const p = (k) => { const a = (Math.min(k, n / 2) / n) * PI; return [x + s * Math.cos(a) * R, y + H + Math.sin(a) * R, z]; }; m.facette([x + s * R, y + h, z], p(i), p(i + 1), Z, Z, Z, c, c, c); }
}

const OMBRE = de(0x2a2022, 'chaux_lisse'), PIERRE = de(0xc6ae84, 'pierre');
/** Pierre taillée à la main : la teinte et le nu de chaque bloc bougent un peu. `n` : numéro du bloc. */
const veine = (c, n, g) => { const v = ton(c, 0.9 + 0.17 * Math.abs(Math.sin(n * 5.3 + g * 40))); return v; };
const roche = (c) => { const v = ton(c, 1); if (v.m === rvb(C.brique).m) return de(0xb99a80, 'pierre_lisse'); if (v.m === rvb(C.chaux).m) v.m = rvb(PIERRE).m; return v; };

/** Seuil ou marche : dessus creusé au milieu par les pas, nez arrondi. (x, y, z) : milieu du pied ; h : hauteur ; p : profondeur. */
export function marcheUsee(m, x, y, z, l, h, p, coul, creux = 0.022) {
  const n = 8, U = [0, 1, 0], c = rvb(coul), clair = ton(coul, 1.1), bas = ton(coul, 0.62), P = (i, k) => { const u = i / n - 0.5, d = creux * Math.exp(-u * u * 14), Y = y + h - d; return [[x + u * l, Y, z - p / 2], [x + u * l, Y - d * 0.3, z + p / 2 - 0.05], [x + u * l, Y - 0.018 - d * 0.5, z + p / 2 - 0.012], [x + u * l, Y - 0.05, z + p / 2], [x + u * l, y, z + p / 2 + 0.006]][k]; }, N = [U, U, [0, 1, 1], Z, Z], K = [c, clair, ton(coul, 1.16), c, bas];
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) m.pan(P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1), N[k], N[k], N[k + 1], N[k + 1], K[k], K[k], K[k + 1], K[k + 1]);
  for (const [i, s] of [[0, -1], [n, 1]]) { const W = [s, 0, 0], q = P(i, 0); m.pan([q[0], y, z - p / 2], [q[0], y, z + p / 2], P(i, 3), q, W, W, W, W, bas, bas, c, c); }
}
/** Clou à tête ronde. */
const clou = (m, x, y, z, r, c) => { const a = ton(c, 0.55), b = ton(c, 1.5), n = 5; for (let i = 0; i < n; i++) { const u = (i / n) * 2 * PI, v = ((i + 1) / n) * 2 * PI, U = [Math.cos(u), Math.sin(u), 0.25], W = [Math.cos(v), Math.sin(v), 0.25]; m.facette([x + U[0] * r, y + U[1] * r, z], [x + W[0] * r, y + W[1] * r, z], [x, y, z + r * 0.75], U, W, Z, a, a, b); } };

/**
 * Porte à deux vantaux d'ais cloués, au fond de son embrasure, sous un arc de pierre. Deux pièces : le bas, étiré à la largeur et à la
 * hauteur voulues, et l'arc, qui ne suit que la largeur. Dans un chantier à séries, toutes les portes se partagent ainsi quelques modèles.
 */
export function porteCreusee(B, x, l, h, coul, cadre) {
  const R = l / 2, H = h + R, g = grain(B, x, h, 0), t = grain(B, x, h, 0, 1), creuse = creuser(B, x, 0, l, H), av = creuse ? 0 : 0.2, z = creuse ? -0.24 : 0.03, pierre = roche(cadre), g0 = B.g;
  g0.seul((m) => { embrasure(m, x, 0, l, H, av + 0.004, z, melange(cadre, C.sable, 0.4), OMBRE, { cintre: true, bas: false }); if (creuse) ecoincons(m, x, 0, l, H, 0.004, ton(pierre, 0.8)); });
  g0.lointain((m) => { embrasure(m, x, 0, l, H, av, z, ton(cadre, 0.8), ton(coul, 0.8), { cintre: true, bas: false }); if (creuse) ecoincons(m, x, 0, l, H, 0, ton(cadre, 0.85)); });
  if (!B.series) { basDePorte(B, x, l, h, coul, pierre, creuse, g, t); arcDePorte(B, x, h, R, coul, pierre, creuse, g, t); return; }
  const L0 = 1.35, h0 = 1.9, n = creuse ? 'creusée' : 'saillante', k = l / L0; // le hasard de chaque modèle vient de son rang
  B.series.poser(B, `porte ${n}`, { x, ech: [k, h / h0, 1], variantes: 3, hasard: g }, coul, pierre, (b, c, p) => basDePorte(b, 0, L0, h0, c, p, creuse, grain(b, 0, 1, 0), grain(b, 0, 1, 0, 1)));
  B.series.poser(B, `arc ${n}`, { x, y: h, ech: [k, k, 1], variantes: 2, hasard: t }, coul, pierre, (b, c, p) => arcDePorte(b, 0, 0, L0 / 2, c, p, creuse, grain(b, 0, 1, 0), grain(b, 0, 1, 0, 1)));
}
/** Piédroits, seuil, ais et ferrures, du sol à la naissance de l'arc. */
function basDePorte(B, x, l, h, coul, pierre, creuse, g, t) {
  const d = B.d, R = l / 2, k = 0.26, z = creuse ? -0.24 : 0.03, e = creuse ? 0.1 : 0.2, haut = (n) => 0.24 + 0.17 * Math.abs(Math.sin(n * 2.7 + g * 9)); // assises de tailles mêlées
  for (const s of [-1, 1]) {
    d.lointain((m) => m.boite(x + s * (R + k / 2), 0, e / 2, k, h, e, ton(pierre, 0.8), { haut: pierre, faces: 'EOS', plein: true }));
    d.seul((m) => { for (let y = 0, n = s + 3; y < h - 0.02; n += 2) { let q = Math.min(haut(n), h - y); if (h - y - q < 0.12) q = h - y; const w = k + (Math.sin(n * 3.1 + t * 7) > 0.1 ? 0.07 : 0), v = 0.012 * Math.sin(n * 7.7 + g * 20); m.boite(x + s * (R + w / 2), y + 0.004, e / 2 + v / 2, w, q - 0.008, e + v, ton(veine(pierre, n, g), y < 0.3 ? 0.72 : 0.95), { haut: veine(pierre, n, g), faces: 'EOS', plein: true, arr: 0.022 }); y += q; } });
  }
  d.seul((m) => marcheUsee(m, x, 0, 0.17 + z * 0.5, l + 0.5, 0.12, 0.5 - z, ton(pierre, 0.9))); d.lointain((m) => m.boite(x, 0, 0.2, l + 0.7, 0.12, 0.42, ton(pierre, 0.95), { faces: 'SH' }));
  d.seul((m) => ais(m, x, R, z, coul, g, (q) => 0.115 + 0.012 * Math.abs(q), () => h, 0.6));
  const guichet = g > 0.62 ? 1 : 0, zv = z + 0.036, FER = de(0x716050, 'metal'); // parfois un guichet dans le grand battant
  B.f.seul((m) => {
    m.boite(x, 0.12, zv, 0.055, h - 0.12, 0.035, ton(coul, 0.75), { faces: 'EOS', arr: 0.013 }); // battement
    for (const s of [-1, 1]) for (const Y of [0.42, 1.02, h - 0.12]) { m.boite(x + s * R * 0.55, Y, zv + 0.004, R * 0.84, 0.05, 0.018, FER, { faces: 'SHB', arr: .004, haut:ton(FER,1.32) }); for (let i = 0; i < 4; i++) clou(m, x + s * R * (0.22 + i * 0.22), Y + 0.025, zv + 0.016, 0.021, FER); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (const Y of [0.72, h - 0.42 + 0.0]) if (Math.sin(i * 9 + s * 3 + Y * 7 + g * 50) > -0.8) clou(m, x + s * R * (0.3 + i * 0.24), Y + (i === 1 ? 0.07 : 0), zv + 0.004, 0.024, FER);
    for (const s of [-1,1]) for(const Y of [.42,h-.12]) {
      m.tour(x+s*R*.964,Y-.034,zv+.014,[[.019,0],[.028,.01],[.028,.11],[0,.125]],6,FER);
    }
    if (guichet) { const u = x + R * 0.5, w = R * 0.62; for (const [X, Y, a, b] of [[u - w / 2, 0.3, 0.022, 1.12], [u + w / 2, 0.3, 0.022, 1.12], [u, 1.41, w + 0.022, 0.022]]) m.boite(X, Y, zv + 0.002, a, b, 0.014, ton(coul, 0.45), { faces: 'EOSHB', arr: 0 }); }
    // Heurtoir : platine et anneau de laiton, un seul des deux est encore là une fois sur trois
    for (const s of t > 0.66 ? [1] : [-1, 1]) { const X = x + s * R * 0.24, Y = 1.24, L = C.laiton; m.pose(X, Y, zv, 0, PI / 2); m.tour(0, 0, 0, [[0.05, 0, ton(L, 0.6)], [0.044, 0.014, L], [0, 0.03, ton(L, 1.2)]], 7, L); m.fin(); const q = (i) => { const a = (i / 7) * 2 * PI; return [X + Math.sin(a) * 0.052, Y - 0.045 + Math.cos(a) * 0.052, zv + 0.034 - 0.008 * Math.cos(a)]; }; for (let i = 0; i < 7; i++) m.poutre(q(i), q(i + 1), 0.018, L, L); }
  });
}
/** Ce qui est au-dessus de la naissance de l'arc, à la hauteur `h` : voussoirs, haut des ais, battement. */
function arcDePorte(B, x, h, R, coul, pierre, creuse, g, t) {
  const z = creuse ? -0.24 : 0.03, zv = z + 0.036;
  arcDePierre(B.d, { x, hn: h, R, S: R + 0.26, z: 0, ep: creuse ? 0.1 : 0.2, blocs: 9 + 2 * Math.round(t), coul: (i) => veine(pierre, i + 11, g), simple: (i) => ton(pierre, 0.93 + (i * 5 % 3) * 0.04) });
  B.d.seul((m) => ais(m, x, R, z, coul, g, () => h, (u) => h + Math.sqrt(Math.max(0, R * R - u * u)), 1)); B.f.seul((m) => m.boite(x, h, zv, 0.055, R - 0.04, 0.035, ton(coul, 0.75), { faces: 'EOS', arr: 0.013 }));
}
/** Ais inégaux des deux vantaux et leurs jours, de bas(q) à tete(u) ; `pied` : clarté du bas. */
function ais(m, x, R, z, coul, g, bas, tete, pied) {
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const q = Math.sin(i * 4.1 + s + g * 30), a = 0.012 + (R - 0.012) * (i / 4) + 0.004, b = 0.012 + (R - 0.012) * ((i + 1) / 4) - 0.004 + (i < 3 ? 0.006 * q : 0), zz = z + 0.03 + 0.006 * q, c = ton(coul, 0.92 + 0.13 * q), c0 = ton(c, pied), u0 = x + s * a, u1 = x + s * b, y0 = bas(q), c1 = ton(c, 1.25);
    m.pan([u0, y0, zz], [u1, y0, zz], [u1, tete(b), zz], [u0, tete(a), zz], Z, Z, Z, Z, c0, c0, c, c); for (const [u, w, o] of [[u0, a, -s], [u1, b, s]]) if (tete(w) - y0 > 0.02) m.pan([u, y0, zz], [u, tete(w), zz], [u + o * 0.006, tete(w), zz - 0.03], [u + o * 0.006, y0, zz - 0.03], [o, 0, 0.6], [o, 0, 0.6], [o, 0, 0], [o, 0, 0], c1, c1, ton(c, 0.3), ton(c, 0.3));
  }
}
/** Arc de pierre : voussoirs séparés par de vrais joints, dont le nu bouge ; de loin, une bande. */
export function arcDePierre(m, { x, hn, R, S, z, ep, blocs, coul, simple = coul }) {
  const p = (t, r, zz) => { const a = PI * (1 - t); return [x + Math.cos(a) * r, hn + Math.sin(a) * r, zz]; }, n = (t, s = 1) => { const a = PI * (1 - t); return [s * Math.cos(a), s * Math.sin(a), 0]; };
  m.seul((q) => {
    for (let i = 0; i < blocs; i++) {
      const c = coul(i), v = 0.005 * Math.sin(i * 7.3 + x * 3), Zv = z + ep + v, S1 = S + 0.007 * Math.sin(i * 4.9 + x), b = 0.009, cb = ton(c, 0.77), t0 = i / blocs, t1 = (i + 1) / blocs, bt = b / ((R + S) / 2) / PI, sub = 2;
      for (let j = 0; j < sub; j++) { const u = t0 + (t1 - t0) * (j / sub), w = t0 + (t1 - t0) * ((j + 1) / sub), ui = j ? u : u + bt, wi = j < sub - 1 ? w : w - bt; q.pan(p(ui, R + b, Zv), p(wi, R + b, Zv), p(wi, S1 - b, Zv), p(ui, S1 - b, Zv), Z, Z, Z, Z, c); q.pan(p(u, R, Zv - b), p(w, R, Zv - b), p(wi, R + b, Zv), p(ui, R + b, Zv), n(u, -1), n(w, -1), Z, Z, cb, cb, c, c); q.pan(p(u, S1, Zv - b), p(w, S1, Zv - b), p(wi, S1 - b, Zv), p(ui, S1 - b, Zv), n(u), n(w), Z, Z, c); q.pan(p(u, R, z), p(w, R, z), p(w, R, Zv - b), p(u, R, Zv - b), n(u, -1), n(w, -1), n(w, -1), n(u, -1), ton(c, 0.6), ton(c, 0.6), cb, cb); q.pan(p(u, S1, z), p(w, S1, z), p(w, S1, Zv - b), p(u, S1, Zv - b), n(u), n(w), n(w), n(u), cb); }
      // Le dos suit les mêmes subdivisions que l'intrados.
      const arriere = [0,0,-1];
      for(let j=0;j<sub;j++) {
        const a=t0+(t1-t0)*j/sub,b=t0+(t1-t0)*(j+1)/sub;
        q.pan(p(a,R,z),p(b,R,z),p(b,S1,z),p(a,S1,z),arriere,arriere,arriere,arriere,ton(c,.9));
      }
      for (const [t, ti, s] of [[t0, t0 + bt, -1], [t1, t1 - bt, 1]]) { const a = PI * (1 - t), N = [-s * -Math.sin(a), -s * Math.cos(a) * 1, 0], K = ton(c, 0.72); q.pan(p(t, R, Zv - b), p(t, S1, Zv - b), p(ti, S1 - b, Zv), p(ti, R + b, Zv), N, N, Z, Z, cb, cb, c, c); q.pan(p(t, R, z), p(t, S1, z), p(t, S1, Zv - b), p(t, R, Zv - b), N, N, N, N, K, K, cb, cb); }
    }
    // Les lits radiaux coïncident. Le chanfrein de chaque pierre dessine le joint.
  });
  m.lointain((q) => { for (let i = 0; i < blocs; i++) { const u = i / blocs, v = (i + 1) / blocs; q.quad(p(u, R, z + ep), p(v, R, z + ep), p(v, S, z + ep), p(u, S, z + ep), simple(i)); } });
}

/** Ce qu'on devine derrière la grille : une étagère et ses pots, un rideau tiré, une lampe pendue, un volet intérieur. */
function penombre(B, x, y, l, h, z, coul, g, t) {
  const f = B.f, a = l / 2; f.seul((m) => {
    if (t < 0.42) { const Y = y + h * (0.3 + 0.2 * g); m.boite(x, Y, z + 0.1, l + 0.24, 0.028, 0.16, ton(C.bois, 1.2), { faces: 'SHB', arr: 0 }); for (let i = 0; i < 3; i++) { const q = Math.abs(Math.sin(i * 5.1 + g * 30)); if (q < 0.2) continue; const e = 0.55 + 0.5 * q, c = [0xb87a58, 0x7f9a8c, 0xcab48a, 0x9a6a48][Math.floor(q * 3.99)]; m.tour(x - a * 0.62 + i * a * 0.62, Y + 0.028, z + 0.11, [[0.04 * e, 0, ton(c, 0.8)], [0.075 * e, 0.07 * e, ton(c, 1.3)], [0.034 * e, 0.17 * e, c], [0.05 * e, 0.21 * e, ton(c, 1.5)], [0.01, 0.2 * e, OMBRE]], 8, c); } }
    else if (t < 0.72) { const n = 7, c = ton([0xa8654f, 0xc9b68e, 0x6c8494, 0xb08d56][Math.floor(g * 3.99)], 1.15), s = g > 0.5 ? 1 : -1, w = l * (0.42 + 0.3 * g), X = (i) => x + s * (a + 0.05 - (i / n) * w), D = (i, v) => z + 0.16 + 0.03 * Math.sin(i * 2.4 + g * 9) * (0.6 + 0.4 * v), W = (v) => 1 - 0.16 * Math.sin(v * 3) * g; for (let i = 0; i < n; i++) { const q = (k, v) => [x + s * (a + 0.05 - (k / n) * w * W(v)), y + h + 0.05 - v * (h + 0.1), D(k, v)], N = (k) => [-s * 0.9 * Math.cos(k * 2.4 + g * 9), 0, 0.7], c0 = ton(c, 0.75 + 0.35 * Math.sin(i * 2.4 + g * 9)), c1 = ton(c, 0.75 + 0.35 * Math.sin((i + 1) * 2.4 + g * 9)); for (const [v, w2] of [[0, 0.5], [0.5, 1]]) m.pan(q(i, v), q(i + 1, v), q(i + 1, w2), q(i, w2), N(i), N(i + 1), N(i + 1), N(i), c0, c1, c1, c0); } }
    else if (t < 0.88) { const X = x + a * (g - 0.5), Y = y + h * 0.52; m.poutre([X, y + h + 0.05, z + 0.17], [X, Y + 0.12, z + 0.17], 0.01, C.fer); m.tour(X, Y, z + 0.17, [[0.02, 0, C.laiton], [0.07, 0.04, ton(C.laiton, 1.3)], [0.075, 0.075, ton(C.laiton, 1.6)], [0.05, 0.07, OMBRE], [0, 0.05, OMBRE]], 9, C.laiton); }
    else for (let i = 0; i < 3; i++) m.boite(x - a + (i + 0.5) * l * 0.16, y - 0.02, z + 0.12 + 0.004 * i, l * 0.155, h + 0.04, 0.02, ton(coul, 0.8 + 0.12 * i), { faces: 'EOS', arr: 0 });
  });
}

/**
 * Fenêtre : embrasure, dormant de bois, linteau, appui en pente, grille forgée, claustra ou volets, et la pénombre derrière.
 * genre : 'grille' | 'claustra' | 'volets' | 'nue' ; par défaut selon l'endroit.
 */
export function fenetre(B, x, y, { l = 0.7, h = 0.95, coul = C.bleu, allumee = false, genre = null } = {}) {
  const a = l / 2, creuse = creuser(B, x, y, l, h), av = creuse ? 0 : 0.11, z1 = creuse ? -0.26 : 0.012, zf = creuse ? -0.5 : 0.012, mur = B.perce?.enduit ?? C.chaux, g = grain(B, x, y, 0), t = grain(B, x, y, 0, 1), k = grain(B, x, y, 0, 2);
  const G = genre ?? (l < 0.5 ? 'grille' : k < 0.46 ? 'grille' : k < 0.66 ? 'claustra' : 'volets');
  B.g.seul((m) => { embrasure(m, x, y, l, h, av, z1, mur, OMBRE); if (creuse) embrasure(m, x, y, l, h, z1, zf, ton(OMBRE, 1.4), OMBRE, { evase: 0.2 }); collier(m, x, y, l, h, creuse ? 0.02 : av, mur); });
  B.g.lointain((m) => { embrasure(m, x, y, l, h, av, creuse ? -0.2 : 0.012, ton(mur, 0.9), C.ombre); if (!creuse) collier(m, x, y, l, h, av, mur); });
  // Chaque foyer a son heure de coucher ; un sur cinq veille toute la nuit (v = 0, voir la matière `lueur`)
  const w = B.monde(x, y, 0), q = Math.abs(Math.sin(w.x * 12.99 + w.z * 78.23 + y) * 43758.5) % 1, v = allumee && q > 0.2 ? 0.05 + (q - 0.2) * 1.18 : 0;
  if (allumee) { const zl = (creuse ? -0.19 : 0.02), feu = (m, zz, b) => { const c = ton(0xffa648, 0.75), d = ton(0xffa648, 0.26); m.quad([x - a - b, y - b, zz, v], [x + a + b, y - b, zz, v], [x + a + b, y + h + b, zz, v], [x - a - b, y + h + b, zz, v], c, c, d, d); }; B.l.lointain((m) => feu(m, zl, 0)); B.l.seul((m) => feu(m, zf + 0.008, creuse ? 0.2 : 0)); if (!v || v > 0.7) B.lampe(x, y + h * 0.4, 0.5, 0.45); }
  if (!B.series) { if (creuse) penombre(B, x, y, l, h, zf, coul, g, t); boiser(B, x, y, l, h, coul, G, creuse, g, t, k); return; }
  const [taille, L0, h0] = l > 0.62 ? ['grande', 0.72, 0.95] : ['petite', 0.57, 0.72], ech = [l / L0, h / h0, 1], T = (b) => [grain(b, 0, 2, 0), grain(b, 0, 2, 0, 1), grain(b, 0, 2, 0, 2)]; // les petits hasards viennent du rang du modèle
  if (creuse) B.d.seul(() => B.series.poser(B, 'pénombre', { x, y, ech, variantes: 6, hasard: t }, coul, null, (b, c) => penombre(b, 0, 0, L0, h0, zf, c, T(b)[0], (b.rang + 0.5) / 6)));
  B.series.poser(B, `fenêtre ${taille} ${G}${creuse ? '' : ' saillante'}`, { x, y, ech, variantes: G === 'volets' ? 4 : 3, hasard: k * 7 % 1 }, coul, null, (b, c) => boiser(b, 0, 0, L0, h0, c, G, creuse, ...T(b)));
}
/** Tout ce qui garnit une baie, devant l'embrasure : linteau, appui, dormant, et selon le genre grille, lattis ou volets. */
function boiser(B, x, y, l, h, coul, G, creuse, g, t, k) {
  const a = l / 2, av = creuse ? 0 : 0.11, z1 = creuse ? -0.26 : 0.012;
  // Linteau : une poutre équarrie à la hache, un peu de travers ; appui de pierre en pente
  const lin = de(0x6e5238, 'bois'), dl = 0.1 + 0.07 * g, inc = (t - 0.5) * 0.03, ze = av + 0.028;
  B.d.seul((m) => { m.pose(x + 0.03 * (g - 0.5), y + h - 0.01, ze - 0.09, 0, 0, inc); m.boite(0, 0, 0, l + 2 * dl, 0.1 + 0.03 * k, 0.18, ton(lin, 0.75), { haut: lin, faces: 'EOSHB', arr: 0.018 }); m.fin(); });
  B.d.lointain((m) => { m.boite(x, y + h, ze - 0.05, l + 2 * dl, 0.11, 0.1, lin, { faces: 'SB' }); m.boite(x, y - 0.075, av + 0.02, l + 0.2, 0.075, 0.12, C.pierreClaire, { faces: 'SH' }); });
  B.d.seul((m) => { const c = rvb(PIERRE), s = ton(PIERRE, 0.62), n = 4, A = (i, j) => { const u = i / n - 0.5, d = 0.006 * Math.sin(i * 3.3 + g * 20); return [[x + u * (l - 0.02), y + 0.012, z1], [x + u * (l + (j ? 0.2 : 0)), y - 0.004 + d, av], [x + u * (l + 0.2), y - 0.022 + d, av + 0.075], [x + u * (l + 0.2), y - 0.045 + d, av + 0.088], [x + u * (l + 0.2), y - 0.09 + d, av + 0.07], [x + u * (l + 0.2), y - 0.1 + d, av - 0.01]][j]; }, N = [[0, 1, 0.1], [0, 1, 0.2], [0, 1, 0.8], Z, [0, -0.6, 1], [0, -1, 0]], K = [ton(c, 0.6), c, ton(c, 1.12), c, s, s]; for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) m.pan(A(i, j), A(i + 1, j), A(i + 1, j + 1), A(i, j + 1), N[j], N[j], N[j + 1], N[j + 1], K[j], K[j], K[j + 1], K[j + 1]); });
  // Dormant
  const zd = creuse ? -0.1 : av - 0.05; B.d.seul((m) => { for (const s of [-1, 1]) m.boite(x + s * (a - 0.022), y, zd, 0.044, h, 0.06, ton(coul, 0.8), { haut: coul, faces: s > 0 ? 'OS' : 'ES', arr: 0 }); m.boite(x, y + h - 0.05, zd, l, 0.045, 0.06, coul, { faces: 'SB', arr: 0 }); });
  const f = B.f, FER = de(0x40372f, 'metal');
  // À mi-distance la baie n'est jamais un trou : quelques barreaux ou brins tiennent en huit triangles
  if (G === 'grille' || G === 'claustra') B.d.lointain((m) => { const c = G === 'grille' ? ton(FER, 1.5) : coul, zz = creuse ? 0.01 : av + 0.012, e = 0.016; for (const u of l > 0.62 ? [-0.27, 0, 0.27] : [-0.2, 0.2]) m.quad([x + u * l - e, y, zz], [x + u * l + e, y, zz], [x + u * l + e, y + h, zz], [x + u * l - e, y + h, zz], c); for (const v of [0.33, 0.68]) m.quad([x - a, y + v * h - e, zz], [x + a, y + v * h - e, zz], [x + a, y + v * h + e, zz], [x - a, y + v * h + e, zz], c); });
  if (G === 'grille') f.seul((m) => { // barreaux ronds, bombés vers la rue, passés dans deux traverses
    const n = l > 0.62 ? 5 : 4, saillie = 0.05 + 0.07 * t, zz = av + 0.012, bosse = (u) => zz + saillie * Math.sin(PI * Math.min(1, u * 1.25)) ** 0.6; for (let i = 0; i < n; i++) { const X = x - a + 0.05 + (i / (n - 1)) * (l - 0.1), d = 0.006 * Math.sin(i * 9 + g * 9), pt = (u) => [X + d * u, y + 0.01 + u * (h - 0.03), u === 0 || u === 1 ? zz - 0.03 : bosse(u)], U = [0, 0.12, 0.4, 0.72, 1]; for (let j = 0; j < 4; j++) m.poutre(pt(U[j]), pt(U[j + 1]), 0.021, FER, FER); }
    for (const u of [0.24, 0.52, 0.8]) m.boite(x, y + u * h, bosse(u), l - 0.03, 0.026, 0.012, ton(FER, 1.3), { faces: 'SHB', arr: 0 });
  }); else if (G === 'claustra') f.seul((m) => { // lattis de bois tourné : losanges, un ou deux brins manquent
    const zz = creuse ? -0.045 : av - 0.02, n = Math.round(l / 0.115), nh = Math.round(h / 0.115); for (let i = 1; i < n; i++) if (i !== Math.floor(t * n * 1.6)) m.poutre([x - a + (i / n) * l, y, zz], [x - a + (i / n) * l + 0.006 * Math.sin(i * 5), y + h, zz], 0.022, ton(coul, 0.9), coul); for (let j = 1; j < nh; j++) if (j !== Math.floor(g * nh * 1.7)) m.poutre([x - a, y + (j / nh) * h, zz + 0.017], [x + a, y + (j / nh) * h, zz + 0.017], 0.022, ton(coul, 1.12), ton(coul, 1.12));
  });
  if (G === 'volets') for (const s of [-1, 1]) { // un battant contre le mur, l'autre à peine entrouvert
    const ouvert = s > 0 === g > 0.4 ? 2.55 + 0.35 * t : 0.35 + 0.75 * k, L = a - 0.02; if (g < 0.12 && s > 0) continue; B.pose(x + s * (a - 0.02), y + 0.02, av - 0.01 + 0.03, s * ouvert, 0, 0.012 * s);
    B.d.lointain((m) => m.quad([Math.min(0, -s * L), 0, 0], [Math.max(0, -s * L), 0, 0], [Math.max(0, -s * L), h - 0.05, 0], [Math.min(0, -s * L), h - 0.05, 0], ton(coul, 0.8), ton(coul, 0.8), coul, coul));
    B.d.seul((m) => { for (let i = 0; i < 3; i++) m.boite(-s * L * (i + 0.5) / 3, 0.008 * Math.sin(i * 4 + g * 20), 0, L / 3 - 0.006, h - 0.05, 0.026, ton(coul, 0.78 + 0.1 * Math.sin(i * 3 + t * 20)), { haut: ton(coul, 0.96 + 0.1 * Math.sin(i * 3 + t * 20)), faces: 'EOSNH', arr: 0 }); for (const u of [0.16, 0.76]) for (const c of [-1, 1]) m.boite(-s * L * 0.5, u * h, c * 0.02, L * 0.92, 0.055, 0.016, ton(coul, 0.72), { faces: c > 0 ? 'SHB' : 'NHB', arr: 0 }); }); B.fin();
  }
}
/** Bourrelet d'enduit autour d'une baie posée sur un mur plein : il s'épaissit et meurt doucement dans le mur. */
function collier(m, x, y, l, h, av, mur) {
  const a = l / 2, e = av < 0.05 ? 0.09 : 0.13, c = ton(mur, 0.94), s = ton(mur, 0.86), P = [[-a, 0, -1, -1], [a, 0, 1, -1], [a, h, 1, 1], [-a, h, -1, 1]], pas = m.simple ? [[0, av, 0], [e, 0.002, 1]] : [[0, av, 0], [0.05, av * 0.94, 0.4], [e * 0.8, av * 0.3, 1], [e * 1.25, 0.002, 0.2]];
  for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4], N = [(p[2] + q[2]) / 2, (p[3] + q[3]) / 2]; for (let j = 0; j < pas.length - 1; j++) { const [d0, z0, n0] = pas[j], [d1, z1, n1] = pas[j + 1], pt = (r, d, z) => [x + r[0] + r[2] * d, y + r[1] + r[3] * d, z], nn = (n) => [N[0] * n, N[1] * n, 1]; m.pan(pt(p, d0, z0), pt(q, d0, z0), pt(q, d1, z1), pt(p, d1, z1), nn(n0), nn(n0), nn(n1), nn(n1), c, c, j ? s : c, j ? s : c); } }
}

/** Petite niche creusée : cintrée ou droite, fond d'enduit dans l'ombre. Répond faux si le mur est plein : à l'appelant de la peindre. */
export function niche(B, x, y, l, h, mur, { cintre = true, prof = 0.2, fond = null } = {}) {
  if (!creuser(B, x, y, l, h)) return false;
  for (const f of ['seul', 'lointain']) B.g[f]((m) => { embrasure(m, x, y, l, h, 0, -prof, mur, fond ?? ton(mur, 0.32), { cintre }); if (cintre) ecoincons(m, x, y, l, h, 0.002, ton(mur, 0.88)); });
  return true;
}
