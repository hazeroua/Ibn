/** Mesures et retouches d'une prise de voix, sur des échantillons mono à 48 kHz. Calcul pur : ni fichier, ni ffmpeg. */
export const SR = 48000;
const T = SR / 100;                                          // 10 ms
const dB = (x) => 20 * Math.log10(Math.max(1e-7, x));
/** Niveau visé pour la parole, et crête à ne pas dépasser. */
const CIBLE = -20, CRETE = -1.5;

/** Force moyenne de chaque tranche de 10 ms, en dB. */
function niveaux(s) { const n = Math.floor(s.length / T), e = new Float32Array(n); for (let i = 0; i < n; i++) { let x = 0; for (let k = i * T; k < (i + 1) * T; k++) x += s[k] * s[k]; e[i] = dB(Math.sqrt(x / T)); } return e; }
const rang = (e, q) => { const t = Float32Array.from(e).sort(); return t[Math.min(t.length - 1, Math.floor(t.length * q))] ?? -120; };

/**
 * Raccourcit les silences plus longs que `max` et coupe les bords. Un souffle dépasse le bruit de fond : il compte comme de la voix, on n'y touche pas.
 * @returns {{son:Float32Array, ou:(t:number)=>number}} `ou` : où est passé un instant de la prise
 */
export function resserrer(s, max = 0.7) {
  const e = niveaux(s), n = e.length, fort = rang(e, 0.95), fond = rang(e, 0.05), seuil = Math.min(fort - 38, Math.max(fond + 7, fort - 58)), plein = (i) => e[i] > seuil;
  let a = 0, b = n - 1; while (a < n && !plein(a)) a++; while (b > a && !plein(b)) b--; if (fort < -65 || a >= n) return { son: new Float32Array(0), ou: () => 0 };
  a = Math.max(0, a - 4); b = Math.min(n, b + 13);           // la fin d'une voix s'éteint : on lui laisse un peu d'air
  const garder = []; let deb = a, vide = 0;
  for (let i = a; i <= b; i++) {
    if (i < b && !plein(i)) { vide++; continue; }
    if (vide * 0.01 > max && i < b) { const m = Math.round((max * 100) / 2); garder.push([deb, i - vide + m]); deb = i - m; }
    vide = 0;
  }
  garder.push([deb, b]);
  const F = SR * 0.008, total = garder.reduce((x, [p, q]) => x + (q - p) * T, 0), son = new Float32Array(total); let o = 0; const carte = [];
  for (const [p, q] of garder) { const l = (q - p) * T; for (let i = 0; i < l; i++) son[o + i] = s[p * T + i] * Math.min(1, i / F, (l - i) / F); carte.push([p * 0.01, q * 0.01, o / SR]); o += l; }
  return { son, ou(t) { for (const [p, q, d] of carte) if (t < q) return +(d + Math.max(0, t - p)).toFixed(3); return +(total / SR).toFixed(3); } };
}

/** Un seul gain pour toute la réplique : les cris restent des cris, les murmures des murmures. Seules les crêtes sont arrondies. */
export function egaliser(s) {
  const e = niveaux(s), haut = rang(e, 0.95) - 25, dits = e.filter((x) => x > haut); let p = 0; for (const x of dits) p += 10 ** (x / 10);
  const g = 10 ** ((CIBLE - 10 * Math.log10(p / Math.max(1, dits.length))) / 20), max = 10 ** (CRETE / 20), coude = max * 0.75;
  for (let i = 0; i < s.length; i++) { const x = s[i] * g, y = Math.abs(x); s[i] = y <= coude ? x : Math.sign(x) * (coude + (max - coude) * Math.tanh((y - coude) / (max - coude))); }
  return g;
}

/** Hauteur d'une fenêtre centrée en `c` (12 kHz), par autocorrélation normalisée. 0 si la voix ne vibre pas. */
function hauteurEn(s, c, min, max) {
  const L = 480; if (c < 0 || c + L + max >= s.length) return 0;
  let e0 = 0; for (let i = 0; i < L; i++) e0 += s[c + i] ** 2; if (e0 < 1e-5) return 0;
  const r = new Float32Array(max + 2); let e = 0; for (let i = 0; i < L; i++) e += s[c + min - 1 + i] ** 2;
  let haut = 0;
  for (let k = min - 1; k <= max + 1; k++) { let x = 0; for (let i = 0; i < L; i++) x += s[c + i] * s[c + k + i]; r[k] = x / Math.sqrt(e0 * e + 1e-12); e += s[c + k + L] ** 2 - s[c + k] ** 2; if (k >= min && k <= max && r[k] > haut) haut = r[k]; }
  if (haut < 0.55) return 0;
  // Le premier sommet presque aussi haut que le meilleur : sinon on tombe une octave trop bas
  for (let k = min; k <= max; k++) if (r[k] > haut * 0.9 && r[k] >= r[k - 1] && r[k] >= r[k + 1]) { const d = r[k - 1] - 2 * r[k] + r[k + 1]; return 12000 / (k + (d ? (0.5 * (r[k - 1] - r[k + 1])) / d : 0)); }
  return 0;
}

/** Les deux courbes de l'index, une valeur toutes les 10 ms. @returns {{force:Uint8Array, hauteur:Uint8Array, milieu:number}} milieu : hauteur ordinaire, en Hz */
export function mesurer(s) {
  const e = niveaux(s), n = e.length, haut = e.reduce((a, b) => Math.max(a, b), -120), force = Uint8Array.from(e, (x) => Math.round(255 * Math.min(1, Math.max(0, (x - haut + 50) / 50))));
  const bas = new Float32Array(Math.floor(s.length / 4)); for (let i = 0; i < bas.length; i++) bas[i] = (s[4 * i] + s[4 * i + 1] + s[4 * i + 2] + s[4 * i + 3]) / 4;
  const f = new Float32Array(n); for (let i = 0; i < n; i++) if (e[i] > haut - 38) f[i] = hauteurEn(bas, i * 120 - 180, 24, 185);       // de 65 à 500 Hz
  const net = f.map((_, i) => { const v = [f[i - 2], f[i - 1], f[i], f[i + 1], f[i + 2]].filter((x) => x > 0).sort((a, b) => a - b); return f[i] && v.length > 2 ? v[v.length >> 1] : 0; }), voisees = net.filter((x) => x).sort();
  return { force, hauteur: Uint8Array.from(net, (x) => (x ? Math.min(255, Math.max(1, Math.round(1 + 60 * Math.log2(x / 60)))) : 0)), milieu: voisees[voisees.length >> 1] || 0 };
}
