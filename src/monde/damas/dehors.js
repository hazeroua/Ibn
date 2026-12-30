/** Damas la nuit, vue de la plaine : rempart enneigé, ville éteinte derrière, neige piétinée, camp à perte de vue. */
import * as THREE from 'three';
import { creerMatiere, MATIERES as m } from '../../coeur/matieres.js';
import { fbm } from '../../coeur/hasard.js';
import { Mailleur, lisse, meler, ton } from './mailleur.js';

export const H_CHEMIN = 12;
const NEIGE = 0xb4c1d2, BOUE = 0x3a3029, PIERRE = 0x857867, PIED = 0x554b41, BOIS = 0x3b2c20, FEUTRE = 0x4d443b, PI2 = Math.PI * 2;
/** Foyers qui bordent le trajet du vieil homme. */
export const FEUX_CHEMIN = [[6.6, 19], [-7, 36], [6.4, 54], [-6.6, 73], [7, 92], [-6.8, 111], [8.4, 126]];

const bruit = (x, z) => Math.sin(x * 0.071 + z * 0.043) * 0.5 + Math.sin(x * 0.031 - z * 0.057 + 2) * 0.7 + Math.sin(x * 0.19 + z * 0.23) * 0.18;
/** Hauteur du sol : exactement 0 au pied du mur, sur le trajet et dans la tente ; ondulé ailleurs, collines au fond. */
export function sol(x, z) {
  const plat = Math.max(lisse(14, 60, Math.abs(x)), lisse(178, 240, z)) * lisse(8, 40, z), d = Math.hypot(x, z - 60);
  return plat * bruit(x, z) * 0.9 + lisse(330, 700, d) * (62 + 34 * Math.sin(x * 0.011 + 1) + 20 * Math.sin(x * 0.027 + z * 0.01) + 9 * Math.sin(x * 0.071) + (d > 330 ? 30 * fbm(x * 0.011 + 3, z * 0.011, 4) + 7 * fbm(x * 0.05, z * 0.05, 3) : 0));
}

/** Demi-largeur de la bande de neige tassée (sol_camp.js) : la plaine s'enfonce dessous. */
export const BANDE = 5.4;
export const AXE = (z) => 1.2 * Math.sin(z * 0.06);
/** Surface réelle de la neige près du chemin, sans les pas ni les ornières : là où se posent objets et traces. */
export function neigeau(x, z) { const b = lisse(9, 7.6, Math.abs(x)); return sol(x, z) + (Math.abs(x) < 9 && z > 2 && z < 141 ? b * (0.03 + fbm(x * 0.8, z * 0.8, 3) * 0.07 * lisse(0.4, 3, Math.abs(x - AXE(z)))) - (1 - b) * 0.05 : 0); }

export function semerFeux(zt, r) {
  const feux = FEUX_CHEMIN.map(([x, z]) => ({ x, y: 0.12, z, taille: 0.95, chemin: true }));
  for (let i = 0; i < 9000 && feux.length < 420; i++) {
    const z = 16 + Math.pow(r(), 1.35) * 420, x = (r() * 2 - 1) * (70 + z * 0.75), e = 7 + z * 0.012;
    if ((Math.abs(x) < 13 && z < zt + 14) || Math.hypot(x, z - zt) < 25 || feux.some((f) => Math.abs(f.x - x) < e && Math.hypot(f.x - x, f.z - z) < e)) continue;
    feux.push({ x, y: sol(x, z) + 0.1, z, taille: (0.6 + 0.45 * r()) * (1 + z / 500) });
  }
  return feux;
}

/** Plaine : grille large, et bande fine le long du trajet, creusée de pas et d'ornières. `trou` : centre et rayon de la tente. */
export function plaine(feux, trou, r) {
  const M = new Mailleur().matiere(m.neige), proches = feux.filter((f) => Math.abs(f.x) < 70 && f.z < 230), axe = AXE;
  const couleur = (x, y, z) => {
    let b = (1 - lisse(1.2, 5, Math.abs(x - axe(z)) + fbm(x * 0.6, z * 0.6, 3) * 2.2)) * 0.98 * (1 - lisse(144, 156, z)); for (const f of proches) { const d = Math.hypot(f.x - x, f.z - z); if (d < 5) b = Math.max(b, 1 - lisse(1.1, 4.2, d + fbm(x, z, 2) * 0.9)); }
    return meler(ton(NEIGE, 0.9 + 0.12 * fbm(x * 0.2, z * 0.2, 3)), BOUE, b * 0.9);
  };
  const X = (u) => { const q = u * 2 - 1; return Math.sign(q) * Math.pow(Math.abs(q), 2.1) * 760; }, Z = (v) => 1.5 + Math.pow(v, 1.9) * 780;
  M.nappe(170, 120, (u, v) => { const x = X(u), z = Z(v), dedans = Math.abs(x) < 8.4 && z > 2 && z < 140.5 ? 0.25 : Math.hypot(x, z - trou.z) < trou.r + 1 ? 0.3 : 0; return [x, sol(x, z) - dedans, z]; }, couleur, { envers: true, uv: (u, v) => [X(u), Z(v)] });
  const pas = new Map(), cle = (i, j) => i * 4096 + j; for (let k = 0; k < 900; k++) { const z = 3 + r() * 137, x = axe(z) + (r() + r() - 1) * 3.2; pas.set(cle(Math.round((x + 9) / 0.3), Math.round(z / 0.33)), 0.05 + 0.05 * r()); }
  const nx = 60, nz = 418; M.nappe(nx, nz, (u, v) => {
    const x = (u * 2 - 1) * 9, z = 2 + v * 139, bord = lisse(9, 7.6, Math.abs(x)), orn = [0.72, -0.72].reduce((s, d) => s + Math.exp(-(((x - 2.7 - d - 1.1 * Math.sin(z * 0.045)) / 0.16) ** 2)), 0);
    return [x, sol(x, z) + bord * (0.03 + fbm(x * 0.8, z * 0.8, 3) * 0.07 * lisse(0.4, 3, Math.abs(x - axe(z))) - (pas.get(cle(Math.round((x + 9) / 0.3), Math.round(z / 0.33))) ?? 0) - orn * 0.06) - (1 - bord) * 0.05 - 0.3 * (1 - lisse(BANDE - 2.7, BANDE - 2.0, Math.abs(x))) - (Math.hypot(x, z - trou.z) < trou.r + 0.12 ? 0.35 : 0), z];
  }, couleur, { envers: true, uv: [18, 139] });
  return M;
}

const pierres = (x, y) => ton(meler(PIED, PIERRE, lisse(0, 9, y + fbm(x * 0.15, y * 0.3, 2) * 5)), 0.72 + 0.5 * (fbm(x * 0.35 + 9, y * 0.5, 3) * 0.5 + 0.5));

/** Rempart le long de x, face extérieure en z = 2. */
export function rempart(M, r) {
  const D = 150, C = 14, froid = (y) => ton(NEIGE, 0.9 + 0.08 * Math.sin(y));
  M.matiere(m.pierre).nappe(150, 10, (u, v) => { const x = (u * 2 - 1) * D, y = v * C; return [x, y, 2 + 0.5 * (1 - v) ** 3 + 0.05 * fbm(x * 0.4, y * 0.4, 2) - 0.0 * v]; }, (x, y) => pierres(x, y));
  M.boite(0, 0, -2.4, 2 * D, H_CHEMIN + 0.9, 0.6, PIED, { k: 0.05, n: 20 }); M.matiere(m.neige).boite(0, H_CHEMIN - 0.4, -0.4, 2 * D, 0.4, 3.6, froid(1), { k: 0.08, n: 30 });
  M.matiere(m.pierre_taillee); M.boite(0, H_CHEMIN, 1.7, 2 * D, C - H_CHEMIN, 0.6, ton(PIERRE, 0.8), { k: 0.04, n: 40 }); M.matiere(m.neige).boite(0, C - 0.02, 1.72, 2 * D, 0.1, 0.68, froid(2), { k: 0.05, n: 40 });
  // Mâchicoulis
  M.matiere(m.pierre_taillee).boite(0, C - 0.4, 2.2, 2 * D, 0.4, 0.55, ton(PIERRE, 0.85), { k: 0.05, n: 40 }); for (let x = -70; x <= 70; x += 2.2) if (Math.abs(x) > 3) M.boite(x, C - 1.3, 2.2, 0.46, 0.95, 0.46, ton(PIED, 0.95), { k: 0.06 });
  for (const x of [-27, 27, -62, 62, -100, 100, -138, 138]) {
    const h = 19; M.matiere(m.pierre).nappe(48, 10, (u, v) => { const a = -u * PI2, q = 5.6 + 0.5 * (1 - v) ** 3, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.pow(Math.abs(c) ** 7 + Math.abs(s) ** 7, 1 / 7); return [x + c * k * q, v * h, 1.5 + s * k * q * 0.85]; }, (X, y, z) => pierres(X + z * 2, y), { fermeU: true });
    M.boite(x, h - 0.05, 1.5, 12, 0.5, 10.4, PIERRE, { k: 0.08 }); M.matiere(m.neige).boite(x, h + 0.42, 1.5, 11.7, 0.18, 10.1, froid(x), { k: 0.09 });
    for (const y of [6.8, 12.8]) M.matiere(m.pierre).boite(x, y, 1.5 + 5.62 * 0.85, 0.3, 2, 0.1, 0x0c0b0b, { k: 0.02 });
  }
  // Congères au pied du mur
  M.matiere(m.neige).nappe(170, 5, (u, v) => { const x = (u * 2 - 1) * D, h = (0.55 + 0.6 * (fbm(x * 0.13, 3, 3) * 0.5 + 0.5)) * lisse(1.2, 4, Math.abs(x)); return [x, h * (1 - v) ** 1.6 - 0.05, 2.35 + v * (1.4 + h * 1.6)]; }, NEIGE, { envers: true });
  potence(M);
}

/** Merlons coiffés de neige, instanciés. */
export function merlons() {
  const M = new Mailleur().matiere(m.pierre_taillee).boite(0, 0, 0, 1.25, 1.3, 0.62, PIERRE, { k: 0.05, n: 2 }); M.matiere(m.neige).boite(0, 1.26, 0, 1.36, 0.22, 0.74, NEIGE, { k: 0.1, n: 2 });
  const l = []; for (let i = -66; i < 66; i++) { const x = (i + 0.5) * 2.2; if (Math.abs(x) > 1.2 && ![27, 62, 100, 138].some((t) => Math.abs(Math.abs(x) - t) < 5.8)) l.push({ x, y: 14, z: 1.7 }); }
  for (const x of [-27, 27, -62, 62, -100, 100, -138, 138]) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { l.push({ x: x - 5.2 + i * 2.6, y: 19.5, z: 1.5 + s * 4.6 }); if (i && i < 4) l.push({ x: x + s * 5.4, y: 19.5, z: 1.5 - 4.6 + i * 2.3, a: Math.PI / 2 }); }
  return instances(M, l, false);
}

function potence(M) {
  const h = H_CHEMIN; M.matiere(m.bois); const p = (a, b, k) => M.tube([[...a, k], [(a[0] + b[0]) / 2 + 0.02, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, k * 0.97], [...b, k * 0.9]], 10, BOIS);
  for (const s of [-1, 1]) { p([s * 0.62, h, 0.6], [s * 0.62, h + 3.45, 0.9], 0.1); p([s * 0.62, h + 1.2, -0.9], [s * 0.62, h + 3.2, 0.9], 0.07); } p([-0.85, h + 3.3, 0.9], [0.85, h + 3.3, 0.9], 0.1); p([0, h + 3.45, -0.8], [0, h + 3.45, 3.35], 0.1);
  M.matiere(m.neige).tube([[0, h + 3.54, -0.7, 0.05], [0, h + 3.56, 1.2, 0.07], [0, h + 3.54, 3.3, 0.04]], 8, NEIGE);
  M.matiere(m.bois_fonce).poser(0, h + 3.2, 3.1, 0, 0, Math.PI / 2).tour(0, -0.07, 0, [[0.1, 0], [0.15, 0.01], [0.1, 0.05], [0.1, 0.09], [0.15, 0.13], [0.1, 0.14]], 20, BOIS).fin(); M.matiere(m.cuir).tube([[0, h + 3.32, 3.05, 0.024], [0, h + 2.2, 1.2, 0.024], [0, h + 0.7, -0.8, 0.024]], 6, 0x7a6440, { corde: 9, sub: 3 });
  for (let i = 0; i < 4; i++) M.tube(Array.from({ length: 17 }, (_, k) => [1.5 + Math.cos(k / 16 * PI2) * (0.33 - i * 0.02), h + 0.04 + i * 0.06, -0.4 + Math.sin(k / 16 * PI2) * (0.33 - i * 0.02), 0.032]), 6, 0x7a6440, { corde: 9 });
}

/** Toits, coupoles et minarets par-dessus le mur ; la ville retient son souffle. */
export function ville(M, r) {
  for (let i = 0; i < 170; i++) {
    const x = (r() * 2 - 1) * 165, z = -12 - r() * 138, l = 7 + r() * 7, p = 7 + r() * 6, h = 9 + r() * 5 - z * 0.055; if (Math.hypot(x + 34, z + 78) < 34) continue;
    M.matiere(m.chaux).boite(x, 0, z, l, h, p, ton(0x776a5c, 0.6 + 0.4 * r()), { k: 0.15 }); M.matiere(m.neige).boite(x, h - 0.05, z, l + 0.2, 0.3, p + 0.2, NEIGE, { k: 0.14 });
    if (r() < 0.2) M.tour(x, h + 0.1, z, [[p * 0.32, 0], [p * 0.31, p * 0.1], [p * 0.24, p * 0.22], [p * 0.12, p * 0.29], [0, p * 0.31]], 20, NEIGE, { sub: 2 });
  }
  M.poser(-34, 0, -78); M.matiere(m.pierre).boite(0, 0, 0, 62, 21, 18, 0x6b6054, { k: 0.2 }); M.boite(0, 0, 0, 15, 29, 24, 0x6b6054, { k: 0.2 }); M.matiere(m.neige).boite(0, 20.9, 0, 62.4, 0.5, 18.4, NEIGE, { k: 0.2 }); M.boite(0, 28.9, 0, 15.4, 0.5, 24.4, NEIGE, { k: 0.2 });
  M.tour(0, 29, 0, [[7, 0], [6.6, 6], [7.2, 6.3], [7.3, 8.5], [6.2, 11.5], [3.6, 13.8], [0.4, 14.8], [0.2, 17.5], [0, 18]], 40, (x, y) => meler(0x6b6054, NEIGE, lisse(7, 9, y)), { sub: 2 });
  for (const [x, z, h] of [[-30, 8, 50], [30, 8, 56], [3, -34, 47]]) { M.matiere(m.pierre).boite(x, 0, z, 6.4, h * 0.62, 6.4, 0x6b6054, { k: 0.15 }); M.tour(x, h * 0.62, z, [[2.7, 0], [2.5, h * 0.19], [3.2, h * 0.2], [3.2, h * 0.21], [1.8, h * 0.215], [1.7, h * 0.3], [2, h * 0.31], [1.4, h * 0.36], [0.2, h * 0.42], [0, h * 0.45]], 20, (X, y) => meler(0x6b6054, NEIGE, lisse(h * 0.31, h * 0.34, y))); }
  M.fin();
}

export function instances(M, liste, ombre, options = {}) {
  const o = new THREE.InstancedMesh(M.geometrie(), creerMatiere({ uv: true, ...options }), liste.length), A = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  liste.forEach((t, i) => { o.setMatrixAt(i, A.compose(p.set(t.x, t.y, t.z), q.setFromAxisAngle(Y, t.a ?? 0), s.setScalar(t.e ?? 1))); if (t.c !== undefined) o.setColorAt(i, c.setScalar(t.c)); });
  o.castShadow = o.receiveShadow = ombre; o.computeBoundingSphere(); return o;
}

function yourte(d) {
  const M = new Mailleur({ n: d ? 0.8 : 0.28, sub: d ? 2 : 1 }); M.matiere(m.laine).tour(0, 0, 0, [[2.55, 0], [2.6, 0.8], [2.6, 1.55], [2.72, 1.62]], 36, (x, y) => meler(0x2e2722, FEUTRE, lisse(0, 0.8, y)), { relief: (a) => 1 + 0.008 * Math.sin(a * 18) });
  M.matiere(m.neige).tour(0, 1.6, 0, [[2.74, 0], [2.6, 0.12], [1.6, 0.92], [0.62, 1.5], [0.5, 1.56], [0.42, 1.5]], 36, (x, y, z) => meler(NEIGE, 0x2a2420, lisse(1.15, 1.5, y)), { sub: 2, relief: (a) => 1 + 0.02 * Math.sin(a * 18) }); M.tour(0, 0, 0, [[3.5, -0.05], [3, 0.18], [2.58, 0.42]], 28, NEIGE, { relief: (a) => 1 + 0.07 * Math.sin(a * 3 + 1) });
  M.matiere(m.bois).boite(0, 0, 2.55, 0.95, 1.5, 0.14, BOIS, { k: 0.03 }); M.boite(0, 1.45, 2.6, 1.2, 0.12, 0.3, BOIS, { k: 0.03 }); if (d) M.matiere(m.cuir); for (const y of d ? [0.55, 1.2] : []) M.tour(0, y, 0, [[2.61, 0], [2.64, 0.03], [2.61, 0.06]], 36, 0x5a4a34); return M;
}
function abri(d) {
  const M = new Mailleur({ n: d ? 0.8 : 0.4, sub: 1 }).matiere(m.laine).nappe(40, 8, (u, v) => { const a = u * 5.5 + 0.4, q = 2.4 * (1 - v) ** 0.86 + 0.05, p = 1 + 0.05 * Math.cos(a * 8); return [Math.sin(a) * q * p, 3.1 * v ** 1.12, Math.cos(a) * q * p]; }, (x, y) => meler(FEUTRE, NEIGE, 0.75 * lisse(0.3, 2.1, y + 0.4 * Math.sin(x * 5))));
  M.matiere(m.bois).tube([[0, 0, 0, 0.05], [0.03, 3.7, 0, 0.04]], 8, BOIS); return M;
}
/** Soldat immobile, emmitouflé : une silhouette, pas un portrait. Regarde vers +z. */
function soldat(d) {
  const M = new Mailleur({ n: d ? 0.7 : 0.34, sub: d ? 2 : 1 }); M.matiere(m.laine).tour(0, 0, 0, [[0.27, 0.1], [0.29, 0.35], [0.25, 0.8], [0.24, 1.02], [0.27, 1.25], [0.24, 1.4], [0.12, 1.5]], 22, (x, y) => ton(0x3d3530, 0.6 + 0.5 * lisse(0, 1, y)), { sub: 2, relief: (a, v) => (1 + 0.05 * Math.sin(a * 9 + 1) * (1 - v)) * (1 - 0.16 * Math.abs(Math.sin(a))) });
  M.matiere(m.cuir); for (const s of [-1, 1]) M.tube([[s * 0.1, 0.16, 0, 0.07], [s * 0.11, 0.03, 0.03, 0.055], [s * 0.12, 0.02, 0.14, 0.04]], 10, 0x1e1713, { sub: 2 });
  M.matiere(m.poil).tour(0, 1.38, 0, [[0.2, 0], [0.225, 0.05], [0.17, 0.12], [0.1, 0.14]], 18, 0x3d3026, { sub: 2 }); M.matiere(m.peau).tour(0, 1.46, 0.012, [[0.05, 0], [0.075, 0.06], [0.088, 0.13], [0.08, 0.2]], 16, 0x7a5540, { sub: 2 });
  M.matiere(m.metal).tour(0, 1.63, 0, [[0.108, 0], [0.108, 0.045], [0.092, 0.11], [0.045, 0.17], [0.012, 0.21], [0.006, 0.27], [0, 0.3]], 20, 0x55524f, { sub: 2 }); M.matiere(m.poil).tour(0, 1.6, 0, [[0.11, 0], [0.13, 0.03], [0.108, 0.07]], 18, 0x33281f, { sub: 2 });
  M.matiere(m.laine); M.tube([[-0.22, 1.36, 0, 0.075], [-0.33, 1.1, 0.08, 0.07], [-0.33, 1.1, 0.3, 0.045]], 10, 0x3a322d, { sub: 4 }); M.tube([[0.22, 1.36, 0, 0.075], [0.31, 1.08, 0.02, 0.07], [0.24, 0.92, 0.2, 0.045]], 10, 0x3a322d, { sub: 4 });
  M.matiere(m.bois).tube([[-0.35, 0, 0.34, 0.016], [-0.34, 2.3, 0.31, 0.014]], 6, 0x4a3828); M.matiere(m.metal).tour(-0.34, 2.28, 0.31, [[0.014, 0], [0.03, 0.08], [0, 0.32]], 8, 0x77736e);
  M.matiere(m.neige); for (const s of [-1, 1]) M.tour(s * 0.15, 1.43, -0.01, [[0.07, 0], [0.05, 0.025], [0, 0.035]], 10, NEIGE); return M;
}
function foyer(d) {
  const M = new Mailleur({ n: d ? 0.9 : 0.5, sub: d ? 2 : 1 }); M.matiere(m.roche); for (let i = 0; i < 9; i += d ? 1 : 2) { const a = i * 0.7, k = 0.13 + 0.05 * Math.sin(i * 5.1); M.tour(Math.cos(a) * 0.62, -0.03, Math.sin(a) * 0.62, [[k * 0.9, 0], [k * 1.1, k * 0.5], [k * 0.8, k * 1.1], [0, k * 1.35]], 9, 0x3a3431, { sub: 2, relief: (b) => 1 + 0.18 * Math.sin(b * 3 + i) }); }
  M.matiere(m.ecorce); for (let i = 0; i < 6; i += d ? 1 : 2) { const a = i * 1.05 + 0.2; M.tube([[Math.cos(a) * 0.6, 0.06, Math.sin(a) * 0.6, 0.055], [Math.cos(a) * 0.2, 0.2, Math.sin(a) * 0.2, 0.05], [-Math.cos(a) * 0.12, 0.3, -Math.sin(a) * 0.12, 0.035]], 8, 0x1c1512); } return M;
}

/** Peuple la plaine. @returns {{ groupe, lointain, soldatsLoin, soldats }} `soldats` peut être masqué ; `lointain` ne se voit pas depuis la tente */
export function camp(feux, zt, r, abris = []) {
  const groupe = new THREE.Group(), Y = [], A = [], F = [], S = [], entre = (a, b) => a + (b - a) * r(), loin = (x, z, d) => Math.abs(x) > d && Math.hypot(x, z - zt) > 22 && Math.hypot(x - 14, z - 33) > 8; // le dernier point : une caméra du récit
  for (const [x, z, yourte, e] of abris) (yourte ? Y : A).push({ x, y: sol(x, z) - 0.05, z, a: Math.atan2(-x, 6 * Math.sin(z)), e });
  for (const f of feux) {
    if (f.z < 260 && !f.chemin) F.push({ ...f, y: f.y - 0.1, a: r() * 6, e: Math.min(1.2, f.taille) });
    if (!f.chemin && r() < (f.z < 150 ? 0.95 : 0.62)) { const a = r() * 6.28, d = entre(5, 6.5), x = f.x + Math.cos(a) * d, z = f.z + Math.sin(a) * d; if (z > 12 && loin(x, z, 13)) (r() < 0.6 ? Y : A).push({ x, y: sol(x, z) - 0.05, z, a: Math.atan2(f.x - x, f.z - z), e: entre(0.85, 1.2) }); }
    if (f.z < 200) for (let i = 0, n = f.chemin ? 0 : Math.floor(r() * 4); i < n; i++) { const a = f.chemin ? (f.x > 0 ? 0 : Math.PI) + (i - 1.5) * 0.75 : r() * 6.28, d = entre(1.8, 2.5), x = f.x + Math.cos(a) * d, z = f.z + Math.sin(a) * d; S.push({ x, y: sol(x, z), z, a: Math.atan2(f.x - x, f.z - z) + entre(-0.3, 0.3), e: entre(0.95, 1.07), c: entre(0.6, 1.3) }); }
  }
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) S.push({ x: s * 4.3, y: 0, z: zt - 13.5 - i * 4.2, a: (-s * Math.PI) / 2, e: 1.04, c: 0.9 });
  // Deux niveaux : détaillé et ombré près du trajet, simplifié au loin
  const lointain = new THREE.Group(), soldats = new THREE.Group(), soldatsLoin = new THREE.Group(), pres = (o) => Math.abs(o.x) < 24 && o.z < 150; soldats.name = 'soldats'; soldats.add(soldatsLoin); groupe.add(lointain, soldats);
  const deux = (dessin, liste, options, a = groupe, b = lointain) => { const P = liste.filter(pres), L = liste.filter((o) => !pres(o)); if (P.length) a.add(instances(dessin(1), P, true, options)); if (L.length) b.add(instances(dessin(0), L, false, options)); };
  deux(soldat, S, {}, soldats, soldatsLoin); deux(foyer, F); deux(yourte, Y); deux(abri, A, { side: THREE.DoubleSide }); return { groupe, lointain, soldatsLoin, soldats };
}

/** Trébuchets et étendards : silhouettes au bord du chemin. */
export function engins(M, zt) {
  const p = (a, b, k, c = BOIS) => M.tube([[...a, k], [...b, k * 0.9]], 9, c);
  for (const [x, z, a] of [[-24, 58, 2.7], [27, 84, -2.6], [-46, 26, 2.9]]) {
    M.poser(x, sol(x, z), z, a); M.matiere(m.bois); for (const s of [-1, 1]) { p([s * 1.8, 0.2, -3.4], [s * 1.8, 0.2, 3.4], 0.2); p([s * 1.8, 0.2, -2.6], [s * 1.1, 6.8, 0], 0.15); p([s * 1.8, 0.2, 2.6], [s * 1.1, 6.8, 0], 0.15); } for (const q of [-3, 0, 3]) p([-1.8, 0.2, q], [1.8, 0.2, q], 0.15); p([-1.4, 6.8, 0], [1.4, 6.8, 0], 0.17); p([0, 4.9, 2.2], [0, 13.4, -6.4], 0.18);
    M.boite(0, 2.6, 2.3, 1.7, 2.1, 1.6, BOIS, { k: 0.06 }); M.matiere(m.neige).boite(0, 4.65, 2.3, 1.75, 0.2, 1.65, NEIGE, { k: 0.09 }); M.fin();
  }
  for (const [x, z] of [[-5.2, zt - 13.6], [5.2, zt - 13.6], [-5.2, zt - 26], [5.2, zt - 26]]) {
    const y = sol(x, z); M.matiere(m.bois).tube([[x, y, z, 0.05], [x, y + 6.2, z, 0.035]], 8, BOIS); M.matiere(m.metal).tour(x, y + 6.1, z, [[0.05, 0], [0.12, 0.12], [0.04, 0.3], [0, 0.7]], 12, 0x6a5a3a, { sub: 2 });
    M.matiere(m.poil); for (let i = 0; i < 16; i++) { const a = i * 2.4; M.tube([[x + Math.cos(a) * 0.05, y + 6.1, z + Math.sin(a) * 0.05, 0.02], [x + 0.25 + Math.cos(a) * 0.14, y + 5.5, z + Math.sin(a) * 0.14, 0.026], [x + 0.45 + Math.cos(a) * 0.12, y + 4.7 - 0.3 * Math.sin(i), z + Math.sin(a) * 0.12, 0.004]], 5, 0x191513, { sub: 3 }); }
  }
}

/** Lueur des foyers vue de loin, et tache de lumière sur la neige. */
export function halos(feux, temps) {
  const n = feux.length, p = new Float32Array(n * 3), t = new Float32Array(n), groupe = new THREE.Group(); feux.forEach((f, i) => { p.set([f.x, f.y + 0.5 * f.taille, f.z], i * 3); t[i] = f.taille; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('taille', new THREE.BufferAttribute(t, 1)); const fin = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n', plus = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const points = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { temps }, ...plus,
    vertexShader: `attribute float taille; uniform float temps; varying float vF; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.); float g = position.x*3.1 + position.z, z = -mv.z; vF = (.8 + .2*sin(temps*7. + g)*sin(temps*3.1 + g*2.)) * smoothstep(35., 110., z) * mix(1., .35, smoothstep(150., 480., z)); gl_PointSize = clamp(projectionMatrix[1][1] * 1900. * taille / max(1., z), 5., 190.); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vF; void main() { float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; float k = pow(1. - d, 3.); gl_FragColor = vec4((vec3(1., .36, .09) * k * .07 + vec3(1., .55, .22) * pow(1. - d, 14.) * 1.6) * vF, 1.); ${fin} }` })); points.frustumCulled = false; points.renderOrder = 18;
  const q = feux.filter((f) => !f.chemin && f.z < 330), sg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), taches = new THREE.InstancedMesh(sg, new THREE.ShaderMaterial({ ...plus, vertexShader: 'varying vec2 v; void main() { v = uv*2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 v; void main() { float d = dot(v, v); if (d > 1.) discard; gl_FragColor = vec4(vec3(1., .33, .075) * .17 * pow(1. - d, 2.) / (1. + d*22.), 1.); ${fin} }`, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), q.length), M4 = new THREE.Matrix4();
  q.forEach((f, i) => taches.setMatrixAt(i, M4.makeScale(17, 1, 17).setPosition(f.x, f.y + 0.02, f.z))); taches.frustumCulled = false; taches.renderOrder = 2; groupe.add(points, taches); return groupe;
}
