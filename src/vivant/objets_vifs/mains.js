/**
 * La main du joueur : une seule invite, un seul mot. Prendre, poser, lancer, redresser, remettre, ou se servir d'un appareil (appareils.js).
 * À l'arrêt on pose, en marchant on lance. L'histoire passe toujours devant : priorité basse, et rien pendant une cinématique ou la prière.
 */
import * as THREE from 'three';
import { GESTES, fen, versMain } from '../../personnages/corps/gestes.js';
import { I } from '../../personnages/corps/squelette.js';
import { amortirAngle } from '../../coeur/hasard.js';
import { dansMosquee } from '../../personnages/priere/flux.js';

const PORTEE = 1.45;
/** Deux mains sous l'objet, contre la ceinture. */
GESTES.porter_vif ??= { duree: 3, boucle: true, tenu: true, libre: 0.3, poser(P, u, t, f, c) { P[I.V] -= 0.06; P[I.T] -= 0.03; P[I.H] += 0.05; for (const s of [1, -1]) versMain(P, s, 1, 0.19, 1.03, 0.27 + c.saillie, 0.7, -0.5, -0.8, 0.1, 0.35, -0.25, 0.55); } };
/** Le bras part en arrière, passe par-dessus l'épaule et s'ouvre. */
GESTES.lancer_vif ??= {
  duree: 0.85, libre: 0.12, poser(P, u, t, f, c) {
    const a = fen(u, 0, 0.3, 0.34, 0.52), b = fen(u, 0.34, 0.52, 0.66, 1); versMain(P, -1, a, 0.3, 1.52, -0.12, 0.9, -0.2, -0.5, 0, 0.6, 0, 0.6); versMain(P, -1, b, 0.1, 1.42, 0.56, 0.6, -0.6, -0.2, 0, 0.4, 0, 0.05); versMain(P, 1, a, 0.16, 1.2, 0.36 + c.saillie, 0.7, -0.6, -0.4, 0, 0.2, 0, 0.3);
    P[I.T + 1] += -0.35 * a + 0.32 * b; P[I.T] += -0.06 * a + 0.16 * b; P[I.BR] += 0.08 * b; P[I.H] += 0.05 * b;
  },
};

export function creerMains(ctx, choses, reserve, appareils) {
  const J = ctx.joueur, H = J.humain, S = choses.S, minuteurs = [], cible = { x: 0, y: 0, z: 0 }, V = new THREE.Vector3(), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), pieces = new Map();
  let tenu = null, maille = null, occupe = false, choix = null, mot = null, tic = 0, vx = 0, vz = 0, reprise = 0;
  const attendre = (s, pas = null) => new Promise((fin) => minuteurs.push({ s, t: 0, duree: s, pas, fin }));
  // Une scène peut commencer au milieu d'un geste et figer le joueur à son tour : on retient ce que les autres demandent, et on ne rend que ce que l'on a pris
  const figer = J.figer; let ailleurs = !!J.fige; J.figer = function (v) { ailleurs = !!v; return figer.call(J, v); };
  const calmement = async (f) => { occupe = true; figer.call(J, true); try { return await f(); } finally { occupe = false; if (!ailleurs) figer.call(J, false); } };
  const tourner = (x, z) => { const a = Math.atan2(x - J.position.x, z - J.position.z); return attendre(0.22, (u, dt) => { J.angle = amortirAngle(J.angle, a, 16, dt); }); };
  const outils = { ctx, choses, attendre, calmement, tourner, geste: (n, o) => H.geste(n, o ?? {}), sonner: choses.sonner, joueur: J };

  // ——— En main ———
  function empoigner(o) {
    const F = o.F, deux = !!F.deux, m = pieces.get(o.nom) ?? reserve.maille(o.nom); pieces.set(o.nom, m); tenu = o; maille = m; choses.tenir(o); reserve.montrer(o.p, false);
    if (deux) { m.position.set(0, -0.2 + F.corps.c * 0.2, 0.2 + F.corps.r[1] * 0.7); m.rotation.set(0, 0, 0); H.ancre('torse').add(m); } else { const r = F.corps.boule ?? 0.05; m.position.set(0.02, -0.075 - r * 0.35, 0.02 + r * 0.45); m.rotation.set(0, 0, F.corps.boule ? 0 : 1.2); H.ancre('mainD').add(m); H.prise('D', 'poing'); }
    if (!deux && F.corps.boule > 0.07) m.position.y -= 0.02;
  }
  const porter = () => H.geste(tenu.F.deux ? 'porter_vif' : 'tenir_objet', { boucle: true });
  /** L'objet quitte la main : il revient au solveur là où on le voyait. */
  function lacher(vX = 0, vY = 0, vZ = 0, ou = null) {
    const o = tenu; if (!o) return null; maille.updateWorldMatrix(true, false); if (ou) V.copy(ou); else V.setFromMatrixPosition(maille.matrixWorld); maille.removeFromParent(); H.prise('D', null); maille = tenu = null; reprise = 0.4;
    const f = o.F.corps, k = o.i * 3; S.placer(o.i, V.x, V.y - (f.boule ?? f.c), V.z, J.angle); choses.lacher(o, true); S.V[k] = vX; S.V[k + 1] = vY; S.V[k + 2] = vZ; o.bouge = true; choses.suivre(o); reserve.montrer(o.p, true); if (/^(porter_vif|tenir_objet)/.test(H.gesteActuel ?? '')) H.geste(null); return o;
  }

  function prendre(o) {
    return calmement(async () => {
      ctx.sac?.ranger?.(); await tourner(o.x, o.z); if (o.i < 0) return; const bas = o.y - J.position.y < 0.6; H.geste(bas ? 'ramasser' : 'prendre'); await attendre(bas ? 0.7 : 0.5); if (o.i < 0) return;
      let q = o; if (o.plein) { q = choses.creer(o.F.fruit[0], o.x, o.y, o.z); if (!q) return; q.panier = o; S.vientDe(q.i, o.i); } empoigner(q); choses.sonner('prendre', o.x, o.z, 0.8); await attendre(bas ? 0.55 : 0.3); if (tenu) porter();
    });
  }
  function poser() {
    return calmement(async () => {
      const s = Math.sin(J.angle), c = Math.cos(J.angle), o = tenu, r = o.F.corps.boule ?? o.F.corps.r[1], P = panierPres(o); H.geste('ramasser'); await attendre(0.62); if (tenu !== o) return;
      if (P) { lacher(); choses.sonner('prendre', P.x, P.z, 0.7); choses.oter(o); remplir(P, 1); await attendre(0.5); return; }
      let d = 0.42 + r; if (!ctx.collisions.libre(J.position.x + s * d, J.position.y + 0.5, J.position.z + c * d, r, 0.4)) d = 0.2; V.set(J.position.x + s * d, 0, J.position.z + c * d); V.y = ctx.collisions.sol(V.x, J.position.y + 0.3, V.z, 0.5) + (o.F.corps.boule ?? o.F.corps.c) + 0.02; lacher(0, 0, 0, V); choses.sonner('prendre', V.x, V.z, 0.6); await attendre(0.5);
    });
  }
  /** Une scène commence, on monte à cheval : l'objet est posé à ses pieds, sans geste et sans casse. */
  function deposer() {
    const p = J.position, F = tenu.F.corps, r = F.boule ?? F.r[1], h = F.boule ?? F.c; let x = p.x, z = p.z;
    for (let i = 0; i < 8; i++) { const a = J.angle + 1.57 + i * 0.785, d = 0.45 + r, X = p.x + Math.sin(a) * d, Z = p.z + Math.cos(a) * d; if (ctx.collisions.libre(X, p.y + 0.1, Z, r, 0.5)) { x = X; z = Z; break; } }
    V.set(x, ctx.collisions.sol(x, p.y + 0.3, z, 0.5) + h + 0.02, z); const o = lacher(0, 0, 0, V); o.doux = 3; o.abri = 2;
  }
  function lancer() {
    const o = tenu, deux = !!o.F.deux; occupe = true; H.geste('lancer_vif');
    return attendre(0.4).then(() => { if (tenu === o) { const s = Math.sin(J.angle), c = Math.cos(J.angle), v = (deux ? 3.6 : 6.4) / (deux && o.F.corps.im < 0.25 ? 1.2 : 1), l = lacher(s * v + vx, deux ? 2.4 : 3, c * v + vz), k = l.i * 3; S.W[k] = c * 6; S.W[k + 2] = -s * 6; l.lance = 2; ctx.son?.jouer('saut'); } return attendre(0.3); }).finally(() => { occupe = false; });
  }
  function redresser(o) {
    return calmement(async () => {
      await tourner(o.x, o.z); if (o.i < 0) return; H.geste('ramasser'); await attendre(0.5); if (o.i < 0) return; choses.tenir(o); const q = o.i * 4, k = o.i * 3, y0 = S.P[k + 1], y1 = ctx.collisions.sol(S.P[k], S.P[k + 1], S.P[k + 2], 0.2) + o.F.corps.c;
      Q0.set(S.Q[q], S.Q[q + 1], S.Q[q + 2], S.Q[q + 3]); const a = S.axeDe(o.i); V.set(a[0], a[1], a[2]); Q1.setFromUnitVectors(V, HAUT).multiply(Q0);
      await attendre(0.42, (u) => { const w = u * u * (3 - 2 * u); QT.slerpQuaternions(Q0, Q1, w); S.Q[q] = QT.x; S.Q[q + 1] = QT.y; S.Q[q + 2] = QT.z; S.Q[q + 3] = QT.w; S.P[k + 1] = y0 + (y1 - y0) * w + 0.05 * Math.sin(w * Math.PI); });
      choses.lacher(o, false); choses.suivre(o); choses.sonner('prendre', o.x, o.z, 0.8, 0.85); api.surRedresse?.(o); await attendre(0.35);
    });
  }

  // ——— Le panier que l'on regarnit ———
  /** Ceux qui ont roulé hors de ce panier, à portée. */
  const semes = (P) => { let n = 0; for (const e of choses.liste) if (e.panier === P && e !== tenu && Math.hypot(e.x - P.x, e.z - P.z) < 4.5) n++; return n; };
  function panierPres(o) { if (!o.F.corps.boule) return null; for (const P of choses.liste) if (P.nom === 'panier_vide' && P.plus && o.panier === P && !choses.couche(P) && Math.hypot(P.x - J.position.x, P.z - J.position.z) < 1.5) return P; return null; }
  function remplir(P, n) { P.dedans = (P.dedans ?? 0) + n; if (P.dedans >= 3 && P.plus) { choses.changer(P, P.plus); P.plein = true; P.dedans = 0; } }
  function ramasser(P) {
    return calmement(async () => {
      await tourner(P.x, P.z); H.geste('ramasser'); await attendre(0.45); const l = choses.liste.filter((e) => e.panier === P && e !== tenu && Math.hypot(e.x - P.x, e.z - P.z) < 4.5);
      for (const [n, e] of l.entries()) { choses.tenir(e); const k = e.i * 3, x = e.x, y = e.y, z = e.z; attendre(0.12 * n).then(() => attendre(0.38, (u) => { if (e.i < 0) return; S.P[k] = x + (P.x - x) * u; S.P[k + 1] = y + (P.y + 0.15 - y) * u + 1.6 * u * (1 - u); S.P[k + 2] = z + (P.z - z) * u; })).then(() => { choses.sonner('gravier', P.x, P.z, 0.5, 0.9); choses.oter(e); }); }
      await attendre(0.12 * l.length + 0.5); if (P.i >= 0) { remplir(P, 3); api.surRange?.(P); }
    });
  }

  // ——— Ce qui est à portée ———
  const HAUT = new THREE.Vector3(0, 1, 0), QT = new THREE.Quaternion();
  function note(x, z) { const dx = x - J.position.x, dz = z - J.position.z, d = Math.hypot(dx, dz) || 1e-3; return d - 0.55 * ((dx * Math.sin(J.angle) + dz * Math.cos(J.angle)) / d); }
  /** On ne lance que devant soi dégagé : personne à trois mètres et demi, et jamais dans la mosquée ni vers elle. */
  function champLibre() {
    const p = J.position, s = Math.sin(J.angle), c = Math.cos(J.angle); if (dansMosquee(p.x, p.z)) return false; for (let d = 2; d < 9; d += 2) if (dansMosquee(p.x + s * d, p.z + c * d)) return false;
    const gens = ctx.pnj.foule?.vie?.gens; if (gens) for (let i = 0; i < gens.length; i++) { const g = gens[i]; if (!g.corps?.humain) continue; const dx = g.x - p.x, dz = g.z - p.z, long = dx * s + dz * c; if (long > 0 && long < 3.5 && Math.abs(dx * c - dz * s) < 0.75) return false; } return true;
  }
  function chercher() {
    choix = null; mot = null; let m = 1e9; const p = J.position; if (J.etat === 'assis' || (!tenu && ctx.recit?.courante?.type === 'poursuite')) return; // assis, ou poursuivi sur les toits : les mains restent tranquilles
    if (tenu) { cible.x = p.x; cible.y = p.y; cible.z = p.z; choix = tenu; mot = J.etat !== 'repos' && champLibre() ? 'Lancer' : panierPres(tenu) ? 'Remettre' : 'Poser'; return; }
    if (dansMosquee(p.x, p.z)) return;
    for (const o of choses.liste) {
      if (o.debris || Math.abs(o.y - p.y - 0.3) > 1.1) continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d > PORTEE || S.V[o.i * 3] ** 2 + S.V[o.i * 3 + 2] ** 2 > 1) continue; const n = note(o.x, o.z) + (o.panier ? 0.25 : 0); if (n >= m) continue;
      m = n; choix = o; mot = choses.couche(o) && !o.F.plat ? 'Redresser' : o.nom === 'panier_vide' && o.plus && semes(o) ? 'Ramasser' : 'Prendre';
    }
    for (const a of appareils.liste) { const d = Math.hypot(a.x - p.x, a.z - p.z); if (d > a.rayon || Math.abs((a.y ?? p.y) - p.y) > 2.2) continue; const n = note(a.x, a.z) - (a.poids ?? 0.2); if (n >= m) continue; const w = a.mot(); if (!w) continue; m = n; choix = a; mot = w; }
    if (choix) { cible.x = choix.x; cible.y = p.y; cible.z = choix.z; }
  }
  function agir() {
    const o = choix; if (!o || occupe) return null; if (tenu) return mot === 'Lancer' && champLibre() ? lancer() : poser(); if (o.faire) return calmement(() => o.faire(outils)); if (o.i < 0) return null;
    return mot === 'Redresser' ? redresser(o) : mot === 'Ramasser' ? ramasser(o) : prendre(o);
  }
  const possible = () => !J.aCheval && !occupe && reprise <= 0 && !ctx.priere?.enCours && !ctx.sac?.occupe && !ctx.sac?.enMain;
  /** Le récit se prépare de son côté : on s'inscrit dès que son registre existe. */
  let inscrit = null; function inscrire() { const I = ctx.recit?.moteur?.interactions; if (!I || I === inscrit) return; inscrit = I; I.ajouter({ id: 'objets_vifs', objet: { position: cible }, rayon: 3, priorite: -0.4, texte: () => mot, si: () => !!choix && !!mot && possible(), faire: async () => { await agir(); } }); }

  const api = {
    outils, get tenu() { return tenu; }, get mot() { return mot; }, get choix() { return choix; }, get occupe() { return occupe; }, lacher, chercher, agir, surRedresse: null, surRange: null,
    maj(dt, bloque) {
      if (!inscrit) inscrire();
      vx = J.vitesse.x; vz = J.vitesse.z; reprise -= dt;
      for (let i = minuteurs.length - 1; i >= 0; i--) { const m = minuteurs[i]; m.t += dt; m.pas?.(Math.min(1, m.t / m.duree), dt); if (m.t >= m.duree) { minuteurs.splice(i, 1); m.fin(); } }
      if (tenu && !occupe && (J.aCheval || bloque || ctx.sac?.enMain || ctx.sac?.occupe || ctx.entrees.annuler)) deposer();
      if (tenu && !occupe && !H.gesteActuel) porter(); if ((tic -= dt) < 0) { tic = 0.09; if (!bloque) chercher(); else { choix = null; mot = null; } }
    },
  };
  return api;
}
