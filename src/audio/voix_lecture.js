/**
 * Ce qu'une prise de voix dit au corps. Calcul pur, fait une seule fois par réplique : ni son, ni Three.js.
 *
 * L'index donne deux courbes, une valeur toutes les 10 ms :
 *   force   0..255 : de -50 dB à 0 dB, par rapport au plus fort de la réplique
 *   hauteur 0 : souffle ou consonne sourde ; sinon 1 + 5 × (demi-tons au-dessus de 60 Hz)
 * On en tire : l'ouverture de la bouche, les lèvres jointes sur ب et م, la mélodie, les syllabes fortes, les fins de phrase.
 */
export const PAS = 0.01;
const SEUIL = 0.02, TROU = 18;                              // -34 dB : en dessous, on se tait · 180 ms : un vrai silence, pas une occlusive
const PAUSES = /[.,،؛;:!?؟…«»\n]+/, LEVRES = new Set(['ب', 'م']);

/** @param {string} b64 @returns {Uint8Array} */
export function decoder(b64) { const s = atob(b64 || ''), t = new Uint8Array(s.length); for (let i = 0; i < t.length; i++) t[i] = s.charCodeAt(i); return t; }

function lisser(s, r) {
  const n = s.length, d = new Float32Array(n);
  for (let i = 0; i < n; i++) { let x = 0, p = 0; for (let k = -r; k <= r; k++) { const j = i + k; if (j < 0 || j >= n) continue; const w = r + 1 - Math.abs(k); x += s[j] * w; p += w; } d[i] = x / p; }
  return d;
}

/** Temps que prend une lettre arabe, en unités. Une voyelle longue dure, un signe muet ne compte pas. */
function poids(c) {
  if (c >= 'ً' && c <= 'ِ') return 0.6;                      // voyelles brèves et tanwin
  if (c === 'ّ') return 0.7;                                  // lettre doublée
  if ('اويى'.includes(c)) return 1.1;
  return c >= 'ء' && c <= 'ي' ? 1 : 0;
}

/** Les morceaux de parole entre deux silences : [début, fin[ en pas. */
function morceaux(a) {
  const l = []; let deb = -1, muet = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] > SEUIL) { if (deb < 0) deb = i; muet = 0; } else if (deb >= 0 && ++muet >= TROU) { l.push([deb, i - muet + 1]); deb = -1; }
  }
  if (deb >= 0) l.push([deb, a.length - muet]);
  return l.filter(([x, y]) => y - x >= 4);
}

/** Place les lettres d'un texte sur des morceaux de parole, au prorata. `noter(i)` reçoit le pas de chaque ب et م. */
function etaler(texte, zones, noter) {
  let total = 0, long = 0; for (const c of texte) total += poids(c); for (const [a, b] of zones) long += b - a;
  if (!total || !long) return;
  let fait = 0;
  for (const c of texte) {
    if (LEVRES.has(c)) { let x = (fait / total) * long; for (const [a, b] of zones) { if (x <= b - a) { noter(a + Math.round(x)); break; } x -= b - a; } }
    fait += poids(c);
  }
}

/**
 * @param {{ar?:string, force:string, hauteur:string, mots?:[string, number, number][]|null}} r ligne de l'index
 * @returns {{n:number, premier:number, ouvre:Float32Array, serre:Float32Array, monte:Float32Array, accents:Float32Array, forts:Float32Array, fins:Float32Array}}
 *   premier, accents, fins : en secondes · forts : 0 à 1, un par accent
 */
export function lecture(r) {
  const f = decoder(r.force), h = decoder(r.hauteur), n = f.length, a = new Float32Array(n), ouvre = new Float32Array(n), serre = new Float32Array(n);
  for (let i = 0; i < n; i++) { a[i] = f[i] ? 10 ** ((f[i] / 255 * 50 - 50) / 20) : 0; const o = Math.min(1, Math.max(0, (f[i] / 255 * 50 - 18) / 30)); ouvre[i] = o * Math.sqrt(o) * (h[i] ? 1 : 0.4); } // un « s » siffle fort, la bouche presque fermée
  const zones = morceaux(a), bouche = lisser(ouvre, 2);

  // Les lèvres jointes : la lettre dit à peu près quand, le creux du son dit exactement où
  const noter = (i) => {
    let m = i; for (let k = -7; k <= 7; k++) { const j = i + k; if (j >= 0 && j < n && a[j] + Math.abs(k) * 0.004 < a[m] + Math.abs(m - i) * 0.004) m = j; }
    for (let k = -5; k <= 5; k++) { const j = m + k; if (j >= 0 && j < n) serre[j] = Math.max(serre[j], Math.min(1, 1.5 - Math.abs(k) * 0.28)); }
  };
  if (r.mots?.length) for (const [mot, t0, t1] of r.mots) etaler(mot, [[Math.floor(t0 / PAS), Math.min(n, Math.ceil(t1 / PAS))]], noter);
  else if (r.ar) {
    const phrases = r.ar.split(PAUSES).filter((p) => [...p].some((c) => poids(c)));
    if (phrases.length === zones.length) phrases.forEach((p, i) => etaler(p, [zones[i]], noter)); else etaler(r.ar, zones, noter);
  }
  for (let i = 0; i < n; i++) bouche[i] *= 1 - serre[i];

  // La mélodie : l'écart à la hauteur ordinaire de cette réplique, tenu pendant les consonnes, effacé dans les silences
  const tons = Array.from(h).filter((v) => v).sort((x, y) => x - y), milieu = tons.length ? tons[tons.length >> 1] : 0, brut = new Float32Array(n); let tenu = 0;
  for (let i = 0; i < n; i++) { if (h[i]) tenu = Math.max(-1, Math.min(1, (h[i] - milieu) / 25)); else if (a[i] <= SEUIL) tenu *= 0.93; brut[i] = tenu; }
  const monte = lisser(brut, 9);

  // Les syllabes qui portent : plus fortes et plus hautes que les autres, espacées, et jamais toutes
  const e = lisser(a, 5), sommets = []; let haut = 0;
  for (let i = 1; i < n - 1; i++) if (h[i] && e[i] > e[i - 1] && e[i] >= e[i + 1] && e[i] > 0.12) { const s = e[i] * (1 + 0.45 * brut[i]); sommets.push([i, s]); haut = Math.max(haut, s); }
  const choisis = []; const max = Math.max(1, Math.ceil(n * PAS / 1.3));
  for (const s of sommets.sort((x, y) => y[1] - x[1])) { if (choisis.length >= max || s[1] < haut * 0.62) break; if (choisis.every((c) => Math.abs(c[0] - s[0]) > 50)) choisis.push(s); }
  choisis.sort((x, y) => x[0] - y[0]);

  return {
    n, premier: (zones[0]?.[0] ?? 0) * PAS, ouvre: bouche, serre, monte,
    accents: Float32Array.from(choisis, (c) => c[0] * PAS), forts: Float32Array.from(choisis, (c) => Math.min(1, c[1] / haut)),
    fins: Float32Array.from(zones.filter(([x, y], i) => y - x > 40 || i === zones.length - 1), (z) => z[1] * PAS),
  };
}
