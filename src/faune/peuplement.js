/**
 * Qui est là ? Le pays est découpé en cases ; chacune a ses groupes, tirés au sort selon le tableau des espèces, la case et le jour :
 * on retrouve le même troupeau au même endroit. Un groupe s'éveille quand ses bêtes font moins de trois points à l'écran,
 * ou dans le dos du joueur : jamais sous ses yeux. Près de lui, un vrai corps ; au loin, une bête répétée.
 */
import * as THREE from 'three';
import { creerHasard, hacher } from '../coeur/hasard.js';
import { suivreDetail } from '../coeur/detail.js';
import { dansHeures, enSaison, LISTE } from './especes.js';
import { creerConduite, ETAT } from './conduite.js';
import { POSE } from './loin.js';

const CASE = 180, RAYON = 3, COTE = 2 * RAYON + 1, PROCHE = 40, OMBRE = 26, MAX_MEMBRES = 170, MAX_CORPS = 22, FOURRURES = 3;
const BATTRE = { pigeon: 26, cochevis: 34, perdrix: 42, huppe: 20, outarde: 15, heron: 11, aigrette: 15, echasse: 24, flamant: 17, vautour: 7 };

export function creerPeuplement(ctx, { silhouettes, lointains, traces }) {
  const { terrain, scene } = ctx, h = creerHasard(1347), hauteur = terrain.hauteur, eau = terrain.niveauEau ?? (() => 0), groupes = [], cases = new Map(), nPt = new THREE.Vector3();
  const membres = Array.from({ length: MAX_MEMBRES }, (_, i) => ({ libre: true, g: null, x: 0, y: 0, z: 0, sol: 0, angle: 0, v: 0, vy: 0, alt: 0, haut: 0, montee: 1, cx: 0, cz: 0, etat: 0, t: 0, temps: h() * 50, dist: h() * 20, delai: 0, jeu: null, graine: i, taille: 1, allant: 1, biais: 0, phase: h() * 6, bat: 1, roulis: 0, bloque: 0, retard: 0, corps: null, pas: 0, pente: 0, devers: 0, e: { vitesse: 0, tourne: 0, auSol: true, vy: 0 } }));
  const corps = new Map(); let corpsPris = 0, neuf = true, tour = 0, tick = 0, idCase = 0, jour = ctx.temps.jour;
  const cam = { x: 0, y: 0, z: 0, dx: 0, dz: 1 };

  // ——— Les corps, fabriqués une fois au chargement ———
  for (const E of LISTE) {
    const l = []; for (let i = 0; i < E.corps; i++) { const b = E.fait({ graine: i + 1, detail: i ? 0 : 2 }); if (!i) for (const k of [2, 1, 0]) b.reglerDetail?.(k); b.approcher = suivreDetail(b); b.mailles = []; b.groupe.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; b.mailles.push(o); } }); b.ombre = false; b.fourrure = false; b.groupe.rotation.order = 'YXZ'; b.groupe.visible = false; scene.add(b.groupe); l.push(b); } corps.set(E, l);
  }
  // Le pelage de près naît au premier besoin : un seul suffit pour que son programme soit prêt avant la partie (sinon, plusieurs secondes d'arrêt devant le premier lièvre)
  { const b = [...corps.values()].flat().find((q) => q.pelage); b?.pelage(true); b?.pelage(false); }
  const ombrer = (b, oui) => { if (b.ombre === oui) return; b.ombre = oui; for (let i = 0; i < b.mailles.length; i++) if (b.mailles[i].name !== 'pelage') b.mailles[i].castShadow = oui; };
  function prendre(m) { const l = corps.get(m.g.E); if (!l.length || corpsPris >= MAX_CORPS) return; const b = l.splice(m.graine % l.length, 1)[0]; corpsPris++; m.corps = b; b.neuf = true; m.pente = m.devers = 0; b.groupe.visible = true; b.echelle0 ??= b.groupe.scale.x; b.groupe.scale.setScalar(b.echelle0 * m.taille); b.brouter?.(m.etat === ETAT.paitre); b.serrer?.(m.etat === ETAT.serrer); b.coucher?.(m.etat === ETAT.dormir); }
  function rendre(m) { const b = m.corps; if (!b) return; m.corps = null; corpsPris--; b.groupe.visible = false; b.regarder?.(null); b.pelage?.(false); b.fourrure = false; corps.get(m.g.E).push(b); }

  // ——— Où une bête peut se tenir ———
  function convient(E, x, z, rive = false) {
    if (!(E.milieux[terrain.biome(x, z)] > 0)) return false;
    if (E.ville) { const v = Math.hypot(x, z); if (v < E.ville[0] || v > E.ville[1]) return false; }
    const y = hauteur(x, z), prof = eau(x, z) - y;
    if (E.eau) { if (prof < E.eau[0] || prof > E.eau[1]) return false; } else if (prof > (rive ? 0.02 : -0.12)) return false;
    if (E.mur) return ctx.collisions.libre(x, monde.solDe(E, x, z, y) + 0.1, z, 0.12, 0.2);
    const n = terrain.normale(x, z, nPt) ?? nPt; return n.y > (E.pente ?? 0.82);
  }
  const monde = {
    ctx, h, hauteur, convient, collisions: ctx.collisions,
    solDe: (E, x, z, y) => (E.mur ? ctx.collisions.sol(x, 12.4, z) : hauteur(x, z)), battre: (E) => BATTRE[E.nom] ?? 18,
    signaler(g, mx, mz) {
      const d = Math.hypot(g.membres[0].x - cam.x, g.membres[0].z - cam.z); ctx.evenements.emettre('faune_fuite', { espece: g.E.nom, x: g.membres[0].x, z: g.membres[0].z, nombre: g.n, vol: !!g.E.vol, deX: mx, deZ: mz });
      if (g.E.vol && d < 160) ctx.son?.jouer('envol', { distance: d, volume: Math.min(1.2, 0.35 + g.n * 0.08), pan: cote(g.membres[0].x, g.membres[0].z, d) });
      for (let i = 0; i < groupes.length; i++) { const q = groupes[i]; if (q !== g && q.actif && q.enFuite <= 0 && (q.x - mx) ** 2 + (q.z - mz) ** 2 < 45 ** 2) q.alerte = Math.max(q.alerte, 4); } // l'inquiétude se transmet d'une espèce à l'autre
    },
  };
  const conduite = creerConduite(monde);
  const cote = (x, z, d) => Math.max(-0.85, Math.min(0.85, ((x - cam.x) * -cam.dz + (z - cam.z) * cam.dx) / Math.max(1, d)));
  /** Dans le champ de la caméra, avec de la marge. */
  function vu(x, z, d, marge = 0) { return d < 3 || ((x - cam.x) * cam.dx + (z - cam.z) * cam.dz) / d > 0.42 - marge; }

  // ——— Tirage d'une case ———
  function peupler(ci, cj) {
    const liste = []; let place = 3, menus = 7; // une petite bête ne se voit que de près : il en faut plus pour en croiser une
    for (let k = 0; k < LISTE.length * 3; k++) {
      const E = LISTE[(k + hacher(ci, cj, jour)) % LISTE.length], menu = E.portee < 130, fois = Math.floor(k / LISTE.length); if ((fois && !menu) || !enSaison(E, ctx.temps.mois ?? 9) || (menu ? menus : place) <= 0) continue;
      const r = creerHasard(hacher(ci, cj, jour * 37 + E.rang + fois * 911)), essais = E.eau ? 16 : E.mur ? 8 : 3, sort = r();
      for (let i = 0; i < essais; i++) {
        const x = (ci + r()) * CASE, z = (cj + r()) * CASE, p = E.milieux[terrain.biome(x, z)] ?? 0; if (sort > p || !convient(E, x, z)) continue;
        liste.push({ E, x, z, gite: { x, z }, etale: E.etale, n: 0, voulu: E.groupe[0] + Math.floor(r() * (E.groupe[1] - E.groupe[0] + 1)), membres: [], actif: false, alerte: 0, enFuite: 0, parti: false, sommeil: false, boit: false, eau: undefined, proie: null, faim: 10 + r() * 40, dj: 999, oeil: 0, voix: r() * 20, t: r() * 0.25, d: 999, graine: Math.floor(r() * 1e4) }); if (menu) menus--; else place--; break;
      }
    }
    return liste;
  }
  function parcourirCases() {
    const ci = Math.floor(cam.x / CASE), cj = Math.floor(cam.z / CASE);
    for (let k = 0; k < (neuf ? COTE * COTE : 1); k++) {
      const n = idCase = (idCase + 1) % (COTE * COTE), i = ci + (n % COTE) - RAYON, j = cj + Math.floor(n / COTE) - RAYON, cle = (i + 4096) * 8192 + j + 4096; let c = cases.get(cle);
      if (c && c.jour !== jour && !c.groupes.some((g) => g.actif)) { oublier(c); cases.delete(cle); c = null; }
      if (!c) { c = { i, j, jour, groupes: peupler(i, j) }; cases.set(cle, c); for (const g of c.groupes) groupes.push(g); }
    }
    if (tick % 30 === 0) for (const [cle, c] of cases) if ((Math.abs(c.i - ci) > RAYON + 1 || Math.abs(c.j - cj) > RAYON + 1) && !c.groupes.some((g) => g.actif)) { oublier(c); cases.delete(cle); }
  }
  function oublier(c) { for (const g of c.groupes) { const i = groupes.indexOf(g); if (i >= 0) groupes.splice(i, 1); } }

  function eveiller(g) {
    const E = g.E; if (g.parti) { g.parti = false; g.x = g.gite.x; g.z = g.gite.z; } g.n = 0; g.membres.length = 0;
    for (let i = 0; i < membres.length && g.n < g.voulu; i++) {
      const m = membres[i]; if (!m.libre) continue; let ok = false;
      for (let k = 0; k < 9 && !ok; k++) { const a = h() * 6.2832, r = g.etale * Math.sqrt(h()); m.x = g.x + Math.sin(a) * r; m.z = g.z + Math.cos(a) * r; ok = convient(E, m.x, m.z); }
      if (!ok) { if (g.n) break; m.x = g.x; m.z = g.z; }
      m.libre = false; m.g = g; m.graine = g.graine + g.n; m.taille = 0.9 + 0.2 * h(); m.allant = 0.85 + 0.25 * h(); m.biais = (h() - 0.5) * 0.9; m.angle = h() * 6.2832; m.v = m.vy = m.alt = m.roulis = m.delai = m.bloque = m.retard = 0; m.jeu = null; m.cx = m.x; m.cz = m.z; m.y = m.sol = monde.solDe(E, m.x, m.z, 0); g.membres.push(m); g.n++;
      g.sommeil = !!E.dort && dansHeures(ctx.temps.heure, E.dort); conduite.choisir(m); m.t *= h();
    }
    g.actif = g.n > 0;
  }
  function endormir(g) { for (const m of g.membres) { rendre(m); m.libre = true; m.g = null; } g.membres.length = 0; g.n = 0; g.actif = false; g.proie = null; g.enFuite = 0; }

  /** Le corps suit la pente : le nez monte avec elle, et il se penche un peu en travers. */
  function epouser(m, E, dt) { const s = Math.sin(m.angle), c = Math.cos(m.angle), l = E.h * 0.45, k = Math.min(1, dt * 6 + (m.corps.neuf ? 1 : 0)); m.corps.neuf = false; const p = Math.atan((hauteur(m.x + s * l, m.z + c * l) - hauteur(m.x - s * l, m.z - c * l)) / (2 * l)) * 0.9, d = Math.atan((hauteur(m.x + c * l, m.z - s * l) - hauteur(m.x - c * l, m.z + s * l)) / (2 * l)) * 0.5; m.pente += (p - m.pente) * k; m.devers += (d - m.devers) * k; }

  const poils = [null, null, null], dPoils = [1e9, 1e9, 1e9];
  function dessiner(m, d, dt, E) {
    if (m.etat === ETAT.voler && m.alt > 0.02) { rendre(m); silhouettes.poser(E.silhouette, m.x, m.y + E.h * 0.55, m.z, m.angle, m.roulis, Math.max(-0.5, Math.min(0.6, Math.atan2(m.vy, Math.max(3, m.v)))), m.phase, 0.25 + 0.6 * m.bat, m.taille); return; }
    if (!m.corps && d < PROCHE) prendre(m); else if (m.corps && d > PROCHE + 6) rendre(m);
    const b = m.corps;
    if (b) {
      b.groupe.position.set(m.x, m.y, m.z); if (!E.vol && !E.mur) epouser(m, E, dt); b.groupe.rotation.set(-m.pente, m.angle, m.devers); b.approcher(d); ombrer(b, d < OMBRE); b.brouter?.(m.etat === ETAT.paitre || (m.etat === ETAT.marcher && !!E.broute && E.h < 0.4 && m.v < 0.05)); b.serrer?.(m.etat === ETAT.serrer); b.coucher?.(m.etat === ETAT.dormir);
      if (m.etat === ETAT.veiller && m.g.alerte > 0 && d < 30) b.regarder?.(ctx.camera); else b.regarder?.(null);
      if (m.etat === ETAT.voler) b.voleter?.(); b.maj(dt, m.e);
      if (b.pelage && d < 11) for (let k = 0; k < FOURRURES; k++) if (d < dPoils[k]) { for (let q = FOURRURES - 1; q > k; q--) { poils[q] = poils[q - 1]; dPoils[q] = dPoils[q - 1]; } poils[k] = b; dPoils[k] = d; break; }
      if (traces && E.trace && m.v > 0.1 && d < 24 && m.alt <= 0) { m.pas += m.v * dt; if (m.pas > E.h * 0.42 + 0.05) { m.pas = 0; traces.marquer(E.trace, m.x, m.z, m.angle, E.h); } }
      return;
    }
    const pose = m.etat === ETAT.dormir ? POSE.couche : m.v > E.pas * 2 ? POSE.course : m.v > 0.06 ? POSE.marche : m.etat === ETAT.paitre ? POSE.broute : POSE.debout;
    lointains.poser(E.rang, m.x, m.y, m.z, m.angle, pose, pose === POSE.broute ? m.temps + m.graine : m.dist, m.taille);
  }
  function fourrer() { for (const g of groupes) if (g.actif) for (let i = 0; i < g.n; i++) { const b = g.membres[i].corps; if (!b?.pelage) continue; const oui = b === poils[0] || b === poils[1] || b === poils[2]; if (b.fourrure !== oui) { b.fourrure = oui; b.pelage(oui); } } poils.fill(null); dPoils.fill(1e9); }

  return {
    groupes, membres, conduite, monde, cases, get corpsPris() { return corpsPris; }, vu, cote, cam,
    /** Fait venir un groupe d'une espèce en un point, pour une scène. */
    inviter(E, x, z, n) { const g = peuplerUn(E, x, z, n); groupes.push(g); eveiller(g); return g; },
    maj(dt) {
      tick++; const p = ctx.camera.position, e = ctx.camera.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; if (Math.hypot(p.x - cam.x, p.z - cam.z) > 60) neuf = true;
      cam.x = p.x; cam.y = p.y; cam.z = p.z; cam.dx = -e[8] / l; cam.dz = -e[10] / l; jour = ctx.temps.jour; const heure = ctx.temps.heure, plongee = Math.abs(e[9]) > 0.85;
      parcourirCases();
      for (let i = 0; i < groupes.length; i++) {
        const g = groupes[i], E = g.E, rx = g.actif ? g.membres[0].x : g.x, rz = g.actif ? g.membres[0].z : g.z, d = g.d = Math.hypot(rx - cam.x, rz - cam.z), dehors = dansHeures(heure, E.heures);
        if (!g.actif) { if (dehors && d < E.portee && (neuf || d > E.portee * 0.85 || (!plongee && !vu(rx, rz, d) && d > 25))) eveiller(g); if (!g.actif) continue; } else if (d > E.portee * 1.15 || (!dehors && (d > E.portee * 0.85 || (!plongee && !vu(rx, rz, d) && d > 25)))) { endormir(g); continue; }
        g.t -= dt; if (g.t < 0) { conduite.penser(g, 0.25, groupes); g.t = 0.25; }
        if (E.voix && (g.voix -= dt) < 0) { g.voix = E.voix.chaque * (0.6 + h() * 0.9); if (dansHeures(heure, E.voix.heures) && d < 260) ctx.son?.jouer(E.voix.nom, { espece: E.voix.espece, distance: d, volume: E.voix.volume, pan: cote(rx, rz, d), ambiant: true }); }
        for (let k = 0; k < g.n; k++) {
          const m = g.membres[k], dm = Math.hypot(m.x - cam.x, m.z - cam.z), rythme = dm < 24 ? 1 : dm < 70 ? 2 : m.v > 4 ? 2 : 4; m.retard += dt; let pas = 0;
          if ((tick + k) % rythme === 0) { pas = Math.min(0.12, m.retard); m.retard = 0; conduite.mouvoir(m, pas, dm); }
          if (pas || !m.corps) dessiner(m, dm, pas, E);
        }
      }
      fourrer(); neuf = false; tour++;
    },
    compter() { let n = 0; for (const g of groupes) if (g.actif) n += g.n; return n; },
    liberer() { for (const g of groupes) if (g.actif) endormir(g); for (const l of corps.values()) for (const b of l) b.liberer?.(); },
  };
  function peuplerUn(E, x, z, n) { return { E, x, z, gite: { x, z }, etale: E.etale, n: 0, voulu: n ?? E.groupe[0], membres: [], actif: false, alerte: 0, enFuite: 0, parti: false, sommeil: false, boit: false, eau: undefined, proie: null, faim: 30, dj: 999, oeil: 0, voix: 5, t: 0, d: 999, graine: Math.floor(h() * 1e4) }; }
}
