// Ceux qui vont leur chemin : chaque convoi suit une boucle (la piste aller et retour, ou un petit tour) et ne s'arrête jamais d'exister.
// Loin, ce n'est qu'un nombre qui avance ; à portée de vue, des corps et des bêtes empruntés à une réserve commune.
import { amortir, amortirAngle, creerHasard } from '../../coeur/hasard.js';
import { dansPlages } from '../ville/horaires.js';
import { MODELES as M } from '../ville/habitants.js';

const MARCHE = 1, VU = 215, JOUR = [5.3, 20.2];

/** Boucle fermée : points à plat, longueurs cumulées. */
export function boucler(points) {
  const n = points.length, X = new Float32Array(n + 1), Z = new Float32Array(n + 1), S = new Float32Array(n + 1);
  for (let i = 0; i <= n; i++) { const p = points[i % n]; X[i] = p[0]; Z[i] = p[1]; if (i) S[i] = S[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]); }
  return { X, Z, S, n, L: S[n] };
}
/** Piste aller et retour, chacun à sa droite, à `c` mètres de l'axe. */
export function allerRetour(P, c) {
  const l = [], n = P.length, cote = (i, s) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1; l.push([P[i].x - (dz / d) * c * s, P[i].z + (dx / d) * c * s]); };
  for (let i = 0; i < n; i++) cote(i, 1); for (let i = n - 1; i >= 0; i--) cote(i, -1);
  return boucler(l);
}
const P = { x: 0, z: 0 };
export function lire(B, u, out = P) {
  u = ((u % B.L) + B.L) % B.L; let a = 0, b = B.n; while (b - a > 1) { const m = (a + b) >> 1; if (B.S[m] <= u) a = m; else b = m; }
  const l = B.S[b] - B.S[a] || 1, t = (u - B.S[a]) / l; out.x = B.X[a] + (B.X[b] - B.X[a]) * t; out.z = B.Z[a] + (B.Z[b] - B.Z[a]) * t; return out;
}

/** Équipages : [habit ou bête, recul (m), écart (m), geste tenu, voix]. `v` : allure ; `mots` : ce qu'on lance en croisant quelqu'un. */
const EQUIPAGES = {
  anier: { v: 1.12, m: [['ane', 0, 0], [0, 1.7, 0.7, null, 'L’ânier'], ['ane', 3.4, 0.1], [M.grand, 5, -0.5, null, 'Le fils de l’ânier']], mots: ['Laisse passer les deux plus malins : ils ont quatre pattes.', 'Tunis est encore loin ? Ne réponds pas, l’âne t’écoute.'] },
  femmes: { v: 1.05, m: [[9, 0, 0, 'porter', 'Une paysanne'], [12, 0.5, 1, 'porter_tete', 'Une paysanne'], [M.fillette, 1.9, 0.3, null, 'Une petite']], mots: ['Les figues sont pour le marché. Une seule, alors.', 'Marche à l’ombre, tu n’en trouveras pas deux d’ici la ville.'] },
  colporteur: { v: 1.2, m: [[5, 0, 0, 'porter', 'Le colporteur']], mots: ['Aiguilles, peignes, miroirs ! Non ? Un miroir, tout de même…', 'J’ai marché trois jours. Mes pieds, quatre.'] },
  famille: { v: 0.98, m: [[3, 0, 0, null, 'Le père'], ['ane', 1.9, -0.2], [10, 3.2, 0.7, null, 'La mère'], [M.enfant, 3.6, -0.6, null, 'Un petit']], mots: ['On va voir la mer. Il paraît qu’elle est grande.', '— On arrive quand ? — Quand tu ne demanderas plus.'] },
  savant: { v: 0.95, m: [[17, 0, 0, 'baton', 'Un vieux voyageur'], [M.etudiant, 0.7, 1, 'porter', 'Son élève']], mots: ['Il porte les livres, je porte la sagesse. C’est moins lourd.'] },
  porteurs: { v: 1.25, m: [[M.ouvrier, 0, 0, 'porter', 'Un porteur'], [M.ouvrier2, 1.5, 0.3, 'porter', 'Un porteur']], mots: ['Bonne route ! La nôtre est plus lourde.', 'Si tu vas au souk, dis qu’on arrive. Demain.'] },
  gardes: { v: 1.3, m: [[19, 0, 0, null, 'Un garde'], [19, 0.3, 1.1, null, 'Un garde']], mots: ['Rien à signaler. Et toi ?'] },
  nomades: { v: 1.1, m: [[18, 0, 0, 'baton', 'Un nomade'], ['dromadaire', 2.8, 0.2], [18, 5.6, 0.8, null, 'Un nomade']], mots: ['Doucement près du chameau : il a de la mémoire.'] },
  chevrier: { v: 0.8, m: [['chevre', 0, 0.5], ['chevre', 0.9, -0.4], ['chevre', 1.8, 0.7], ['chevre', 2.5, -0.2], [M.grand, 4, 0.2, 'baton', 'Le petit chevrier'], ['chien', 4.6, 1.3]], mots: ['Tu n’as pas vu une chèvre blanche ? Celle qui rit ?', 'Elles vont où elles veulent. Moi, je suis derrière pour faire croire.'] },
  chien: { v: 1.7, m: [['chien', 0, 0]] },
  chiens: { v: 1.5, m: [['chien', 0, 0], ['chien', 1.3, 0.8]] },
  ane_seul: { v: 0.35, broute: true, m: [['ane', 0, 0]] },
  chevres: { v: 0.3, broute: true, m: [['chevre', 0, 0], ['chevre', 1.6, 1.4], ['chevre', 2.8, -0.9]] },
  cueilleuse: { v: 0.5, m: [[13, 0, 0, 'porter', 'Une cueilleuse']], mots: ['Du thym, de l’armoise… et ça, je ne sais pas. On goûtera sur mon mari.'] },
  chasseur: { v: 1.1, m: [[18, 0, 0, null, 'Un chasseur'], ['chien', 1.4, 0.9]], mots: ['Tu as fait fuir le lièvre. Il te remercie.'] },
  flaneur: { v: 0.8, m: [[1, 0, 0, null, 'Un villageois']], mots: ['Tu cherches quelqu’un ? Moi aussi, mais je ne sais plus qui.'] },
  voisine: { v: 0.85, m: [[8, 0, 0, 'porter', 'Une villageoise']], mots: ['Bienvenue chez nous. Essuie tes pieds, c’est la poussière de mon mari.'] },
  gamins: { v: 2.4, m: [[M.enfant, 0, 0, null, 'Un gamin'], [M.fillette, 2.1, 0.7, null, 'Une gamine']], mots: ['Le dernier arrivé garde la chèvre !'] },
  cavalier: { v: 7.6, cavalier: true, m: [] },
};
const SUR_PISTE = ['anier', 'femmes', 'chien', 'famille', 'porteurs', 'chevrier', 'colporteur', 'savant', 'anier', 'gardes', 'femmes', 'nomades', 'chiens', 'famille', 'colporteur', 'chasseur'];
const PAR_BIOME = { olivier: ['cueilleuse', 'chevres', 'flaneur', 'chien', 'ane_seul'], steppe: ['chevres', 'chasseur', 'ane_seul', 'cueilleuse', 'chien'], dune: ['nomades', 'chien', 'chevres'], montagne: ['chevres', 'cueilleuse', 'chasseur'], cote: ['femmes', 'chiens', 'cueilleuse', 'colporteur'], sebkha: ['chien', 'porteurs'] };

export function creerConvois(ctx, corps, reserve, { fiche, dire }) {
  const h = creerHasard(5150), H = ctx.terrain.hauteur, L = [], gens = []; let tick = 0, temps = 0;
  function ajouter(type, boucle, u, o = {}) {
    const e = EQUIPAGES[type], C = { type, B: boucle, u, v: e.v * (0.92 + h() * 0.16), vit: 0, pause: 0, repos: 5 + h() * 30, broute: !!e.broute, mots: e.mots, cavalier: !!e.cavalier, monture: null, heures: o.heures ?? JOUR, salue: -99, dehors: false, x: 0, z: 0, d: 1e9, age: 0, ecart: 0, ecartV: 0, angle: 0, m: [] };
    e.m.forEach(([q, recul, cote, tient, voix], i) => {
      if (typeof q === 'number') { let habit = q; if (q < 8) habit = Math.floor(h() * 8); else if (q < 14) habit = 8 + Math.floor(h() * 6); const g = fiche({ role: 'voyageur', tenue: 'voyageur', habit, voix, etat: 0 }); g.tient = tient ?? null; g.recul = recul; g.deport = cote; g.C = C; gens.push(g); C.m.push(g); } else C.m.push({ espece: q, recul, deport: cote, bete: null, x: 0, z: 0, y: 0, angle: 0, vitesse: 0, etat: { vitesse: 0, tourne: 0 }, retard: 0, graine: i + L.length });
    });
    L.push(C); return C;
  }
  // 1. Sur les pistes : de quoi croiser quelqu'un toutes les demi-minutes à pied
  let k = 0;
  for (const p of ctx.terrain.PISTES) {
    const voies = [0.9, Math.max(1.2, p.largeur * 0.62)].map((c) => allerRetour(p.points, c)), l = voies[0].L, n = Math.round(l / (p.id === 'cote' || p.id === 'montagne' ? 46 : 60));
    for (let i = 0; i < n; i++) { const B = voies[i % 2]; let type = SUR_PISTE[k++ % SUR_PISTE.length]; if (p.id === 'montagne' && (type === 'anier' || type === 'famille')) type = 'chevrier'; ajouter(type, B, ((i + 0.3 * h()) / n) * B.L); }
    if (p.id === 'carthage' || p.id === 'puits' || p.id === 'oasis') ajouter('cavalier', allerRetour(p.points, 0.4), h() * l, { heures: [6, 19.6] });
  }
  // 2. Loin des pistes : de petites présences, une par grand carré, selon le pays
  const sec = (x, z) => H(x, z) > 0.8, PIQ = 165, rond = (x, z, r, n = 10) => { const l = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, q = r * (0.7 + 0.5 * h()); l.push([x + Math.sin(a) * q, z + Math.cos(a) * q]); } return l; };
  for (let i = -11; i < 11; i++) for (let j = -11; j < 11; j++) {
    const x = (i + 0.2 + h() * 0.6) * PIQ, z = (j + 0.2 + h() * 0.6) * PIQ, r = 14 + h() * 22; if (Math.abs(x) < 235 && Math.abs(z) < 215) continue;
    const l = rond(x, z, r); if (!l.every(([a, b]) => sec(a, b) && Math.abs(H(a, b) - H(x, z)) < 9)) continue;
    const t = PAR_BIOME[ctx.terrain.biome(x, z)] ?? PAR_BIOME.steppe; ajouter(t[Math.floor(h() * t.length)], boucler(l), h() * 60);
  }
  // 3. Autour des lieux habités : on va, on vient
  const lieu = (x, z, r, types) => types.forEach((t, i) => { const B = boucler(rond(x, z, r * (0.75 + 0.12 * (i % 4)), 14)); ajouter(t, B, h() * B.L); });
  lieu(-180, -640, 17, ['voisine', 'flaneur', 'gamins', 'voisine']); lieu(640, 940, 25, ['gamins', 'flaneur', 'voisine', 'nomades', 'chiens']); lieu(1180, 1280, 30, ['voisine', 'flaneur', 'femmes', 'ane_seul']); lieu(-420, 646, 13, ['chien', 'gamins']);

  // 4. Les errants : quelques présences qui restent toujours dans les parages du joueur, où qu'il aille. Leur boucle est retracée sur place.
  const TOURS = 12, errants = ['chevres', 'cueilleuse', 'chien', 'ane_seul', 'chasseur', 'femmes', 'chevrier'].map((t) => { const C = ajouter(t, boucler(Array.from({ length: TOURS }, (_, i) => [1e6 + Math.sin(i), 1e6 + Math.cos(i)])), 0); C.errant = true; C.d = 1e9; return C; });
  let relance = 0, solitude = 0, mx = 0, mz = 0, jx = 0, jz = 0; // depuis combien de temps on marche sans croiser personne, et vers où
  /** Trace pour C une boucle allongée qui passe à une vingtaine de mètres devant le joueur. `vite` : le joueur vient d'arriver, on peut naître plus près.
   *  `face` : quelqu'un vient à sa rencontre, de loin. */
  function rapprocher(C, vite, face) {
    const j = ctx.joueur.position, c = ctx.camera.position, cap = Math.hypot(mx, mz) > 0.7 ? Math.atan2(mx, mz) : Math.atan2(j.x - c.x, j.z - c.z);
    if ((C.broute || C.type === 'chevrier' || C.type === 'cueilleuse') && ctx.terrain.biome(j.x, j.z) === 'sebkha') return false; // rien à brouter sur le sel
    for (let essai = 0; essai < 6; essai++) {
      // Loin de l'axe du regard, sauf à l'arrivée ; la boucle vient ensuite croiser devant lui
      const a = face ? cap + (h() - 0.5) * (0.5 + essai * 0.2) : vite ? cap + (h() - 0.5) * 1.1 : cap + (h() < 0.5 ? -1 : 1) * (1 + 1.6 * h()), r = face ? 97 + h() * 14 : vite ? 26 + h() * 44 : 100 + h() * 30, x = j.x + Math.sin(a) * r, z = j.z + Math.cos(a) * r;
      const f = cap + (h() - 0.5) * 0.7, q = face ? 10 : 16 + h() * 18, x2 = j.x + Math.sin(f) * q, z2 = j.z + Math.cos(f) * q, dx = x2 - x, dz = z2 - z, l = Math.hypot(dx, dz) || 1, B = C.B, L2 = C.broute ? Math.min(l, 24) : l + 30, large = face ? 6 : C.broute ? 7 : 13; let bon = true;
      for (let i = 0; i <= TOURS; i++) { const t = ((i % TOURS) / TOURS) * 6.2832, u = 0.5 - 0.5 * Math.cos(t), w = Math.sin(t) * large; B.X[i] = x + (dx / l) * L2 * u - (dz / l) * w; B.Z[i] = z + (dz / l) * L2 * u + (dx / l) * w; if (i) B.S[i] = B.S[i - 1] + Math.hypot(B.X[i] - B.X[i - 1], B.Z[i] - B.Z[i - 1]); const y = H(B.X[i], B.Z[i]); if (y < 0.8 || Math.abs(y - j.y) > 14 || (Math.abs(B.X[i]) < 190 && Math.abs(B.Z[i]) < 170) || !ctx.collisions.libre(B.X[i], y + 0.1, B.Z[i], 0.4, 1.5)) { bon = false; break; } }
      if (!bon) continue; B.L = B.S[TOURS]; C.u = 0; C.x = x; C.z = z; C.d = Math.hypot(x - c.x, z - c.z); C.salue = -99; C.arrive = true; return true;
    }
    return false;
  }
  /** Un errant distancé revient ; un seul à la fois. */
  function suivreErrants(dt, neuf) {
    const j = ctx.joueur.position, k = Math.min(1, dt * 0.8), sx = dt > 0 ? (j.x - jx) / dt : 0, sz = dt > 0 ? (j.z - jz) / dt : 0; jx = j.x; jz = j.z;
    if (Math.hypot(sx, sz) < 25) { mx += (sx - mx) * k; mz += (sz - mz) * k; }
    if (Math.abs(j.x) < 180 && Math.abs(j.z) < 160) { solitude = 0; return; }
    solitude += Math.hypot(mx, mz) > 0.7 ? dt : 0; for (let i = 0; i < L.length; i++) if (L[i].dehors && L[i].d < 32) { solitude = 0; break; }
    if (solitude > 13) {
      let C = null; for (const e of errants) if (!e.broute && (e.d > 175 || (e.d > 40 && (e.x - j.x) * mx + (e.z - j.z) * mz < 0)) && (!C || e.d > C.d)) C = e;
      if (C) { rendreTout(C); if (rapprocher(C, false, true)) { solitude = -14; return; } C.d = 1e9; solitude = 11; }
    }
    if (neuf) { for (const C of errants) { rendreTout(C); C.d = 1e9; rapprocher(C, true); } return; }
    if ((relance -= dt) > 0) return; relance = 1.4; for (const C of errants) if (C.d > 175 && (!C.dehors || C.d > 215)) { if (C.dehors) rendreTout(C); rapprocher(C, false); return; }
  }

  function rendreTout(C) { for (const m of C.m) if (m.espece) { if (m.bete) { reserve.rendre(m.espece, m.bete); m.bete = null; } } else { corps.rendre(m); m.etat = 0; m.visible = false; } if (C.monture) { reserve.rendre('cavalier', C.monture); C.monture = null; } C.dehors = false; }
  const solDe = (x, z, d) => { const y = H(x, z); return d < 70 ? ctx.collisions.sol(x, y + 0.6, z, 0.5) : y; };

  /** Croiser le joueur : saluer à pied, se ranger devant un cheval lancé. */
  function croiser(C) {
    const j = ctx.joueur, dj = Math.hypot(C.x - j.position.x, C.z - j.position.z), v = Math.hypot(j.vitesse?.x ?? 0, j.vitesse?.z ?? 0); C.ecartV = 0;
    if (dj > 26) return;
    if (j.aCheval && v > 5) { C.ecartV = 1.5; if (dj < 9 && temps - C.salue > 40 && C.mots) { C.salue = temps; const g = C.m.find(humain); if (g?.corps) { g.corps.humain.geste('peur'); dire(g, RALE[Math.floor(h() * RALE.length)], 12); } } return; }
    if (dj < 4.6 && temps - C.salue > 60) {
      C.salue = temps; const g = C.m.find(humain); if (!g) { if (C.type.startsWith('chien')) C.pause = 4; return; }
      C.pause = 3.6; if (g.corps) g.corps.humain.geste('saluer'); if (C.mots) dire(g, C.mots[Math.floor(h() * C.mots.length)], 9);
    }
  }
  const humain = (m) => !m.espece;

  function placer(C, m, dt, d, i) {
    lire(C.B, C.u - m.recul - 0.5); const ax = P.x, az = P.z; lire(C.B, C.u - m.recul + 0.5); const a = Math.atan2(P.x - ax, P.z - az), dep = m.deport + C.ecart * (m.deport < 0 ? 0.6 : 1);
    const x = (P.x + ax) / 2 - Math.cos(a) * dep, z = (P.z + az) / 2 + Math.sin(a) * dep, avant = m.angle;
    m.angle = C.neuf ? a : amortirAngle(m.angle, a, 5, dt); m.x = x; m.z = z; m.y = solDe(x, z, d); m.vitesse = C.vit; m.pas = dt; if (m.etat && typeof m.etat === 'object') { m.etat.vitesse = C.vit; m.etat.tourne = dt && !C.neuf ? Math.max(-2, Math.min(2, (m.angle - avant) / dt)) : 0; }
  }
  return {
    gens, liste: L,
    maj(dt) {
      temps += dt; tick++; const c = ctx.camera.position, heure = ctx.temps.heure, jp = ctx.joueur.position; suivreErrants(dt, this.neuf);
      for (let i = 0; i < L.length; i++) {
        const C = L[i]; C.age += dt; const loin = C.d > VU + 30; if (loin && (tick + i) % 20) continue; const pas = C.age; C.age = 0;
        C.repos -= pas; if (C.repos < 0) { if (C.broute) { C.pause = 6 + h() * 14; C.repos = C.pause + 3 + h() * 6; } else C.repos = 60; }
        if (C.pause > 0) C.pause -= pas; C.vit = loin ? C.v : amortir(C.vit, C.pause > 0 ? 0 : C.v, 3, Math.min(pas, 0.1)); C.u += C.vit * pas; if (C.u > C.B.L) C.u -= C.B.L;
        lire(C.B, C.u); C.x = P.x; C.z = P.z; C.d = Math.hypot(C.x - c.x, C.z - c.z);
        const jour = dansPlages(heure, C.heures), oui = C.d < VU + (C.dehors ? 12 : 0) && (jour || (C.dehors && C.d < 110)) && (C.dehors || C.d > 95 || C.arrive || this.neuf); C.arrive = false;
        if (!oui) { if (C.dehors) rendreTout(C); continue; }
        C.neuf = !C.dehors; C.dehors = true; croiser(C); C.ecart = amortir(C.ecart, C.ecartV, 2.5, pas);
        const p2 = Math.min(pas, 0.1);
        if (C.cavalier) {
          C.monture ??= reserve.prendre('cavalier', 0); if (!C.monture) continue; const q = C.monture, g = q.g; if (!g.recul) { g.recul = 0.01; g.deport = 0; } placer(C, g, p2, C.d); q.poser(g, C.vit, p2, C.d); continue;
        }
        for (let n = 0; n < C.m.length; n++) {
          const m = C.m[n];
          if (m.espece) {
            m.bete ??= reserve.prendre(m.espece, m.graine); if (!m.bete) continue; placer(C, m, p2, C.d); m.retard += p2; if ((tick + n) % (C.d < 22 ? 1 : C.d < 70 ? 2 : 5) && !C.neuf) { m.bete.groupe.position.set(m.x, m.y, m.z); m.bete.groupe.rotation.y = m.angle; continue; }
            reserve.poser(m.bete, m, Math.min(0.1, m.retard), C.d); m.retard = 0; m.bete.brouter?.(C.broute && C.pause > 0);
          } else {
            placer(C, m, p2, C.d); m.etat = MARCHE; m.visible = true; m.dCam = Math.hypot(m.x - c.x, m.z - c.z); corps.accorder(m, m.dCam, true);
            const dj = Math.hypot(m.x - jp.x, m.z - jp.z); if (C.pause > 0 && !C.broute && dj < 7) m.angle = amortirAngle(m.angle, Math.atan2(jp.x - m.x, jp.z - m.z), 9, p2);
            if (m.corps) { let v = null; if (dj < 7) v = corps.point(jp.x, jp.y + (ctx.joueur.aCheval ? 2.4 : 1.55), jp.z); corps.animer(m, m.dCam, dt, heure > 19.2 && n < 2 ? 'eclairer' : m.tient, v); }
          }
        }
      }
      this.neuf = false;
    },
    neuf: true, rendreTout,
  };
}
const RALE = ['Eh ! La piste est à tout le monde !', 'Doucement ! Les ânes ont le cœur fragile !', 'Ma poussière était rangée !', 'Il va où, si vite ? Il n’y a rien, là-bas !'];
