// Ce qui bouge dans l'herbe et au bord de l'eau : cigognes qui marchent puis s'envolent, lézards sur les pierres chaudes, sauterelles sous les pas. [P]
import { amortir, amortirAngle, creerHasard } from '../../coeur/hasard.js';
import { creerCigogne, creerMenues } from '../campagne_betes.js';

const PRES = [[-112, 400], [-60, 300], [-460, 610], [380, 120], [-150, -560], [520, 690], [-280, 540], [330, -170]];
export function creerPetiteFaune(ctx, reserve) {
  const h = creerHasard(909), H = ctx.terrain.hauteur, cigognes = Array.from({ length: 1 /* septembre : les autres sont parties, une attardée */ }, (_, i) => { const b = reserve.preparer(creerCigogne({ graine: i + 1, detail: 1 })); if (!i) for (const k of [2, 1, 0]) b.reglerDetail?.(k); return { b, x: 0, y: 0, z: 0, angle: 0, vol: 0, v: 0, cx: 0, cz: 0, haut: 0, attente: h() * 5, etat: { vitesse: 0, tourne: 0, auSol: true }, retard: 0 }; });
  const lezards = creerMenues(10, 'lezard'), sauterelles = creerMenues(26, 'sauterelle'); ctx.scene.add(lezards.objet, sauterelles.objet);
  let pre = null, tick = 0;
  function poserCigognes(p) { pre = p; cigognes.forEach((c, i) => { const a = h() * 6.283, r = 3 + h() * 9; c.x = c.cx = p[0] + Math.sin(a) * r; c.z = c.cz = p[1] + Math.cos(a) * r; c.vol = c.haut = 0; c.angle = h() * 6.283; c.b.groupe.visible = i < 3 || h() < 0.5; }); }
  function maCigogne(c, dt, i, cam, j) {
    const d = Math.hypot(c.x - cam.x, c.z - cam.z), dx = c.x - j.x, dz = c.z - j.z, dj = Math.hypot(dx, dz), vite = Math.hypot(ctx.joueur.vitesse?.x ?? 0, ctx.joueur.vitesse?.z ?? 0) > 3; c.attente -= dt;
    // Elle garde ses distances : dix mètres à pied, vingt au galop, puis elle s'envole et se repose plus loin.
    if (!c.vol && dj < (vite ? 19 : 9)) { c.vol = 1; const a = Math.atan2(dx, dz) + (h() - 0.5), l = 42 + h() * 24; c.cx = c.x + Math.sin(a) * l; c.cz = c.z + Math.cos(a) * l; if (H(c.cx, c.cz) < 0.3) { c.cx = c.x + Math.sin(a + 1.6) * l; c.cz = c.z + Math.cos(a + 1.6) * l; } }
    const ex = c.cx - c.x, ez = c.cz - c.z, l = Math.hypot(ex, ez);
    if (c.vol) { c.angle = amortirAngle(c.angle, Math.atan2(ex, ez), 2.4, dt); c.v = amortir(c.v, l < 6 ? 3 : 8.5, 1.6, dt); c.haut = amortir(c.haut, l < 16 ? l * 0.35 : 7, 1.1, dt); if (l < 1.6) { c.vol = 0; c.v = 0.6; c.cx = c.x; c.cz = c.z; c.attente = 4; } } else {
      c.haut = amortir(c.haut, 0, 4, dt); if (c.attente < 0) { c.attente = 4 + h() * 9; const a = h() * 6.283; if (Math.hypot(c.x - pre[0], c.z - pre[1]) < 90) { c.cx = c.x + Math.sin(a) * 4; c.cz = c.z + Math.cos(a) * 4; } }
      const v = l > 0.3 ? 0.55 : 0; if (v) c.angle = amortirAngle(c.angle, Math.atan2(ex, ez), 2.5, dt); c.v = amortir(c.v, v, 4, dt);
    }
    c.x += Math.sin(c.angle) * c.v * dt; c.z += Math.cos(c.angle) * c.v * dt; c.y = Math.max(H(c.x, c.z), 0) + c.haut; c.etat.vitesse = c.vol ? 0 : c.v; c.etat.auSol = !c.vol; reserve.poser(c.b, c, dt, d); 
  }
  /** Lézards et sauterelles naissent dans l'herbe à quelques mètres, là où l'œil ne les distingue pas encore. */
  function semer(m, j, r0, r1) { const a = h() * 6.283, r = r0 + h() * (r1 - r0); m.x = j.x + Math.sin(a) * r; m.z = j.z + Math.cos(a) * r; m.y = H(m.x, m.z); m.visible = m.y > 0.5 && ctx.collisions.libre(m.x, m.y + 0.1, m.z, 0.05, 0.1); m.angle = h() * 6.283; m.vx = m.vy = m.vz = 0; m.attente = 1 + h() * 6; }
  return {
    cigognes, lezards, sauterelles,
    maj(dt) {
      tick++; const cam = ctx.camera.position, j = ctx.joueur.position, heure = ctx.temps.heure, jour = heure > 6 && heure < 19.4, dehors = Math.abs(j.x) > 172 || Math.abs(j.z) > 152;
      if (tick % 20 === 0) { let p = null, dm = 240; for (const q of PRES) { const d = Math.hypot(q[0] - cam.x, q[1] - cam.z); if (d < dm && d > 0) { dm = d; p = q; } } if (p !== pre && (!pre || Math.hypot(pre[0] - cam.x, pre[1] - cam.z) > 250)) { if (p && jour) poserCigognes(p); else if (pre) { pre = null; for (const c of cigognes) c.b.groupe.visible = false; } } if (pre && !jour && dm > 130) { pre = null; for (const c of cigognes) c.b.groupe.visible = false; } }
      if (pre) for (let i = 0; i < cigognes.length; i++) if (cigognes[i].b.groupe.visible) maCigogne(cigognes[i], Math.min(dt, 0.1), i, cam, j);
      lezards.objet.visible = sauterelles.objet.visible = false; if (!dehors || !jour || j.y > H(j.x, j.z) + 3) return;
      for (const m of lezards.membres) {
        const dx = m.x - j.x, dz = m.z - j.z, d = Math.hypot(dx, dz); m.attente -= dt; if (d > 15 || !m.t) { m.t = 1; semer(m, j, 8, 14); continue; }
        // Immobile, puis une course brève ; il file dès qu'on approche
        if (d < 2.6 && m.vz < 1) { m.angle = Math.atan2(dx, dz) + (h() - 0.5) * 1.2; m.vz = 2.6; m.attente = 0.9; } else if (m.attente < 0) { if (m.vz > 0) { m.vz = 0; m.attente = 2 + h() * 6; } else { m.angle += (h() - 0.5) * 3; m.vz = 1.1; m.attente = 0.3 + h() * 0.5; } }
        if (m.vz) { m.x += Math.sin(m.angle) * m.vz * dt; m.z += Math.cos(m.angle) * m.vz * dt; m.y = H(m.x, m.z); }
      }
      for (const m of sauterelles.membres) {
        const dx = m.x - j.x, dz = m.z - j.z, d = Math.hypot(dx, dz), sol = H(m.x, m.z); m.attente -= dt; if (d > 9 || !m.t) { m.t = 1; semer(m, j, 3.5, 8.5); continue; }
        if (m.vy || m.y > sol + 0.01) { m.vy -= 9 * dt; m.x += m.vx * dt; m.z += m.vz * dt; m.y += m.vy * dt; if (m.y <= H(m.x, m.z)) { m.y = H(m.x, m.z); m.vx = m.vy = m.vz = 0; } } else if (d < 1.9 || m.attente < 0) { const a = d < 1.9 ? Math.atan2(dx, dz) + (h() - 0.5) * 1.4 : h() * 6.283, f = d < 1.9 ? 1 : 0.5; m.angle = a; m.vx = Math.sin(a) * 2.6 * f; m.vz = Math.cos(a) * 2.6 * f; m.vy = (2.6 + h()) * f; m.y += 0.02; m.attente = 3 + h() * 9; }
      }
      lezards.ecrire(); sauterelles.ecrire();
    },
    liberer() { lezards.objet.removeFromParent(); sauterelles.objet.removeFromParent(); },
  };
}
