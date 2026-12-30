/**
 * Ce que les murs cachent n'est pas dessiné. Une table, calculée d'avance pour chaque case de rue, dit quels morceaux bâtis s'y voient.
 * Au-dessus des toits, hors des rues, ou si la ville a changé depuis le calcul : tout est montré.
 * Un morceau caché mais proche garde son ombre : elle peut tomber dans la rue.
 */
const CASE = 6, HAUT = 5.6, OMBRE = 34, FOND = 26;

export function creerMasque(lieux, { SIGNE, VUES }, H, nom = 'Fès') {
  const M = []; for (const l of lieux) for (const m of l.morceaux) { m.lieu = l; M.push(m); }
  const n = M.length, signe = n + '/' + M.reduce((a, m) => a + (m.g.attributes.vent ? 0 : m.n - m.murs), 0), T = new Map(), vus = new Uint8Array(n); let ou = '', tout = true;
  if (signe === SIGNE) for (const e of VUES.split(/\s+/)) {
    const [c, m] = e.split(':'), [i, j] = c.split(',').map(Number), l = []; let b = 0n; for (const k of m) b = b * 36n + BigInt(parseInt(k, 36));
    for (let k = 0; b > 0n; k++, b >>= 1n) if (b & 1n) l.push(k); T.set(cle(i, j), Uint8Array.from(l));
  } else console.info(nom + ' : table des vues à recuire', signe);

  function cle(i, j) { return (i + 500) * 1000 + j + 500; }
  /** Réunit la case et ses huit voisines. */
  function lire(i, j) {
    tout = !(T.has(cle(i, j)) || T.has(cle(i + 1, j)) || T.has(cle(i - 1, j)) || T.has(cle(i, j + 1)) || T.has(cle(i, j - 1))); if (tout) return;
    vus.fill(0); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const l = T.get(cle(i + a, j + b)); if (l) for (let k = 0; k < l.length; k++) vus[l[k]] = 1; }
  }
  /** Distance de l'œil à la boîte la plus proche du morceau, à plat. */
  function ecart(m, p) { let d = 1e9; for (let k = 0; k < m.boites.length; k++) { const b = m.boites[k], x = Math.max(b[0] - p.x, 0, p.x - b[3]), z = Math.max(b[2] - p.z, 0, p.z - b[5]), e = Math.sqrt(x * x + z * z); if (e < d) d = e; } return d; }
  let cx = 1e9, cz = 1e9;
  const masque = {
    /** Mis à vrai par les essais : tout montrer, pour comparer. */
    coupe: false,
    actif: signe === SIGNE, signe, morceaux: M,
    /** À appeler après le choix des finesses. */
    regler(p) {
      const i = Math.floor(p.x / CASE), j = Math.floor(p.z / CASE); if (i !== cx || j !== cz) { cx = i; cz = j; lire(i, j); } const libre = tout || masque.coupe || p.y > H(p.x, p.z) + HAUT;
      for (let k = 0; k < n; k++) {
        const m = M[k]; if (!m.lieu.groupe.visible || m.niveau === 3) continue; const d = ecart(m, p), f = m.o.children[0], g = m.o2?.children[0];
        const pres = masque.coupe || d < FOND; if (f) f.visible = pres; if (g) g.visible = pres; // la passe de profondeur ne sert qu'aux murs proches : ce sont eux qui cachent
        if (libre || vus[k]) continue;
        m.niveau = -1; m.debut = m.nombre = 0; m.g.setDrawRange(0, 0); m.o.visible = m.o.castShadow && d < OMBRE; if (m.o2) m.o2.visible = false; if (f) f.visible = false;
      }
    },
  };
  return masque;
}
