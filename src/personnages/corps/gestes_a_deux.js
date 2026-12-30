// Deux personnes filmées ensemble, rejouées ensemble : placées à leur vraie distance, lancées au même instant,
// et la main de l'une posée pour de bon sur l'autre. La prise se calcule à chaque image, sur le corps réel de chacun : ni écart, ni main dans la chair.
import * as THREE from 'three';
import { I, D } from './squelette.js';
import { adoucir, borner } from './maths.js';
import { CLIPS, lireClip, rebaser } from './gestes_donnees.js';

const libre = new Float32Array(I.TAILLE), PLACES = [I.B, I.JAMBEG, I.JAMBED], DOS = [I.BR, I.V, I.T];

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const BRAS = D.epaule[1] - D.coude, AVANT = D.coude - D.poignet, PORTEE = (BRAS + AVANT) * 0.985, PAUME = 0.088, CREUX = 0.02;
const RAMPE = 0.32, FERME = { epaule: 0.4, haut: 0.3, avant: 0.74, main: 0.46, objet: 0.55 };
const eul = new THREE.Euler(), m4 = new THREE.Matrix4(), q1 = Q(), q2 = Q(), qMain = Q(), qAvant = Q(), v1 = V(), v2 = V(), ax = V(), ay = V(), az = V();
const point = V(), doigts = V(), creux = V(), epMonde = V(), but = V(), ep = V(), u = V(), pli = V(), hautBras = V(), paume = V();

/** Le buste d'une personne, calculé depuis sa pose du moment. */
class Buste {
  constructor(h) { this.h = h; this.p = V(); this.q = Q(); this.qMonde = Q(); this.inv = new THREE.Matrix4(); this.mat = new THREE.Matrix4(); }
  lire(P) {
    const { os, maille, groupe } = this.h; os.racine.updateMatrix(); maille.updateWorldMatrix(true, false);
    this.mat.multiplyMatrices(maille.matrixWorld, os.racine.matrix); this.inv.copy(this.mat).invert();
    this.p.set(P[0], D.bassin + P[1], P[2]);
    this.q.setFromEuler(eul.set(P[3], P[4], P[5], 'YXZ')); this.p.add(v1.set(0, D.ventre - D.bassin, 0).applyQuaternion(this.q));
    this.q.multiply(q1.setFromEuler(eul.set(P[6], P[7], P[8], 'YXZ'))); this.p.add(v1.set(0, D.torse - D.ventre, 0).applyQuaternion(this.q));
    this.q.multiply(q1.setFromEuler(eul.set(P[9], P[10], P[11], 'YXZ')));
    groupe.getWorldQuaternion(this.qMonde).multiply(os.racine.quaternion).multiply(this.q);
  }
  versMonde(v) { return v.applyQuaternion(this.q).add(this.p).applyMatrix4(this.mat); }
  versBuste(v) { return v.applyMatrix4(this.inv).sub(this.p).applyQuaternion(q1.copy(this.q).invert()); }
}

const direction = (v, os) => v.transformDirection(os.matrixWorld);
/** Point touché chez l'autre (point), direction des doigts (doigts) et côté de la paume (creux), dans le monde. Faux : seule la place de la main compte. */
function viser(autre, sur, s, moi) {
  const c = sur.at(-1), t = c === 'G' ? 1 : -1, o = autre.os, e = autre.taille / 1.75;
  if (sur.startsWith('epaule')) {
    // La paume épouse l'arrondi : à plat dessus si l'avant-bras arrive de haut, sur le devant s'il monte vers l'épaule
    const os = o.torse; os.updateWorldMatrix(true, false);
    point.copy(o['bras' + c].position).applyMatrix4(os.matrixWorld); doigts.subVectors(point, epMonde); doigts.y = 0; doigts.normalize();
    direction(v1.set(0, -1, 0), moi.os['avantBras' + (s > 0 ? 'G' : 'D')]); const f = 0.6 * borner(Math.asin(borner(v1.y, -1, 1)), 0, 1.15), cf = Math.cos(f), sf = Math.sin(f);
    creux.set(0, -cf, 0).addScaledVector(doigts, sf); doigts.multiplyScalar(cf); doigts.y += sf; point.addScaledVector(creux, -0.06 * e); return true;
  }
  if (sur.startsWith('haut')) {
    // De tout près : la paume entière sur le haut du bras, les doigts dans le sens du bras qui vient
    const os = o.torse; os.updateWorldMatrix(true, false); point.copy(o['bras' + c].position); point.x += t * 0.012; point.y -= 0.03; point.applyMatrix4(os.matrixWorld);
    direction(creux.set(-t * 0.5, -0.85, -0.05), os); doigts.subVectors(point, epMonde); doigts.y *= 0.25; doigts.normalize(); point.addScaledVector(creux, -0.078 * e); return true;
  }
  if (sur.startsWith('avant')) {
    // La main se referme sur l'avant-bras, sous le coude
    const os = o['avantBras' + c]; os.updateWorldMatrix(true, false);
    point.set(0, -0.07, 0).applyMatrix4(os.matrixWorld); direction(ax.set(0, -1, 0), os);
    creux.subVectors(point, epMonde); creux.addScaledVector(ax, -creux.dot(ax)).normalize(); point.addScaledVector(creux, -0.05 * e);
    doigts.crossVectors(ax, creux); if (v1.crossVectors(creux, doigts).multiplyScalar(s < 0 ? -1 : 1).y < 0) doigts.negate(); // le pouce en haut
    return true;
  }
  const os = o['main' + c]; os.updateWorldMatrix(true, false);
  if (sur.startsWith('objet')) { point.set(-t * 0.03, -0.17, 0).applyMatrix4(os.matrixWorld); return false; }
  // Paume contre paume ; les doigts de l'un vers l'autre, ou côte à côte si l'on marche main dans la main
  point.set(-t * 0.026, -PAUME, 0).applyMatrix4(os.matrixWorld); direction(creux.set(t, 0, 0), os); direction(doigts.set(0, -1, 0), os);
  v1.subVectors(point, epMonde); if (v1.dot(doigts) < 0) { doigts.negate(); doigts.y -= 0.25; } return true; // les doigts passent sous le tranchant de l'autre main
}

/** Pose la main de la personne sur `point`. w : dosage de 0 à 1. */
function saisir(moi, P, s, w, oriente, ferme, ecarte = 0) {
  const k = s > 0 ? I.BRASG : I.BRASD, B = moi.buste, e = moi.h.taille / 1.75, haut = P[s > 0 ? I.EG : I.ED] + (moi.c.pente ?? 0);
  if (oriente) {
    doigts.normalize(); creux.addScaledVector(doigts, -creux.dot(doigts)).normalize();
    // Très près de l'autre, le coude s'ouvre sur le côté au lieu de rentrer dans les côtes
    if (ecarte > 0) { const o = ecarte * w; P[k + 3] += (s - P[k + 3]) * o; P[k + 4] += (-0.35 - P[k + 4]) * o; P[k + 5] += (-0.25 - P[k + 5]) * o; }
    // Repère de la main : la paume vers l'intérieur du corps, les doigts vers le bas quand le bras pend
    ax.copy(creux).multiplyScalar(s < 0 ? 1 : -1); ay.copy(doigts).negate(); az.crossVectors(ax, ay); qMain.setFromRotationMatrix(m4.makeBasis(ax, ay, az));
    but.copy(point).addScaledVector(doigts, -PAUME * e).addScaledVector(creux, -CREUX * e);
  } else { but.copy(point); v1.set(P[k], P[k + 1] - D.torse, P[k + 2]); B.versMonde(v1); v1.sub(but).normalize(); but.addScaledVector(v1, PAUME * e); }
  B.versBuste(but); point.copy(but);
  if (oriente) point.set(-s * CREUX, -PAUME, 0).applyQuaternion(q2.copy(B.qMonde).invert().multiply(qMain)).add(but); // la paume voulue, dans le repère du buste
  let rx = P[k + 6], ry = P[k + 7], rz = P[k + 8];
  // Trois tours : la main prend l'orientation la plus proche que permet le poignet, puis le poignet se place pour que la paume touche quand même
  for (let n = 0; n < 3; n++) {
    const leve = borner((but.y + D.torse - 1.44) / 0.28, 0, 1);
    ep.set(s * (D.epaule[0] + (moi.c.ecart ?? 0) - Math.max(0, haut) * 0.25 - 0.058 * leve), D.epaule[1] - D.torse + haut + 0.062 * leve, D.epaule[2]);
    u.subVectors(but, ep); let d = u.length();
    if (d > PORTEE) { // trop loin : on se penche un peu vers l'autre, les pieds ne bougent pas
      const m = Math.min(d - PORTEE, 0.13) * w; u.multiplyScalar(m / d); v2.copy(u).applyQuaternion(B.q); v2.y *= 0.4; P[I.B] += v2.x; P[I.B + 1] += v2.y; P[I.B + 2] += v2.z; but.sub(u); point.sub(u); u.subVectors(but, ep); d = u.length();
    }
    if (!oriente) break;
    u.divideScalar(d || 1e-4); const L = borner(d, 0.05, (BRAS + AVANT) * 0.9995);
    pli.set(P[k + 3], P[k + 4], P[k + 5]); pli.addScaledVector(u, -pli.dot(u)).normalize();
    const cs = borner((BRAS * BRAS + L * L - AVANT * AVANT) / (2 * BRAS * L), -1, 1), sn = Math.sqrt(1 - cs * cs), flex = Math.PI - Math.acos(borner((BRAS * BRAS + AVANT * AVANT - L * L) / (2 * BRAS * AVANT), -1, 1));
    hautBras.copy(u).multiplyScalar(-cs).addScaledVector(pli, -sn); ax.crossVectors(u, pli).normalize(); az.crossVectors(ax, hautBras);
    qAvant.setFromRotationMatrix(m4.makeBasis(ax, hautBras, az)).multiply(q2.setFromAxisAngle(v1.set(1, 0, 0), -flex));
    q2.copy(B.qMonde).multiply(qAvant).invert().multiply(qMain); eul.setFromQuaternion(q2, 'YXZ');
    rx = borner(eul.x, -1, 1); ry = borner(eul.y, -1.9, 1.9); rz = borner(eul.z, -0.6, 0.6);
    but.copy(point).sub(paume.set(-s * CREUX, -PAUME, 0).applyQuaternion(q2.setFromEuler(eul.set(rx, ry, rz, 'YXZ'))).applyQuaternion(qAvant));
  }
  P[k] += (but.x - P[k]) * w; P[k + 1] += (but.y + D.torse - P[k + 1]) * w; P[k + 2] += (but.z - P[k + 2]) * w; P[k + 9] += (ferme - P[k + 9]) * w;
  if (oriente) { P[k + 6] += (rx - P[k + 6]) * w; P[k + 7] += (ry - P[k + 7]) * w; P[k + 8] += (rz - P[k + 8]) * w; }
}

/** Une personne donnée comme humain, comme PNJ (pnj.js), comme passant (ville) ou comme le joueur. */
const humainDe = (x) => x.humain ?? x.corps?.humain ?? x;
function situer(x) { const h = humainDe(x), p = h.groupe.position; return { x: p.x, y: p.y, z: p.z, angle: x.angle ?? h.groupe.rotation.y }; }
function mettre(x, X, Z, angle) {
  const h = humainDe(x), y = h.groupe.position.y;
  if (x.teleporter && x.humain && !('aCheval' in x)) x.teleporter(X, Z, angle, y); else if (x.position && 'aCheval' in x) { x.position.x = X; x.position.z = Z; x.angle = angle; } else if (x.corps) { x.x = X; x.z = Z; x.angle = angle; }
  h.groupe.position.set(X, y, Z); h.groupe.rotation.y = angle;
}
const tour = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

/** Les gestes à deux : écart entre les corps, durée, boucle, et qui touche quoi. */
export function gestesADeux() {
  const L = {};
  for (const n in CLIPS) if (CLIPS[n].paire) { const c = CLIPS[n], nom = c.duo; L[nom] = { a: n, b: nom + '_b', duree: c.duree, boucle: c.boucle, ecart: Math.hypot(c.paire.place[0], c.paire.place[1]), contacts: c.paire.contacts.map((q) => `${'ab'[q.qui]} : main ${q.main} → ${q.sur}`) }; }
  return L;
}

/** Ce rôle tend-il le bras devant lui ? Il pose la main sur l'autre, ou son poignet reste loin devant plus d'un tiers de seconde. */
const tendus = new Map();
function tendLeBras(nom, i) {
  const cle = nom + i; if (tendus.has(cle)) return tendus.get(cle);
  const contacts = CLIPS[nom + '_a'].paire.contacts, clip = CLIPS[nom + (i ? '_b' : '_a')]; let n = 0;
  for (let t = 0; t < clip.duree; t += 0.1) { lireClip(clip, t, libre); if (Math.max(libre[I.BRASG + 2], libre[I.BRASD + 2]) > 0.34) n++; }
  const oui = n > 3 || contacts.some((q) => q.qui === i || q.sur.startsWith('main') || q.sur.startsWith('objet')); tendus.set(cle, oui); return oui;
}
/** L'habit le permet-il ? Sous un burnous fermé ou un grand voile, un bras tendu traverserait l'étoffe. */
export function peutJouerADeux(a, b, nom) { return !!CLIPS[nom + '_b'] && !!CLIPS[nom + '_a']?.paire && [a, b].every((x, i) => !humainDe(x).carac?.enferme || !tendLeBras(nom, i)); }

/**
 * Joue un geste à deux. a agit, b reçoit ; l'un et l'autre : un humain, un PNJ, un passant ou le joueur.
 * options : { ancre: 'a' | 'b' (qui ne bouge pas ; 'b' par défaut), placer: true | false (false : on reste où l'on est, les mains se rejoignent quand même),
 *   glisser: 0.55 (secondes pour prendre sa place), tenir (secondes de plus, mains en contact), haut: false (jamais les jambes), regards: true (ils se regardent ; false : l'appelant s'en charge),
 *   echange: false (true : si l'habit de a l'empêche de tendre le bras, b prend son rôle) }
 * Rend { fini: Promise<boolean> (faux si on les a dérangés), arreter(net), duree }
 * arreter() relâche en une demi-seconde et garde la place où ils sont arrivés ; arreter(true) lâche tout de suite et ne les déplace plus (scène passée, téléportation), ou null si le geste n'existe pas ou si un manteau fermé l'empêche (peutJouerADeux) : l'appelant en choisit un autre.
 */
export function jouerADeux(a, b, nom, { ancre = 'b', placer = true, glisser = 0.55, tenir = CLIPS[nom + '_a']?.paire?.tenir ?? 0, haut = false, regards = true, echange = false } = {}) {
  const clips = [CLIPS[nom + '_a'], CLIPS[nom + '_b']]; if (!clips[0]?.paire || !clips[1]) { console.warn('Geste à deux inconnu : ' + nom); return null; }
  if (!peutJouerADeux(a, b, nom)) { if (!echange || !peutJouerADeux(b, a, nom)) return null; [a, b] = [b, a]; ancre = ancre === 'a' ? 'b' : 'a'; }
  const qui = [a, b], H = qui.map(humainDe); if (!H[0].carac || !H[1].carac) return null;
  for (const h of H) h.carac.duo?.arreter();
  const { place, contacts } = clips[0].paire, d = clips[0].duree, boucle = clips[0].boucle, taille = (H[0].taille + H[1].taille) / 3.5, noms = ['a', 'b'].map((c) => `${nom}_${c}${haut ? '_haut' : ''}`);
  // Le milieu de la prise : c'est là qu'on s'attarde si l'on demande de tenir
  const c0 = contacts[0], milieu = c0 && !boucle ? borner((Math.max(0, c0.de) + Math.min(d, c0.a)) / 2, 0.2, d - 0.2) : d / 2, total = boucle ? Infinity : d + (tenir > 0 ? tenir + 0.4 : 0);
  /** Temps vécu → temps du film ; pendant la tenue, le film ralentit, s'arrête, puis repart. */
  const film = (t) => { if (tenir <= 0 || boucle || t < milieu - 0.2) return t; const x = t - milieu + 0.2, r = tenir + 0.8; if (x < 0.4) return milieu - 0.2 + x - (x * x) / 0.8; if (x < r - 0.4) return milieu; if (x < r) { const y = x - (r - 0.4); return milieu + (y * y) / 0.8; } return t - tenir - 0.4; };
  let force = 1, fini = false, lache = false, dire; const promesse = new Promise((ok) => { dire = ok; });

  // Où se mettre
  const S = qui.map(situer), but = S.map((s) => ({ ...s })), fixe = ancre === 'a' ? 0 : 1;
  if (placer) {
    // De tout près, on laisse la place des ventres ; et un petit garde le visage libre
    const l = Math.hypot(place[0], place[1]) || 1, g0 = clips[0].paire.proche ? 0.8 * ((H[0].carac.saillie ?? 0) + (H[1].carac.saillie ?? 0)) + 0.45 * Math.max(0, Math.abs(H[0].taille - H[1].taille) - 0.15) : 0;
    const o = but[fixe], n = but[1 - fixe], ex = place[0] * (taille + g0 / l), ez = place[1] * (taille + g0 / l);
    const an = fixe ? o.angle - place[2] : o.angle, cs = Math.cos(an), sn = Math.sin(an), dx = ex * cs + ez * sn, dz = -ex * sn + ez * cs, g = fixe ? -1 : 1;
    n.x = o.x + g * dx; n.z = o.z + g * dz; n.angle = fixe ? an : an + place[2];
  }
  const cote = !placer && Math.cos(S[0].angle - S[1].angle) > 0.4; // côte à côte : on se serre la main devant soi, entre les deux

  const roles = H.map((h, i) => ({
    h, c: h.carac, clip: clips[i], t: 0, base: null, buste: new Buste(h), pas: taille / (h.taille / 1.75), lire() { return film(this.t); }, arreter: () => finir(false),
    /** Appelé par humain.js à chaque image, quand la pose est prête et avant de la passer aux os. */
    corriger(P, dt) {
      this.t += dt; const t = this.lire(), autre = H[1 - i];
      if (!lache) {
        if (placer && this.t < glisser + 0.2 && i !== fixe) { const k = glisser > 0 ? adoucir(0, glisser, this.t) : 1, s = S[i], n = but[i]; mettre(qui[i], s.x + (n.x - s.x) * k, s.z + (n.z - s.z) * k, s.angle + tour(n.angle - s.angle) * k); }
        if (this.t > 0.1 && h.gesteActuel !== noms[i]) finir(false); // un autre geste l'a pris
        else if (!clips[i].haut && !haut && !cote && this.c.libre < 0.4 && this.t > 0.6 && placer) finir(false); // il marche, on l'a dérangé
        else if (this.t >= total) finir(true);
        // Celui qui a de la peine relève les yeux juste avant la fin, jamais tout de suite
        if (regards && !this.releve && clips[i].visage === 'triste' && this.t > total - 1.1) { this.releve = true; h.regarder(autre.os.tete); }
      } else force = Math.max(0, force - dt / 0.5);
      if (lache) {
        // Ils ont bougé pendant le geste : leur place devient celle où ils sont arrivés, dans la même image que la pose
        if (this.quitte === undefined) {
          this.quitte = 0; if (placer && debout(this) && this.t > 0.3) { const f = lireFin(this), s = situer(qui[i]), e = (h.taille / 1.75) * this.pas, cs = Math.cos(s.angle), sn = Math.sin(s.angle); mettre(qui[i], s.x + (f[0] * cs + f[1] * sn) * e, s.z + (-f[0] * sn + f[1] * cs) * e, tour(s.angle + f[2])); this.base = f; rebaser(P, f); this.c.inertie?.deplacer(f, this.pas); }
        } else this.quitte += dt;
      }
      // Un grand et un petit avancent d'autant : le petit allonge le pas, le grand le raccourcit. Un pied posé reste posé.
      if (placer && debout(this) && this.pas !== 1) { const k = 1 + (this.pas - 1) * (lache ? 1 - adoucir(0, 0.45, this.quitte) : adoucir(0, 0.35, this.t)); for (const j of PLACES) { P[j] *= k; P[j + 2] *= k; } }
      if (placer && i !== fixe && debout(this) && !lache && this.t < Math.max(0.75, glisser + 0.2)) this.c.inertie?.marcher(P, S[i], but[i], situer(qui[i]), h.taille / 1.75);
      if (force <= 0) { if (this.c.duo === this) this.c.duo = null; return; }
      // Côte à côte, celui qui reçoit avance aussi sa main vers le milieu
      if (cote && i === 1) for (const q of contacts) if (q.qui === 0 && q.sur.startsWith('main')) {
        const w = poids(q, t) * force; if (w <= 0) continue; this.buste.lire(P); H[0].os.torse.updateWorldMatrix(true, false);
        v2.setFromMatrixPosition(H[0].os.torse.matrixWorld); point.set(0, 0, 0); this.buste.versMonde(point); epMonde.copy(point); point.add(v2).multiplyScalar(0.5);
        ax.set(0, 0, 1).applyQuaternion(h.groupe.getWorldQuaternion(q1)); point.addScaledVector(ax, 0.37 * h.taille / 1.75); point.y -= 0.12;
        doigts.subVectors(v2, epMonde); doigts.y = 0; doigts.normalize().addScaledVector(ax, 0.8); creux.crossVectors(doigts, v1.set(0, 1, 0)); if (creux.dot(ax) > 0) creux.negate();
        saisir(this, P, q.sur.at(-1) === 'G' ? 1 : -1, w, true, 0.5);
      }
      if (i === 1 && clips[1].visage === 'triste') { // la peine penche la tête, sans jamais la poser sur la main de l'autre
        const w = adoucir(0, 0.4, this.t) * force; let s = 0; for (const k of DOS) s += P[k]; const r = Math.max(0, s - 0.16) * 0.75 * w; if (s > 0) for (const k of DOS) P[k] -= (r * P[k]) / s;
        const h = P[I.C] + P[I.H], m = Math.max(0, h - 0.22) * 0.85 * w; if (h > 0) { P[I.C] -= (m * P[I.C]) / h; P[I.H] -= (m * P[I.H]) / h; }
        for (const q of contacts) if (q.sur.startsWith('haut')) { const g = q.sur.endsWith('G') ? 1 : -1, z = poids(q, t) * force; P[I.H + 2] += 0.1 * g * z; P[I.C + 2] += 0.05 * g * z; } // elle s'écarte du côté où la main se pose
      }
      if (nom === 'serrer_main' && !cote) { // on se serre la main droit : le dos se redresse, le regard reste où il était
        const w = 0.6 * poids(contacts[0], t) * force; let r = 0; for (const k of DOS) { const m = Math.max(0, P[k]) * w; P[k] -= m; r += m; } P[I.C] += 0.35 * r; P[I.H] += 0.65 * r;
      }
      for (const q of contacts) {
        if (q.qui !== i && nom === 'serrer_main' && !cote) { // la main tendue : à plat, le pouce en haut, entre les deux corps
          const w = poids(q, t) * force, k = I.BRASD; if (w <= 0) continue; this.buste.lire(P); H[0].os.torse.updateWorldMatrix(true, false);
          v2.setFromMatrixPosition(H[0].os.torse.matrixWorld); point.set(0, 0, 0); this.buste.versMonde(point); doigts.subVectors(v2, point); doigts.y = 0; doigts.normalize();
          epMonde.set(P[k], P[k + 1] - D.torse, P[k + 2]); this.buste.versMonde(epMonde); const y = (epMonde.y + point.y - 0.14) / 2; point.add(v2).multiplyScalar(0.5); point.y = y;
          creux.crossVectors(v1.set(0, 1, 0), doigts); doigts.y = -0.25; saisir(this, P, -1, w, true, FERME.main); continue;
        }
        if (q.qui !== i && q.sur.startsWith('haut')) { P[q.sur.endsWith('G') ? I.EG : I.ED] -= 0.017 * poids(q, t) * force; continue; } // l'épaule cède sous la main
        if (q.qui !== i) { // la main que l'on tient répond : poignet droit, doigts qui se referment
          if (q.sur.startsWith('main') && !cote) { const w = poids(q, t) * force, k = q.sur.endsWith('G') ? I.BRASG : I.BRASD; P[k + 6] *= 1 - 0.8 * w; P[k + 8] *= 1 - 0.8 * w; P[k + 9] += (FERME.main - P[k + 9]) * w;
            if (nom === 'main_dans_main') { const g = 0.8 * w; P[k] += ((k === I.BRASG ? 0.25 : -0.25) - P[k]) * g; P[k + 1] += (0.9 - P[k + 1]) * g; P[k + 2] += (0.05 - P[k + 2]) * g; } // les mains jointes se balancent, bas
          }
          continue;
        }
        // Vers un plus petit ou un plus grand, la main arrive et repart à sa hauteur, sans passer au-dessus de la tête
        if (!q.sur.startsWith('main') && !q.sur.startsWith('objet')) P[(q.main === 'G' ? I.BRASG : I.BRASD) + 1] += borner((autre.taille - h.taille) * 0.8, -0.5, 0.25) * force * (boucle ? 1 : adoucir(q.de - 0.9, q.de - 0.3, t) * (1 - adoucir(q.a + 0.3, q.a + 0.9, t)));
        const w = poids(q, t) * force; if (w <= 0) continue; const s = q.main === 'G' ? 1 : -1;
        this.buste.lire(P); epMonde.set(s * (D.epaule[0] + (this.c.ecart ?? 0)), D.epaule[1] - D.torse, D.epaule[2]); this.buste.versMonde(epMonde);
        if (q.sur.startsWith('haut')) { P[I.H + 2] += 0.13 * s * w; P[I.T] += 0.03 * w; const k = s > 0 ? I.BRASG : I.BRASD; P[k + 3] += (0.4 * s - P[k + 3]) * 0.8 * w; P[k + 4] += (-0.9 - P[k + 4]) * 0.8 * w; P[k + 5] += (-0.15 - P[k + 5]) * 0.8 * w; /* le coude tombe, sans effort */ P[(s > 0 ? I.BRASG : I.BRASD) + 9] += 0.07 * w * Math.sin(this.t * 3.1); } // il se penche et cherche le visage par en dessous
        const oriente = viser(autre, q.sur, s, h); saisir(this, P, s, w, oriente, FERME[q.sur.slice(0, -1)] ?? 0.4, q.sur.startsWith('epaule') ? 0.9 * adoucir(0.46, 0.3, epMonde.distanceTo(point)) : 0);
      }
    },
  }));
  const debout = (r) => !haut && !r.clip.haut && r.c.libre > 0.6;
  /** Où en est le corps au moment où il s'arrête : la fin du film, ou l'endroit où on l'a interrompu. */
  function lireFin(r) { const x = r.lire(); if (x >= d - 0.05) return r.clip.fin; lireClip(r.clip, Math.min(d, x), libre); return [(libre[I.JAMBEG] + libre[I.JAMBED]) / 2, (libre[I.JAMBEG + 2] + libre[I.JAMBED + 2]) / 2, libre[I.BR + 1]]; }
  const poids = (q, t) => { const w = boucle ? adoucir(0, 0.5, roles[q.qui].t) : adoucir(q.de - RAMPE, q.de, t) * (1 - adoucir(q.a, q.a + (q.sur.startsWith('haut') ? 0.6 : RAMPE), t)); return w; };
  function finir(bien) {
    if (lache) return; lache = true;
    roles.forEach((r, i) => {
      if (H[i].gesteActuel === noms[i]) H[i].geste(null);
      if (regards) H[i].regarder(null);
      if (qui[i].regarde !== undefined && regardait[i] !== undefined) qui[i].regarde = regardait[i];
    });
    if (!fini) { fini = true; dire(bien); }
  }
  // Un PNJ qui se tourne vers le joueur casserait la prise : il attend la fin
  const regardait = qui.map((x) => (typeof x.regarde === 'boolean' && x.teleporter ? x.regarde : undefined));
  qui.forEach((x, i) => { if (regardait[i] !== undefined) x.regarde = false; });
  H.forEach((h, i) => { h.carac.duo = roles[i]; h.geste(noms[i], { boucle: true }); if (regards && clips[i].visage !== 'triste') h.regarder(H[1 - i].os.tete); });
  return { fini: promesse, arreter: (net = false) => { finir(false); if (net) roles.forEach((r) => { if (r.c.duo === r) r.c.duo = null; }); }, duree: total, noms };
}
