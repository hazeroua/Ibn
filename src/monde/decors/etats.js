/**
 * Des décors qui changent d'état : une bâche repliée ou tendue, un étal plein, à moitié vide ou vide, un mur qu'on répare.
 *
 *   const E = creerEtats(ctx, { sol });
 *   const id = E.poser({ id: 'galettes', x, z, a, portee?: 90, etats: { plein: [objets], moitie: [...], vide: [...] }, regle?: (ctx) => nom, solides?, traces? });
 *   E.poser({ id, x, z, a, modele: 'etal' | 'bache' | 'volets' | 'porte' | 'charge' | 'mur', options? })   états tout prêts : voir MODELES
 *   E.mettre('galettes', 'vide')      impose un état ; null : la règle reprend la main
 *   E.etat('galettes')                l'état montré · E.liste() : tous les noms et leurs états
 *   E.maj(oeil, dt)
 *
 * `objets` s'écrit comme dans une scène (pose.js). Rien ne change sous les yeux du joueur : l'échange attend qu'il regarde
 * ailleurs ou qu'il soit loin. Chaque état n'est fabriqué que lorsqu'on en a besoin, un par image au plus.
 */
import * as THREE from 'three';
import { Etabli } from './etabli.js';
import { Traces } from './traces.js';
import { garnir, tracer } from './pose.js';

/** L'état d'un étal selon l'heure : plein le matin, entamé l'après-midi, vide le soir. `decale` : chacun vend à sa vitesse. */
export const selonHeure = (decale = 0) => (ctx) => { const h = ctx.temps.heure + decale; return h < 5.6 || h > 18.8 ? 'vide' : h < 11 ? 'plein' : h < 16.6 ? 'moitie' : 'vide'; };
/** L'état d'une bâche : pliée la nuit, relevée par grand vent ou à la fraîche, tendue dès que le soleil tape ou qu'il pleut. */
export const selonCiel = () => (ctx) => { const h = ctx.temps.heure, M = ctx.meteo; if (h < 5.8 || h > 19.6) return 'pliee'; if (M && M.pluie > 0.1) return 'tendue'; if (M && M.vent > 1.9) return 'pliee'; return h < 7.4 || h > 18.2 ? 'relevee' : 'tendue'; };

const un = (nom, o, options) => [[nom, 0, 0, { a: 0, ...o, ...options }]];
/** États tout prêts. mur : 0 intact, puis trois stades ; sa face regarde vers +z. */
export const MODELES = {
  etal: (o) => ({ etats: { plein: un('etal_reste', { reste: 1 }, o), moitie: un('etal_reste', { reste: 0.5 }, o), vide: un('etal_reste', { reste: 0 }, o) }, regle: selonHeure() }),
  bache: (o) => ({ etats: { tendue: un('toile_etal', { etat: 'tendue' }, o), relevee: un('toile_etal', { etat: 'relevee' }, o), pliee: un('toile_etal', { etat: 'pliee' }, o) }, regle: selonCiel() }),
  volets: (o) => ({ etats: { ouverts: un('volets', { ouvert: 1 }, o), entrouverts: un('volets', { ouvert: 0.4 }, o), fermes: un('volets', { ouvert: 0 }, o) }, regle: (c) => (c.temps.heure < 6 || c.temps.heure > 18.8 || c.meteo?.vent > 1.9 ? 'fermes' : c.meteo?.pluie > 0.1 ? 'entrouverts' : 'ouverts') }),
  porte: (o) => ({ etats: { ouverte: un('volets', { ouvert: 1 }, { l: 1.1, h: 1.95, y: 0.04, ...o }), fermee: un('volets', { ouvert: 0 }, { l: 1.1, h: 1.95, y: 0.04, ...o }) }, regle: (c) => (c.temps.heure < 6 || c.temps.heure > 20 ? 'fermee' : 'ouverte') }),
  charge: (o) => ({ etats: { rien: [], versee: un('charge_versee', {}, o) } }),
  mur: (o) => ({ etats: { intact: [], ouvert: un('plaie_mur', { stade: 1 }, o), rebouche: un('plaie_mur', { stade: 2 }, o), enduit: un('plaie_mur', { stade: 3 }, o) } }),
};

export function creerEtats(ctx, { sol, graine = 505, relief = 0.012 } = {}) {
  const groupe = new THREE.Group(), L = new Map(), avant = new THREE.Vector3(); groupe.name = 'décors à états'; let tic = 0;
  function fabriquer(e, nom) {
    if (e.formes[nom]) return e.formes[nom]; const S = { nom: e.id + ' : ' + nom, x: e.x, z: e.z, a: e.a ?? 0, sale: e.sale ?? [0.25, 0, 0], objets: e.etats[nom], traces: e.traces?.[nom] ?? [] };
    const g = new THREE.Group(), T = new Traces((x, z) => sol(x, z) + relief, graine); g.add(garnir(new Etabli({ finesse: 1 }), S, sol, graine + e.n).maille({ ombre: true, nom: S.nom })); tracer(T, S); if (T.n) g.add(T.maille()); g.visible = false; groupe.add(g); return (e.formes[nom] = g);
  }
  /** Le joueur peut-il voir ce point ? Large : dans le doute, oui. */
  const vu = (e, oeil, d) => { if (d > e.portee) return false; if (d < 5 || !ctx.camera) return true; return ((e.x - oeil.x) * avant.x + (e.z - oeil.z) * avant.z) / (d * (Math.hypot(avant.x, avant.z) || 1)) > 0.42; };
  const api = {
    groupe,
    poser(o) {
      const e = { portee: 95, n: L.size, formes: {}, montre: null, impose: null, solides: [], ...(o.modele ? MODELES[o.modele](o.options ?? {}) : null), ...o }; e.y = sol(e.x, e.z); L.set(e.id, e);
      const c = Math.cos(e.a ?? 0), s = Math.sin(e.a ?? 0); for (const [x, z, dx, dz, h] of o.solides ?? []) ctx.collisions?.ajouterBoite({ x: e.x + x * c + z * s, y: e.y, z: e.z - x * s + z * c, lx: dx * 2, ly: h, lz: dz * 2, rotY: e.a ?? 0 }); return e.id;
    },
    retirer(id) { const e = L.get(id); if (!e) return; for (const g of Object.values(e.formes)) { g.traverse((q) => q.geometry?.dispose()); g.removeFromParent(); } L.delete(id); },
    mettre(id, nom) { const e = L.get(id); if (!e || (nom && !e.etats[nom])) return false; e.impose = nom ?? null; return true; },
    etat: (id) => L.get(id)?.montre ?? null,
    liste: () => [...L.values()].map((e) => ({ id: e.id, x: e.x, z: e.z, etats: Object.keys(e.etats), etat: e.montre, impose: e.impose })),
    maj(oeil, dt = 0, tout = false) {
      if (!tout && (tic -= dt) > 0) return; tic = 0.4; ctx.camera?.getWorldDirection(avant); let bati = tout ? 1e9 : 1;
      for (const e of L.values()) {
        const d = Math.hypot(oeil.x - e.x, oeil.z - e.z), visible = d < e.portee; const veut = e.impose ?? e.regle?.(ctx) ?? Object.keys(e.etats)[0];
        if (veut !== e.montre && e.etats[veut] && visible && (e.montre === null || tout || !vu(e, oeil, d))) { if (!e.formes[veut] && bati-- <= 0) continue; const f = fabriquer(e, veut); if (e.montre) e.formes[e.montre].visible = false; e.montre = veut; f.visible = true; }
        else if (veut !== e.montre && !visible && e.montre) { e.formes[e.montre].visible = false; e.montre = null; } // loin : il réapparaîtra dans son nouvel état
        if (e.montre) { const f = e.formes[e.montre]; if (f.visible !== visible) f.visible = visible; }
      }
    },
  };
  return api;
}
