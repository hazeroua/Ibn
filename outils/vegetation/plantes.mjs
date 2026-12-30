// Fabrique une plante ou une pierre : { nom, niveaux: [Forme], photos: [{ couche, case, d }] }. Appelé dans un fil par espèce.
import { ouvrir, rassembler, morceaux } from './lire.mjs'; import { reduire } from './reduire.mjs';
import { Forme, bouquets, choisirModeles, eclairer, hasard, unite, dot, croix } from './rameaux.mjs';
import { ARBRES, HERBES, PIERRES, numero } from './catalogue.mjs';

const GARDE = 1.12, C = 1024, cadre = ([x, y], m = 3) => [(x * 256 + m) / C, (y * 256 + m) / C, ((x + 1) * 256 - m) / C, ((y + 1) * 256 - m) / C];
const dansPlace = (p) => (u, v) => { const m = 1.5 / p.t; return [(p.x + (m + Math.min(1, Math.max(0, u)) * (1 - 2 * m)) * p.t) / C, (p.y + (m + Math.min(1, Math.max(0, v)) * (1 - 2 * m)) * p.t) / C]; };
const coin = (p) => (u, v) => dansPlace(p)(0.70 + ((u * 3) % 1) * 0.2, 0.42 + ((v * 3) % 1) * 0.4);

/** Pied et milieu du modèle : on centre sur le tronc, au sol. */
function centrer(P) { let bas = 1e9; for (let i = 1; i < P.length; i += 3) bas = Math.min(bas, P[i]); let x = 0, z = 0, n = 0; for (let i = 0; i < P.length; i += 3) if (P[i + 1] < bas + 0.28) { x += P[i]; z += P[i + 2]; n++; } return [x / n, Math.max(bas, -0.05), z / n]; }

/** Les feuilles deviennent plus étroites (olivier) ; une jumelle tournée garde le feuillage fourni. */
function affiner(G, M, k) {
  const nT = [], P = [...[]], N = [], U = [], ajout = (p, n, u) => { P.push(...p); N.push(...n); U.push(...u); return P.length / 3 - 1; };
  for (let m = 0; m < M.n; m++) {
    const S = new Map(), l = []; for (let q = M.de[m]; q < M.de[m + 1]; q++) for (let e = 0; e < 3; e++) l.push(G.T[3 * M.tris[q] + e]);
    // Grand axe : le plus long écart ; second axe : le plus large, en travers
    const v = [...new Set(l)], c = [M.c[3 * m], M.c[3 * m + 1], M.c[3 * m + 2]], at = (i) => [G.P[3 * i] - c[0], G.P[3 * i + 1] - c[1], G.P[3 * i + 2] - c[2]]; let a = [0, 1, 0], d = 0; for (const i of v) { const p = at(i), h = Math.hypot(...p); if (h > d) { d = h; a = p; } } a = unite(a);
    let b = [1, 0, 0], e2 = 0; for (const i of v) { const p = at(i), t = dot(p, a), q = p.map((x, e) => x - a[e] * t), h = Math.hypot(...q); if (h > e2) { e2 = h; b = q; } } b = unite(b); const n = croix(a, b);
    for (const tour of [0, 1, 2]) { S.clear(); const co = Math.cos(tour * 1.25), si = Math.sin(tour * 1.25), dec = [0, 0.45, -0.4][tour] * d, reduit = [0.86, 0.74, 0.8][tour];
      for (const i of l) { let r = S.get(i); if (r === undefined) { const p = at(i).map((x) => x * reduit), t = dot(p, a), s = dot(p, b) * k, w = dot(p, n), B = s * co - w * si, W = s * si + w * co, nn = [G.N[3 * i], G.N[3 * i + 1], G.N[3 * i + 2]], nb = dot(nn, b), nw = dot(nn, n), na = dot(nn, a); r = ajout(c.map((x, e) => x + a[e] * (t * 1.08 + dec) + b[e] * B + n[e] * W), a.map((x, e) => x * na + b[e] * (nb * co - nw * si) + n[e] * (nb * si + nw * co)), [G.U[2 * i], G.U[2 * i + 1]]); S.set(i, r); } nT.push(r); } }
  }
  return { P: Float32Array.from(P), N: Float32Array.from(N), U: Float32Array.from(U), T: Uint32Array.from(nT) };
}

export function arbre(source, nom) {
  const A = ARBRES[nom], modele = ouvrir(source, A.modele), h = hasard([...nom].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)), bois = A.tronc ? rassembler(modele, A.noeud, [A.tronc[0]]) : null; let G = rassembler(modele, A.noeud, [A.branches[0]]), feuilles = null;
  const origine = centrer(bois ? bois.P : G.P), poser = (o) => { if (o) for (let i = 0; i < o.P.length; i++) o.P[i] -= origine[i % 3]; }; poser(bois); poser(G);
  let MB = morceaux(G); const diag = (M, m) => Math.hypot(M.max[3 * m] - M.min[3 * m], M.max[3 * m + 1] - M.min[3 * m + 1], M.max[3 * m + 2] - M.min[3 * m + 2]);
  const extraire = (O, M, garde) => { const t = []; for (let m = 0; m < M.n; m++) if (garde(m)) for (let q = M.de[m]; q < M.de[m + 1]; q++) { const k = 3 * M.tris[q]; t.push(O.T[k], O.T[k + 1], O.T[k + 2]); } return { ...O, T: Uint32Array.from(t) }; };
  const lots = []; // feuilles à photographier, avec leur image
  if (A.mele) { feuilles = extraire(G, MB, (m) => diag(MB, m) < A.mele); G = extraire(G, MB, (m) => diag(MB, m) >= A.mele); MB = morceaux(G); lots.push({ G: feuilles, m: A.branches[0] }); } else for (const k of A.feuilles) { let O = rassembler(modele, A.noeud, [k]); poser(O); if (A.etroit && k === A.feuilles[0]) O = affiner(O, morceaux(O), A.etroit); lots.push({ G: O, m: k }); }
  // Branches gardées en volume : les plus épaisses d'abord ; les fines ne vivent que dans les photos
  const rayon = Array.from({ length: MB.n }, (_, m) => MB.aire[m] / (6.28 * Math.max(1e-4, diag(MB, m)))), ordre = rayon.map((_, m) => m).sort((a, b) => rayon[b] * Math.sqrt(diag(MB, b)) - rayon[a] * Math.sqrt(diag(MB, a))), gros = new Uint8Array(MB.n); let q = 0; for (const m of ordre) { if (q > A.triBranches[0] * 3.2) break; gros[m] = 1; q += MB.de[m + 1] - MB.de[m]; }
  const charpente = extraire(G, MB, (m) => gros[m]);
  // Centres et tailles des feuilles, toutes images confondues
  const F = lots.map((l) => morceaux(l.G)), nf = F.reduce((a, m) => a + m.n, 0), c = new Float32Array(nf * 3), w = new Float32Array(nf), r = new Float32Array(nf), ou = []; let i = 0; F.forEach((M, l) => { for (let m = 0; m < M.n; m++, i++) { c.set(M.c.subarray(3 * m, 3 * m + 3), 3 * i); w[i] = M.aire[m]; r[i] = diag(M, m) / 2; ou.push([l, m]); } });
  let haut = 0, bas = 1e9; for (let k = 0; k < nf; k++) { haut = Math.max(haut, c[3 * k + 1]); bas = Math.min(bas, c[3 * k + 1]); } const coeur = [0, bas + (haut - bas) * 0.42, 0]; { let s = 0; for (let k = 0; k < nf; k++) { coeur[0] += c[3 * k] * w[k]; coeur[2] += c[3 * k + 2] * w[k]; s += w[k]; } coeur[0] /= s; coeur[2] /= s; }
  const ampleur = A.ampleur ?? GARDE, sB = (p) => Math.min(0.5, Math.max(0, (p[1] - haut * 0.25) / haut)) * 0.10, sF = (p) => sB(p) + 0.06, photos = [];
  let mur = null; if (bois && A.socle) { mur = bois.T; const t = []; for (let k = 0; k < mur.length; k += 3) { const y = Math.max(bois.P[3 * mur[k] + 1], bois.P[3 * mur[k + 1] + 1], bois.P[3 * mur[k + 2] + 1]); if (y > A.socle) t.push(mur[k], mur[k + 1], mur[k + 2]); } bois.T = Uint32Array.from(t); } // le rond de terre du scan reste dehors
  const rB = bois ? reduire(bois, A.triTronc) : null, rC = reduire(charpente, A.triBranches), uvB = (A.branches[3] === 'coin' ? coin : dansPlace)(A.branches[2]), jourB = (p) => 0.55 + 0.45 * Math.min(1, Math.max(0, 1 - (p[1] - bas) / Math.max(0.3, haut - bas)));
  const niveaux = [0, 1].map((n) => {
    const f = new Forme(); if (bois) f.maillage(bois, rB[n], numero(A.tronc[1]), { uv: dansPlace(A.tronc[2]), souple: sB, jour: jourB }); f.maillage(charpente, rC[n], numero(A.branches[1]), { uv: uvB, souple: sB, jour: jourB });
    if (!A.bouquets[n]) return f;
    const B = bouquets(c, w, r, A.bouquets[n], h, coeur); eclairer(B, haut);
    let cellules, couche;
    if (A.cellules) { couche = numero(A.cellules[1]); cellules = A.cellules[2].map((k) => cadre(k)); } else {
      couche = numero(A.photos[n].couche); cellules = A.photos[n].cases.map((k) => cadre(k));
      choisirModeles(B, A.photos[n].cases.length, h).forEach((b, j) => {
        const d = [], ha = b.ha * GARDE, hb = b.hb * GARDE, hn = Math.max(ha, hb), de = [], proj = (O, k) => { const v = [O.P[3 * k] - b.c[0], O.P[3 * k + 1] - b.c[1], O.P[3 * k + 2] - b.c[2]], N = [O.N[3 * k], O.N[3 * k + 1], O.N[3 * k + 2]]; return [dot(v, b.b) / hb, dot(v, b.a) / ha, dot(v, b.n) / hn, dot(N, b.b), dot(N, b.a), dot(N, b.n), O.U[2 * k], O.U[2 * k + 1], 1, 1, 1]; };
        lots.forEach((L, l) => { const a = d.length / 11; for (const e of b.feuilles) if (ou[e][0] === l) { const M = F[l], m = ou[e][1]; for (let t = M.de[m]; t < M.de[m + 1]; t++) for (let s = 0; s < 3; s++) d.push(...proj(L.G, L.G.T[3 * M.tris[t] + s])); } if (d.length / 11 > a) de.push({ m: L.m, de: a, n: d.length / 11 - a }); });
        const a = d.length / 11; for (let m = 0; m < MB.n; m++) { if (gros[m]) continue; const e = [MB.c[3 * m] - b.c[0], MB.c[3 * m + 1] - b.c[1], MB.c[3 * m + 2] - b.c[2]]; if (Math.hypot(...e) > hn * 1.6) continue; const bout = []; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let t = MB.de[m]; t < MB.de[m + 1]; t++) { const T = [0, 1, 2].map((s) => proj(G, G.T[3 * MB.tris[t] + s])); if (T.every((s) => Math.abs(s[0]) < 0.97 && Math.abs(s[1]) < 0.99 && Math.abs(s[2]) < 1)) { bout.push(...T[0], ...T[1], ...T[2]); for (const s of T) { x0 = Math.min(x0, s[0]); x1 = Math.max(x1, s[0]); y0 = Math.min(y0, s[1]); y1 = Math.max(y1, s[1]); } } } const l = Math.hypot(x1 - x0, y1 - y0), au = Math.hypot((x0 + x1) / 2, (y0 + y1) / 2); if (bout.length && l > 0.42 && au < 0.72) for (const v of bout) d.push(v); } if (d.length / 11 > a) de.push({ m: A.branches[0], de: a, n: d.length / 11 - a, plein: true });
        photos.push({ couche: A.photos[n].couche, case: A.photos[n].cases[j], modele: A.modele, lots: de, d: Float32Array.from(d) });
      });
    }
    const B2 = B.map((b) => ({ ...b })); f.feuillage(B2, cellules, couche, coeur, haut, h, { souple: sF, ampleur: ampleur * (n ? 1.08 : 1), croisees: 2 }); return f;
  });
  return { nom, niveaux, photos };
}

/** Herbe ou petite plante : maillage réduit, souple vers le haut. */
export function herbe(source, nom) {
  const H = HERBES[nom], m = ouvrir(source, H.modele), G = rassembler(m, H.noeud, [0]); if (nom === 'jeune') { const M = morceaux(G), t = []; for (let k = 0; k < M.n; k++) if (M.c[3 * k] < -0.36) for (let q = M.de[k]; q < M.de[k + 1]; q++) for (let e = 0; e < 3; e++) t.push(G.T[3 * M.tris[q] + e]); G.T = Uint32Array.from(t); }
  const util = new Set(G.T); let x = 0, z = 0, bas = 1e9, haut = -1e9; for (const v of util) { x += G.P[3 * v]; z += G.P[3 * v + 2]; bas = Math.min(bas, G.P[3 * v + 1]); haut = Math.max(haut, G.P[3 * v + 1]); } x /= util.size; z /= util.size; const o = [x, Math.max(-0.02, bas), z]; for (let i = 0; i < G.P.length; i++) G.P[i] -= o[i % 3]; haut -= o[1];
  const T = reduire(G, H.tri, { souplesse: 4 }), large = Math.max(0.05, haut * 0.8);
  const niveaux = T.map((t) => { const f = new Forme(), N = { ...G, N: G.N.slice() }; for (const v of new Set(t)) { const n = unite([G.N[3 * v] * 0.35 + G.P[3 * v] / large * 0.5, Math.abs(G.N[3 * v + 1]) * 0.3 + 0.75, G.N[3 * v + 2] * 0.35 + G.P[3 * v + 2] / large * 0.5]); N.N.set(n, 3 * v); } f.maillage(N, t, numero(H.couche), { uv: dansPlace(H.place), genre: H.genre ?? 1, jour: (p) => 0.45 + 0.55 * Math.min(1, Math.max(0, p[1] / (haut * 0.6))), souple: (p) => Math.min(1, Math.max(0, p[1] / haut)) ** 1.6 * Math.min(0.5, haut * 0.55) }); return f; });
  return { nom, niveaux, photos: [] };
}

/** Pierre ou bois mort : trois niveaux, posé sur sa base. */
export function pierre(source, nom) {
  const D = PIERRES[nom], G = rassembler(ouvrir(source, D.modele), D.noeud, [0]), a = [9, 9, 9], b = [-9, -9, -9]; for (let i = 0; i < G.P.length; i++) { a[i % 3] = Math.min(a[i % 3], G.P[i]); b[i % 3] = Math.max(b[i % 3], G.P[i]); } const o = [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2]; for (let i = 0; i < G.P.length; i++) G.P[i] -= o[i % 3];
  return { nom, photos: [], niveaux: reduire(G, D.tri).map((t) => { const f = new Forme(); f.maillage(G, t, numero(D.couche), { uv: dansPlace(D.place), genre: 0 }); return f; }) };
}

/** Cyprès : une flamme serrée de rameaux dressés, creusée par endroits, sur un tronc court. */
export function cypres(nom, graine) {
  const h = hasard(graine), H = 9, R = (t, a) => (0.98 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.09 + t * 0.91)), 0.7) * (1 - t * 0.5)) * (1 + 0.10 * Math.sin(a * 3 + t * 7) + 0.07 * Math.sin(a * 5 - t * 13)), P = numero('ecorces'), uvB = coin({ x: 512, y: 0, t: 512 });
  return { nom, photos: [], niveaux: [[1500, 0.36], [340, 0.72]].map(([n, L], k) => {
    const f = new Forme(), m = k ? 5 : 10, an = [[-0.3, 0.30], [0.05, 0.21], [0.5, 0.17], [1.5, 0.15], [4, 0.10], [7.5, 0.03]]; an.forEach(([y, r], j) => { for (let i = 0; i <= m; i++) { const a = (i / m) * 6.2832, q = r * (1 + 0.13 * Math.sin(a * 3 + y * 2)); f.sommet([Math.cos(a) * q, y, Math.sin(a) * q], [Math.cos(a), 0, Math.sin(a)], 0.5, uvB(i / m / 3, y / 9), [P, 0, 0, 128]); if (j && i) { const v = f.sommets - 1, b = v - m - 1; f.i.push(b - 1, v, b, b - 1, v - 1, v); } } });
    const B = []; for (let i = 0; i < n; i++) { const t = Math.pow((i + h()) / n, 0.88), a = i * 2.39996 + h() * 0.5, fond = h() < 0.25 ? 0.62 : 0.86 + h() * 0.2, r = R(t, a) * fond, l = L * (0.8 + h() * 0.5) * (1 - 0.35 * t), o = [Math.cos(a), 0, Math.sin(a)], pen = 0.16 + h() * 0.22, ax = unite([o[0] * pen, 1, o[2] * pen]), b = unite(croix(ax, o)); B.push({ c: [o[0] * r, 0.35 + t * (H - 0.75), o[2] * r], a: ax, b, n: croix(b, ax).map((v) => -v), ha: l, hb: l * 0.42, jour: fond < 0.7 ? 0.45 : 0.72 + 0.28 * t, sortie: o }); }
    f.feuillage(B, [[0, 2], [1, 2], [2, 2], [3, 2], [0, 3], [1, 3], [2, 3], [3, 3]].map((c) => cadre(c)), numero('resineux'), [0, H * 0.4, 0], H, h, { souple: (p) => 0.02 + 0.30 * (Math.max(0, p[1]) / H) ** 2, croisees: k ? 1 : 2, ampleur: 1, cintre: 0.3 }); return f; }) };
}
/** Dattier : stipe écailleux, penché, couronne de palmes en V aux folioles pliées, régimes, palmes sèches qui pendent. */
export function palmier(nom, graine, penche) {
  const h = hasard(graine), H = 7.4, P = numero('ecorces'), G = numero('grands'), uvB = coin({ x: 512, y: 0, t: 512 }), axe = (t) => [penche * t * t, H * t - 0.4 * (1 - t), 0.2 * Math.sin(t * 3)], palmes = Array.from({ length: 46 }, (_, i) => ({ vieux: i >= 38, a: i * 2.39996 + h() * 0.4, u: i / 38, L: 2.7 + h() * 0.9, v: h(), nu: 128 + (h() - 0.5) * 120 }));
  return { nom, photos: [], niveaux: [0, 1].map((k) => {
    const f = new Forme(), m = k ? 6 : 18, rangs = k ? 8 : 88;
    for (let j = 0; j <= rangs; j++) { const t = j / rangs, c = axe(t), r0 = (0.23 - 0.05 * t) * (1 + 0.5 * Math.exp(-t * 26)); for (let i = 0; i <= m; i++) { const a = (i / m) * 6.2832, ec = k ? 0 : Math.abs((((i / m) * 9 + j * 0.5) % 1) - 0.5) * 2 * (j % 2 ? 1 : 0.35), r = r0 * (1 + ec * 0.20), n = unite([Math.cos(a), 0.25 - ec * 0.5, Math.sin(a)]); f.sommet([c[0] + Math.cos(a) * r, c[1] + ec * 0.03, c[2] + Math.sin(a) * r], n, 0.55 + ec * 0.45, uvB(i / m / 3, t * 0.33), [P, 255 * 0.10 * t * t, 0, 128]); if (j && i) { const v = f.sommets - 1, b = v - m - 1; f.i.push(b - 1, v, b, b - 1, v - 1, v); } } }
    const tete = axe(1), seg = k ? 4 : 9;
    palmes.forEach((q, i) => { if (k && i % 2 && !q.vieux) return; const L = q.vieux ? q.L * 0.75 : q.L, d = [Math.cos(q.a), 0, Math.sin(q.a)], w = [-d[2], 0, d[0]]; let p = [tete[0] + d[0] * 0.12, tete[1] + 0.1 - q.u * 0.25, tete[2] + d[2] * 0.12], an = q.vieux ? -0.9 - q.v * 0.4 : 1.25 - q.u * 1.25; const ouvre = 0.46 * (k ? 1.25 : 1), vrille = (q.v - 0.5) * 0.9;
      for (let s = 0; s <= seg; s++) { const t = s / seg, V = q.vieux ? 0.2 : 0.55 - 0.5 * t, e = [-Math.sin(an) * d[0], Math.cos(an), -Math.sin(an) * d[2]], j = q.vieux ? 0.55 : 0.6 + 0.4 * Math.min(1, t * 2), so = 255 * (0.10 + t * t * 0.42), nu = q.vieux ? 250 : q.nu, W = w.map((v, b) => v * Math.cos(vrille * t) + e[b] * Math.sin(vrille * t));
        for (const c of [-1, 0, 1]) { const x = p.map((v, b) => v + W[b] * c * ouvre + e[b] * Math.abs(c) * ouvre * V), n = unite(e.map((v, b) => v + W[b] * c * 0.55 + d[b] * 0.2 + (b === 1 ? 0.35 : 0))); f.sommet(x, n, j, [(3 + t * 1018) / C, (c * 0.5 + 0.5) * 250 / C + 3 / C], [G, so, 1, nu]); }
        if (s) { const v = f.sommets - 6; f.i.push(v, v + 3, v + 4, v, v + 4, v + 1, v + 1, v + 4, v + 5, v + 1, v + 5, v + 2); }
        const l = L / seg; p = [p[0] + d[0] * Math.cos(an) * l, p[1] + Math.sin(an) * l, p[2] + d[2] * Math.cos(an) * l]; an -= (q.vieux ? 0.4 : 1.75 + q.v * 0.5) / seg; } });
    return f; }) };
}
/** Plante sèche : trois ou quatre images croisées, inclinées, au niveau proche ; deux au loin. */
export function seche(nom, casesP, taille, graine) {
  const h = hasard(graine), couche = numero('silhouettes'); return { nom, photos: [], niveaux: [5, 2].map((n) => { const f = new Forme(); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI + h() * 0.5, l = taille * (0.8 + h() * 0.35), b = { c: [(h() - 0.5) * taille * 0.35, l * 0.49, (h() - 0.5) * taille * 0.35], a: unite([(h() - 0.5) * 0.35, 1, (h() - 0.5) * 0.35]), ha: l * 0.5, hb: l * 0.5, jour: 0.95 }; f.carte(b, [Math.cos(a), 0, Math.sin(a)], [-Math.sin(a), 0, Math.cos(a)], cadre(casesP[i % casesP.length]), couche, [0, -taille, 0], taille, (p) => Math.max(0, p[1] / taille) ** 1.5 * taille * 0.22, 128 + (h() - 0.5) * 120, 0.1); } return f; }) };
}
