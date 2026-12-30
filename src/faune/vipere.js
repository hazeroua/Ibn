/**
 * La vipère à cornes. Elle n'attaque pas : elle se chauffe sur la piste, et Barq en a une peur bleue. [P]
 * Une seule à la fois, posée loin devant (à trente mètres, un corps de deux doigts ne se voit pas).
 */
import * as THREE from 'three';
import { amortir, creerHasard } from '../coeur/hasard.js';

const N = 34, M = 7, LONG = 0.62;
export function creerVipere(ctx) {
  const h = creerHasard(911), p = new Float32Array((N + 1) * M * 3), n = new Float32Array((N + 1) * M * 3), c = new Float32Array((N + 1) * M * 3), idx = [], k = new THREE.Color(), s2 = new THREE.Color();
  for (let i = 0; i <= N; i++) for (let j = 0; j < M; j++) { const t = i / N, a = (j / M) * 6.283, dessus = Math.cos(a), tache = Math.abs(Math.sin(t * 46)) > 0.72 && t > 0.09; k.set(dessus > -0.2 ? '#b8976a' : '#d9cba9'); if (tache && dessus > 0.15) k.lerp(s2.set('#54391f'), 0.85); if (t < 0.07 && Math.abs(Math.sin(a)) > 0.8 && t > 0.03) k.set('#2a1d12'); const o = (i * M + j) * 3; c[o] = k.r; c[o + 1] = k.g; c[o + 2] = k.b; }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + ((j + 1) % M); idx.push(a, a + M, b, b, a + M, b + M); }
  const g = new THREE.BufferGeometry(), aP = new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage), aN = new THREE.BufferAttribute(n, 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', aP); g.setAttribute('normal', aN); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(idx);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), o = new THREE.Mesh(g, mat); o.name = 'vipere'; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.visible = false; ctx.scene.add(o);
  const X = new Float32Array(N + 1), Y = new Float32Array(N + 1), Z = new Float32Array(N + 1), S = { x: 0, z: 0, a: 0, v: 0, love: 1, t: 0, peur: 0 }; let attente = 45, la = false, tick = 0;
  const rayon = (t) => 0.0185 * (t < 0.03 ? 0.45 + t * 14 : t < 0.075 ? 1.05 : t < 0.11 ? 0.62 : Math.min(1.15, 0.62 + (t - 0.11) * 3)) * (t > 0.7 ? 1 - ((t - 0.7) / 0.3) ** 1.6 * 0.95 : 1);
  function former() {
    const H = ctx.terrain.hauteur, ca = Math.cos(S.a), sa = Math.sin(S.a), l = S.love;
    for (let i = 0; i <= N; i++) {
      const t = i / N, u = -t * LONG, w = 0.055 * Math.sin(t * 15 - S.t * 6) * Math.min(1, 0.3 + t * 3), r = 0.045 + 0.075 * t, b = t * 13 + 0.6, lx = r * Math.sin(b), lz = r * Math.cos(b), x = w + (lx - w) * l, z = u + 0.3 + (lz - u - 0.3) * l;
      X[i] = S.x + x * ca + z * sa; Z[i] = S.z - x * sa + z * ca; Y[i] = H(X[i], Z[i]) + 0.012 + l * Math.max(0, 0.13 - t) * (0.35 + 0.5 * S.peur);
    }
    for (let i = 0; i <= N; i++) { const a = Math.max(0, i - 1), b = Math.min(N, i + 1), dx = X[b] - X[a], dz = Z[b] - Z[a], d = Math.hypot(dx, dz) || 1, r = rayon(i / N), px = dz / d, pz = -dx / d, plat = i / N < 0.075 ? 1.25 : 1.1; for (let j = 0; j < M; j++) { const q = (j / M) * 6.283, s = Math.sin(q), e = Math.cos(q), v = (i * M + j) * 3; p[v] = X[i] + px * s * r * plat; p[v + 1] = Y[i] + e * r * 0.85; p[v + 2] = Z[i] + pz * s * r * plat; n[v] = px * s; n[v + 1] = e; n[v + 2] = pz * s; } }
    aP.needsUpdate = aN.needsUpdate = true;
  }
  function poser(x, z) { S.x = x; S.z = z; S.a = h() * 6.283; S.love = 1; S.v = 0; S.peur = 0; S.vu = S.fini = false; la = true; former(); o.visible = true; }
  return {
    objet: o, lieu: S, poser, get la() { return la; },
    maj(dt) {
      tick++; attente -= dt; const j = ctx.joueur.position, heure = ctx.temps.heure;
      if (!la) {
        if (attente > 0 || !ctx.joueur.aCheval || heure < 7 || heure > 21 || ctx.recit?.occupe) return; attente = 3;
        const v = ctx.joueur.vitesse, l = v ? Math.hypot(v.x, v.z) : 0; if (l < 2) return; const d = 38 + h() * 8, x = j.x + (v.x / l) * d + (h() - 0.5) * 3, z = j.z + (v.z / l) * d + (h() - 0.5) * 3, b = ctx.terrain.biome(x, z);
        if ((b === 'dune' || b === 'steppe' || b === 'montagne') && ctx.terrain.hauteur(x, z) > 1 && Math.hypot(x, z) > 320 && (ctx.terrain.niveauEau(x, z) ?? -1) < 0.5 && h() < 0.35) poser(x, z); return;
      }
      const cam = ctx.camera.position, dc = Math.hypot(S.x - cam.x, S.z - cam.z), B = ctx.cheval, db = B?.groupe?.visible ? Math.hypot(S.x - B.position.x, S.z - B.position.z) : 99, dj = Math.hypot(S.x - j.x, S.z - j.z); if (dc > 70) { la = false; o.visible = false; attente = 320 + h() * 400; return; } if (dc > 34) return;
      const pres = Math.min(db, dj); S.t += dt * (0.2 + S.v * 3); S.peur = amortir(S.peur, pres < 7 ? 1 : 0, 3, dt);
      if (db < 5.2 && !S.vu) { // Barq se dresse ; le cavalier tient bon
        S.vu = true; B.modele?.cabrer?.(); B.modele?.hennir?.(); ctx.son?.jouer('hennir', { volume: 1, distance: ctx.joueur.aCheval ? 0 : db }); ctx.evenements.emettre('barq_peur', { de: 'vipere', x: S.x, z: S.z }); if (!ctx.recit?.occupe) ctx.interface?.rumeur?.('Abd al-Rahman', 'Doucement, Barq. C’est elle qui a peur de toi.', 0);
      }
      if (pres > 9 && S.vu && S.fini !== true) S.fini = true; if (S.fini || (dj < 2.2 && !S.fini)) { if (!S.fini) { S.fini = true; } S.love = amortir(S.love, 0, 1.4, dt); S.v = amortir(S.v, S.love < 0.3 ? 0.5 : 0, 2, dt); S.a += 0.3 * Math.sin(S.t) * dt; S.x += Math.sin(S.a) * S.v * dt; S.z += Math.cos(S.a) * S.v * dt; }
      former();
    },
  };
}
