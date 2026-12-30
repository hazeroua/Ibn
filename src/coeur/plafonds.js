/**
 * Les toiles tendues, vues par la caméra : une grille au sol qui retient la toile la plus basse de chaque case.
 * La caméra passe dessous au lieu de la frôler ou de la traverser (coeur/camera.js).
 */
const CASE = 0.75, COTE = 64, cle = (i, k) => (i + 4096) * 8192 + (k + 4096); // cases rangées par carrés de 64 × 64

/** toiles : suite de [x, y, z, aire] relevée par monde/atmosphere.js. Travaille par étapes, puis rend (x, z, y) → hauteur de la toile au-dessus de y, ou Infinity. */
export function* creerPlafonds(toiles, terrain) {
  const carres = new Map();
  const poser = (i, k, y) => {
    const c = cle(i >> 6, k >> 6); let t = carres.get(c); if (!t) carres.set(c, (t = new Float32Array(COTE * COTE).fill(Infinity)));
    const n = (i & 63) * COTE + (k & 63); if (y < t[n]) t[n] = y;
  };
  for (let n = 0; n < toiles.length; n += 4) {
    if (n % 2048 === 2044) yield;
    const x = toiles[n], y = toiles[n + 1], z = toiles[n + 2]; if (y < terrain.hauteur(x, z) + 1.7) continue; // nappes et tapis
    // Un morceau de toile déborde de son centre : il compte aussi pour les cases voisines
    const i1 = Math.floor((x + 0.45) / CASE), k1 = Math.floor((z + 0.45) / CASE);
    for (let i = Math.floor((x - 0.45) / CASE); i <= i1; i++) for (let k = Math.floor((z - 0.45) / CASE); k <= k1; k++) poser(i, k, y);
  }
  return (x, z, y) => {
    const i = Math.floor(x / CASE), k = Math.floor(z / CASE), t = carres.get(cle(i >> 6, k >> 6)), v = t ? t[(i & 63) * COTE + (k & 63)] : Infinity;
    return v > y ? v : Infinity;
  };
}
