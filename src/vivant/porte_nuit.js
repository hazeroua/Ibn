/**
 * La nuit, à la porte de la ville : un veilleur, son feu de briques, sa lampe, un passant qui n'a pas sommeil. [P]
 * Un seul poste, celui de la porte la plus proche du joueur ; il ne change de porte que loin de ses yeux.
 */
import * as THREE from 'three';
import { fabriquerDecor } from '../personnages/ville/accessoires_scenes.js';
import { PORTES } from '../monde/batiments/plan.js';
import { creerLueur } from './lueur.js';

const SOL = 12, PI = Math.PI;
/** Repère de la porte : u en travers du passage, v vers la campagne. Le vantail qui se ferme est du côté u < 0 : le feu l'éclaire. */
const FEU = [-1.75, -2.7], LAMPE = [2.15, -2.9];

export function creerPorteDeNuit(ctx, { endroits, figurants, traces }) {
  const lieux = Object.values(PORTES).map((P) => ({ x: P.x, y: SOL, z: P.z, a: P.angle })), p = { x: 0, z: 0 };
  const groupe = fabriquerDecor([['brique', FEU[0], FEU[1], { n: 12, tas: false }], ['brique', FEU[0] + 0.05, FEU[1], { n: 7 }], ['charbon', FEU[0], FEU[1], { k: 0.26, y: 0.08 }], ['buches', FEU[0] - 0.5, FEU[1] + 0.85, { n: 6, l: 0.45, a: 0 }], ['tabouret', FEU[0] - 0.45, FEU[1] - 1.45, { a: 0.3 }], ['cruche_haute', FEU[0] - 0.6, FEU[1] + 1.5, {}], ['caisse', LAMPE[0], LAMPE[1], { t: 0.8 }]], { x: 0, y: SOL, z: 0 });
  const ami = fabriquerDecor([['tabouret', FEU[0] + 0.95, FEU[1] - 0.9, { a: 1.2 }], ['gobelets', FEU[0] + 0.45, FEU[1] - 0.75, {}]], { x: 0, y: SOL, z: 0 });
  groupe.name = 'poste_du_veilleur'; ami.name = 'second tabouret'; for (const o of [groupe, ami]) { o.visible = o.castShadow = false; ctx.scene.add(o); }
  // Trois feux par porte : la flamme et son sol, la lueur sur le mur, la lampe d'en face
  const jeux = lieux.map((L) => { const l = (u, y, v, taille, mur) => { endroits.vers(L, u, v, p); return traces.lampe({ x: p.x, y: SOL + y, z: p.z, taille, mur }); }; return [l(FEU[0], 0.26, FEU[1], 2.7), l(-2.42, 1.0, FEU[1] + 0.3, 1.7, L.a + PI / 2), l(LAMPE[0], 0.42, LAMPE[1], 1.5)]; });
  const lueurs = lieux.map((L) => { const f = (u, y, v, force) => { endroits.vers(L, u, v, p); return { x: p.x, y: SOL + y, z: p.z, force }; }; return creerLueur(ctx, [f(FEU[0], 0.95, FEU[1], 9), f(LAMPE[0] - 0.2, 0.9, LAMPE[1], 2.6)]); });
  let ici = -1, veilleur = null, passant = null, tic = 0, plein = 1; const feu = { x: 0, z: 0 };
  const eteindre = () => { if (ici >= 0) for (const l of jeux[ici]) if (l) traces.allumer(l, 0); groupe.visible = ami.visible = false; if (veilleur) figurants.rendre(veilleur); if (passant) figurants.rendre(passant); veilleur = passant = null; ici = -1; };
  const placer = (u, v, a, o) => { endroits.vers(lieux[ici], u, v, p); return figurants.prendre({ x: p.x, z: p.z, angle: lieux[ici].a + a, ...o }, false); };
  return {
    feu, groupe, ami, get actif() { return ici >= 0 && groupe.visible; }, get veilleur() { return veilleur; }, ami_: false,
    attiser() { plein = 1.7; },
    maj(dt) {
      if (ici >= 0) lueurs[ici].maj();
      if ((tic -= dt) > 0) return; tic = 0.5; plein += (1 - plein) * 0.01;
      const H = ctx.temps.heure, nuit = H > 18.7 || H < 5.1, c = ctx.camera.position; let m = 0, dm = 1e9; for (let i = 0; i < lieux.length; i++) { const d = Math.hypot(lieux[i].x - c.x, lieux[i].z - c.z); if (d < dm) { dm = d; m = i; } }
      if (!nuit || dm > 85) { if (ici >= 0 && (dm > 85 || !endroits.vu({ ...lieux[ici] }, 4, 1) || (H > 5.6 && H < 18))) eteindre(); return; }
      if (ici !== m) { eteindre(); ici = m; const L = lieux[m]; for (const o of [groupe, ami]) { o.position.set(L.x, SOL, L.z); o.rotation.y = L.a; } groupe.visible = true; endroits.vers(L, FEU[0], FEU[1], p); feu.x = p.x; feu.z = p.z; }
      ami.visible = this.ami_; const sec = 1 - 0.5 * ctx.meteo.pluie; const J = jeux[ici]; if (J[0]) traces.allumer(J[0], 1.15 * plein * sec); if (J[1]) traces.allumer(J[1], 0.8 * plein * sec); if (J[2]) traces.allumer(J[2], 0.9);
      const prie = !!ctx.priere?.enCours; if (veilleur && !figurants.pris.has(veilleur.g)) veilleur = null; if (passant && !figurants.pris.has(passant.g)) passant = null; if (prie) return;
      if (!veilleur) veilleur = placer(FEU[0] - 0.42, FEU[1] - 0.75, 0.75, { tenue: 'porteur', gestes: ['reflechir', 'montrer', 'parler', null], rythme: 5 });
      const tard = H > 18.9 && H < 23.4; if (passant && !tard) { figurants.rendre(passant); passant = null; } if (!passant && tard) passant = placer(FEU[0] + 1.05, FEU[1] + 0.35, -1.9, { tenue: 'marchand', gestes: ['parler', 'rire', 'reflechir', 'parler'], rythme: 4 });
    },
  };
}
