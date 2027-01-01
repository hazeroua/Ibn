// Maisons de la médina : implantation le long des rues, comblement complet des îlots, volumes, façades et toits.
import { boutPoutre } from './charpente.js';
import { C, ton } from './outils.js';
import { EMPRISES, TERRASSES, PIGEONNIER, RUES, distanceRue, dansRect } from './plan.js';
import * as E from './elements.js';
import { coque, tuiles } from './murs.js';
import { tapisPendu } from './accidents.js';
import { attendre } from './baies.js';

const LIM_X = 163.2, LIM_Z = 143.2;
const RESERVES = [...Object.values(EMPRISES), ...TERRASSES.map(t => t.r), PIGEONNIER];
export const ENDUITS = [C.chaux, 0xf1e2c6, 0xefe0c8, 0xe9d2a6, C.sable, 0xdfb579, 0xe6c79a, 0xf6eedd, 0xcea06f, 0xf3dcc4];

/** Points de contrôle d'un rectangle orienté (contour tous les 0,8 m environ). */
function contour(m, retrait = 0) {
  const pts = [], a = m.l / 2 - retrait, b = m.p / 2 - retrait, c = Math.cos(m.a), s = Math.sin(m.a);
  const ajouter = (x, z) => pts.push([m.x + c * x + s * z, m.z - s * x + c * z]);
  const nx = Math.max(1, Math.ceil(m.l / 0.8)), nz = Math.max(1, Math.ceil(m.p / 0.8));
  for (let i = 0; i <= nx; i++) { const x = -a + (i / nx) * 2 * a; ajouter(x, -b); ajouter(x, b); }
  for (let i = 1; i < nz; i++) { const z = -b + (i / nz) * 2 * b; ajouter(-a, z); ajouter(a, z); }
  return pts;
}
const contient = (m, x, z, marge = 0) => {
  const dx = x - m.x, dz = z - m.z, c = Math.cos(m.a), s = Math.sin(m.a);
  return Math.abs(dx * c - dz * s) < m.l / 2 + marge && Math.abs(dx * s + dz * c) < m.p / 2 + marge;
};

/** Champ de distance aux rues, échantillonné tous les demi-mètres. */
function champRues() {
  const pas = 0.5, nx = Math.ceil((2 * 170) / pas) + 1, nz = Math.ceil((2 * 150) / pas) + 1, d = new Float32Array(nx * nz).fill(50);
  for (const r of RUES) for (let i = 0; i < r.p.length - 1; i++) {
    const [ax, az] = r.p[i], [bx, bz] = r.p[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, m = 9;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - m + 170) / pas)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + m + 170) / pas));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz) - m + 150) / pas)), j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz) + m + 150) / pas));
    for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) {
      const x = k * pas - 170, z = j * pas - 150, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      const v = Math.hypot(x - ax - t * dx, z - az - t * dz) - r.l / 2, c = k + j * nx;
      if (v < d[c]) d[c] = v;
    }
  }
  return (x, z) => {
    const u = Math.min(nx - 1.001, Math.max(0, (x + 170) / pas)), v = Math.min(nz - 1.001, Math.max(0, (z + 150) / pas)), i = u | 0, j = v | 0, f = u - i, g = v - j, c = i + j * nx;
    return (d[c] * (1 - f) + d[c + 1] * f) * (1 - g) + (d[c + nx] * (1 - f) + d[c + nx + 1] * f) * g;
  };
}

/** Implante toutes les maisons. Renvoie { maisons, rue(x, z), couvert(x, z) }. */
export function implanter(r) {
  const rue = champRues(), maisons = [], NX = 340, NZ = 300, plein = new Uint8Array(NX * NZ);
  const permis = (m) => { // boucles simples : cette question est posée des centaines de milliers de fois
    const bord = contour(m);
    for (let i = 0; i < bord.length; i++) { const x = bord[i][0], z = bord[i][1]; if (!(Math.abs(x) < LIM_X && Math.abs(z) < LIM_Z && rue(x, z) > 0.04)) return false; for (let k = 0; k < RESERVES.length; k++) if (dansRect(x, z, RESERVES[k], -0.05)) return false; }
    const R = m.l + m.p + 0.1;
    for (let k = 0; k < RESERVES.length; k++) {
      const q = RESERVES[k]; if (!dansRect(m.x, m.z, q, R)) continue;
      if (contient(m, (q[0] + q[1]) / 2, (q[2] + q[3]) / 2) || contient(m, q[0], q[2], -0.05) || contient(m, q[0], q[3], -0.05) || contient(m, q[1], q[2], -0.05) || contient(m, q[1], q[3], -0.05)) return false;
    }
    return true;
  };
  const libre = m => {
    const pts = contour(m, 1.1);
    for (const n of maisons) {
      if (Math.hypot(n.x - m.x, n.z - m.z) > 20) continue;
      if (contient(n, m.x, m.z) || contient(m, n.x, n.z, -1) || pts.some(([x, z]) => contient(n, x, z))) return false;
    }
    return true;
  };
  const poser = m => {
    maisons.push(m); const R = Math.hypot(m.l, m.p) / 2 + 1;
    for (let j = Math.floor(m.z - R + 150); j < m.z + R + 150; j++) for (let i = Math.floor(m.x - R + 170); i < m.x + R + 170; i++)
      if (i >= 0 && j >= 0 && i < NX && j < NZ && contient(m, i - 169.5, j - 149.5, 0.25)) plein[i + j * NX] = 1;
  };
  // 1. Maisons sur rue, façade alignée à peu près, retraits irréguliers.
  const place = { p: [[14, -28], [56, -28], [56, 22], [14, 22]], l: 0.4, nom: 'place' };
  for (const ru of [...RUES, place]) for (let i = 0; i < ru.p.length - 1; i++) for (const cote of [1, -1]) {
    const [ax, az] = ru.p[i], [bx, bz] = ru.p[i + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    const nx = -uz * cote, nz = ux * cote, angle = Math.atan2(-nx, -nz);
    for (let s = -1; s < L;) {
      let pose = null;
      const l0 = r.entre(6.5, 13), p0 = r.entre(8, 13), retrait = r.chance(0.3) ? r.entre(0.2, 0.7) : 0.08;
      for (const [fl, fp] of [[1, 1], [1, 0.75], [0.75, 0.75], [0.7, 0.5], [0.5, 0.5], [0.42, 0.36]]) {
        const l = Math.max(4, l0 * fl), p = Math.max(3.6, p0 * fp), t = s + l / 2, k = ru.l / 2 + retrait + p / 2;
        const m = { x: ax + ux * t + nx * k, z: az + uz * t + nz * k, l: l + 0.5, p, a: angle, facade: true, rue: ru.nom, large: ru.l };
        if (permis(m) && libre(m)) { pose = m; break; }
      }
      if (pose) { poser(pose); s += pose.l - 0.5; } else s += 0.9;
    }
  }
  // 2. Cœurs d'îlots : on comble tout ce qui n'est pas rue, en chevauchant les voisines (mitoyenneté).
  const essais = [[12, 11], [10, 9], [8, 8], [7, 5], [5, 5], [4, 3], [3, 3], [2, 2], [1.4, 1.4]];
  const gain = m => { let n = 0; const R = Math.ceil(Math.hypot(m.l, m.p) / 2); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const a = Math.round(m.x + 169.5) + i, b = Math.round(m.z + 149.5) + j; if (a >= 0 && b >= 0 && a < NX && b < NZ && !plein[a + b * NX] && contient(m, a - 169.5, b - 149.5)) n++; } return n; };
  for (let passe = 0; passe < 2; passe++) for (let j = 3; j < NZ - 3; j++) for (let i = 3; i < NX - 3; i++) {
    if (plein[i + j * NX]) continue;
    const x = i - 169.5, z = j - 149.5;
    if (rue(x, z) < (passe ? 0.35 : 0.9) || Math.abs(x) > LIM_X - 0.5 || Math.abs(z) > LIM_Z - 0.5 || RESERVES.some(q => dansRect(x, z, q, 0.02))) continue;
    // Au bord d'une rue ou de la place, on laisse un simple élargissement plutôt qu'un pilier
    if (rue(x, z) < 1.5 || dansRect(x, z, EMPRISES.place, 2.2)) continue;
    const angle = distanceRue(x, z).angle; let choix = null, note = -1e9;
    for (const [l, p] of essais) {
      for (const [dx, dz] of [[0.42, 0.42], [0, 0], [-0.42, 0.42], [0.42, -0.42], [-0.42, -0.42], [0, 0.42], [0.42, 0]]) {
        const m = { x: x + dx * l, z: z + dz * p, l: l * r.entre(0.94, 1.03), p: p * r.entre(0.94, 1.03), a: angle, facade: false };
        if (!contient(m, x, z) || !permis(m)) continue;
        const n = gain(m) - 0.12 * l * p; if (n > note) { note = n; choix = m; }
      }
    }
    if (choix) poser(choix);
  }
  // 3. Poches fermées : ce qui ne communique pas avec les rues est bouché.
  const vu = new Uint8Array(NX * NZ), file = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (!plein[i + j * NX] && (rue(i - 169.5, j - 149.5) < 0 || dansRect(i - 169.5, j - 149.5, EMPRISES.place))) { vu[i + j * NX] = 1; file.push(i + j * NX); }
  while (file.length) { const c = file.pop(); for (const d of [1, -1, NX, -NX]) { const k = c + d; if (k >= 0 && k < NX * NZ && !plein[k] && !vu[k]) { vu[k] = 1; file.push(k); } } }
  for (let j = 7; j < NZ - 7; j++) for (let i = 7; i < NX - 7; i++) { const x = i - 169.5, z = j - 149.5; if (!plein[i + j * NX] && !vu[i + j * NX] && !RESERVES.some(q => dansRect(x, z, q, 0.02))) poser({ x, z, l: 1.5, p: 1.5, a: 0, facade: false }); }
  maisons.forEach((m, i) => { m.h = hauteur(m, r) + (i % 23) * 0.013; m.i = i; });
  // Rangées par carrés de douze mètres : on ne questionne que les voisines
  const carres = new Map(), AUCUNE = [], cle = (x, z) => Math.floor(z / 12) * 1000 + Math.floor(x / 12);
  for (const m of maisons) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const c = cle(m.x, m.z) + j * 1000 + i; if (!carres.has(c)) carres.set(c, []); carres.get(c).push(m); }
  return { maisons, rue, couvert: (x, z) => { for (const m of carres.get(cle(x, z)) ?? AUCUNE) if (Math.abs(m.x - x) < 12 && Math.abs(m.z - z) < 12 && contient(m, x, z)) return true; return false; } };
}

/** Hauteur selon le quartier : basse près du parcours et à l'ouest du toit du serment, variée ailleurs. */
function hauteur(m, r) {
  const petit = m.l * m.p < 22;
  if (dansRect(m.x, m.z, [-164, -94, 40, 120])) return r.entre(3.5, 6.2);
  if (dansRect(m.x, m.z, [-97, 14, 36, 100])) {
    let h = 5; for (const t of TERRASSES) { const d = Math.max(t.r[0] - m.x, m.x - t.r[1], t.r[2] - m.z, m.z - t.r[3]); if (d < 9) h = Math.min(h + 3, t.h + (r.chance(0.3) ? r.entre(1.5, 2.8) : -r.entre(0.9, 2.4))); }
    return Math.max(3.4, Math.min(h, 9.4));
  }
  const v = r(); if (petit) return r.entre(3.3, 6.4);
  return v < 0.26 ? r.entre(3.5, 4.4) : v < 0.8 ? r.entre(6.2, 7.8) : r.entre(9.2, 10.8);
}

/** Construit une maison (repère local : façade vers +z). */
export function maison(B, m, r, sol, tissusRue = true) {
  B.ici(m.x, m.z).pose(m.x, sol, m.z, m.a);
  if (!m.facade && m.l * m.p < 15) { // recoin : simple volume de raccord
    const k = m.enduit = r.parmi(ENDUITS); B.bloc(0, 0, 0, m.l, m.h, m.p, ton(k, 0.6), { haut: ton(k, 1.02), dessus: ton(C.sable, 0.9) }); B.fin(); return;
  }
  const { l, p, h } = m, tire = r.parmi(ENDUITS), mur = m.mur ?? tire, pied = r.chance(0.35) ? r.parmi([0x8d9997, 0xb08a68, 0xb9c7b0, 0xba8765]) : ton(mur, 0.62), soub = m.facade ? r.entre(0.7, 1.2) : 0.01;
  const a = l / 2, b = p / 2, hp = r.entre(0.45, 0.95), e = 0.26;
  m.enduit = mur; B.perce = attendre(B, m);
  toit(B, m, r, mur, hp, e, pied, soub);
  // Corps plein, puis acrotères
  if (!m.patio) B.solide(0, 0, 0, l, h, p);
  for (const s of [-1, 1]) { B.solide(0, h, s * (b - e / 2), l, hp, e); B.solide(s * (a - e / 2), h, 0, e, hp, p - 2 * e); }
  if (m.facade) facade(B, m, r, mur, tissusRue);
  if (m.isolee) for (const [ry, L, P] of [[Math.PI / 2, p, l], [Math.PI, l, p], [-Math.PI / 2, p, l]]) { // maison isolée : on la voit de tous les côtés
    B.pose(0, 0, 0, ry); B.pose(0, 0, P / 2); const n = Math.floor(L / 3.4), c = r.parmi([C.bleu, C.vertPorte, 0x54859b]);
    for (let i = 0; i < n; i++) { const x = -L / 2 + ((i + 0.5) / n) * L; if (r.chance(0.55)) E.fenetre(B, x, h > 6 ? 4.2 : 1.8, { l: 0.6, h: 0.75, coul: c, allumee: r.chance(0.4) }); }
    if (r.chance(0.4)) for (let i = 0; i < 3; i++) E.jarre(B, -L / 2 + 0.8 + i * 0.65, 0, 0.4, r.entre(0.7, 1.1), r.parmi([C.terre, C.brique])); else if (r.chance(0.5)) E.banc(B, 0, 0.3, 2, mur); B.fin().fin();
  }
  B.perce = null; B.fin();
}

function toit(B, m, r, mur, hp, e, pied, soub) {
  const g = B.g, { l, p, h } = m, i = l / 2 - e, j = p / 2 - e;
  const couvre = r.chance(0.12) ? C.brique : ton(mur, 1.1), solT = r.parmi([ton(C.sable, 0.92), ton(C.chaux, 0.88), ton(0xd8b48a, 0.95), ton(mur, 0.9)]);
  coque(B, { l, p, h, hp, e, mur, pied, soub, facade: m.facade, couvre, i: m.i });
  m.patio = l > 8.6 && p > 8.6 && r.chance(m.facade ? 0.62 : 0.45);
  if (m.patio) return patio(B, m, r, mur, solT, i, j);
  g.quad([-i, h, j], [i, h, j], [i, h, -j], [-i, h, -j], solT, ton(solT, 1.05), solT, ton(solT, 0.92));
  if (l * p < 18) return;
  const v = r();
  if (v < 0.3) edicule(B, r.entre(-i + 1.3, i - 1.3), -j + 1.1, h, mur, r);
  else if (v < 0.42 && l > 7) { const q = Math.min(i, j) * 0.55; g.cylindre(0, h, 0, q + 0.15, 0.35, 10, ton(mur, 0.9), q + 0.15, mur); g.coupole(0, h + 0.35, 0, q, q * 0.85, 10, 4, ton(C.chaux, 0.9), C.blanc); B.rond(0, h, 0, q, q + 0.2); }
  else if (v < 0.62 && l > 6) E.linge(B, [-i + 0.4, h + 1.9, r.entre(-j + 0.6, j - 0.6)], [i - 0.4, h + 1.9, r.entre(-j + 0.6, j - 0.6)], r, r.entier(3, 5), h);
  else if (v < 0.74 && l > 6 && p > 5) E.treille(B, 0, h, 0, Math.min(3.4, l - 2), Math.min(2.6, p - 2), 2.1, r, r.chance(0.6));
  if (r.chance(0.24)) for (let k = 0; k < r.entier(1, 3); k++) E.jarre(B, i - 0.45 - k * 0.6, h, j - 0.5, r.entre(0.6, 1), r.parmi([C.terre, C.brique, C.sable]));
  if (r.chance(0.3)) E.tapis(B, r.entre(-i + 1.2, i - 1.2), h, 0, 1.5, 2.2, r.parmi(E.COULEURS_TISSUS), r.parmi(E.COULEURS_TISSUS), r() * 3);
  // L'ancien aplat de séchage traversait les tapis. Garder les deux
  // tirages pour que les maisons suivantes restent aux mêmes places.
  if (r.chance(.22)) r();
}

/** Petite cage d'escalier en terrasse, avec sa porte. */
function edicule(B, x, z, h, mur, r) {
  const lh = r.entre(2.1, 2.6);
  B.bloc(x, h, z, 2.2, lh, 2.2, ton(mur, 0.85), { haut: ton(mur, 1.04), dessus: ton(mur, 1.1) });
  B.d.quad([x - 0.45, h, z + 1.12], [x + 0.45, h, z + 1.12], [x + 0.45, h + 1.75, z + 1.12], [x - 0.45, h + 1.75, z + 1.12], r.parmi(E.COULEURS_PORTES));
  B.g.boite(x, h + lh, z, 2.4, 0.12, 2.4, ton(mur, 1.1));
}

/** Patio enfoncé d'un niveau : galerie, arbre ou bassin, et de quoi en ressortir. */
function patio(B, m, r, mur, solT, i, j) {
  const g = B.g, { l, p, h } = m, u = l * r.entre(0.2, 0.25), v = p * r.entre(0.2, 0.25), f = h - 2.4;
  const O = [[-i, j], [i, j], [i, -j], [-i, -j]], T = [[-u, v], [u, v], [u, -v], [-u, -v]];
  for (let k = 0; k < 4; k++) {
    const q = (k + 1) % 4;
    g.quad([O[k][0], h, O[k][1]], [O[q][0], h, O[q][1]], [T[q][0], h, T[q][1]], [T[k][0], h, T[k][1]], solT);
    g.quad([T[q][0], f, T[q][1]], [T[k][0], f, T[k][1]], [T[k][0], h, T[k][1]], [T[q][0], h, T[q][1]], ton(mur, 0.5), ton(mur, 0.5), ton(mur, 0.95), ton(mur, 0.95));
    const V = [T[k], T[q]].map(([x, z]) => [x + Math.sign(x) * 0.28, z + Math.sign(z) * 0.28]);
    g.quad([V[0][0], h + 0.05, V[0][1]], [V[1][0], h + 0.05, V[1][1]], [T[q][0], h + 0.05, T[q][1]], [T[k][0], h + 0.05, T[k][1]], C.tuile, ton(C.tuile, 1.2));
    // Les tuiles ont deux chants visibles, côté terrasse et côté vide.
    g.quad([T[q][0],h,T[q][1]],[T[k][0],h,T[k][1]],[T[k][0],h+.05,T[k][1]],[T[q][0],h+.05,T[q][1]],ton(C.tuile,.8));
    g.quad([V[0][0],h,V[0][1]],[V[1][0],h,V[1][1]],[V[1][0],h+.05,V[1][1]],[V[0][0],h+.05,V[0][1]],C.tuile);
  }
  g.quad([-u, f, v], [u, f, v], [u, f, -v], [-u, f, -v], ton(C.pierreClaire, 0.7));
  B.solide(0, 0, 0, l, f, p);
  for (const s of [-1, 1]) { B.solide(0, f, s * (p / 2 + v) / 2, l, 2.4, p / 2 - v); B.solide(s * (l / 2 + u) / 2, f, 0, l / 2 - u, 2.4, 2 * v); }
  B.marches(-u + 0.35, f, v, h - 0.3, v - Math.min(2 * v, 2.6), 0.7, ton(mur, 0.9), true, 0.42);
  if (m.i % 9 === 4) E.palmier(B, 0, f, 0, r.entre(9, 12), r); else if (r.chance(0.55)) E.arbre(B, u * 0.3, f, -v * 0.2, r.entre(3.2, 4.4), r); else { g.boite(0.3, f, 0, 1.1, 0.4, 1.1, C.pierreClaire); B.d.quad([-0.15, f + 0.42, 0.45], [0.75, f + 0.42, 0.45], [0.75, f + 0.42, -0.45], [-0.15, f + 0.42, -0.45], C.eau); }
  for (const s of [-1, 1]) { B.pose(s * u * 0.45, f, -v); B.d.quad([-0.4, 0, 0.03], [0.4, 0, 0.03], [0.4, 1.8, 0.03], [-0.4, 1.8, 0.03], r.parmi(E.COULEURS_PORTES)); B.fin(); }
}

function facade(B, m, r, mur, tissusRue) {
  const { l, p, h } = m, a = l / 2, f = p / 2, etroite = m.large < 3.3;
  B.pose(0, 0, f);
  const cadre = r.parmi([C.pierreClaire, C.pierre, C.brique, C.chaux]), px = l > 5 ? r.entre(-a + 1.7, a - 1.7) * 0.8 : 0;
  m.pris = [[px - 1.25, px + 1.25]]; // tronçons de façade déjà occupés, laissés tranquilles par facades.js
  E.porte(B, px, r, { l: r.entre(1.15, 1.6), h: r.entre(1.75, 2.1), cadre });
  let libre = [[-a + 0.5, px - 1.4], [px + 1.4, a - 0.5]].filter(([x, y]) => y - x > 0.9);
  const boiserie = r.parmi([C.bleu, C.vertPorte, C.bois, C.boisClair, 0x54859b]);
  // Étage : encorbellement, moucharabiehs, fenêtres
  if (h > 6 && !/Escalier/.test(m.rue)) {
    let z = 0;
    if (l > 6.5 && !/saut|Planches/.test(m.rue) && r.chance(0.34)) {
      z = etroite ? 0.4 : 0.65; const y = 3.35, L = l * r.entre(0.45, 0.75), x = r.entre(-1, 1) * (l - L) * 0.4;
      B.g.boite(x, y, z / 2, L, h - y + 0.1, z, ton(mur, 0.8), { haut: ton(mur, 1.05), faces: 'EOSHB' });
      for (let i = 0, n = Math.round(L / 0.7); i <= n; i++) B.d.poutre([x - L / 2 + 0.12 + (i / n) * (L - 0.24), y - 0.08, -0.1], [x - L / 2 + 0.12 + (i / n) * (L - 0.24), y - 0.08, z + 0.14], 0.15, C.boisSombre);
      B.solide(x, y, z / 2, L, h - y, z);
      B.pose(x, 0, z); E.moucharabieh(B, 0, 4.1, { l: Math.min(2, L - 0.8), p: 0.35, coul: boiserie }); B.fin();
    } else {
      const n = Math.max(1, Math.floor(l / 2.9)), grande = r.chance(0.55) ? r.entier(0, n - 1) : -1;
      for (let i = 0; i < n; i++) {
        const x = -a + ((i + 0.5) / n) * l;
        if (i === grande) E.moucharabieh(B, x, 3.95, { l: r.entre(1.2, 1.7), p: etroite ? 0.4 : 0.6, coul: boiserie });
        else if (r.chance(0.85)) E.fenetre(B, x, 4.3, { coul: boiserie, allumee: r.chance(0.35) });
      }
    }
    if (h > 9) for (let i = 0, n = Math.max(1, Math.floor(l / 3)); i < n; i++) if (r.chance(0.8)) E.fenetre(B, -a + ((i + 0.5) / n) * l, 7.5, { l: 0.6, h: 0.7, coul: boiserie, allumee: r.chance(0.3) });
    if (r.chance(0.5)) B.d.boite(0, 3.3, 0.05, l, 0.14, 0.1, ton(cadre, 0.95), { faces: 'SHB' });
  }
  // Corniche de tuiles ou de rondins
  const v = r();
  if (v < 0.22) tuiles(B, a, h - 0.14);
  else if (v < 0.5) for (let i = 0, n = Math.round(l / 0.9); i < n; i++) boutPoutre(B, -a + ((i + 0.5) / n) * l, h - 0.35, 0.41, 0.15);
  // Rez-de-chaussée : au plus un gros élément par travée libre
  for (const [x0, x1] of libre) {
    const c = (x0 + x1) / 2, L = x1 - x0, k = r(), pris = (u, v = u) => m.pris.push([c - u, c + v]);
    if (k < 0.2) pris(0.5); else if (k < 0.34 && L > 1.5) pris(Math.min(L, 2.4) / 2); else if (k < 0.5 && L > 1.2) m.pris.push([x0, x0 + 0.75 + Math.min(2, L / 0.65) * 0.66]); else if (k < 0.6 && L > 1.4) pris(0.45, 1.1); else if (k < 0.7 && L > 2.6 && !etroite) pris(1.3); else if (k >= 0.7 && k < 0.88 && L > 1) pris(0.7);
    if (k < 0.2) E.fenetre(B, c, 1.55, { l: 0.55, h: 0.7, coul: boiserie, allumee: r.chance(0.5) });
    else if (k < 0.34 && L > 1.5) E.banc(B, c, 0.27, Math.min(L, 2.4), mur);
    else if (k < 0.5 && L > 1.2) for (let i = 0; i < Math.min(3, L / 0.65); i++) E.jarre(B, x0 + 0.4 + i * 0.66, 0, 0.36, r.entre(0.7, 1.15), r.parmi([C.terre, C.brique, 0xc5916a]));
    else if (k < 0.6 && L > 1.4) { E.caisse(B, c, 0, 0.4, 0.75, 0.55, 0.6, C.boisClair, r.entre(-0.2, 0.2)); E.panier(B, c + 0.75, 0, 0.36, 0.3, 0.4, C.paille, r.parmi([C.olive, C.safran, C.grenat])); B.solide(c, 0, 0.35, 0.8, 0.55, 0.6); }
    else if (k < 0.7 && L > 2.6 && !etroite) E.fontaineMurale(B, c);
    else if (k < 0.8 && L > 1) { E.pot(B, c, 0, 0.32, 0.29, 0.42); E.arbre(B, c, 0.3, 0.32, r.entre(1.5, 2.1), r, 'oranger'); }
    else if (k < 0.88 && L > 1.2) tapisPendu(B, c, L); // dix tapis différents, jamais deux pareils en vue
    if (r.chance(0.4)) r.passer(8); // anciennes briques apparentes : retirées, mais la suite du hasard doit rester la même
  }
  if (r.chance(0.3)) E.auvent(B, px, 3.05, 2.3, etroite ? 0.8 : 1.15, r.parmi([C.grenat, C.bleu, C.terre, C.turquoise]), C.blanc, r);
  if (r.chance(0.36)) E.lanterne(B, px + 1.15, 2.3);
  if (r.chance(0.2) && h > 6) { const x = r.entre(-a + 1, a - 1); B.d.boite(x, 3.7, 0.3, 1.3, 0.05, 0.55, C.bois, { faces: 'EOSHB' }); for (let i = 0; i < 3; i++) E.feuillage(B, x - 0.4 + i * 0.4, 3.9, 0.32, 0.3, r, 1, i % 2 ? 0xac5d70 : C.feuille); }
  if (tissusRue && !/saut|Planches/.test(m.rue) && r.chance(0.17)) { const y = Math.min(h, r.entre(3.9, 5)); E.voile(B, [0, y, 0], [r.entre(-1, 1), y + r.entre(-0.3, 0.3), m.large], r.entre(1.6, 2.6), r.parmi(E.COULEURS_TISSUS)); }
  else if (r.chance(0.12) && h > 6) E.linge(B, [px, 4.6, 0], [px + 0.5, 4.8, m.large], r, 4);
  B.fin();
}

/** Passage voûté (sabat) : une pièce qui enjambe la rue. */
export function sabat(B, x, z, angle, large, r, sol) {
  const L = large + 2.4, P = r.entre(4, 6), mur = r.parmi(ENDUITS), y = 3.7, H = r.entre(3, 3.8);
  B.ici(x, z).pose(x, sol, z, angle);
  for (const s of [-1, 1]) { B.pose(0, 0, s * (P / 2 - 0.3)); B.g.murArc({ l: L, h: y + 0.4, e: 0.6, ouv: large, hn: 2.5, coul: ton(mur, 0.7), haut: mur, brise: 0.6 }); B.fin(); }
  B.g.boite(0, y + 0.4, 0, L, H, P, ton(mur, 0.9), { haut: ton(mur, 1.04), dessus: ton(mur, 0.95), faces: 'EOSNH' }); B.g.seul((m) => m.boite(0, y + 0.15, 0, L - 0.1, 0.5, P - 0.12, ton(mur, 0.86), { faces: 'EOSN', arr: 0 }));
  B.g.quad([-L / 2, y, -P / 2], [L / 2, y, -P / 2], [L / 2, y, P / 2], [-L / 2, y, P / 2], ton(C.boisClair, 0.5));
  for (let i = 0; i < 6; i++) B.d.boite(0, y - 0.14, -P / 2 + 0.8 + i * (P - 1.6) / 5, large, 0.15, 0.15, C.boisSombre, { faces: 'SNB' });
  for (const s of [0, Math.PI]) { B.pose(0, 0, 0, s); B.pose(0, 0, P / 2); if (r.chance(0.6)) E.moucharabieh(B, 0, y + 1, { l: 1.6, p: 0.4 }); else { E.fenetre(B, -0.8, y + 1.2, { allumee: true }); E.fenetre(B, 0.8, y + 1.2, {}); } B.fin().fin(); }
  B.solide(0, y, 0, L, H + 0.4, P);
  E.lanterne(B, 0, y - 0.95, 0);
  B.fin();
}
