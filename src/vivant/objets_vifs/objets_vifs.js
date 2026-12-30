/**
 * Le décor répond. Sans aucune touche : ce que l'on frôle bascule, roule, se balance, se brise au galop. Avec E : la main (mains.js).
 *   solveur.js chutes et chocs · formes.js, reserve.js ce qu'on voit · choses.js ce qui leur arrive · pendus.js cordes et étoffes
 *   eau.js, paille.js · appareils.js portes, coffres, feux, puits · sieges.js · suites.js marchands et lendemain · lieux.js où est quoi
 * Rien ici n'est un mur pour le joueur : un objet cède toujours. Rien ne réagit pendant la prière, sauf ce qui est déjà en l'air.
 */
import { creerReserve } from './reserve.js';
import { creerChoses } from './choses.js';
import { creerEau } from './eau.js';
import { creerPaille } from './paille.js';
import { creerPendus } from './pendus.js';
import { creerAppareils } from './appareils.js';
import { creerSieges } from './sieges.js';
import { creerSuites } from './suites.js';
import { creerMains } from './mains.js';
import { APPAREILS, COINS, EAUX, PORTANTS, PUITS } from './lieux.js';

const SOL = 12, HAUTEURS = { aulx: 0.8, piments: 0.78, lanterne: 0.62, calebasse: 0.74 }, RAYONS = { aulx: 0.07, piments: 0.07, lanterne: 0.11, calebasse: 0.1 };

export function creerObjetsVifs(ctx, { endroits, traces }) {
  const reserve = creerReserve(ctx), eau = creerEau(ctx, traces), choses = creerChoses(ctx, reserve, { zonesEau: EAUX, eau }), suites = creerSuites(ctx, choses), J = ctx.joueur, S = choses.S, manques = [];
  const appareils = creerAppareils(ctx, reserve, { traces, eau, dire: suites.dire }), R = ctx.pnj.foule.vie.rues;
  const local = (l, u, v) => ({ x: l.x + u * Math.cos(l.a) + v * Math.sin(l.a), z: l.z - u * Math.sin(l.a) + v * Math.cos(l.a) });

  /** Une place libre, hors du chemin des passants quand c'est possible. */
  function place(nom, x, z, rayon, l, p, a) { const e = endroits.place(x, z, rayon, l, p, a); if (!e) manques.push(nom); return e; }
  const garnir = (nom, l, sol, liste) => liste.forEach(([forme, u, v, cap, couche], i) => { const q = local(l, u, v); suites.ajouter({ cle: `${nom}.${i}`, nom: forme, x: q.x, y: sol(q.x, q.z), z: q.z, cap: cap + l.a, couche: !!couche }); });
  /** Hauteur vraie du dallage : la cour est un peu plus haute que la rue. */
  const dalle = (x, z) => { const h = ctx.collisions.sol(x, SOL + 0.2, z, 0.2); return Math.abs(h - SOL) < 0.25 ? h : SOL; };
  /** Au souk : au pied d'un pilier, entre deux boutiques (un tous les 4 m) ; l'allée reste libre. */
  function pied(c) {
    const s = c.x < 30 ? 1 : -1; let m = null, x = 0, d = 60; // le pilier voulu, sinon le plus proche qui soit libre
    for (const w of [2.4, 2.05]) for (let z = 28; z < 88; z += 4) for (const g of [0, 0.7, -0.7]) { const X = 30 - w * s, Z = z + g, e = Math.abs(Z - c.z) + (w < 2.4 ? 6 : 0); if (e >= d || endroits.pris.some((q) => Math.hypot(q.x - X, q.z - Z) < q.r + c.l / 2)) continue; let ok = true; for (let u = -1; ok && u < 2; u++) ok = ctx.collisions.libre(X, SOL + 0.06, Z + u * c.l * 0.4, 0.2, 1.2); if (ok) { d = e; m = Z; x = X; } }
    if (m === null) return null; const l = { x, y: SOL, z: m, a: s * Math.PI / 2, r: c.l / 2 }; endroits.pris.push(l); return l;
  }
  for (const c of COINS) { const l = c.pied ? pied(c) : place(c.nom, c.x, c.z, c.rayon, c.l, c.p, c.a); if (!l && c.pied) manques.push(c.nom); if (l) garnir(c.nom, l, dalle, c.choses); }
  for (const [f, x, z, rayon, l, p, genre, o] of APPAREILS) {
    const e = genre === 'mur' ? endroits.mur(x, z, rayon, l, p) : genre === 'place' ? place(f, x, z, rayon, l, p, 0) : genre === 'pied' ? pied({ x, z, l }) : genre === 'porte' ? seuil(x, z) : { x, z, a: 0 }; if (!e) { if (genre !== 'place') manques.push(f); continue; } if (genre === 'place') e.y = dalle(e.x, e.z); appareils[f](e, o);
  }
  /** Une porte de maison, une vraie, et qui ne sert pas deux fois. */
  function seuil(x, z) {
    let m = null, d = 900; for (const h of ctx.tunis?.maisons ?? []) { if (!h.pris?.length || h.frappe) continue; const u = (h.pris[0][0] + h.pris[0][1]) / 2, c = Math.cos(h.a), s = Math.sin(h.a), px = h.x + u * c + (h.p / 2) * s, pz = h.z - u * s + (h.p / 2) * c, q = (px - x) ** 2 + (pz - z) ** 2; if (q < d && ctx.collisions.libre(px + s * 0.6, SOL + 0.1, pz + c * 0.6, 0.3, 1.6)) { d = q; m = { x: px, z: pz, a: h.a, h }; } }
    if (m) m.h.frappe = true; return m;
  }
  // Les portants : un drap que l'on traverse, ou ce qui pend et cogne doucement
  const pendus = [], draps = [];
  for (const o of PORTANTS) {
    const l = place('portant', o.x, o.z, o.rayon, 2.2, 0.7, o.a); if (!l) continue; reserve.poser(reserve.piece('portant'), l.x, SOL, l.z, l.a); for (const s of [-1, 1]) { const q = local(l, s * 0.95, 0); ctx.collisions.ajouterCylindre({ x: q.x, y: SOL, z: q.z, r: 0.04, h: 2.1, marchable: false }); }
    if (o.drap) draps.push({ x: l.x, y: SOL + 1.99, z: l.z, a: l.a, l: 1.6, h: 1.35, ...o.drap }); else o.pend.forEach((f, i) => { const q = local(l, ((i + 0.5) / o.pend.length - 0.5) * 1.75, 0); pendus.push({ forme: f, x: q.x, y: SOL + 1.99, z: q.z, l: HAUTEURS[f], r: RAYONS[f] }); });
  }
  const cordes = creerPendus(ctx, reserve, pendus, draps); for (const E of cordes.etoffes) appareils.etoffe(E, cordes);

  // Le Vieux Puits, hors de la ville : le sol y suit le terrain
  const L = ctx.terrain.LIEUX?.puits; if (L) {
    const c = { x: L.x, z: L.z + 7, a: 0 }, sol = (x, z) => ctx.collisions.sol(x, ctx.terrain.hauteur(x, z) + 0.5, z, 0.2); for (const q of PUITS) garnir(q.nom, { x: c.x + q.x, z: c.z + q.z, a: q.a }, sol, q.choses);
    appareils.puits(c, { r: 1.85, y: sol(c.x + 2.4, c.z), seau(x, y, z) { let n = 0; for (const o of choses.liste) if (o.puise) { if (++n > 2) { o.perime = true; } } const o = choses.creer('seau', x, sol(x, z) + 0.03, z, 0); if (o) { o.puise = true; S.reveiller(o.i); } } });
  }
  // Les bêtes qui se laissent faire
  const vie = ctx.pnj.foule.vie, jour = () => ctx.temps.heure > 6 && ctx.temps.heure < 18.6; for (const [x, z, son, la] of [[20.6, -16.4, 'ane', jour], [65, 22.5, 'ane', () => true], [-49.4, 277.6, 'ane', () => true], [14.6, 176.4, 'ane', () => true], [-47.9, 13.3, null, () => true]]) appareils.bete({ x, z, a: 0 }, { la, son, dit: son ?? 'chat' });
  for (const s of vie.scenes?.scenes ?? []) for (const c of s.choses ?? []) if (c.bete && /ane|chat/.test(c.nom)) { const a = appareils.bete({ x: c.x, z: c.z, a: 0 }, { la: () => c.m.visible, son: /ane/.test(c.nom) ? 'ane' : null, dit: /ane/.test(c.nom) ? 'ane' : 'chat' }); Object.defineProperties(a, { x: { get: () => c.m.position.x }, z: { get: () => c.m.position.z } }); }

  const mains = creerMains(ctx, choses, reserve, appareils), sieges = creerSieges(ctx, choses), paille = creerPaille(ctx); suites.brancher(mains);
  /** Ce que fait le corps du joueur, et celui de son cheval : trois disques l'un derrière l'autre. */
  const corps = { x: 0, y: 0, z: 0 }; let px = J.position.x, pz = J.position.z, vx = 0, vz = 0, bruit = 0, ronds = 0, etait = false, montait = false;
  function frotter(monte, v, dt) {
    const p = J.position, long = Math.min(4, v * dt), pas = Math.max(1, Math.ceil(long / 0.22)), ux = v > 0.1 ? vx / v : 0, uz = v > 0.1 ? vz / v : 0, r = monte ? 0.42 : 0.3, niveau = monte ? 0.6 : v > 3.5 ? 0.42 : 0.27, sa = Math.sin(J.angle), ca = Math.cos(J.angle), allure = monte ? v : Math.min(v, Math.hypot(J.vitesse.x, J.vitesse.z)), brise = allure > (monte ? 4.5 : 5.2); // l'allure voulue : une image en retard ou un passant qui écarte le joueur n'est pas un élan
    for (let n = choses.liste.length - 1; n >= 0; n--) {
      const o = choses.liste[n]; if (o === mains.tenu || S.etat[o.i] === 3 || (o.x - p.x) ** 2 + (o.z - p.z) ** 2 > 9 || o === sieges.sur) continue; if (o.lance > 0 || o.abri > 0) continue;
      // Tout le chemin depuis l'image d'avant, pas seulement l'arrivée : à la course, sinon, on passerait au travers
      for (let e = pas - 1, fini = false; e >= 0 && !fini; e--) for (let k = monte ? -1 : 0; k <= (monte ? 1 : 0); k++) { const q = (e / pas) * long, touche = S.pousser(o.i, p.x - ux * q + sa * k * 0.75, p.y, p.z - uz * q + ca * k * 0.75, r, monte ? 2.4 : 1.7, niveau, vx, vz); if (!touche) continue; fini = true; if (allure < 3.5) o.doux = 2; if (brise && o.F.casse) { choses.heurter(o); break; } if (bruit < 0 && v > 1 && o.F.sorte !== 'eclat') { bruit = 0.35; choses.sonner(o.F.sorte === 'jarre' ? 'atterrissage' : o.F.sorte === 'metal' ? 'marteau' : 'cuir', o.x, o.z, 0.5, 1.3); } break; }
    }
  }
  return {
    reserve, choses, suites, mains, sieges, appareils, cordes, eau, paille, manques, solveur: S,
    get compte() { return { choses: suites.places.length, appareils: appareils.liste.length, pendus: pendus.length, etoffes: draps.length, eveilles: S.eveilles, triangles: reserve.triangles, manques: manques.length }; },
    maj(dt) {
      if (!(dt > 0)) return; const p = J.position, monte = !!J.aCheval, prie = !!ctx.priere?.enCours, pris = !!ctx.cameraJeu?.prise && !ctx.test, scene = pris || !!ctx.recit?.occupe; vx = (p.x - px) / dt; vz = (p.z - pz) / dt; px = p.x; pz = p.z; let v = Math.hypot(vx, vz); if (v > (monte ? 45 : 14) || monte !== montait) vx = vz = v = 0; montait = monte; bruit -= dt;
      for (const o of choses.liste) if (o.lance > 0) o.lance -= dt;
      if (!prie && (v > 0.15 || etait)) frotter(monte, v, dt); etait = v > 0.15; choses.maj(dt); corps.x = p.x; corps.y = p.y; corps.z = p.z; const la = prie ? null : corps;
      cordes.maj(dt, la, monte ? 0.5 : 0.26, monte ? 2.6 : 1.78, vx, vz); if (cordes.evenement.touche && bruit < 0) { bruit = 0.6; choses.sonner('etoffe', p.x, p.z, 1.2); } paille.maj(dt, la, vx, vz);
      // Debout sur la margelle, ou la main au-dessus de l'eau : le bassin répond
      if ((ronds -= dt) < 0 && v > 0.8) { ronds = 0.35; for (let i = 0; i < EAUX.length; i++) { const Z = EAUX[i], d = Math.hypot(p.x - Z.x, p.z - Z.z); if (d < Z.r + 0.95 && Math.abs(p.y - SOL) < 1.5) { const k = Math.min(1, (Z.r - 0.3) / d); eau.rond(Z.x + (p.x - Z.x) * k, Z.y, Z.z + (p.z - Z.z) * k, d < Z.r ? 1 : 0.4, d < Z.r ? 0.9 : 0.5); if (d < Z.r) { eau.gerbe(p.x, Z.y, p.z, 8); choses.sonner('eau', p.x, p.z, 0.7); } } } }
      eau.maj(dt); appareils.maj(dt); mains.maj(dt, prie || scene); sieges.maj(dt); suites.maj(dt); reserve.maj();
    },
  };
}
