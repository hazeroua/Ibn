// Moteur commun des quadrupèdes : squelette, cinématique inverse des quatre membres,
// allures fondues selon la vitesse (ordre des posers respecté), dos, encolure, tête, queue.
import * as THREE from 'three';
import { habiller } from './batisseur.js';
import { MATIERE_POIL, MATIERE_TOISON, OMBRE_POIL } from './matiere.js';
import { TAU, adoucir, borner, courbe, frac, mixer, suivre, onduler, hasard } from './maths.js';

/** Membres dans l'ordre : antérieur gauche, antérieur droit, postérieur gauche, postérieur droit. */
export const MEMBRES = ['AG', 'AD', 'PG', 'PD'];

/**
 * Allures. `d` : instant du poser de chaque membre dans le cycle ; `appui` : part du cycle au sol.
 * Pas : quatre temps latéraux (PG, AG, PD, AD). Trot : diagonaux. Galop : PG, PD+AG, AD puis suspension.
 */
export const ALLURES = {
  pas: { d: [0.25, 0.75, 0, 0.5], appui: 0.62, bond: 0.012, tangage: 0.012, balance: 0.09 },
  amble: { d: [0.1, 0.6, 0, 0.5], appui: 0.6, bond: 0.02, tangage: 0.018, balance: 0.12 },
  trot: { d: [0.5, 0, 0, 0.5], appui: 0.42, bond: 0.045, tangage: 0.008, balance: 0.03 },
  galop: { d: [0.36, 0.56, 0, 0.3], appui: 0.3, bond: 0.075, tangage: 0.085, balance: 0.0 },
  charge: { d: [0.42, 0.55, 0, 0.12], appui: 0.23, bond: 0.07, tangage: 0.1, balance: 0.0 },
};

/**
 * Plan d'os à partir des mesures d'une bête.
 * m : { hanche:[x,y,z], epaule:[x,y,z], dos:[y,z], cou:[[y,z],[y,z]], tete:[y,z], machoire:[y,z], queue:[[y,z]...],
 *       ant:{coude, genou, boulet, sabot (hauteurs), zc}, post:{...} }
 */
export function planOs(m) {
  const P = [
    ['racine', null, 0, 0, 0], ['bassin', 'racine', 0, m.hanche[1], m.hanche[2]], ['tronc', 'racine', 0, m.dos[0], m.dos[1]], ['poitrail', 'racine', 0, m.epaule[1], m.epaule[2]],
    ['cou1', 'poitrail', 0, ...m.cou[0]], ['cou2', 'cou1', 0, ...m.cou[1]], ['tete', 'cou2', 0, ...m.tete], ['machoire', 'tete', 0, ...m.machoire],
    ['oreilleG', 'tete', m.oreille[0], m.oreille[1], m.oreille[2]], ['oreilleD', 'tete', -m.oreille[0], m.oreille[1], m.oreille[2]],
    ['paupieres', 'tete', 0, m.oeil[1], m.oeil[2]],
    ['queue1', 'bassin', 0, ...m.queue[0]], ['queue2', 'queue1', 0, ...m.queue[1]], ['queue3', 'queue2', 0, ...m.queue[2]],
    ['selle', 'tronc', 0, ...(m.selle || m.dos)], ...(m.extras || []),
  ];
  MEMBRES.forEach((n, i) => {
    const l = i < 2 ? m.ant : m.post, x = (i % 2 ? -1 : 1) * l.x;
    P.push(['haut' + n, 'racine', x, l.y[0], l.z[0]], ['milieu' + n, 'haut' + n, x, l.y[1], l.z[1]]);
    if (i > 1) P.push(['canon' + n, 'milieu' + n, x, l.y[2], l.z[2]], ['boulet' + n, 'canon' + n, x, l.y[3], l.z[3]], ['sabot' + n, 'boulet' + n, x, l.y[4], l.z[4]]);
    else P.push(['boulet' + n, 'milieu' + n, x, l.y[2], l.z[2]], ['sabot' + n, 'boulet' + n, x, l.y[3], l.z[3]]);
  });
  return P;
}

const v0 = new THREE.Vector3(), v1 = new THREE.Vector3();
const angleDe = (y, z) => Math.atan2(-z, -y); // angle autour de X d'un segment (0 = vers le bas)

const PORT = [0, 0, 0];
/** Crée la mécanique d'une bête. m : mesures, reglages : { foulees, transitions, tenue... } */
export function animerQuadrupede(geometrie, m, r, { rayon = 2.2, graine = 1 } = {}) {
  const plan = planOs(m), { maille, os } = habiller(geometrie, plan, rayon, m.dos[0] * 0.75);
  // Crins en mèches : une deuxième maille sur le même squelette, visible seulement quand la géométrie du moment en porte.
  let crins = null, vetue = null;
  const coiffer = (g) => {
    vetue = g; const c = g.userData.crins; if (!c) { if (crins) crins.visible = false; return; }
    if (!crins) { crins = new THREE.SkinnedMesh(c, c.userData.toison ? MATIERE_TOISON : MATIERE_POIL); crins.name = 'crins'; crins.customDepthMaterial = OMBRE_POIL; crins.castShadow = crins.receiveShadow = true; crins.bind(maille.skeleton, maille.bindMatrix); crins.boundingSphere = maille.boundingSphere; crins.boundingBox = maille.boundingBox; maille.add(crins); }
    crins.geometry = c; crins.visible = true;
  };
  coiffer(geometrie);
  const alea = hasard(graine * 5.1);
  const seg = MEMBRES.map((n, i) => {
    const l = i < 2 ? m.ant : m.post, L = (a, b) => Math.hypot(l.y[a] - l.y[b], l.z[a] - l.z[b]);
    const o = { avant: i < 2, x: (i % 2 ? -1 : 1) * l.x, y: l.y, z: l.z, pied: l.z[l.z.length - 1], haut: os['haut' + n], milieu: os['milieu' + n], canon: os['canon' + n], boulet: os['boulet' + n], sabot: os['sabot' + n] };
    o.a = L(0, 1); o.b = L(1, 2);
    const k = i < 2 ? 2 : 3;
    o.c = i < 2 ? 0 : L(2, 3); o.p = L(k, k + 1);
    // Angles des segments au repos : les os sont modelés debout, on ne transmet que l'écart.
    o.r0 = angleDe(l.y[1] - l.y[0], l.z[1] - l.z[0]); o.r1 = angleDe(l.y[2] - l.y[1], l.z[2] - l.z[1]);
    o.r2 = i < 2 ? 0 : angleDe(l.y[3] - l.y[2], l.z[3] - l.z[2]); o.rp = angleDe(l.y[k + 1] - l.y[k], l.z[k + 1] - l.z[k]);
    // Postérieur : grasset et jarret se plient ensemble ; cuisse et canon forment un levier composé.
    if (i > 1) { const e = o.r2 - o.r0, s = o.a + o.c * Math.cos(e), t = o.c * Math.sin(e); o.lev = Math.hypot(s, t); o.dec = Math.atan2(t, s); }
    return o;
  });
  let phase = alea(), allure = 0, tourne = 0, temps = alea() * 30, cabre = 0, tCabre = -1, tHennir = -1, broute = 0, brouter = false, couche = 0, coucher = !!r.couche;
  if (coucher) couche = 1;
  let air = 0, prochainClin = 2, clin = 0, secousse = 0, prochaineOreille = 1, flexionTete = 0, cible = null, regardL = 0;
  const melange = { d: [0, 0, 0, 0], appui: 0.6, bond: 0, tangage: 0, balance: 0 };
  const cavalier = { phase: 0, vitesse: 0, dromadaire: !!r.dromadaire, tenu: 0 };
  const lent = ALLURES[r.lent || 'pas'], T = r.transitions;

  /** Fond deux allures ; les posers sont interpolés par le plus court chemin sur le cycle. */
  function choisirAllure(v) {
    let a = lent, b = ALLURES.trot, k = adoucir(T[0] * 0.86, T[0] * 1.14, v);
    if (v > T[1] * 0.8) { a = b; b = ALLURES.galop; k = adoucir(T[1] * 0.88, T[1] * 1.12, v); }
    if (v > T[2] * 0.8) { a = b; b = ALLURES.charge; k = adoucir(T[2] * 0.85, T[2] * 1.15, v); }
    for (let i = 0; i < 4; i++) { let e = b.d[i] - a.d[i]; e -= Math.round(e); melange.d[i] = a.d[i] + e * k; }
    for (const c of ['appui', 'bond', 'tangage', 'balance']) melange[c] = mixer(a[c], b[c], k);
  }

  /** Pose un membre : pied visé (y, z), inclinaison du paturon. */
  function poserMembre(l, hy, hz, x, y, z, pli) {
    // Paturon : du sabot vers le boulet.
    const ap = l.rp + pli, by = y + Math.cos(ap) * l.p, bz = z + Math.sin(ap) * l.p;
    const A = l.avant ? l.a : l.lev, B = l.b, dy = by - hy, dz = bz - hz;
    const d = borner(Math.hypot(dy, dz), Math.abs(A - B) + 0.01, (A + B) * 0.9992), dir = angleDe(dy, dz);
    const ca = Math.acos(borner((A * A + d * d - B * B) / (2 * A * d), -1, 1)), cb = Math.acos(borner((B * B + d * d - A * A) / (2 * B * d), -1, 1));
    // Antérieur : le genou plie vers l'avant. Postérieur : la cuisse part vers l'avant, le jarret vers l'arrière.
    const ha = dir - ca, hb = dir + cb;
    l.haut.position.set(x, hy, hz);
    const a0 = l.avant ? ha : ha - l.dec;
    l.haut.rotation.x = a0 - l.r0;
    l.milieu.rotation.x = hb - l.r1 - (a0 - l.r0);
    let dernier = hb - l.r1;
    if (!l.avant) { const e = a0 - l.r0; l.canon.rotation.x = e - dernier; dernier = e; }
    l.boulet.rotation.x = ap - l.rp - dernier;
    return ap - l.rp;
  }

  const bete = {
    groupe: new THREE.Group(), maille, os, selle: os.selle, cavalier, triangles: geometrie.userData.triangles,
    get allure() { return allure < 0.15 ? 'arret' : allure < T[0] ? 'pas' : allure < T[1] ? 'trot' : allure < T[2] ? 'galop' : 'sprint'; },
    get phase() { return phase; },
    cabrer() { if (tCabre < 0) tCabre = 0; },
    hennir() { tHennir = 0; },
    brouter(oui = true) { brouter = !!oui; },
    coucher(oui = true) { coucher = !!oui; },
    regarder(p) { cible = p || null; },
    liberer() { bete.groupe.removeFromParent(); maille.skeleton.dispose(); },
    maj(dt, etat = {}) {
      dt = Math.min(dt, 0.1); temps += dt; if (maille.geometry !== vetue) coiffer(maille.geometry);
      const e = bete.echelle, v = Math.abs(etat.vitesse || 0) / e;
      allure = suivre(allure, v, 9, dt);
      tourne = suivre(tourne, etat.tourne || 0, 6, dt);
      air = suivre(air, etat.auSol === false ? 1 : 0, 10, dt);
      const surPlace = allure < 0.2 ? adoucir(0.25, 1, Math.abs(tourne)) : 0;
      const va = Math.max(allure, surPlace * 0.6);
      choisirAllure(va);
      const f = courbe(r.foulees, va), am = Math.max(adoucir(0.04, r.plein ?? 0.7, allure), surPlace * 0.8);
      phase = frac(phase + (dt * Math.max(v, surPlace * 0.6)) / f);
      cavalier.phase = phase; cavalier.vitesse = allure * e;
      const g = adoucir(T[1] * 0.88, T[1] * 1.12, va), galop = g * am, h = m.hanche[1];

      // ——— Cabrer : 1,9 s, appel, suspension, retour ———
      if (tCabre >= 0) { tCabre += dt; if (tCabre > 1.9) tCabre = -1; }
      cabre = tCabre < 0 ? suivre(cabre, 0, 10, dt) : adoucir(0, 0.5, tCabre) * (1 - adoucir(1.15, 1.85, tCabre));
      broute = suivre(broute, brouter && allure < 0.25 ? 1 : 0, 2.6, dt);
      couche = Math.abs(couche - (coucher ? 1 : 0)) < 0.002 ? (coucher ? 1 : 0) : suivre(couche, coucher && allure < 0.2 ? 1 : 0, 1.9, dt);

      // ——— Dos ———
      const souffle = Math.sin(temps * (1.5 + allure * 0.25));
      const a = TAU * phase, deux = 2 * a;
      // Trot : le corps descend à mi-appui. Galop : la suspension suit l'envol du dernier antérieur.
      const ondeBond = mixer(-Math.cos(deux - TAU * melange.appui), Math.cos(a - TAU * 0.93), g);
      const bond = melange.bond * h * am * ondeBond;
      const tang = melange.tangage * am * mixer(Math.sin(deux), Math.sin(a - TAU * 0.4), g) - cabre * 0.85 + broute * (r.penche ?? 0.13) + air * -0.08 * (etat.vy > 0 ? 1.4 : -1);
      const roulis = melange.balance * 0.5 * am * Math.sin(a) - borner(tourne * allure * 0.018, -0.2, 0.2);
      const baisse = -couche * (h - m.couche) - 0.012 * h * am * (1 + g) + 0.003 * souffle;
      // Tangage autour des hanches quand il se cabre, autour du centre sinon.
      const pz = mixer(m.dos[1], m.hanche[2], borner(cabre * 3, 0, 1)), py = h * 0.95;
      const ct = Math.cos(tang), st = Math.sin(tang);
      const placer = (o, y, z, dx) => { const ry = y - py, rz = z - pz; o.position.set(dx, py + ry * ct - rz * st + bond + baisse, pz + ry * st + rz * ct - cabre * 0.12 * h); };
      const lat = melange.balance * 0.16 * h * am * Math.sin(a);
      placer(os.bassin, m.hanche[1], m.hanche[2], lat); placer(os.tronc, m.dos[0], m.dos[1], lat * 0.7); placer(os.poitrail, m.epaule[1], m.epaule[2], lat * 0.4);
      const rein = 0.13 * galop * Math.sin(a - TAU * 0.15);
      os.bassin.rotation.set(tang + rein, 0, roulis); os.tronc.rotation.set(tang, 0, roulis * 0.6); os.poitrail.rotation.set(tang - rein * 0.4, 0, roulis * 0.3);
      const courbure = borner(tourne * 0.1, -0.2, 0.2);
      os.bassin.rotation.y = courbure * 0.4; os.poitrail.rotation.y = courbure;

      // ——— Membres ———
      for (let i = 0; i < 4; i++) {
        const l = seg[i], q = frac(phase - melange.d[i]), D = melange.appui, ls = Math.min(f * D, r.portee * h), vrai = f * D;
        let z = l.pied, y = l.y[l.y.length - 1], pli = 0;
        if (am > 0.001) {
          const centre = l.pied + (l.avant ? 0.02 : -0.03) * h * (1 - g) + (l.avant ? 0.1 : 0.06) * h * g;
          let zz, yy, pp;
          if (q < D) {
            const s = q / D;
            zz = centre + vrai * (0.5 - s) * (ls / vrai); yy = 0;
            // Le boulet s'enfonce à mi-appui, le sabot bascule en pince à l'envol.
            pp = -(0.12 + 0.2 * g) * Math.sin(Math.PI * s); if (s > 0.8) { const k = (s - 0.8) / 0.2; pp += 0.7 * k * k; }
          } else {
            const u = (q - D) / (1 - D), w = f * (1 - D) * 0.5, u2 = u * u, u3 = u2 * u, z0 = centre - ls / 2, z1 = centre + ls / 2;
            zz = (2 * u3 - 3 * u2 + 1) * z0 - (u3 - 2 * u2 + u) * w + (3 * u2 - 2 * u3) * z1 - (u3 - u2) * w;
            const levee = h * mixer(mixer(0.075, 0.15, adoucir(T[0] * 0.86, T[0] * 1.14, va)), l.avant ? 0.27 : 0.2, g);
            yy = levee * Math.sin(Math.PI * Math.pow(u, 0.8)) ** 1.15;
            pp = (0.7 + (l.avant ? 1.15 : 0.75) * Math.sin(Math.PI * Math.min(1, u * 1.15))) * (1 - adoucir(0.55, 0.97, u));
          }
          z += (zz - l.pied) * am; y += yy * am; pli = pp * am;
        }
        // Appui sur trois jambes au repos : un postérieur se relâche de temps en temps.
        if (!l.avant && r.repos !== false) { const k = (1 - am) * (1 - couche) * adoucir(0.55, 0.85, Math.sin(temps * 0.23 + i * Math.PI)); y += 0.02 * h * k; pli += 0.55 * k; z += 0.05 * h * k; }
        const base = l.avant ? os.poitrail : os.bassin, ox = l.x, oy = l.y[0] - (l.avant ? m.epaule[1] : m.hanche[1]), oz = l.z[0] - (l.avant ? m.epaule[2] : m.hanche[2]);
        v0.set(ox, oy, oz).applyQuaternion(base.quaternion).add(base.position);
        // L'omoplate et la hanche accompagnent le pied.
        v0.z += (z - l.pied) * (l.avant ? 0.13 : 0.06); v0.y += l.avant ? -0.03 * h * Math.abs(z - l.pied) : 0;
        if (cabre > 0.01 && l.avant) {
          const bat = Math.sin(tCabre * 9 + i * 2.2) * 0.12 * h;
          z = mixer(z, v0.z + 0.4 * h + bat, cabre); y = mixer(y, v0.y - 0.36 * h + bat * 0.6, cabre); pli = mixer(pli, 1.5, cabre);
        } else if (cabre > 0.01) z += 0.12 * h * cabre;
        if (air > 0.01) { y = mixer(y, l.avant ? h * 0.42 : h * 0.2, air); z = mixer(z, l.pied + (l.avant ? 0.2 : -0.3) * h, air); pli = mixer(pli, 1.0, air); }
        if (couche > 0.001) { y = mixer(y, 0.03 * h, couche); z = mixer(z, l.avant ? l.pied - 0.08 * h : l.pied + 0.42 * h, couche); pli = mixer(pli, l.avant ? 1.5 - l.rp : 1.35, couche); }
        const incl = poserMembre(l, v0.y, v0.z, v0.x, y, z, pli);
        if (couche > 0.001 && !l.avant) {
          // Couché : la cuisse part vers l'avant, la jambe revient en arrière, le jarret touche terre et le canon se range sous le corps.
          const chute = Math.max(0.05 * h, v0.y - 0.06 * h), d1 = Math.min(0.92 * l.a, 0.42 * chute), d2 = Math.min(0.96 * l.b, chute - d1), c0 = -Math.acos(d1 / l.a), c1 = Math.acos(d2 / l.b), c2 = -1.5;
          l.haut.rotation.x = mixer(l.haut.rotation.x, c0 - l.r0, couche); l.milieu.rotation.x = mixer(l.milieu.rotation.x, c1 - l.r1 - (c0 - l.r0), couche);
          l.canon.rotation.x = mixer(l.canon.rotation.x, c2 - l.r2 - (c1 - l.r1), couche); l.boulet.rotation.x = mixer(l.boulet.rotation.x, -1.45 - l.rp - (c2 - l.r2), couche);
        }
        l.sabot.rotation.x = -incl * (1 - couche) * (q < D || am < 0.01 ? 1 - 0.75 * borner(pli / 0.7, 0, 1) : 0.25);
      }

      // ——— Encolure et tête : balancier ———
      if (tHennir >= 0) { tHennir += dt; if (tHennir > 1.7) tHennir = -1; }
      const cri = tHennir < 0 ? 0 : adoucir(0, 0.25, tHennir) * (1 - adoucir(1.2, 1.7, tHennir));
      let lacet = 0;
      if (cible) { if (cible.isObject3D) cible.getWorldPosition(v1); else v1.copy(cible); bete.groupe.worldToLocal(v1); lacet = borner(Math.atan2(v1.x, v1.z), -1, 1); if (v1.z < -1) lacet = 0; }
      regardL = suivre(regardL, lacet, 4, dt);
      const nod = r.nod ?? 1, hoche = am * ((1 - g) * 0.055 * Math.sin(deux + 0.6) * nod + g * 0.13 * Math.sin(a - TAU * 0.38)), etend = r.etend ?? 1;
      const oisif = (1 - am) * 0.05 * onduler(temps * 0.4, 3), mache = broute * Math.sin(temps * 6);
      flexionTete = suivre(flexionTete, galop, 5, dt);
      const po = r.port || PORT;
      os.cou1.rotation.set(po[0] * (1 - galop * 0.6) - tang * 0.55 + hoche + flexionTete * 0.24 * etend + broute * r.broute[0] - cri * 0.22 + cabre * 0.25 + couche * (r.couCouche || 0) + oisif, (courbure * 1.6 + regardL * 0.3) + 0.1 * (1 - am) * onduler(temps * 0.33, 7), 0);
      os.cou2.rotation.set(po[1] + hoche * 0.4 + flexionTete * 0.12 * etend + broute * r.broute[1] - cri * 0.12 + cabre * 0.1 + 0.5 * oisif, courbure + regardL * 0.35, 0);
      os.tete.rotation.set(po[2] * (1 - galop * 0.6) - hoche * 1.1 - flexionTete * 0.22 * etend + broute * r.broute[2] - cri * 0.3 + cabre * 0.15 - 0.4 * oisif + 0.03 * mache, courbure + regardL * 0.3, 0.05 * (1 - am) * onduler(temps * 0.5, 9));
      os.machoire.rotation.x = cri * (0.32 + 0.09 * Math.sin(temps * 38)) + broute * 0.09 * (1 + mache) + (r.rumine ? 0.05 * (1 + Math.sin(temps * 4.5)) * (1 - am) : 0);
      if (r.rumine) os.machoire.position.x = 0.012 * h * Math.sin(temps * 4.5) * (1 - am);

      // Oreilles, paupières, queue
      prochaineOreille -= dt; if (prochaineOreille < 0) { secousse = 1; prochaineOreille = 1.2 + alea() * 4; }
      secousse = suivre(secousse, 0, 5, dt);
      const couchees = galop * 0.55 + cri * 0.3 + cabre * 0.5, bouge = secousse * Math.sin(temps * 26) * 0.35;
      os.oreilleG.rotation.set(-couchees + bouge, 0.35 * onduler(temps * 0.8, 1) * (1 - galop), 0); os.oreilleD.rotation.set(-couchees, 0.35 * onduler(temps * 0.7, 5) * (1 - galop) + bouge, 0);
      prochainClin -= dt; if (prochainClin < 0) { clin = 0.2; prochainClin = 1.5 + alea() * 5; } clin = Math.max(0, clin - dt);
      os.paupieres.rotation.x = (clin > 0 ? Math.sin((clin / 0.2) * Math.PI) : 0) * 1.0 + (r.rumine ? 0.25 : 0);
      const flot = (r.queue ?? 1) * (adoucir(0.5, 9, allure) * 0.95 + cabre * 0.4), chasse = 0.35 * Math.max(0, onduler(temps * 0.6, 2)) * Math.sin(temps * 4.2) * (1 - am * 0.7);
      os.queue1.rotation.set(flot * 0.75 - tang * 0.5 + 0.05 * Math.sin(a - 1), 0, chasse * 0.6 + 0.07 * am * Math.sin(a - 0.8)); os.queue2.rotation.set(couche * (r.traine ?? 0) + flot * 0.3 + 0.12 * galop * Math.sin(a - 1.6), 0, chasse * 0.9 + 0.12 * am * Math.sin(a - 1.6)); os.queue3.rotation.set(-flot * 0.35 + 0.16 * galop * Math.sin(a - 2.4), 0, chasse + 0.14 * am * Math.sin(a - 2.4));
      if (bete.criniere) bete.criniere(os, temps, allure, a, galop);
    },
  };
  bete.echelle = r.echelle || 1;
  maille.scale.setScalar(bete.echelle);
  bete.groupe.add(maille);
  return bete;
}
