/**
 * Trouver où poser une chose sans gêner personne : contre un mur, en travers d'une rue, ou sur un coin de place dégagé.
 * On interroge les collisions du jeu : si la ville change, les décors du jour se déplacent d'eux-mêmes.
 */
const SOL = 12;

export function creerEndroits(ctx) {
  const vie = ctx.pnj.foule.vie, R = vie.rues, C = ctx.collisions, pris = [], o = { x: 0, y: 13, z: 0 }, d = { x: 0, y: 0, z: 0 };
  const deja = () => ctx.tunis?.decors?.debord?.poses ?? [];
  const occupe = (x, z, r) => pris.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + r) || deja().some((p) => Math.hypot(p.x - x, p.z - z) < p.r * 0.8 + r) || (vie.scenes?.scenes ?? []).some((S) => Math.hypot(S.x - x, S.z - z) < 2.6 + r);
  const retenir = (x, z, a, r) => { const e = { x, y: SOL, z, a, r }; pris.push(e); return e; };
  const libre = (x, z, r = 0.16) => C.libre(x, SOL + 0.06, z, r, 1.3);
  /** Toutes les portes de maison, même celles où personne ne rentre : on n'installe rien devant. */
  const seuils = (ctx.tunis?.maisons ?? []).filter((m) => m.pris).map((m) => { const u = (m.pris[0][0] + m.pris[0][1]) / 2, c = Math.cos(m.a), s = Math.sin(m.a); return { x: m.x + u * c + (m.p / 2) * s, z: m.z - u * s + (m.p / 2) * c }; });
  /** Distance au mur depuis un point, dans une direction. */
  const mur = (x, z, dx, dz) => { o.x = x; o.y = 13; o.z = z; d.x = dx; d.y = 0; d.z = dz; return C.rayon(o, d, 6); };
  function parcourir(x, z, rayon, f) {
    for (const [a, b] of R.segments) {
      const L = Math.hypot(R.X[b] - R.X[a], R.Z[b] - R.Z[a]); if (L < 3 || Math.hypot((R.X[a] + R.X[b]) / 2 - x, (R.Z[a] + R.Z[b]) / 2 - z) > rayon + L / 2) continue;
      const tx = (R.X[b] - R.X[a]) / L, tz = (R.Z[b] - R.Z[a]) / L;
      for (let t = 0.6; t < L - 0.4; t += 0.7) { const px = R.X[a] + tx * t, pz = R.Z[a] + tz * t, e = Math.hypot(px - x, pz - z); if (e < rayon) f(px, pz, tx, tz, e); }
    }
  }
  return {
    pris, liberer(e) { const i = pris.indexOf(e); if (i >= 0) pris.splice(i, 1); },
    /** Contre un mur, dos à lui, en laissant passer : { x, z, a } au pied du mur, ou null. */
    mur(x, z, rayon, l, p, passage = 1.5) {
      let m = null, dm = 1e9;
      parcourir(x, z, rayon, (px, pz, tx, tz, e) => {
        for (const s of [1, -1]) {
          const nx = tz * s, nz = -tx * s, note = e + (s > 0 ? 0 : 0.3); if (note > dm) continue;
          const g = mur(px, pz, nx, nz); if (g > 5.6) continue; const k = mur(px, pz, -nx, -nz); if (g + k < p + passage) continue;
          const wx = px + nx * (g - 0.06), wz = pz + nz * (g - 0.06), a = Math.atan2(-nx, -nz); if (occupe(wx, wz, l * 0.5) || R.portes.some((q) => Math.hypot(q.x - wx, q.z - wz) < l / 2 + 0.9) || seuils.some((q) => Math.hypot(q.x - wx, q.z - wz) < l / 2 + 0.8)) continue;
          let ok = true;
          for (let u = -l / 2; ok && u <= l / 2 + 0.01; u += l / 4) {
            if (Math.abs(mur(px + tx * u, pz + tz * u, nx, nz) - g) > 0.35) { ok = false; break; }
            for (const v of [0.35, p * 0.7, p + 0.5]) if (!libre(wx + tx * u - nx * v, wz + tz * u - nz * v)) { ok = false; break; }
          }
          if (ok) { dm = note; m = [wx, wz, a]; }
        }
      });
      return m && retenir(m[0], m[1], m[2], l * 0.55);
    },
    /** En travers d'une rue étroite ; x local va d'un mur à l'autre. */
    travers(x, z, rayon, l = 3.4) {
      let m = null, dm = 1e9;
      parcourir(x, z, rayon, (px, pz, tx, tz, e) => {
        if (e > dm) return; const a = mur(px, pz, tz, -tx), b = mur(px, pz, -tz, tx); if (a + b < l * 0.86 || a + b > l * 1.2) return;
        const k = (a - b) / 2, qx = px + tz * k, qz = pz - tx * k; if (pris.some((p) => Math.hypot(p.x - qx, p.z - qz) < 1.7)) return; dm = e; m = [qx, qz, Math.atan2(tx, tz)];
      });
      return m && retenir(m[0], m[1], m[2], 0.8);
    },
    /** Sur une place : un rectangle l × p dégagé, au plus près du point voulu. */
    place(x, z, rayon, l, p, a = 0) {
      const s = Math.sin(a), c = Math.cos(a);
      for (let r = 0; r < rayon; r += 0.7) for (let k = 0, n = Math.max(1, Math.round(r * 5)); k < n; k++) {
        const q = (k / n) * 6.283 + r, px = x + Math.sin(q) * r, pz = z + Math.cos(q) * r; if (occupe(px, pz, Math.max(l, p) * 0.5)) continue;
        let ok = true; for (let i = 0; ok && i <= 4; i++) for (let j = 0; j <= 3; j++) { const u = (i / 4 - 0.5) * l, v = (j / 3 - 0.5) * p; if (!libre(px + u * c + v * s, pz - u * s + v * c, 0.28)) { ok = false; break; } }
        if (ok) return retenir(px, pz, a, Math.max(l, p) * 0.55);
      }
      return null;
    },
    /** Pieds de murs le long des rues, tous les `pas` mètres, d'un côté puis de l'autre : { x, z, a } (a vers la rue). */
    murs(x, z, rayon, pas) {
      const l = []; let k = 0;
      parcourir(x, z, rayon, (px, pz, tx, tz) => { const s = k++ % 2 ? 1 : -1, nx = tz * s, nz = -tx * s, g = mur(px, pz, nx, nz); if (g > 5 || g < 0.8) return; const wx = px + nx * (g - 0.16), wz = pz + nz * (g - 0.16); if (l.some((q) => Math.hypot(q.x - wx, q.z - wz) < pas) || !libre(wx - nx * 0.25, wz - nz * 0.25, 0.12)) return; l.push({ x: wx, z: wz, a: Math.atan2(-nx, -nz) }); });
      return l;
    },
    /** La porte de maison la plus proche : seuil, angle vers la rue. */
    porte(x, z) { let m = null, dm = 1e9; for (const p of R.portes) { const e = Math.hypot(p.x - x, p.z - z); if (e < dm) { dm = e; m = p; } } return m && { x: m.x, y: SOL, z: m.z, a: Math.atan2(m.x - m.dx, m.z - m.dz), r: 1, noeud: m.noeud }; },
    /** Vrai si le joueur voit ce rectangle, ou le verrait au moindre coup d'œil. */
    vu(e, l = 2, p = 1) {
      if (R.vu(e.x, SOL, e.z)) return true; const s = Math.sin(e.a), c = Math.cos(e.a);
      for (let i = -1; i < 2; i += 2) for (let v = 0; v <= 1; v++) if (R.vu(e.x + (i * l * c) / 2 + v * p * s, SOL, e.z - (i * l * s) / 2 + v * p * c)) return true; return false;
    },
    /** Point local (u le long, v devant) vers le monde, écrit dans `s`. */
    vers(e, u, v, s) { const S = Math.sin(e.a), K = Math.cos(e.a); s.x = e.x + u * K + v * S; s.z = e.z - u * S + v * K; return s; },
  };
}
