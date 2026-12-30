/**
 * La ville déborde : pose les ensembles (ensembles.js, ensembles_souk.js) le long de toutes les rues et devant chaque boutique.
 *
 *   const debord = creerDebord({ libre, collisions, portes, occupes, hauteur });   quand tous les murs existent
 *   debord.maj(camera, tout)       à chaque image : ne recalcule que si l'œil a bougé ou tourné
 *
 * Chaque ensemble n'est fabriqué qu'une fois, en deux finesses, puis répété par la carte graphique. On n'affiche que ce qui est
 * près, ou dans la rue où l'on se trouve : les murs cachent le reste. Aucune mémoire n'est réservée pendant le jeu.
 */
import * as THREE from 'three';
import { creerHasard } from '../../coeur/hasard.js';
import { EMPRISES, RUES, SOL, dansRect, distanceRue } from '../batiments/plan.js';
import { Etabli } from './etabli.js';
import { garnir } from './pose.js';
import { COMMUN, COMMUN_M, MUR, QUARTIERS, SOL as AU_SOL, TRAVERS } from './ensembles.js';
import { PENDUS, SOUK_OUEST, SOUK_EST, ETALS } from './ensembles_souk.js';

const PRES = 9, LOIN = 27, ENFILADE = 66, PLACES = [20, 56]; // mètres ; nombre de copies affichées au plus, par finesse
/** Ce qui pend sous les auvents du souk : assez de sortes pour ne jamais revoir la même à deux boutiques d'écart. */
const AUVENTS = Object.keys(PENDUS).filter((k) => k.startsWith('p_'));
const TOUS = { ...AU_SOL, ...MUR, ...TRAVERS, ...ETALS, ...PENDUS };
/** Rouges de garance, bleus d'indigo, ocres et laine écrue : les tapis roulés doivent se voir de loin. */
const TAPIS = [0x8a3426, 0x3a5278, 0x9a7a40, 0x9a8a6c, 0x6a4a2c, 0x7a3a4a, 0x55663f];
/** Points que le récit et les passants doivent trouver libres : [x, z, rayon]. */
const RESERVES = [[28.1, 66, 0.9], [29.4, 69.2, 1], [31.2, 57, 0.6], [28.4, 28.5, 0.7], [31.4, 81, 0.7], [32.35, 34.6, 0.9], [30.6, 61.6, 1.2], [31, 47, 1], [20.4, 70, 2.2], [45, 46.2, 1], [67, 46.6, 2.4], [60, 47.4, 0.9], [62, -26.4, 0.9], [92, 1.2, 0.9], [158, 1.7, 0.9], [18.9, 109, 0.9], [-49, 14, 1], [-83.6, -4, 1.5], [-86.4, -4.3, 1.5], [-89.5, -8, 4], [-92.4, -98, 1.4], [64, -3.3, 1.4], [-49, 4, 1.4], [28.4, 19.9, 1.2], [-166.2, 74, 2.5], [0, 146, 6], [0, -146, 6], [165, 0, 6], [55.8, -14.3, 2.4], [55.8, 16, 2.6], [40.2, -28, 1.8], [52.6, -14.5, 1], [30, -27, 3]];

/** Objets singuliers, que l'œil reconnaît d'une rue à l'autre. */
const REMARQUES = /^(ane_parti|chapelets_|pots_|livres_m|tissus_m|cuirs_e|lanternes_t|rebut|travaux)/;
/** Le tour de la place, façade par façade : on marche à trois mètres du mur, qui est du côté `cote`. */
const FACADES = [{ nom: 'façade est', l: 5, cote: -1, p: [[53, -26], [53, 23.4]] }, { nom: 'façade sud', l: 5, cote: 1, p: [[34, 21.3], [55.4, 21.3]] }, { nom: 'façade nord', l: 5, cote: -1, p: [[17.4, -25.2], [27, -25.2]] }, { nom: 'façade nord', l: 5, cote: -1, p: [[42.5, -25.2], [55, -25.2]] }];

export function creerDebord({ libre, collisions, portes = [], occupes = [], hauteur }) {
  const depart = performance.now(), r = creerHasard(1349), poses = [], groupe = new THREE.Group(); groupe.name = 'la ville déborde';
  const parmi = (l) => l[Math.floor(r() * l.length)], reserve = (x, z, m) => RESERVES.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + m) || occupes.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + m);
  const ajouter = (nom, x, z, a, sx, sz, y = 0, rue = null) => poses.push({ nom, x, z, a, sx, sz, y, rue, t: (0.88 + r() * 0.34) * (rue === allee ? 2.05 : 1.15), c: r() - 0.5, r: Math.max(1.6, (TOUS[nom].l ?? 3) * 0.6) });
  /** Ce qu'on remarque ne se voit jamais deux fois d'un même endroit ; le reste est écarté d'au moins seize mètres quand c'est possible. */
  const loinDuPareil = (n, x, z, essai) => { const d = REMARQUES.test(n) ? 64 : essai < 14 ? 16 : 7; return !poses.some((p) => p.nom === n && Math.hypot(p.x - x, p.z - z) < d); };
  /** Distance de l'axe au mur, à la hauteur h ; 9 s'il n'y a pas de mur à portée. */
  function mur(x, z, nx, nz, max, h, de = 0.7) { let m = de; while (m < max && libre(x + nx * m, z + nz * m, SOL + h, 0.04, 0.3)) m += 0.16; if (m >= max) return 9; m -= 0.16; for (let k = 0; k < 6 && libre(x + nx * m, z + nz * m, SOL + h, 0.04, 0.3); k++) m += 0.03; return m; }

  // Le souk est couvert : les marchandises y sont choisies plus claires, sinon l'ombre les mange
  const allee = { x: 30, z: 24, dx: 0, dz: 1, L: 64, demi: 5 };

  // ——— Les rues ———
  [...RUES, ...FACADES].forEach((R) => {
    if (/saut|Planches|Escalier/.test(R.nom)) return; const Q = QUARTIERS.find((q) => q.rue.test(R.nom)), demi = R.l / 2, vus = [], choisir = (metier, tous, x, z) => { let n; for (let k = 0; k < 24; k++) { n = r() < Q.part ? parmi(metier) : parmi(tous); if (!vus.includes(n) && loinDuPareil(n, x, z, k)) return n; } return REMARQUES.test(n) ? null : n; }, noter = (n) => { vus.push(n); if (vus.length > 4) vus.shift(); };
    for (let i = 0; i < R.p.length - 1; i++) {
      const [ax, az] = R.p[i], [bx, bz] = R.p[i + 1], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, rue = { x: ax, z: az, dx, dz, L, demi: demi + 1 };
      const hors = (x, z) => Math.abs(x) > 169 || Math.abs(z) > 149 || !R.cote && ['place', 'souk', 'zitouna'].some((k) => dansRect(x, z, EMPRISES[k], 0.2));
      for (const c of R.cote ? [R.cote] : [-1, 1]) {
        const nx = dz * c, nz = -dx * c, a = Math.atan2(-nx, -nz); let s = r() * 0.6, mural = 0, large2 = 0; const large = demi + (R.cote ? 1.1 : 4.2);
        while (s < L - 0.6) {
          const lx = ax + dx * s + nx * demi, lz = az + dz * s + nz * demi, nom = choisir(Q.sol, COMMUN, lx, lz) ?? 'sacs', E = AU_SOL[nom], w = E.l / 2, u = s + w, X = ax + dx * u, Z = az + dz * u; if (u > L) break; if (hors(X, Z)) { s += 1; continue; }
          const m = mur(X, Z, nx, nz, large, 1.35); if (m > demi + 2.4 && !R.cote && s > large2) {
            // Pas de mur : une esplanade. Un déballage isolé, tourné vers le passage, jamais dans la bouche d'une autre rue
            const o = demi + 0.9 + r() * 1.3, x = X + nx * (o + E.d), z = Z + nz * (o + E.d); large2 = s + 2.5 + r() * 3.5;
            if (distanceRue(x, z).d > 1.1 && distanceRue(x - nx * E.d, z - nz * E.d).d > 0.5 && !portes.some(([p, q]) => Math.hypot(p - x, q - z) < 2.4) && !reserve(x, z, 1.4) && libre(x, z, SOL + 0.25, 1.15, 1.6)) { ajouter(nom, x, z, a + (r() - 0.5) * 0.5, 1, 1, 0, rue); noter(nom); if (E.dur) collisions?.ajouterBoite({ x: x - nx * E.d * 0.4, y: SOL, z: z - nz * E.d * 0.4, lx: E.l * 0.86, ly: E.dur, lz: E.d * 0.7, rotY: a }); }
          }
          if (m > 8) { s += 0.7; continue; } const px = X + nx * m, pz = Z + nz * m;
          const droit = [-0.8, 0.8].every((k) => Math.abs(mur(X + dx * w * k, Z + dz * w * k, nx, nz, large, 1.35) - m) < 0.2), porte = portes.some(([p, q]) => Math.hypot(p - px, q - pz) < w + 0.62), pris = porte || reserve(px - nx * 0.4, pz - nz * 0.4, w * 0.8);
          if (droit && !porte && !reserve(px, pz, 0.6) && s > mural) {
            // En hauteur : un peu plus d'une fois sur deux, au-dessus de ce qui est posé
            const n = choisir(Q.mur, COMMUN_M, px, pz), h = MUR[n]; if (n && r() < 0.62 && [-0.8, 0, 0.8].every((k) => { const e = (h.l / 2) * k; return !libre(px + dx * e + nx * 0.12, pz + dz * e + nz * 0.12, SOL + 2.4, 0.06, 0.3) && libre(px + dx * e - nx * 0.35, pz + dz * e - nz * 0.35, SOL + 1.55, 0.14, 1); })) { ajouter(n, px, pz, a, 1, /appentis/.test(n) ? Math.min(1.25, Math.max(0.8, m - 0.75)) : 1, 0, rue); noter(n); mural = s + h.l + r() * 1.2; }
          }
          const fond = m - 0.82, k = Math.min(1, fond / E.d);
          if (droit && !pris && k > 0.72 && [-0.85, 0, 0.85].every((e) => libre(px - nx * 0.4 + dx * w * e, pz - nz * 0.4 + dz * w * e, SOL + 0.25, 0.2, 0.5))) {
            ajouter(nom, px - nx * 0.02, pz - nz * 0.02, a + (r() - 0.5) * 0.05, 1, k, 0, rue); noter(nom);
            if (E.dur) collisions?.ajouterBoite({ x: px - nx * E.d * k * 0.36, y: SOL, z: pz - nz * E.d * k * 0.36, lx: E.l * 0.86, ly: E.dur, lz: E.d * k * 0.7, rotY: a }); s += E.l + 0.1 + r() * r() * 1.1;
          } else s += 0.6;
        }
      }
      // D'un mur à l'autre
      for (let s = 3 + r() * 5; s < L - 2 && !R.cote; s += 7 + r() * 6) {
        const x = ax + dx * s, z = az + dz * s; if (hors(x, z) || occupes.some((q) => q[3] && Math.hypot(q[0] - x, q[1] - z) < 3.4) || !libre(x, z, SOL + 2.6, 0.3, 2)) continue;
        const g = mur(x, z, -dz, dx, demi + 1.1, 3.75), d = mur(x, z, dz, -dx, demi + 1.1, 3.75); if (g > 8 || d > 8) continue; const n = choisir(Q.travers, Q.travers, x, z) ?? 'toile_b'; noter(n); ajouter(n, x + dz * (d - g) / 2, z - dx * (d - g) / 2, Math.atan2(dx, dz), (g + d) / 3.4, 1, (r() - 0.5) * 0.24, rue);
      }
    }
  });

  // ——— Le souk : une boutique sur deux avance dans l'allée, en quinconce ; il reste quatre mètres ———
  for (let i = 0; i < 16; i++) for (const est of [0, 1]) {
    const nom = (est ? SOUK_EST : SOUK_OUEST)[i]; if (!nom) continue; const z = 26 + 4 * i + 1.7, x = est ? 32.98 : 27.02, s = est ? -1 : 1, a = (s * Math.PI) / 2; let p = 0.86 + r() * 0.14;
    while (p > 0.4 && [-1, -0.5, 0, 0.5, 1].some((k) => reserve(x + s * (1.45 * p + 0.05), z + k, 0))) p -= 0.08; if (p > 0.45 && (i + est) % 2) { ajouter(nom, x, z, a, 1, p, 0, allee); for (const e of [-1, 1]) collisions?.ajouterBoite({ x: x + s * 0.62 * p, y: SOL, z: z + e * 0.82, lx: 1.15 * p, ly: 0.55, lz: 0.55, rotY: 0 }); }
    ajouter(AUVENTS[(i * 3 + est * 4) % AUVENTS.length], x - s * 0.05, z - 1.9 + (r() - 0.5) * 0.3, a, 1, 1, 0.3, allee);
    if (!est && i % 2 === 0) ajouter(['souk_draps', 'souk_laines', 'souk_tapis'][(i / 2) % 3], 30, z - 0.4, 0, 1, 1, 0, allee);
  }

  const placees = performance.now();

  // ——— Fabrication : une fois par ensemble et par finesse ———
  const noms = [...new Set(poses.map((p) => p.nom))], series = noms.map((nom, i) => {
    const E = TOUS[nom], haut = !!(MUR[nom] || TRAVERS[nom] || PENDUS[nom]);
    return [1, 2].map((finesse, f) => { const o = garnir(new Etabli({ finesse, graine: 1 }), { x: 0, z: 0, a: 0, sale: [0.22, 0.03, 0], objets: E.objets.map(([q, x, z, o], j) => [q, x, z, q === 'tapis_roule' && !o.couleur ? { ...o, couleur: TAPIS[(i + j) % TAPIS.length] } : o]) }, () => 0, 7 + i).maille({ nom }), L = [];
      o.traverse((q) => { if (!q.isMesh) return; const I = new THREE.InstancedMesh(q.geometry, q.material, PLACES[f]); I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); I.setColorAt(0, new THREE.Color(1, 1, 1)); I.instanceColor.setUsage(THREE.DynamicDrawUsage); I.count = 0; I.visible = false; I.frustumCulled = false; I.matrixAutoUpdate = false; I.receiveShadow = true; I.renderOrder = f === 0 ? -50 : -47; I.castShadow = f === 0 && !q.material.defines?.OBJ_ALPHA; I.name = nom; I.userData.haut = haut; groupe.add(I); L.push(I); }); return { L, n: 0 }; });
  });
  const faite = performance.now(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3(), HAUT = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3(), der = { x: 1e9, y: 0, z: 0, dx: 0, dy: 0, dz: 0 };
  for (const p of poses) p.i = noms.indexOf(p.nom);

  /** Chaque ensemble suit le sol une fois pour toutes, à la première image : le relief de la ville n'est réglé qu'après la pose. */
  let assis = false;
  function asseoir() {
    assis = true;
    for (const p of poses) {
      const E = TOUS[p.nom], sol = AU_SOL[p.nom] || ETALS[p.nom], w = (E.l ?? 2) * 0.4, f = (E.d ?? 0.7) * p.sz, c = Math.cos(p.a), s = Math.sin(p.a), H = (x, z) => hauteur(p.x + x * c + z * s, p.z - x * s + z * c);
      if (sol) { const g = H(-w, f * 0.5), d = H(w, f * 0.5), b = H(0, f * 0.12), v = H(0, f * 0.9); N.set(-(d - g) / (2 * w), 1, -(v - b) / (f * 0.78)); N.x = Math.max(-0.06, Math.min(0.06, N.x)); N.z = Math.max(-0.06, Math.min(0.06, N.z)); N.normalize(); P.set(p.x, Math.min((g + d + b + v) / 4, Math.min(g, d, b, v) + 0.035) - 0.02, p.z); } else { N.copy(HAUT); P.set(p.x, H(0, 0.3) + 0.01 + p.y, p.z); }
      qa.setFromAxisAngle(HAUT, p.a); q.setFromUnitVectors(HAUT, N.applyQuaternion(qa)); q.multiply(qa); S.set(p.sx, 1, p.sz); p.m = M.compose(P, q, S).toArray(new Float32Array(16)); p.hy = P.y;
    }
  }
  return {
    groupe, poses, noms, durees: { pose: placees - depart, fabrication: faite - placees },
    maj(camera, tout = false) {
      const e = camera.matrixWorld.elements, x = e[12], y = e[13], z = e[14], dx = -e[8], dy = -e[9], dz = -e[10];
      groupe.visible = Math.abs(x) < 200 && Math.abs(z) < 180 && y < SOL + 45; if (!groupe.visible) return; if (!assis) asseoir();
      if (!tout && (x - der.x) ** 2 + (y - der.y) ** 2 + (z - der.z) ** 2 < 0.36 && dx * der.dx + dy * der.dy + dz * der.dz > 0.993) return; der.x = x; der.y = y; der.z = z; der.dx = dx; der.dy = dy; der.dz = dz;
      for (let i = 0; i < series.length; i++) series[i][0].n = series[i][1].n = 0; const toits = y > SOL + 5, plat = Math.hypot(dx, dz) || 1, fx = dx / plat, fz = dz / plat;
      for (let i = 0; i < poses.length; i++) {
        const p = poses[i], ux = p.x - x, uz = p.z - z, d2 = ux * ux + uz * uz; if (d2 > ENFILADE * ENFILADE) continue; const d = Math.sqrt(d2);
        // Derrière l'œil, on ne garde que ce dont l'ombre peut entrer dans l'image ; large de soixante-dix degrés de chaque côté
        if (d > 7 + p.r && plat > 0.4 && ux * fx + uz * fz < d * 0.36 - p.r) continue;
        if (d > LOIN && !toits) { const R = p.rue, t = (x - R.x) * R.dx + (z - R.z) * R.dz, c = Math.abs((x - R.x) * R.dz - (z - R.z) * R.dx); if (c > R.demi || t < -45 || t > R.L + 45) continue; } else if (toits && d > 42) continue;
        let f = d - p.r * 0.5 < PRES ? 0 : 1, s = series[p.i][f]; if (s.n >= PLACES[f]) continue;
        for (let k = 0; k < s.L.length; k++) { const I = s.L[k], A = I.instanceMatrix.array, C = I.instanceColor.array, o = s.n * 16; for (let j = 0; j < 16; j++) A[o + j] = p.m[j]; C[s.n * 3] = p.t * (1 + 0.1 * p.c); C[s.n * 3 + 1] = p.t; C[s.n * 3 + 2] = p.t * (1 - 0.14 * p.c); } s.n++;
      }
      for (let i = 0; i < series.length; i++) for (let f = 0; f < 2; f++) { const s = series[i][f]; for (let k = 0; k < s.L.length; k++) { const I = s.L[k]; I.count = s.n; I.visible = s.n > 0; if (s.n) { I.instanceMatrix.needsUpdate = true; I.instanceColor.needsUpdate = true; } } }
    },
  };
}
