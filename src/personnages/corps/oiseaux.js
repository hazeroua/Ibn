// Oiseaux : flamant rose et poule. Deux pattes en cinématique inverse, cou articulé, ailes.
import * as THREE from 'three';
import { Batisseur, MATIERES, habiller, lireDetail, munirDetail, niveau, nuance, virer } from './batisseur.js';
import { TAU, adoucir, borner, courbeDouce, frac, hasard, mixer, onduler, suivre } from './maths.js';

const cache = new Map();
const garder = (cle, fn) => (n) => { const k = cle + '/' + n; if (!cache.has(k)) cache.set(k, fn(n)); return cache.get(k); };

/** Plan d'os d'un oiseau. m : { hanche:[x,y,z], genou:[y,z], pied:[y,z], corps:[y,z], cou:[[y,z]...], tete:[y,z], aile:[x,y,z] } */
export function plan(m) {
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
export function animer(g, m, r, graine, echelle, cou) {
  const { maille, os } = habiller(g, plan(m), r.rayon, m.corps[0]), alea = hasard(graine * 7.7);
  const A = Math.hypot(m.hanche[1] - m.genou[0], m.hanche[2] - m.genou[1]), B = Math.hypot(m.genou[0] - m.pied[0], m.genou[1] - m.pied[1]);
  const r0 = ang(m.genou[0] - m.hanche[1], m.genou[1] - m.hanche[2]), r1 = ang(m.pied[0] - m.genou[0], m.pied[1] - m.genou[1]);
  let phase = alea(), t = alea() * 40, v = 0, picore = 0, oui = r.picoreSeul ? null : false, envol = 0, unePatte = 0;
  const bete = {
    groupe: new THREE.Group(), maille, os, hauteur: r.hauteur,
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
      picore = suivre(picore, am > 0.4 || etat.auSol === false ? 0 : seul, 5, dt); envol = suivre(envol, etat.auSol === false ? 1 : 0, 1.6, dt);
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
      cou(os, { t, a, am, picore, v, envol });
    },
  };
  maille.scale.setScalar(echelle); bete.groupe.add(maille);
  return bete;
}

/** Aile repliée : une amande souple, bord festonné de plumes, teinte qui glisse d'une couleur à l'autre. */
const AILE = [[0, 0.1], [0.08, 0.62], [0.25, 0.98], [0.45, 1], [0.7, 0.72], [0.9, 0.34], [1, 0.03]];
export function aile(b, c, s, x, y, z, l, h, couleurs, detail) {
  const n = niveau(detail, 4, 8, 20), m = niveau(detail, 4, 6, 12);
  b.grille(n, m, (i, j) => {
    const t = i / n, a = (j / m) * TAU, k = courbeDouce(AILE, t, 1), v = Math.cos(a), feston = v < 0 && detail > 1 ? 1 + 0.07 * Math.sin(t * 30) : 1;
    return [s * (x + 0.012 * Math.sin(a) * (0.4 + k) - 0.6 * x * t * t), y + h * 0.5 * k * v * feston - h * 0.22 * t, z - l * t];
  }, couleurs[0], 'aile' + c, { pli: 130, nuancer(i, j, p, q) {
    const t = i / n, v = Math.cos((j / m) * TAU), u = borner(t * 1.15 - 0.25 * v, 0, 1) * (couleurs.length - 1);
    for (let e = 1; e < couleurs.length; e++) virer(q, couleurs[e], adoucir(e - 0.7, e - 0.1, u));
  } });
}

const FLAMANT = { hanche: [0.045, 0.78, -0.02], genou: [0.42, -0.05], pied: [0.03, 0], corps: [0.86, 0], cou: [[0.92, 0.17], [1.06, 0.29], [1.26, 0.25], [1.42, 0.2]], tete: [1.5, 0.25], aile: [0.095, 0.93, 0.08] };
/** Un plumage accroche la lumière comme un poil court. */
export const plumer = (os) => { const b = new Batisseur(os.map((l) => l[0])); b.matiere = MATIERES.poil; b.parCouleur = { '#120b0a': MATIERES.oeil }; return b; };
export function creerFlamant(options = {}) {
  const graine = options.graine ?? 1, rose = options.couleur || ['#c99188', '#c08078', '#d2aa9e'][Math.abs(Math.floor(graine * 1.7)) % 3], cle = 'f' + rose;
  const g = garder(cle, (d) => {
    const m = FLAMANT, b = plumer(plan(m)), vif = nuance(rose, '#9c4644', 0.45), clair = nuance(rose, '#fff4ec', 0.4), patte = '#a8626a', sub = niveau(d, 1, 1, 3);
    b.zone = 'corps';
    b.fuseau([[-0.24, 0.85, 0.01, 0.015], [-0.17, 0.865, 0.05, 0.05], [-0.06, 0.87, 0.092, 0.092], [0.06, 0.88, 0.098, 0.1], [0.14, 0.9, 0.07, 0.075], [0.2, 0.92, 0.03, 0.034]].map(([z, y, w, h]) => ({ c: [0, y, z], rx: w, av: h, ar: h })), { n: niveau(d, 6, 10, 18), sub, axe: 'z', couleur: rose, os: 'corps', haut: 'rond', nuancer: (q, a, p, k) => virer(k, clair, 0.8 * adoucir(0, -1, Math.cos(a))) });
    // Cou en S
    b.zone = 'cou';
    const C = [[0.905, 0.13, 0.052, 'corps'], [0.95, 0.24, 0.029, 'cou0'], [1.03, 0.295, 0.023, ['cou0', 0.5, 'cou1', 0.5]], [1.13, 0.295, 0.021, 'cou1'], [1.25, 0.255, 0.02, ['cou1', 0.5, 'cou2', 0.5]], [1.36, 0.215, 0.019, 'cou2'], [1.45, 0.205, 0.019, ['cou2', 0.4, 'cou3', 0.6]], [1.51, 0.235, 0.021, ['cou3', 0.5, 'tete', 0.5]]];
    b.fuseau(C.map(([y, z, w, os], i) => ({ c: [0, y, z], rx: w, av: w, incl: [1.2, 1, 0.4, -0.2, -0.35, -0.2, 0.3, 0.9][i], os })), { n: niveau(d, 4, 6, 12), sub, bas: false, couleur: rose, pli: 130, nuancer: (q, a, p, k) => virer(k, clair, 0.75 * adoucir(0.95, 1.4, p[1])) });
    b.zone = 'tete';
    b.boule([0, 1.512, 0.255], 0.029, 0.031, 0.042, clair, 'tete', niveau(d, 5, 7, 14), niveau(d, 3, 5, 10));
    b.zone = '';
    b.souder('corps', 'cou', 0.06); b.souder('cou', 'tete', 0.025);
    // Bec coudé, crème puis noir
    b.fuseau([[1.512, 0.28, 0.02], [1.505, 0.31, 0.0185], [1.488, 0.338, 0.017], [1.462, 0.358, 0.0145], [1.425, 0.366, 0.003]].map(([y, z, w], i) => ({ c: [0, y, z], rx: w, av: w * 1.1, incl: [1.4, 1.65, 2, 2.5, 2.9][i] })), { n: niveau(d, 4, 6, 12), sub: niveau(d, 1, 1, 2), couleur: '#f0c8b0', os: 'tete', nuancer: (q, a, p, k) => virer(k, '#241a1c', adoucir(1.49, 1.475, p[1])) });
    for (const s of [1, -1]) {
      const c = s > 0 ? 'G' : 'D', x = s * 0.045;
      if (d) { b.boule([s * 0.026, 1.52, 0.268], 0.004, 0.0065, 0.0065, '#b59a40', 'tete', niveau(d, 4, 5, 10), niveau(d, 3, 3, 6)); b.boule([s * 0.0292, 1.52, 0.269], 0.0018, 0.0032, 0.0032, '#120b0a', 'tete', niveau(d, 3, 4, 8), niveau(d, 2, 3, 4)); }
      aile(b, c, s, 0.092, 0.905, 0.12, 0.4, 0.15, [clair, rose, vif, '#3a2226'], d);
      b.fuseau([{ c: [x, 0.84, -0.015], rx: 0.034, av: 0.045, os: 'corps', coul: rose }, { c: [x, 0.76, -0.021], rx: 0.017, av: 0.021, os: 'cuisse' + c, coul: rose }, { c: [x, 0.7, -0.025], rx: 0.0095, av: 0.0105, os: 'cuisse' + c, coul: patte }, { c: [x, 0.47, -0.044], rx: 0.0078, av: 0.0078, os: 'cuisse' + c, coul: vif }, { c: [x, 0.42, -0.05], rx: 0.0125, av: 0.0125, os: ['cuisse' + c, 0.5, 'patte' + c, 0.5], coul: vif }, { c: [x, 0.37, -0.044], rx: 0.0075, av: 0.0075, os: 'patte' + c, coul: patte }, { c: [x, 0.02, 0], rx: 0.0075, av: 0.0075, os: 'patte' + c, coul: patte }], { n: niveau(d, 3, 5, 9), sub: niveau(d, 1, 1, 2), fondre: true, pli: 130 });
      // Palmure bombée, bord en festons
      const e = niveau(d, 3, 4, 10);
      b.grille(niveau(d, 1, 2, 3), e, (i, j) => { const t = i / niveau(d, 1, 2, 3), v = -1 + (2 * j) / e, f = 1 - 0.14 * Math.cos(v * TAU) - 0.14 * v * v; return [x + v * (0.009 + 0.042 * t), 0.017 - 0.013 * t - 0.004 * v * v, -0.008 + 0.085 * t * f]; }, vif, 'pied' + c, { ferme: false });
    }
    return b.geometrie();
  });
  const bete = animer(g(lireDetail(options)), FLAMANT, { rayon: 1.2, hauteur: 1.5, foulee: 0.75, v0: 0.6, leve: 0.2, penche: 0.22, battement: 13, picoreSeul: true, unePatte: true }, graine, options.taille || 0.92 + hasard(graine)() * 0.16, (os, e) => {
    const p = e.picore, n = 0.09 * e.am * Math.sin(2 * e.a), o = 0.07 * (1 - p);
    os.cou0.rotation.x = 1.05 * p + n + o * onduler(e.t * 0.6, 1); os.cou1.rotation.x = 1.1 * p + n + o * onduler(e.t * 0.6, 2); os.cou2.rotation.x = 0.55 * p - n; os.cou3.rotation.x = 0.1 * p - n;
    os.cou1.rotation.z = 0.2 * p * onduler(e.t * 1.2, 5); os.tete.rotation.x = 0.2 * p + 0.08 * p * Math.sin(e.t * 9) - n; os.cou2.rotation.y = 0.3 * (1 - p) * onduler(e.t * 0.35, 8);
  });
  munirDetail(bete, g, lireDetail(options));
  bete.groupe.name = 'flamant'; bete.maj(0.0001, {});
  return bete;
}

const POULE = { hanche: [0.035, 0.16, -0.005], genou: [0.085, -0.025], pied: [0.012, 0], corps: [0.2, 0], cou: [[0.24, 0.08], [0.29, 0.1]], tete: [0.335, 0.11], aile: [0.07, 0.235, 0.05] };
export function creerPoule(options = {}) {
  const graine = options.graine ?? 1, robe = options.couleur || ['#7d4c34', '#c4b99f', '#3a2a28', '#96703c'][Math.abs(Math.floor(graine * 1.7)) % 4], cle = 'p' + robe;
  const g = garder(cle, (d) => {
    const m = POULE, b = plumer(plan(m)), f = nuance(robe, '#1d1430', 0.35), clair = nuance(robe, '#ffe0a8', 0.35), patte = '#96763c', rouge = '#7c302a', sub = niveau(d, 1, 1, 3);
    b.zone = 'corps';
    b.fuseau([[-0.12, 0.27, 0.012, 0.03, 0.02], [-0.085, 0.235, 0.05, 0.045, 0.05], [-0.02, 0.205, 0.075, 0.062, 0.072], [0.05, 0.205, 0.07, 0.062, 0.066], [0.1, 0.225, 0.04, 0.04, 0.045], [0.12, 0.235, 0.012, 0.014, 0.014]].map(([z, y, w, h, l]) => ({ c: [0, y, z], rx: w, av: h, ar: l })), { n: niveau(d, 6, 9, 18), sub, axe: 'z', couleur: robe, os: 'corps', nuancer: (q, a, p, k) => virer(k, clair, 0.6 * adoucir(0.1, -0.9, Math.cos(a))) });
    // Queue en éventail de plumes courbes
    const nq = niveau(d, 1, 2, 3);
    for (let i = -nq; i <= nq; i++) { const e = i / nq, a = Math.abs(e); b.meche([[e * 0.012, 0.245, -0.075, 0.014], [e * 0.028, 0.315, -0.115, 0.02], [e * 0.042, 0.365 - a * 0.025, -0.16, 0.017], [e * 0.05, 0.378 - a * 0.04, -0.195, 0.003]], { n: niveau(d, 3, 4, 8), sub: niveau(d, 1, 1, 3), couleur: robe, os: 'corps', aplat: 0.45, ref: [1, 0, 0], nuancer: (u, q, p, k) => virer(k, f, 0.85 * adoucir(0.2, 1, u)) }); }
    b.zone = 'cou';
    b.fuseau([[0.222, 0.066, 0.05, 'corps'], [0.265, 0.09, 0.036, 'cou0'], [0.305, 0.105, 0.0255, 'cou1'], [0.336, 0.112, 0.0235, 'tete'], [0.354, 0.114, 0.017, 'tete'], [0.363, 0.114, 0.006, 'tete']].map(([y, z, w, os]) => ({ c: [0, y, z], rx: w, av: w, incl: 0.4, os })), { n: niveau(d, 5, 8, 14), sub, bas: false, couleur: robe, nuancer: (q, a, p, k) => virer(k, clair, 0.7 * adoucir(0.235, 0.3, p[1])) });
    b.zone = '';
    b.souder('corps', 'cou', 0.045);
    b.meche([[0, 0.336, 0.128, 0.0095], [0, 0.334, 0.144, 0.007], [0, 0.326, 0.159, 0.0008]], { n: niveau(d, 3, 4, 8), sub: niveau(d, 1, 1, 2), couleur: patte, os: 'tete' });
    b.boule([0, 0.315, 0.134], 0.005, 0.013, 0.006, rouge, 'tete', niveau(d, 3, 5, 8), niveau(d, 2, 3, 6));
    // Crête : une seule lame à trois lobes
    const nc = niveau(d, 3, 6, 14), mc = niveau(d, 3, 4, 6);
    b.grille(nc, mc, (i, j) => { const t = i / nc, a = -1 + (2 * j) / mc; return [a * 0.0042, 0.352 + (1 - Math.abs(a) ** 2.5) * (0.004 + Math.sin(Math.PI * t) * 0.02 + 0.006 * Math.abs(Math.sin(t * Math.PI * 3))), 0.137 - 0.05 * t]; }, rouge, 'tete', { ferme: false, pli: 150 });
    for (const s of [1, -1]) {
      const c = s > 0 ? 'G' : 'D', x = s * 0.035;
      if (d) b.boule([s * 0.0212, 0.342, 0.121], 0.003, 0.0048, 0.0048, '#120b0a', 'tete', niveau(d, 3, 5, 9), niveau(d, 2, 3, 6));
      aile(b, c, s, 0.07, 0.222, 0.075, 0.18, 0.082, [robe, nuance(robe, clair, 0.5), f], d);
      b.fuseau([{ c: [x, 0.17, 0], rx: 0.03, av: 0.036, os: 'corps', coul: robe }, { c: [x, 0.125, -0.012], rx: 0.019, av: 0.022, os: 'cuisse' + c, coul: robe }, { c: [x, 0.1, -0.02], rx: 0.0085, av: 0.0095, os: 'cuisse' + c, coul: patte }, { c: [x, 0.085, -0.025], rx: 0.0068, av: 0.0068, os: ['cuisse' + c, 0.5, 'patte' + c, 0.5], coul: patte }, { c: [x, 0.008, 0], rx: 0.005, av: 0.005, os: 'patte' + c, coul: patte }], { n: niveau(d, 3, 5, 9), sub: niveau(d, 1, 1, 2), fondre: true, pli: 130 });
      for (const [dx, dz] of [[-0.022, 0.03], [0, 0.038], [0.022, 0.03], [0, -0.021]]) b.meche([[x, 0.009, 0, 0.005], [x + dx * 0.55, 0.009, dz * 0.55, 0.0042], [x + dx, 0.002, dz, 0.0012]], { n: niveau(d, 3, 3, 6), sub: niveau(d, 1, 1, 2), couleur: patte, os: 'pied' + c });
    }
    return b.geometrie();
  });
  const bete = animer(g(lireDetail(options)), POULE, { rayon: 0.4, hauteur: 0.4, foulee: 0.17, v0: 0.4, leve: 0.035, penche: 0.45, battement: 26, picoreSeul: true }, graine, options.taille || 1.05, (os, e) => {
    // La tête reste sur place puis se projette en avant : le hochement des poules.
    const h = frac((2 * e.a) / TAU), k = e.am * (h < 0.7 ? -h / 0.7 + 0.5 : (h - 0.7) / 0.3 - 0.5), bec = e.picore * Math.max(0, Math.sin(e.t * 7)) ** 3;
    os.cou0.rotation.x = 0.35 * k + e.picore * 1.15 + bec * 0.35; os.cou1.rotation.x = 0.3 * k + e.picore * 0.45 + bec * 0.2; os.tete.rotation.x = -0.65 * k - e.picore * 0.2;
    os.cou1.rotation.y = (1 - e.picore) * 0.6 * Math.tanh(4 * onduler(e.t * 0.9, 3)) * (1 - e.am); os.tete.rotation.z = (1 - e.picore) * 0.25 * Math.tanh(4 * onduler(e.t * 0.7, 6)) * (1 - e.am);
  });
  munirDetail(bete, g, lireDetail(options));
  bete.groupe.name = 'poule'; bete.maj(0.0001, {});
  return bete;
}
