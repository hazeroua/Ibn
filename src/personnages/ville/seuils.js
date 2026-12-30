// Les gens de la ruelle : ceux qui n'ont pas besoin de marcher pour y vivre. Un vieux sur sa natte, deux voisines, des enfants accroupis. [F]
// Quelques groupes suffisent : ils occupent les seuils autour du joueur et se posent toujours hors de sa vue.
import { creerHasard } from '../../coeur/hasard.js';
import { fiche, MODELES as M } from './habitants.js';
import { fabriquerObjet } from './accessoires_scenes.js';
import { SOL as DEBALLAGES } from '../../monde/decors/ensembles.js';

const PI = Math.PI, ABSENT = 0, HALTE = 2, RENTRE = 3, PORTEE = 105, JOUR = [6.4, 20.2], FRAIS = [6.8, 13, 15, 20.6];
/**
 * Un tableau : qui, où (u le long du mur, v vers la rue), tourné vers où (0 : dos au mur), et ce qu'il fait.
 * `objet` : [nom, u, v, options].
 */
const TABLEAUX = [
  { h: FRAIS, gens: [{ habit: 8, u: -0.45, v: 0.05, a: 0.9 }, { habit: 12, u: 0.45, v: 0.2, a: -1 }], objet: ['panier', 0.95, 0.05, {}] },
  { h: JOUR, gens: [{ habit: M.vieux, u: 0, v: 0.12, a: 0.1, assis: true, tient: 'somnoler' }], objet: ['natte', 0, 0.3, { l: 1.3, p: 0.8 }] },
  { h: FRAIS, gens: [{ habit: M.enfant, u: -0.5, v: 0.35, a: PI / 2, assis: true }, { habit: M.fillette, u: 0.55, v: 0.4, a: -PI / 2, assis: true }], objet: ['cases', 0.02, 0.4, {}] },
  { h: FRAIS, gens: [{ habit: 2, u: -0.4, v: 0, a: 0.5, tient: 'juger' }, { habit: 6, u: 0.5, v: 0.3, a: -1.2 }] },
  { h: [6, 10.6, 16, 19], gens: [{ habit: 13, u: 0, v: 0.4, a: 0.7, tient: 'balayer' }] },
  { h: FRAIS, gens: [{ habit: 10, u: -0.55, v: 0.1, a: 0.5, assis: true }, { habit: 11, u: 0.55, v: 0.1, a: -0.5, assis: true }], objet: ['corbeille', 0, 0.45, {}] },
  { h: JOUR, gens: [{ habit: M.ouvrier, u: -0.35, v: 0.02, a: 0.2 }, { habit: 1, u: 0.45, v: 0.25, a: -0.9 }], objet: ['sac', -0.95, 0.02, {}] },
  { h: FRAIS, gens: [{ habit: 0, u: -0.6, v: 0.1, a: 1.1 }, { habit: 17, u: 0.1, v: 0, a: 0.1 }, { habit: 4, u: 0.7, v: 0.35, a: -1.3 }] },
];
const ORDRE = [0, 3, 1, 7, 2, 6, 5, 4]; // debout, assis, debout… : le seuil le plus proche se remplit le premier
const CAUSER = ['parler', 'montrer', 'parler', 'reflechir', 'rire', 'prier_non'];

/** @param {{ R: object, gens: object[], scenes: object[], disparaitre: Function, placer: Function, rentrer: Function, voulu: Function }} v prises sur la vie de la ville */
export function creerSeuils(ctx, combien = 40) {
  const alea = creerHasard(6021), groupes = [], gens = [];
  for (let i = 0; i < combien; i++) {
    const T = TABLEAUX[ORDRE[i % TABLEAUX.length]], G = { T, gens: [], lieu: null, objet: null, plages: T.h.map((h) => h + (alea() - 0.5) * 0.7) };
    for (const p of T.gens) {
      // D'un groupe à l'autre, on change d'habits : jamais deux fois les mêmes voisines
      const tour = Math.floor(i / TABLEAUX.length), habit = p.habit >= 8 && p.habit <= 13 ? 8 + ((p.habit - 8 + tour * 2) % 6) : p.habit < 8 ? (p.habit + tour * 3) % 8 : p.habit;
      const g = fiche({ role: 'riverain', tenue: habit >= 8 && habit <= 13 ? 'femme' : habit < 8 ? 'marchand' : habit === M.enfant || habit === M.fillette ? 'gamin' : 'porteur', habit, plages: G.plages, allure: 1, cote: 0.4 });
      g.tient = p.tient ?? null; g.debout = g.tient === 'balayer'; G.gens.push(g); gens.push(g);
      g.seuilH = { type: 'seuil', x: 0, z: 0, ax: 0, az: 0, angle: 0, noeud: 0, pris: null, siege: p.assis ?? false, seul: T.gens.length === 1 };
    }
    groupes.push(G);
  }

  let V = null, lieux = [], tour = 0, attente = 0, cx = 1e9, cz = 1e9;
  /** Hauteur du banc de pierre posé là contre le mur, ou 0. */
  function banc(x, z, ux, uz) { const c = ctx.collisions, h = c.sol(x, 12.4, z, 0.3) - 12; if (h < 0.34 || h > 0.62) return 0; for (const u of [-0.7, 0.7]) if (Math.abs(c.sol(x + ux * u, 12.4, z + uz * u, 0.3) - 12 - h) > 0.04) return 0; return h; }
  const libreEn = (l, u, v) => { const x = l.x + l.dz * u + l.dx * v, z = l.z - l.dx * u + l.dz * v, c = ctx.collisions; return c.libre(x, c.sol(x, 12.1, z, 0.3) + 0.05, z, 0.24, 1.5); };
  const portePres = (l) => V.R.portes.some((p) => Math.hypot(p.x - l.x, p.z - l.z) < 0.9);
  const ecarte = (x, z, d) => (x > 14 && x < 57 && z > -28 && z < 92) || lieux.some((l) => Math.hypot(l.x - x, l.z - z) < d) || V.scenes.some((S) => Math.hypot(S.x - x, S.z - z) < 9);
  /** Le long de chaque rue, tous les sept mètres environ, un bout de mur où l'on tient à l'aise sans boucher le passage. */
  function relever() {
    const { R } = V, poses = (ctx.tunis?.decors?.debord?.poses ?? []).filter((p) => DEBALLAGES[p.nom]);
    // D'abord devant les déballages : une échoppe sans personne a l'air abandonnée
    for (const p of poses) {
      const E = DEBALLAGES[p.nom], dx = Math.sin(p.a), dz = Math.cos(p.a), v = E.d * p.sz + 0.32, l = { x: p.x + dx * v, z: p.z + dz * v, dx, dz, angle: p.a, y: 0, pris: null, noeud: R.proche(p.x, p.z), banc: 0, etal: true };
      if (ecarte(l.x, l.z, 6.5)) continue; let ok = true; for (const u of [-0.6, 0, 0.6]) for (const q of [0, 0.45, 1.3]) if (!libreEn(l, u, q)) ok = false; // on passe encore devant eux
      if (ok && !portePres(l)) { l.y = ctx.collisions.sol(l.x, 12.1, l.z, 0.3); lieux.push(l); }
    }
    const dansEtal = (l) => poses.some((p) => { const E = DEBALLAGES[p.nom], x = l.x - p.x, z = l.z - p.z, s = Math.sin(p.a), c = Math.cos(p.a); return Math.abs(x * c - z * s) < E.l / 2 + 0.75 && x * s + z * c > -0.5 && x * s + z * c < E.d * p.sz + 0.2; });
    const o = { x: 0, y: 13, z: 0 }, d = { x: 0, y: 0, z: 0 }, c = ctx.collisions;
    for (const [a, b] of R.segments) {
      const L = Math.hypot(R.X[b] - R.X[a], R.Z[b] - R.Z[a]); if (L < 4) continue; const tx = (R.X[b] - R.X[a]) / L, tz = (R.Z[b] - R.Z[a]) / L;
      for (let essai = 0, poses = 0, s = alea() < 0.5 ? 1 : -1; essai < 14 && poses < 3; essai++, s = -s) {
        const t = L * (0.08 + 0.84 * alea()); o.x = R.X[a] + tx * t; o.z = R.Z[a] + tz * t; d.x = tz * s; d.z = -tx * s;
        if (ecarte(o.x, o.z, 6.5)) continue;
        const m = c.rayon(o, d, 5); d.x = -d.x; d.z = -d.z; const e = c.rayon(o, d, 5); if (m > 4.6 || m + e < 2.5) continue;
        const l = { x: o.x - d.x * (m - 0.42), z: o.z - d.z * (m - 0.42), dx: d.x, dz: d.z, angle: Math.atan2(d.x, d.z), y: 0, pris: null, noeud: a };
        let ok = true; for (const u of [-0.75, 0, 0.75]) for (const v of [0, 0.45]) if (!libreEn(l, u, v)) ok = false;
        const h = banc(l.x - l.dx * 0.12, l.z - l.dz * 0.12, l.dz, -l.dx); l.banc = h; if (h) ok = c.libre(l.x, 12 + h + 0.05, l.z, 0.2, 0.9);
        if (!ok || dansEtal(l) || portePres(l)) continue;
        l.y = h ? 12 : c.sol(l.x, 12.1, l.z, 0.3); lieux.push(l); poses++;
      }
    }
  }
  const cache = (g) => g.etat === ABSENT || !V.R.vu(g.x, g.y, g.z);
  function tousCaches(G) { for (let i = 0; i < G.gens.length; i++) if (!cache(G.gens[i])) return false; return true; }
  function asseoir(g) { const h = g.seuilH; V.disparaitre(g); V.placer(g, h.x, h.z); g.angle = h.angle; g.halte = h; h.pris = g; g.etat = HALTE; g.assis = h.siege; g.duree = 1e9; g.tGeste = 1 + alea() * 4; }
  function vider(G) { for (const g of G.gens) V.disparaitre(g); if (G.lieu) G.lieu.pris = null; G.lieu = null; if (G.objet) G.objet.visible = false; }
  /** Le seuil libre le plus proche que le joueur ne voit pas encore. */
  function installer(G, force) {
    let m = null, dm = PORTEE; const c = ctx.joueur.position;
    for (let i = 0; i < lieux.length; i++) { const l = lieux[i]; if (l.pris || (l.banc && (G.gens.length > 2 || G.gens[0].debout))) continue; const d = Math.hypot(l.x - c.x, l.z - c.z); if (d < dm && d > (force ? 4 : 9) && (force || !V.R.vu(l.x, l.y, l.z))) { dm = d; m = l; } }
    if (!m) return;
    for (const g of G.gens) if (g.etat !== ABSENT) V.disparaitre(g);
    m.pris = G; G.lieu = m;
    G.T.gens.forEach((p, i) => { const h = G.gens[i].seuilH, v = m.banc ? -0.1 : p.v; h.x = m.x + m.dz * p.u + m.dx * v; h.z = m.z - m.dx * p.u + m.dz * v; h.siege = m.banc || p.assis || false; h.ax = h.x + m.dx * 0.7; h.az = h.z + m.dz * 0.7; h.angle = m.angle + p.a * (m.banc ? 0.45 : 1); h.noeud = m.noeud; asseoir(G.gens[i]); });
    const q = G.objet; if (q) { const [, u, v] = G.T.objet; q.position.set(m.x + m.dz * u + m.dx * v, m.y, m.z - m.dx * u + m.dz * v); q.rotation.y = m.angle; q.visible = !m.banc; }
  }

  return {
    gens, groupes, get lieux() { return lieux; },
    /** À appeler une fois la ville prête. */
    brancher(prises) {
      V = prises; relever();
      for (const G of groupes) if (G.T.objet) { G.objet = fabriquerObjet(G.T.objet[0], G.T.objet[3]); G.objet.visible = false; ctx.scene.add(G.objet); }
    },
    /** L'heure ou le lieu a sauté : chacun est à sa place d'un coup. */
    peupler() { const p = ctx.joueur.position; cx = p.x; cz = p.z; for (const G of groupes) vider(G); for (const G of groupes) if (V.voulu(G.gens[0])) installer(G, true); },
    maj(dt) {
      const p = ctx.joueur.position, saut = Math.hypot(p.x - cx, p.z - cz) > 25; cx = p.x; cz = p.z; if (saut) { this.peupler(); return; }
      if ((attente -= dt) > 0) return; attente = 0.12; const G = groupes[(tour = (tour + 1) % groupes.length)], oui = V.voulu(G.gens[0]);
      if (!G.lieu) { if (oui && tousCaches(G)) installer(G, false); return; }
      const loin = Math.hypot(G.lieu.x - p.x, G.lieu.z - p.z) > PORTEE + 10;
      if ((loin || !oui) && tousCaches(G) && !V.R.vu(G.lieu.x, G.lieu.y, G.lieu.z)) { vider(G); return; }
      for (let i = 0; i < G.gens.length; i++) {
        const g = G.gens[i];
        if (!oui) { if (g.etat === HALTE || (g.etat === RENTRE && !g.n)) V.rentrer(g); } else if (g.halte !== g.seuilH && g.halte?.type !== 'public' && cache(g) && !V.R.vu(g.seuilH.x, G.lieu.y, g.seuilH.z)) asseoir(g); // parti voir un attroupement, il revient
      }
    },
    /** Petits gestes de conversation. */
    causer: CAUSER,
    liberer() { for (const G of groupes) G.objet?.removeFromParent(); lieux = []; },
  };
}
