// Simplification par quadriques, demi-arêtes, tableaux typés : un scan de 200 000 triangles passe en quelques secondes.
// Un coin garde toujours un point d'image de sa propre couture ; un bord ouvert ne recule que le long du bord.

/** { P, U, T } → une liste d'indices (Uint32Array) par seuil décroissant de triangles. */
export function reduire({ P, U, T }, seuils, { souplesse = 1 } = {}) {
  // Sommets soudés par position : S[coin d'origine] = sommet
  const nc = P.length / 3, S = new Int32Array(nc), cles = new Map(); let nv = 0; const X = [];
  for (let i = 0; i < nc; i++) { const k = Math.round(P[3 * i] * 2e4) * 4398046511 + Math.round(P[3 * i + 1] * 2e4) * 262147 + Math.round(P[3 * i + 2] * 2e4); let v = cles.get(k); if (v === undefined) { cles.set(k, (v = nv++)); X.push(P[3 * i], P[3 * i + 1], P[3 * i + 2]); } S[i] = v; }
  const F = []; for (let t = 0; t < T.length; t += 3) { const a = S[T[t]], b = S[T[t + 1]], c = S[T[t + 2]]; if (a !== b && b !== c && c !== a) F.push(T[t], T[t + 1], T[t + 2]); }
  const nf = F.length / 3, vivant = new Uint8Array(nf).fill(1), vf = Array.from({ length: nv }, () => []), Q = new Float64Array(nv * 10), ver = new Int32Array(nv), mort = new Uint8Array(nv), bord = new Uint8Array(nv);
  for (let f = 0; f < nf; f++) for (let k = 0; k < 3; k++) vf[S[F[3 * f + k]]].push(f);
  const pl = new Float64Array(4);
  const plan = (a, b, c) => { const x1 = X[3 * b] - X[3 * a], y1 = X[3 * b + 1] - X[3 * a + 1], z1 = X[3 * b + 2] - X[3 * a + 2], x2 = X[3 * c] - X[3 * a], y2 = X[3 * c + 1] - X[3 * a + 1], z2 = X[3 * c + 2] - X[3 * a + 2]; const nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1e-20; pl[0] = nx / l; pl[1] = ny / l; pl[2] = nz / l; pl[3] = l / 2; };
  const verser = (v, x, y, z, d, w) => { const q = v * 10; Q[q] += x * x * w; Q[q + 1] += x * y * w; Q[q + 2] += x * z * w; Q[q + 3] += x * d * w; Q[q + 4] += y * y * w; Q[q + 5] += y * z * w; Q[q + 6] += y * d * w; Q[q + 7] += z * z * w; Q[q + 8] += z * d * w; Q[q + 9] += d * d * w; };
  const aretes = new Map();
  for (let f = 0; f < nf; f++) {
    const s = [S[F[3 * f]], S[F[3 * f + 1]], S[F[3 * f + 2]]]; plan(...s); const [x, y, z, w] = pl, d = -(x * X[3 * s[0]] + y * X[3 * s[0] + 1] + z * X[3 * s[0] + 2]);
    for (let i = 0; i < 3; i++) { verser(s[i], x, y, z, d, w); const a = s[i], b = s[(i + 1) % 3], k = Math.min(a, b) * 4194304 + Math.max(a, b); aretes.set(k, aretes.has(k) ? -1 : f); }
  }
  for (const [k, f] of aretes) if (f >= 0) {
    const a = Math.floor(k / 4194304), b = k % 4194304; plan(S[F[3 * f]], S[F[3 * f + 1]], S[F[3 * f + 2]]);
    const ux = X[3 * b] - X[3 * a], uy = X[3 * b + 1] - X[3 * a + 1], uz = X[3 * b + 2] - X[3 * a + 2]; let x = uy * pl[2] - uz * pl[1], y = uz * pl[0] - ux * pl[2], z = ux * pl[1] - uy * pl[0]; const l = Math.sqrt(x * x + y * y + z * z) || 1e-20; x /= l; y /= l; z /= l;
    const d = -(x * X[3 * a] + y * X[3 * a + 1] + z * X[3 * a + 2]), w = l * l * 2; bord[a] = bord[b] = 1; verser(a, x, y, z, d, w); verser(b, x, y, z, d, w);
  }
  aretes.clear();
  // Tas en tableaux parallèles
  let cout = new Float64Array(nv * 8), info = new Int32Array(nv * 32), nt = 0;
  const poser = (e, de, vers) => {
    if (nt === cout.length) { const c = new Float64Array(nt * 2); c.set(cout); cout = c; const j = new Int32Array(nt * 8); j.set(info); info = j; }
    let i = nt++; const a = ver[de], b = ver[vers];
    while (i) { const p = (i - 1) >> 1; if (cout[p] <= e) break; cout[i] = cout[p]; info.copyWithin(4 * i, 4 * p, 4 * p + 4); i = p; }
    cout[i] = e; info[4 * i] = de; info[4 * i + 1] = vers; info[4 * i + 2] = a; info[4 * i + 3] = b;
  };
  const tete = new Int32Array(4);
  const prendre = () => {
    tete.set(info.subarray(0, 4)); nt--; if (!nt) return; const e = cout[nt], a = info[4 * nt], b = info[4 * nt + 1], c = info[4 * nt + 2], d = info[4 * nt + 3]; let i = 0;
    for (;;) { let m = 2 * i + 1; if (m >= nt) break; if (m + 1 < nt && cout[m + 1] < cout[m]) m++; if (cout[m] >= e) break; cout[i] = cout[m]; info.copyWithin(4 * i, 4 * m, 4 * m + 4); i = m; }
    cout[i] = e; info[4 * i] = a; info[4 * i + 1] = b; info[4 * i + 2] = c; info[4 * i + 3] = d;
  };
  let souple = false;
  const proposer = (de, vers) => {
    if (bord[de] && !bord[vers]) return;
    const x = X[3 * vers], y = X[3 * vers + 1], z = X[3 * vers + 2], a = de * 10, b = vers * 10, c = (i) => Q[a + i] + Q[b + i], l = (X[3 * de] - x) ** 2 + (X[3 * de + 1] - y) ** 2 + (X[3 * de + 2] - z) ** 2;
    const e = c(0) * x * x + 2 * c(1) * x * y + 2 * c(2) * x * z + 2 * c(3) * x + c(4) * y * y + 2 * c(5) * y * z + 2 * c(6) * y + c(7) * z * z + 2 * c(8) * z + c(9); poser(Math.max(0, e) + l * l * 1e-3 + l * 1e-9, de, vers);
  };
  const marque = new Int32Array(nv); let tour = 0; const liste = [];
  const voisins = (v) => { tour++; liste.length = 0; for (const f of vf[v]) if (vivant[f]) for (let k = 0; k < 3; k++) { const u = S[F[3 * f + k]]; if (u !== v && marque[u] !== tour) { marque[u] = tour; liste.push(u); } } return liste.slice(); };
  const semer = () => { nt = 0; for (let v = 0; v < nv; v++) if (!mort[v]) for (const u of voisins(v)) proposer(v, u); };
  semer(); let reste = nf; const sorties = [];
  for (const seuil of seuils) {
    let essais = 0;
    while (reste > seuil) {
      if (!nt) { if (souple && essais++ > 1) break; souple = true; semer(); if (!nt) break; }
      prendre(); const de = tete[0], vers = tete[1]; if (mort[de] || mort[vers] || ver[de] !== tete[2] || ver[vers] !== tete[3]) continue;
      vf[de] = vf[de].filter((f) => vivant[f]); const fa = vf[de], partages = fa.filter((f) => S[F[3 * f]] === vers || S[F[3 * f + 1]] === vers || S[F[3 * f + 2]] === vers); if (!partages.length) continue;
      if (!souple) { const A = voisins(de), t = new Set(A); let com = 0; for (const u of voisins(vers)) if (t.has(u)) com++; if (com > partages.length) continue; }
      const carte = new Map(); for (const f of partages) { let a = -1, b = -1; for (let k = 0; k < 3; k++) { const c = F[3 * f + k]; if (S[c] === de) a = c; else if (S[c] === vers) b = c; } carte.set(a, b); }
      let bon = true;
      for (const f of fa) {
        if (partages.includes(f)) continue; let i = 0; while (S[F[3 * f + i]] !== de) i++; const c = F[3 * f + i];
        if (!carte.has(c)) { if (!souple) { bon = false; break; } let m = 1e9, r = -1; for (const g of vf[vers]) if (vivant[g]) for (let k = 0; k < 3; k++) { const o = F[3 * g + k]; if (S[o] !== vers) continue; const d = (U[2 * o] - U[2 * c]) ** 2 + (U[2 * o + 1] - U[2 * c + 1]) ** 2; if (d < m) { m = d; r = o; } } if (m > 0.02 * souplesse) { bon = false; break; } carte.set(c, r); }
        const s = [S[F[3 * f]], S[F[3 * f + 1]], S[F[3 * f + 2]]]; plan(...s); const [x, y, z] = pl; s[i] = vers; plan(...s); if (x * pl[0] + y * pl[1] + z * pl[2] < 0.2 || pl[3] < 1e-10) { bon = false; break; }
      }
      if (!bon) continue;
      for (const f of partages) { vivant[f] = 0; reste--; }
      for (const f of fa) if (vivant[f]) { for (let k = 0; k < 3; k++) if (S[F[3 * f + k]] === de) F[3 * f + k] = carte.get(F[3 * f + k]); vf[vers].push(f); }
      mort[de] = 1; vf[de] = []; for (let i = 0; i < 10; i++) Q[vers * 10 + i] += Q[de * 10 + i]; ver[vers]++;
      vf[vers] = vf[vers].filter((f) => vivant[f]); for (const u of voisins(vers)) { proposer(u, vers); proposer(vers, u); }
    }
    const r = new Uint32Array(reste * 3); let k = 0; for (let f = 0; f < nf; f++) if (vivant[f]) { r[k++] = F[3 * f]; r[k++] = F[3 * f + 1]; r[k++] = F[3 * f + 2]; } sorties.push(r);
  }
  return sorties;
}
