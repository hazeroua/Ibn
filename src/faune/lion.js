/**
 * Le lion de l'Atlas. On l'entend plusieurs nuits ; on trouve sa trace au matin ; une seule fois, au bord du jour, on le voit, loin, sur la pente.
 * Il n'attaque jamais. Il regarde, et il s'en va. [P]
 */
import * as THREE from 'three';
import { amortir, amortirAngle, creerHasard } from '../coeur/hasard.js';
import { suivreDetail } from '../coeur/detail.js';
import { creerLion } from './corps/carnassiers.js';

/** Un rugissement fabriqué : trois grands souffles graves, puis des grondements qui s'éteignent. Remplacé dès qu'un enregistrement libre existe. */
function fabriquer(ac) {
  const sr = ac.sampleRate, D = 9, n = sr * D, b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), h = creerHasard(31), coups = [[0.1, 1.7, 1], [2.1, 1.9, 0.95], [4.2, 1.2, 0.7], [5.6, 0.6, 0.5], [6.5, 0.5, 0.36], [7.3, 0.45, 0.24], [8, 0.4, 0.14]]; let ph = 0, b1 = 0, b2 = 0, g = 0;
  const F = [[320, 0.985, 0, 0], [640, 0.975, 0, 0], [1150, 0.95, 0, 0]].map(([f, r]) => ({ a: 2 * r * Math.cos((6.28318 * f) / sr), b: -r * r, y1: 0, y2: 0, g: 1 - r }));
  for (let i = 0; i < n; i++) {
    const t = i / sr; let e = 0, u = 0; for (const [t0, l, a] of coups) if (t > t0 && t < t0 + l) { u = (t - t0) / l; e = a * Math.sin(Math.PI * Math.min(1, u * 1.15) ** 0.6) ** 1.2; break; } if (e <= 0) e = 0;
    g += (h() * 2 - 1 - g) * 0.004; ph += (74 + 62 * Math.sin(Math.PI * u) + g * 240) / sr; ph -= Math.floor(ph); const souffle = h() * 2 - 1; b1 += (souffle - b1) * 0.12; b2 += (b1 - b2) * 0.3;
    const voix = (ph < 0.32 ? Math.sin(Math.PI * (ph / 0.32)) : -0.25) * (0.75 + 0.6 * b2) + b2 * 1.1; let s = voix * 0.35; for (const q of F) { const y = voix * q.g * 6 + q.a * q.y1 + q.b * q.y2; q.y2 = q.y1; q.y1 = y; s += y * 0.22; } d[i] = Math.tanh(s * 1.5) * e * 0.8;
  }
  return b;
}

export function creerLionDuDjebel(ctx, peuplement, traces) {
  const D = ctx.terrain.LIEUX?.montagne; if (!D) return { maj() {} };
  const h = creerHasard(1347), b = creerLion({ detail: 1 }), approcher = suivreDetail(b), e = { vitesse: 0, tourne: 0, auSol: true }; for (const n of [2, 1, 0]) b.reglerDetail?.(n); b.groupe.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); b.groupe.visible = false; ctx.scene.add(b.groupe);
  let m = ctx.sauvegarde?.lire('lion') ?? { nuits: 0, jour: 0, vu: 0, trace: 0 }, tampon = null, cris = 0, attente = 20, la = false, t = 0, cap = 0, v = 0, tic = 0; const p = new THREE.Vector3(), centre = new THREE.Vector3();
  const garder = () => ctx.sauvegarde?.ecrire('lion', m);
  function rugir(d, x, z) {
    const M = ctx.son?.moteur; if (!M?.ac || M.ac.state !== 'running') return false; tampon ??= fabriquer(M.ac); const s = M.ac.createBufferSource(), f = M.ac.createBiquadFilter(), g = M.ac.createGain(), pan = M.ac.createStereoPanner(); s.buffer = tampon; s.playbackRate.value = 0.94 + h() * 0.1; f.type = 'lowpass'; f.frequency.value = 180 + 1500 * Math.exp(-d / 420); g.gain.value = 0.75 / (1 + (d / 330) ** 1.3); pan.pan.value = peuplement.cote(x, z, d);
    s.connect(f).connect(g).connect(pan).connect(M.bus.ambiance); g.connect(M.espaces.entree); s.start(); s.onended = () => { g.disconnect(); pan.disconnect(); }; return true;
  }
  /** Toute la campagne se tait, puis les chiens répondent. */
  function effrayer() { for (const g of peuplement.groupes) if (g.actif && !g.E.mur) { g.alerte = 16; for (let i = 0; i < g.n; i++) if (g.membres[i].etat < 2) { g.membres[i].etat = 2; g.membres[i].t = 5 + h() * 8; } } ctx.evenements.emettre('lion_rugit', { x: D.x, z: D.z, nuit: m.nuits }); setTimeout(() => ctx.son?.jouer('chien', { distance: 90, volume: 0.9, pan: -0.4, ambiant: true }), 9500); }
  /** Rien entre lui et nous : ni crête, ni épaulement. */
  function degage(c, x, y, z) { for (let i = 1; i < 24; i++) { const u = i / 24; if (ctx.terrain.hauteur(c.x + (x - c.x) * u, c.z + (z - c.z) * u) > c.y + (y + 0.7 - c.y) * u - (u < 0.9 ? 1.6 : 0)) return false; } return true; }
  function paraitre(c) {
    let mieux = -1e9; for (let k = 0; k < 90; k++) { const a = h() * 6.283, r = 140 + h() * 80, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r, y = ctx.terrain.hauteur(x, z); if (ctx.terrain.biome(x, z) !== 'montagne' || ctx.terrain.distancePiste(x, z) < 11.5 || y < Math.max(mieux, c.y + r * 0.1) || peuplement.vu(x, z, r, 0.1) || ctx.terrain.normale(x, z, centre).y < 0.74 || !degage(c, x, y, z)) continue; mieux = y; p.set(x, y, z); }
    if (mieux < -1e8) return false; cap = Math.atan2(c.x - p.x, c.z - p.z); la = true; t = 0; v = 0; b.groupe.visible = true; rugir(p.distanceTo(c), p.x, p.z); return true; // le point le plus haut et le plus dégagé
  }
  return {
    bete: b, get memoire() { return m; }, get la() { return la; }, rugir, paraitre: () => paraitre(ctx.camera.position), position: p,
    maj(dt) {
      attente -= dt; tic -= dt; const c = ctx.camera.position, H = ctx.temps.heure, J = ctx.temps.jour, dx = D.x - c.x, dz = D.z - c.z, d = Math.hypot(dx, dz), nuit = H > 20.8 || H < 4.6;
      if (la) {
        t += dt; const dc = p.distanceTo(c); // il regarde longtemps, puis il tourne le dos et passe la crête
        const part = t > 16 || dc < 95; const but = part ? (dc < 95 ? 3.4 : 1.25) : 0, vise = part ? Math.atan2(p.x - c.x, p.z - c.z) + 0.5 : Math.atan2(c.x - p.x, c.z - p.z), avant = cap; if (part || t < 0.1) cap = amortirAngle(cap, vise, 0.9, dt); v = amortir(v, but, 1.2, dt); p.x += Math.sin(cap) * v * dt; p.z += Math.cos(cap) * v * dt; p.y = ctx.terrain.hauteur(p.x, p.z);
        e.vitesse = v; e.tourne = dt > 0 ? (cap - avant) / dt : 0; b.groupe.position.copy(p); b.groupe.rotation.y = cap; b.regarder?.(part ? null : ctx.camera); approcher(dc); b.maj(dt, e); if (dc > 300 || (t > 30 && !peuplement.vu(p.x, p.z, dc))) { la = false; b.groupe.visible = false; }
        if (t > 1 && !m.vuCeJour && peuplement.vu(p.x, p.z, dc, -0.35)) { m.vuCeJour = J; m.vu = J; garder(); ctx.evenements.emettre('lion_vu', { x: p.x, z: p.z }); } return;
      }
      if (tic > 0) return; tic = 1;
      // La nuit : deux ou trois appels, du côté du djebel. Une nuit entendue compte une fois.
      if (nuit && d < 1900 && attente < 0 && Math.hypot(c.x, c.z) > 300 && !ctx.recit?.occupe && cris < 3) { if (rugir(d, D.x, D.z)) { attente = 90 + h() * 120; cris++; const cle = H > 12 ? J : J - 1; if (m.jour !== cle) { m.jour = cle; m.nuits++; garder(); } effrayer(); } else attente = 5; }
      if (!nuit) cris = 0;
      // Le matin : sa piste, large comme la main, coupe le sentier de la montagne
      if (m.nuits > 0 && m.trace !== J && H > 5 && H < 12 && d < 700) { centre.set(c.x + (dx / d) * 42, 0, c.z + (dz / d) * 42); if (ctx.terrain.distancePiste(centre.x, centre.z) < 8) { m.trace = J; const a = Math.atan2(dx, dz) + 1.3; for (let i = -14; i < 14; i++) traces.marquer('lion', centre.x + Math.sin(a) * i * 0.62, centre.z + Math.cos(a) * i * 0.62, a, 1.0); garder(); } }
      // Une seule fois, après trois nuits, à la lisière du jour
      if (m.nuits >= 3 && (!m.vu || J - m.vu > 12) && d < 520 && ((H > 17.6 && H < 18.9) || (H > 5.2 && H < 6.5)) && !ctx.recit?.occupe) { m.vuCeJour = 0; paraitre(c); }
    },
  };
}
