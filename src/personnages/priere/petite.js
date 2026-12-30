// La mosquée des Andalous habitée : une quarantaine de voisins aux cinq prières, trois habitués le reste du jour. [F] les personnes.
// Tout se déduit de la seconde u de l'office (0 : il commence) : on peut entrer au milieu, sortir avant la fin, rien ne se dérègle.
// Le vendredi à midi elle reste vide : le sermon n'a lieu qu'à la grande mosquée, tout le monde y est. [H]
import { BANDE, CADENCE, CYCLE, creerAssemblee } from './foule_priere.js';
import { dessinOffice } from './office.js';
import { fidele } from './rangs.js';
import { creerSeuil } from './seuil.js';
import { creerHasard } from '../../coeur/hasard.js';
import { dansPlages } from '../ville/horaires.js';
import { PETITE } from '../../monde/batiments/mosquee_andalous.js';
import { SOL } from '../../monde/batiments/plan.js';

const HABITS = [1, 2, 3, 5, 6, 14, 16, 17, 21, 22, 15, 4], RANGS = { aube: 2, midi: 3, apres_midi: 3, coucher: 4, nuit: 2 }, COULOIR = [0.98, 0.65, 1, 0.65], VITE = 1.1, VU = 32;
/** Les habitués : place, regard, geste, heures. Un vieil homme contre sa colonne, un lecteur au lutrin, un dormeur de l'après-midi. */
const HABITUES = [{ x: 0.72, z: -1.45, angle: Math.PI / 2, geste: 'ecouter', heures: [6.4, 20], habit: 4 }, { x: 3.35, z: -1.75, angle: 0.35, geste: 'ecrire', heures: [8, 12, 13, 18.6], habit: 17 }, { x: 4.4, z: -3.3, angle: -1.2, geste: 'dormir', heures: [12.8, 15.2], habit: 6 }];

/** @param {{x, z, angle}} lieu la mosquée ouverte de QUARTIERS */
export function creerPetite(ctx, modeles, lieu) {
  const c = Math.cos(lieu.angle), s = Math.sin(lieu.angle), X = (x, z) => lieu.x + x * c + z * s, Z = (x, z) => lieu.z - x * s + z * c, lx = (p) => (p.x - lieu.x) * c - (p.z - lieu.z) * s, lz = (p) => (p.x - lieu.x) * s + (p.z - lieu.z) * c;
  const r = creerHasard(612), F = [], face = lieu.angle - Math.PI / 2;
  const ajouter = (x, z, habit, rang, o = {}) => {
    const f = fidele(X(x, z), Z(x, z), habit, r, { ordre: F.length, ...o }), k = COULOIR[Math.max(0, rang)], b = (r() - 0.5) * 0.5; f.ax = face + (r() - 0.5) * 0.08; f.rang = rang; f.pas = 0; f.rejoint = 0; f.pieds = false; f.etat = 0; f.visible = false; f.phase = r() * 9; f.trace = F.length;
    const route = o.siege ? [[o.siege.x, o.siege.z], [PETITE.rangs[rang] + k, o.siege.z], [PETITE.rangs[rang] + k, z], [x, z]] : [[PETITE.porte + b, 5], [PETITE.porte + b, 3.7], [PETITE.rangs[Math.max(0, rang)] + k, 3.35], [PETITE.rangs[Math.max(0, rang)] + k, z], [x, z]];
    f.route = new Float32Array(route.flat()); f.cumul = new Float32Array(route.length); for (let i = 1; i < route.length; i++) f.cumul[i] = f.cumul[i - 1] + Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]); f.long = f.cumul[route.length - 1];
    f.arrive = o.siege ? -13 + r() * 3 : -46 + (Math.max(0, rang) + r() * 1.3) * 8.5 + (rang < 0 ? -2 : 0); f.fin = 6 + r() * 7 + (3 - Math.max(0, rang)) * 3.4 + (r() < 0.25 ? 14 + r() * 16 : 0) + (rang < 0 ? 18 : 0); f.seuil = { x: X(2.35 + r() * 2.5, 0), z: 0 };
    { const a = 2.35 + r() * 2.5, q = 3.45 + r() * 0.55; f.seuil.x = X(a, q); f.seuil.z = Z(a, q); } F.push(f); return f;
  };
  ajouter(PETITE.imam, 0, 15, -1, { retard: 0, elan: 1, imam: true });
  let h = 0; PETITE.rangs.forEach((x, k) => {
    for (let i = 0; i < 12; i++) {
      const z = -3.75 + i * 0.61 + (r() - 0.5) * 0.08; if (PETITE.colonnes.some((q) => Math.abs(q.z - z) < 0.42 && q.x > x - 1 && q.x < x + 0.3) || (k === 3 && (i > 6 || i % 2))) continue;
      const S = k === 1 && i === 1 ? HABITUES[0] : k === 2 && i === 3 ? HABITUES[1] : k === 2 && i === 0 ? HABITUES[2] : null, petit = k === 2 && i === 8;
      ajouter(x + (r() - 0.5) * 0.1, z, S ? S.habit : petit ? 13 : HABITS[(h += 1 + Math.floor(r() * 3)) % HABITS.length], k, S ? { siege: S } : {});
    }
  });
  const troupe = creerAssemblee(modeles, F), seuil = creerSeuil(F); troupe.groupe.name = 'petite-mosquee'; troupe.groupe.visible = seuil.maillage.visible = false; ctx.scene.add(troupe.groupe, seuil.maillage);
  const M = BANDE.marche, T = BANDE.tailleur, L = BANDE.lever, E = BANDE.ecouter; let t = 0, avant = -1e9, ax = 1e6, az = 0, nus = false;
  /** Assis en tailleur depuis `a` secondes ; en remontant le temps, il se relève. */
  const assis = (a, f) => (a < 2.4 ? L.fin - (Math.max(0, a) / 2.4) * (L.nb - 1) : a < 4 ? T.debut + ((a - 2.4) / 1.6) * (T.nb - 1) : E.debut + (((t * 0.7 + f.phase) * CADENCE) % (E.nb - 1)));
  function surRoute(f, d, retour) {
    let i = 1; while (i < f.cumul.length - 1 && d > f.cumul[i]) i++; const k = Math.min(1, Math.max(0, (d - f.cumul[i - 1]) / Math.max(1e-3, f.cumul[i] - f.cumul[i - 1]))), a = f.route[2 * i - 2], b = f.route[2 * i - 1], x = a + (f.route[2 * i] - a) * k, z = b + (f.route[2 * i + 1] - b) * k;
    f.x = X(x, z); f.z = Z(x, z); f.pieds = z < 4; f.angle = Math.atan2(f.route[2 * i] - a, f.route[2 * i + 1] - b) + lieu.angle + (retour ? Math.PI : 0); f.dessin = M.debut + ((d / (CYCLE * 1.15 * f.taille)) % 1) * (M.nb - 1);
  }
  function enPlace(f, x, z, angle) { f.x = x; f.z = z; f.angle = angle; f.pieds = true; }
  function siege(f, S) { enPlace(f, X(S.x, S.z), Z(S.x, S.z), S.angle + lieu.angle); const B = BANDE[S.geste], n = B.nb - 1, q = ((t * 0.7 + f.phase) * CADENCE) % (2 * n); f.dessin = B.debut + (S.geste === 'ecrire' ? q % n : q < n ? q : 2 * n - q); }
  function poser(f, u, office, rangs, heure) {
    const S = f.siege, reste = S && dansPlages(heure, S.heures), vient = office && f.rang < rangs && (!S || reste), dep = f.arrive - f.long / VITE;
    if (!vient || u < dep) { f.visible = !!reste; if (reste) siege(f, S); return; }
    f.visible = true; if (u < f.arrive) { surRoute(f, (u - dep) * VITE, false); return; }
    const fin = office.duree + f.fin, parti = (u - fin) * VITE; if (parti > 0) { if (parti >= f.long) { f.visible = !!reste; if (reste) siege(f, S); return; } surRoute(f, f.long - parti, true); return; }
    enPlace(f, f.px, f.pz, f.ax); if (u < 0) { const a = Math.min(u - f.arrive, -7 - (f.phase % 2) - u); f.dessin = f.arrive < -20 && a > 0 ? assis(a, f) : BANDE.incliner.debut; return; }
    if (u < office.duree) { f.dessin = dessinOffice(office, f, u); return; } const q = u - office.duree, d = fin - u; f.dessin = d < 4 ? assis(d, f) : q < 1.6 ? T.debut + (q / 1.6) * (T.nb - 1) : assis(9, f);
  }
  const dedans = (p, m = 0) => { const x = lx(p), z = lz(p); return x > PETITE.x0 - m && x < PETITE.x1 + m && z > PETITE.z0 - m && z < PETITE.z1 + m && p.y < SOL + 3; };
  return {
    fideles: F, troupe, dedans: (p) => dedans(p),
    /** `u` : seconde de l'office (négative pendant l'appel) ; office : partition, ou null hors prière et le vendredi à midi. */
    maj(dt, u, office, nom) {
      t += dt; const p = ctx.camera.position, vu = Math.hypot(p.x - lieu.x, p.z - lieu.z) < VU; if (troupe.groupe.visible !== vu) troupe.groupe.visible = seuil.maillage.visible = vu; if (!vu) return;
      if (u < avant) for (let i = 0; i < F.length; i++) F[i].pas = 0; avant = u; const n = office ? RANGS[nom] ?? 3 : 0, heure = ctx.temps.heure;
      for (let i = 0; i < F.length; i++) { poser(F[i], u, office, n, heure); F[i].etat = F[i].visible ? 1 : 0; } troupe.maj(ctx.camera); seuil.maj(p);
    },
    /** Le héros dedans : sans courir ni sauter, sans monture, et jamais devant quelqu’un qui prie (deux centimètres de marge : à l’arrondi près, il passait au pas suivant). */
    garder(J, office) {
      const p = J.position; if (dedans(p, 0.4)) {
        const x = lx(p), z = lz(p), x1 = (ax - lieu.x) * c - (az - lieu.z) * s, saut = Math.abs(p.x - ax) + Math.abs(p.z - az) > 4;
        if (J.aCheval && !saut) { p.x = ax; p.z = az; } else { const e = ctx.entrees; if (e) e.saut = e.courir = false; let bout = -9; if (office) for (let i = 0; i < F.length; i++) if (F[i].visible && F[i].rang > -1) bout = Math.max(bout, PETITE.rangs[F[i].rang] + 0.4); if (!saut && x < bout && x1 >= bout) { p.x = X(bout + 0.02, z); p.z = Z(bout + 0.02, z); } }
      }
      ax = p.x; az = p.z;
    },
    /** Ses babouches près de la porte. */
    dechausser(oui) { if (oui !== nus) { nus = oui; seuil.heros(oui ? { x: X(2.2, 3.9), z: Z(2.2, 3.9), a: 0.3 } : null); } },
    liberer() { troupe.liberer(); seuil.liberer(); },
  };
}
