// Normales lissées : adoucies tant que le pli reste faible, nettes au-delà,
// puis fondues d'une pièce à l'autre aux jonctions (épaule et torse, cuisse et croupe).
const MAILLON = 20000; // finesse de regroupement des positions : un vingtième de millimètre

/**
 * @param {number[]} p positions
 * @param {number[]} f indices des triangles
 * @param {number[]} piece numéro de pièce de chaque triangle
 * @param {number[]} plis cosinus du pli limite de chaque triangle
 * @returns {{ source: number[], normales: number[], index: number[] }} sommets dédoublés là où l'arête est nette
 */
export function lisser(p, f, piece, plis) {
  const nf = f.length / 3, un = new Float32Array(f.length), poids = new Float32Array(f.length);
  const coinDe = new Int32Array(f.length), listes = [];
  // Table de hachage en nombres entiers : place et pièce de chaque coin. Des clés en texte coûtaient trois fois plus.
  let taille = 64; while (taille < f.length * 1.5) taille *= 2; const table = new Int32Array(taille).fill(-1), cx = [], cy = [], cz = [], cp = [];
  for (let t = 0; t < nf; t++) {
    const a = f[3 * t] * 3, b = f[3 * t + 1] * 3, c = f[3 * t + 2] * 3;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    un[3 * t] = nx / l; un[3 * t + 1] = ny / l; un[3 * t + 2] = nz / l;
    for (let k = 0; k < 3; k++) {
      const o = f[3 * t + k] * 3, q = f[3 * t + ((k + 1) % 3)] * 3, r = f[3 * t + ((k + 2) % 3)] * 3;
      const ax = p[q] - p[o], ay = p[q + 1] - p[o + 1], az = p[q + 2] - p[o + 2], bx = p[r] - p[o], by = p[r + 1] - p[o + 1], bz = p[r + 2] - p[o + 2];
      const d = Math.hypot(ax, ay, az) * Math.hypot(bx, by, bz) || 1;
      // Pondérer par l'angle du coin rend le résultat indépendant du découpage.
      poids[3 * t + k] = Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by + az * bz) / d)));
      const X = Math.round(p[o] * MAILLON) | 0, Y = Math.round(p[o + 1] * MAILLON) | 0, Z = Math.round(p[o + 2] * MAILLON) | 0, W = piece[t];
      let h = Math.imul(X, 73856093) ^ Math.imul(Y, 19349663) ^ Math.imul(Z, 83492791) ^ Math.imul(W, 2654435761); h = (h ^ (h >>> 15)) & (taille - 1);
      while (table[h] >= 0 && (cx[table[h]] !== X || cy[table[h]] !== Y || cz[table[h]] !== Z || cp[table[h]] !== W)) h = (h + 1) & (taille - 1);
      let n = table[h]; if (n < 0) { n = table[h] = listes.length; cx.push(X); cy.push(Y); cz.push(Z); cp.push(W); listes.push([]); }
      listes[n].push(3 * t + k); coinDe[3 * t + k] = n;
    }
  }
  const source = [], normales = [], index = new Array(f.length), versions = new Map();
  for (let i = 0; i < f.length; i++) {
    const t = (i / 3) | 0, x = un[3 * t], y = un[3 * t + 1], z = un[3 * t + 2], lim = plis[t];
    let nx = 0, ny = 0, nz = 0;
    for (const j of listes[coinDe[i]]) {
      const q = ((j / 3) | 0) * 3;
      if (x * un[q] + y * un[q + 1] + z * un[q + 2] < lim) continue;
      nx += un[q] * poids[j]; ny += un[q + 1] * poids[j]; nz += un[q + 2] * poids[j];
    }
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const s = f[i];
    let v = versions.get(s), trouve = -1;
    if (!v) versions.set(s, (v = []));
    for (const w of v) if (nx * normales[3 * w] + ny * normales[3 * w + 1] + nz * normales[3 * w + 2] > 0.9995) { trouve = w; break; }
    if (trouve < 0) { trouve = source.length; source.push(s); normales.push(nx, ny, nz); v.push(trouve); }
    index[i] = trouve;
  }
  return { source, normales, index };
}

/**
 * Fond les normales de deux zones qui se rejoignent : à la jonction, les deux surfaces reçoivent
 * la même normale moyenne, puis chacune retrouve la sienne à la distance `rayon`.
 */
export function souder(p, zones, source, normales, a, b, rayon) {
  const A = [], B = [];
  for (let i = 0; i < source.length; i++) { const z = zones[source[i]]; if (z === a) A.push(i); else if (z === b) B.push(i); }
  if (!A.length || !B.length) return;
  const neuf = [], r2 = rayon * rayon, s2 = 2 / r2;
  const somme = [0, 0, 0, 0];
  const cumuler = (l, i) => {
    const o = source[i] * 3, nx = normales[3 * i], ny = normales[3 * i + 1], nz = normales[3 * i + 2];
    somme[0] = somme[1] = somme[2] = somme[3] = 0;
    for (const j of l) {
      const q = source[j] * 3, dx = p[q] - p[o], dy = p[q + 1] - p[o + 1], dz = p[q + 2] - p[o + 2], d = dx * dx + dy * dy + dz * dz;
      if (d > r2 * 2.2) continue;
      const mx = normales[3 * j], my = normales[3 * j + 1], mz = normales[3 * j + 2];
      if (nx * mx + ny * my + nz * mz < 0.3) continue; // un dessous ne salit pas ce qu'il surplombe
      const g = Math.exp(-d * s2);
      somme[0] += mx * g; somme[1] += my * g; somme[2] += mz * g; somme[3] += g;
    }
  };
  const passer = (l, autre) => {
    for (const i of l) {
      cumuler(autre, i);
      const gx = somme[0], gy = somme[1], gz = somme[2], g = somme[3];
      if (g < 0.02) continue;
      cumuler(l, i);
      const w = Math.min(1, (2 * g) / (g + somme[3])), k = Math.hypot(gx + somme[0], gy + somme[1], gz + somme[2]) || 1;
      const x = normales[3 * i] * (1 - w) + ((gx + somme[0]) / k) * w, y = normales[3 * i + 1] * (1 - w) + ((gy + somme[1]) / k) * w, z = normales[3 * i + 2] * (1 - w) + ((gz + somme[2]) / k) * w, m = Math.hypot(x, y, z) || 1;
      neuf.push(i, x / m, y / m, z / m);
    }
  };
  passer(A, B); passer(B, A);
  for (let k = 0; k < neuf.length; k += 4) { const i = neuf[k] * 3; normales[i] = neuf[k + 1]; normales[i + 1] = neuf[k + 2]; normales[i + 2] = neuf[k + 3]; }
}
