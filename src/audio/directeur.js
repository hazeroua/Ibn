/**
 * Le directeur musical du monde ouvert. Son premier métier : se taire.
 *
 * - Un seul musicien à la fois ; il joue trois ou quatre phrases, puis se repose plusieurs minutes.
 * - Un moment fort (un sommet, l'oasis au couchant) peut appeler une phrase, au plus une toutes les dix minutes, une seule fois par lieu.
 * - `vitalite` (0..1) : une ville prospère joue, une ville qui a peur joue peu, une ville frappée se tait.
 * - Devant la Zitouna, aucune musique.
 */
import { MOMENTS, MUSICIENS } from './phrases.js';

/** Qui, où, à quelle portée, à quelles heures. `vie` : santé minimale de la ville. */
const GENS = [
  { nom: 'funduq', ancre: 'funduq', repli: { x: 68, y: 12, z: 16 }, portee: 44, reference: 6, heures: [10, 22], vie: 0.35 },
  { nom: 'fenetre', ancre: 'rue_maison', repli: { x: 45, y: 16, z: 46 }, portee: 34, reference: 5, heures: [19, 23.5], vie: 0.45 },
  { nom: 'berger', ancre: 'berger', repli: { x: -285, z: 262 }, portee: 130, reference: 12, heures: [6.5, 18.5] },
  { nom: 'veillee', ancre: 'chef_nomades', repli: { x: 640, z: 934 }, portee: 150, reference: 12, heures: [18.2, 1] },
];
const ZITOUNA = { x: 33, z: -4, r: 32 }, ECART = 600;
const alheure = ([a, b], h) => (a < b ? h >= a && h < b : h >= a || h < b);

/** @param {object} ctx contexte du jeu @param {object} moteur { ambiant(phrase, noeud?), musicien(o) } */
export function creerDirecteur(ctx, moteur) {
  const ancre = (n) => ctx.ANCRES?.[n] ?? ctx.ANCRES_LIEUX?.[n] ?? null, dits = new Set(ctx.sauvegarde?.lire?.('moments_musicaux') || []), gens = [];
  let vitalite = 0.8, depuis = 240, calme = 0, occupe = 0, qui = null, chance = Math.random;
  for (const P of GENS) { const p = { ...(ancre(P.ancre) ?? P.repli) }; p.y ??= ctx.terrain?.hauteur?.(p.x, p.z) ?? 0; gens.push({ P, p, s: moteur.musicien(P), reste: 20 + chance() * 160, phrases: 0, attente: 0, der: -1, d: 1e9 }); }

  return {
    gens, dits, set vitalite(v) { vitalite = Math.max(0, Math.min(1, v)); }, get vitalite() { return vitalite; }, get joue() { return occupe > 0; },
    /** Dix fois par seconde. `muet` : le récit, un morceau ou une parole occupe l'oreille. */
    maj(dt, { x, y, z, dx, dz, heure, allure, muet, mur }) {
      depuis += dt; occupe = Math.max(0, occupe - dt); const recueil = Math.hypot(x - ZITOUNA.x, z - ZITOUNA.z) < ZITOUNA.r;
      for (const g of gens) {
        const { P, p, s } = g, ex = p.x - x, ez = p.z - z, d = g.d = Math.hypot(ex, (p.y + 1.2) - y, ez), pres = d < P.portee;
        g.reste -= dt * (pres || qui === g ? 1 : 0.5); s.placer(muet || recueil ? 0 : pres ? Math.min(1, (P.portee - d) / (P.portee * 0.3)) * 0.8 / (1 + Math.pow(d / P.reference, 1.3)) : 0, Math.max(-0.8, Math.min(0.8, (ez * dx - ex * dz) / Math.max(1, d))), d, pres && mur ? mur(p, d) : false);
        const present = alheure(P.heures, heure) && (P.vie === undefined || vitalite >= P.vie);
        if (qui === g) {
          if (!present || !pres || recueil || (!g.phrases && g.attente <= 0)) { qui = null; g.reste = (260 + chance() * 300) * (P.vie === undefined ? 1 : 1.9 - 1.1 * vitalite); continue; }
          if ((g.attente -= dt) > 0 || muet || g.phrases < 1) continue;
          const T = MUSICIENS[P.nom]; let k = Math.floor(chance() * T.phrases.length); if (k === g.der) k = (k + 1) % T.phrases.length; g.der = k; g.phrases--;
          const l = s.dire({ ...T, texte: T.phrases[k] }); occupe = l + 1; g.attente = l + T.pause[0] + chance() * (T.pause[1] - T.pause[0]);
        } else if (!qui && !occupe && pres && present && g.reste < 0 && !muet && !recueil) { qui = g; g.phrases = 3 + Math.floor(chance() * 2); g.attente = 0.5; }
      }
      // Un moment fort : on s'est arrêté, on regarde
      calme = allure < 1 && !muet ? calme + dt : 0; if (depuis < ECART || calme < 3 || qui || occupe) return;
      for (const n in MOMENTS) { const M = MOMENTS[n]; if (dits.has(n) || Math.hypot(x - M.x, z - M.z) > M.rayon || (M.heures && !alheure(M.heures, heure))) continue; dits.add(n); ctx.sauvegarde?.ecrire?.('moments_musicaux', [...dits]); depuis = 0; occupe = moteur.ambiant(M) + 1; return; }
    },
  };
}
