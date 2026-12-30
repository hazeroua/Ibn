/** Le vivant : Barq, les bêtes de la ferme et du camp, les oiseaux, les insectes. Une fonction par cri, plusieurs exemplaires chacun. */
import { hasard } from '../dsp.js';
import { TAU, vide, souffle, filtrer, modeler, cloche, ajouter, frapper, semer, finir, entre } from './matiere.js';

const lisse = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };

/** Un cri : source riche en harmoniques et rauque, dont la hauteur suit `f(u)`, à travers une gueule. `g(u)` : force. */
function crier(sr, al, d, f, g, { gueule, rauque = 0.1, tremble = 0, creux = 0.5 }) {
  const n = Math.floor(sr * d), src = new Float32Array(n); let ph = al(), j = 0, y = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n; j += 0.01 * ((al() - 0.5) * 2 - j); ph += f(u) * (1 + j * rauque * 1.6 + tremble * Math.sin(TAU * 9 * i / sr)) / sr; if (ph >= 1) ph -= 1;
    const x = ph < creux ? Math.sin(Math.PI * ph / creux) ** 2 : 0; src[i] = ((x - y) * 5 + (al() * 2 - 1) * rauque * (0.3 + x)) * g(u); y = x;
  }
  const s = vide(sr, d); for (const [ff, q, k] of gueule) ajouter(s, filtrer(src.slice(), sr, 'bande', ff, q), sr, 0, k);
  return s;
}
/** Un sifflet d'oiseau : sinusoïde glissante, un peu d'octave. */
function siffler(s, sr, t, d, f, g, octave = 0.08, forme = 0.7) {
  const o = Math.floor(t * sr), n = Math.min(s.length - o, Math.floor(d * sr)); let ph = 0;
  for (let i = 0; i < n; i++) { const u = i / (d * sr); ph += TAU * f(u) / sr; s[o + i] += (Math.sin(ph) + octave * Math.sin(2 * ph)) * g * Math.pow(Math.sin(Math.PI * u), forme); }
}

// ——— Barq ———
/** Il souffle : court et poussé à chaque foulée de galop, long et tranquille au repos. */
export function expirer(sr, v, { long = false }) {
  const al = hasard(v * 43 + (long ? 1 : 9)), d = long ? entre(al, 0.9, 1.3) : entre(al, 0.2, 0.27), s = vide(sr, d), b = souffle(sr, d, al);
  for (const [f, q, g] of [[430, 1.4, 1], [1100, 2.2, 0.5], [2300, 2, 0.16]]) ajouter(s, filtrer(b.slice(), sr, 'bande', (u) => f * (1.12 - 0.25 * u), q), sr, 0, g);
  return finir(modeler(filtrer(s, sr, 'bas', long ? 2000 : 2800), sr, long ? (t) => Math.pow(Math.sin(Math.PI * Math.pow(t / d, 0.6)), 1.4) : (t) => Math.min(1, t / 0.025) * Math.pow(1 - t / d, 1.3)), sr, 0.7, 0.04);
}
/** Il s'ébroue : l'air fait battre les naseaux, de plus en plus lentement. */
export function ebrouer(sr, v) {
  const al = hasard(v * 37 + 3), d = entre(al, 0.75, 1.15), s = vide(sr, d + 0.25), b = souffle(sr, d + 0.25, al); let ph = 0, coup = 1;
  for (let i = 0; i < b.length; i++) { const u = i / sr / d; ph += (31 - 15 * Math.min(1, u)) / sr; if (ph >= 1) { ph -= 1; coup = entre(al, 0.6, 1); } b[i] *= u < 1 ? (0.12 + 0.88 * Math.exp(-ph * 4.2) * coup) * Math.min(1, u * 12) * Math.pow(1 - u, 0.55) : 0; }
  for (const [f, q, g] of [[230, 1.4, 1.3], [620, 1.8, 1], [1500, 2, 0.4], [3100, 1.6, 0.13]]) ajouter(s, filtrer(b.slice(), sr, 'bande', f * entre(al, 0.93, 1.07), q), sr, 0, g);
  ajouter(s, expirer(sr, v, { long: false }), sr, d - 0.05, 0.12); return finir(s, sr, 0.75, 0.06);
}
export function hennir(sr, v) {
  const al = hasard(v * 19 + 71), d = entre(al, 1.35, 1.8), haut = entre(al, 0.92, 1.1);
  const a = al() * 6, ph = (u) => TAU * (12.5 * u - 2.2 * u * u) * d + 0.9 * Math.sin(7 * u + a), fond = (u) => 0.12 + 0.34 * lisse(u * 2.2 - 0.15);                  // le tremblement s'installe, puis ralentit
  const s = crier(sr, al, d, (u) => haut * (520 + 620 * Math.exp(-(((u - 0.17) / 0.15) ** 2)) - 230 * u) * (1 + 0.075 * Math.sin(ph(u)) * lisse(u * 4)), (u) => Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.01)), 0.6) * (1 - fond(u) + fond(u) * Math.sin(ph(u))), { gueule: [[950, 3, 1], [1800, 4, 0.9], [2900, 4, 0.5], [4300, 3, 0.2]], rauque: 0.2, creux: 0.35 });
  return finir(s, sr, 0.75, 0.15);
}
/** Trois bouchées d'herbe. */
export function brouter(sr, v) {
  const al = hasard(v * 23 + 31), s = vide(sr, 1.9); let t = 0.02;
  for (let k = 0; k < 3; k++) { semer(s, sr, al, { n: 36, t, d: 0.13, f: [700, 3800], tau: [0.0006, 0.002], g: 0.6 }); ajouter(s, modeler(filtrer(souffle(sr, 0.16, al), sr, 'bande', 1300, 1), sr, cloche(0.15, 1.5)), sr, t, 0.35); t += entre(al, 0.45, 0.62); }
  return finir(s, sr, 0.6, 0.05);
}

// ——— La ferme, le camp ———
export function aboyer(sr, v) {
  const al = hasard(v * 29 + 41), nb = 2 + Math.floor(al() * 4), s = vide(sr, 0.4 + nb * 0.5), voix = entre(al, 0.8, 1.25); let t = 0;
  for (let k = 0; k < nb; k++) { const d = entre(al, 0.13, 0.2); ajouter(s, crier(sr, al, d, (u) => voix * (290 + 260 * Math.sin(Math.PI * Math.pow(u, 0.55))), (u) => Math.min(1, u * 16) * Math.pow(1 - u, 0.8), { gueule: [[620 * voix, 3, 1], [1250 * voix, 3.5, 0.9], [2500, 3, 0.35]], rauque: 0.4, creux: 0.4 }), sr, t, entre(al, 0.7, 1)); t += d + (al() < 0.3 ? 0.45 : entre(al, 0.12, 0.24)); }
  return finir(s, sr, 0.8, 0.05);
}
export function braire(sr, v) {
  const al = hasard(v * 31 + 51), s = vide(sr, 4.2); let t = 0;
  for (let k = 0; k < 4; k++) { const g = 1 - k * 0.17; ajouter(s, crier(sr, al, 0.42, (u) => 560 + 160 * u, (u) => Math.sin(Math.PI * u) ** 0.8, { gueule: [[1100, 3, 1], [2300, 4, 0.7]], rauque: 0.5, creux: 0.3 }), sr, t, 0.5 * g); t += 0.4; ajouter(s, crier(sr, al, 0.52, (u) => 330 - 90 * u, (u) => Math.min(1, u * 9) * (1 - u) ** 0.5, { gueule: [[620, 3, 1], [1300, 3, 0.9], [2600, 3, 0.4]], rauque: 0.38, creux: 0.35 }), sr, t, g); t += 0.56; }
  return finir(s, sr, 0.8, 0.2);
}
/** Chèvre ou mouton : la voix chevrote. */
export function beler(sr, v) {
  const al = hasard(v * 13 + 61), d = entre(al, 0.5, 0.95), f0 = v % 2 ? entre(al, 210, 260) : entre(al, 330, 420), tr = entre(al, 7, 10);
  return finir(crier(sr, al, d, (u) => f0 * (1.08 - 0.16 * u) * (1 + 0.05 * Math.sin(TAU * tr * u * d)), (u) => Math.min(1, u * 14) * Math.pow(1 - u, 0.5) * (0.62 + 0.38 * Math.sin(TAU * tr * u * d)), { gueule: [[700, 4, 1], [1650, 5, 0.9], [2700, 4, 0.4]], rauque: 0.14, creux: 0.32 }), sr, 0.7, 0.08);
}
export function blaterer(sr, v) {
  const al = hasard(v * 17 + 81), d = entre(al, 1.4, 2.2), f0 = entre(al, 85, 110);
  return finir(crier(sr, al, d, (u) => f0 * (1 + 0.5 * Math.sin(Math.PI * u) ** 2), (u) => Math.sin(Math.PI * u) ** 0.6 * (0.55 + 0.45 * Math.sin(TAU * 17 * u * d)), { gueule: [[330, 3, 1], [780, 3, 0.8], [1900, 3, 0.25]], rauque: 0.5, creux: 0.45 }), sr, 0.8, 0.2);
}
export function coq(sr, v) {
  const al = hasard(v * 41 + 91), s = vide(sr, 2.3), k = entre(al, 0.92, 1.08), g = { gueule: [[1150, 3, 1], [2400, 4, 0.9], [3700, 3, 0.4]], rauque: 0.16, creux: 0.3 };
  for (const [t, d, a, b, f] of [[0, 0.16, 520, 640, 0.6], [0.24, 0.2, 700, 820, 0.9], [0.5, 0.17, 760, 720, 0.8], [0.74, 1.25, 900, 480, 1]]) ajouter(s, crier(sr, al, d, (u) => k * (a + (b - a) * u * u + 90 * Math.sin(Math.PI * u)), (u) => Math.min(1, u * 12) * Math.pow(1 - u, 0.45), g), sr, t, f);
  return finir(s, sr, 0.75, 0.15);
}
export function poules(sr, v) {
  const al = hasard(v * 47 + 13), s = vide(sr, 2.2);
  for (let t = 0.05; t < 1.8; t += entre(al, 0.14, 0.42)) ajouter(s, crier(sr, al, entre(al, 0.06, 0.11), (u) => 480 + 160 * u, (u) => Math.sin(Math.PI * u), { gueule: [[950, 4, 1], [2100, 4, 0.5]], rauque: 0.2, creux: 0.35 }), sr, t, entre(al, 0.3, 1));
  return finir(s, sr, 0.6, 0.1);
}
/** Chacals : deux ou trois voix qui montent et se mêlent. */
export function chacal(sr, v) {
  const al = hasard(v * 59 + 7), s = vide(sr, 4.5);
  for (let k = 0; k < 3; k++) { const d = entre(al, 1.6, 2.6), f = entre(al, 620, 820); ajouter(s, crier(sr, al, d, (u) => f * (0.75 + 0.55 * lisse(u * 3) - 0.25 * lisse(u * 2 - 1)) * (1 + 0.03 * Math.sin(TAU * 6 * u * d)), (u) => Math.sin(Math.PI * u) ** 0.7, { gueule: [[1000, 2.5, 1], [2100, 3, 0.4]], rauque: 0.05, creux: 0.6 }), sr, k * entre(al, 0.5, 0.8), 0.7); }
  return finir(s, sr, 0.6, 0.3);
}
/** Clochettes d'un troupeau qui avance en broutant : fer battu, chacune sa note. */
export function troupeau(sr, v) {
  const al = hasard(v * 67 + 17), s = vide(sr, 3.5);
  for (let k = 0; k < 13; k++) { const f = [610, 742, 905, 1130][Math.floor(al() * 4)], t = al() * 2.9, g = entre(al, 0.2, 0.9); [[1, 0.11, 1], [2.32, 0.06, 0.6], [3.9, 0.035, 0.4], [5.7, 0.02, 0.25]].forEach(([h, tau, a]) => frapper(s, sr, t, f * h * entre(al, 0.995, 1.005), tau, a * g)); }
  return finir(s, sr, 0.5, 0.2);
}

// ——— Oiseaux ———
export const OISEAUX = {
  moineaux(s, sr, al) { for (let t = 0.02, k = 0; k < 7 && t < 2.2; k++) { const f = entre(al, 3100, 4600), p = entre(al, -0.3, 0.35); siffler(s, sr, t, entre(al, 0.04, 0.09), (u) => f * (1 + p * u + 0.1 * Math.sin(u * 9)), entre(al, 0.3, 1), 0.25); t += entre(al, 0.12, 0.42); } },
  alouette(s, sr, al) { for (let t = 0.05; t < 6.5;) { const f = entre(al, 2500, 5200), p = entre(al, -0.35, 0.4), d = entre(al, 0.04, 0.1), n = 2 + Math.floor(al() * 5), g = Math.sin(Math.PI * t / 6.8) * entre(al, 0.5, 1); for (let k = 0; k < n; k++) { siffler(s, sr, t, d, (u) => f * (1 + p * u), g, 0.05); t += d + entre(al, 0.012, 0.03); } t += al() < 0.15 ? 0.15 : 0.02; } },
  tourterelle(s, sr, al) { const f = entre(al, 470, 560); for (let r = 0, t = 0.05; r < 3; r++, t += 1.55) for (const [d, l, h] of [[0, 0.22, 1], [0.32, 0.5, 1.1], [0.95, 0.3, 0.94]]) siffler(s, sr, t + d, l, (u) => f * h * (1 + 0.025 * Math.sin(u * l * 150)), 0.9, 0.12, 0.6); },
  pigeons(s, sr, al) { for (let r = 0, t = 0.05; r < 3 && t < 3; r++) { const f = entre(al, 270, 330), d = entre(al, 0.55, 0.8), o = Math.floor(t * sr), n = Math.floor(d * sr); let ph = 0; for (let i = 0; i < n && o + i < s.length; i++) { const u = i / n; ph += TAU * f * (0.9 + 0.35 * Math.sin(Math.PI * u)) / sr; s[o + i] += (Math.sin(ph) + 0.3 * Math.sin(2 * ph)) * Math.sin(Math.PI * u) * (0.45 + 0.55 * Math.max(0, Math.sin(TAU * 19 * u * d))); } t += d + entre(al, 0.15, 0.5); } },
  martinets(s, sr, al) { for (let k = 0; k < 5; k++) { const t = al() * 1.3, d = entre(al, 0.45, 0.85), f = entre(al, 4600, 6200), v = entre(al, 24, 34), g = entre(al, 0.2, 0.8); siffler(s, sr, t, d, (u) => f * (1.05 - 0.16 * u) * (1 + 0.06 * Math.sin(TAU * v * u * d)), g, 0.1, 1.2); } },
  mouettes(s, sr, al) { const n = 3 + Math.floor(al() * 4), k = entre(al, 0.9, 1.15); for (let i = 0, t = 0.03; i < n; i++) { const d = entre(al, 0.24, 0.42); ajouter(s, crier(sr, al, d, (u) => k * (760 + 520 * Math.sin(Math.PI * Math.pow(u, 0.6))), (u) => Math.min(1, u * 9) * Math.pow(1 - u, 0.6), { gueule: [[1500, 2.5, 1], [2900, 3, 0.8], [4300, 3, 0.3]], rauque: 0.08, creux: 0.4 }), sr, t, 1 - i * 0.11); t += d + entre(al, 0.08, 0.2); } },
  corbeau(s, sr, al) { for (let i = 0, t = 0.02; i < 3; i++, t += entre(al, 0.5, 0.75)) ajouter(s, crier(sr, al, 0.3, (u) => 430 - 70 * u, (u) => Math.min(1, u * 14) * Math.pow(1 - u, 0.4) * (0.6 + 0.4 * Math.sin(TAU * 75 * u * 0.3)), { gueule: [[1050, 2.5, 1], [1750, 3, 0.8], [3100, 2.5, 0.3]], rauque: 0.45, creux: 0.3 }), sr, t, entre(al, 0.7, 1)); },
  rapace(s, sr, al) { const f = entre(al, 2500, 2900); siffler(s, sr, 0.02, entre(al, 0.9, 1.3), (u) => f * (1.1 - 0.42 * Math.pow(u, 0.7)) * (1 + 0.012 * Math.sin(u * 160)), 1, 0.22, 0.6); },
  chouette(s, sr, al) { const f = entre(al, 940, 1080); for (let r = 0; r < 2; r++) siffler(s, sr, 0.03 + r * entre(al, 1.7, 2.2), 0.42, (u) => f * (0.92 + 0.22 * u * u), 1, 0.1, 0.7); },
  bulbul(s, sr, al) { for (let r = 0, t = 0.03; r < 2; r++, t += 0.5) { const n = 3 + Math.floor(al() * 3), b = entre(al, 1750, 2150); for (let k = 0; k < n; k++) { const f = b * [1, 1.26, 1.12, 1.41, 0.94][Math.floor(al() * 5)], d = entre(al, 0.09, 0.17); siffler(s, sr, t, d, (u) => f * (1 + 0.12 * Math.sin(Math.PI * u)), entre(al, 0.6, 1), 0.2, 0.6); t += d + 0.045; } } },
};
const DUREES = { moineaux: 2.4, alouette: 7, tourterelle: 4.8, pigeons: 3.6, martinets: 2.3, mouettes: 3.6, corbeau: 2.2, rapace: 1.5, chouette: 3, bulbul: 3 };
export function oiseau(sr, v, { espece }) { const al = hasard(v * 73 + espece.length * 19 + espece.charCodeAt(1)), s = vide(sr, DUREES[espece]); al(); OISEAUX[espece](s, sr, al); return finir(s, sr, 0.6, 0.06); }
/** Un envol : une dizaine de battements qui s'accélèrent et s'éloignent. */
export function envol(sr, v) {
  const al = hasard(v * 11 + 77), s = vide(sr, 1.3);
  for (let k = 0, t = 0.01; k < 13; k++) { ajouter(s, modeler(filtrer(souffle(sr, 0.07, al), sr, 'bande', entre(al, 700, 1300), 0.8), sr, cloche(0.055, 1.2)), sr, t, Math.pow(1 - k / 14, 0.8)); t += 0.1 - k * 0.003; }
  return finir(s, sr, 0.5, 0.1);
}

// ——— Insectes et grenouilles ———
export function sauterelle(sr, v) { const al = hasard(v * 83 + 5), d = entre(al, 0.5, 1.6), r = entre(al, 28, 44), s = filtrer(souffle(sr, d, al), sr, 'bande', entre(al, 6500, 9000), 4); return finir(modeler(s, sr, (t) => Math.pow(Math.max(0, Math.sin(TAU * r * t)), 3) * Math.sin(Math.PI * t / d) ** 0.5), sr, 0.4, 0.05); }
/** Une mouche passe : bourdonnement qui enfle, tourne, s'en va. */
export function mouche(sr, v) {
  const al = hasard(v * 89 + 5), d = entre(al, 1.3, 2.4), n = Math.floor(sr * d), s = new Float32Array(n), f0 = entre(al, 175, 215); let ph = 0, der = 0;
  for (let i = 0; i < n; i++) { const u = i / n; der += 0.0008 * ((al() - 0.5) * 6 - der); ph += f0 * (1.06 - 0.12 * u + der * 0.12) / sr; const x = 2 * (ph % 1) - 1; s[i] = (x * x * x + 0.4 * x) * Math.pow(Math.sin(Math.PI * u), 2.2) * (0.8 + der * 0.3); }
  return finir(filtrer(filtrer(s, sr, 'haut', 260), sr, 'bas', 3800), sr, 0.4, 0.05);
}
export function grenouille(sr, v) {
  const al = hasard(v * 101 + 3), n = 1 + Math.floor(al() * 3), s = vide(sr, 0.4 + n * 0.55), f = entre(al, 0.85, 1.2);
  for (let k = 0, t = 0.01; k < n; k++) { const d = entre(al, 0.24, 0.4), b = vide(sr, d); for (let q = 0; q < d; q += 0.021) { frapper(b, sr, q, 720 * f, 0.006, 0.8); frapper(b, sr, q, 1520 * f, 0.004, 0.6); frapper(b, sr, q, 2600 * f, 0.003, 0.25); } ajouter(s, modeler(b, sr, cloche(d, 0.6)), sr, t); t += d + entre(al, 0.12, 0.3); }
  return finir(s, sr, 0.5, 0.05);
}
/** Grillons sur vingt-quatre secondes : cinq bêtes, chacune sa note, sa cadence et ses silences. */
export function grillons(sr) {
  const al = hasard(303), s = vide(sr, 24);
  for (let b = 0; b < 5; b++) { const f = entre(al, 3700, 4900), per = entre(al, 0.42, 0.95), g = entre(al, 0.25, 1), nb = 3 + (b % 2); for (let t = al(); t < 23.4; t += per * entre(al, 0.96, 1.05)) { if (al() < 0.05) t += entre(al, 1.5, 4); for (let k = 0; k < nb; k++) siffler(s, sr, t + k * 0.036, 0.021, () => f, g * (0.7 + 0.1 * k), 0.06, 0.8); } }
  return finir(s, sr, 0.6, 0.02);
}
/** Cigales de midi : un crépitement serré qui enfle et retombe. */
export function cigales(sr) {
  const al = hasard(307), s = vide(sr, 20);
  for (let b = 0; b < 4; b++) { const x = filtrer(souffle(sr, 20, al), sr, 'bande', entre(al, 4600, 7200), 3.5), r = entre(al, 105, 150), p = entre(al, 0, 6), l = entre(al, 5, 9), g = entre(al, 0.4, 1); let ph = 0; for (let i = 0; i < x.length; i++) { const t = i / sr; ph += r * (1 + 0.04 * Math.sin(t * 0.8 + p)) / sr; x[i] *= Math.exp(-(ph % 1) * 3.2) * g * (0.22 + 0.78 * Math.pow(0.5 + 0.5 * Math.sin(TAU * t / l + p), 2)); } ajouter(s, x, sr); }
  return finir(s, sr, 0.6, 0.02);
}
