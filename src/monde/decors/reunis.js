/**
 * Les scènes d'un quartier, réunies par matière (lots.js). Même écriture que pose.js, mêmes solides ; tout est fabriqué au chargement.
 * Forme simple dès quinze mètres, plus de petits objets après quarante, plus rien au-delà de `portee`. Une image sur quatre, on regarde
 * seulement si une scène a changé de rang.
 */
import * as THREE from 'three';
import { Etabli } from './etabli.js';
import { Traces } from './traces.js';
import { matiereTrace } from './matiere.js';
import { garnir, solidifier, tracer } from './pose.js';
import { MENU, SIMPLE, creerLot, creerLots, separer, solidesOublies } from './lots.js';

export function creerDecorsReunis(scenes, { nom = 'décors', sol, collisions = null, graine = 1, portee = 60, relief = 0 } = {}) {
  const groupe = new THREE.Group(), L = creerLots(nom, -50, true), voiles = creerLot(nom + ', traces', matiereTrace(), { ordre: 6 }); groupe.name = nom; let assis = false, tour = 0;
  const lots = scenes.map((S, i) => { let r = 1; for (const [, x, z] of S.objets) r = Math.max(r, Math.hypot(x, z) + 0.6); solidifier({ ...S, solides: [...(S.solides ?? []), ...solidesOublies(S)] }, sol, collisions); return { S, i, r, x: S.x, z: S.z, y: sol(S.x, S.z), pieces: [], boite: new THREE.Box3(), montre: -1, menus: false, cache: false }; });
  /** pres, loin : à quel rang la pièce se montre ; menu : elle s'efface la première. */
  function piece(l, objets, finesse, lot, pres, loin, menu) {
    if (!objets.length) return; const A = garnir(new Etabli({ finesse }), { ...l.S, objets }, sol, graine + l.i);
    for (const [e, ou] of [[A, lot], [A.plantes, L.plantes]]) { if (!e?.i.length) continue; const g = e.geometrie(); g.computeBoundingBox(); l.boite.union(g.boundingBox); l.pieces.push({ lot: ou, i: ou.place(ou.forme(g)), pres, loin, menu }); }
  }
  return {
    groupe, lots, objets: scenes.reduce((n, S) => n + S.objets.length, 0),
    /** Fabrique tout, quand le sol a son vrai relief. */
    asseoir() {
      if (assis) return; assis = true;
      for (const l of lots) {
        const [grands, petits] = separer(l.S.objets); l.y = sol(l.x, l.z); piece(l, grands, 1, l.S.ombre === false ? L.fixe : L.ombre, true, false, false); piece(l, grands, 2, l.S.ombre === false ? L.fixe : L.ombre, false, true, false); piece(l, petits, 1, L.fixe, true, false, true); piece(l, petits, 2, L.fixe, false, true, true);
        if (l.S.traces) { const T = new Traces((x, z) => sol(x, z) + relief, graine + l.i); tracer(T, l.S); if (T.n) l.pieces.push({ lot: voiles, i: voiles.place(voiles.forme(T.maille().geometry)), pres: true, loin: false, menu: false }); }
      }
      for (const k of [L.ombre, L.fixe, L.plantes, voiles]) k.finir(groupe);
    },
    maj(oeil, tout = false) {
      if (!tout && (tour = (tour + 1) % 4)) return;
      for (let i = 0; i < lots.length; i++) {
        const l = lots[i], dx = l.x - oeil.x, dy = l.y + 1 - oeil.y, dz = l.z - oeil.z, d = Math.max(0, Math.sqrt(dx * dx + dy * dy + dz * dz) - l.r * 0.5), k = l.montre === 1 ? 1.1 : 1, q = l.montre > 0 ? 1.1 : 1;
        let n = d < SIMPLE * k ? 1 : d < portee * (l.S.portee ?? 1) * q ? 2 : 0; if (l.cache && n === 2) n = 0; const menus = d < MENU; if (n === l.montre && menus === l.menus) continue; l.montre = n; l.menus = menus;
        for (let j = 0; j < l.pieces.length; j++) { const p = l.pieces[j]; p.lot.montrer(p.i, (n === 1 ? p.pres : n === 2 && p.loin) && (menus || !p.menu)); }
      }
    },
  };
}
