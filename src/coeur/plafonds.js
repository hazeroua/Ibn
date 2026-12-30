/**
 * Les toiles tendues, vues par la caméra : une grille au sol qui retient la toile la plus basse de chaque case.
 * La caméra passe dessous au lieu de la frôler ou de la traverser (coeur/camera.js).
 */
const CASE = 0.75, cle = (i, k) => (i + 4096) * 8192 + (k + 4096);

/** toiles : suite de [x, y, z, aire] relevée par monde/atmosphere.js. Rend (x, z, y) → hauteur de la toile au-dessus de y, ou Infinity. */
export function creerPlafonds(toiles, terrain) {
  const cases = new Map();
  for (let n = 0; n < toiles.length; n += 4) {
    const x = toiles[n], y = toiles[n + 1], z = toiles[n + 2]; if (y < terrain.hauteur(x, z) + 1.7) continue; // nappes et tapis
    // Un morceau de toile déborde de son centre : il compte aussi pour les cases voisines
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
      const k = cle(Math.floor((x + a * 0.45) / CASE), Math.floor((z + b * 0.45) / CASE)), v = cases.get(k);
      if (v === undefined || y < v) cases.set(k, y);
    }
  }
  return (x, z, y) => { const v = cases.get(cle(Math.floor(x / CASE), Math.floor(z / CASE))); return v !== undefined && v > y ? v : Infinity; };
}
