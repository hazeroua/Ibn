/**
 * La ville se souvient de ce qu'on lui fait. [F]
 *   L'étal de fruits de la place : il baisse au fil du jour. Renversé au galop, il se relève à la main (E), ou reste cassé un jour.
 *   La porte qui bat pendant l'orage : on la retient (E) ; les jours suivants, elle reste ouverte.
 *   Bou Saïd : l'histoire du duel grossit de jour en jour dans la bouche des passants (donnees_paroles.js).
 *   La pièce du matin : quelques dirhams donnés par sa mère, quand la bourse est presque vide.
 * Rien n'est jamais perdu ni puni : tout s'arrange en un jour ou deux.
 */
import * as THREE from 'three';
import { habiller, MATIERES } from '../coeur/matieres.js';
import { fabriquerDecor } from '../personnages/ville/accessoires_scenes.js';
import { creerHasard } from '../coeur/hasard.js';
import { installerParoles, PLAINTES } from './paroles_ville.js';

const SOL = 12, N = 168, CLE = 'vivant.memoire';

export function creerMemoire(ctx, { endroits, figurants }) {
  installerParoles(); const M = ctx.sauvegarde.lire(CLE, null) ?? { etal: 0, releve: 0, porte: 0, duel: 0 }, garder = () => ctx.sauvegarde.ecrire(CLE, M), h = creerHasard(233);
  const fait = (n, oui) => { const F = ctx.recit?.etat?.faits; if (F) { if (oui) F[n] = 1; else delete F[n]; } }, jour = () => ctx.temps.jour, p = { x: 0, z: 0 };

  // ——— L'étal de fruits ———
  const E = endroits.place(43.4, -5.6, 14, 2.4, 2.3, -1.2) ?? endroits.place(40, 0, 24, 2.2, 2, 0);
  const table = fabriquerDecor([['treteau', 0, -0.35, { a: 0, l: 2, p: 0.95, h: 0.68, garni: [], couleur: 0x5c3a2c }]], { x: 0, y: 0, z: 0 }), bras = new THREE.Group(); bras.add(table); bras.position.set(E.x, SOL, E.z); bras.rotation.order = 'YXZ'; bras.rotation.y = E.a; bras.name = 'étal de fruits'; ctx.scene.add(bras);
  const debris = fabriquerDecor([['planche', 0, 0.2, { l: 1.6, a: 0.3 }], ['planche', 0.3, 0.45, { l: 1.2, a: -0.5, y: 0.04 }], ['couffin', -0.7, 0.3, { couche: true }], ['tissu_jete', 0.5, 0.1, { l: 0.9, p: 0.6, couleur: 0x5c3a2c }], ['corde_lovee', 0.9, 0.5, {}]], { x: E.x, y: SOL, z: E.z }); debris.rotation.y = E.a; debris.visible = false; ctx.scene.add(debris);
  const chair = habiller(new THREE.MeshStandardMaterial({ roughness: 0.55 }), { matiere: MATIERES.cuir, simple: true, relief: 0.35 }), geo = new THREE.IcosahedronGeometry(1, 1), fruits = new THREE.InstancedMesh(geo, chair, N); fruits.name = 'fruits'; fruits.castShadow = fruits.receiveShadow = true; fruits.frustumCulled = false; ctx.scene.add(fruits);
  // Trois tas : grenades, citrons, figues. Rangés du bas vers le haut : la vente enlève le dessus.
  const F = [], T = new THREE.Matrix4(), Q = new THREE.Quaternion(), e = new THREE.Euler(), o = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), SORTES = [[0x7e2a1e, 0.052, 6], [0xb48a2a, 0.040, 7], [0x3c2a38, 0.030, 8]];
  SORTES.forEach(([teinte, r, k], q) => { const l = []; for (let y = 0; y < k; y++) for (let i = 0; i < k - y; i++) for (let j = 0; j < Math.max(1, k - 1 - y); j++) l.push([(-0.64 + q * 0.64) + (i - (k - y - 1) / 2) * r * 1.98 + (h() - 0.5) * 0.008, 0.7 + r + y * r * 1.55, 0.02 + (j - (Math.max(1, k - 1 - y) - 1) / 2) * r * 1.98 + (h() - 0.5) * 0.008]); const n = Math.min(l.length, 56); for (let i = 0; i < n; i++) F.push({ q, i: i / n, r: r * (0.9 + h() * 0.18), b: l[i], x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, tx: h() * 6, tz: h() * 6, teinte: c.set(teinte).multiplyScalar(0.72 + h() * 0.55).getHex() }); });
  F.length = Math.min(F.length, N); F.forEach((f, i) => fruits.setColorAt(i, c.set(f.teinte)));
  for (const f of F) { const S = Math.sin(E.a), K = Math.cos(E.a); f.bx = E.x + f.b[0] * K + f.b[2] * S; f.bz = E.z - f.b[0] * S + f.b[2] * K; f.by = SOL + f.b[1]; }
  let etat = '', solide = null, roule = 0, part = -1, marchand = null, bascule = 0, attente = 0, plainte = 0;
  /** Écrit les fruits ; `k` : part encore à vendre. */
  function ranger(k) { part = k; F.forEach((f, i) => { f.x = f.bx; f.y = f.by; f.z = f.bz; ecrire(f, i, f.i < k ? 1 : 0); }); fruits.instanceMatrix.needsUpdate = true; }
  function ecrire(f, i, v) { fruits.setMatrixAt(i, T.compose(o.set(f.x, f.y, f.z), Q.setFromEuler(e.set(f.tx, 0, f.tz)), s.setScalar(v ? f.r : 0))); }
  const solider = (oui) => { if (oui && !solide) solide = ctx.collisions.ajouterBoite({ x: E.x, y: SOL, z: E.z, lx: 1.9, ly: 0.7, lz: 0.85, rotY: E.a, marchable: false }); else if (!oui && solide) { ctx.collisions.retirer(solide); solide = null; } };
  function poser(n) { etat = n; bascule = n === 'renverse' ? 1 : 0; bras.visible = n !== 'casse'; debris.visible = n === 'casse'; solider(n === 'debout'); fruits.visible = n !== 'casse'; if (n === 'debout') ranger(aVendre()); }
  const aVendre = () => { const H = ctx.temps.heure; return H < 6.2 || H > 18.6 ? 0 : Math.max(0.12, 1 - (H - 6.2) * 0.078); };
  function renverser(vx, vz) {
    if (etat !== 'debout') return; etat = 'renverse'; solider(false); roule = 5; M.etal = jour(); M.releve = 0; garder(); fait('etal_renverse', true); plainte = 1.1;
    for (const f of F) if (f.i < part) { f.vx = vx * (0.25 + h() * 0.5) + (h() - 0.5) * 2.6; f.vz = vz * (0.25 + h() * 0.5) + (h() - 0.5) * 2.6; f.vy = 0.8 + h() * 2.2; }
    ctx.son?.jouer?.('atterrissage', { sol: 'bois', volume: 1.3 }); ctx.pnj.foule({ x: E.x, z: E.z }, 'inquiete');
  }
  function rouler(dt) {
    roule -= dt; F.forEach((f, i) => { if (f.i >= part) return; f.vy -= 9.8 * dt; f.x += f.vx * dt; f.z += f.vz * dt; f.y += f.vy * dt; f.tx += f.vz * dt * 9; f.tz -= f.vx * dt * 9; if (f.y < SOL + f.r) { f.y = SOL + f.r; f.vy = f.vy < -0.7 ? -f.vy * 0.32 : 0; const k = Math.exp(-dt * 1.9); f.vx *= k; f.vz *= k; } if (!ctx.collisions.libre(f.x, f.y, f.z, 0.03, 0.06)) { f.vx *= -0.4; f.vz *= -0.4; f.x += f.vx * dt * 2; f.z += f.vz * dt * 2; } ecrire(f, i, 1); }); fruits.instanceMatrix.needsUpdate = true;
  }
  const voix = (g, texte) => { g?.corps?.humain?.parler?.(texte); ctx.interface?.rumeur?.('Le marchand de fruits', texte, 0, { murmure: true }); };
  async function relever() {
    const j = ctx.joueur; j.figer?.(true); j.jouerGeste?.('prendre'); await new Promise((r) => setTimeout(r, 1100)); j.jouerGeste?.('prendre'); await new Promise((r) => setTimeout(r, 1000)); j.figer?.(false);
    M.releve = jour(); garder(); fait('etal_renverse', false); fait('etal_releve', true); poser('debout'); ctx.son?.jouer?.('prendre'); voix(marchand?.g, PLAINTES.merci[jour() % PLAINTES.merci.length]);
  }

  // ——— La porte qui bat ———
  const seuil = endroits.porte(60, 4), battant = new THREE.Group(), noir = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 2.0), new THREE.MeshBasicMaterial({ color: 0x0b0806 })); { const m = fabriquerDecor([['planche', 0, 0, { l: 0.01 }]], { x: 0, y: 0, z: 0 }); m.visible = false; }
  const ais = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2, 0.05), habiller(new THREE.MeshStandardMaterial({ color: 0x4a5f6e, roughness: 1 }), { matiere: MATIERES.bois, simple: true })); ais.position.set(0.34, 1.12, 0); ais.castShadow = true; battant.add(ais);
  { const S = Math.sin(seuil.a), K = Math.cos(seuil.a), d = -0.66, x = -0.7; battant.position.set(seuil.x + x * K + d * S, SOL, seuil.z - x * S + d * K); noir.position.set(seuil.x + (d - 0.02) * S, SOL + 1.12, seuil.z + (d - 0.02) * K); noir.rotation.y = seuil.a; ctx.scene.add(battant, noir); }
  let voisine = null, tPorte = 0, aidee = false;
  const aider = async () => { const j = ctx.joueur; j.figer?.(true); j.jouerGeste?.('prendre'); await new Promise((r) => setTimeout(r, 900)); j.figer?.(false); aidee = true; M.porte = jour(); garder(); fait('porte_aidee', true); ctx.son?.jouer?.('boutique', { hauteur: 0.55 }); const t = PLAINTES.porte[0]; voisine?.g.corps?.humain?.parler?.(t); ctx.interface?.rumeur?.('Une vieille dame', t, 0, { murmure: true }); };

  const I = ctx.recit?.moteur?.interactions; if (I) {
    I.ajouter({ id: 'vivant_etal', x: E.x, z: E.z, rayon: 2.6, priorite: 2, texte: 'Relever l’étal', si: () => etat === 'renverse' && roule <= 0 && !ctx.joueur.aCheval, faire: relever });
    I.ajouter({ id: 'vivant_porte', x: seuil.x, z: seuil.z, rayon: 2.4, priorite: 2, texte: 'Retenir la porte', si: () => !aidee && ctx.meteo.pluie > 0.25 && !!voisine && !ctx.joueur.aCheval, faire: aider });
  }

  let vu = -1, px = 0, pz = 0;
  function nouveauJour(j) {
    vu = j; const F_ = ctx.recit?.etat?.faits, depuis = M.etal ? j - M.etal : 99; aidee = M.porte === j;
    poser(depuis === 0 && M.releve !== j ? 'renverse' : depuis === 1 && !M.releve ? 'casse' : 'debout'); fait('etal_renverse', depuis <= 1 && !M.releve); fait('etal_repare', depuis === 2 && !M.releve); fait('etal_releve', M.releve && j - M.releve < 3); fait('porte_aidee', M.porte && j - M.porte < 6);
    // Le duel avec Bou Saïd : trois versions, une par jour
    if (F_ && (F_.duel_net || F_.duel_rire)) { if (!M.duel) { M.duel = j; garder(); } for (let k = 1; k < 4; k++) fait('duel_j' + k, Math.min(3, j - M.duel) === k); }
  }
  return {
    etal: { x: E.x, z: E.z, get etat() { return etat; }, renverser }, seuil, donnees: M,
    maj(dt) {
      if (vu !== jour()) nouveauJour(jour()); const H = ctx.temps.heure, j = ctx.joueur, vx = dt > 0 ? (j.position.x - px) / dt : 0, vz = dt > 0 ? (j.position.z - pz) / dt : 0; px = j.position.x; pz = j.position.z;
      const v = Math.hypot(vx, vz), d = Math.hypot(px - E.x, pz - E.z); if (j.aCheval && v > 4.6 && v < 25 && d < 2.5 && ((E.x - px) * vx + (E.z - pz) * vz) > 0) renverser(vx, vz);
      if (etat === 'renverse') { if (roule > 0) rouler(dt); bascule = Math.min(1, bascule + dt * 3.2); } bras.rotation.x = etat === 'renverse' ? bascule * bascule * 1.42 : 0; bras.position.y = SOL + (etat === 'renverse' ? bascule * 0.34 : 0);
      if (plainte > 0 && (plainte -= dt) <= 0) { voix(marchand?.g, PLAINTES.renverse[jour() % PLAINTES.renverse.length]); marchand?.g.corps?.humain?.geste?.('peur'); }
      // La porte bat au vent de l'orage ; aidée, elle reste ouverte le jour
      const orage = ctx.meteo.pluie > 0.25, amie = M.porte > 0 && !orage && H > 7 && H < 19.4, bat = orage && !aidee; tPorte += dt; const w = bat ? 0.75 + 0.7 * Math.sin(tPorte * 2.3) * Math.sin(tPorte * 0.9 + 1) : amie ? 1.7 : 0; battant.rotation.y = seuil.a - w; if (battant.visible !== (bat || amie) && (Math.hypot(px - seuil.x, pz - seuil.z) > 60 || !endroits.vu(seuil, 1.4, 0.6))) battant.visible = noir.visible = bat || amie; // jamais sous les yeux du joueur
      if (bat && Math.sin(tPorte * 2.3) > 0.985 && Math.hypot(px - seuil.x, pz - seuil.z) < 30 && plainte <= 0 && (attente -= dt) < 0) { attente = 1.2; ctx.son?.jouer?.('boutique', { hauteur: 0.55, volume: 1.4, distance: Math.hypot(px - seuil.x, pz - seuil.z) }); }
      if ((this.tic = (this.tic ?? 0) - dt) > 0) return; this.tic = 0.6;
      if (!(M.bourse >= jour()) && ctx.recit?.demarre && ctx.sac) { if (ctx.sac.nombre('dirham') < 6) ctx.sac.ajouter('dirham', M.bourse ? 2 : 4, { discret: true }); M.bourse = jour(); garder(); }
      const prie = !!ctx.priere?.enCours;
      if (etat === 'debout') { const k = aVendre(); if (Math.abs(k - part) > 0.03) ranger(k); }
      const tient = H > 6 && H < 18.7 && !prie; if (marchand && (!tient || !figurants.pris.has(marchand.g))) { figurants.rendre(marchand); marchand = null; } if (!marchand && tient && ctx.meteo.pluie < 0.3) { endroits.vers(E, 0.1, -0.95, p); marchand = figurants.prendre({ x: p.x, z: p.z, angle: E.a, tenue: 'marchand', gestes: etat === 'debout' ? ['parler', 'montrer', 'saluer'] : ['prier_non', 'reflechir', 'montrer'] }, false); }
      const veut = (orage || (amie && H > 16)) && !prie; if (voisine && (!veut || !figurants.pris.has(voisine.g))) { figurants.rendre(voisine); voisine = null; } if (!voisine && veut) { endroits.vers(seuil, 0.95, 0.05, p); voisine = figurants.prendre({ x: p.x, z: p.z, angle: seuil.a - 0.5, tenue: 'femme', gestes: orage ? ['peur', 'montrer'] : ['saluer', null] }, false); }
    },
  };
}
