/**
 * Les gens d'une région sans récit : des passants qui vont quelque part, et des gens à leur ouvrage.
 * Les corps, les vêtements et les silhouettes lointaines sont ceux de Tunis (personnages/ville, personnages/corps) ;
 * seules les habitudes changent. Personne n'apparaît ni ne disparaît sous les yeux du joueur.
 */
import { creerHumain, creerFoule, preparerHumain, oublierHumain } from '../personnages/humain.js';
import { creerRues } from '../personnages/ville/rues.js';
import { creerCorps } from '../personnages/ville/corps.js';
import { fiche, vetir } from '../personnages/ville/habitants.js';
import { densite, dansPlages, heureDesLampes } from '../personnages/ville/horaires.js';
import { creerLampions } from '../personnages/ville/lampions.js';
import { amortir, amortirAngle, creerHasard, ecartAngle } from '../coeur/hasard.js';

const ABSENT = 0, MARCHE = 1, POSTE = 2;
/** Qui passe dans la rue, par numéro d'habit : autant de femmes que d'hommes, quelques enfants, un savant. */
const RUE = [8, 0, 14, 9, 3, 17, 11, 16, 1, 12, 4, 10, 5, 18, 13, 7, 15, 6];
/** Ouvrages bruyants ou rieurs, suspendus de l'appel à la fin de l'office. */
const TUS = new Set(['marteler', 'disputer', 'rire', 'jongler', 'applaudir', 'balayer']);
const CAUSER = ['parler', 'montrer', 'parler', 'reflechir', 'rire', 'prier_non'], UNE_FOIS = { boucle: false };

/**
 * @param {{ rues?: Array<Array<number[]>>, passants?: number, postes?: object[], graine?: number, portee?: number }} o
 *   postes : { x, z, y?, angle, habit, geste?, siege?, cause?, plages?, nom?, id? }  geste tenu ; cause : il parle avec ses voisins
 */
export function creerGens(ctx, { rues = [], passants = 0, postes = [], graine = 41, portee = 420, feux = [] }) {
  const alea = creerHasard(graine), entre = (a, b) => a + alea() * (b - a), R = rues.length ? creerRues(ctx, rues) : null, H = ctx.terrain.hauteur;
  const sol = (x, z) => ctx.collisions.sol(x, H(x, z) + 0.7, z, 0.4), gens = [], alleures = passants;
  for (const p of postes) gens.push(fiche({ role: 'poste', habit: p.habit ?? 0, poste: p, plages: p.plages?.flat() ?? null, seuil: p.toujours ? -1 : entre(0.02, 0.5), tient: p.geste ?? null, tGeste: entre(0.5, 6), assis: p.siege ?? false, nom: p.nom ?? null, lampe: !!p.lampe }));
  for (let i = 0; i < alleures; i++) gens.push(fiche({ habit: RUE[i % RUE.length], allure: entre(0.85, 1.35), cote: entre(0.1, 1.05) * (alea() < 0.5 ? -1 : 1), seuil: (i + 0.5) / alleures, lampe: i % 3 === 0, porte: i % 7 === 2 }));
  vetir(gens, graine); // à chacun son corps et ses vêtements
  const loin = gens.length ? creerFoule(gens.map((g) => g.modele)) : null; if (loin) ctx.scene.add(loin.groupe);
  const corps = creerCorps(ctx, creerHumain, { preparer: preparerHumain, oublier: oublierHumain }, 30), lampions = creerLampions(ctx.scene);
  const px = { x: 0, y: 0, z: 0 }, vx = { x: 0, y: 0, z: 0 };
  const oeil = { x: 0, y: 0, z: 0 }, dir = { x: 0, y: 0, z: 0 }; let ronde = 0;
  /** Rien entre l'œil et ce point ? */
  function libre(c, x, y, z) { oeil.x = c.x; oeil.y = c.y; oeil.z = c.z; dir.x = x - c.x; dir.y = y - c.y; dir.z = z - c.z; const d = Math.hypot(dir.x, dir.y, dir.z) || 1; dir.x /= d; dir.y /= d; dir.z /= d; return ctx.collisions.rayon(oeil, dir, d) > d - 0.5; }
  /** Au loin, ceux qu'un mur cache ne sont pas dessinés. Quelques-uns vérifiés par image, dans toutes les directions : se retourner ne fait surgir personne. */
  function guetter(c) {
    for (let k = 0; k < 7; k++) { const g = gens[(ronde = (ronde + 1) % gens.length)]; if (g.etat === ABSENT || g.corps) { g.masque = 0; continue; }
      const dx = g.x - c.x, dz = g.z - c.z, d = Math.hypot(dx, dz), u = -dz / d * 0.7, v = dx / d * 0.7; if (d < 36 || d > portee) { g.masque = 0; continue; }
      g.masque = libre(c, g.x + u, g.y + 1.6, g.z + v) || libre(c, g.x - u, g.y + 1.6, g.z - v) || libre(c, g.x, g.y + 1, g.z) ? 0 : Math.min(3, (g.masque ?? 0) + 1); }
  }
  let tick = 0, tour = 0, calcul = 0, premiere = true, heure = ctx.temps.heure, dehors = 0;

  const voulu = (g) => (g.plages ? dansPlages(heure, g.plages) : g.seuil < (densite(heure) * 0.97 + 0.03) * (ctx.priere?.enCours && (g.habit < 8 || g.habit > 13) ? 0.3 : 1));
  function poser(g, x, z, y) { g.x = x; g.z = z; g.y = y ?? sol(x, z); g.vitesse = 0; g.n = 0; g.lent = 0; g.reste = 1e9; g.pause = entre(0, 1.5); }
  const cache = (x, z) => !R || !R.vu(x, H(x, z), z);
  function apparaitre(g, force) {
    if (g.poste) { const p = g.poste; if (!force && !cache(p.x, p.z)) return; poser(g, p.x, p.z, p.y); g.angle = p.angle; g.etat = POSTE; return; }
    const c = ctx.camera.position, n = R.auHasard(c.x, c.z, force ? 5 : 22, force ? 95 : 85); if (n < 0 || (!force && !cache(R.X[n], R.Z[n]))) return;
    poser(g, R.X[n] + entre(-0.6, 0.6), R.Z[n] + entre(-0.6, 0.6)); g.angle = alea() * 6.283; g.etat = MARCHE;
  }
  function disparaitre(g) { corps.rendre(g); g.etat = ABSENT; g.vitesse = 0; }
  function decider(g) {
    const oui = voulu(g);
    if (g.etat === ABSENT) { if (oui) apparaitre(g, false); return; }
    if ((!oui || (!g.poste && g.dCam > 125)) && cache(g.x, g.z)) disparaitre(g);
  }

  /** Marche vers (bx, bz) en contournant le joueur ; renvoie la distance qui restait. */
  function marcher(g, bx, bz, dt, d) {
    const dx = bx - g.x, dz = bz - g.z, l = Math.hypot(dx, dz); let v = g.pause > 0 ? 0 : g.allure, cap = l > 0.02 ? Math.atan2(dx, dz) : g.angle; g.pause -= dt;
    if (d < 30) { const j = ctx.joueur.position, jx = j.x - g.x, jz = j.z - g.z, dj = Math.hypot(jx, jz), r = ctx.joueur.aCheval ? 3.2 : 2; if (dj < r && dj > 0.01) { const e = ecartAngle(cap, Math.atan2(jx, jz)); if (Math.abs(e) < 1.2) { cap -= Math.sign(e || 1) * 0.9; if (dj < 0.95) v *= 0.25; } } }
    g.angle = amortirAngle(g.angle, cap, 6, dt); v *= Math.max(0.2, Math.cos(ecartAngle(g.angle, cap))); g.vitesse = amortir(g.vitesse, Math.min(v, 0.35 + l * 2), 5, dt);
    const s = Math.sin(g.angle) * g.vitesse, c = Math.cos(g.angle) * g.vitesse;
    if (d < 45) { px.x = g.x; px.y = g.y; px.z = g.z; vx.x = s; vx.y = -5; vx.z = c; ctx.collisions.deplacer(px, vx, dt, 0.27, 1.6); g.x = px.x; g.y = px.y; g.z = px.z; } else { g.x += s * dt; g.z += c * dt; g.y = sol(g.x, g.z); }
    return l;
  }
  function suivre(g, dt, d) {
    if (!g.n) {
      g.vitesse = amortir(g.vitesse, 0, 6, dt); if ((g.pause -= dt) > 0 || calcul > 0) return;
      const but = R.auHasard(g.x, g.z, 35, 190); if (but < 0) { g.pause = 1; return; } calcul++;
      g.n = R.chemin(R.proche(g.x, g.z), but, g.chemin); g.k = g.n > 1 ? 1 : 0; g.reste = 1e9; if (!g.n) g.pause = 2; return;
    }
    const b = g.chemin[g.k], a = g.chemin[Math.max(0, g.k - 1)], rx = R.X[b] - R.X[a], rz = R.Z[b] - R.Z[a], rl = Math.hypot(rx, rz) || 1;
    const l = marcher(g, R.X[b] + (rz / rl) * g.cote, R.Z[b] - (rx / rl) * g.cote, dt, d); if (g.pause > 0) return;
    if (l < g.reste - 0.12) { g.reste = l; g.lent = 0; } else g.lent += dt;
    if (l < 0.95 || g.lent > 3.2) { g.reste = 1e9; if (g.lent > 3.2 && ++g.accroc > 2) { g.accroc = 0; g.n = 0; g.pause = 0.5; } g.lent = 0; if (++g.k >= g.n) { g.n = 0; g.pause = entre(2, 11); } }
  }
  function tenir(g, dt) {
    g.angle = amortirAngle(g.angle, g.poste.prie && ctx.priere?.enCours ? 0 : g.poste.angle, 4, dt); g.vitesse = 0; if (ctx.priere?.enCours) return; // la qibla est au sud
    if (!g.poste.cause || g.tient || (g.tGeste -= dt) > 0) return; g.tGeste = entre(3, 9);
    const h = g.corps?.humain; if (!h || h.gesteActuel) return; const n = CAUSER[Math.floor(alea() * CAUSER.length)]; h.geste(n, UNE_FOIS); if (n === 'parler') h.parler(true, entre(1.4, 3));
  }
  /** Où porter les yeux : sur celui qui passe tout près, sinon devant soi. */
  function regard(g, d) { const j = ctx.joueur.position; return d < 14 && Math.hypot(j.x - g.x, j.z - g.z) < 4.2 && !g.tient ? corps.point(j.x, j.y + (ctx.joueur.aCheval ? 2.5 : 1.55), j.z) : null; }

  return {
    gens, corps, rues: R, get dehors() { return dehors; },
    /** Un passant proche, avec un visage : c'est lui qui parlera. */
    voisin(rayon = 6) { const j = ctx.joueur.position; let m = null, dm = rayon; for (const g of gens) { if (!g.corps || g.poste?.muet) continue; const d = Math.hypot(g.x - j.x, g.z - j.z); if (d < dm && Math.abs(g.y - j.y) < 2) { dm = d; m = g; } } return m; },
    maj(dt) {
      const c = ctx.camera.position, h = ctx.temps.heure, saut = Math.abs(h - heure); heure = h; tick++; calcul = 0;
      corps.travailler(); corps.nouvelleImage(); lampions.vider(); if (heureDesLampes(h)) for (const f of feux) if (Math.hypot(f.x - c.x, f.z - c.z) < portee) lampions.poser(f.x, f.y, f.z, f.force);
      if (premiere || (saut > 0.25 && saut < 23.7)) {
        for (const g of gens) { disparaitre(g); if (voulu(g)) apparaitre(g, true); g.dCam = g.etat ? Math.hypot(g.x - c.x, g.z - c.z) : 1e9; }
        corps.combler(gens, premiere ? 2200 : 700); premiere = false;
      }
      if (gens.length) for (let k = 0; k < 2; k++) decider(gens[(tour = (tour + 1) % gens.length)]);
      if (gens.length && R) guetter(c);
      const nuit = heureDesLampes(h), moment = ctx.priere?.moment ?? null; dehors = 0;
      for (let i = 0; i < gens.length; i++) {
        const g = gens[i], la = g.etat !== ABSENT, d = la ? Math.hypot(g.x - c.x, g.z - c.z) : 1e9; g.dCam = d;
        if (la) { dehors++; g.retard += dt; if ((tick + i) % (d < 45 ? 1 : d < 110 ? 3 : 8) === 0) { const pas = Math.min(0.2, g.retard); g.retard = 0; if (g.poste) tenir(g, pas); else suivre(g, pas, d); } }
        const vu = la && d < portee; corps.accorder(g, d, vu && d < 190);
        const lampe = nuit && g.lampe && vu;
        if (g.corps) corps.animer(g, d, dt, lampe ? 'eclairer' : moment && g.poste?.prie ? (moment === 'office' ? 'priere_seul' : null) : moment && moment !== 'retour' && TUS.has(g.tient) ? null : g.tient ?? (g.porte && g.vitesse > 0.2 ? 'porter' : null), regard(g, d));
        if (lampe) { const q = corps.lampe(g); lampions.poser(q.x, q.y, q.z, d > 60 ? 0.8 : 1); }
        if (loin) { const f = loin.membres[i]; f.visible = vu && !g.corps && !(g.masque > 1 && d > 34); if (f.visible) { f.x = g.x; f.y = g.y; f.z = g.z; f.angle = g.angle; f.vitesse = g.vitesse; f.assis = g.assis; } }
      }
      lampions.maj(dt, c); loin?.maj(dt);
    },
  };
}

/** Bêtes posées ou qui paissent : { bete, x, z, angle, y? }. Chacune dort au loin. */
export function creerBetail(ctx, liste) {
  for (const b of liste) { b.bete.groupe.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); b.etat = { vitesse: 0, tourne: 0 }; b.retard = 0; placer(b); ctx.scene.add(b.bete.groupe); }
  function placer(b) { b.y = ctx.collisions.sol(b.x, ctx.terrain.hauteur(b.x, b.z) + 0.7, b.z, 0.4); b.bete.groupe.position.set(b.x, b.y, b.z); b.bete.groupe.rotation.y = b.angle; }
  let tick = 0;
  return {
    liste, placer,
    maj(dt) {
      const c = ctx.camera.position; tick++;
      for (let i = 0; i < liste.length; i++) {
        const b = liste[i], d = Math.hypot(b.x - c.x, b.z - c.z), v = d < 260; if (b.bete.groupe.visible !== v) b.bete.groupe.visible = v; if (!v) continue;
        b.retard += dt; if ((tick + i) % (d < 25 ? 1 : d < 70 ? 2 : 5)) continue; b.bete.approcher?.(d); b.bete.maj(Math.min(0.1, b.retard), b.etat); b.retard = 0;
      }
    },
  };
}
