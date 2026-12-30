// Le corps vu de plus loin porte la même étoffe assise que le corps proche : elle n'est pas recalculée, elle est relevée sur lui.
// Sans cela, les plis changeraient de place sous nos yeux en approchant. Tourne dans le fil d'etoffes_assis_fil.js : que des nombres.

/** Le burnous tient aux épaules ; plus bas, assis, il se pose librement sur les bras. Part libre d'un sommet (la capuche, dans le dos, ne bouge pas). */
export const pendu = (h, x, y, z) => { if ((h & 15) !== 5 || (y > 1.14 && z < -0.15 && x * x < 0.0064) || y > 1.4) return 0; const t = Math.min(1, Math.max(0, (1.25 - y) / 0.16)); return Math.max(0.04, t * t * (3 - 2 * t)); }; // 0,04 : tenu, mais écarté du bras
/** Matrice de peau (3 x 4) de chaque sommet, et part tenue par l'ossature de jupe. */
export function peser({ p, si, sw, habits }, os, mous) {
  const n = p.length / 3, B = new Float32Array(12 * n), mou = new Float32Array(n);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
    const w = sw[4 * i + k]; if (!w) continue; const o = 16 * si[4 * i + k]; mou[i] += w * mous[si[4 * i + k]];
    for (let c = 0; c < 4; c++) for (let l = 0; l < 3; l++) B[12 * i + 3 * c + l] += w * os[o + 4 * c + l];
  }
  for (let i = 0; i < n; i++) mou[i] = Math.max(mou[i], pendu(habits[i], p[3 * i], p[3 * i + 1], p[3 * i + 2]));
  return { B, mou };
}

/** Ramène au modèle au repos l'étoffe posée : écarts de place (dp), de normale et de creux (dn). noeud[i] : son noeud, ou -1. */
export function ramener({ p, no }, B, noeud, X, Nn, Nr, creux) {
  const n = p.length / 3, dp = new Float32Array(3 * n), dn = new Int8Array(4 * n), G = [0, 0, 0], J = new Float64Array(9);
  for (let i = 0; i < n; i++) {
    const k = noeud[i]; if (k < 0) continue; const o = 12 * i, a = B[o], b = B[o + 3], c = B[o + 6], e = B[o + 1], f = B[o + 4], h = B[o + 7], l = B[o + 2], m = B[o + 5], q = B[o + 8];
    const c0 = f * q - h * m, c1 = h * l - e * q, c2 = e * m - f * l, det = a * c0 + b * c1 + c * c2; if (Math.abs(det) < 1e-4) continue;
    J[0] = c0; J[1] = c * m - b * q; J[2] = b * h - c * f; J[3] = c1; J[4] = a * q - c * l; J[5] = c * e - a * h; J[6] = c2; J[7] = b * l - a * m; J[8] = a * f - b * e; for (let u = 0; u < 9; u++) J[u] /= det;
    const px = X[3 * k] - B[o + 9], py = X[3 * k + 1] - B[o + 10], pz = X[3 * k + 2] - B[o + 11];
    // L'envers garde son sens ; un peu du relief fin du repos reste dans la normale
    const s = no[3 * i] * Nr[3 * k] + no[3 * i + 1] * Nr[3 * k + 1] + no[3 * i + 2] * Nr[3 * k + 2] < -0.3 ? -1 : 1; let lg = 0;
    for (let u = 0; u < 3; u++) { dp[3 * i + u] = J[3 * u] * px + J[3 * u + 1] * py + J[3 * u + 2] * pz - p[3 * i + u]; G[u] = s * (J[3 * u] * Nn[3 * k] + J[3 * u + 1] * Nn[3 * k + 1] + J[3 * u + 2] * Nn[3 * k + 2]) + 0.3 * (no[3 * i + u] - s * Nr[3 * k + u]); lg += G[u] ** 2; }
    lg = Math.sqrt(lg) || 1; for (let u = 0; u < 3; u++) dn[4 * i + u] = Math.round(63.5 * Math.max(-2, Math.min(2, G[u] / lg - no[3 * i + u]))); dn[4 * i + 3] = Math.round(127 * creux[k]);
  }
  return { dp, dn };
}

/** Ramène un sommet de culotte vers l'axe de la cuisse ou du tibia, le plus proche des deux : il s'enfonce sans jamais ressortir de l'autre côté. */
function versAxe(i, p, dp, B, corps, f) {
  if (f <= 0) return; const k = 12 * i, x = p[3 * i], y = p[3 * i + 1], z = p[3 * i + 2], X = B[k] * x + B[k + 3] * y + B[k + 6] * z + B[k + 9], Y = B[k + 1] * x + B[k + 4] * y + B[k + 7] * z + B[k + 10], Z = B[k + 2] * x + B[k + 5] * y + B[k + 8] * z + B[k + 11]; let m = 1e9, ux = 0, uy = 0, uz = 0;
  for (const o of x > 0 ? [0, 8] : [24, 32]) {
    const ax = corps[o], ay = corps[o + 1], az = corps[o + 2], bx = corps[o + 4] - ax, by = corps[o + 5] - ay, bz = corps[o + 6] - az, t = Math.min(1, Math.max(0, ((X - ax) * bx + (Y - ay) * by + (Z - az) * bz) / (bx * bx + by * by + bz * bz + 1e-9)));
    const dx = ax + t * bx - X, dy = ay + t * by - Y, dz = az + t * bz - Z, d = dx * dx + dy * dy + dz * dz; if (d < m) { m = d; ux = dx * f; uy = dy * f; uz = dz * f; }
  }
  // Au genou plié, les os mêlés écrasent l'espace : on approche le résultat pas à pas, sans pouvoir le dépasser
  let s = 0; for (let u = 0; u < 9; u++) s += B[k + u] ** 2; s = 1 / (s || 1);
  for (let t = 0; t < 40; t++) { const a = s * (B[k] * ux + B[k + 1] * uy + B[k + 2] * uz), b = s * (B[k + 3] * ux + B[k + 4] * uy + B[k + 5] * uz), c = s * (B[k + 6] * ux + B[k + 7] * uy + B[k + 8] * uz); dp[3 * i] += a; dp[3 * i + 1] += b; dp[3 * i + 2] += c; ux -= B[k] * a + B[k + 3] * b + B[k + 6] * c; uy -= B[k + 1] * a + B[k + 4] * b + B[k + 7] * c; uz -= B[k + 2] * a + B[k + 5] * b + B[k + 8] * c; }
}

/** Sous une robe longue, la culotte s'aplatit : aucun genou ne ressort. La ceinture, elle, reste par-dessus la robe qui bouffe. */
export function ajuster({ p, no, habits, rejete, tendue }, noeud, dp, basRobe, B, corps, rentre = 0.62) {
  const cape = !rejete && habits.some((h) => (h & 15) === 5); // sous le burnous, la manche est tassée contre le bras
  const pente = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const axe = [0, 0, 0]; if (cape) { for (let i = 0; i < noeud.length; i++) if ((habits[i] & 15) === 2) { axe[0] += Math.abs(p[3 * i]); axe[1] += p[3 * i + 2]; axe[2]++; } axe[0] /= axe[2] || 1; axe[1] /= axe[2] || 1; } const bc = 1.07 - 0.05 * pente(0.089, 0.095, corps[51]); // le milieu du bras
  for (let i = 0; i < noeud.length; i++) {
    if (noeud[i] >= 0) continue; const h = habits[i] & 15, x = p[3 * i], y = p[3 * i + 1], z = p[3 * i + 2];
    if (cape && h === 2) { const f = Math.min(0.026 + 0.012 * pente(bc, bc + 0.06, y), Math.max(0, Math.hypot(Math.abs(x) - axe[0], z - axe[1]) - 0.045 + 0.021 * pente(bc, bc + 0.06, y))) * pente(1.36, 1.24, y) * pente(0.93, 1.0, y); const ax = x - Math.sign(x) * axe[0], az = z - axe[1], l = Math.hypot(ax, az) || 1; dp[3 * i] -= (f * ax) / l; dp[3 * i + 2] -= (f * az) / l; }
    if (h === 9 && tendue) { versAxe(i, p, dp, B, corps, rentre * pente(basRobe + 0.02, basRobe + 0.14, y) * pente(0.92, 0.82, y)); continue; }
    if (h === 9 && basRobe < 0.42) { const f = 0.034 * pente(basRobe + 0.04, basRobe + 0.16, y) * pente(0.9, 0.8, y); for (let l = 0; l < 3; l++) dp[3 * i + l] -= f * no[3 * i + l];
      // La pointe du genou plié rentre vers le creux de la jambe : l'étoffe seule en garde la forme
      const g = Math.exp(-(((y - 0.5) / 0.1) ** 2)); if (g < 0.03) continue; const o = x > 0 ? 0 : 24, k = 12 * i; let ux = (corps[o] + corps[o + 12]) / 2 - corps[o + 4], uy = (corps[o + 1] + corps[o + 13]) / 2 - corps[o + 5], uz = (corps[o + 2] + corps[o + 14]) / 2 - corps[o + 6]; const l = Math.hypot(ux, uy, uz) || 1, m = (g * Math.min(0.1, 0.6 * l)) / l; ux *= m; uy *= m; uz *= m;
      for (let u = 0; u < 3; u++) { const a = B[k + 3 * u], b = B[k + 3 * u + 1], c = B[k + 3 * u + 2]; dp[3 * i + u] += (a * ux + b * uy + c * uz) / (a * a + b * b + c * c || 1); } } else if ((h === 4 && y > 0.98 && y < 1.14) || ((h === 1 || h === 3) && y > 1.0 && y < 1.24)) { const l = Math.hypot(x, z) || 1, e = h === 4 ? 0.006 : -0.008 * Math.exp(-(((y - 1.11) / 0.055) ** 2)); dp[3 * i] += (e * x) / l; dp[3 * i + 2] += (e * z) / l; if (h === 4) dp[3 * i + 1] += 0.03 + 0.014 * (z / l); }
  }
  serrer({ p, no, habits }, dp, B);
}

/** La ceinture se pose sur la robe telle qu'elle est pliée : ni dessous, ni en cerceau autour. */
function serrer({ p, no, habits }, dp, B) {
  const placer = (i, o) => { const k = 12 * i, x = p[3 * i] + dp[3 * i], y = p[3 * i + 1] + dp[3 * i + 1], z = p[3 * i + 2] + dp[3 * i + 2]; for (let l = 0; l < 3; l++) o.push(B[k + l] * x + B[k + 3 + l] * y + B[k + 6 + l] * z + B[k + 9 + l]); }, tourner = (i, x, y, z, o) => { const k = 12 * i, a = B[k] * x + B[k + 3] * y + B[k + 6] * z, b = B[k + 1] * x + B[k + 4] * y + B[k + 7] * z, c = B[k + 2] * x + B[k + 5] * y + B[k + 8] * z, l = Math.hypot(a, b, c) || 1; o.push(a / l, b / l, c / l); };
  const R = [], N = [], C = [], U = [], ids = [];
  for (let i = 0; i < habits.length; i++) { const h = habits[i] & 15, y = p[3 * i + 1], x = p[3 * i], z = p[3 * i + 2]; if ((h === 1 || h === 3) && y > 0.92 && y < 1.26 && no[3 * i] * x + no[3 * i + 2] * z > 0) { placer(i, R); tourner(i, no[3 * i], no[3 * i + 1], no[3 * i + 2], N); } else if (h === 4 && y > 1.02 && y < 1.14) { placer(i, C); const l = Math.hypot(x, z) || 1; tourner(i, x / l, 0, z / l, U); ids.push(i); } }
  const n = ids.length, besoin = new Float32Array(n);
  // Assis bas, le giron remonte devant : la ceinture remonte avec lui, de huit centimètres au plus
  const G = []; for (let i = 0; i < habits.length; i++) if ((habits[i] & 15) === 1 && p[3 * i + 1] > 0.45 && p[3 * i + 1] < 0.97) placer(i, G);
  let leve = 0, devant = 0; for (let c = 0; c < n; c++) { const i = ids[c]; if (p[3 * i + 2] < 0.6 * Math.hypot(p[3 * i], p[3 * i + 2])) continue; let h = 0; for (let r = 0; r < G.length; r += 3) { const x = G[r] - C[3 * c], z = G[r + 2] - C[3 * c + 2], d = x * U[3 * c] + z * U[3 * c + 2]; if (d > -0.03 && d < 0.13 && Math.abs(x * U[3 * c + 2] - z * U[3 * c]) < 0.045) h = Math.max(h, G[r + 1] - C[3 * c + 1] + 0.016); } leve += Math.min(0.08, h); devant++; }
  if (devant && leve > 0.004 * devant) for (let c = 0; c < n; c++) { const i = ids[c], k = 12 * i, f = (leve / devant) * (0.62 + (0.38 * p[3 * i + 2]) / (Math.hypot(p[3 * i], p[3 * i + 2]) || 1)); C[3 * c + 1] += f; const a = B[k + 1], b = B[k + 4], e = B[k + 7], q = a * a + b * b + e * e || 1; dp[3 * i] += (f * a) / q; dp[3 * i + 1] += (f * b) / q; dp[3 * i + 2] += (f * e) / q; }
  for (let c = 0; c < n; c++) for (let r = 0; r < R.length; r += 3) {
    const x = C[3 * c] - R[r], y = C[3 * c + 1] - R[r + 1], z = C[3 * c + 2] - R[r + 2], u = U[3 * c], v = U[3 * c + 1], w = U[3 * c + 2], d = x * u + y * v + z * w, t = x * x + y * y + z * z - d * d;
    if (t < 0.0014 && d < 0.007 && d > -0.2 && N[r] * u + N[r + 1] * v + N[r + 2] * w > 0.2) besoin[c] = Math.max(besoin[c], 0.007 - d);
  }
  for (let c = 0; c < n; c++) { let m = 0, s = 0; for (let k = 0; k < n; k++) { const d = (C[3 * c] - C[3 * k]) ** 2 + (C[3 * c + 1] - C[3 * k + 1]) ** 2 + (C[3 * c + 2] - C[3 * k + 2]) ** 2, q = Math.exp(-d / 0.002); m += q * besoin[k]; s += q; } const i = ids[c], l = Math.hypot(p[3 * i], p[3 * i + 2]) || 1, f = Math.max(m / s, 0.8 * besoin[c]); dp[3 * i] += (f * p[3 * i]) / l; dp[3 * i + 2] += (f * p[3 * i + 2]) / l; }
}

/**
 * Les bords cousus (bourrelets, boutons) sont des morceaux à part : chacun suit le point de l'habit où il est cousu.
 * Rend, par noeud, le noeud qui le porte, ou -1.
 */
export function cousus(N, F, R, piece) {
  const pere = Int32Array.from({ length: N }, (_, i) => i), chef = (i) => { while (pere[i] !== i) i = pere[i] = pere[pere[i]]; return i; }, hote = new Int32Array(N).fill(-1), taille = new Int32Array(N), grand = new Map();
  for (let f = 0; f < F.length; f += 3) { const a = chef(F[f]), b = chef(F[f + 1]); if (a !== b) pere[a] = b; const c = chef(F[f + 2]), d = chef(b); if (c !== d) pere[c] = d; }
  for (let i = 0; i < N; i++) taille[chef(i)]++;
  for (let i = 0; i < N; i++) { const c = chef(i), g = grand.get(piece[i]); if (taille[c] > 1 && (g === undefined || taille[c] > taille[g])) grand.set(piece[i], c); }
  for (let i = 0; i < N; i++) { const g = grand.get(piece[i]), c = chef(i); if (g === undefined || c === g || taille[c] < 2) continue; let m = 0.03, q = -1; for (let j = 0; j < N; j++) if (piece[j] === piece[i] && chef(j) === g) { const d = (R[3 * i] - R[3 * j]) ** 2 + (R[3 * i + 1] - R[3 * j + 1]) ** 2 + (R[3 * i + 2] - R[3 * j + 2]) ** 2; if (d < m) { m = d; q = j; } } hote[i] = q; }
  return hote;
}

/**
 * m : le modèle moyen { p, no, index, si, sw, habits } ; fin : l'étoffe posée du modèle proche { R (repos), X (posée), Nn, Nr, creux, piece }.
 * sortir(x, y, z, marge, sortie) écarte un point des jambes. Ses facettes sont plus larges : on les écarte jusqu'à ce qu'aucune ne coupe une cuisse.
 */
export function relever(m, os, mous, fin, sortir) {
  const { p, index, habits } = m, n = p.length / 3, { B, mou } = peser(m, os, mous), noeud = new Int32Array(n).fill(-1), cles = new Map(), un = []; let N = 0;
  for (let i = 0; i < n; i++) { if (mou[i] < 0.03) continue; const c = (habits[i] & 15) + ',' + Math.round(p[3 * i] * 2e4) + ',' + Math.round(p[3 * i + 1] * 2e4) + ',' + Math.round(p[3 * i + 2] * 2e4); let k = cles.get(c); if (k === undefined) { k = N++; cles.set(c, k); un.push(i); } noeud[i] = k; }
  const X = new Float32Array(3 * N), Nn = new Float32Array(3 * N), Nr = new Float32Array(3 * N), creux = new Float32Array(N), pres = new Float64Array(4), qui = new Int32Array(4), NF = fin.piece.length;
  for (let k = 0; k < N; k++) {
    const i = un[k], h = habits[i] & 15, x = p[3 * i], y = p[3 * i + 1], z = p[3 * i + 2]; pres.fill(1e9); qui.fill(-1);
    for (let f = 0; f < NF; f++) { if (fin.piece[f] !== h) continue; const d = (fin.R[3 * f] - x) ** 2 + (fin.R[3 * f + 1] - y) ** 2 + (fin.R[3 * f + 2] - z) ** 2; if (d >= pres[3]) continue; let u = 3; while (u > 0 && pres[u - 1] > d) { pres[u] = pres[u - 1]; qui[u] = qui[u - 1]; u--; } pres[u] = d; qui[u] = f; }
    if (qui[0] < 0) { cles.delete(k); for (let l = 0; l < 3; l++) X[3 * k + l] = NaN; continue; }
    let s = 0; for (let u = 0; u < 4; u++) { const f = qui[u]; if (f < 0) continue; const w = 1 / (pres[u] + 1e-5); s += w; creux[k] += w * fin.creux[f]; for (let l = 0; l < 3; l++) { X[3 * k + l] += w * fin.X[3 * f + l]; Nn[3 * k + l] += w * fin.Nn[3 * f + l]; Nr[3 * k + l] += w * fin.Nr[3 * f + l]; } }
    creux[k] /= s; for (let l = 0; l < 3; l++) X[3 * k + l] /= s; for (const V of [Nn, Nr]) { const l = Math.hypot(V[3 * k], V[3 * k + 1], V[3 * k + 2]) || 1; for (let u = 0; u < 3; u++) V[3 * k + u] /= l; }
  }
  for (let i = 0; i < n; i++) if (noeud[i] >= 0 && Number.isNaN(X[3 * noeud[i]])) noeud[i] = -1;
  // Milieux des côtés et centres des facettes hors des jambes
  const t = [0, 0, 0], e = [0, 0, 0], ecarter = (nb, marge) => { let x = 0, y = 0, z = 0; for (let u = 0; u < nb; u++) { x += X[3 * t[u]] / nb; y += X[3 * t[u] + 1] / nb; z += X[3 * t[u] + 2] / nb; } if (sortir(x, y, z, marge, e)) for (let u = 0; u < nb; u++) for (let l = 0; l < 3; l++) X[3 * t[u] + l] += 0.5 * e[l]; };
  const X0 = X.slice(), borner = () => { for (let k = 0; k < N; k++) { const a = X[3 * k] - X0[3 * k], b = X[3 * k + 1] - X0[3 * k + 1], c = X[3 * k + 2] - X0[3 * k + 2], l = Math.hypot(a, b, c); if (l > 0.045) { const f = 0.045 / l; X[3 * k] = X0[3 * k] + a * f; X[3 * k + 1] = X0[3 * k + 1] + b * f; X[3 * k + 2] = X0[3 * k + 2] + c * f; } } }; // pas de pointe : jamais loin du pli relevé
  for (let it = 0; it < 10; it++, borner()) for (let f = 0; f < index.length; f += 3) {
    const a = noeud[index[f]], b = noeud[index[f + 1]], c = noeud[index[f + 2]]; if (a < 0 || b < 0 || c < 0) continue; const marge = 0.004 + 0.005 * (habits[index[f]] & 15 ? 1 : 0) + ((habits[index[f]] & 15) === 5 ? 0.02 : 0);
    t[0] = a; t[1] = b; t[2] = c; ecarter(3, marge); ecarter(2, marge); t[0] = b; t[1] = c; ecarter(2, marge); t[0] = c; t[1] = a; ecarter(2, marge);
  }
  for (let k = 0; k < N; k++) if (X[3 * k + 1] < 0.008) X[3 * k + 1] = 0.008;
  const r = ramener(m, B, noeud, X, Nn, Nr, creux); ajuster(m, noeud, r.dp, fin.basRobe, B, fin.corps, 0.8); return r; // ses facettes larges passent plus près de la jambe
}
