// Oiseaux : flamant rose et poule. Deux pattes en cinématique inverse, cou articulé, ailes.
import * as THREE from 'three';
import { Batisseur, habiller, nuance } from './batisseur.js';
import { TAU, adoucir, borner, frac, hasard, mixer, onduler, suivre } from './maths.js';

const cache = new Map();

/** Plan d'os d'un oiseau. m : { hanche:[x,y,z], genou:[y,z], pied:[y,z], corps:[y,z], cou:[[y,z]...], tete:[y,z], aile:[x,y,z] } */
function plan(m) {
  const P = [['racine', null, 0, 0, 0], ['corps', 'racine', 0, ...m.corps]];
  m.cou.forEach((c, i) => P.push(['cou' + i, i ? 'cou' + (i - 1) : 'corps', 0, ...c]));
  P.push(['tete', 'cou' + (m.cou.length - 1), 0, ...m.tete]);
  for (const s of [1, -1]) {
    const c = s > 0 ? 'G' : 'D', x = s * m.hanche[0];
    P.push(['aile' + c, 'corps', s * m.aile[0], m.aile[1], m.aile[2]], ['cuisse' + c, 'racine', x, m.hanche[1], m.hanche[2]], ['patte' + c, 'cuisse' + c, x, ...m.genou], ['pied' + c, 'patte' + c, x, ...m.pied]);
  }
  return P;
}

const ang = (y, z) => Math.atan2(-z, -y);
/** Mécanique commune : pattes (le « genou » visible, un talon, plie vers l'arrière), corps, cou. */
function animer(g, m, r, graine, echelle, cou) {
  const { maille, os } = habiller(g, plan(m), r.rayon, m.corps[0]), alea = hasard(graine * 7.7);
  const A = Math.hypot(m.hanche[1] - m.genou[0], m.hanche[2] - m.genou[1]), B = Math.hypot(m.genou[0] - m.pied[0], m.genou[1] - m.pied[1]);
  const r0 = ang(m.genou[0] - m.hanche[1], m.genou[1] - m.hanche[2]), r1 = ang(m.pied[0] - m.genou[0], m.pied[1] - m.genou[1]);
  let phase = alea(), t = alea() * 40, v = 0, picore = 0, oui = r.picoreSeul ? null : false, envol = 0, unePatte = 0;
  const bete = {
    groupe: new THREE.Group(), maille, os, hauteur: r.hauteur, triangles: g.userData.triangles,
    brouter(b = true) { oui = !!b; },
    /** Bat des ailes un instant (frayeur, envol). */
    voleter() { envol = 1; },
    liberer() { bete.groupe.removeFromParent(); maille.skeleton.dispose(); },
    maj(dt, etat = {}) {
      dt = Math.min(dt, 0.1); t += dt;
      const vv = Math.abs(etat.vitesse || 0) / echelle; v = suivre(v, vv, 9, dt);
      const f = r.foulee * (0.55 + 0.45 * Math.min(2.2, v / r.v0)), am = adoucir(0.02, r.v0 * 0.5, v), D = 0.62;
      phase = frac(phase + (dt * vv) / f);
      const seul = oui === null ? (onduler(t * 0.5, graine) > 0.05 ? 1 : 0) : oui ? 1 : 0;
      picore = suivre(picore, am > 0.4 ? 0 : seul, 5, dt); envol = suivre(envol, etat.auSol === false ? 1 : 0, 1.6, dt);
      unePatte = suivre(unePatte, r.unePatte && am < 0.1 && picore < 0.3 && onduler(t * 0.12, graine) > 0 ? 1 : 0, 2, dt);
      const a = TAU * phase, dy = m.hanche[1] * (0.012 * Math.cos(2 * a - TAU * D) * am - 0.01 * am), dx = m.hanche[0] * (0.6 * am * Math.sin(a) + 0.7 * unePatte);
      os.corps.position.set(dx, m.corps[0] + dy, m.corps[1]);
      os.corps.rotation.set(picore * r.penche + 0.02 * Math.sin(2 * a) * am - envol * 0.2, 0, 0.05 * am * Math.sin(a));
      for (const s of [1, -1]) {
        const c = s > 0 ? 'G' : 'D', q = frac(phase + (s > 0 ? 0 : 0.5));
        let z = m.pied[1], y = m.pied[0], leve = 0;
        if (q < D) z += f * D * (0.5 - q / D) * am; else { const u = (q - D) / (1 - D), e = u * u * (3 - 2 * u); z += f * D * (e - 0.5) * am; leve = Math.sin(Math.PI * u) * am; y += leve * r.leve; }
        if (s < 0) { y = mixer(y, m.hanche[1] * 0.68, unePatte); z = mixer(z, m.pied[1] + 0.02, unePatte); leve = Math.max(leve, unePatte); }
        const h = os['cuisse' + c]; h.position.set(s * m.hanche[0] + dx, m.hanche[1] + dy, m.hanche[2]);
        const ey = y - h.position.y, ez = z - h.position.z, d = borner(Math.hypot(ey, ez), Math.abs(A - B) + 0.004, (A + B) * 0.999), dir = ang(ey, ez);
        const ha = dir + Math.acos(borner((A * A + d * d - B * B) / (2 * A * d), -1, 1)), hb = dir - Math.acos(borner((B * B + d * d - A * A) / (2 * B * d), -1, 1));
        h.rotation.x = ha - r0; os['patte' + c].rotation.x = hb - r1 - (ha - r0); os['pied' + c].rotation.x = -(hb - r1) + leve * 0.9;
        os['aile' + c].rotation.set(0, 0, s * (envol * (0.9 + 0.8 * Math.sin(t * r.battement)) + 0.02 * onduler(t, 3)));
      }
      cou(os, { t, a, am, picore, v });
    },
  };
  maille.scale.setScalar(echelle); bete.groupe.add(maille);
  return bete;
}

function plumes(b, c, s, x, y, z, l, h, couleurs, n = 4) {
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), zz = z - l * 0.42 * t;
    b.grille(1, 3, (k, j) => [s * (x + (j === 1 || j === 2 ? 0.006 : 0) - 0.012 * k), y + h * (0.5 - j / 3) * (k ? 0.45 : 1) - 0.012 * i - k * h * 0.12, zz - k * l * 0.55], couleurs[Math.min(i, couleurs.length - 1)], 'aile' + c, { ferme: false });
  }
}

const FLAMANT = { hanche: [0.045, 0.78, -0.02], genou: [0.42, -0.05], pied: [0.03, 0], corps: [0.86, 0], cou: [[0.92, 0.17], [1.06, 0.29], [1.26, 0.25], [1.42, 0.2]], tete: [1.5, 0.25], aile: [0.095, 0.93, 0.08] };
export function creerFlamant(options = {}) {
  const graine = options.graine ?? 1, rose = options.couleur || ['#f0a59a', '#ec8f8a', '#f6c3b6'][Math.abs(Math.floor(graine * 1.7)) % 3], cle = 'f' + rose;
  if (!cache.has(cle)) {
    const m = FLAMANT, b = new Batisseur(plan(m).map((l) => l[0])), vif = nuance(rose, '#d8434a', 0.45), clair = nuance(rose, '#fff4ec', 0.4), patte = '#d9707a';
    b.fuseau([[-0.24, 0.85, 0.01, 0.015], [-0.17, 0.865, 0.05, 0.05], [-0.06, 0.87, 0.092, 0.092], [0.06, 0.88, 0.098, 0.1], [0.14, 0.9, 0.07, 0.075], [0.2, 0.92, 0.03, 0.034]].map(([z, y, w, h]) => ({ c: [0, y, z], rx: w, av: h, ar: h })), { n: 9, axe: 'z', couleur: (i, j) => ((i + j) % 3 ? rose : clair), os: 'corps' });
    // Cou en S
    const C = [[0.91, 0.16, 0.036, 'corps'], [0.95, 0.24, 0.027, 'cou0'], [1.03, 0.295, 0.023, ['cou0', 0.5, 'cou1', 0.5]], [1.13, 0.295, 0.021, 'cou1'], [1.25, 0.255, 0.02, ['cou1', 0.5, 'cou2', 0.5]], [1.36, 0.215, 0.019, 'cou2'], [1.45, 0.205, 0.019, ['cou2', 0.4, 'cou3', 0.6]], [1.51, 0.235, 0.02, ['cou3', 0.5, 'tete', 0.5]]];
    b.fuseau(C.map(([y, z, w, os], i) => ({ c: [0, y, z], rx: w, av: w, incl: [1.2, 1, 0.4, -0.2, -0.35, -0.2, 0.3, 0.9][i], os })), { n: 6, couleur: (i) => (i % 2 ? rose : clair) });
    b.boule([0, 1.512, 0.255], 0.029, 0.031, 0.042, clair, 'tete', 7, 5);
    b.fuseau([[1.512, 0.285, 0.019], [1.496, 0.33, 0.017], [1.462, 0.36, 0.014], [1.425, 0.366, 0.004]].map(([y, z, w], i) => ({ c: [0, y, z], rx: w, av: w * 1.1, incl: [1.4, 1.9, 2.5, 2.9][i] })), { n: 6, couleur: (i) => (i ? '#241a1c' : '#f0c8b0'), os: 'tete' });
    for (const s of [1, -1]) {
      const c = s > 0 ? 'G' : 'D', x = s * 0.045;
      b.boule([s * 0.026, 1.52, 0.268], 0.004, 0.006, 0.006, '#f6d84a', 'tete', 5, 3); b.boite([s * 0.0305, 1.52, 0.269], 0.002, 0.005, 0.005, '#120b0a', 'tete');
      plumes(b, c, s, 0.1, 0.9, 0.09, 0.3, 0.13, [clair, rose, vif, '#3a2226']);
      b.fuseau([{ c: [x, 0.84, -0.015], rx: 0.034, av: 0.045, os: 'corps', coul: rose }, { c: [x, 0.72, -0.024], rx: 0.013, av: 0.015, os: 'cuisse' + c, coul: patte }, { c: [x, 0.46, -0.045], rx: 0.0075, av: 0.0075, os: 'cuisse' + c, coul: vif }, { c: [x, 0.42, -0.05], rx: 0.013, av: 0.013, os: ['cuisse' + c, 0.5, 'patte' + c, 0.5], coul: vif }, { c: [x, 0.38, -0.045], rx: 0.0075, av: 0.0075, os: 'patte' + c, coul: patte }, { c: [x, 0.02, 0], rx: 0.0075, av: 0.0075, os: 'patte' + c }], { n: 5, couleur: patte });
      b.grille(1, 3, (i, j) => (i ? [x + (j - 1.5) * 0.034, 0.004, 0.075 - Math.abs(j - 1.5) * 0.012] : [x + (j - 1.5) * 0.008, 0.014, -0.004]), vif, 'pied' + c, { ferme: false });
    }
    const g = b.geometrie(); g.userData.triangles = b.triangles; cache.set(cle, g);
  }
  const bete = animer(cache.get(cle), FLAMANT, { rayon: 1.2, hauteur: 1.5, foulee: 0.75, v0: 0.6, leve: 0.2, penche: 0.22, battement: 13, picoreSeul: true, unePatte: true }, graine, options.taille || 0.92 + hasard(graine)() * 0.16, (os, e) => {
    const p = e.picore, n = 0.09 * e.am * Math.sin(2 * e.a), o = 0.07 * (1 - p);
    os.cou0.rotation.x = 1.05 * p + n + o * onduler(e.t * 0.6, 1); os.cou1.rotation.x = 1.1 * p + n + o * onduler(e.t * 0.6, 2); os.cou2.rotation.x = 0.55 * p - n; os.cou3.rotation.x = 0.1 * p - n;
    os.cou1.rotation.z = 0.2 * p * onduler(e.t * 1.2, 5); os.tete.rotation.x = 0.2 * p + 0.08 * p * Math.sin(e.t * 9) - n; os.cou2.rotation.y = 0.3 * (1 - p) * onduler(e.t * 0.35, 8);
  });
  bete.groupe.name = 'flamant'; bete.maj(0.0001, {});
  return bete;
}

const POULE = { hanche: [0.035, 0.16, -0.005], genou: [0.085, -0.025], pied: [0.012, 0], corps: [0.2, 0], cou: [[0.24, 0.08], [0.29, 0.1]], tete: [0.335, 0.11], aile: [0.07, 0.235, 0.05] };
export function creerPoule(options = {}) {
  const graine = options.graine ?? 1, robe = options.couleur || ['#b5623c', '#efe3c8', '#3a2a28', '#c9903c'][Math.abs(Math.floor(graine * 1.7)) % 4], cle = 'p' + robe;
  if (!cache.has(cle)) {
    const m = POULE, b = new Batisseur(plan(m).map((l) => l[0])), f = nuance(robe, '#1d1430', 0.35), clair = nuance(robe, '#ffe0a8', 0.35), patte = '#d9a03a', rouge = '#c0282e';
    b.fuseau([[-0.12, 0.27, 0.012, 0.03, 0.02], [-0.085, 0.235, 0.05, 0.045, 0.05], [-0.02, 0.205, 0.075, 0.062, 0.072], [0.05, 0.205, 0.07, 0.062, 0.066], [0.1, 0.225, 0.04, 0.04, 0.045], [0.12, 0.235, 0.012, 0.014, 0.014]].map(([z, y, w, h, l]) => ({ c: [0, y, z], rx: w, av: h, ar: l })), { n: 8, axe: 'z', couleur: (i, j) => ((i * 2 + j) % 3 ? robe : clair), os: 'corps' });
    for (let i = -2; i <= 2; i++) b.tige([i * 0.008, 0.26, -0.09], [i * 0.024, 0.375 - Math.abs(i) * 0.018, -0.165 - Math.abs(i) * 0.004], 0.018, 0.005, i % 2 ? f : robe, 'corps', 4);
    b.fuseau([[0.225, 0.07, 0.045, 'corps'], [0.265, 0.093, 0.034, 'cou0'], [0.305, 0.105, 0.024, 'cou1'], [0.34, 0.112, 0.022, 'tete'], [0.358, 0.114, 0.01, 'tete']].map(([y, z, w, os]) => ({ c: [0, y, z], rx: w, av: w, incl: 0.4, os })), { n: 7, couleur: (i, j) => ((i + j) % 2 ? clair : robe) });
    b.tige([0, 0.335, 0.13], [0, 0.328, 0.158], 0.0095, 0.001, patte, 'tete', 4); b.boule([0, 0.315, 0.134], 0.005, 0.013, 0.006, rouge, 'tete', 5, 3);
    for (let i = 0; i < 3; i++) b.boule([0, 0.368 - Math.abs(i - 1) * 0.004, 0.126 - i * 0.013], 0.0035, 0.012, 0.008, rouge, 'tete', 5, 3);
    for (const s of [1, -1]) {
      const c = s > 0 ? 'G' : 'D', x = s * 0.035;
      b.boule([s * 0.0205, 0.34, 0.121], 0.003, 0.005, 0.005, '#120b0a', 'tete', 5, 3);
      plumes(b, c, s, 0.073, 0.215, 0.055, 0.13, 0.075, [robe, f, clair], 3);
      b.fuseau([{ c: [x, 0.17, 0], rx: 0.026, av: 0.032, os: 'corps', coul: robe }, { c: [x, 0.11, -0.016], rx: 0.013, av: 0.015, os: 'cuisse' + c, coul: robe }, { c: [x, 0.085, -0.025], rx: 0.0065, av: 0.0065, os: ['cuisse' + c, 0.5, 'patte' + c, 0.5] }, { c: [x, 0.008, 0], rx: 0.005, av: 0.005, os: 'patte' + c }], { n: 5, couleur: patte });
      for (const d of [-1, 0, 1]) b.tige([x, 0.007, 0], [x + d * 0.022, 0.003, 0.036 - Math.abs(d) * 0.008], 0.005, 0.002, patte, 'pied' + c, 3);
      b.tige([x, 0.007, 0], [x, 0.003, -0.02], 0.0045, 0.002, patte, 'pied' + c, 3);
    }
    const g = b.geometrie(); g.userData.triangles = b.triangles; cache.set(cle, g);
  }
  const bete = animer(cache.get(cle), POULE, { rayon: 0.4, hauteur: 0.4, foulee: 0.17, v0: 0.4, leve: 0.035, penche: 0.45, battement: 26, picoreSeul: true }, graine, options.taille || 1.05, (os, e) => {
    // La tête reste sur place puis se projette en avant : le hochement des poules.
    const h = frac((2 * e.a) / TAU), k = e.am * (h < 0.7 ? -h / 0.7 + 0.5 : (h - 0.7) / 0.3 - 0.5), bec = e.picore * Math.max(0, Math.sin(e.t * 7)) ** 3;
    os.cou0.rotation.x = 0.35 * k + e.picore * 1.15 + bec * 0.35; os.cou1.rotation.x = 0.3 * k + e.picore * 0.45 + bec * 0.2; os.tete.rotation.x = -0.65 * k - e.picore * 0.2;
    os.cou1.rotation.y = (1 - e.picore) * 0.6 * Math.tanh(4 * onduler(e.t * 0.9, 3)) * (1 - e.am); os.tete.rotation.z = (1 - e.picore) * 0.25 * Math.tanh(4 * onduler(e.t * 0.7, 6)) * (1 - e.am);
  });
  bete.groupe.name = 'poule'; bete.maj(0.0001, {});
  return bete;
}
