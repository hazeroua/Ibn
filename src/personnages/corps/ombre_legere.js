// L'ombre portée d'une personne n'a pas besoin de ses plis fins : elle se dessine avec quatre fois moins de facettes, prises sur les mêmes
// sommets. L'index d'une géométrie porte les deux listes bout à bout : [ce que l'on voit, son ombre] ; userData.visibles : où finit la première.

/** Mailles de regroupement, en mètres : l'étoffe supporte plus large que les mains et le visage. */
const LARGE = 0.045, FINE = 0.022, VISAGE = 0.016;

/** Rend l'index complet : le visible, puis l'ombre. H : pièce d'habit de chaque sommet ; drape : les pièces d'étoffe qui tombe. */
export function ajouterOmbre(p, index, H, drape) {
  const n = p.length / 3, chef = new Int32Array(n), cles = new Map(), O = [];
  for (let i = 0; i < n; i++) {
    const h = H[i] & 15, m = drape.has(h) ? LARGE : h || p[3 * i + 1] < 1.5 ? FINE : VISAGE, k = ((Math.round(p[3 * i] / m) + 512) * 1024 + Math.round(p[3 * i + 1] / m) + 256) * 1024 * 16 + (Math.round(p[3 * i + 2] / m) + 512) * 16 + h;
    const c = cles.get(k); if (c === undefined) { cles.set(k, i); chef[i] = i; } else chef[i] = c;
  }
  for (let f = 0; f < index.length; f += 3) { const a = chef[index[f]], b = chef[index[f + 1]], c = chef[index[f + 2]]; if (a !== b && b !== c && a !== c) O.push(a, b, c); }
  const r = n > 65535 ? new Uint32Array(index.length + O.length) : new Uint16Array(index.length + O.length); r.set(index); r.set(O, index.length); return r;
}

/** À poser sur la maille d'un corps : la passe d'ombre lit la seconde liste. */
export function ombrerLeger(maille) {
  maille.onBeforeShadow = (rendu, objet, camera, lumiere, g) => { const v = g.userData.visibles; if (v) g.setDrawRange(v, g.index.count - v); };
  maille.onAfterShadow = (rendu, objet, camera, lumiere, g) => { const v = g.userData.visibles; if (v) g.setDrawRange(0, v); };
}
