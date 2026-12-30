// Les rues vues par un passant : un réseau de points reliés, les portes où l'on rentre, et ce que le joueur a sous les yeux.
import { creerHasard } from '../../coeur/hasard.js';

const PAS = 11, INFINI = 1e9;

/**
 * @param {object} ctx
 * @param {Array<Array<{x:number, z:number}|number[]>>} rues listes de points
 */
export function creerRues(ctx, rues) {
  const X = [], Z = [], voisins = [], segments = [], alea = creerHasard(4711);
  const noeud = (x, z) => { X.push(x); Z.push(z); voisins.push([]); return X.length - 1; };
  const lier = (a, b) => { if (a === b || voisins[a].includes(b)) return; voisins[a].push(b); voisins[b].push(a); };
  const proche = (x, z, rayon = INFINI) => { let m = -1, d = rayon; for (let i = 0; i < X.length; i++) { const e = Math.hypot(X[i] - x, Z[i] - z); if (e < d) { d = e; m = i; } } return m; };

  // 1. Chaque rue, coupée tous les onze mètres au plus ; les points confondus n'en font qu'un.
  for (const r of rues) {
    let avant = -1;
    for (let k = 0; k < r.length; k++) {
      const q = r[k], x = q.x ?? q[0], z = q.z ?? q[1];
      let n = proche(x, z, 2.4); if (n < 0) n = noeud(x, z);
      if (avant >= 0) {
        const L = Math.hypot(x - X[avant], z - Z[avant]), parts = Math.max(1, Math.ceil(L / PAS)); let p = avant;
        for (let i = 1; i < parts; i++) { const m = noeud(X[avant] + ((x - X[avant]) * i) / parts, Z[avant] + ((z - Z[avant]) * i) / parts); lier(p, m); segments.push([p, m]); p = m; }
        lier(p, n); segments.push([p, n]);
      }
      avant = n;
    }
  }
  // 2. Le bout d'une rue rejoint la rue voisine.
  const bouts = voisins.map((v, i) => (v.length === 1 ? i : -1)).filter((i) => i >= 0);
  for (const i of bouts) {
    let m = -1, dm = 11;
    for (let j = 0; j < X.length; j++) { if (j === i || voisins[i].includes(j)) continue; const d = Math.hypot(X[j] - X[i], Z[j] - Z[i]); if (d < dm) { dm = d; m = j; } }
    if (m >= 0) lier(i, m);
  }

  // ——— Plus court chemin, sans rien allouer ———
  const N = X.length + 8, D = new Float32Array(N), venant = new Int16Array(N), fait = new Uint8Array(N);
  /** Écrit dans `sortie` (Int16Array) les points de a à b ; renvoie leur nombre (0 : pas de chemin). */
  function chemin(a, b, sortie) {
    const n = X.length;
    for (let i = 0; i < n; i++) { D[i] = INFINI; fait[i] = 0; }
    D[b] = 0; venant[b] = -1; // depuis l'arrivée : la suite se lit alors dans l'ordre
    for (;;) {
      let u = -1, m = INFINI;
      for (let i = 0; i < n; i++) if (!fait[i] && D[i] < m) { m = D[i]; u = i; }
      if (u < 0 || u === a) break;
      fait[u] = 1;
      const v = voisins[u];
      for (let k = 0; k < v.length; k++) { const w = v[k], d = m + Math.hypot(X[u] - X[w], Z[u] - Z[w]); if (d < D[w]) { D[w] = d; venant[w] = u; } }
    }
    if (D[a] >= INFINI) return 0;
    let n2 = 0; for (let i = a; i >= 0 && n2 < sortie.length; i = venant[i]) sortie[n2++] = i;
    return n2;
  }

  // ——— Portes : les façades étroites ont leur porte au milieu ; `porte` (décalage) sert si la maison le donne ———
  const portes = [];
  for (const m of ctx.tunis?.maisons ?? []) {
    if (!m.facade || (m.porte === undefined && m.l > 5)) continue;
    const s = Math.sin(m.a), c = Math.cos(m.a), u = m.porte ?? 0, x = m.x + u * c + (s * m.p) / 2, z = m.z - u * s + (c * m.p) / 2;
    const n = proche(x + s * 1.5, z + c * 1.5, 7.5);
    if (n < 0) continue;
    portes.push({ x: x + s * 0.75, z: z + c * 0.75, dx: x - s * 0.9, dz: z - c * 0.9, noeud: n, centre: Math.hypot(x - 30, z - 20) });
  }

  // ——— Ce que voit le joueur ———
  const oeil = { x: 0, y: 0, z: 0 }, dir = { x: 0, y: 0, z: 0 };
  function ligne(x, y, z) {
    const c = ctx.camera.position; oeil.x = c.x; oeil.y = c.y; oeil.z = c.z;
    dir.x = x - c.x; dir.y = y - c.y; dir.z = z - c.z;
    const d = Math.hypot(dir.x, dir.y, dir.z) || 1; dir.x /= d; dir.y /= d; dir.z /= d;
    return ctx.collisions.rayon(oeil, dir, d) > d - 0.4;
  }
  /** Vrai si quelqu'un debout en (x, z) serait sous les yeux du joueur, ou le serait au moindre coup d'œil. */
  function vu(x, y, z) {
    const c = ctx.camera.position, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz);
    if (d > 185) return false;
    if (d < 7) return true;
    const e = ctx.camera.matrixWorld.elements, devant = -(dx * e[8] + (y + 1 - c.y) * e[9] + dz * e[10]) / d;
    if (devant < 0.45 && d > 26) return false; // dans le dos, et assez loin
    const lx = (-dz / d) * 0.5, lz = (dx / d) * 0.5;
    return ligne(x + lx, y + 1.5, z + lz) || ligne(x - lx, y + 1.5, z - lz) || ligne(x, y + 0.7, z);
  }

  return {
    X, Z, voisins, segments, portes, chemin, proche, vu,
    get nombre() { return X.length; },
    /** Point de rue au hasard entre deux distances d'un lieu ; -1 si rien ne convient en quelques essais. */
    auHasard(x, z, min, max) { for (let k = 0; k < 14; k++) { const i = Math.floor(alea() * X.length), d = Math.hypot(X[i] - x, Z[i] - z); if (d >= min && d <= max) return i; } return -1; },
  };
}
