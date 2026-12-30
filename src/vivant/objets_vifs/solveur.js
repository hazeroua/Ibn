/**
 * Petit solveur : des corps de révolution (panier, jarre, tabouret…) et des boules (fruits, balle), rien d'autre.
 * Un corps est fait de trois cercles (pied, ventre, col) enfilés sur son axe : cela suffit pour basculer, rouler et se coucher.
 * L'origine d'un corps est son centre de gravité. Tout tient dans des tableaux typés : aucune allocation par image.
 * Un corps qui s'arrête s'endort et ne coûte plus rien. `VIFS` : au plus autant de corps éveillés à la fois.
 */
const G = 9.8, VIFS = 50, TOURS = 4, FREIN = 0.45; // FREIN : ce que perd ce qui roule, en m/s chaque seconde

export const LIBRE = 0, ENDORMI = 1, EVEILLE = 2, TENU = 3; // TENU : porté, ou mené par une animation

export function creerSolveur(collisions, { max = 200, zonesEau = [] } = {}) {
  const etat = new Uint8Array(max), forme = new Array(max).fill(null), P = new Float64Array(max * 3), V = new Float32Array(max * 3), W = new Float32Array(max * 3), Q = new Float32Array(max * 4), calme = new Float32Array(max), age = new Float32Array(max), repere = new Float32Array(max * 3), sorti = new Int16Array(max).fill(-1);
  const pied = { x: 0, y: 0, z: 0 }, nul = { x: 0, y: 0, z: 0 }, axe = [0, 0, 0], N = [0, 1, 0], api = { etat, forme, P, V, W, Q, max, eveilles: 0, choc: null, eau: null, creer, liberer, reveiller, placer, pousser, maj, axeDe, bas, haut };
  let ouvert = 0;

  /** f : { boule: r } ou { h, c (hauteur du centre), r: [pied, ventre, col], v (hauteur du ventre) } ; masse, rebond, frotte. */
  function creer(f, x, y, z, cap = 0) {
    for (let k = 0; k < max; k++) { const i = (ouvert + k) % max; if (etat[i] !== LIBRE) continue; ouvert = i + 1; forme[i] = f; etat[i] = ENDORMI; sorti[i] = -1; placer(i, x, y, z, cap); return i; }
    return -1;
  }
  function liberer(i) { etat[i] = LIBRE; forme[i] = null; }
  /** Pose un corps debout, son pied à la hauteur y. */
  function placer(i, x, y, z, cap = 0) { const f = forme[i], k = i * 3, q = i * 4; P[k] = x; P[k + 1] = y + (f.boule ?? f.c); P[k + 2] = z; V.fill(0, k, k + 3); W.fill(0, k, k + 3); Q[q] = 0; Q[q + 1] = Math.sin(cap / 2); Q[q + 2] = 0; Q[q + 3] = Math.cos(cap / 2); calme[i] = age[i] = 0; }
  function reveiller(i) { if (etat[i] === ENDORMI && api.eveilles < VIFS) { etat[i] = EVEILLE; api.eveilles++; } if (etat[i] === EVEILLE) calme[i] = 0; return etat[i] === EVEILLE; }

  /** Axe du corps (son « haut ») dans le monde. */
  function axeDe(i, s = axe) { const q = i * 4, x = Q[q], y = Q[q + 1], z = Q[q + 2], w = Q[q + 3]; s[0] = 2 * (x * y - w * z); s[1] = 1 - 2 * (x * x + z * z); s[2] = 2 * (y * z + w * x); return s; }
  function bas(i) { const f = forme[i], y = P[i * 3 + 1]; if (f.boule) return y - f.boule; const a = axeDe(i)[1], s = Math.sqrt(Math.max(0, 1 - a * a)); return y + Math.min(-f.c * a - f.r[0] * s, (f.v - f.c) * a - f.r[1] * s, (f.h - f.c) * a - f.r[2] * s); }
  function haut(i) { const f = forme[i], y = P[i * 3 + 1]; if (f.boule) return y + f.boule; const a = axeDe(i)[1], s = Math.sqrt(Math.max(0, 1 - a * a)); return y + Math.max(-f.c * a + f.r[0] * s, (f.v - f.c) * a + f.r[1] * s, (f.h - f.c) * a + f.r[2] * s); }

  /** Impulsion (jx, jy, jz) au point r, compté depuis le centre. L'inertie est celle d'un cylindre d'axe `a`. */
  function impulsion(i, a, rx, ry, rz, jx, jy, jz) {
    const f = forme[i], k = i * 3; V[k] += jx * f.im; V[k + 1] += jy * f.im; V[k + 2] += jz * f.im;
    const tx = ry * jz - rz * jy, ty = rz * jx - rx * jz, tz = rx * jy - ry * jx, d = (f.ia - f.it) * (tx * a[0] + ty * a[1] + tz * a[2]);
    W[k] += f.it * tx + d * a[0]; W[k + 1] += f.it * ty + d * a[1]; W[k + 2] += f.it * tz + d * a[2];
  }
  /** Masse opposée par le corps au point r dans la direction n (son inverse). */
  function souplesse(i, a, rx, ry, rz, nx, ny, nz) { const f = forme[i], tx = ry * nz - rz * ny, ty = rz * nx - rx * nz, tz = rx * ny - ry * nx, d = tx * a[0] + ty * a[1] + tz * a[2]; return f.im + f.it * (tx * tx + ty * ty + tz * tz) + (f.ia - f.it) * d * d; }

  let coup = 0, appuis = 0;
  /** Contact d'un point avec le sol (plan de hauteur h au centre, normale N). */
  function appui(i, a, rx, ry, rz, h, dt) {
    const k = i * 3, creux = h - (N[0] * rx + N[2] * rz) / N[1] - (P[k + 1] + ry); if (creux < -0.002) return; appuis++;
    const f = forme[i], vx = V[k] + W[k + 1] * rz - W[k + 2] * ry, vy = V[k + 1] + W[k + 2] * rx - W[k] * rz, vz = V[k + 2] + W[k] * ry - W[k + 1] * rx, vn = vx * N[0] + vy * N[1] + vz * N[2];
    const vise = (vn < -0.6 ? -f.rebond * vn : 0) + Math.min(1.2, Math.max(0, creux - 0.004) * 0.12 / dt), dv = vise - vn; if (dv <= 0) return; if (-vn > coup) coup = -vn;
    const jn = dv / souplesse(i, a, rx, ry, rz, N[0], N[1], N[2]); impulsion(i, a, rx, ry, rz, N[0] * jn, N[1] * jn, N[2] * jn);
    const tx = vx - vn * N[0], ty = vy - vn * N[1], tz = vz - vn * N[2], vt = Math.hypot(tx, ty, tz); if (vt < 1e-4) return;
    const ux = tx / vt, uy = ty / vt, uz = tz / vt, jt = Math.min(f.frotte * jn, vt / souplesse(i, a, rx, ry, rz, ux, uy, uz)); impulsion(i, a, rx, ry, rz, -ux * jt, -uy * jt, -uz * jt);
  }
  /** Un cercle de rayon r, à la hauteur t sur l'axe : son point le plus bas, puis les trois autres quarts. */
  function cercle(i, a, r, t, h, dt) {
    const cx = a[0] * t, cy = a[1] * t, cz = a[2] * t; let ux = a[1] * a[0], uy = a[1] * a[1] - 1, uz = a[1] * a[2]; const l = Math.hypot(ux, uy, uz);
    if (l < 0.02) { const q = i * 4; ux = 1 - 2 * (Q[q + 1] ** 2 + Q[q + 2] ** 2); uy = 2 * (Q[q] * Q[q + 1] + Q[q + 3] * Q[q + 2]); uz = 2 * (Q[q] * Q[q + 2] - Q[q + 3] * Q[q + 1]); } else { ux /= l; uy /= l; uz /= l; }
    ux *= r; uy *= r; uz *= r; const vx = a[1] * uz - a[2] * uy, vy = a[2] * ux - a[0] * uz, vz = a[0] * uy - a[1] * ux;
    appui(i, a, cx + ux, cy + uy, cz + uz, h, dt); if (Math.abs(a[1]) < 0.9) return;
    appui(i, a, cx + vx, cy + vy, cz + vz, h, dt); appui(i, a, cx - vx, cy - vy, cz - vz, h, dt); appui(i, a, cx - ux, cy - uy, cz - uz, h, dt);
  }

  /** Avance et tourne, une fois les chocs réglés : ainsi rien ne s'enfonce. */
  function avancer(i, dt) {
    const k = i * 3, q = i * 4;
    P[k] += V[k] * dt; P[k + 1] += V[k + 1] * dt; P[k + 2] += V[k + 2] * dt;
    const wx = W[k] * dt * 0.5, wy = W[k + 1] * dt * 0.5, wz = W[k + 2] * dt * 0.5, x = Q[q], y = Q[q + 1], z = Q[q + 2], w = Q[q + 3];
    let nx = x + wx * w + wy * z - wz * y, ny = y + wy * w + wz * x - wx * z, nz = z + wz * w + wx * y - wy * x, nw = w - wx * x - wy * y - wz * z; const l = 1 / Math.hypot(nx, ny, nz, nw); Q[q] = nx * l; Q[q + 1] = ny * l; Q[q + 2] = nz * l; Q[q + 3] = nw * l;
  }
  function pas(i, dt) {
    const f = forme[i], k = i * 3; V[k + 1] -= G * dt; age[i] += dt;
    const a = axeDe(i), b = bas(i);

    // L'eau d'un bassin : on y flotte, on y ralentit
    for (let e = 0; e < zonesEau.length; e++) {
      const Z = zonesEau[e]; if ((P[k] - Z.x) ** 2 + (P[k + 2] - Z.z) ** 2 > Z.r * Z.r || b > Z.y || b < Z.y - 1.2) continue;
      if (V[k + 1] < -0.8) api.eau?.(i, Z, -V[k + 1]); const t = Math.min(1, dt * 5); V[k + 1] += (G + (Z.y - 0.02 - b - (f.boule ?? f.r[1]) * 0.7) * 30) * dt; for (let c = 0; c < 3; c++) { V[k + c] *= 1 - t * (c === 1 ? 1 : 0.35); W[k + c] *= 1 - t * 0.6; }
      const dx = P[k] - Z.x, dz = P[k + 2] - Z.z, d = Math.hypot(dx, dz), bord = Z.r - (f.boule ?? f.r[1]); if (d > bord && d > 0) { P[k] = Z.x + (dx / d) * bord; P[k + 2] = Z.z + (dz / d) * bord; } avancer(i, dt); repos(i, dt, 0.12); return;
    }

    // Les murs : on demande au jeu de nous en sortir
    const couche = 1 - Math.abs(a[1]), R = f.boule ?? f.r[1] + Math.max(0, f.h * 0.5 - f.r[1]) * couche * 0.6; pied.x = P[k]; pied.y = b - 0.33; pied.z = P[k + 2];
    const mur = collisions.deplacer(pied, nul, 0, R, Math.max(0.1, haut(i) - b) + 0.33); nul.y = 0;
    if (mur.mur) { P[k] = pied.x; P[k + 2] = pied.z; const vn = V[k] * mur.nx + V[k + 2] * mur.nz; if (vn < 0) { V[k] -= mur.nx * vn * (1 + f.rebond); V[k + 2] -= mur.nz * vn * (1 + f.rebond); if (vn < -1.2) api.choc?.(i, -vn, true); } }

    // Le sol, et sa pente
    const h = collisions.sol(P[k], b, P[k + 2], 0.14); N[0] = N[2] = 0; N[1] = 1;
    if (b - h < 0.3) { const e = 0.12, hx = collisions.sol(P[k] + e, h, P[k + 2], 0.1) - h, hz = collisions.sol(P[k], h, P[k + 2] + e, 0.1) - h; if (Math.abs(hx) < 0.07 && Math.abs(hz) < 0.07) { const m = 1 / Math.hypot(hx / e, 1, hz / e); N[0] = (-hx / e) * m; N[1] = m; N[2] = (-hz / e) * m; } }
    coup = appuis = 0; for (let t = 0; t < TOURS; t++) if (f.boule) appui(i, a, -N[0] * f.boule, -N[1] * f.boule, -N[2] * f.boule, h, dt); else { cercle(i, a, f.r[0], -f.c, h, dt); cercle(i, a, f.r[1], f.v - f.c, h, dt); cercle(i, a, f.r[2], f.h - f.c, h, dt); }
    if (b < h - 0.05) P[k + 1] += (h - b) * 0.5;
    if (coup > 0.7) api.choc?.(i, coup, false);
    if (appuis) { const w = Math.hypot(W[k], W[k + 1], W[k + 2]) || 1, r = Math.max(0, 1 - f.roule * dt - (FREIN * dt) / ((f.boule ?? f.r[1]) * w)); W[k] *= r; W[k + 1] *= Math.max(0, 1 - 4 * dt); W[k + 2] *= r; // Presque arrêté : il se pose, sans trembler
      const s = Math.hypot(V[k], V[k + 2]), lent = s + Math.hypot(W[k], W[k + 1], W[k + 2]) * (f.boule ?? f.h * 0.5) < 0.45 && (f.boule || Math.abs(a[1]) > 0.97 || Math.abs(a[1]) < 0.5), e = Math.max(0, 1 - (lent && !f.boule ? 9 : 0.2) * dt - (FREIN * dt) / (s || 1)); V[k] *= e; V[k + 2] *= e; if (lent && !f.boule) for (let c = 0; c < 3; c++) W[k + c] *= Math.max(0, 1 - 9 * dt);
      avancer(i, dt); repos(i, dt, 0.09); } else avancer(i, dt);
    // Un corps qui piétine sans avancer (posé sur trois pieds de travers) est arrêté, même s'il frémit encore
    if (appuis && Math.floor(age[i]) !== Math.floor(age[i] - dt)) { const m = Math.hypot(P[k] - repere[k], P[k + 1] - repere[k + 1], P[k + 2] - repere[k + 2]); repere[k] = P[k]; repere[k + 1] = P[k + 1]; repere[k + 2] = P[k + 2]; if (m < 0.02 && (f.boule || Math.abs(a[1]) > 0.97 || Math.abs(a[1]) < 0.6)) endormir(i); }
    if (age[i] > 25 || P[k + 1] < -60) endormir(i);
  }
  function repos(i, dt, seuil) { const k = i * 3, f = forme[i], r = f.boule ?? f.h * 0.5; if (Math.hypot(V[k], V[k + 1], V[k + 2]) + Math.hypot(W[k], W[k + 1], W[k + 2]) * r < seuil * 1.6) { if ((calme[i] += dt) > 0.35) endormir(i); } else calme[i] = 0; }
  function endormir(i) { if (etat[i] !== EVEILLE) return; etat[i] = ENDORMI; api.eveilles--; V.fill(0, i * 3, i * 3 + 3); W.fill(0, i * 3, i * 3 + 3); age[i] = 0; }

  /** Deux objets qui se touchent : on les tient pour des boules, c'est assez pour que tout s'écarte. */
  function entreEux(i) {
    const f = forme[i], k = i * 3, ri = f.boule ?? f.r[1];
    for (let j = 0; j < max; j++) {
      if (j === i || (etat[j] !== ENDORMI && etat[j] !== EVEILLE) || (etat[j] === EVEILLE && j < i)) continue; const g = forme[j]; if (g.fixe || sorti[i] === j || sorti[j] === i) continue;
      const n = j * 3, dx = P[k] - P[n], dz = P[k + 2] - P[n + 2], m = ri + (g.boule ?? g.r[1]), d2 = dx * dx + dz * dz; if (d2 > m * m || d2 < 1e-8) continue; const dy = P[k + 1] - P[n + 1], hy = (f.boule ?? f.h * 0.5) + (g.boule ?? g.h * 0.5); if (Math.abs(dy) > hy) continue;
      const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, vn = (V[k] - V[n]) * nx + (V[k + 2] - V[n + 2]) * nz, s = f.im + g.im, e = (m - d) * 0.35; P[k] += nx * e * (f.im / s); P[k + 2] += nz * e * (f.im / s);
      if (vn < -0.15 && reveiller(j)) { const J = (-1.25 * vn) / s; V[k] += nx * J * f.im; V[k + 2] += nz * J * f.im; V[n] -= nx * J * g.im; V[n + 2] -= nz * J * g.im; W[n + 2] += nx * J * g.im * 1.5; W[n] -= nz * J * g.im * 1.5; if (vn < -1) { api.choc?.(i, -vn * 0.7, true); if (etat[j] === EVEILLE) api.choc?.(j, -vn * 0.7, true); } }
      if (etat[i] !== EVEILLE) return;
    }
  }

  /**
   * Un corps debout de rayon r, aux pieds en (x, y, z), qui va à (vx, vz) : il pousse ce qu'il touche à la hauteur `niveau`.
   * @returns vrai si l'objet i a été touché
   */
  function pousser(i, x, y, z, r, taille, niveau, vx, vz) {
    const f = forme[i], k = i * 3, a = axeDe(i), portee = r + (f.boule ?? Math.max(f.h, f.r[1] * 2)); let dx = P[k] - x, dz = P[k + 2] - z; if (dx * dx + dz * dz > portee * portee) return false;
    const b = bas(i), t = haut(i); if (b > y + taille || t < y) return false;
    // Le point de l'axe le plus proche du corps, vu de dessus
    let u = 0; const l2 = a[0] * a[0] + a[2] * a[2]; if (!f.boule && l2 > 0.05) u = Math.max(-f.c, Math.min(f.h - f.c, -(dx * a[0] + dz * a[2]) / l2)); dx += a[0] * u; dz += a[2] * u;
    const R = f.boule ?? f.r[1], d = Math.hypot(dx, dz), pen = r + R - d; if (pen <= 0) return false; const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0, vers = vx * nx + vz * nz; if (vers < 0.12 && pen < 0.05) return false;
    if (!reveiller(i)) return false; const hy = Math.max(b + 0.02, Math.min(t - 0.02, y + niveau)) - P[k + 1], rx = a[0] * u - nx * R, rz = a[2] * u - nz * R;
    P[k] += nx * pen * 0.4; P[k + 2] += nz * pen * 0.4; const v = V[k] * nx + V[k + 2] * nz + (W[k + 1] * rz - W[k + 2] * hy) * nx + (W[k] * hy - W[k + 1] * rx) * nz, dv = Math.max(0, vers) * f.elan + 0.25 - v;
    if (dv > 0) { const j = dv / souplesse(i, a, rx, hy, rz, nx, 0, nz); impulsion(i, a, rx, hy, rz, nx * j, 0, nz * j); const m = Math.hypot(W[k], W[k + 1], W[k + 2]), q = 14; if (m > q) for (let c = 0; c < 3; c++) W[k + c] *= q / m; }
    return true;
  }

  function maj(dt) {
    if (!api.eveilles) return; const n = dt > 0.02 ? (dt > 0.036 ? 3 : 2) : 1, d = Math.min(0.02, dt / n);
    for (let e = 0; e < n; e++) for (let i = 0; i < max; i++) { if (etat[i] !== EVEILLE) continue; pas(i, d); if (e === 0 && etat[i] === EVEILLE) entreEux(i); }
  }
  /** Prend la main sur un corps (porté, redressé), ou le rend au monde. */
  api.tenir = (i) => { if (etat[i] === EVEILLE) api.eveilles--; etat[i] = TENU; };
  api.lacher = (i, vif = true) => { etat[i] = ENDORMI; calme[i] = age[i] = 0; if (vif) reveiller(i); };
  /** Ce qui sort d'un panier ne se cogne pas à lui. */
  api.vientDe = (i, j) => { sorti[i] = j; };
  api.oter = (i) => { if (etat[i] === EVEILLE) api.eveilles--; liberer(i); };
  return api;
}

/** Complète une fiche : masse et inertie inverses. */
export function fiche(f) {
  const m = f.masse, r = f.boule ?? Math.max(...f.r), h = f.boule ? 0 : f.h;
  return { rebond: 0.25, frotte: 0.55, roule: 0.9, elan: 1.05, ...f, im: 1 / m, ia: 1 / (m * (f.boule ? 0.4 : 0.5) * r * r), it: 1 / (m * (f.boule ? 0.4 * r * r : 0.25 * r * r + (h * h) / 12)) };
}
