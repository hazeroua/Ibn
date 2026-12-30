// L'étoffe des gens assis, posée pour de vrai : chaque habit tombe sur les cuisses, les tibias et le sol, puis se fige.
// Le calcul se fait à part (Worker), une seule fois par habit et par façon d'être assis. Aucune dépendance : que des nombres.
import { ajuster, cousus, pendu, ramener, relever } from './etoffes_assis_moyen.js';

const doux = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Couche d'une pièce (PIECE, etoffes.js) : la robe dessous, puis gilet, tablier, manteau et ceinture, burnous et voile. */
const COUCHE = [2, 0, 0, 1, 3, 4, 4, 4, 4, 0];
const EPAIS = 0.014, PAS = 1 / 60;
/** Robe longue, jambes croisées : largeur en plus entre les genoux, longueur en moins devant, et ce que l'ourlet rentre sous les genoux. */
const CREUX = 1, COURT = 0.55, OURLET = 0.006;

/** Un fil ne s'allonge pas, se tasse à regret ; un pli ne se referme pas comme une feuille de papier. */
function tendre(E, X, W, raide, tasse = 0.35) {
  for (let k = 0; k < E.length; k += 4) {
    const a = E[k] | 0, b = E[k + 1] | 0, r = E[k + 2], wa = W[a], wb = W[b], A = 3 * a, C = 3 * b, dx = X[C] - X[A], dy = X[C + 1] - X[A + 1], dz = X[C + 2] - X[A + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9;
    const c = E[k + 3] > 0 ? (l > r ? 1 : tasse + 0.4 * raide) : l < 0.72 * r ? 0.22 + 0.5 * raide : l > r ? 0.1 : 0.012 + 0.2 * raide, f = ((l - r) / l / (wa + wb)) * c;
    X[A] += dx * f * wa; X[A + 1] += dy * f * wa; X[A + 2] += dz * f * wa; X[C] -= dx * f * wb; X[C + 1] -= dy * f * wb; X[C + 2] -= dz * f * wb;
  }
}
/** Écart qui sort le point (x, y, z) des boudins ; cotes garde, par point et par boudin, le côté où il se tient : jamais il ne traverse. */
const sortie = [0, 0, 0];
function sortir(x, y, z, corps, de, a, e, cotes, q) {
  const x0 = x, y0 = y, z0 = z; let touche = 0;
  for (let k = de; k < a; k++) {
    const b = 8 * k, ax = corps[b], ay = corps[b + 1], az = corps[b + 2], bx = corps[b + 4] - ax, by = corps[b + 5] - ay, bz = corps[b + 6] - az, px = x - ax, py = y - ay, pz = z - az;
    let t = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz + 1e-9); const flanc = t > 0.02 && t < 0.98; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = px - bx * t, ey = py - by * t, ez = pz - bz * t, r = corps[b + 3] + (corps[b + 7] - corps[b + 3]) * t, m = r + e, h = ex * ex + ey * ey + ez * ez, c = q + 3 * k, dx = cotes[c], dy = cotes[c + 1], dz = cotes[c + 2], l = Math.sqrt(h) + 1e-9;
    const vers = ex * dx + ey * dy + ez * dz;
    if (flanc && h < 6 * m * m && vers < -0.1 * l && (dx || dy || dz)) { const f = Math.min(0.04, m - vers); x += dx * f; y += dy * f; z += dz * f; touche = 1; continue; } // passé de l'autre côté : il revient
    if (h < m * m) { const f = (m - l) / l; x += ex * f; y += ey * f; z += ez * f; touche = 1; }
    // Le côté suit la jambe (tourner) et à peine le point ; loin du corps, il est libre
    if (!flanc) continue; const u = !(dx || dy || dz) ? 1 : h < 9 * m * m ? 0.006 : 0.2, nx = dx + (ex / l - dx) * u, ny = dy + (ey / l - dy) * u, nz = dz + (ez / l - dz) * u, ln = Math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-9; cotes[c] = nx / ln; cotes[c + 1] = ny / ln; cotes[c + 2] = nz / ln;
  }
  sortie[0] = x - x0; sortie[1] = y - y0; sortie[2] = z - z0; return touche;
}
/** Une jambe qui se lève emmène ses côtés : ce qui était devant la cuisse debout passe dessus quand elle se couche. */
function tourner(cotes, avant, corps, nb) {
  for (let k = 0; k < nb; k++) {
    const b = 8 * k; let ax = avant[b + 4] - avant[b], ay = avant[b + 5] - avant[b + 1], az = avant[b + 6] - avant[b + 2], bx = corps[b + 4] - corps[b], by = corps[b + 5] - corps[b + 1], bz = corps[b + 6] - corps[b + 2];
    const la = Math.sqrt(ax * ax + ay * ay + az * az) + 1e-9, lb = Math.sqrt(bx * bx + by * by + bz * bz) + 1e-9; ax /= la; ay /= la; az /= la; bx /= lb; by /= lb; bz /= lb;
    const vx = ay * bz - az * by, vy = az * bx - ax * bz, vz = ax * by - ay * bx, c = ax * bx + ay * by + az * bz; if (vx * vx + vy * vy + vz * vz < 1e-12) continue; const g = 1 / (1 + c);
    for (let q = 3 * k; q < cotes.length; q += 3 * nb) { const x = cotes[q], y = cotes[q + 1], z = cotes[q + 2], d = (vx * x + vy * y + vz * z) * g; cotes[q] = x * c + vy * z - vz * y + vx * d; cotes[q + 1] = y * c + vz * x - vx * z + vy * d; cotes[q + 2] = z * c + vx * y - vy * x + vz * d; }
  }
}
/** La pointe d'un genou qui a crevé l'étoffe : ce qui est entré loin dedans ressort par devant, jamais par l'arrière. */
function parDevant(x, y, z, corps, e) {
  for (let o = 0; o < 48; o += 24) {
    const m = corps[o + 7] + e, ex = x - corps[o + 4], ey = y - corps[o + 5], ez = z - corps[o + 6], h = ex * ex + ey * ey + ez * ez; if (h > 0.6 * m * m) continue;
    let dx = corps[o + 4] - (corps[o] + corps[o + 12]) / 2, dy = corps[o + 5] - (corps[o + 1] + corps[o + 13]) / 2, dz = corps[o + 6] - (corps[o + 2] + corps[o + 14]) / 2 + 0.03; const l = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9; dx /= l; dy /= l; dz /= l;
    const p = ex * dx + ey * dy + ez * dz, f = Math.min(0.03, Math.sqrt(p * p + m * m - h) - p); sortie[0] = dx * f; sortie[1] = dy * f; sortie[2] = dz * f; return 1;
  }
  return 0;
}
/** Le milieu des fils ne traverse pas non plus une jambe : c'est ce qui tient l'étoffe sur la pointe d'un genou. */
function heurterFils(E, X, W, corps, nb, e, cotes, tendue) {
  for (let k = 0, q = 0; k < E.length; k += 4, q += 3 * nb) {
    if (!(E[k + 3] > 0)) continue; const a = E[k] | 0, b = E[k + 1] | 0, A = 3 * a, B = 3 * b, s = W[a] + W[b];
    const x = (X[A] + X[B]) / 2, y = (X[A + 1] + X[B + 1]) / 2, z = (X[A + 2] + X[B + 2]) / 2; if (!(tendue && parDevant(x, y, z, corps, e)) && !sortir(x, y, z, corps, 0, nb, e, cotes, q)) continue;
    const f = 2 / s, g = f * W[a] / 1, h = f * W[b] / 1; for (let l = 0; l < 3; l++) { X[A + l] += sortie[l] * g * 0.7; X[B + l] += sortie[l] * h * 0.7; }
  }
}
/** La main posée sur la cuisse appuie sur l'étoffe : elle ne disparaît pas dedans. mains : poignet puis bout des doigts, à gauche et à droite. */
function appuyer(mains, ids, X, W) {
  for (let m = 0; m < 12; m += 6) {
    const mx = mains[m], my = mains[m + 1], mz = mains[m + 2], ux = mains[m + 3] - mx, uy = mains[m + 4] - my, uz = mains[m + 5] - mz, l = ux * ux + uz * uz + 1e-9;
    for (let k = 0; k < ids.length; k++) {
      const o = 3 * ids[k]; if (!W[ids[k]]) continue; const x = X[o] - mx, z = X[o + 2] - mz, s = Math.min(1, Math.max(0, (x * ux + z * uz) / l)), dx = x - ux * s, dz = z - uz * s, r = dx * dx + dz * dz; if (r > 0.0036) continue;
      const h = my + uy * s - 0.02 + 2 * r; if (X[o + 1] > h && X[o + 1] < h + 0.08) X[o + 1] = Math.max(h, X[o + 1] - 0.008);
    }
  }
}
/** Une facette large coupe tout droit au travers d'un genou : son centre et le milieu de ses côtés en sortent aussi. */
function heurterFacettes(F, couche, X, W, corps, nb, e, neutre) {
  for (let f = 0; f < F.length; f += 3) {
    if (couche[F[f]] !== 0) continue;
    for (let m = 0; m < 4; m++) { // le centre, puis les trois côtés
      const a = F[f + (m === 2 ? 1 : m === 3 ? 2 : 0)], b = F[f + (m === 1 ? 1 : m === 2 ? 2 : m === 3 ? 0 : 1)], c = m ? a : F[f + 2], n = m ? 2 : 3; let x = X[3 * a] + X[3 * b], y = X[3 * a + 1] + X[3 * b + 1], z = X[3 * a + 2] + X[3 * b + 2]; if (!m) { x += X[3 * c]; y += X[3 * c + 1]; z += X[3 * c + 2]; }
      neutre.fill(0); if (!parDevant(x / n, y / n, z / n, corps, e) && !sortir(x / n, y / n, z / n, corps, 0, nb, e, neutre, 0)) continue;
      for (let l = 0; l < 3; l++) { X[3 * a + l] += 0.7 * W[a] * sortie[l]; X[3 * b + l] += 0.7 * W[b] * sortie[l]; if (!m) X[3 * c + l] += 0.7 * W[c] * sortie[l]; }
    }
  }
  neutre.fill(0);
}
/** Le noeud i sort du corps, du siège, de la couche du dessous et du sol ; l'étoffe accroche ce qu'elle touche. */
function heurter(i, X, V, corps, nb, siege, e, j, Nn, cotes) {
  const o = 3 * i; let x = X[o], y = X[o + 1], z = X[o + 2], touche = 0;
  if (sortir(x, y, z, corps, 0, nb, e, cotes, 3 * nb * i)) { x += sortie[0]; y += sortie[1]; z += sortie[2]; touche = 1; }
  if (siege) { // tabouret : une boîte aux flancs droits
    const lx = siege[1], lz = siege[2], z0 = siege[3], dx = lx + e - Math.abs(x), dz = lz + e - Math.abs(z - z0), dy = siege[0] + e - y;
    const ux = 0.09 - dx, uz = 0.09 - dz, ar = ux > 0 && uz > 0 ? Math.sqrt(ux * ux + uz * uz) - 0.09 : -1; // coins arrondis
    if (dx > 0 && dz > 0 && dy > 0 && ar < 0) { if (ar > -0.09 && dy >= 0.05) { const f = -ar / (ar + 0.09 + 1e-6); x += (x < 0 ? -1 : 1) * Math.min(0.03, ux * f); z += (z < z0 ? -1 : 1) * Math.min(0.03, uz * f); } else if (dy < 0.05 || (dy < dx && dy < dz)) y += dy; else if (dx < dz) x += x < 0 ? -dx : dx; else z += z < z0 ? -dz : dz; touche = 1; }
  }
  if (j >= 0) { const J = 3 * j, c = (x - X[J]) * Nn[J] + (y - X[J + 1]) * Nn[J + 1] + (z - X[J + 2]) * Nn[J + 2]; if (c < 0.009 && c > -0.05) { x += Nn[J] * (0.009 - c); y += Nn[J + 1] * (0.009 - c); z += Nn[J + 2] * (0.009 - c); touche = 1; } }
  if (y < e) { y = e; touche = 2; }
  X[o] = x; X[o + 1] = y; X[o + 2] = z;
  if (touche) { const f = touche > 1 ? 0.5 : 0.22; V[o] += (x - V[o]) * f; V[o + 1] += (y - V[o + 1]) * f; V[o + 2] += (z - V[o + 2]) * f; }
}

/**
 * d : { p, no, index, si, sw, habits (pièce de chaque sommet), os (matrices 16 x nb), mous (1 : os de jupe),
 *       corps (8 nombres par boudin : a, rayon, b, rayon), cles : { nb, os, corps } du debout à l'assis, bout à bout, siege ([hauteur, demi-largeur, demi-profondeur, z] ou null), ample, graine }
 * Renvoie { dp, dn } : écarts à ajouter au modèle au repos ; dn.w : creux (-1 à 0) et bosses (0 à 1) de l'étoffe.
 */
export function poser(d) {
  const { p, no, index, si, sw, habits, os, mous, corps, siege } = d, n = p.length / 3;
  let g = (d.graine || 1) * 7919 % 2147483647; const alea = () => { g = (g * 48271) % 2147483647; return g / 2147483647; };
  // 1. Où l'ossature de jupe met chaque sommet, et sa matrice
  const S = new Float32Array(3 * n), B = new Float32Array(12 * n), mou = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 4; k++) {
      const w = sw[4 * i + k]; if (!w) continue; const o = 16 * si[4 * i + k]; mou[i] += w * mous[si[4 * i + k]];
      for (let c = 0; c < 4; c++) for (let l = 0; l < 3; l++) B[12 * i + 3 * c + l] += w * os[o + 4 * c + l];
    }
    for (let l = 0; l < 3; l++) S[3 * i + l] = B[12 * i + l] * p[3 * i] + B[12 * i + 3 + l] * p[3 * i + 1] + B[12 * i + 6 + l] * p[3 * i + 2] + B[12 * i + 9 + l];
    mou[i] = Math.max(mou[i], pendu(habits[i], p[3 * i], p[3 * i + 1], p[3 * i + 2]));
  }
  // 2. Les noeuds : sommets confondus d'une même pièce
  const noeud = new Int32Array(n).fill(-1), cles = new Map(), r = [], x = [], w = [], couche = [], de = [];
  const prendre = (i) => {
    if (noeud[i] >= 0) return noeud[i];
    const h = habits[i] & 15, c = h + ',' + Math.round(p[3 * i] * 2e4) + ',' + Math.round(p[3 * i + 1] * 2e4) + ',' + Math.round(p[3 * i + 2] * 2e4); let k = cles.get(c);
    if (k === undefined) { k = w.length; cles.set(c, k); r.push(p[3 * i], p[3 * i + 1], p[3 * i + 2]); x.push(S[3 * i], S[3 * i + 1], S[3 * i + 2]); const li = COUCHE[h] === 0 ? doux(1.03, 0.93, p[3 * i + 1]) : 1; w.push(mou[i] > 0.05 && li > 0.02 ? Math.min(1, mou[i] * 2.5) * li : 0); // la robe est tenue à la taille, sous la ceinture
    couche.push(COUCHE[h]); de.push(i); }
    return noeud[i] = k;
  };
  let basRobe = 9; for (let i = 0; i < n; i++) if ((habits[i] & 15) === 1) basRobe = Math.min(basRobe, p[3 * i + 1]);
  const F = [], fond = [];
  for (let f = 0; f < index.length; f += 3) {
    const a = index[f], b = index[f + 1], c = index[f + 2]; if (mou[a] + mou[b] + mou[c] < 0.02) continue;
    const ux = p[3 * b] - p[3 * a], uy = p[3 * b + 1] - p[3 * a + 1], uz = p[3 * b + 2] - p[3 * a + 2], vx = p[3 * c] - p[3 * a], vy = p[3 * c + 1] - p[3 * a + 1], vz = p[3 * c + 2] - p[3 * a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    const A = prendre(a), C = prendre(b), D = prendre(c); if (A === C || C === D || A === D) continue;
    // Le disque qui ferme la robe en bas n'est pas de l'étoffe : il suivra l'ourlet
    if ((habits[a] & 15) === 1 && Math.abs(ny) / l > 0.75 && Math.max(p[3 * a + 1], p[3 * b + 1], p[3 * c + 1]) < basRobe + 0.05) fond.push(A, C, D); else F.push(A, C, D);
  }
  const N = w.length; if (!N) return { dp: new Float32Array(3 * n), dn: new Int8Array(4 * n) };
  const X = Float32Array.from(r), R = Float32Array.from(r), W = Float32Array.from(w), V = Float32Array.from(X), tenu = new Uint8Array(N); for (const k of F) tenu[k] = 1;
  const piece = de.map((i) => habits[i] & 15), hote = cousus(N, F, R, piece);
  // 3. Fils tendus et raideur au pli
  let basCape = 9; for (let i = 0; i < N; i++) if (couche[i] === 4) basCape = Math.min(basCape, R[3 * i + 1]); const court = siege ? 0 : 0.62 * doux(0.75, 0.25, basCape);
  const L = [[], [], [], [], []], bords = new Map(), long = (a, b, ample) => {
    const dx = R[3 * a] - R[3 * b], dy = R[3 * a + 1] - R[3 * b + 1], dz = R[3 * a + 2] - R[3 * b + 2], l = Math.hypot(dx, dy, dz) || 1e-5, y = (R[3 * a + 1] + R[3 * b + 1]) / 2;
    // Le manteau : la longueur de trop se ramasse en plis sous les cuisses au lieu de traîner par terre
    if (piece[a] === 5) return l * (1 - court * ((dy * dy) / (l * l)) * doux(0.95, 0.72, y) - 0.3 * court * ((dx * dx + dz * dz) / (l * l)) * doux(0.8, 0.4, y));
    // Jambes croisées : devant, l'étoffe se creuse d'un genou à l'autre, et l'ourlet remonte assez pour laisser voir les pieds
    const av = d.tendue && couche[a] === 0 ? doux(-0.08, 0.11, (R[3 * a + 2] + R[3 * b + 2]) / 2) : 0, plat = (dx * dx + dz * dz) / (l * l);
    return l * (1 + (ample * doux(0.92, 0.5, y) + CREUX * av * doux(0.8, 0.6, y) * doux(0.3, 0.42, y)) * plat - COURT * av * (1 - plat) * doux(0.56, 0.44, y));
  };
  for (let f = 0; f < F.length; f += 3) for (let k = 0; k < 3; k++) {
    const a = F[f + k], b = F[f + (k + 1) % 3], c = F[f + (k + 2) % 3]; if (hote[a] >= 0 || hote[b] >= 0 || hote[c] >= 0) continue; const cle = a < b ? a * N + b : b * N + a, v = bords.get(cle), q = couche[a], ample = q === 0 || q === 1 ? d.ample : q === 4 ? 0.06 : 0.04;
    if (v === undefined) { bords.set(cle, c); if (W[a] + W[b] > 0) L[q].push(a, b, long(a, b, ample), 1); } else if (v >= 0 && v !== c) { bords.set(cle, -1); if (W[c] + W[v] > 0) L[q].push(c, v, long(c, v, ample), 0); }
  }
  // Où se tient l'étoffe attachée au corps, à chaque étape du mouvement
  const tous = corps.length / 8, jambes = tous - 5, K = d.cles.nb, nos = os.length, ncs = corps.length, tenus = []; for (let i = 0; i < N; i++) if (tenu[i] && !W[i]) tenus.push(i);
  const A = new Float32Array(K * tenus.length * 3); for (let c = 0; c < K; c++) for (let u = 0; u < tenus.length; u++) { const i = de[tenus[u]]; for (let k = 0; k < 4; k++) { const v = sw[4 * i + k]; if (!v) continue; const o = c * nos + 16 * si[4 * i + k]; for (let l = 0; l < 3; l++) A[3 * (c * tenus.length + u) + l] += v * (d.cles.os[o + l] * p[3 * i] + d.cles.os[o + 4 + l] * p[3 * i + 1] + d.cles.os[o + 8 + l] * p[3 * i + 2] + d.cles.os[o + 12 + l]); } }
  const chair = new Float32Array(ncs), ancien = new Float32Array(ncs), MOUVEMENT = d.tendue ? 110 : 150, REPOS = d.tendue ? 55 : 90;
  const epaules = tenus.filter((i) => piece[i] === 5 && mou[de[i]] > 0.03), neutre = new Float32Array(3 * tous); // tenues au corps, elles laissent quand même passer le bras
  const bouger = (s) => { const f = Math.min(1, s / MOUVEMENT) * (K - 1), a = Math.min(K - 2, Math.floor(f)), t = f - a; for (let k = 0; k < ncs; k++) chair[k] = d.cles.corps[a * ncs + k] * (1 - t) + d.cles.corps[(a + 1) * ncs + k] * t; for (let u = 0; u < tenus.length; u++) for (let l = 0; l < 3; l++) X[3 * tenus[u] + l] = A[3 * (a * tenus.length + u) + l] * (1 - t) + A[3 * ((a + 1) * tenus.length + u) + l] * t; for (const i of epaules) { if (sortir(X[3 * i], X[3 * i + 1], X[3 * i + 2], chair, tous - 4, tous, 0.032 - 0.02 * doux(1.3, 1.39, R[3 * i + 1]), neutre, 0)) for (let l = 0; l < 3; l++) X[3 * i + l] += sortie[l]; neutre.fill(0); } };
  // 4. Une couche après l'autre ; chacune se pose sur le corps et sur celles du dessous
  const Nn = new Float32Array(3 * N), faits = []; let grille = null; const PASG = 0.06, cleG = (a, b, c) => ((a + 64) * 128 + b + 64) * 128 + c + 64;
  const normales = (q) => {
    for (let i = 0; i < N; i++) if (couche[i] === q) Nn[3 * i] = Nn[3 * i + 1] = Nn[3 * i + 2] = 0;
    for (let f = 0; f < F.length; f += 3) {
      const a = 3 * F[f], b = 3 * F[f + 1], c = 3 * F[f + 2]; if (couche[F[f]] !== q) continue;
      const ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const k of [a, b, c]) { Nn[k] += nx; Nn[k + 1] += ny; Nn[k + 2] += nz; }
    }
    for (let i = 0; i < N; i++) if (couche[i] === q) { const l = Math.hypot(Nn[3 * i], Nn[3 * i + 1], Nn[3 * i + 2]) || 1; Nn[3 * i] /= l; Nn[3 * i + 1] /= l; Nn[3 * i + 2] /= l; }
  };
  for (let q = 0; q < 5; q++) {
    const E = Float32Array.from(L[q]), ids = []; for (let i = 0; i < N; i++) if (couche[i] === q && tenu[i] && hote[i] < 0) ids.push(i); if (!ids.length) continue;
    const cape = q === 4 && ids.some((i) => piece[i] === 5), nb = cape ? tous : jambes, tendue = d.tendue && q === 0, e = EPAIS + 0.0075 * q, voisin = new Int32Array(N).fill(-1);
    for (const i of ids) if (W[i]) for (let k = 0; k < 3; k++) { X[3 * i + k] = R[3 * i + k] + (alea() - 0.5) * 0.006; V[3 * i + k] = X[3 * i + k]; }
    const PASSES = MOUVEMENT + REPOS, cotes = new Float32Array(3 * nb * N), cotesF = new Float32Array(3 * nb * (E.length / 4));
    for (let s = 0; s < PASSES; s++) {
      ancien.set(chair); bouger(s); if (s && s <= MOUVEMENT) { tourner(cotes, ancien, chair, nb); tourner(cotesF, ancien, chair, nb); } const amorti = s < PASSES - 40 ? 0.96 : 0.82, pese = -9.8 * PAS * PAS;
      for (const i of ids) { if (!W[i]) continue; const o = 3 * i; for (let k = 0; k < 3; k++) { const a = X[o + k]; let m = (a - V[o + k]) * amorti; m = m > 0.02 ? 0.02 : m < -0.02 ? -0.02 : m; V[o + k] = a; X[o + k] = a + m + (k === 1 ? pese : 0); }
        if (q === 0 && !siege && (tendue || d.ample > 0.2) && X[o + 1] < 0.22) { const g = (tendue ? OURLET : 0.01) * (1 - X[o + 1] / 0.22); X[o] -= X[o] * g; X[o + 2] -= (X[o + 2] - 0.1) * g; } } // l'ourlet rentre sous les genoux au lieu de pendre comme une nappe
      if (grille && s >= MOUVEMENT * 0.8 && s % 6 === 0) for (const i of ids) { if (!W[i]) continue; const a = Math.round(X[3 * i] / PASG), b = Math.round(X[3 * i + 1] / PASG), c = Math.round(X[3 * i + 2] / PASG); let m = 0.0049, j = -1; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (let z = -1; z < 2; z++) { const l = grille.get(cleG(a + u, b + v, c + z)); if (l) for (const t of l) { const h = (X[3 * t] - X[3 * i]) ** 2 + (X[3 * t + 1] - X[3 * i + 1]) ** 2 + (X[3 * t + 2] - X[3 * i + 2]) ** 2; if (h < m) { m = h; j = t; } } } voisin[i] = j; }
      if (tendue && d.mains && s >= MOUVEMENT) appuyer(d.mains, ids, X, W);
      for (let it = 0; it < 8; it++) {
        tendre(E, X, W, cape ? 0.6 : q === 4 ? 1 : 0, tendue ? 0.03 : 0.35); if (it % 2 === 0) continue; if (it === 3 || it === 7) heurterFils(E, X, W, chair, nb, e - 0.003, cotesF, tendue);
        for (let u = 0; u < ids.length; u++) if (W[ids[u]]) heurter(ids[u], X, V, chair, nb, s > MOUVEMENT * 0.6 ? siege : null, e, voisin[ids[u]], Nn, cotes);
      }
    }
    if (cape) { // la laine épaisse arrondit ce qu'un fil casse : ni pointe, ni aile à l'épaule
      const som = new Float32Array(3 * N), nbv = new Float32Array(N);
      for (let t = 0; t < 6; t++) {
        som.fill(0); nbv.fill(0); for (let k = 0; k < E.length; k += 4) if (E[k + 3] > 0) { const a = E[k] | 0, b = E[k + 1] | 0; nbv[a]++; nbv[b]++; for (let l = 0; l < 3; l++) { som[3 * a + l] += X[3 * b + l]; som[3 * b + l] += X[3 * a + l]; } }
        for (const i of ids) if ((W[i] || mou[de[i]] > 0.03) && nbv[i] > 2) { const f = 0.5 * doux(0.98, 1.1, R[3 * i + 1]); for (let l = 0; l < 3; l++) X[3 * i + l] += f * (som[3 * i + l] / nbv[i] - X[3 * i + l]); if (W[i]) heurter(i, X, V, chair, nb, siege, e - (t < 4 ? 0.01 : 0.004), voisin[i], Nn, cotes); }
        for (const i of epaules) { if (sortir(X[3 * i], X[3 * i + 1], X[3 * i + 2], chair, tous - 4, tous, 0.034 - 0.02 * doux(1.3, 1.39, R[3 * i + 1]), neutre, 0)) for (let l = 0; l < 3; l++) X[3 * i + l] += sortie[l]; neutre.fill(0); }
      }
    }
    else if (q === 0 && !siege && (tendue || d.ample > 0.2)) { // la robe retombe en rond entre les genoux : ni boîte, ni coin dressé
      const som = new Float32Array(3 * N), nbv = new Float32Array(N);
      for (let t = 0; t < (tendue ? 5 : 1); t++) {
        som.fill(0); nbv.fill(0); for (let k = 0; k < E.length; k += 4) if (E[k + 3] > 0) { const a = E[k] | 0, b = E[k + 1] | 0; nbv[a]++; nbv[b]++; for (let l = 0; l < 3; l++) { som[3 * a + l] += X[3 * b + l]; som[3 * b + l] += X[3 * a + l]; } }
        if (tendue && d.mains) appuyer(d.mains, ids, X, W);
        for (const i of ids) if (W[i] > 0.9 && nbv[i] > 2) { const o = 3 * i, n = nbv[i]; X[o] += 0.4 * (som[o] / n - X[o]); X[o + 1] += 0.4 * Math.min(0.004, som[o + 1] / n - X[o + 1]); X[o + 2] += 0.4 * (som[o + 2] / n - X[o + 2]); heurter(i, X, V, chair, nb, siege, tendue ? e - 0.008 : e, voisin[i], Nn, cotes); }
        if (tendue) for (let u = 0; u < 2; u++) heurterFacettes(F, couche, X, W, chair, nb, e - 0.012, neutre);
      }
    }
    // Le bourrelet du burnous se replie : trop raide pour suivre le sol, il pendrait comme un fil de fer. Le galon, lui, est dans l'étoffe
    const haut = new Map(); if (q === 4) for (let i = 0; i < N; i++) if (hote[i] >= 0 && piece[i] === 5 && W[i]) { const c = R[3 * i] > 0 ? 1 : 0, h = haut.get(c); if (h === undefined || R[3 * i + 1] > R[3 * h + 1]) haut.set(c, i); }
    for (let i = 0; i < N; i++) if (couche[i] === q && hote[i] >= 0) { const h = W[i] ? haut.get(R[3 * i] > 0 ? 1 : 0) : undefined; for (let l = 0; l < 3; l++) X[3 * i + l] = h !== undefined ? X[3 * hote[h] + l] : X[3 * hote[i] + l] + R[3 * i + l] - R[3 * hote[i] + l]; }
    normales(q); faits.push(...ids); grille ??= new Map();
    for (const i of ids) { const c = cleG(Math.round(X[3 * i] / PASG), Math.round(X[3 * i + 1] / PASG), Math.round(X[3 * i + 2] / PASG)), l = grille.get(c); if (l) l.push(i); else grille.set(c, [i]); }
  }
  // 5. Le fond de robe suit l'ourlet
  if (fond.length) {
    const som = new Float32Array(3 * N), nbv = new Float32Array(N), libres = new Set(); for (const k of fond) if (!tenu[k]) libres.add(k);
    for (let t = 0; t < 40; t++) {
      som.fill(0); nbv.fill(0); for (let f = 0; f < fond.length; f += 3) for (let k = 0; k < 3; k++) { const a = fond[f + k], b = fond[f + (k + 1) % 3]; for (const [u, v] of [[a, b], [b, a]]) { nbv[u]++; for (let c = 0; c < 3; c++) som[3 * u + c] += X[3 * v + c]; } }
      for (const k of libres) for (let c = 0; c < 3; c++) X[3 * k + c] = som[3 * k + c] / nbv[k] + (c === 1 && siege ? 0.004 : 0);
    }
    for (const k of libres) { Nn[3 * k + 1] = -1; }
  }
  // 6. Creux et bosses, lus sur la courbure de l'étoffe posée ; puis retour au repos
  const creux = new Float32Array(N), nbc = new Float32Array(N), moy = new Float32Array(3 * N), Nr = new Float32Array(3 * N);
  for (let f = 0; f < F.length; f += 3) {
    const t = [F[f], F[f + 1], F[f + 2]], [a, b, c] = t.map((k) => 3 * k), ux = R[b] - R[a], uy = R[b + 1] - R[a + 1], uz = R[b + 2] - R[a + 2], vx = R[c] - R[a], vy = R[c + 1] - R[a + 1], vz = R[c + 2] - R[a + 2], nn = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (let k = 0; k < 3; k++) { const u = t[k], v = t[(k + 1) % 3], z = t[(k + 2) % 3]; nbc[u] += 2; for (let l = 0; l < 3; l++) { moy[3 * u + l] += X[3 * v + l] + X[3 * z + l]; Nr[3 * u + l] += nn[l]; } }
  }
  for (let i = 0; i < N; i++) { if (nbc[i]) { let c = 0; for (let k = 0; k < 3; k++) c += (X[3 * i + k] - moy[3 * i + k] / nbc[i]) * Nn[3 * i + k]; creux[i] = Math.max(-1, Math.min(1, c / 0.011)); } const l = Math.hypot(Nr[3 * i], Nr[3 * i + 1], Nr[3 * i + 2]) || 1; Nr[3 * i] /= l; Nr[3 * i + 1] /= l; Nr[3 * i + 2] /= l; }
  for (let i = 0; i < n; i++) if (noeud[i] >= 0 && !W[noeud[i]] && !(piece[noeud[i]] === 5 && mou[i] > 0.03)) noeud[i] = -1;
  const r1 = ramener(d, B, noeud, X, Nn, Nr, creux); ajuster(d, noeud, r1.dp, basRobe, B, corps); if (!d.moyen) return r1;
  // 7. Le même habit, relevé pour le corps vu de plus loin
  const libre = new Float32Array(3 * tous), hors = (a, b, c, marge, e) => { libre.fill(0); const t = sortir(a, b, c, corps, 0, marge > 0.02 ? tous : jambes, marge, libre, 0); e[0] = sortie[0]; e[1] = sortie[1]; e[2] = sortie[2]; return t; };
  const r2 = relever(d.moyen, os, mous, { R, X, Nn, Nr, creux, piece: piece.map((h, i) => (hote[i] >= 0 ? -1 : h)), basRobe, corps }, hors); return { ...r1, dp2: r2.dp, dn2: r2.dn };
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = ({ data }) => { const r = poser(data); self.postMessage({ numero: data.numero, ...r }, [r.dp.buffer, r.dn.buffer, ...(r.dp2 ? [r.dp2.buffer, r.dn2.buffer] : [])]); };
