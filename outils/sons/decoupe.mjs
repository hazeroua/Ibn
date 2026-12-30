/** Couper et égaliser de vraies prises. Calcul pur sur des échantillons (une voie) : ni fichier, ni programme extérieur. */

/** Force moyenne par pas de 5 ms. */
function enveloppe(s, sr) {
  const p = Math.round(sr * 0.005), e = new Float32Array(Math.floor(s.length / p));
  for (let i = 0; i < e.length; i++) { let x = 0; for (let k = 0; k < p; k++) x += s[i * p + k] ** 2; e[i] = Math.sqrt(x / p); } return { e, p };
}
const rang = (l, q) => { const t = Float32Array.from(l).sort(); return t[Math.min(t.length - 1, Math.floor(t.length * q))] ?? 0; };

/** Même force pour tous : `cible` en énergie moyenne sur la partie forte, sans jamais dépasser 0,9 en crête. */
export function egaliser(s, sr, cible = 0.16) {
  const { e } = enveloppe(s, sr); let c = 0; for (const x of s) c = Math.max(c, Math.abs(x)); const fort = rang(e, 0.85); if (!c || !fort) return s;
  const k = Math.min(cible / fort, 0.9 / c); return s.map((x) => x * k);
}
/** Bords adoucis : aucun claquement. */
export function adoucir(s, sr, debut = 0.002, fin = 0.03) {
  const a = Math.min(s.length, Math.round(sr * debut)), b = Math.min(s.length, Math.round(sr * fin)); for (let i = 0; i < a; i++) s[i] *= i / a; for (let i = 0; i < b; i++) s[s.length - 1 - i] *= i / b; return s;
}

/**
 * Sépare des coups distincts : pas, sabots, marteau, cris. Garde les `n` plus ordinaires, dans l'ordre : ni les plus forts, ni les plus faibles.
 * @param {{n?:number, min?:number, max?:number, ecart?:number}} o durées en secondes ; ecart : silence qui sépare deux coups
 */
export function coups(s, sr, { n = 6, min = 0.08, max = 0.6, ecart = 0.06 } = {}) {
  const { e, p } = enveloppe(s, sr), fond = rang(e, 0.15), haut = rang(e, 0.98), seuil = Math.max(fond * 3, haut * 0.22), bas = Math.max(fond * 1.6, haut * 0.05), creux = Math.round(ecart / 0.005), l = [];
  for (let i = 0; i < e.length; i++) {
    if (e[i] < seuil) continue; let j = i, muet = 0, fort = 0; const bout = Math.min(e.length, i + Math.round(max / 0.005));
    while (j < bout && muet < creux) { fort = Math.max(fort, e[j]); muet = e[j] < bas ? muet + 1 : 0; j++; }
    const deb = Math.max(0, i - 2) * p, fin = Math.min(s.length, j * p); if ((fin - deb) / sr >= min) l.push({ deb, fin, fort }); i = j;
  }
  if (!l.length) return []; const m = rang(l.map((x) => x.fort), 0.6);
  return l.sort((a, b) => Math.abs(Math.log(a.fort / m)) - Math.abs(Math.log(b.fort / m))).slice(0, n).sort((a, b) => a.deb - b.deb).map((x) => adoucir(s.slice(x.deb, x.fin), sr));
}

/** Une seule prise, sans les silences du début et de la fin, coupée à `max` secondes. */
export function entier(s, sr, { max = 6, vif = false } = {}) { // vif : commence au geste lui-même, sinon le son arrive après ce que l’on voit
  const { e, p } = enveloppe(s, sr), seuil = Math.max(rang(e, 0.05) * 2, rang(e, 0.95) * 0.06); let a = 0, b = e.length - 1; while (a < b && e[a] < seuil) a++; while (b > a && e[b] < seuil) b--;
  if (vif) { let m = 0; for (const v of e) m = Math.max(m, v); while (a < b && e[a] < m * 0.15) a++; }
  const deb = Math.max(0, a - 4) * p, fin = Math.min(s.length, (b + 8) * p, deb + Math.round(max * sr)); return adoucir(s.slice(deb, fin), sr, 0.004, fin - deb >= max * sr - 1 ? 0.5 : 0.08);
}

/** Le passage le plus égal de la prise, refermé sur lui-même : la fin se fond dans le début, la boucle ne s'entend pas. */
export function boucle(s, sr, { duree = 24, fondu = 2 } = {}) {
  const f = Math.round(Math.min(fondu, s.length / sr / 4) * sr), n = Math.min(s.length - f, Math.round(duree * sr)), { e, p } = enveloppe(s, sr), l = Math.floor((n + f) / p); let mieux = 0, ecart = Infinity;
  for (let i = 0; i + l <= e.length; i += 100) { let m = 0, v = 0, c = 0; for (let k = i; k < i + l; k += 4) { m += e[k]; v += e[k] ** 2; c++; } m /= c; const q = Math.sqrt(Math.max(0, v / c - m * m)) / (m || 1); if (q < ecart) { ecart = q; mieux = i; } }
  const d = mieux * p, r = s.slice(d, d + n); for (let i = 0; i < f; i++) { const u = i / f; r[i] = r[i] * Math.sqrt(u) + (s[d + n + i] ?? 0) * Math.sqrt(1 - u); } return r;
}
