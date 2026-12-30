// La caravane de Moussa : elle marche pour de bon entre Bab Bhar et l'oasis, la plus lente devant. [P]
import * as THREE from 'three';
import { amortir, amortirAngle } from '../../coeur/hasard.js';
import { suivreDetail } from '../../coeur/detail.js';
import { creerDromadaire } from '../dromadaire.js';
import { allerRetour, lire } from './convois.js';
import { MODELES as M, HABITS } from '../ville/habitants.js';

const N = 7, ECART = 4.7, V = 1.05, VU = 300, DEPART = { x: 420, z: 560 };

export function creerCaravane(ctx, corps, reserve, fabrique, fiche, dire) {
  const H = ctx.terrain.hauteur, B = allerRetour(ctx.terrain.PISTES.find((p) => p.id === 'oasis').points, 0.5), q = { x: 0, z: 0 }, api = ctx.caravane;
  let u = 0, dm = 1e9; for (let s = 0; s < B.L / 2; s += 5) { lire(B, s, q); const d = Math.hypot(q.x - DEPART.x, q.z - DEPART.z); if (d < dm) { dm = d; u = s; } }
  const betes = Array.from({ length: N }, (_, i) => { const b = reserve.preparer(creerDromadaire(i === N - 1 ? { selle: true, graine: 9, detail: 1 } : { graine: i + 2, charge: true, detail: 1 })); for (const k of [2, 0, 1]) b.reglerDetail?.(k); return { b, x: 0, y: 0, z: 0, angle: 0, etat: { vitesse: 0, tourne: 0 }, retard: 0, d: 1e9 }; });
  // Le petit de la caravane voyage sur la dernière bête, et tient à le faire savoir.
  const { voix, ...o } = HABITS[M.enfant], petit = fabrique({ ...o, graine: 88 }), dp = suivreDetail(petit), etatP = { vitesse: 0, monte: betes[N - 1].b.cavalier, auSol: true, tourne: 0 };
  petit.grosPlan?.(false); petit.groupe.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); betes[N - 1].b.selle.add(petit.groupe);
  const gens = [[18, 8.6, 1.6, 'baton', 'Un chamelier'], [5, 22, -1.5, null, 'Un marchand de sel'], [M.ouvrier, 30.5, 1.4, null, 'Un chamelier']].map(([habit, recul, cote, tient, v]) => { const g = fiche({ role: 'voyageur', tenue: 'voyageur', habit, voix: v }); g.recul = recul; g.deport = cote; g.tient = tient; return g; });
  // Longes d'une bête à l'autre : trois brins qui pendent
  const brin = new THREE.CylinderGeometry(0.016, 0.016, 1, 5); brin.rotateX(Math.PI / 2); const longes = new THREE.InstancedMesh(brin, new THREE.MeshStandardMaterial({ color: 0x5e4c34, roughness: 1 }), (N - 1) * 3); longes.frustumCulled = false; longes.visible = false; longes.name = 'longes'; ctx.scene.add(longes);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e = new THREE.Vector3(), m4 = new THREE.Matrix4(), HAUT = new THREE.Vector3(0, 1, 0), un = new THREE.Vector3(1, 1, 1), qt = new THREE.Quaternion(), mr = new THREE.Matrix4();
  const guide = ctx.pnj.obtenir('guide') ?? ctx.pnj.creer({ id: 'guide', nom: 'Moussa', tenue: 'nomade', x: DEPART.x, z: DEPART.z, role: 'rencontre', geste: 'baton', options: { graine: 41 } });
  guide.sansCollision = true; if (api) { api.guide = Object.assign(api.guide, { position: guide.position }); api.membres = betes; }
  let v = V, dehors = false, tick = 0, parle = 30, place = false;
  const poser = (o2, recul, cote, dt, d) => { lire(B, u - recul - 0.6, q); const x0 = q.x, z0 = q.z; lire(B, u - recul + 0.6, q); const an = Math.atan2(q.x - x0, q.z - z0), av = o2.angle; o2.x = (q.x + x0) / 2 - Math.cos(an) * cote; o2.z = (q.z + z0) / 2 + Math.sin(an) * cote; o2.y = d < 80 ? ctx.collisions.sol(o2.x, H(o2.x, o2.z) + 0.6, o2.z, 0.5) : H(o2.x, o2.z); o2.angle = place ? amortirAngle(o2.angle, an, 4, dt) : an; return dt && place ? Math.max(-1, Math.min(1, (o2.angle - av) / dt)) : 0; };
  return {
    betes, gens, guide, get u() { return u; }, set u(n) { u = n; place = false; }, boucle: B,
    maj(dt) {
      tick++; const cam = ctx.camera.position, j = ctx.joueur.position; lire(B, u, q); const d = Math.hypot(q.x - cam.x, q.z - cam.z);
      // On ne parle pas en marchant loin de lui : si le joueur a engagé la conversation, tout le monde attend.
      const attend = ctx.recit?.occupe && Math.hypot(guide.position.x - j.x, guide.position.z - j.z) < 6; v = amortir(v, attend ? 0 : V, 1.6, dt); u += v * dt; if (u > B.L) u -= B.L;
      if (api) { api.position.x = q.x; api.position.z = q.z; }
      // Le guide est un vrai personnage du récit : il ouvre la marche et reste joignable.
      lire(B, u + 3.4, G); guide.position.x = G.x; guide.position.z = G.z; guide.position.y = d < 90 ? ctx.collisions.sol(G.x, H(G.x, G.z) + 0.6, G.z, 0.5) : H(G.x, G.z); lire(B, u + 4.4, F); guide.angle = Math.atan2(F.x - G.x, F.z - G.z); guide.rester(guide.angle); guide.vitesse.set(0, 0, 0); guide.allure = v;
      const oui = d < VU; if (oui !== dehors) { dehors = oui; place = false; longes.visible = oui; for (const w of betes) w.b.groupe.visible = oui; if (!oui) for (const g2 of gens) { corps.rendre(g2); g2.visible = false; g2.etat = 0; } }
      if (!oui) return;
      for (let i = 0; i < N; i++) {
        const w = betes[i]; w.etat.tourne = poser(w, i * ECART, 0, dt, d); w.etat.vitesse = v; w.d = Math.hypot(w.x - cam.x, w.z - cam.z); w.retard += dt; w.b.groupe.position.set(w.x, w.y, w.z); w.b.groupe.rotation.y = w.angle;
        if (place && (tick + i) % (w.d < 30 ? 1 : w.d < 90 ? 2 : 4)) continue; w.b.approcher(w.d); reserve.ombrer(w.b, w.d < 34); w.b.maj(Math.min(0.1, w.retard), w.etat);
        if (i === N - 1) { dp(w.d); etatP.vitesse = v; petit.maj(Math.min(0.1, w.retard), etatP); } w.retard = 0;
      }
      if (d < 120) for (let i = 0; i < N - 1; i++) {
        const p = betes[i], n = betes[i + 1]; a.set(p.x - Math.sin(p.angle) * 1.15, p.y + 1.3, p.z - Math.cos(p.angle) * 1.15); b.set(n.x + Math.sin(n.angle) * 1.75, n.y + 1.95, n.z + Math.cos(n.angle) * 1.75);
        for (let k = 0; k < 3; k++) { pendre(a, b, k / 3, c); pendre(a, b, (k + 1) / 3, e); const l = c.distanceTo(e); mr.lookAt(e, c, HAUT); qt.setFromRotationMatrix(mr); m4.compose(c.add(e).multiplyScalar(0.5), qt, un.set(1, 1, l)); longes.setMatrixAt(i * 3 + k, m4); }
      }
      longes.instanceMatrix.needsUpdate = true; longes.count = d < 120 ? (N - 1) * 3 : 0;
      for (const g2 of gens) { poser(g2, g2.recul, g2.deport, dt, d); g2.vitesse = v; g2.etat = 1; g2.visible = true; g2.dCam = Math.hypot(g2.x - cam.x, g2.z - cam.z); corps.accorder(g2, g2.dCam, true); if (g2.corps) corps.animer(g2, g2.dCam, dt, g2.tient, Math.hypot(g2.x - j.x, g2.z - j.z) < 6 ? corps.point(j.x, j.y + 1.55, j.z) : null); }
      place = true;
      if ((parle -= dt) < 0) { const w = betes[N - 1]; parle = 8; if (Math.hypot(w.x - j.x, w.z - j.z) < 9 && !ctx.recit?.occupe) { parle = 55; petit.geste(ctx.joueur.aCheval ? 'saluer' : 'montrer'); petit.regarder(corps.point(j.x, j.y + 1.6, j.z)); MOT.corps = CP; CP.humain = petit; dire(MOT, ctx.joueur.aCheval ? 'Le mien est plus haut que le tien !' : 'Je vois la mer d’ici ! Non. Mais je vois ton turban.', 12); } }
    },
    liberer() { longes.removeFromParent(); },
  };
}
/** Point d'une longe qui pend entre deux bêtes. */
const pendre = (a, b, t, s) => { s.lerpVectors(a, b, t); s.y -= 1.5 * t * (1 - t); };
const G = { x: 0, z: 0 }, F = { x: 0, z: 0 }, CP = { humain: null }, MOT = { voix: 'Le petit de la caravane', corps: null };
