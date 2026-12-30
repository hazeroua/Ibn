// Boutons, agrafes, amulettes, bourses, sacs : posés sur l'habit fini, après le ventre et les plis, et portés par les mêmes os que l'étoffe dessous.
// Fait une seule fois, à la couture (etoffes_plis.js).

/**
 * Chaque accroche glisse à l'horizontale, vers l'axe du corps ou loin de lui, jusqu'à la bonne distance de l'étoffe.
 * liste : { c : milieu, e : distance voulue, pieces, liste : sommets } (batisseur.js, accrocher) ; p : places ; si, sw : os et poids ; H : pièce de chaque sommet.
 */
export function poserSurEtoffe(liste, p, si, sw, H, index) {
  for (const q of liste) {
    const [cx, y, cz] = q.c, l = Math.hypot(cx, cz) || 1, dx = cx / l, dz = cz / l; let loin = 0, A = 0, B = 0, C = 0, wa = 0, wb = 0;
    for (let f = 0; f < index.length; f += 3) {
      const a = 3 * index[f], b = 3 * index[f + 1], c = 3 * index[f + 2]; if (!q.pieces.includes(H[index[f]] & 15)) continue;
      if (Math.min(p[a + 1], p[b + 1], p[c + 1]) > y || Math.max(p[a + 1], p[b + 1], p[c + 1]) < y) continue;
      // Vue depuis l'axe : u en travers du rayon, v en hauteur ; le triangle est touché si (0, y) tombe dedans
      const ua = p[a] * dz - p[a + 2] * dx, ub = p[b] * dz - p[b + 2] * dx, uc = p[c] * dz - p[c + 2] * dx, va = p[a + 1] - y, vb = p[b + 1] - y, vc = p[c + 1] - y;
      const d = (ub - ua) * (vc - va) - (uc - ua) * (vb - va); if (Math.abs(d) < 1e-12) continue;
      const kb = (ua * va - ua * vc + (uc - ua) * va) / d, kc = ((ub - ua) * -va + ua * (vb - va)) / d, ka = 1 - kb - kc; if (ka < -1e-6 || kb < -1e-6 || kc < -1e-6) continue;
      const r = ka * (p[a] * dx + p[a + 2] * dz) + kb * (p[b] * dx + p[b + 2] * dz) + kc * (p[c] * dx + p[c + 2] * dz);
      if (r > loin) { loin = r; A = index[f]; B = index[f + 1]; C = index[f + 2]; wa = ka; wb = kb; }
    }
    if (!loin) continue; // pas d'étoffe derrière (l'ouverture d'un manteau) : il reste où il est
    const glisse = loin + q.e - l, os = new Map();
    for (const [s, w] of [[A, wa], [B, wb], [C, 1 - wa - wb]]) for (let k = 0; k < 4; k++) if (sw[4 * s + k] > 0) os.set(si[4 * s + k], (os.get(si[4 * s + k]) || 0) + w * sw[4 * s + k]);
    const O = [...os].sort((a, b) => b[1] - a[1]).slice(0, 4), somme = O.reduce((x, o) => x + o[1], 0) || 1;
    const cape = (H[A] & 15) === 5; // l'agrafe suit aussi la cape quand on s'assied (etoffes_assis_moyen.js, cousus)
    for (const i of q.liste) { if (cape) H[i] = 5; p[3 * i] += dx * glisse; p[3 * i + 2] += dz * glisse; for (let k = 0; k < 4; k++) { si[4 * i + k] = O[k] ? O[k][0] : 0; sw[4 * i + k] = O[k] ? O[k][1] / somme : 0; } }
  }
}
