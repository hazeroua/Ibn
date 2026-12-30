// Troupeaux : les bêtes paissent, dérivent, une s'éloigne toujours, et le chien va la chercher. Un seul lot de moutons sert le pré le plus proche. [P]
import { amortir, amortirAngle, creerHasard } from '../../coeur/hasard.js';
import { MODELES as M } from '../ville/habitants.js';

const NB = 14, VU = 230;
/** Prés : centre, rayon parcouru. `fixe` : un enclos ou un abreuvoir ; `nb` bêtes seulement, serrées sur `ecart` mètres, de jour comme de nuit. `berger` : habit du berger, ou null si le récit y tient déjà quelqu'un. */
const PRES = [
  { x: 306, z: 292, r: 26, berger: 18, voix: 'Le berger' }, { x: -285, z: 262, r: 20, berger: null }, { x: -150, z: -432, r: 24, berger: M.grand, voix: 'Le petit berger' }, { x: -340, z: 520, r: 26, berger: 18, voix: 'Le berger' },
  { x: 700, z: -262, r: 28, berger: 18, voix: 'Le berger' }, { x: 560, z: 770, r: 26, berger: M.grand, voix: 'Le petit berger' }, { x: -610, z: 742, r: 24, berger: 18, voix: 'Le berger' },
  { x: -409.5, z: 654.5, r: 0, berger: null, fixe: true, nb: 7, ecart: 3.2 }, { x: 678, z: 906, r: 0, berger: null, fixe: true, nb: 11, ecart: 4.6 }, { x: -195, z: -658, r: 0, berger: null, fixe: true, nb: 6, ecart: 3 }, // l'abreuvoir du Vieux Puits, l'enclos des nomades, le village
];
const MOTS = ['Il manque toujours un mouton. Le tien, c’est lequel ?', 'Le chien travaille, moi je pense. On est payés pareil.', 'Passe au large, la brune donne des coups de tête.'];

export function creerTroupeaux(ctx, corps, reserve, chiens, fiche, dire) {
  const h = creerHasard(271), H = ctx.terrain.hauteur, moutons = Array.from({ length: NB }, (_, i) => ({ b: reserve.fabriquerMouton(i), x: 0, z: 0, y: 0, angle: 0, cx: 0, cz: 0, v: 0, a: h() * 6.283, r: Math.sqrt((i + 0.6) / NB), attente: h() * 6, broute: true, etat: { vitesse: 0, tourne: 0 }, retard: 0, peur: 0 }));
  const chien = { b: chiens, x: 0, z: 0, y: 0, angle: 0, cx: 0, cz: 0, v: 0, etat: { vitesse: 0, tourne: 0 }, retard: 0 }, gens = PRES.filter((p) => p.berger !== null).map((p) => { const g = fiche({ role: 'voyageur', tenue: 'voyageur', habit: p.berger, voix: p.voix }); g.tient = 'baton'; p.g = g; return g; });
  for (const p of PRES) { p.x0 = p.x; p.z0 = p.z; if (H(p.x, p.z) < 0.8) p.noye = true; }
  const nbDe = (p) => p.nb ?? NB, large = (p) => p.ecart ?? 9;
  let actuel = null, tick = 0, t = 0, brebis = -1, temps = 0, salue = -99;
  function installer(p) {
    actuel = p; t = 6; brebis = -1; p.cx = p.x0; p.cz = p.z0;
    for (let i = 0; i < nbDe(p); i++) { const m = moutons[i]; m.r = Math.sqrt((i + 0.6) / nbDe(p)); m.x = m.cx = p.cx + Math.sin(m.a) * m.r * large(p); m.z = m.cz = p.cz + Math.cos(m.a) * m.r * large(p); m.angle = h() * 6.283; m.b.groupe.visible = true; m.b.brouter(true); }
    chien.x = chien.cx = p.cx + large(p) + (p.fixe ? 1.6 : -1); chien.z = chien.cz = p.cz + 3; chien.b.groupe.visible = true; if (p.g) { const g = p.g; g.x = p.cx + 9; g.z = p.cz + 1.6; g.sx = g.x; g.sz = g.z; g.etat = 1; g.visible = true; g.vitesse = 0; }
  }
  function quitter() { for (const m of moutons) m.b.groupe.visible = false; chien.b.groupe.visible = false; if (actuel.g) { corps.rendre(actuel.g); actuel.g.etat = 0; actuel.g.visible = false; } actuel = null; }
  function avancer(m, vmax, dt, d, i) {
    const dx = m.cx - m.x, dz = m.cz - m.z, l = Math.hypot(dx, dz), v = l > 0.25 ? Math.min(vmax, l * 1.4) : 0, av = m.angle; if (v > 0.03) m.angle = amortirAngle(m.angle, Math.atan2(dx, dz), 4.5, dt);
    m.v = amortir(m.v, v, 5, dt); m.x += Math.sin(m.angle) * m.v * dt; m.z += Math.cos(m.angle) * m.v * dt; m.retard += dt; if ((tick + i) % (d < 26 ? 1 : d < 80 ? 2 : 5)) { m.b.groupe.position.x = m.x; m.b.groupe.position.z = m.z; return l; }
    m.y = d < 60 ? ctx.collisions.sol(m.x, H(m.x, m.z) + 0.5, m.z, 0.5) : H(m.x, m.z); m.etat.vitesse = m.v; m.etat.tourne = Math.max(-3, Math.min(3, (m.angle - av) / (dt || 1))); reserve.poser(m.b, m, Math.min(0.1, m.retard), d); m.retard = 0; return l;
  }
  return {
    gens, moutons, chien, pres: PRES, get actuel() { return actuel; },
    maj(dt) {
      tick++; temps += dt; const c = ctx.camera.position, j = ctx.joueur, jp = j.position, heure = ctx.temps.heure, jour = heure > 5.6 && heure < 19.8;
      if (tick % 15 === 0 || !actuel) { let p = null, dm = VU; for (const q of PRES) { const d = Math.hypot(q.x0 - c.x, q.z0 - c.z); if (!q.noye && d < dm) { dm = d; p = q; } } if (actuel && (!p || (p !== actuel && dm < Math.hypot(actuel.x0 - c.x, actuel.z0 - c.z) - 40) || (!jour && !p.fixe && dm > 110))) quitter(); if (!actuel && p && (jour || p.fixe)) installer(p); }
      if (!actuel) return; const p = actuel; t -= dt; const vj = Math.hypot(j.vitesse?.x ?? 0, j.vitesse?.z ?? 0), effroi = j.aCheval && vj > 4 ? 11 : 2.6;
      // Le pré : on broute, puis on se déplace un peu tous ensemble ; entre-temps, une brebis file à l'anglaise.
      if (t < 0) { if (brebis < 0 && !p.fixe && h() < 0.6) { brebis = Math.floor(h() * NB); const m = moutons[brebis], a = h() * 6.283; m.cx = p.cx + Math.sin(a) * 19; m.cz = p.cz + Math.cos(a) * 19; m.b.brouter(false); t = 12; } else { const a = h() * 6.283, r = p.r * Math.sqrt(h()); brebis = -1; const x = p.x0 + Math.sin(a) * r, z = p.z0 + Math.cos(a) * r; if (Math.abs(H(x, z) - H(p.x0, p.z0)) < 5 && H(x, z) > 0.8) { p.cx = x; p.cz = z; } for (const m of moutons) m.attente = h() * 5; t = 22 + h() * 16; } }
      for (let i = 0; i < nbDe(p); i++) {
        const m = moutons[i], d = Math.hypot(m.x - c.x, m.z - c.z), dx = m.x - jp.x, dz = m.z - jp.z, dj = Math.hypot(dx, dz); m.attente -= dt; m.peur -= dt;
        if (dj < effroi && dj > 0.01) { m.peur = j.aCheval ? 2.2 : 0.7; m.cx = m.x + (dx / dj) * 5; m.cz = m.z + (dz / dj) * 5; m.b.brouter(false); } else if (m.attente < 0 && i !== brebis && m.peur < 0) { m.attente = 5 + h() * 9; const a = m.a + 0.5 * (h() - 0.5); m.cx = p.cx + Math.sin(a) * m.r * large(p) + h() - 0.5; m.cz = p.cz + Math.cos(a) * m.r * large(p) + h() - 0.5; m.b.brouter(h() < 0.8); }
        if (p.fixe) { const ex = m.cx - p.cx, ez = m.cz - p.cz, k = Math.hypot(ex, ez) / large(p); if (k > 1) { m.cx = p.cx + ex / k; m.cz = p.cz + ez / k; } } // même effrayées, elles ne traversent ni la haie ni l'auge
        avancer(m, m.peur > 0 ? 3.6 : i === brebis ? 1.2 : 0.55, dt, d, i);
      }
      // Le chien contourne la fugueuse et la ramène
      const s = brebis >= 0 ? moutons[brebis] : null; let vc = 1.2;
      if (s) { const dx = s.x - p.cx, dz = s.z - p.cz, l = Math.hypot(dx, dz) || 1; if (t < 8.5) { vc = 5.2; chien.cx = s.x + (dx / l) * 1.7; chien.cz = s.z + (dz / l) * 1.7; if (Math.hypot(chien.x - chien.cx, chien.z - chien.cz) < 1.6) { s.cx = p.cx + (dx / l) * 5; s.cz = p.cz + (dz / l) * 5; s.peur = 1; } if (l < 7.5) { brebis = -1; t = 14; } } } else { const g = p.g; chien.cx = (g ? g.x : p.x0) + 1.4; chien.cz = (g ? g.z : p.z0) + 0.9; vc = 2.2; }
      avancer(chien, vc, dt, Math.hypot(chien.x - c.x, chien.z - c.z), 3);
      const g = p.g; if (!g) return; const ax = p.cx + 9, az = p.cz + 1.6, l = Math.hypot(ax - g.x, az - g.z), dj = Math.hypot(g.x - jp.x, g.z - jp.z), va = l > (g.vitesse > 0.1 ? 0.4 : 2) && dj > 4.5 ? 1.05 : 0; g.dCam = Math.hypot(g.x - c.x, g.z - c.z);
      g.angle = amortirAngle(g.angle, va ? Math.atan2(ax - g.x, az - g.z) : dj < 5 ? Math.atan2(jp.x - g.x, jp.z - g.z) : Math.atan2((s ?? p).x - g.x, (s ?? p).z - g.z), 4, dt); g.vitesse = amortir(g.vitesse, va, 5, dt); g.x += Math.sin(g.angle) * g.vitesse * dt; g.z += Math.cos(g.angle) * g.vitesse * dt; g.y = ctx.collisions.sol(g.x, H(g.x, g.z) + 0.5, g.z, 0.5);
      corps.accorder(g, g.dCam, true); if (g.corps) { if (s && t < 11.8 && t + dt >= 11.8) g.corps.humain.geste('montrer'); if (dj < 5 && temps - salue > 70) { salue = temps; g.corps.humain.geste('saluer'); dire(g, MOTS[Math.floor(h() * MOTS.length)], 9); } corps.animer(g, g.dCam, dt, g.tient, dj < 7 ? corps.point(jp.x, jp.y + 1.6, jp.z) : corps.point((s ?? p).x, g.y + 0.6, (s ?? p).z)); }
    },
  };
}
