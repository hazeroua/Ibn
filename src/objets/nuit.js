/**
 * Ce qu'une lanterne attire, la nuit : des papillons, les regards, un chien qui n'est à personne, et le veilleur.
 * Le veilleur [P] : se promener la nuit sans lumière était suspect ; avec une lumière, on vous demande seulement qui vous êtes.
 */
import * as THREE from 'three';
import { amortir, amortirAngle, borner } from '../coeur/hasard.js';
import { creerChien } from '../personnages/campagne_betes.js';

/** Son identité est aussi le nom que lisent les dialogues : il n'est pas « le garde du souk ». */
const NB = 6, ID = 'Le veilleur';
/** Papillons de nuit : deux ailes qui battent, une ronde qui se casse sans cesse. Un seul appel de dessin. */
function papillons() {
  const g = new THREE.InstancedBufferGeometry(), a = 0.0055; g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -a * 0.7, a * 1.5, 0, -a, a, 0, a, 0, 0, a * 0.7, 0, 0, -a * 0.7, -a * 1.5, 0, -a, -a, 0, a, 0, 0, a * 0.7], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]);
  const n = new Float32Array(NB); for (let i = 0; i < NB; i++) n[i] = i * 5.13 + 0.7; g.setAttribute('rang', new THREE.InstancedBufferAttribute(n, 1)); g.instanceCount = NB;
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { centre: { value: new THREE.Vector3() }, temps: { value: 0 }, force: { value: 0 } },
    vertexShader: `attribute float rang; uniform vec3 centre; uniform float temps, force; varying float vL;
      vec3 vol(float t) { float r = 0.13 + 0.09 * sin(t * 1.7 + rang) + 0.06 * sin(t * 4.1 + rang * 2.0), a = t * (2.1 + 0.5 * sin(rang)) + rang + 0.7 * sin(t * 2.9 + rang); return vec3(cos(a) * r, 0.05 * sin(t * 3.3 + rang * 3.0) + 0.05 * sin(t * 1.1 + rang) + 0.01, sin(a) * r); }
      void main() { float t = temps * (0.85 + 0.1 * sin(rang * 7.0)); vec3 p = vol(t), d = normalize(vol(t + 0.03) - p), c = normalize(cross(vec3(0.0, 1.0, 0.0), d)), h = cross(d, c); float b = sin(temps * 46.0 + rang * 9.0) * 1.0, x = position.x;
        vec3 q = c * x * cos(b) + h * abs(x) * sin(b) + d * position.z; vL = 1.0 / (0.35 + 22.0 * dot(p, p)); gl_Position = projectionMatrix * viewMatrix * vec4(centre + p + q * step(0.05, force), 1.0); }`,
    fragmentShader: 'uniform float force; varying float vL; void main() { gl_FragColor = vec4(vec3(0.62, 0.4, 0.2) * vL * force * 0.5, 1.0); }' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.visible = false; o.name = 'papillons'; return o;
}

const QUESTIONS = [
  { texte: 'Un étudiant.', trace: 'veilleur_etudiant', suite: 'À cette heure-ci ? Soit tu étudies trop, soit tu mens bien.' },
  { texte: 'Rachid.', trace: 'veilleur_rachid', suite: 'Rachid est passé tout à l’heure. Il a dit qu’il s’appelait Abd al-Rahman.' },
  { texte: 'Quelqu’un qui cherche son chemin.', trace: 'veilleur_perdu', suite: 'Prends la rue qui monte. Si elle descend, c’est que tu es dans l’autre sens.' },
];
const REVOIR = { veilleur_etudiant: 'Encore l’étudiant. Alors, ce livre ? Il avance ?', veilleur_rachid: 'Bonsoir, « Rachid ». Il y a déjà eu deux Rachid, ce soir.', veilleur_perdu: 'Toujours perdu ? Au moins, tu te perds avec de la lumière.' };

export function creerNuit(ctx, lanterne) {
  const mites = papillons(); ctx.scene.add(mites); const { joueur } = ctx, W = new THREE.Vector3();
  let chien = null, chienEtat = 'absent', duree = 0, tic = 0, jappe = 6, bute = 0, faufile = 0, veilleur = null, vu = false, enVille = false, salues = [];
  const c = { p: new THREE.Vector3(), v: new THREE.Vector3(), angle: 0, allure: 0, tourne: 0 }, pas = { vitesse: 0, tourne: 0, auSol: true, vy: 0 };
  ctx.evenements.on('jour', () => { vu = false; });

  const route = new Int16Array(64), O = { x: 0, y: 0, z: 0 }, D = { x: 0, y: 0, z: 0 }, versChien = { x: 0, z: 0, direct: false }, versVeilleur = { x: 0, z: 0, direct: false };
  function libre(a, x, z) { const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz); if (d < 0.3) return true; O.x = a.x; O.y = a.y + 0.9; O.z = a.z; D.x = dx / d; D.z = dz / d; return ctx.collisions.rayon(O, D, d) > d - 0.35; }
  /** Où marcher pour rejoindre le joueur sans traverser les maisons : droit sur lui s'il est en vue, sinon par les rues. */
  function guider(a, vers) {
    const j = joueur.position, R = ctx.pnj.foule?.vie?.rues; vers.x = j.x; vers.z = j.z; if ((vers.direct = libre(a, j.x, j.z)) || !R) return;
    const n = R.chemin(R.proche(a.x, a.z), R.proche(j.x, j.z), route); if (!n) return; let k = 0; for (let i = 1; i < Math.min(n, 4); i++) if (libre(a, R.X[route[i]], R.Z[route[i]])) k = i; vers.x = R.X[route[k]]; vers.z = R.Z[route[k]];
  }

  /** Un point de rue hors de vue, à bonne distance, d'où l'on peut venir à pied. */
  function coin(r0, r1) { const R = ctx.pnj.foule?.vie?.rues, j = joueur.position; if (!R?.auHasard) return -1; for (let k = 0; k < 20; k++) { const i = R.auHasard(j.x, j.z, r0, r1); if (i < 0 || R.vu(R.X[i], j.y + 1, R.Z[i])) continue; const n = R.chemin(i, R.proche(j.x, j.z), route); if (n > 0 && n < 7) return i; } return -1; }

  function majChien(dt) {
    const j = joueur.position, attire = lanterne.allumee && enVille && !joueur.aCheval;
    if (chienEtat === 'absent') { if (!attire || duree < 14) return; const i = coin(12, 26); if (i < 0) return; const R = ctx.pnj.foule.vie.rues; if (!chien) { chien = creerChien({ graine: 7, content: 0.2 }); chien.groupe.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); ctx.scene.add(chien.groupe); } c.p.set(R.X[i], ctx.collisions.sol(R.X[i], j.y + 0.5, R.Z[i]), R.Z[i]); chien.groupe.visible = true; chienEtat = 'suit'; guider(c.p, versChien); }
    const dx = j.x - c.p.x, dz = j.z - c.p.z, d = Math.hypot(dx, dz), vj = Math.hypot(joueur.vitesse.x, joueur.vitesse.z);
    if (!attire && chienEtat === 'suit' && duree <= 0) chienEtat = 'part'; if (attire && chienEtat === 'part') chienEtat = 'suit';
    let but = 0; if (chienEtat === 'suit') { but = d > 9 ? 3.4 : d > 2.6 ? Math.max(1.1, Math.min(4, vj * 1.02)) : d < 1.2 ? -0.4 : 0; } else but = 1.3;
    if (d > 45 || (chienEtat === 'part' && d > 24)) { chien.groupe.visible = false; chienEtat = 'absent'; duree = 0; return; }
    const droit = chienEtat === 'part' || versChien.direct, cap = (droit ? Math.atan2(dx, dz) : Math.atan2(versChien.x - c.p.x, versChien.z - c.p.z)) + (chienEtat === 'part' ? Math.PI : d > 4 && droit ? 0.22 * Math.sin(ctx.temps.ecoule * 0.7) : 0) + (bute > 0.25 && faufile <= 0 ? (Math.sin(ctx.temps.ecoule * 0.45) > 0 ? 1.1 : -1.1) : 0), avant = c.angle, ax = c.p.x, az = c.p.z; c.angle = amortirAngle(c.angle, cap, 5, dt); c.tourne = dt > 0 ? (c.angle - avant) / dt : 0; c.allure = amortir(c.allure, but, 5, dt);
    c.v.x = Math.sin(c.angle) * c.allure; c.v.z = Math.cos(c.angle) * c.allure; c.v.y -= 14 * dt;
    // Une jarre, un seuil : il contourne ; s'il n'y arrive pas, il se faufile (sa route évite déjà les murs)
    if (faufile > 0) { faufile -= dt; c.p.x += c.v.x * dt; c.p.z += c.v.z * dt; c.p.y = ctx.collisions.sol(c.p.x, c.p.y + 0.4, c.p.z); c.v.y = 0; } else {
      const r = ctx.collisions.deplacer(c.p, c.v, dt, 0.2, 0.5); if (r.auSol) c.v.y = 0;
      bute = c.allure > 0.6 && Math.hypot(c.p.x - ax, c.p.z - az) < 0.4 * c.allure * dt ? bute + dt : Math.max(0, bute - 0.4 * dt); if (bute > 1.4) { bute = 0; faufile = 1.6; }
    }
    chien.content = borner(chien.content + (d < 3.5 ? 0.25 : -0.05) * dt, 0.15, 1.2); chien.groupe.position.copy(c.p); chien.groupe.rotation.y = c.angle; pas.vitesse = Math.abs(c.allure); pas.tourne = borner(c.tourne, -4, 4); if (d < 7) chien.regarder?.(lanterne.position); chien.maj(dt, pas);
    if ((jappe -= dt) < 0) { jappe = 14 + 18 * Math.random(); if (d < 6) ctx.son?.jouer('chien', { volume: 0.35, distance: d }); }
  }

  async function interroger() {
    const m = ctx.recit?.moteur, f = m?.etat?.faits ?? {}, deja = QUESTIONS.find((q) => f[q.trace]); vu = true; veilleur.geste(null);
    const lignes = deja ? [{ qui: ID, texte: REVOIR[deja.trace] }] : [{ qui: ID, texte: lanterne.allumee ? 'Une lampe, à la bonne heure. Et derrière la lampe, qui va là ?' : 'Pas de lampe, pas de nom. Qui va là ?', geste: 'montrer', choix: QUESTIONS.map((q) => ({ texte: q.texte, trace: q.trace, suite: () => { ctx.evenements.emettre('trace', q.trace); return [{ qui: ID, texte: q.suite, geste: 'saluer' }]; } })) }];
    await m.acteurs.converser(lignes, { autre: ID }); partir();
  }
  function partir() {
    const v = veilleur; if (!v) return; veilleur = null; retirer?.(); retirer = null; v.regarde = false; v.geste('eclairer', { boucle: true }); const i = ctx.pnj.foule?.vie?.rues?.auHasard?.(v.position.x, v.position.z, 24, 60) ?? -1, R = ctx.pnj.foule?.vie?.rues;
    const fin = () => { const j = joueur.position; if (Math.hypot(v.position.x - j.x, v.position.z - j.z) < 26 && R?.vu?.(v.position.x, v.position.y + 1, v.position.z)) { setTimeout(fin, 3000); return; } ctx.pnj.retirer(ID); }; if (i >= 0) v.allerA(R.X[i], R.Z[i], { vitesse: 1.2, delai: 50 }).then(fin); else setTimeout(fin, 8000);
  }
  let retirer = null, attente = 0;
  function suivreRues() { veilleur.suivre(versVeilleur, { distance: versVeilleur.direct ? 3.1 : 0.4, vitesse: 1.9 }); }
  function appeler(i) {
    const R = ctx.pnj.foule.vie.rues; if (ctx.pnj.obtenir(ID)) return;
    veilleur = ctx.pnj.creer({ id: ID, tenue: 'garde', x: R.X[i], z: R.Z[i], options: { graine: 77 } }); guider(veilleur.position, versVeilleur); suivreRues(); veilleur.geste('eclairer', { boucle: true }); attente = 0; let dit = false;
    veilleur.aPortee = () => { if (dit) return; dit = true; ctx.interface.rumeur(ID, 'Qui va là ?'); ctx.son?.jouer('dialogue'); };
    retirer = ctx.recit.moteur.interactions.ajouter({ id: 'veilleur', pnj: ID, rayon: 4, priorite: 6, texte: 'Répondre au veilleur', si: () => !joueur.aCheval, faire: interroger });
  }

  return {
    mites, get chien() { return chienEtat === 'absent' ? null : chien; }, get veilleur() { return veilleur; }, appeler: () => { const i = coin(9, 30); if (i >= 0) appeler(i); return i >= 0; },
    maj(dt, eclat) {
      const j = joueur.position, vj = Math.hypot(joueur.vitesse.x, joueur.vitesse.z), nuit = ctx.ciel?.nuit > 0.5; enVille = Math.abs(j.x) < 170 && Math.abs(j.z) < 150 && j.y < 15;
      const u = mites.material.uniforms; u.force.value = amortir(u.force.value, eclat > 0.5 && nuit && vj < 3.5 ? 1 : 0, 0.7, dt); mites.visible = u.force.value > 0.02; if (mites.visible) { u.temps.value = (u.temps.value + dt) % 600; W.lerp(lanterne.position, Math.min(1, dt * 7)); if (W.distanceToSquared(lanterne.position) > 1) W.copy(lanterne.position); u.centre.value.copy(W); }
      duree = lanterne.allumee && nuit ? duree + dt : Math.max(0, Math.min(duree, 6) - dt); if (chienEtat !== 'absent' || duree > 14) majChien(dt);
      if ((tic -= dt) > 0) return; tic = 0.5; if (chienEtat === 'suit') guider(c.p, versChien); if (veilleur) { guider(veilleur.position, versVeilleur); suivreRues(); }
      // On se retourne sur une lumière qui approche
      const T = ctx.pnj.foule?.gens; if (T && nuit) for (const g of T) { const d = Math.hypot(g.x - j.x, g.z - j.z), oui = lanterne.allumee && d < 4 && Math.abs(g.y - j.y) < 2; if (oui && !g.eclaire) { g.eclaire = true; g.salueAvant = g.salue; g.salue = 1e9; } else if (!oui && g.eclaire) { g.eclaire = false; g.salue = g.salueAvant ?? -1e9; } }
      if (veilleur) { const d = Math.hypot(veilleur.position.x - j.x, veilleur.position.z - j.z); if (!ctx.recit?.occupe) attente += 0.5; if (d < 9) veilleur.aPortee(); if (attente > 45 || d > 60) partir(); } else if (!vu && nuit && enVille && !joueur.aCheval && duree > 40 && !ctx.recit?.occupe && ctx.recit?.demarre && !ctx.interface.ouvert && ctx.recit.courante?.type === 'libre') { const i = coin(12, 26); if (i >= 0) appeler(i); }
    },
  };
}
