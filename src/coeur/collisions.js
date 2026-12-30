/**
 * Collisions sur grille spatiale : boîtes orientées (marchables ou non) et cylindres.
 * Aucune allocation pendant le jeu.
 */
const CASE = 8;
export const MARCHE = 0.45; // hauteur franchie sans sauter
const cleDe = (i, j) => (i + 2048) * 4096 + (j + 2048);

/** @param {(x:number, z:number)=>number} hauteurTerrain */
export function creerCollisions(hauteurTerrain) {
  const grille = new Map();
  const solides = new Map();
  let prochain = 1, passe = 0;

  function inscrire(s, demiX, demiZ) {
    s.cles = [];
    for (let i = Math.floor((s.x - demiX) / CASE); i <= Math.floor((s.x + demiX) / CASE); i++) {
      for (let j = Math.floor((s.z - demiZ) / CASE); j <= Math.floor((s.z + demiZ) / CASE); j++) {
        // Une longue boîte oblique n'occupe pas tout son rectangle englobant
        if (s.boite) {
          const dx = (i + 0.5) * CASE - s.x, dz = (j + 0.5) * CASE - s.z, m = CASE * 0.7072 + 0.5;
          if (Math.abs(dx * s.c - dz * s.s) > s.hx + m || Math.abs(dx * s.s + dz * s.c) > s.hz + m) continue;
        }
        const k = cleDe(i, j);
        let l = grille.get(k);
        if (!l) grille.set(k, (l = []));
        l.push(s);
        s.cles.push(k);
      }
    }
    s.id = prochain++;
    s.vu = 0;
    solides.set(s.id, s);
    return s.id;
  }

  // Repère local d'une boîte tournée de rotY : lx = dx·c − dz·s ; lz = dx·s + dz·c
  const api = {
    MARCHE,
    /** Ceux qui bougent : [la foule proche, les gens de l'histoire, Barq (trois points), le héros]. { x, y, z, assis?, r?, absent? } */
    vivants: [[], [], [], []],
    ajouterBoite({ x, y, z, lx, ly, lz, rotY = 0, marchable = true }) {
      const c = Math.cos(rotY), s = Math.sin(rotY), hx = lx / 2, hz = lz / 2;
      return inscrire({ boite: true, x, y, z, hx, hz, haut: y + ly, c, s, marchable },
        Math.abs(c) * hx + Math.abs(s) * hz, Math.abs(s) * hx + Math.abs(c) * hz);
    },
    ajouterCylindre({ x, y, z, r, h, marchable = true }) {
      return inscrire({ boite: false, x, y, z, r, haut: y + h, marchable }, r, r);
    },
    retirer(id) {
      const s = solides.get(id);
      if (!s) return;
      for (const k of s.cles) {
        const l = grille.get(k), i = l.indexOf(s);
        if (i >= 0) l.splice(i, 1);
      }
      solides.delete(id);
    },
    get nombre() { return solides.size; },

    /** Hauteur de la surface marchable la plus haute sous y + tolerance (terrain compris). */
    sol(x, y, z, tolerance = 0.6, bord = 0) {
      let h = hauteurTerrain(x, z);
      const lim = y + tolerance;
      const l = grille.get(cleDe(Math.floor(x / CASE), Math.floor(z / CASE)));
      if (l) for (let i = 0; i < l.length; i++) {
        const s = l[i];
        if (!s.marchable || s.haut > lim || s.haut <= h) continue;
        if (contient(s, x, z, bord)) h = s.haut;
      }
      return h;
    },

    /** Demi-largeur d'un vivant : assis, il prend plus de place. */
    ampleur: (g) => g.r ?? (g.assis || g.assis === 0 ? 0.34 : 0.22),

    /** Plafond le plus bas au-dessus de y, ou Infinity. */
    plafond(x, y, z, bord = 0) {
      let h = Infinity;
      const l = grille.get(cleDe(Math.floor(x / CASE), Math.floor(z / CASE)));
      if (l) for (let i = 0; i < l.length; i++) {
        const s = l[i];
        if (s.y > y && s.y < h && contient(s, x, z, bord)) h = s.y;
      }
      return h;
    },

    /** Vrai si un corps (rayon, taille) tient à cet endroit ; `gens` : et si personne ne s'y trouve. */
    libre(x, y, z, rayon, taille, gens = false, barq = false) {
      T.x = x; T.y = y; T.z = z;
      return !repousser(T, rayon, taille, 0.05, gens, barq);
    },
    /** À appeler après `deplacer` : arrêté une demi-seconde par des gens, on passe entre eux. Personne ne reste coincé. */
    patienter(q, voulu, dt, p, barq) {
      q.t += dt; q.gens ||= RES.gens;
      if (voulu <= 0.3 || Math.hypot(p.x - q.x, p.z - q.z) > 0.25) { q.x = p.x; q.z = p.z; q.t = 0; q.gens = false; } // il avance
      if (q.passe > 0) { if (q.t > 0.6) { q.passe = 0; q.t = -2; } else if ((q.passe -= dt) <= 0 && !api.libre(p.x, p.y + MARCHE, p.z, 0.3, 1, true, barq)) q.passe = 0.2; } // toujours arrêté : c'est un mur, les gens comptent de nouveau
      else if (q.t > 0.5 && q.gens) { q.passe = 1.2; q.t = 0; }
    },

    /**
     * Déplace un corps cylindrique : glisse le long des murs, franchit les marches,
     * colle aux pentes en descente, annule la vitesse verticale au contact.
     * `long` : il se heurte aussi aux gens ; au-dessus de zéro, il a un poitrail à cette distance du centre, et `tourne` dit de combien il le fait pivoter.
     */
    deplacer(position, vitesse, dt, rayon, taille, long, angle = 0, passe = 0) {
      const r = RES, gens = long !== undefined && passe <= 0 && Math.abs(vitesse.x) + Math.abs(vitesse.z) > 0.05, sa = Math.sin(angle), ca = Math.cos(angle); let mx = 0, mz = 0;
      r.auSol = r.mur = r.gens = false; r.nx = r.nz = r.tourne = 0; r.plafond = false;
      const solAvant = api.sol(position.x, position.y, position.z, MARCHE, 0.1);
      const pose = vitesse.y <= 0.01 && position.y - solAvant < 0.06;
      const dx = vitesse.x * dt, dz = vitesse.z * dt, d = Math.hypot(dx, dz);
      const n = Math.max(1, Math.ceil(d / (rayon * 0.6)));
      for (let k = 0; k < n; k++) {
        position.x += dx / n;
        position.z += dz / n;
        if (long > 0) { // le nez : un mur le retient, sans faire pivoter le corps ; il passe au-dessus de ce qui est bas
          BOUT.x = position.x + sa * (long + 0.2); BOUT.z = position.z + ca * (long + 0.2); BOUT.y = 0.3 + Math.max(position.y, api.sol(BOUT.x, api.sol(position.x + sa * 0.5, position.y, position.z + ca * 0.5, MARCHE), BOUT.z, MARCHE)); // dans un escalier, il suit les marches
          if (repousser(BOUT, 0.3, taille - 0.3, MARCHE)) { r.mur = true; mx += murX; mz += murZ; position.x += murX; position.z += murZ; }
        }
        if (repousser(position, rayon, taille, MARCHE, gens, long > 0)) { r.mur = true; mx += murX; mz += murZ; }
        if (long > 0 && gens) { // jusqu'au bout du museau : devant les gens seulement, contre un mur il coincerait
          BOUT.x = position.x + sa * (long + 0.05); BOUT.z = position.z + ca * (long + 0.05); BOUT.y = position.y; murX = murZ = 0;
          if (heurterGens(BOUT, 0.5, true)) { r.mur = true; mx += murX; mz += murZ; position.x += murX; position.z += murZ; r.tourne += (murX * ca - murZ * sa) / long; }
        }
        if (pose) {
          const s = api.sol(position.x, position.y, position.z, MARCHE, 0.1);
          // Descente d'escalier ou de pente : on reste collé, sauf vraie chute
          if (position.y - s < 0.5) position.y = s;
        }
      }
      if (r.mur) { const m = Math.hypot(mx, mz) || 1; r.nx = mx / m; r.nz = mz / m; }

      const y0 = position.y;
      position.y += vitesse.y * dt;
      if (vitesse.y > 0) {
        const p = api.plafond(position.x, y0 + taille * 0.6, position.z, rayon * 0.5);
        if (position.y + taille > p) { position.y = Math.max(y0, p - taille); vitesse.y = 0; r.plafond = true; }
      }
      const s = api.sol(position.x, Math.max(y0, position.y), position.z, vitesse.y > 0 ? 0.05 : MARCHE, 0.1);
      if (position.y <= s + 0.001 && (vitesse.y <= 0 || position.y < s - 0.01)) {
        position.y = s;
        if (vitesse.y < 0) vitesse.y = 0;
        r.auSol = true;
      } else if (pose && vitesse.y <= 0 && position.y - s < 0.5) {
        position.y = s; vitesse.y = 0; r.auSol = true;
      }
      return r;
    },

    /**
     * Cherche un rebord à grimper devant le corps (de 0,45 à `max` m au-dessus des pieds).
     * Renvoie {x, y, z} ou null.
     */
    rebord(position, angle, rayon, taille, max = 1.3) {
      const sx = Math.sin(angle), sz = Math.cos(angle);
      for (let d = rayon + 0.1; d <= rayon + 0.75; d += 0.16) {
        const x = position.x + sx * d, z = position.z + sz * d;
        const h = api.sol(x, position.y, z, max + 0.05);
        if (h - position.y < MARCHE) continue;
        const px = x + sx * 0.18, pz = z + sz * 0.18;
        const bon = Math.abs(api.sol(px, h, pz, 0.2) - h) < 0.2;
        REB.x = bon ? px : x; REB.z = bon ? pz : z; REB.y = h;
        if (api.plafond(REB.x, h + 0.1, REB.z, 0.1) - h < taille) return null;
        if (api.plafond(position.x, position.y + 0.8, position.z, 0.1) < h + taille) return null;
        return REB;
      }
      return null;
    },

    /** Distance libre depuis `origine` dans `direction` (normée), au plus `distance`. */
    rayon(origine, direction, distance) {
      passe++;
      let libre = distance;
      const { x: ox, y: oy, z: oz } = origine, { x: dx, y: dy, z: dz } = direction;
      // Terrain : marche régulière puis dichotomie
      const pas = Math.max(0.4, distance / 24);
      for (let t = pas; t < distance + pas; t += pas) {
        const u = Math.min(t, distance);
        if (oy + dy * u < hauteurTerrain(ox + dx * u, oz + dz * u)) {
          let a = u - pas, b = u;
          for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if (oy + dy * m < hauteurTerrain(ox + dx * m, oz + dz * m)) b = m; else a = m; }
          libre = Math.max(0, a);
          break;
        }
      }
      // Solides : parcours des cases traversées
      let i = Math.floor(ox / CASE), j = Math.floor(oz / CASE);
      const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1;
      const tdx = dx ? Math.abs(CASE / dx) : Infinity, tdz = dz ? Math.abs(CASE / dz) : Infinity;
      let tx = dx ? ((i + (dx > 0 ? 1 : 0)) * CASE - ox) / dx : Infinity;
      let tz = dz ? ((j + (dz > 0 ? 1 : 0)) * CASE - oz) / dz : Infinity;
      for (let garde = 0; garde < 700; garde++) {
        const l = grille.get(cleDe(i, j));
        if (l) for (let k = 0; k < l.length; k++) {
          const s = l[k];
          if (s.vu === passe) continue;
          s.vu = passe;
          const t = s.boite ? rayonBoite(s, ox, oy, oz, dx, dy, dz) : rayonCylindre(s, ox, oy, oz, dx, dy, dz);
          if (t < libre) libre = t;
        }
        const t = Math.min(tx, tz);
        if (t > libre) break;
        if (tx < tz) { tx += tdx; i += si; } else { tz += tdz; j += sj; }
      }
      return libre;
    },
  };

  const RES = { auSol: false, mur: false, gens: false, nx: 0, nz: 0, tourne: 0, plafond: false }, BOUT = { x: 0, y: 0, z: 0 };
  const REB = { x: 0, y: 0, z: 0 };
  const T = { x: 0, y: 0, z: 0 };
  let murX = 0, murZ = 0;

  function contient(s, x, z, bord) {
    const dx = x - s.x, dz = z - s.z;
    if (!s.boite) return dx * dx + dz * dz <= (s.r + bord) * (s.r + bord);
    return Math.abs(dx * s.c - dz * s.s) <= s.hx + bord && Math.abs(dx * s.s + dz * s.c) <= s.hz + bord;
  }

  /** Repousse un corps hors des solides qui le gênent. Renvoie true en cas de contact. */
  function repousser(p, rayon, taille, marche, gens = false, barq = false) {
    let touche = false;
    murX = murZ = 0;
    for (let tour = 0; tour < 3; tour++) {
      let bouge = false;
      const i0 = Math.floor((p.x - rayon) / CASE), i1 = Math.floor((p.x + rayon) / CASE);
      const j0 = Math.floor((p.z - rayon) / CASE), j1 = Math.floor((p.z + rayon) / CASE);
      passe++;
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const l = grille.get(cleDe(i, j));
        if (!l) continue;
        for (let k = 0; k < l.length; k++) {
          const s = l[k];
          if (s.vu === passe) continue;
          s.vu = passe;
          if (s.haut <= p.y + (s.marchable ? marche : 0.05) || s.y >= p.y + taille) continue;
          const dx = p.x - s.x, dz = p.z - s.z;
          let nx, nz, enf;
          if (s.boite) {
            const lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c;
            const qx = Math.max(-s.hx, Math.min(s.hx, lx)), qz = Math.max(-s.hz, Math.min(s.hz, lz));
            let ex = lx - qx, ez = lz - qz;
            const d2 = ex * ex + ez * ez;
            if (d2 >= rayon * rayon) continue;
            if (d2 > 1e-10) {
              const d = Math.sqrt(d2);
              ex /= d; ez /= d; enf = rayon - d;
            } else { // centre à l'intérieur : sortie par la face la plus proche
              const fx = s.hx - Math.abs(lx), fz = s.hz - Math.abs(lz);
              if (fx < fz) { ex = lx < 0 ? -1 : 1; ez = 0; enf = fx + rayon; } else { ex = 0; ez = lz < 0 ? -1 : 1; enf = fz + rayon; }
            }
            nx = ex * s.c + ez * s.s; nz = -ex * s.s + ez * s.c;
          } else {
            const d = Math.hypot(dx, dz), m = s.r + rayon;
            if (d >= m) continue;
            if (d > 1e-6) { nx = dx / d; nz = dz / d; } else { nx = 1; nz = 0; }
            enf = m - d;
          }
          p.x += nx * enf; p.z += nz * enf;
          murX += nx * enf; murZ += nz * enf;
          bouge = touche = true;
        }
      }
      if (gens && heurterGens(p, Math.min(rayon, 0.4), barq)) bouge = touche = true;
      if (!bouge) break;
    }
    return touche;
  }

  /** Repousse un corps hors des gens. */
  function heurterGens(p, rayon, barq) {
    let touche = false;
    for (let a = 0; a < 4; a++) for (let l = api.vivants[a], i = barq && a === 2 ? l.length : 0; i < l.length; i++) {
      const g = l[i]; if (g === p || g.absent || g.perche || Math.abs(g.y - p.y) > 1.3) continue;
      const dx = p.x - g.x, dz = p.z - g.z, m = rayon + api.ampleur(g), d = Math.hypot(dx, dz); if (d >= m || d < 1e-4) continue;
      const nx = (dx / d) * (m - d), nz = (dz / d) * (m - d); p.x += nx; p.z += nz; murX += nx; murZ += nz; touche = RES.gens = true;
    }
    return touche;
  }

  function rayonBoite(s, ox, oy, oz, dx, dy, dz) {
    const rx = ox - s.x, rz = oz - s.z;
    const lx = rx * s.c - rz * s.s, lz = rx * s.s + rz * s.c, vx = dx * s.c - dz * s.s, vz = dx * s.s + dz * s.c;
    let a = 0, b = Infinity;
    for (let k = 0; k < 3; k++) {
      const o = k === 0 ? lx : k === 1 ? oy : lz, v = k === 0 ? vx : k === 1 ? dy : vz;
      const bas = k === 0 ? -s.hx : k === 1 ? s.y : -s.hz, haut = k === 0 ? s.hx : k === 1 ? s.haut : s.hz;
      if (Math.abs(v) < 1e-9) { if (o < bas || o > haut) return Infinity; continue; }
      let t1 = (bas - o) / v, t2 = (haut - o) / v;
      if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
      if (t1 > a) a = t1;
      if (t2 < b) b = t2;
      if (a > b) return Infinity;
    }
    return a;
  }

  function rayonCylindre(s, ox, oy, oz, dx, dy, dz) {
    const rx = ox - s.x, rz = oz - s.z, A = dx * dx + dz * dz;
    if (A < 1e-9) return Infinity;
    const B = rx * dx + rz * dz, C = rx * rx + rz * rz - s.r * s.r, D = B * B - A * C;
    if (D < 0) return Infinity;
    const t = (-B - Math.sqrt(D)) / A;
    if (t < 0) return Infinity;
    const y = oy + dy * t;
    return y >= s.y && y <= s.haut ? t : Infinity;
  }

  return api;
}
