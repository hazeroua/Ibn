// Les bêtes là où elles ont une raison d'être : l'âne à sa charrette, la chèvre au foin, les poules sous les sacs
// de grain, les chats où il y a des souris, les flamants dans l'eau basse du lac. [P]
import { amortir, amortirAngle, creerHasard } from '../../coeur/hasard.js';
import { suivreDetail } from '../../coeur/detail.js';
import { creerAne, creerChevre, creerChat, creerPoule, creerFlamant } from '../animaux.js';
import { dansPlages } from './horaires.js';

const JOUR = [6.2, 19];
/** rayon : ce que la bête parcourt d'elle-même ; fuite : distance à laquelle elle s'écarte ; pas : son allure. */
const PLACES = [
  { fait: creerAne, o: { graine: 2 }, x: 20.6, z: -16.4, angle: 1.9, rayon: 0, broute: 0.45, fuite: 0, heures: JOUR },
  { fait: creerAne, o: { graine: 5, charge: false }, x: 65, z: 22.5, angle: 2.6, rayon: 0, broute: 0.6, fuite: 0 },
  { fait: creerChevre, o: { graine: 4 }, x: 53.2, z: -23.6, angle: -2, rayon: 1.1, broute: 0.6, fuite: 1.6, pas: 0.6 },
  { fait: creerChevre, o: { graine: 9, taille: 0.8 }, x: 54.2, z: -22.2, angle: -1, rayon: 1.4, broute: 0.35, fuite: 2, pas: 0.7 },
  { fait: creerPoule, o: { graine: 1 }, x: 49.8, z: 20.4, angle: 0, rayon: 1.6, fuite: 2.2, pas: 0.5, heures: JOUR },
  { fait: creerPoule, o: { graine: 2 }, x: 50.6, z: 21.2, angle: 2, rayon: 1.6, fuite: 2.2, pas: 0.5, heures: JOUR },
  { fait: creerPoule, o: { graine: 3 }, x: 49.2, z: 19.4, angle: 4, rayon: 1.8, fuite: 2.4, pas: 0.55, heures: JOUR },
  { fait: creerPoule, o: { graine: 4 }, x: 52, z: 21.6, angle: 5, rayon: 1.4, fuite: 2.2, pas: 0.5, heures: JOUR },
  { fait: creerChat, o: { graine: 3 }, x: 28.5, z: 76.2, angle: 0.6, rayon: 1.6, fuite: 1.2, pas: 0.55 },
  { fait: creerChat, o: { graine: 6 }, x: -47.9, z: 13.3, angle: -1, rayon: 0.6, fuite: 0, pas: 0.4 },
  { fait: creerChat, o: { graine: 8 }, x: 25.6, z: -21, angle: 0.8, rayon: 2, fuite: 1.4, pas: 0.6 },
];
const FLAMANTS = 11, LAC = { x: 620, z: 40 }, VUE_LAC = { x: 428, z: 52 };

export function creerBetes(ctx, vu) {
  const h = creerHasard(77), betes = []; let actif = true;
  function ajouter(p) {
    betes.push({ ...p, bx: p.x, bz: p.z, y: p.y ?? null, cx: p.x, cz: p.z, vitesse: 0, attente: h() * 6, bete: null, detail: null, dehors: false, peur: 0, retard: 0, portee: p.portee ?? 75, etat: { vitesse: 0, tourne: 0 } });
  }
  PLACES.forEach(ajouter);
  /** Eau de dix-huit à quarante centimètres : c'est là que les flamants mangent. */
  function semerFlamants() {
    let n = 0;
    for (let k = 0; k < 900 && n < FLAMANTS; k++) {
      const a = Math.atan2(LAC.x - VUE_LAC.x, LAC.z - VUE_LAC.z) + (h() - 0.5) * 2, r = 14 + h() * 62, x = VUE_LAC.x + Math.sin(a) * r, z = VUE_LAC.z + Math.cos(a) * r, sol = ctx.terrain.hauteur(x, z), eau = ctx.terrain.niveauEau?.(x, z) ?? 0;
      if (eau - sol < 0.16 || eau - sol > 0.42) continue;
      if (betes.some((b) => b.lac && Math.hypot(b.x - x, b.z - z) < 1.5)) continue;
      ajouter({ fait: creerFlamant, o: { graine: n + 1 }, x, z, angle: h() * 6.28, rayon: 3, fuite: 13, pas: 0.55, lac: true, portee: 260 }); n++;
    }
  }
  semerFlamants();
  // Tout est fabriqué d'avance : aucune bête ne fait attendre une image pendant le jeu.
  const vues = new Set();
  function preparer() { for (const b of betes) { montrer(b, true); const cle = b.fait.name + (b.lac ? b.o.graine % 5 : b.o.graine); if (!vues.has(cle)) { vues.add(cle); for (const n of [2, 1, 0]) b.bete.reglerDetail?.(n); } montrer(b, false); } }
  function montrer(b, oui) {
    b.dehors = oui; if (oui && !b.bete) { b.bete = b.fait(b.o); b.detail = suivreDetail(b.bete); b.bete.groupe.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); ctx.scene.add(b.bete.groupe); b.y ??= ctx.collisions.sol(b.x, 12.3, b.z); }
    if (b.bete) b.bete.groupe.visible = oui;
  }
  const solDe = (b, x, z) => (b.lac ? ctx.terrain.hauteur(x, z) : b.y);
  function vivre(b, dt, j, d) {
    const dx = b.x - j.x, dz = b.z - j.z, dj = Math.hypot(dx, dz), vite = Math.hypot(ctx.joueur.vitesse?.x ?? 0, ctx.joueur.vitesse?.z ?? 0) > 2.6;
    b.attente -= dt; b.peur -= dt;
    if (b.fuite && dj < b.fuite * (vite ? 1.6 : 1) && b.peur <= 0 && dj > 0.01) {
      // Elle s'écarte, sans aller s'écraser contre un mur
      b.peur = 0.9; const l = b.lac ? 7 : 2.4;
      for (let k = 0; k < 5; k++) { const a = Math.atan2(dx, dz) + (k % 2 ? -1 : 1) * k * 0.5, x = b.x + Math.sin(a) * l, z = b.z + Math.cos(a) * l; if (libre(b, x, z)) { b.cx = x; b.cz = z; break; } }
      if (vite && b.bete.voleter) b.bete.voleter();
    } else if (b.rayon && b.attente <= 0) {
      b.attente = 4 + h() * 12; const a = h() * 6.283, r = b.rayon * Math.sqrt(h()), x = b.bx + Math.sin(a) * r, z = b.bz + Math.cos(a) * r; if (libre(b, x, z)) { b.cx = x; b.cz = z; }
      if (b.broute) b.bete.brouter?.(h() < b.broute);
    } else if (b.broute && b.attente <= 0) { b.attente = 9 + h() * 16; b.bete.brouter?.(h() < b.broute); }
    const ex = b.cx - b.x, ez = b.cz - b.z, l = Math.hypot(ex, ez), v = l > 0.12 ? Math.min((b.pas ?? 0.5) * (b.peur > 0 ? 3.2 : 1), l * 2) : 0, avant = b.angle;
    if (v) b.angle = amortirAngle(b.angle, Math.atan2(ex, ez), b.peur > 0 ? 9 : 4, dt);
    b.vitesse = amortir(b.vitesse, v, 6, dt); b.x += Math.sin(b.angle) * b.vitesse * dt; b.z += Math.cos(b.angle) * b.vitesse * dt; if (b.lac) b.y = solDe(b, b.x, b.z);
    b.etat.vitesse = b.vitesse; b.etat.tourne = dt ? (b.angle - avant) / dt : 0; if (Math.abs(b.etat.tourne) > 6) b.etat.tourne = 0;
    const g = b.bete.groupe; g.position.set(b.x, b.y, b.z); g.rotation.y = b.angle; b.detail(d); b.bete.maj(dt, b.etat);
  }
  function libre(b, x, z) {
    if (b.lac) { const p = -ctx.terrain.hauteur(x, z) + (ctx.terrain.niveauEau?.(x, z) ?? 0); return p > 0.1 && p < 0.5; }
    return ctx.collisions.libre(x, b.y, z, 0.3, 0.6);
  }
  let tour = 0, tick = 0;
  preparer();
  return {
    betes,
    get actif() { return actif; }, set actif(v) { actif = v; if (!v) for (const b of betes) if (b.dehors) montrer(b, false); },
    maj(dt) {
      if (!actif) return; tick++;
      const c = ctx.camera.position, j = ctx.joueur.position, H = ctx.temps.heure;
      // Une bête par image change d'état : rentrée la nuit, sortie le jour, toujours hors de vue.
      const q = betes[tour = (tour + 1) % betes.length], dq = Math.hypot(q.x - c.x, q.z - c.z), oui = dq < q.portee * (q.dehors ? 1.08 : 1) && (!q.heures || dansPlages(H, q.heures));
      if (oui !== q.dehors && (q.lac ? true : dq > q.portee || tick < betes.length * 2 || !vu(q.x, 12, q.z))) montrer(q, oui);
      for (let i = 0; i < betes.length; i++) {
        const b = betes[i]; if (!b.dehors) continue;
        const d = Math.hypot(b.x - c.x, b.z - c.z); b.retard += dt; if ((tick + i) % (d < 14 ? 1 : d < 45 ? 2 : 5)) continue;
        const pas = Math.min(0.1, b.retard); b.retard = 0; vivre(b, pas, j, d);
      }
    },
    liberer() { for (const b of betes) b.bete?.liberer?.(); betes.length = 0; },
  };
}
