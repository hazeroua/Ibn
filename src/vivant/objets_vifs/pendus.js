/**
 * Ce qui pend et ce qui flotte : aulx, piments, lanternes au bout de leur corde ; draps et rideaux que l'on traverse.
 * Un pendu est un pendule à deux axes. Une étoffe est un filet de points tenus par le haut : le corps du joueur la repousse pour de vrai.
 * Toutes les étoffes tiennent dans une seule géométrie (un appel de dessin) ; seules les proches sont calculées.
 */
import * as THREE from 'three';
import { habiller, MATIERES } from '../../coeur/matieres.js';
import { creerHasard } from '../../coeur/hasard.js';

const NX = 11, NY = 11, NP = NX * NY, PRES = 9, G = 9.8;

export function creerPendus(ctx, reserve, liste, draps) {
  const pendus = liste.map((d, i) => ({ ...d, p: reserve.piece(d.forme, 0.9 + ((i * 0.37) % 1) * 0.2), dx: 0, dz: 0, vx: 0, vz: 0, bouge: true, L: d.l ?? 0.7, ph: i * 1.7 })), r = creerHasard(77), I = { touche: null };
  const n = draps.length, pos = new Float32Array(n * NP * 3), av = new Float32Array(n * NP * 3), nor = new Float32Array(n * NP * 3), col = new Float32Array(n * NP * 3), uv = new Float32Array(n * NP * 2), idx = [], C = new THREE.Color(), calme = new Float32Array(n);
  const etoffes = draps.map((d, e) => {
    const { x, y, z, a = 0, l = 1.2, h = 1.25, couleur = 0xa89c84, raie = 0 } = d, c = Math.cos(a), s = Math.sin(a), o = e * NP, g = r() * 9;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = o + j * NX + i, u = (i / (NX - 1) - 0.5) * l * 0.93, v = (j / (NY - 1)) * h, pli = 0.035 * Math.sin(i * 1.7 + g) * (0.4 + v); pos[k * 3] = av[k * 3] = x + u * c + pli * s; pos[k * 3 + 1] = av[k * 3 + 1] = y - v; pos[k * 3 + 2] = av[k * 3 + 2] = z - u * s + pli * c;
      const bande = raie && (j === 1 || j === 2 || j === NY - 2) ? raie : couleur, t = 0.78 + 0.2 * r() * (j / NY) + (j === NY - 1 ? -0.12 : 0.08); C.set(bande); col[k * 3] = C.r * t; col[k * 3 + 1] = C.g * t; col[k * 3 + 2] = C.b * t; uv[k * 2] = (i / (NX - 1)) * l; uv[k * 2 + 1] = v; if (i < NX - 1 && j < NY - 1) idx.push(k, k + NX, k + 1, k + 1, k + NX, k + NX + 1);
    }
    return { x, y, z, a, c, s, l, h, o, px: l / (NX - 1), py: h / (NY - 1), nom: d.nom };
  });
  const geo = new THREE.BufferGeometry(); for (const [k, t, w] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) geo.setAttribute(k, new THREE.BufferAttribute(t, w).setUsage(k === 'position' || k === 'normal' ? THREE.DynamicDrawUsage : THREE.StaticDrawUsage)); geo.setIndex(idx);
  const mat = habiller(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide }), { matiere: MATIERES.laine, uv: true }), maille = new THREE.Mesh(geo, mat); maille.name = 'étoffes vives'; maille.frustumCulled = false; maille.castShadow = maille.receiveShadow = true; ctx.scene.add(maille);

  /** Un lien entre deux points : `fa`, `fb` disent si chacun peut bouger. */
  function lien(a, b, L, fa, fb) { const i = a * 3, j = b * 3, x = pos[j] - pos[i], y = pos[j + 1] - pos[i + 1], z = pos[j + 2] - pos[i + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6, k = (d - L) / d / (fa + fb || 1); if (d < L * 0.86 || (d > L && fa + fb)) { pos[i] += x * k * fa; pos[i + 1] += y * k * fa; pos[i + 2] += z * k * fa; pos[j] -= x * k * fb; pos[j + 1] -= y * k * fb; pos[j + 2] -= z * k * fb; } }
  let t = 0;
  function etoffe(E, e, dt, J, R, haut) {
    const d2 = dt * dt, vent = Math.min(1.6, ctx.meteo?.vent ?? 0.4), f = vent * (0.5 + 0.5 * Math.sin(t * 0.9 + e * 2.1)) * 1.1; let agite = 0;
    for (let k = E.o + NX; k < E.o + NP; k++) { const i = k * 3, w = f * Math.sin(t * 2.1 + pos[i + 1] * 3 + (k % NX) * 0.35); for (let c = 0; c < 3; c++) { const p = pos[i + c], v = Math.max(-0.12, Math.min(0.12, (p - av[i + c]) * 0.975)); agite += Math.abs(v); av[i + c] = p; pos[i + c] = p + v + (c === 1 ? -G * d2 : (c ? E.c : E.s) * w * d2); } }
    let touche = false;
    for (let q = 0; q < 5; q++) {
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = E.o + j * NX + i; if (i < NX - 1 && j) lien(k, k + 1, E.px, 1, 1); if (j < NY - 1) lien(k, k + NX, E.py, j ? 1 : 0, 1); }
      if (J) for (let k = E.o + NX; k < E.o + NP; k++) { const i = k * 3, y = pos[i + 1] - J.y; if (y > haut || y < 0) continue; const x = pos[i] - J.x, z = pos[i + 2] - J.z, m = R * (y > haut - 0.35 ? 0.62 : 1), d = x * x + z * z; if (d >= m * m || d < 1e-8) continue; const s = m / Math.sqrt(d); pos[i] = J.x + x * s; pos[i + 2] = J.z + z * s; touche = true; }
    }
    return touche ? 9 : agite / NP;
  }
  function normales(E) {
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = (E.o + j * NX + i) * 3, g = (E.o + j * NX + Math.max(0, i - 1)) * 3, d = (E.o + j * NX + Math.min(NX - 1, i + 1)) * 3, h = (E.o + Math.max(0, j - 1) * NX + i) * 3, b = (E.o + Math.min(NY - 1, j + 1) * NX + i) * 3;
      const ax = pos[d] - pos[g], ay = pos[d + 1] - pos[g + 1], az = pos[d + 2] - pos[g + 2], bx = pos[h] - pos[b], by = pos[h + 1] - pos[b + 1], bz = pos[h + 2] - pos[b + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); nor[k] = x * l; nor[k + 1] = y * l; nor[k + 2] = z * l;
    }
  }
  for (const E of etoffes) normales(E); for (const p of pendus) reserve.poser(p.p, p.x, p.y, p.z, 0);

  return {
    pendus, etoffes, maille, evenement: I,
    /** Une poussée de la main : la chose la plus proche se balance. */
    toucher(E, dx, dz) { for (let k = E.o + NX * 3; k < E.o + NP; k++) { const i = k * 3, f = 0.05 * Math.sin(((k % NX) / (NX - 1)) * Math.PI); av[i] -= dx * f; av[i + 2] -= dz * f; } calme[etoffes.indexOf(E)] = 0; },
    lancer(p, dx, dz) { p.vx += dx; p.vz += dz; p.bouge = true; },
    /** J : le joueur (pieds), R son rayon, haut sa taille ; nul pendant la prière ou une cinématique. */
    maj(dt, J, R, haut, vx, vz) {
      t += dt; I.touche = null; const c = ctx.camera.position, vent = ctx.meteo?.vent ?? 0.4, d = Math.min(dt, 0.034);
      for (let i = 0; i < pendus.length; i++) {
        const p = pendus[i], ex = p.x - c.x, ez = p.z - c.z; if (ex * ex + ez * ez > 900) continue; p.vx += (-G / p.L * p.dx - 0.55 * p.vx + vent * 0.35 * Math.sin(t * 1.3 + p.ph)) * d; p.vz += (-G / p.L * p.dz - 0.55 * p.vz + vent * 0.3 * Math.sin(t * 1.1 + p.ph * 2)) * d; p.dx += p.vx * d; p.dz += p.vz * d;
        if (J) { const x = p.x + p.dx * 0.8 - J.x, z = p.z + p.dz * 0.8 - J.z, m = R + p.r, q = Math.sqrt(x * x + z * z), y = p.y - p.L - J.y; if (q < m && q > 1e-4 && y < haut && y > -0.6) { const nx = x / q, nz = z / q, v = p.vx * nx + p.vz * nz, w = Math.max(0.5, (vx * nx + vz * nz) * 1.1); p.dx += nx * (m - q); p.dz += nz * (m - q); if (v < w) { p.vx += nx * (w - v); p.vz += nz * (w - v); if (w > 0.6) I.touche = p; } } }
        const l = Math.hypot(p.dx, p.dz), M = p.L * 0.86; if (l > M) { p.dx *= M / l; p.dz *= M / l; p.vx *= 0.6; p.vz *= 0.6; } reserve.poser(p.p, p.x, p.y, p.z, 0, -Math.asin(p.dz / p.L), Math.asin(p.dx / p.L));
      }
      let sale = false; for (let e = 0; e < etoffes.length; e++) {
        const E = etoffes[e], x = J ? E.x - J.x : 99, z = J ? E.z - J.z : 99, q = x * x + z * z; if (q > PRES * PRES && (E.x - c.x) ** 2 + (E.z - c.z) ** 2 > PRES * PRES * 3) continue; const a = etoffe(E, e, 1 / 45, q < 6 ? J : null, R + 0.06, haut); if (a > 8 && calme[e] <= 0) { calme[e] = 1.2; I.touche = E; } calme[e] -= dt; normales(E); sale = true;
      }
      if (sale) geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
    },
  };
}
