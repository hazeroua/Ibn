/**
 * Calcul de la soudure, sans Three.js : sert aussi de fil séparé (voir souder.js).
 *
 * Deux sommets ne sont confondus que si tous leurs octets sont égaux : l'image est la même au pixel près.
 * Les doublons sont presque toujours voisins (les deux triangles d'un pan, les pans d'une même pièce) : on ne cherche que
 * parmi les derniers sommets vus, dans une table courte qui tient dans le cache du processeur.
 */
const TABLE = 1 << 14, table = new Int32Array(TABLE);

function ranger(S, L, o, v, k, n) { for (let i = 0, d = o, s = 0; i < n; i++, d += L) for (let e = 0; e < k; e++) S[d + e] = v[s++]; return o + k; }
function tasser(S, L, o, v, k, n) { for (let i = 0, d = o, s = 0; i < n; i++, d += L) for (let e = 0; e < k; e++) S[d + (e >> 2)] |= v[s++] << ((e & 3) * 8); return o + Math.ceil(k / 4); }

/** Remplit `index` et la liste des sommets gardés ; renvoie leur nombre. */
function chercher(S, L, n, garde, index) {
  table.fill(-1); let m = 0;
  for (let i = 0, a = 0; i < n; i++, a += L) {
    let h = 0; for (let e = 0; e < L; e++) h = Math.imul(h ^ S[a + e] ^ (h >>> 15), 0x9E3779B1);
    const c = (h ^ (h >>> 13)) & (TABLE - 1); let trouve = -1;
    for (let essai = 0; essai < 2; essai++) {
      const j = table[c ^ essai]; if (j < 0) continue; const b = garde[j] * L; let e = 0; while (e < L && S[a + e] === S[b + e]) e++;
      if (e === L) { trouve = j; break; }
    }
    if (trouve < 0) { trouve = m; garde[m] = i; table[c ^ 1] = table[c]; table[c] = m++; }
    index[i] = trouve;
  }
  return m;
}

/** `tableaux` : [{ a: tableau typé, t: valeurs par sommet }]. Renvoie { tableaux: [tableau typé], index }. */
export function souderTableaux(tableaux, n) {
  // Tous les attributs d'un sommet, bout à bout, en mots de 32 bits : une seule sorte de tableau, donc une boucle rapide
  const A = tableaux.map(({ a, t }) => { const o = t * a.BYTES_PER_ELEMENT, large = o % 4 === 0 && a.byteOffset % 4 === 0, k = large ? o / 4 : o; return { T: a.constructor, k, large, v: new (large ? Uint32Array : Uint8Array)(a.buffer, a.byteOffset, k * n) }; });
  let L = 0, o = 0; for (const e of A) L += e.large ? e.k : Math.ceil(e.k / 4); const S = new Uint32Array(n * L);
  for (const e of A) o = (e.large ? ranger : tasser)(S, L, o, e.v, e.k, n);
  const garde = new Uint32Array(n), index = new Uint32Array(n), m = chercher(S, L, n, garde, index);
  return {
    index: m < 65535 ? Uint16Array.from(index) : index,
    tableaux: A.map(({ T, k, v }) => { const w = new v.constructor(m * k); for (let i = 0; i < m; i++) { const de = garde[i] * k; for (let e = 0; e < k; e++) w[i * k + e] = v[de + e]; } return new T(w.buffer); }),
  };
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = ({ data: { id, tableaux, n } }) => { const r = souderTableaux(tableaux, n); self.postMessage({ id, ...r }, [r.index.buffer, ...r.tableaux.map((a) => a.buffer)]); };
}
