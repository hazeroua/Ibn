/**
 * Le cheval-jupon : une carcasse de bois et une housse d'étoffe, attachées à la robe du danseur. [H] Ibn Khaldoun les décrit (Muqaddima, V, 31) ;
 * leur coupe et leurs couleurs sont supposées [P].
 *   Origine à la taille du danseur, z vers l'avant, y vers le haut. Le bas de la housse bat les tibias : on voit courir les pieds.
 *   Un seul objet à dessiner par cheval ; l'étoffe balance sur le processeur, sans allocation, quand on est près.
 */
import { Etabli, MAT } from '../../../monde/decors/etabli.js';
import { teinte, meler, lisse } from '../../../monde/damas/mailleur.js';
import { fbm } from '../../../coeur/hasard.js';

const TAU = Math.PI * 2, BAS = -0.6, DOS = 0.03;
/** Quatre bêtes, faites par quatre mains : robe de bois, étoffe, bandes, galon, usure. */
export const MONTURES = [
  { bois: 0x5a3420, crin: 0x1c1512, fond: 0x7c2c20, bande: 0xa8792e, galon: 0x2a2c40, rythme: 9, liste: 0xb8a684, tete: 0 },
  { bois: 0x9a9284, crin: 0xb0a68e, fond: 0x27324c, bande: 0x8f866c, galon: 0x8a3a24, rythme: 5, liste: 0x4a4640, tete: 0.12, pommele: true },
  { bois: 0x2c211b, crin: 0x5e2018, fond: 0x9a8c6c, bande: 0x4a3222, galon: 0x6e2a1e, rythme: 12, liste: 0xa89878, tete: -0.1 },
  { bois: 0x8a5a2c, crin: 0x3a2a1c, fond: 0x4c5a44, bande: 0x9a7a4a, galon: 0xa08a5c, rythme: 0, liste: 0xc0b090, tete: 0.05, pieces: true },
];

/** Peau de bois sculptée le long de stations [y, z, demi-largeur, dessus, dessous, angle] : angle 0 vers l'avant, 1,57 vers le haut. */
function membrure(A, st, nu, sub, couleur, relief = null) {
  const L = st.length - 1, lire = (v, k) => { const s = v * L, i = Math.min(L - 1, Math.floor(s)), t = s - i, g = (q) => st[Math.max(0, Math.min(L, q))][k], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * b - a - 3 * c + d))); };
  A.nappe(nu, L * sub, (u, v) => {
    const a = u * TAU, c = Math.cos(a), s = Math.sin(a), an = lire(v, 5), l = lire(v, 2), h = c > 0 ? lire(v, 3) : lire(v, 4), x = Math.sign(s) * Math.abs(s) ** 0.86 * l, n = Math.sign(c) * Math.abs(c) ** 0.9 * h * (relief ? relief(v, s, c) : 1);
    return [x, lire(v, 0) + n * Math.cos(an), lire(v, 1) - n * Math.sin(an)];
  }, couleur, { fermeU: true });
}
const anneau = (A, y, z, rx, ry, an, r, couleur, n = 15) => A.tube(Array.from({ length: n }, (_, i) => { const a = (i / (n - 1)) * TAU, h = Math.cos(a) * ry; return [Math.sin(a) * rx, y + h * Math.cos(an), z - h * Math.sin(an), r]; }), 5, couleur);

function housse(A, M, k) {
  const fond = teinte(M.fond), bande = teinte(M.bande), galon = teinte(M.galon), terre = teinte(0x8a7454), g = k * 13.7;
  const contour = (a) => { // un long ovale carré, plus étroit au poitrail
    const c = Math.cos(a), s = Math.sin(a), q = (Math.abs(c) ** 2.7 + Math.abs(s) ** 2.7) ** (-1 / 2.7);
    return [s * q * (0.275 - 0.035 * c), c > 0 ? c * q * 0.66 : c * q * 0.62];
  };
  A.matiere(MAT.laine);
  A.nappe(76, 20, (u, v) => {
    const a = u * TAU, [X, Z] = contour(a), s = Math.sin(a), c = Math.cos(a);
    if (v < 0.35) { const t = v / 0.35, e = t ** 0.9, x0 = s * 0.185, z0 = c * 0.165; return [x0 + (X * 0.93 - x0) * e, DOS + 0.035 * (1 - e) - 0.075 * e * e + 0.028 * Math.sin(Math.PI * e) * (0.5 + 0.5 * Math.cos(a * 2)), z0 + (Z * 0.95 - z0) * e]; }
    const t = (v - 0.35) / 0.65, pli = (0.012 + 0.046 * t) * (Math.sin(a * 13 + g + 2.2 * fbm(c * 1.7 + g, s * 1.7, 2)) * 0.6 + fbm(c * 3.4 + g, s * 3.4 + t * 1.2, 2) * 1.5), cercle = 0.012 * Math.exp(-(((t - 0.42) * 9) ** 2)), k2 = 0.93 + 0.07 * lisse(0, 0.2, t) + 0.09 * t + cercle;
    return [X * k2 + s * pli, DOS - 0.075 - (DOS - 0.075 - BAS) * t + 0.045 * fbm(c * 2.2 + g, s * 2.2 + 4, 2) * t, Z * k2 + c * pli];
  }, (x, y, z, u, v) => {
    const t = Math.max(0, (v - 0.35) / 0.65); let q = fond;
    if (M.rythme) { const w = (u * M.rythme * 2) % 2, fin = Math.abs(w - 1); q = meler(fond, bande, lisse(0.62, 0.68, fin) * (1 - lisse(0.86, 0.9, fin)) * 0.9 + lisse(0.94, 0.96, fin) * 0.8); }
    if (M.pieces) { const w = (u * 5 + 0.35) % 1, l = Math.floor(u * 5 + 0.35) % 5; q = [fond, bande, galon, fond, bande][l]; if (w < 0.045 || w > 0.955) q = [q[0] * 0.45, q[1] * 0.45, q[2] * 0.45]; if (z > -0.3 && z < 0.02 && x > 0 && y < -0.2 && y > -0.42) q = teinte(0x6a3a2c); }
    if (v < 0.2) q = meler(q, galon, 0.85); // tapis de selle, cousu
    if (t > 0.86) q = t > 0.94 ? galon : meler(bande, galon, 0.25);
    const usure = 0.78 + 0.5 * fbm(x * 5 + g, y * 4 + z * 5, 3);
    q = [q[0] * usure, q[1] * usure, q[2] * usure]; return meler(q, terre, 0.42 * lisse(0.55, 1, t + 0.35 * fbm(x * 9 + g, z * 9, 2)));
  }, { envers: true });
  A.nappe(26, 3, (u, v) => { const a = u * TAU, [X, Z] = contour(a); return [X * 0.72, -0.12 - v * 0.34, Z * 0.84]; }, 0x1a1410); // la doublure, dans l'ombre
}

function tete(A, M, k) {
  const b = teinte(M.bois), nu = teinte(0x9c7a50), noir = teinte(0x17110d), liste = teinte(M.liste), g = k * 7.1, p = M.tete;
  const peint = (museau) => (x, y, z, u, v) => { // bois peint, usé sur les arêtes
    let q = b; const w = fbm(x * 14 + g, y * 9 + z * 12, 3), use = lisse(0.16, 0.42, w + (Math.abs(Math.cos(u * TAU)) > 0.93 ? 0.12 : 0));
    if (M.pommele) q = meler(q, [0.13, 0.12, 0.11], lisse(-0.05, 0.25, fbm(x * 22, y * 22 + z * 22, 2)) * 0.6);
    if (museau) { if (Math.cos(u * TAU) > 0.8 && v > 0.2 && v < 0.8) q = meler(q, liste, 0.8); q = meler(q, noir, 0.75 * lisse(0.76, 0.92, v)); }
    return meler(q, nu, use * 0.75);
  };
  A.matiere(MAT.bois);
  // L'encolure sort du poitrail, puis se cambre
  membrure(A, [[-0.16, 0.5, 0.12, 0.13, 0.12, 0.5], [0.05, 0.62, 0.105, 0.17, 0.14, 0.95], [0.24, 0.72, 0.08, 0.145, 0.115, 1.12], [0.42, 0.805, 0.066, 0.115, 0.092, 1.05], [0.545, 0.885, 0.06, 0.085, 0.075, 0.55]], 22, 5, peint(false));
  // La tête : front plat, ganache ronde, chanfrein droit, naseaux
  membrure(A, [[0.55, 0.845, 0.02, 0.03, 0.03, -0.55], [0.565, 0.88, 0.07, 0.058, 0.085, -0.6], [0.525, 0.955, 0.078, 0.062, 0.1, -0.68], [0.45, 1.045, 0.058, 0.055, 0.074, -0.72], [0.375, 1.125, 0.045, 0.045, 0.05, -0.74], [0.315, 1.19, 0.05, 0.046, 0.05, -0.76], [0.28, 1.226, 0.036, 0.034, 0.036, -0.8], [0.272, 1.236, 0.004, 0.004, 0.004, -0.8]], 22, 5, peint(true), (v, s, c) => 1 - 0.12 * Math.exp(-(((v - 0.5) * 7) ** 2)) * Math.max(0, c));
  for (const s of [-1, 1]) {
    A.matiere(MAT.bois); A.poser(s * 0.068, 0.545, 0.955, s * 1.1, 0.4); A.masse(0, 0, 0, 0.021, 0.013, 0.013, 0xb0a080, { n: 9, bosse: 0.02 }); A.masse(0, 0, 0.006, 0.012, 0.0115, 0.0105, 0x0c0908, { n: 9, bosse: 0.01 }); A.fin();
    A.tube([[s * 0.05, 0.575, 0.93, 0.004], [s * 0.074, 0.573, 0.952, 0.009], [s * 0.066, 0.545, 0.99, 0.004]], 5, M.bois);
    A.masse(s * 0.037, 0.33, 1.2, 0.012, 0.014, 0.012, 0x120c0a, { n: 7, bosse: 0.05 });
    A.poser(s * 0.043, 0.6, 0.875, s * 0.5, -0.25 + p, -s * 0.22); // oreilles creusées
    A.nappe(10, 6, (u, v) => { const a = u * TAU, r = 0.027 * Math.sin(Math.PI * (0.16 + 0.84 * v)) ** 0.75, z = Math.cos(a) * r; return [Math.sin(a) * r, v * 0.125, (z > 0 ? z * 0.15 : z) + 0.02 * v * v]; }, (x, y, z, u) => (Math.cos(u * TAU) > 0.2 ? noir : b), { fermeU: true, envers: true }); A.fin();
  }
  // Bride de cuir, têtière de laine, clous de cuivre
  A.matiere(MAT.cuir); anneau(A, 0.4, 1.08, 0.058, 0.064, -0.73, 0.0075, 0x4a1e14); anneau(A, 0.555, 0.9, 0.079, 0.088, -0.35, 0.008, 0x4a1e14);
  for (const s of [-1, 1]) {
    A.tube([[s * 0.077, 0.535, 0.905, 0.007], [s * 0.074, 0.46, 1.0, 0.007], [s * 0.058, 0.385, 1.075, 0.007]], 5, 0x4a1e14);
    A.tube([[s * 0.056, 0.352, 1.1, 0.006], [s * 0.1, 0.24, 0.9, 0.006], [s * 0.11, 0.17, 0.66, 0.006], [s * 0.07, 0.15, 0.43, 0.006], [0, 0.155, 0.385, 0.006]], 5, 0x6a2a1c, { sub: 3 }); // rênes, jusqu'à la main
    A.matiere(MAT.metal).masse(s * 0.064, 0.385, 1.08, 0.01, 0.014, 0.014, 0x9a7236, { n: 8, bosse: 0 }); A.matiere(MAT.cuir);
  }
  A.matiere(MAT.laine); for (let i = 0; i < 9; i++) { const a = -1.9 + (i / 8) * 3.8; A.tube([[Math.sin(a) * 0.075, 0.545 + Math.cos(a) * 0.05, 0.945, 0.005], [Math.sin(a) * 0.082, 0.5 + Math.cos(a) * 0.05, 0.965, 0.008], [Math.sin(a) * 0.084, 0.475 + Math.cos(a) * 0.05, 0.97, 0.002]], 4, i % 2 ? M.galon : M.bande); }
  // Crinière de laine, tombée d'un côté, inégale
  const cote = k % 2 ? 1 : -1, crin = teinte(M.crin);
  for (let i = 0; i < 58; i++) {
    const t = i / 57, y = 0.13 + 0.47 * t, z = 0.5 + 0.33 * t ** 1.15 - 0.02 * Math.sin(t * 3), l = A.r(0.1, 0.2), c = i % 6 ? cote : -cote, f = A.r(0.7, 1.25), q = A.r(-0.025, 0.025);
    A.tube([[-c * 0.01, y - 0.015, z + 0.014, 0.014], [c * 0.03, y + 0.012, z - 0.002 + q * 0.4, 0.019], [c * (0.088 - 0.03 * t), y - l * 0.5, z + q * 0.7, 0.017], [c * (0.1 - 0.03 * t), y - l, z + q + 0.02, 0.003]], 4, [crin[0] * f, crin[1] * f, crin[2] * f], { sub: 2 });
  }
  for (let i = 0; i < 7; i++) A.tube([[A.r(-0.02, 0.02), 0.625, 0.87, 0.008], [A.r(-0.035, 0.035), 0.62, 0.94, 0.009], [A.r(-0.045, 0.045), 0.545, 1.0, 0.002]], 4, M.crin, { sub: 2 });
}

const SEUILS = [15, 27], OMBRE = 22;
function batir(k, finesse) {
  const M = MONTURES[k % 4], A = new Etabli({ finesse, graine: 90 + k }); A.salir(0.25, 0, 0);
  housse(A, M, k); const etoffe = A.sommets;
  // La queue, une mèche de laine sur un bout de corde
  const crin = teinte(M.crin); A.matiere(MAT.laine); for (let i = 0; i < 20; i++) { const f = A.r(0.7, 1.2), x = A.r(-0.02, 0.02), l = A.r(0.4, 0.58), o = A.r(-0.05, 0.05); A.tube([[x, -0.02, -0.58, 0.011], [x * 1.5, 0.01, -0.68, 0.012], [x * 2 + o * 0.5, -l * 0.45, -0.76, 0.012], [x * 2 + o, -l, -0.73 + o * 0.4, 0.003]], 4, [crin[0] * f, crin[1] * f, crin[2] * f], { sub: 2 }); }
  const souple = A.sommets;
  tete(A, M, k);
  // Le bourrelet de la ceinture, et les cordons qui l'attachent à la robe
  A.matiere(MAT.cuir).tube(Array.from({ length: 21 }, (_, i) => { const a = (i / 20) * TAU; return [Math.sin(a) * 0.188, DOS + 0.036, Math.cos(a) * 0.168, 0.013]; }), 6, 0x6a5234, { corde: 9 });
  for (const s of [-1, 1]) A.tube([[s * 0.12, DOS + 0.04, 0.135, 0.007], [s * 0.115, 0.13, 0.15, 0.007], [s * 0.06, 0.1, 0.17, 0.008], [s * 0.03, 0.02, 0.19, 0.003]], 4, 0x7a6040, { sub: 2 });
  const maille = A.maille({ ombre: true, nom: 'cheval-jupon' }); maille.geometry.boundingSphere.radius += 0.4; return { maille, etoffe, souple };
}

/** @returns {{ maille, regler(d), balancer(dt, vx, vz, sol, t) }} : trois finesses sur une seule maille ; l'étoffe ne bat que de près. */
export function creerChevalJupon(k) {
  const { maille, etoffe, souple } = batir(k, 0), formes = [maille.geometry, batir(k, 1).maille.geometry, batir(k, 2).maille.geometry]; let niveau = 0;
  const pos = maille.geometry.attributes.position, P = pos.array, R = Float32Array.from(P), n = souple, poids = new Float32Array(n);
  for (let i = 0; i < n; i++) { const y = R[3 * i + 1]; poids[i] = Math.max(0, Math.min(1, (-0.05 - y) / 0.55)) ** 1.5 * (i < etoffe ? 1 : 1.7); }
  let sx = 0, sz = 0, wx = 0, wz = 0, calme = 0;
  return {
    maille, triangles: formes.map((g) => g.index.count / 3),
    /** d : distance à la caméra. Un mètre de marge, pour ne pas hésiter sur le seuil. */
    regler(d) {
      let n = d < SEUILS[0] ? 0 : d < SEUILS[1] ? 1 : 2; if (n !== niveau && Math.abs(d - SEUILS[Math.min(n, niveau)]) < 1) n = niveau;
      if (n !== niveau) maille.geometry = formes[(niveau = n)]; const o = d < OMBRE; if (maille.castShadow !== o) maille.castShadow = o;
    },
    /** vx, vz : allure dans le repère du cheval (m/s) ; sol : hauteur du sol sous l'origine (négative). */
    balancer(dt, vx, vz, sol, t) {
      if (dt <= 0 || niveau) return; dt = Math.min(dt, 0.05);
      wx += ((-vx * 0.05 - sx) * 60 - wx * 6) * dt; wz += ((-vz * 0.045 - sz) * 60 - wz * 6) * dt; sx += wx * dt; sz += wz * dt;
      const v = Math.min(1, Math.hypot(vx, vz) / 3), agite = v + Math.abs(wx) + Math.abs(wz); calme = agite > 0.03 || sol > BAS ? 0 : calme + 1; if (calme > 20) return;
      const a = 0.006 + 0.03 * v;
      for (let i = 0; i < n; i++) {
        const p = poids[i]; if (p === 0 && R[3 * i + 1] > sol) continue; const j = 3 * i, x = R[j], y = R[j + 1], z = R[j + 2], o = a * p * Math.sin(t * 9 + z * 7 + x * 9);
        let X = x + sx * p + o, Y = y + 0.03 * p * v * Math.sin(t * 11 + z * 4), Z = z + sz * p + o * 0.4;
        if (Y < sol + 0.012) { const e = sol + 0.012 - Y, c = 1 + e * 0.7; X *= c; Z *= 1 + e * 0.35; Y = sol + 0.012 + 0.05 * e * (1 + Math.sin(x * 40 + z * 31)); } // posée, l'étoffe se tasse et s'étale
        P[j] = X; P[j + 1] = Y; P[j + 2] = Z;
      }
      pos.needsUpdate = true;
    },
  };
}

/** La lance de roseau, à houppe de laine, et le sabre de bois. Origine dans la main, pointe vers +y. */
export function fabriquerArme(sorte, k = 0) {
  const A = new Etabli({ finesse: 0, graine: 40 + k });
  if (sorte === 'lance') {
    const n = 7, pts = Array.from({ length: n * 2 }, (_, i) => { const y = -0.55 + (Math.floor(i / 2) + (i % 2) * 0.92) * (2.05 / n); return [0.008 * Math.sin(y * 3 + k), y, 0.006 * Math.cos(y * 2), i % 2 ? 0.0125 : 0.0105]; });
    A.matiere(MAT.bois).tube(pts, 6, (x, y) => meler(0xa08850, 0x6a5430, 0.5 + 0.9 * fbm(y * 6 + k, x * 40, 2)));
    A.matiere(MAT.laine); for (let i = 0; i < 14; i++) { const a = A.r(0, TAU), r = A.r(0.02, 0.05); A.tube([[0, 1.34, 0, 0.005], [Math.sin(a) * r, 1.31, Math.cos(a) * r, 0.006], [Math.sin(a) * r * 1.1, 1.31 - A.r(0.08, 0.15), Math.cos(a) * r * 1.1, 0.002]], 3, i % 3 ? 0x7a2a1e : 0xa88438, { sub: 2 }); }
  } else {
    A.matiere(MAT.bois).nappe(8, 12, (u, v) => { const a = u * TAU, w = 0.024 * (1 - 0.55 * v ** 3) * (v > 0.985 ? 0.15 : 1); return [Math.cos(a) * 0.0065, 0.05 + v * 0.72, Math.sin(a) * w + 0.12 * v * v]; }, (x, y, z) => meler(0x8c7048, 0x4c3a26, 0.5 + fbm(y * 9, z * 30, 2)), { fermeU: true, envers: true });
    A.tube([[0, -0.07, -0.01, 0.015], [0, 0.05, 0, 0.012]], 7, 0x3e2a1c); A.tube([[0, 0.05, -0.065, 0.009], [0, 0.045, 0, 0.012], [0, 0.05, 0.065, 0.009]], 6, 0x5c4026);
  }
  return A.maille({ ombre: false, nom: 'arme de danse' });
}
