/**
 * Les espèces du Maghreb et les pierres, modelées avec l'atelier. Chaque arbre existe en trois
 * versions : proche, `Loin` (quelques dizaines de triangles) et `Point` (un dessin face à la caméra).
 */
import { Atelier, versLin, mel, degrade } from './atelier.js';
import { CASES } from './feuillage.js';

const ECORCE = versLin(0x6e5a45), ECORCE_C = versLin(0xab9372);
const OLIVE = degrade(versLin(0x3a4a34), versLin(0x7c8c66), versLin(0xadae80));
const PALME = degrade(versLin(0x3a552c), versLin(0x788e46), versLin(0xaeaa5e));
const CYPRES = degrade(versLin(0x22382a), versLin(0x4c6b3d), versLin(0x8d9850));
const PIN = degrade(versLin(0x2c4329), versLin(0x6f8a45), versLin(0xb9b562));
const GARRIGUE = degrade(versLin(0x384829), versLin(0x788552), versLin(0xaaa668));
const ORANGER = degrade(versLin(0x1f3320), versLin(0x456a30), versLin(0x86a04e));
const LAURIER = degrade(versLin(0x2b4730), versLin(0x6b8f50), versLin(0xb4bd6c));

/** Couleur selon la hauteur dans la couronne, plus sombre au cœur. */
const selon = (peinture, bas, haut, C) => (p) => {
  const r = Math.hypot(p[0] - C.x, (p[1] - C.y) * 1.3, p[2] - C.z) / C.r, ao = 0.62 + 0.38 * Math.min(1, r * r);
  return peinture((p[1] - bas) / (haut - bas)).map((v) => v * ao);
};

function olivier(graine) {
  const a = new Atelier(graine), h = a.h, C = { x: 0, y: 2.55, z: 0, r: 1.7 };
  const f = h() * 6.28, S = (y) => ({ x: Math.sin(y * 2.3 + f) * 0.13 * y, z: Math.cos(y * 1.9 + f) * 0.12 * y });
  const pied = [[-0.35, 0.62], [0, 0.47], [0.22, 0.35], [0.5, 0.29], [0.8, 0.3], [1.08, 0.27], [1.34, 0.2], [1.5, 0.08]].map(([y, r]) => ({ ...S(Math.max(0, y)), y, r }));
  a.tube(pied, 14, ECORCE, ECORCE_C, { noeud: 0.33, torsion: 3.2, sub: 2, ton: 2.6 });
  const cime = S(1.2), M = [];
  for (let i = 0; i < 4; i++) {
    const t = (i / 4) * 6.28 + h() * 0.8, e = 0.85 + h() * 0.45, y = 2.15 + h() * 0.55, dx = Math.cos(t), dz = Math.sin(t), v = (h() - 0.5) * 0.3;
    a.tube([{ x: cime.x - dx * 0.05, y: 0.95, z: cime.z - dz * 0.05, r: 0.1 }, { x: cime.x + dx * e * 0.35 - dz * v, y: 1.5, z: cime.z + dz * e * 0.35 + dx * v, r: 0.13 }, { x: dx * e * 0.75 + dz * v, y: 1.95, z: dz * e * 0.75 - dx * v, r: 0.09 }, { x: dx * e * 1.05, y: y + 0.3, z: dz * e * 1.05, r: 0.03 }], 7, ECORCE, ECORCE_C, { noeud: 0.14, torsion: 3, sub: 2, ton: 2.6 });
    const r = 0.72 + h() * 0.26;
    M.push({ x: dx * e * 1.08, y, z: dz * e * 1.08, rx: r * 1.12, ry: r * 0.8, rz: r * 1.05 });
  }
  M.push({ x: 0.1, y: 3.05, z: -0.05, rx: 1.02, ry: 0.74, rz: 0.98 }, { x: (h() - 0.5) * 0.9, y: 3.45, z: (h() - 0.5) * 0.9, rx: 0.62, ry: 0.5, rz: 0.62 });
  const coul = selon(OLIVE, 1.5, 3.9, C);
  for (const m of M) a.masse(m, 1, coul, 0.06, 0.62);
  for (const m of M) a.touffes(m, 6, m.rx * 0.6, 'olivier', coul, 0.08, C);
  a.ombre();
  for (const m of M) a.touffes(m, 13, m.rx * 0.5, 'olivier', coul, 0.1, C);
  return a.fini();
}
function olivierLoin() {
  const a = new Atelier(3), C = { x: 0, y: 2.6, z: 0, r: 1.8 }, coul = selon(OLIVE, 1.5, 3.9, C);
  a.tube([{ x: 0, y: -0.3, z: 0, r: 0.36 }, { x: 0.08, y: 1.9, z: 0, r: 0.2 }], 4, ECORCE, ECORCE_C);
  a.masse({ x: 0, y: 2.65, z: 0, rx: 1.75, ry: 1.05, rz: 1.7 }, 0, coul, 0.05, 0.5);
  a.touffes({ x: 0, y: 2.65, z: 0, rx: 1.55, ry: 0.98, rz: 1.5 }, 16, 0.95, 'olivier', coul, 0.06);
  return a.fini();
}

/** Oranger : fût droit et lisse, boule dense de petites feuilles sombres et luisantes, quelques fruits encore verts en septembre. */
function oranger(graine, loin) {
  const a = new Atelier(graine), h = a.h, C = { x: 0, y: 2.75, z: 0, r: 1.45 }, coul = selon(ORANGER, 1.6, 4.0, C), M = [];
  a.tube([{ x: 0, y: -0.2, z: 0, r: 0.15 }, { x: 0.02, y: 0.1, z: 0, r: 0.1 }, { x: -0.03, y: 0.9, z: 0.03, r: 0.085 }, { x: 0.02, y: 1.9, z: 0, r: 0.07 }], loin ? 4 : 9, ECORCE, ECORCE_C, loin ? undefined : { noeud: 0.08, torsion: 0.6, sub: 2, ton: 2.6 });
  if (loin) { a.masse({ ...C, rx: 1.3, ry: 1.15, rz: 1.3 }, 1, coul, 0.03, 0.8); a.touffes({ ...C, rx: 1.25, ry: 1.12, rz: 1.25 }, 20, 0.62, 'buisson', coul, 0.04); return a.fini(); }
  for (let i = 0; i < 6; i++) { const t = i * 1.047 + h() * 0.5, y = 2.3 + (i % 2) * 0.55 + h() * 0.2, e = 0.55 + h() * 0.14; M.push({ x: Math.cos(t) * e, y, z: Math.sin(t) * e, rx: 0.72 + h() * 0.1, ry: 0.66, rz: 0.72 + h() * 0.1 }); if (i % 2) a.tube([{ x: 0, y: 1.5, z: 0, r: 0.06 }, { x: Math.cos(t) * e, y, z: Math.sin(t) * e, r: 0.02 }], 5, ECORCE, ECORCE_C, { sub: 1 }); }
  M.push({ x: 0.05, y: 3.35, z: 0, rx: 0.85, ry: 0.68, rz: 0.82 });
  for (const m of M) a.masse(m, 1, coul, 0.03, 0.8);
  for (const m of M) a.touffes(m, 7, 0.4, 'buisson', coul, 0.04, C);
  a.ombre();
  for (const m of M) a.touffes(m, 20, 0.3, 'buisson', coul, 0.05, C);
  const vert = versLin(0x5e7336), mur = versLin(0xb98a3c);
  for (let i = 0; i < 15; i++) { const m = M[i % 7], t = Math.atan2(m.z, m.x) + (h() - 0.5) * 1.6, y = (h() - 0.6) * 0.8, r = Math.sqrt(1 - y * y) * 0.98, k = h() < 0.3 ? mur : vert; a.galetEn(m.x + Math.cos(t) * m.rx * r, m.y + y * m.ry, m.z + Math.sin(t) * m.rz * r, 0.042, 0.042, (u) => k.map((v) => v * (0.6 + u * 0.5)), 0.05); }
  return a.fini();
}

function palmier(graine, loin) {
  const a = new Atelier(graine), h = a.h, H = 7.6, pen = 0.9, pts = [], m = loin ? 3 : 58;
  const axe = (t) => ({ x: pen * t * t, y: H * t - 0.3 * (1 - t), z: 0.15 * Math.sin(t * 3) });
  for (let i = 0; i <= m; i++) {
    const t = i / m;
    pts.push({ ...axe(t), r: (0.25 - 0.08 * t) * (i === 0 ? 1.45 : 1) * (loin ? 1 : i % 2 ? 1.03 : 0.965) });
  }
  // Tronc annelé : anneaux doux, sombres dans les creux
  const n = loin ? 4 : 9, bas = versLin(0x7a6248), haut = versLin(0xb99c72);
  a.peau(pts.map((q) => Array.from({ length: n }, (_, k) => [q.x + Math.cos((k / n) * 6.2832) * q.r, q.y, q.z + Math.sin((k / n) * 6.2832) * q.r])), (P, i) => mel(bas, haut, P[1] / H).map((v) => v * (loin || i % 2 ? 1.08 : 0.7)), (P) => 0.12 * Math.max(0, P[1] / H) ** 2, 'bois', loin ? null : (P, k) => { const c = CASES.bois, u = Math.abs(((k / n) % 1) * 2 - 1), v = Math.abs(((P[1] / 2.2 + 9) % 2) - 1); return [c[0] + (c[2] - c[0]) * (0.53 + u * 0.44), c[1] + (c[3] - c[1]) * (0.53 + v * 0.44)]; });
  const palmes = loin ? 11 : 27, seg = loin ? 3 : 7, sec = versLin(0xa98a55), tete = axe(1);
  for (let i = 0; i < palmes; i++) {
    const vieux = !loin && i >= 22, t = i * 2.39996 + h() * 0.3, u0 = i / (loin ? palmes : 22);
    const L = (vieux ? 1.9 : 3.0 + h() * 0.6) * (loin ? 1.05 : 1), dx = Math.cos(t), dz = Math.sin(t), larg = loin ? 0.6 : 0.52;
    let { x, y, z } = tete, ang = vieux ? -0.65 : 1.15 - u0 * 1.15, prec = null;
    for (let k = 0; k <= seg; k++) {
      const u = k / seg, j = 0.92 + 0.16 * ((i * 7) % 5) / 4, co = (vieux ? sec : PALME(0.25 + u * 0.4 + (1 - u0) * 0.35)).map((v) => v * j * (0.62 + 0.38 * Math.min(1, u * 3))), so = 0.12 + u * u * 0.45;
      const pli = Math.sin(ang) * 0, chute = larg * 0.42;
      const cr = { p: [x, y, z], n: [dx * 0.25, 1, dz * 0.25], v: 0.5 }, g = { p: [x - dz * larg, y - chute + pli, z + dx * larg], n: [-dz * 0.75 + dx * 0.2, 0.8, dx * 0.75 + dz * 0.2], v: 0 }, d = { p: [x + dz * larg, y - chute + pli, z - dx * larg], n: [dz * 0.75 + dx * 0.2, 0.8, -dx * 0.75 + dz * 0.2], v: 1 };
      const rang = { cr, g, d, co, so, u };
      if (prec) for (const [A, B, R1, R2] of loin ? [['g', 'd', prec, rang]] : [['g', 'cr', prec, rang], ['cr', 'd', prec, rang]]) {
        for (const [R, q] of [[R1, A], [R2, A], [R1, B], [R1, B], [R2, A], [R2, B]]) a.sommet(R[q].p, R[q].n, R.co, R.so, a.palme(R.u, R[q].v));
      }
      prec = rang;
      const p = L / seg; x += dx * Math.cos(ang) * p; z += dz * Math.cos(ang) * p; y += Math.sin(ang) * p;
      ang -= (vieux ? 0.5 : 1.95) / seg;
    }
  }
  a.ombre();
  if (!loin) {
    const datte = degrade(versLin(0x7a3f1c), versLin(0xc27a30), versLin(0xe0a44a));
    for (let i = 0; i < 4; i++) { const t = i * 1.7 + 0.4; a.galetEn(pen + Math.cos(t) * 0.36, H - 0.6, Math.sin(t) * 0.36 + tete.z, 0.15, 0.36, datte, 0.12); }
    a.galetEn(tete.x, H - 0.02, tete.z, 0.24, 0.32, degrade(versLin(0x5a4630), versLin(0x8d7345), versLin(0x9aa04e)), 0.12);
  }
  return a.fini();
}

const profilCypres = (t) => 1.02 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.9)), 0.72) * (1 - t * 0.48);
function cypres(graine) {
  const a = new Atelier(graine), h = a.h, H = 9, bas = 0.4;
  a.tube([{ x: 0, y: -0.3, z: 0, r: 0.24 }, { x: 0, y: 0.3, z: 0, r: 0.17 }, { x: 0, y: 1.1, z: 0, r: 0.14 }], 7, ECORCE, ECORCE_C);
  const coul = (p) => { const t = p[1] / H, r = Math.hypot(p[0], p[2]) / Math.max(0.1, profilCypres(Math.min(0.98, t))); return CYPRES(0.12 + t * 0.7).map((v) => v * (0.6 + 0.45 * Math.min(1, r))); };
  const so = (p) => 0.34 * (Math.max(0, p[1]) / H) ** 2, an = [];
  for (let i = 0; i <= 9; i++) { const t = i / 9, r = i === 9 ? 0.02 : profilCypres(t) * 0.8; an.push(Array.from({ length: 10 }, (_, k) => [Math.cos(k * 0.62832) * r, bas + t * (H - 0.55), Math.sin(k * 0.62832) * r])); }
  a.peau(an, coul, so, 'masse');
  a.ombre();
  for (let i = 0; i < 46; i++) {
    const t = (i + 0.5) / 46 * 0.96, g = i * 2.39996, r = profilCypres(t) * 0.8, dx = Math.cos(g), dz = Math.sin(g), v = (h() - 0.5) * 1.3, L = 0.62 + h() * 0.25 - t * 0.12, l = 0.44 - t * 0.16;
    a.carte([dx * r, bas + t * (H - 0.6) + 0.3, dz * r], [(-dz * Math.cos(v) + dx * Math.sin(v)) * l, 0, (dx * Math.cos(v) + dz * Math.sin(v)) * l], [dx * 0.12, L, dz * 0.12], 'cypres', (p) => [p[0] + dx * 0.2, 0.22, p[2] + dz * 0.2], coul, so);
  }
  return a.fini();
}
function cypresLoin() {
  const a = new Atelier(9);
  a.croisee(3, 1.95, 9.2, 'cypresS', (p) => CYPRES(0.15 + (p[1] / 9) * 0.7), 0.3, { bas: -0.15, normale: (p) => [p[0], 0.5, p[2]] });
  return a.fini();
}

function pin(graine) {
  const a = new Atelier(graine), h = a.h, C = { x: 0.1, y: 4.9, z: 0, r: 2.6 }, b = versLin(0x6d4c3c), c = versLin(0xb07c58), M = [];
  a.tube([{ x: 0, y: -0.3, z: 0, r: 0.42 }, { x: 0.06, y: 0.3, z: 0.03, r: 0.3 }, { x: 0.27, y: 1.6, z: 0.1, r: 0.25 }, { x: 0.24, y: 3, z: 0.02, r: 0.21 }, { x: 0.1, y: 4.9, z: -0.1, r: 0.13 }], 9, b, c, { souple: 0.03, noeud: 0.09, sub: 2 });
  for (let i = 0; i < 6; i++) {
    const t = i * 1.257 + h() * 0.5, e = i === 5 ? 0 : 1.5 + h() * 0.5, r = 1.1 + h() * 0.35, y = 5.05 + (i === 5 ? 0.6 : h() * 0.35);
    if (i < 5) a.tube([{ x: 0.2, y: 3.5, z: 0, r: 0.1 }, { x: 0.15 + Math.cos(t) * e * 0.45, y: 4.05, z: Math.sin(t) * e * 0.45, r: 0.08 }, { x: Math.cos(t) * e, y: 4.9, z: Math.sin(t) * e, r: 0.04 }], 5, b, c);
    M.push({ x: Math.cos(t) * e, y, z: Math.sin(t) * e, rx: r * 1.2, ry: r * 0.6, rz: r * 1.15 });
  }
  const coul = selon(PIN, 4.3, 6.4, C);
  for (const m of M) a.masse(m, 1, coul, 0.08, 0.66);
  a.ombre();
  for (const m of M) a.touffes(m, 19, m.rx * 0.5, 'pin', coul, 0.1, C);
  return a.fini();
}
function pinLoin() {
  const a = new Atelier(12), coul = selon(PIN, 4.2, 6.3, { x: 0, y: 4.9, z: 0, r: 2.8 }), m = { x: 0.1, y: 5.2, z: 0, rx: 2.7, ry: 0.95, rz: 2.6 };
  a.tube([{ x: 0, y: -0.3, z: 0, r: 0.34 }, { x: 0.25, y: 2.4, z: 0.1, r: 0.22 }, { x: 0.1, y: 5, z: 0, r: 0.13 }], 4, versLin(0x6d4c3c), versLin(0xb07c58), { souple: 0.03 });
  a.masse(m, 0, coul, 0.07, 0.52);
  a.touffes(m, 14, 1.15, 'pin', coul, 0.08);
  return a.fini();
}

function buisson(graine, loin) {
  const a = new Atelier(graine), h = a.h, C = { x: 0, y: 0.3, z: 0, r: 0.8 }, coul = selon(GARRIGUE, -0.1, 0.85, C);
  if (loin) { a.touffes({ x: 0, y: 0.28, z: 0, rx: 0.6, ry: 0.36, rz: 0.6 }, 7, 0.42, 'buisson', coul, 0.04); return a.fini(); }
  const M = Array.from({ length: 3 }, (_, i) => { const t = i * 2.1 + h() * 0.6, e = 0.3 + h() * 0.14, r = 0.36 + h() * 0.14; return { x: Math.cos(t) * e, y: 0.22 + h() * 0.12, z: Math.sin(t) * e, rx: r, ry: r * 0.86, rz: r }; });
  for (const m of M) a.masse(m, 1, coul, 0.04, 0.6);
  a.ombre();
  for (const m of M) a.touffes(m, 18, m.rx * 0.6, 'buisson', coul, 0.07, C);
  return a.fini();
}
function laurier(graine, loin) {
  const a = new Atelier(graine), h = a.h, C = { x: 0, y: 0.9, z: 0, r: 1.15 }, coul = selon(LAURIER, 0, 2, C), rose = versLin(0xb0506c), pale = versLin(0xd08a9a);
  const M = loin ? [{ x: 0, y: 0.95, z: 0, rx: 0.85, ry: 0.95, rz: 0.85 }] : Array.from({ length: 3 }, (_, i) => { const t = i * 2.1 + h() * 0.6, e = 0.34, r = 0.52 + h() * 0.12; return { x: Math.cos(t) * e, y: 0.82 + h() * 0.35, z: Math.sin(t) * e, rx: r, ry: r * 1.4, rz: r }; });
  if (!loin) for (const m of M) a.masse(m, 1, coul, 0.05, 0.62);
  a.ombre();
  for (const m of M) a.touffes(m, loin ? 10 : 16, loin ? 0.62 : 0.36, 'laurier', coul, 0.08, C);
  for (const m of M) { const v = a.h; a.touffes({ ...m, rx: m.rx * 1.12, ry: m.ry * 1.08, rz: m.rz * 1.12 }, loin ? 6 : 11, loin ? 0.3 : 0.17, 'petales', () => mel(rose, pale, v() * 0.6), 0.09, C); }
  return a.fini();
}

/** Herbes : la teinte vient de l'instance, la planche porte le dégradé du pied à la pointe. */
function herbe(nom, n, demiL, haut, ouvre) {
  const a = new Atelier(31);
  a.croisee(n, demiL, haut, nom, (p) => (p[1] < 0.1 ? [0.56, 0.56, 0.52] : [0.86, 0.86, 0.8]), haut * 0.36, { bas: -0.03, ouvre });
  return a.fini();
}
function plante(nom, n, demiL, haut, teinte, souple) {
  const a = new Atelier(6);
  a.croisee(n, demiL, haut, nom, () => teinte, souple, { bas: -0.02, ouvre: 0.05 });
  return a.fini();
}

const PIERRE = degrade(versLin(0x6a6158), versLin(0x978a76), versLin(0xb5a88f));
function pierre(graine, detail, bosse) {
  const a = new Atelier(graine);
  a.galet(detail, 0.82, 0.62, 0.68, bosse, PIERRE);
  return a.fini();
}

/** Olivier sauvage couché par le vent : le tronc fuit vers +x, la couronne se tasse et s'étire sous le vent. */
function tordu(graine, loin) {
  const a = new Atelier(graine), h = a.h, C = { x: 1.7, y: 2.5, z: 0, r: 2 }, coul = selon(OLIVE, 1.5, 3.4, C);
  const axe = [[-0.12, -0.35, 0.5], [0, 0, 0.36], [0.14, 0.5, 0.27], [0.5, 1.1, 0.24], [1.0, 1.6, 0.18], [1.6, 2.0, 0.08]].map(([x, y, r], i) => ({ x, y, z: 0.12 * Math.sin(i * 1.7 + graine), r }));
  a.tube(axe, loin ? 4 : 11, ECORCE, ECORCE_C, { noeud: loin ? 0 : 0.3, torsion: 3, sub: loin ? 1 : 2, ton: 2.6 });
  const M = [[0.55, 2.05, 0.3, 0.62], [1.2, 2.45, -0.45, 0.8], [1.9, 2.5, 0.4, 0.88], [2.6, 2.3, -0.25, 0.8], [3.2, 2.05, 0.2, 0.55]].map(([x, y, z, r]) => ({ x: x + (h() - 0.5) * 0.2, y: y + (h() - 0.5) * 0.2, z, rx: r * 1.25, ry: r * 0.58, rz: r }));
  if (loin) { for (const m of M) a.touffes(m, 4, m.rx * 0.85, 'olivier', coul, 0.07, C); return a.fini(); }
  for (const [i, m] of M.entries()) if (i) a.tube([{ x: axe[3].x, y: axe[3].y, z: axe[3].z, r: 0.12 }, { x: m.x * 0.7, y: m.y - 0.55, z: m.z * 0.6, r: 0.08 }, { x: m.x, y: m.y, z: m.z, r: 0.03 }], 6, ECORCE, ECORCE_C, { noeud: 0.14, sub: 2, ton: 2.6 });
  for (const m of M) a.masse(m, 1, coul, 0.06, 0.6);
  a.ombre();
  for (const m of M) a.touffes(m, 15, m.rx * 0.5, 'olivier', coul, 0.12, C);
  return a.fini();
}
/** Arbre mort, blanchi : quelques branches nues. */
function mort(graine) {
  const a = new Atelier(graine), h = a.h, b = versLin(0x7d7166), c = versLin(0xb9ab98);
  a.tube([{ x: 0, y: -0.3, z: 0, r: 0.34 }, { x: 0.03, y: 0.5, z: 0, r: 0.24 }, { x: 0.2, y: 1.3, z: 0.1, r: 0.19 }, { x: 0.15, y: 2.1, z: 0.2, r: 0.09 }], 8, b, c, { noeud: 0.2, sub: 2 });
  for (let i = 0; i < 6; i++) { const t = i * 1.1 + h(), y = 1 + i * 0.2, L = 0.9 + h() * 0.7, X = Math.cos(t), Z = Math.sin(t); a.tube([{ x: 0.15, y, z: 0.08, r: 0.1 }, { x: 0.15 + X * L * 0.5, y: y + 0.45, z: Z * L * 0.5, r: 0.06 }, { x: 0.15 + X * L, y: y + 0.75 + h() * 0.5, z: Z * L, r: 0.022 }], 5, b, c, { sub: 2, ton: 3 }); }
  return a.fini();
}
/** Buisson épineux des haies : enchevêtré, sombre au cœur, plus large que haut. */
function epineux(graine, loin) {
  const a = new Atelier(graine), h = a.h, C = { x: 0, y: 0.6, z: 0, r: 1.15 }, coul = selon(GARRIGUE, 0, 1.5, C);
  const M = loin ? [{ x: 0, y: 0.62, z: 0, rx: 0.95, ry: 0.66, rz: 0.8 }] : Array.from({ length: 3 }, (_, i) => ({ x: (i - 1) * 0.55, y: 0.55 + h() * 0.2, z: (h() - 0.5) * 0.4, rx: 0.6 + h() * 0.15, ry: 0.55 + h() * 0.15, rz: 0.56 }));
  if (!loin) for (const m of M) a.masse(m, 0, coul, 0.02, 0.5);
  a.ombre();
  for (const m of M) a.touffes(m, loin ? 8 : 13, loin ? 0.72 : 0.5, 'epineux', coul, 0.05, C);
  return a.fini();
}
/** Pied de légume : rosette de feuilles étalées. */
function legume() {
  const a = new Atelier(4), h = a.h;
  for (let i = 0; i < 7; i++) { const t = i * 2.4, c = Math.cos(t), s = Math.sin(t), l = 0.17 + h() * 0.05; a.carte([c * 0.14, 0.1 + (i % 3) * 0.05, s * 0.14], [-s * l, 0, c * l], [c * l * 0.8, l * 0.75, s * l * 0.8], 'vigne', () => [c * 0.3, 1, s * 0.3], (p) => LAURIER(0.3 + p[1] * 1.6), 0.03); }
  return a.fini();
}
/** Rameaux tombants d'un mur : câprier, vigne. Plan z = 0, le pied en haut. */
function grimpant(nom, n, L, l, peinture) {
  const a = new Atelier(n), h = a.h;
  // Des coussins de feuilles tassés contre le mur, de plus en plus maigres vers le bas
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), x = (h() - 0.5) * l * (1.1 - 0.7 * t), y = -t * L * 0.95 + 0.05, r = l * (0.36 - 0.2 * t) * (0.8 + h() * 0.4), M = { x, y, z: 0.05, rx: r, ry: r * 1.15, rz: 0.15 };
    a.touffes(M, 13 - Math.round(5 * t), 0.17, nom, (p) => peinture(0.35 + p[2] * 2.2 + h() * 0.2), 0.03);
  }
  a.ombre();
  return a.fini();
}

/** Un seul dessin tourné vers la caméra ; ses normales bombées gardent le modelé du soleil. */
function point(nom, demiL, haut, peinture) {
  const a = new Atelier(1);
  a.carte([0, haut / 2 - 0.1, 0], [demiL, 0, 0], [0, haut / 2, 0], nom, (p) => [p[0] / demiL, p[1] > haut / 2 ? 0.9 : 0.1, 0.7], (p) => peinture(p[1] > haut / 2 ? 0.85 : 0.2), 0);
  return a.fini();
}

/** Toutes les formes, construites une fois. */
export function creerEspeces() {
  return {
    olivierA: olivier(3), olivierB: olivier(19), olivierLoin: olivierLoin(), olivierPoint: point('olivierS', 2.05, 4.1, OLIVE),
    palmierA: palmier(5), palmierB: palmier(44), palmierLoin: palmier(5, true), palmierPoint: point('palmierS', 3.6, 9.6, PALME),
    oranger: oranger(4), orangerLoin: oranger(4, true), cypres: cypres(9), cypresLoin: cypresLoin(), cypresPoint: point('cypresS', 2.1, 9.2, CYPRES),
    pin: pin(12), pinLoin: pinLoin(), pinPoint: point('pinS', 3, 6.6, PIN),
    buisson: buisson(21), buissonLoin: buisson(21, true), laurier: laurier(8), laurierLoin: laurier(8, true),
    roseau: plante('roseau', 3, 0.85, 2.5, versLin(0x6c7040), 0.34),
    tordu: tordu(6), torduLoin: tordu(6, true), mort: mort(5), epineux: epineux(3), epineuxLoin: epineux(3, true), legume: legume(),
    chardon: herbe('chardon', 3, 0.42, 1.0, 0.1), folle: herbe('folle', 3, 0.5, 1.0, 0.16), chaume: herbe('chaume', 2, 0.42, 0.3, 0.06), fenouil: herbe('fenouil', 3, 0.5, 1.45, 0.1), brindilles: herbe('brindilles', 4, 0.5, 0.8, 0.12),
    caprier: grimpant('buisson', 7, 1.2, 1.1, GARRIGUE), lierre: grimpant('vigne', 8, 1.2, 1.2, LAURIER),
    herbe: herbe('herbe', 3, 0.42, 0.44, 0.16), alfa: herbe('alfa', 4, 0.66, 0.95, 0.2),
    coquelicot: plante('coquelicot', 2, 0.32, 0.48, [0.62, 0.62, 0.62], 0.1), marguerite: plante('marguerite', 2, 0.32, 0.46, [0.62, 0.62, 0.62], 0.1),
    rocher: pierre(2, 3, 0.62), rocherLoin: pierre(2, 2, 0.62), caillou: pierre(13, 2, 0.13), caillouLoin: pierre(13, 1, 0.13),
  };
}
