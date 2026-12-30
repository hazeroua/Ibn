/** Les choses et les gens : étoffes, cuir, feu, eau, neige, souk, outils, papier. */
import { hasard } from '../dsp.js';
import { TAU, vide, souffle, filtrer, modeler, chute, cloche, ajouter, frapper, semer, finir, entre, hauteurEntre, parler } from './matiere.js';
import { bulles } from './sols.js';
import { rendreOud } from '../instruments/cordes.js';

// ——— Étoffes, cuir, métal ———
/** Un froissement de manche ou de robe. `ample` : un pan qui claque au vent. */
export function etoffe(sr, v, { ample = false }) {
  const al = hasard(v * 31 + (ample ? 7 : 2)), d = ample ? entre(al, 0.5, 0.9) : entre(al, 0.16, 0.32), s = vide(sr, d + 0.1), nb = ample ? 3 + Math.floor(al() * 4) : 2;
  for (let k = 0, t = 0.005; k < nb && t < d; k++) { const l = ample ? entre(al, 0.05, 0.1) : entre(al, 0.07, 0.14), g = entre(al, 0.5, 1) * (1 - k / (nb + 2)); ajouter(s, modeler(filtrer(souffle(sr, l * 1.6, al), sr, 'bande', (u) => (ample ? 520 : 1500) * (1 + 1.4 * Math.sin(Math.PI * u)) * entre(al, 0.99, 1.01), 0.7), sr, cloche(l * 1.5, ample ? 1.6 : 1.1)), sr, t, g); if (ample) frapper(s, sr, t + l * 0.5, entre(al, 95, 150), 0.02, 0.35 * g, 0.3, 0.003); t += ample ? entre(al, 0.09, 0.17) : l * 0.8; }
  return finir(s, sr, 0.6, 0.05);
}
/** Le cuir de la selle : il colle, lâche, colle encore ; de plus en plus vite, puis se tait. */
export function cuir(sr, v) {
  const al = hasard(v * 37 + 5), d = entre(al, 0.16, 0.42), n = vide(sr, d + 0.12), a = entre(al, 45, 90), b = a * entre(al, 0.6, 1.9); let ph = 0;
  for (let i = 0; i < d * sr; i++) { const u = i / (d * sr); ph += (a + (b - a) * u) * (1 + (al() - 0.5) * 0.7) / sr; if (ph >= 1) { ph -= 1; n[i] = Math.sin(Math.PI * u) ** 0.7 * entre(al, 0.4, 1); } }
  const s = vide(sr, d + 0.12), k = entre(al, 0.85, 1.2); for (const [f, q, g] of [[390, 7, 0.8], [760, 9, 1], [1320, 9, 0.7], [2250, 7, 0.35]]) ajouter(s, filtrer(n.slice(), sr, 'bande', f * k, q), sr, 0, g * q);
  return finir(s, sr, 0.6, 0.03);
}
/** Boucles et anneaux du harnais. */
export function boucle(sr, v) { const al = hasard(v * 41 + 9), s = vide(sr, 0.4), n = 1 + Math.floor(al() * 3); for (let k = 0; k < n; k++) { const t = 0.002 + k * entre(al, 0.03, 0.08), f = entre(al, 2300, 3400), g = entre(al, 0.4, 1); for (const [h, tau, a] of [[1, 0.03, 1], [1.71, 0.02, 0.7], [2.44, 0.013, 0.4]]) frapper(s, sr, t, f * h, tau * entre(al, 0.6, 1.3), a * g, 0, 0.0002); } return finir(s, sr, 0.5, 0.04); }

// ——— Matières longues : on n'en lit jamais que des morceaux, tirés au hasard et fondus (voir `nappes.js`) ———
export function clapotis(sr) { const al = hasard(12), s = filtrer(souffle(sr, 20, al), sr, 'bande', 420, 0.6); for (let i = 0; i < s.length; i++) s[i] *= 0.06 * (0.5 + 0.5 * Math.sin(TAU * i / sr / 4 + 1)); for (let t = 0.2; t < 18.6; t += entre(al, 0.35, 1.1)) bulles(s, sr, al, 6 + Math.floor(al() * 12), t, entre(al, 0.2, 0.6), entre(al, 0.1, 0.4)); return finir(s, sr, 0.6); }
export function ruisseau(sr) { const al = hasard(14), s = filtrer(souffle(sr, 18, al), sr, 'bande', 900, 0.4); for (let i = 0; i < s.length; i++) s[i] *= 0.05; bulles(s, sr, al, 1900, 0, 17.8, 0.3); return finir(s, sr, 0.6); }
/** Le feu : un souffle sourd qui vacille, des craquements groupés. `braises` : presque rien, des tics, un soupir. */
export function feu(sr, v, { braises = false }) {
  const al = hasard(braises ? 43 : 41), d = 24, s = filtrer(filtrer(souffle(sr, d, al), sr, 'bas', braises ? 170 : 300), sr, 'haut', 45); let vac = 0.5;
  for (let i = 0; i < s.length; i++) { vac += 0.0004 * ((al() - 0.5) * 14 + 0.5 - vac); s[i] *= (braises ? 0.45 : 1) * Math.max(0.1, vac); }
  for (let t = 0.1; t < d - 0.6; t += -Math.log(1 - al() * 0.98) * (braises ? 0.42 : 0.16)) {
    const fort = Math.pow(al(), braises ? 5 : 3), n = al() < 0.22 ? 2 + Math.floor(al() * 7) : 1;
    for (let k = 0, q = t; k < n; k++, q += entre(al, 0.006, 0.05)) { const f = hauteurEntre(al, braises ? 1300 : 800, 6500), g = Math.min(braises ? 0.2 : 0.5, (0.05 + fort) * entre(al, 0.4, 1) * (braises ? 0.6 : 0.9)); frapper(s, sr, q, f, entre(al, 0.0005, 0.0028), g, 0, 0.0001); if (fort > 0.4 && !k) frapper(s, sr, q, entre(al, 180, 420), 0.008, g * 0.5); }
  }
  for (let k = 0; k < (braises ? 4 : 3); k++) ajouter(s, modeler(filtrer(souffle(sr, 0.9, al), sr, 'bande', (u) => 3200 + 1500 * u, 1.4), sr, (t) => Math.min(1, t / 0.08) * Math.exp(-t / 0.2)), sr, al() * (d - 1.5), 0.045);
  return finir(s, sr, 0.7);
}
/** La neige ne fait presque pas de bruit : quelques cristaux, sur une toile ou une manche. */
export function neige(sr) { const al = hasard(47), s = vide(sr, 20); semer(s, sr, al, { n: 520, d: 19.8, f: [2400, 7500], tau: [0.0002, 0.0008], g: 0.5 }); semer(s, sr, al, { n: 90, d: 19.8, f: [260, 700], tau: [0.002, 0.005], g: 0.35 }); return finir(s, sr, 0.5); }
/** La mer : le bruit seul ; ce sont les vagues, dans `nappes.js`, qui lui donnent forme. */
export function ecume(sr) { const al = hasard(49), s = filtrer(souffle(sr, 16, al), sr, 'bas', 2600, 0.5), g = filtrer(souffle(sr, 16, al), sr, 'bas', 240, 0.6); for (let i = 0; i < s.length; i++) s[i] = s[i] * 0.5 + g[i] * 1.6; return finir(s, sr, 0.8); }

// ——— Les gens ———
/** Des dizaines de conversations à travers des ruelles ; aucune ne se comprend. */
export function murmure(sr) {
  const al = hasard(21), d = 26, s = vide(sr, d);
  for (let v = 0; v < 13; v++) { const f0 = v % 4 === 3 ? entre(al, 180, 230) : entre(al, 95, 150), g = Math.pow(al(), 1.6) * 0.9 + 0.12; for (let t = al() * 2; t < d - 2.7;) { const l = entre(al, 0.5, 2.4); ajouter(s, parler(sr, al, { f0: f0 * entre(al, 0.92, 1.12), d: l, debit: entre(al, 4.2, 6.2) }), sr, t, g * entre(al, 0.5, 1)); t += l + entre(al, 0.35, 3.2); } }
  return finir(filtrer(s, sr, 'bas', 2600, 0.6), sr, 0.8);
}
/** Un marchand appelle : une phrase chantonnée, toujours entendue de loin. */
export function appel(sr, v) { const al = hasard(v * 53 + 23), s = vide(sr, 3.4), f0 = entre(al, 150, 205), l = entre(al, 1, 1.6); ajouter(s, parler(sr, al, { f0, d: l, debit: 2.6, chant: 1, ouvert: true }), sr, 0.02); if (al() < 0.7) ajouter(s, parler(sr, al, { f0: f0 * 0.94, d: entre(al, 0.8, 1.3), debit: 3.2, chant: 1, ouvert: true }), sr, l + 0.3, 0.8); return finir(filtrer(s, sr, 'bas', 3400), sr, 0.7, 0.1); }
/** Un cri d'homme : « hé ! », bref et poussé. */
export function cri(sr, v) { const al = hasard(v * 59 + 27), s = vide(sr, 1.5), f0 = entre(al, 210, 290); for (let k = 0, t = 0.01; k < 1 + v % 3; k++) { const d = entre(al, 0.24, 0.45); ajouter(s, parler(sr, al, { f0: f0 * (1 - k * 0.05), d, debit: 3, chant: 1, ouvert: true }), sr, t); t += d + 0.07; } return finir(s, sr, 0.8, 0.06); }
/** La foule s'exclame : quinze gorges, pas une seule ensemble. */
export function foule(sr, v) { const al = hasard(v * 61 + 140), s = vide(sr, 2); for (let k = 0; k < 15; k++) ajouter(s, parler(sr, al, { f0: entre(al, 115, 260), d: entre(al, 0.5, 1.4), debit: entre(al, 2, 4), chant: 1, ouvert: true }), sr, al() * 0.45, entre(al, 0.3, 1)); return finir(filtrer(s, sr, 'bas', 3200), sr, 0.75, 0.3); }
/** La respiration d'Abd al-Rahman quand il court. */
export function haleine(sr, v) { const al = hasard(v * 67 + 33), entree = v % 2, d = entree ? entre(al, 0.2, 0.28) : entre(al, 0.24, 0.34), b = souffle(sr, d, al), s = vide(sr, d); for (const [f, q, g] of entree ? [[1500, 2, 0.8], [2900, 2.2, 0.7]] : [[620, 2, 1], [1350, 2.4, 0.7], [2500, 2, 0.3]]) ajouter(s, filtrer(b.slice(), sr, 'bande', f, q), sr, 0, g); return finir(modeler(s, sr, cloche(d, 1.1)), sr, 0.6, 0.02); }

// ——— Outils et objets ———
/** Marteau sur cuivre : une feuille, sans note juste, que l'enclume étouffe. */
export function marteau(sr, v) { const al = hasard(v * 71 + 3), s = vide(sr, 0.6), base = [612, 742, 688, 815][v % 4] * entre(al, 0.97, 1.03), p = entre(al, 0.6, 1.2); [[1, 1, 0.09], [1.83, 0.8, 0.12], [2.74, 0.7, 0.1], [3.91, 0.5, 0.07], [5.27, 0.35, 0.05], [6.6, 0.25, 0.035]].forEach(([k, g, tau]) => frapper(s, sr, 0.001, base * k * entre(al, 0.985, 1.015), tau * p, g * entre(al, 0.4, 1), 0, 0.0002)); ajouter(s, modeler(filtrer(souffle(sr, 0.03, al), sr, 'haut', 1500), sr, chute(0.0003, 0.003)), sr, 0, 0.8); return finir(s, sr, 0.7, 0.08); }
/** Poterie posée, panier traîné, planche qu'on rabat : la vie d'une boutique. */
export function boutique(sr, v) {
  const al = hasard(v * 73 + 9), s = vide(sr, 0.9), genre = v % 4;
  if (genre === 0) for (const [f, tau] of [[430, 0.05], [890, 0.035], [1540, 0.02]]) for (const t of [0.01, 0.16]) frapper(s, sr, t, f * entre(al, 0.97, 1.03), tau, t < 0.1 ? 1 : 0.4);
  else if (genre === 1) { ajouter(s, modeler(filtrer(souffle(sr, 0.6, al), sr, 'bande', 1600, 0.8), sr, cloche(0.55, 1.2)), sr, 0, 0.5); semer(s, sr, al, { n: 70, d: 0.55, f: [900, 4200], tau: [0.0005, 0.002], g: 0.7 }); } else if (genre === 2) { const k = entre(al, 0.8, 1.25), e = entre(al, 0.07, 0.13); for (const t of [0.005, e]) for (const [f, tau] of [[165, 0.05], [340, 0.03], [720, 0.012]]) frapper(s, sr, t, f * k, tau, t < 0.05 ? 1 : 0.35); }
  else ajouter(s, etoffe(sr, v, { ample: true }), sr, 0, 1);
  return finir(s, sr, 0.6, 0.08);
}
export function balai(sr, v) { const al = hasard(v * 79 + 1), s = vide(sr, 0.6); ajouter(s, modeler(filtrer(souffle(sr, 0.5, al), sr, 'bande', (u) => 2600 + 1600 * u, 0.7), sr, cloche(0.46, 1.3)), sr, 0, 0.7); semer(s, sr, al, { n: 90, d: 0.45, f: [2000, 7000], tau: [0.0003, 0.001], g: 0.3 }); return finir(s, sr, 0.5, 0.05); }
export function prendre(sr, v) { const s = vide(sr, 0.4); ajouter(s, etoffe(sr, v + 20, {}), sr, 0, 0.8); frapper(s, sr, 0.09, 260, 0.012, 0.5, 0.2, 0.002); return finir(s, sr, 0.6, 0.05); }
/** Tambours d'une armée, très loin : on les sent dans le sol. Jamais deux fois la même suite. */
export function tambours(sr, v) { const al = hasard(v * 83 + 120), s = vide(sr, 4.4); for (const [t, g] of [[0, 1], [0.95, 0.65], [1.45, 0.5], [1.95, 1], [2.9, 0.75]]) for (let k = 0; k < 7; k++) { const q = t + 0.02 + al() * 0.06; frapper(s, sr, q, entre(al, 44, 58), 0.2, g * entre(al, 0.3, 0.7), 0.5, 0.006); frapper(s, sr, q, entre(al, 78, 96), 0.09, g * 0.3, 0.3, 0.005); } const r = filtrer(souffle(sr, 4.4, al), sr, 'bas', 90); for (let i = 0; i < s.length; i++) s[i] += r[i] * 0.12 * Math.sin(Math.PI * i / s.length); return finir(s, sr, 0.85, 0.5); }

// ——— Carnet et interface ———
export function plume(sr, v) { const al = hasard(v * 89 + 90), s = vide(sr, 0.8); for (let t = 0.01; t < 0.66;) { const d = entre(al, 0.05, 0.14); ajouter(s, modeler(filtrer(souffle(sr, d, al), sr, 'bande', entre(al, 2600, 4200), 1.1), sr, (u) => Math.sin(Math.PI * u / d) * (0.6 + 0.4 * Math.sin(u * 900))), sr, t, entre(al, 0.5, 1)); t += d + al() * 0.05; } return finir(s, sr, 0.5); }
export function page(sr, v) { const al = hasard(v * 97 + 95), s = vide(sr, 0.6); ajouter(s, modeler(filtrer(souffle(sr, 0.55, al), sr, 'bande', (u) => 1500 + 2600 * u, 0.7), sr, cloche(0.5, 0.8)), sr, 0, 0.6); semer(s, sr, al, { n: 34, t: 0.05, d: 0.4, f: [1500, 6000], tau: [0.0005, 0.0015], g: 0.4 }); return finir(s, sr, 0.5, 0.08); }
/** Deux doigts sur du bois : tout ce qu'il faut à un menu. */
export function toucher(sr, v, { grave = false }) { const al = hasard(v + 7), s = vide(sr, 0.2), f = grave ? 210 : 330; frapper(s, sr, 0.002, f, 0.016, 1); frapper(s, sr, 0.002, f * 2.7, 0.007, 0.5); ajouter(s, modeler(filtrer(souffle(sr, 0.03, al), sr, 'bande', 1800, 0.8), sr, chute(0.0005, 0.004)), sr, 0.001, 0.4); return finir(s, sr, 0.6, 0.03); }
/** Une corde étouffée, pour ce qui mérite à peine d'être souligné. */
export const corde = (sr, v, { hz = 294 }) => finir(rendreOud(sr, [{ t: 0.004, d: 0.1, hz, v: 0.6, x: true }], { graine: 3 + v }).slice(0, Math.floor(sr * 0.4)), sr, 0.45, 0.1);
/** L'appel de Barq : deux notes entre les dents. */
export function sifflet(sr) { const al = hasard(81), d = 0.95, s = vide(sr, d); let ph = 0; for (let i = 0; i < s.length; i++) { const t = i / sr, f = t < 0.32 ? 1350 + 2340 * t : t < 0.42 ? 2100 : 2100 - 520 * Math.min(1, (t - 0.42) / 0.12) + 380 * Math.max(0, (t - 0.6) / 0.35); ph += TAU * f / sr; s[i] = (Math.sin(ph) + 0.09 * (al() * 2 - 1)) * Math.min(1, t / 0.03) * (t > 0.36 && t < 0.42 ? 0.15 : 1) * Math.min(1, (d - t) / 0.12); } return finir(s, sr, 0.5); }
