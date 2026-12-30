/**
 * Comment une bête passe son temps : manger, lever la tête, changer de place, jouer, boire, dormir, partir.
 * Le groupe pense quatre fois par seconde (`penser`) ; chaque bête bouge à chaque image utile (`mouvoir`).
 */
import { amortir, amortirAngle } from '../coeur/hasard.js';
import { dansHeures } from './especes.js';

export const ETAT = { paitre: 0, marcher: 1, veiller: 2, fuir: 3, voler: 4, dormir: 5, serrer: 6 };
const TAU = Math.PI * 2;

/** @param monde { terrain, collisions, hauteur(x, z), convient(E, x, z), h, ctx, signaler(g, x, z) } */
export function creerConduite(monde) {
  const { ctx, h, convient, hauteur } = monde, J = () => ctx.joueur;
  const aller = (m, x, z) => { m.cx = x; m.cz = z; };

  /** Une place libre près du centre du groupe. */
  function flaner(m, r) {
    const g = m.g, E = g.E;
    for (let k = 0; k < 4; k++) { const a = h() * TAU, d = r * Math.sqrt(h()), x = g.x + Math.sin(a) * d, z = g.z + Math.cos(a) * d; if (convient(E, x, z)) { aller(m, x, z); return true; } }
    return false;
  }
  /** Ce qu'elle fait ensuite, tirée au sort selon son espèce et l'humeur du groupe. */
  function choisir(m) {
    const g = m.g, E = g.E, u = h();
    if (g.sommeil) { m.etat = ETAT.dormir; m.t = 20 + h() * 30; return; }
    if (g.alerte > 0) { m.etat = ETAT.veiller; m.t = 1.5 + h() * 3; return; }
    if (E.joue && g.n > 1 && u < E.joue && !g.proie) { const o = g.membres[Math.floor(h() * g.n)]; if (o !== m) { m.etat = ETAT.marcher; m.jeu = o; m.t = 2 + h() * 3; return; } }
    if (u < (E.veille ?? 0.2)) { m.etat = ETAT.veiller; m.t = 2 + h() * 6; return; }
    if (u < (E.veille ?? 0.2) + (E.broute ?? 0.3)) { m.etat = ETAT.paitre; m.t = 4 + h() * 11; return; }
    m.jeu = null; if (flaner(m, g.etale)) { m.etat = ETAT.marcher; m.t = 24; } else { m.etat = ETAT.paitre; m.t = 3; }
  }

  /** Le groupe part : à tire-d'aile s'il en a, sinon au galop, chacun avec son petit retard. */
  function fuir(g, mx, mz, force = 1) {
    if (!g.n) return; const E = g.E; g.alerte = 14; g.proie = null; if (g.enFuite > 0) return; g.enFuite = 7;
    if (E.serre) { for (let i = 0; i < g.n; i++) { g.membres[i].etat = ETAT.serrer; g.membres[i].t = 6 + h() * 5; } return; }
    const a0 = Math.atan2(g.x - mx, g.z - mz), l0 = E.vol ? 90 + h() * 120 : E.mur ? 14 : Math.max(26, E.fuite[2] * 1.5); let ok = false;
    for (let k = 0; k < 14 && !ok; k++) { const a = a0 + (k % 2 ? -1 : 1) * k * 0.16 + (h() - 0.5) * 0.3, l = l0 * (1 + 0.12 * k), x = g.x + Math.sin(a) * l, z = g.z + Math.cos(a) * l; if (convient(E, x, z)) { g.x = x; g.z = z; ok = true; } }
    if (!ok) { g.x += Math.sin(a0) * (E.vol ? 520 : l0); g.z += Math.cos(a0) * (E.vol ? 520 : l0); g.parti = !!E.vol; }
    for (let i = 0; i < g.n; i++) {
      const m = g.membres[i], a = h() * TAU, r = g.etale * 0.6 * Math.sqrt(h()); aller(m, g.x + Math.sin(a) * r, g.z + Math.cos(a) * r); m.jeu = null;
      m.delai = h() * (E.vol ? 0.45 : 0.3) / force; m.etat = E.vol ? ETAT.voler : ETAT.fuir; m.t = 40; m.haut = E.vol ? 4 + h() * 6 + E.h * 3 : 0; m.montee = 0.8 + h() * 0.5;
    }
    monde.signaler(g, mx, mz);
  }

  /** Quatre fois par seconde : qui approche, est-ce l'heure de boire, la proie est-elle là ? */
  function penser(g, dt, groupes) {
    const E = g.E, j = J().position, v = J().vitesse, vite = v ? Math.hypot(v.x, v.z) : 0, heure = ctx.temps.heure, monte = J().aCheval;
    g.alerte -= dt; g.enFuite -= dt; g.sommeil = !!E.dort && dansHeures(heure, E.dort) && g.alerte <= 0;
    let F = monte ? E.fuite[2] * (vite < 2.5 ? 0.7 : 1) : vite > 3 ? E.fuite[1] : E.fuite[0] * (vite < 0.2 ? 0.75 : vite < 1.2 ? 0.8 : 1);
    if (ctx.ciel?.nuit > 0.5 && ctx.lanterne?.allumee) F *= 1.4;
    if (g.sommeil) F *= 0.7;
    // Le plus proche du joueur donne l'alerte pour tous
    let d2 = 1e12; for (let i = 0; i < g.n; i++) { const m = g.membres[i], e = (m.x - j.x) ** 2 + (m.z - j.z) ** 2; if (e < d2) d2 = e; }
    const d = Math.sqrt(d2); g.dj = d;
    if (g.paisible) return; // une bête invitée pour une scène ne s'effraie pas
    if (Math.abs(j.y - g.membres[0].y) < 30) { if (d < F) { fuir(g, j.x, j.z); return; } if (d < F * 1.7 && vite > 0.3) { if (g.alerte < 2) for (let i = 0; i < g.n; i++) { const m = g.membres[i]; if (m.etat <= ETAT.marcher && h() < 0.75) { m.etat = ETAT.veiller; m.t = 2 + h() * 3; m.jeu = null; } } g.alerte = Math.max(g.alerte, 3); } }
    // Les voyageurs aussi font lever les oiseaux : un vol soudain annonce quelqu'un
    const gens = ctx.pnj?.foule?.campagne?.gens;
    if (gens?.length && !E.mur) for (let k = 0; k < 8; k++) { const p = gens[g.oeil = (g.oeil + 1) % gens.length]; if (p.visible && p.x !== undefined && (p.x - g.x) ** 2 + (p.z - g.z) ** 2 < (E.fuite[0] * 0.55 + 3) ** 2) { fuir(g, p.x, p.z, 0.7); return; } }
    if (g.enFuite > 0) return;
    // Boire, à heure fixe
    if (E.boit) {
      const oui = dansHeures(heure, E.boit); if (oui && g.eau === undefined) g.eau = chercherEau(g);
      if (oui !== g.boit && (g.eau || !oui)) { g.boit = oui; const but = oui ? g.eau : g.gite; g.x = but.x; g.z = but.z; g.etale = oui ? Math.min(6, E.etale) : E.etale; for (let i = 0; i < g.n; i++) { const m = g.membres[i]; m.jeu = null; if (flaner(m, g.etale)) { m.etat = ETAT.marcher; m.t = 200; m.delai = h() * 4; } } }
    }
    // Chasser : approcher bas, puis courir ; la proie le voit venir le plus souvent
    if (E.chasse) {
      g.faim -= dt; if (g.proie && (!g.proie.actif || g.proie.enFuite > 0 && g.faim < 0)) { g.proie = null; g.faim = 40 + h() * 90; g.x = g.membres[0].x; g.z = g.membres[0].z; }
      if (!g.proie && g.faim < 0) { g.faim = 15; for (let i = 0; i < groupes.length; i++) { const q = groupes[i]; if (q.actif && E.chasse.includes(q.E.nom) && (q.x - g.x) ** 2 + (q.z - g.z) ** 2 < 170 ** 2) { g.proie = q; g.faim = 26; break; } } }
      if (g.proie) { const q = g.proie.membres[0], e = Math.hypot(q.x - g.membres[0].x, q.z - g.membres[0].z); for (let i = 0; i < g.n; i++) { const m = g.membres[i]; m.etat = e < 26 ? ETAT.fuir : ETAT.marcher; m.jeu = null; m.t = 6; aller(m, q.x + (i - 1) * 3, q.z + (i % 2) * 3); } if (e < 17) fuir(g.proie, g.membres[0].x, g.membres[0].z, 1.4); }
    }
  }
  function chercherEau(g) {
    for (let r = 20; r < 330; r += 22) for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU + r, x = g.x + Math.sin(a) * r, z = g.z + Math.cos(a) * r; if (ctx.terrain.niveauEau(x, z) - hauteur(x, z) > 0.05) { const f = (r - 5) / r, X = g.x + Math.sin(a) * r * f, Z = g.z + Math.cos(a) * r * f; if (convient(g.E, X, Z, true)) return { x: X, z: Z }; } }
    return null;
  }

  function mouvoir(m, dt, d) {
    const g = m.g, E = g.E; m.t -= dt; m.temps += dt; if (m.delai > 0) { m.delai -= dt; if (m.etat === ETAT.voler || m.etat === ETAT.fuir || m.etat === ETAT.marcher) { m.v = amortir(m.v, 0, 6, dt); m.e.vitesse = m.v; return; } }
    if (m.etat === ETAT.voler) return voler(m, dt);
    let but = 0;
    if (m.etat === ETAT.marcher || m.etat === ETAT.fuir) {
      if (m.jeu) { m.cx = m.jeu.x; m.cz = m.jeu.z; }
      const ex = m.cx - m.x, ez = m.cz - m.z, l = Math.hypot(ex, ez), cap = Math.atan2(ex, ez);
      if (l < (m.jeu ? 1.2 * E.h + 0.5 : 0.3 + E.h * 0.4) || m.t < 0) { m.jeu = null; m.etat = m.etat === ETAT.fuir ? ETAT.veiller : ETAT.paitre; m.t = 1 + h() * 4; } else {
        const loin = m.etat === ETAT.fuir ? E.course * m.allant : m.jeu ? Math.min(E.course * 0.5, 4.5) : g.boit && l > 25 ? E.pas * 1.6 : E.pas;
        const ecart = Math.abs(((cap - m.angle + 9.42478) % TAU) - Math.PI); but = Math.min(loin, 0.25 + l * 1.4) * Math.max(0.18, Math.cos(Math.min(1.5, ecart)));
        // En fuite, on ne court pas tout droit
        const zig = m.etat === ETAT.fuir && l > 12 ? 0.35 * Math.sin(m.temps * (E.h < 0.5 ? 3.2 : 1.3) + m.graine * 3) : 0; m.angle = amortirAngle(m.angle, cap + zig, m.etat === ETAT.fuir ? 5 : 2.6, dt);
      }
    } else if (m.t < 0) { if (m.etat === ETAT.serrer && g.dj < E.fuite[0] * 1.6) m.t = 3; else choisir(m); }
    if (m.etat === ETAT.veiller && g.alerte > 0) { const j = J().position; m.angle = amortirAngle(m.angle, Math.atan2(j.x - m.x, j.z - m.z) + m.biais, 1.1, dt); }
    const avant = m.angle; m.v = amortir(m.v, but, but > m.v ? 2.4 : 5, dt);
    if (m.v > 0.004) {
      const nx = m.x + Math.sin(m.angle) * m.v * dt, nz = m.z + Math.cos(m.angle) * m.v * dt;
      if (d < 55 && !monde.collisions.libre(nx, m.y + 0.12, nz, E.h * 0.3, E.h * 0.8)) { m.v *= 0.3; const a = m.angle + (m.graine & 1 ? 1 : -1) * (0.9 + h()); if (m.etat === ETAT.fuir) aller(m, m.x + Math.sin(a) * 14, m.z + Math.cos(a) * 14); else { aller(m, m.x + Math.sin(a) * 3, m.z + Math.cos(a) * 3); if (++m.bloque > 6) { m.etat = ETAT.paitre; m.t = 5; m.bloque = 0; } } m.angle = amortirAngle(m.angle, a, 6, dt); }
      else { m.x = nx; m.z = nz; m.dist += m.v * dt; m.bloque = 0; }
    }
    // Bonds sur place des gazelles : elles montrent qu'elles vous ont vu
    m.sol = monde.solDe(E, m.x, m.z, m.y);
    if (m.alt > 0 || m.vy > 0) { m.vy -= 9.8 * dt; m.alt = Math.max(0, m.alt + m.vy * dt); if (!m.alt) m.vy = 0; } else if (E.bondit && m.etat === ETAT.fuir && m.v > 7 && h() < dt * 0.7) { m.vy = 2.8 + h() * 1.2; m.alt = 0.01; }
    m.y = m.sol + m.alt; m.e.vitesse = m.v; m.e.auSol = m.alt <= 0; m.e.vy = m.vy; m.e.tourne = dt > 0 ? (m.angle - avant) / dt : 0; if (Math.abs(m.e.tourne) > 5) m.e.tourne = 0;
  }

  function voler(m, dt) {
    const g = m.g, E = g.E, ex = m.cx - m.x, ez = m.cz - m.z, l = Math.hypot(ex, ez), cap = Math.atan2(ex, ez), avant = m.angle;
    m.angle = amortirAngle(m.angle, cap + 0.25 * Math.sin(m.temps * 0.9 + m.graine) * Math.min(1, l / 40), l < 14 ? 4 : 1.8, dt);
    m.v = amortir(m.v, l < 10 ? 1.5 + l * 0.35 : E.vol * m.allant, l < 10 ? 2.6 : 1.5, dt); m.x += Math.sin(m.angle) * m.v * dt; m.z += Math.cos(m.angle) * m.v * dt;
    m.sol = Math.max(monde.solDe(E, m.x, m.z, m.y), ctx.terrain.niveauEau(m.x, m.z)); const vise = l < 45 ? m.haut * Math.min(1, l / 45) : m.haut, a = m.alt; m.alt = amortir(m.alt, vise, m.montee, dt);
    m.y = m.sol + m.alt; m.vy = dt > 0 ? (m.alt - a) / dt : 0; m.roulis = amortir(m.roulis, Math.max(-0.9, Math.min(0.9, dt > 0 ? (-(m.angle - avant) / dt) * 0.55 : 0)), 3, dt); if (Math.abs(m.angle - avant) > 3) m.roulis = 0;
    const effort = m.vy > 0.3 || l < 12 ? 1 : 0.55 + 0.3 * Math.sin(m.temps * 1.3 + m.graine); m.bat = amortir(m.bat, effort, 3, dt); m.phase += dt * monde.battre(E) * (0.75 + 0.4 * m.bat);
    if (l < 1.4 && !g.parti) { m.etat = ETAT.veiller; m.t = 2 + h() * 4; m.v = Math.min(m.v, E.pas); m.alt = 0; m.vy = 0; m.roulis = 0; m.y = monde.solDe(E, m.x, m.z, m.y); m.e.auSol = true; }
  }
  return { penser, mouvoir, fuir, choisir, flaner };
}
