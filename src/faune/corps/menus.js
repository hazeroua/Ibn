// Lièvre du Cap, hérisson d'Algérie, tortue mauresque, rat noir : les bêtes à ras de terre. [P]
import * as THREE from 'three';
import { Batisseur, MATIERES, habiller, lireDetail, munirDetail, niveau, nuance, virer } from '../../personnages/corps/batisseur.js';
import { TAU, adoucir, borner, frac, hasard, onduler, suivre } from '../../personnages/corps/maths.js';
import { choisir, dresser, garder, gueule, moustaches, truffe } from './charpente.js';

// ——— Lièvre : assis, il est tout en oreilles ; il ne marche pas, il bondit ———
export function creerLievre(options = {}) {
  const graine = options.graine ?? 1, robe = choisir(['#8f7353', '#9a7d5a', '#85694b'], graine), blanc = '#ddd2bc', noir = '#1f1814';
  const bete = dresser({
    nom: 'lievre', cle: 'lievre' + robe, hauteur: 0.42, rayon: 0.6, fondu: 0.03, couche: 0.07,
    hanche: [0.165, -0.125], epaule: [0.15, 0.1], dos: [0.18, -0.02], couOs: [[0.185, 0.125], [0.215, 0.145]], nuque: [0.245, 0.15], incl: -1.12, queueOs: [[0.17, -0.2], [0.175, -0.225], [0.185, -0.24]],
    couleurs: { robe, ventre: blanc, dos: nuance(robe, noir, 0.45), bas: nuance(robe, '#a8825a', 0.5), cou: nuance(robe, '#a57f58', 0.5), face: robe, nez: nuance(robe, '#5a4030', 0.4), oeil: '#5c3a14', oreille: '#c4a58a' },
    peindre(z, h, k, a) { virer(k, noir, 0.4 * adoucir(0.2, 0.9, Math.sin(z * 210 + a * 11) * Math.cos(a * 17 - z * 90)) * adoucir(-0.3, 0.4, h)); },
    corps: [[-0.205, 0.155, 0.016, 0.022, 0.024], [-0.18, 0.15, 0.052, 0.055, 0.056], [-0.11, 0.153, 0.068, 0.072, 0.068], [-0.02, 0.158, 0.062, 0.062, 0.066], [0.06, 0.156, 0.054, 0.052, 0.062], [0.12, 0.16, 0.042, 0.046, 0.052], [0.155, 0.168, 0.016, 0.02, 0.022]],
    cou: [[0.17, 0.1, 0.038, 0.046, 0.045, 0.8, 'poitrail'], [0.205, 0.13, 0.031, 0.036, 0.036, 0.6, 'cou1'], [0.24, 0.15, 0.028, 0.03, 0.031, 0.5, ['cou2', 0.4, 'tete', 0.6]]],
    tete: [[0, 0.02, 0.022, 0.025], [0.022, 0.029, 0.029, 0.031], [0.048, 0.0305, 0.028, 0.031], [0.072, 0.025, 0.022, 0.026], [0.092, 0.0195, 0.0165, 0.0205], [0.106, 0.012, 0.01, 0.0135], [0.111, 0.005, 0.004, 0.006]],
    masque(l, a, k) { virer(k, blanc, 0.6 * adoucir(-0.2, -0.7, Math.cos(a))); virer(k, blanc, 0.55 * adoucir(0.12, 0.05, Math.abs(l - 0.46) + 0.4 * Math.abs(Math.cos(a) - 0.42))); },
    oeil: [0.05, 0.0085, 0.0262, 0.0088], oreille: { l: 0.008, v: 0.024, x: 0.0125, vers: [0.02, 0.122, -0.03], w: 0.0165 },
    ant: { x: 0.032, y: [0.108, 0.062, 0.02, 0.01], z: [0.1, 0.112, 0.106, 0.114], haut: 0.155, m: 0.034, w: 0.007, patte: 0.026, fin: 0.6 },
    post: { x: 0.05, y: [0.145, 0.09, 0.052, 0.018, 0.01], z: [-0.12, -0.045, -0.165, -0.12, -0.1], haut: 0.165, m: 0.056, w: 0.0095, patte: 0.052, fin: 0.42 },
    queue: [[0.172, -0.195, 0.014, 'bassin', noir], [0.18, -0.222, 0.019, 'queue1', noir], [0.2, -0.238, 0.004, 'queue2', noir]],
    poil: (x, y) => (y < 0.06 ? 0.004 : 0.011),
    plus(b, k, d) {
      truffe(b, k, d, 0.109, 0.003, 0.0045, '#6a4a40'); moustaches(b, k, d, 0.1, -0.003, 0.012, 0.05); gueule(b, k, d, [[0.108, -0.004, 0.002], [0.1, -0.008, 0.008]], 0.001);
      for (const s of [1, -1]) { const e = k.surTete(0.008, 0.024, s * 0.0125); b.boule([e[0] + s * 0.0185, e[1] + 0.112, e[2] - 0.031], 0.0068, 0.013, 0.0045, noir, s > 0 ? 'oreilleG' : 'oreilleD', niveau(d, 4, 6, 9), niveau(d, 3, 4, 7)); }
    },
    // Tout est bond : le galop commence presque à l'arrêt
    allures: { foulees: [[0, 0.2], [0.6, 0.34], [2, 0.8], [6, 1.9], [16, 3.4]], transitions: [0.12, 0.3, 7], portee: 1.7, broute: [0.95, 0.4, -0.5], nod: 0.3, plein: 0.25, queue: 0.2 },
  }, { ...options, taille: options.taille ?? 1.02 + hasard(graine)() * 0.12 });
  // Assis en éveil, l'avant se redresse ; à la course les oreilles se couchent
  bete.criniere = (os, t, v) => { const c = adoucir(0.8, 5, v); os.oreilleG.rotation.x += 0.25 - 1.15 * c; os.oreilleD.rotation.x += 0.1 - 1.15 * c + 0.3 * Math.max(0, onduler(t * 0.5, 4)); };
  return bete;
}

// ——— Rat noir : fin, longue queue, grandes oreilles ———
export function creerRat(options = {}) {
  const robe = '#2c2724';
  return dresser({
    nom: 'rat', hauteur: 0.1, rayon: 0.4, fondu: 0.012, couche: 0.03,
    hanche: [0.048, -0.05], epaule: [0.042, 0.04], dos: [0.052, 0], couOs: [[0.05, 0.055], [0.054, 0.065]], nuque: [0.055, 0.068], incl: -1.42, queueOs: [[0.042, -0.09], [0.018, -0.16], [0.01, -0.23]],
    couleurs: { robe, ventre: '#5c524a', dos: '#191513', bas: '#6e5a50', cou: robe, face: robe, nez: '#4a3a34', oeil: '#050303', oreille: '#8a6a60' },
    corps: [[-0.095, 0.045, 0.006, 0.008, 0.01], [-0.075, 0.047, 0.025, 0.024, 0.025], [-0.035, 0.05, 0.032, 0.03, 0.028], [0.015, 0.049, 0.027, 0.024, 0.026], [0.055, 0.05, 0.02, 0.018, 0.02], [0.072, 0.052, 0.008, 0.008, 0.009]],
    cou: [[0.049, 0.045, 0.019, 0.02, 0.02, 1.1, 'poitrail'], [0.053, 0.066, 0.016, 0.016, 0.016, 1.1, ['cou2', 0.4, 'tete', 0.6]]],
    tete: [[0, 0.012, 0.012, 0.013], [0.014, 0.0155, 0.0135, 0.0145], [0.028, 0.0125, 0.0105, 0.012], [0.042, 0.0075, 0.0065, 0.0075], [0.05, 0.003, 0.003, 0.003]],
    oeil: [0.026, 0.0055, 0.0098, 0.0034], oreille: { l: 0.009, v: 0.01, x: 0.0105, vers: [0.009, 0.017, -0.004], w: 0.0085 },
    ant: { x: 0.017, y: [0.028, 0.016, 0.006, 0.003], z: [0.042, 0.046, 0.044, 0.047], haut: 0.045, m: 0.012, w: 0.003, patte: 0.011 },
    post: { x: 0.021, y: [0.042, 0.028, 0.016, 0.006, 0.003], z: [-0.05, -0.03, -0.062, -0.05, -0.042], haut: 0.05, m: 0.018, w: 0.0036, patte: 0.016 },
    queue: [[0.043, -0.088, 0.005, 'bassin'], [0.026, -0.13, 0.0036, 'queue1', '#5a4a44'], [0.012, -0.18, 0.003, 'queue2', '#5a4a44'], [0.008, -0.24, 0.0022, 'queue3', '#5a4a44'], [0.008, -0.3, 0.0008, 'queue3', '#5a4a44']],
    plus(b, k, d) { moustaches(b, k, d, 0.044, 0, 0.005, 0.025); },
    allures: { foulees: [[0, 0.05], [0.5, 0.11], [2, 0.26], [5, 0.5]], transitions: [0.35, 1, 3], portee: 1.2, broute: [0.3, 0.2, 0], nod: 0.2, queue: 0.1 },
  }, options);
}

// ——— Bêtes basses : quatre pattes simples sous une carapace ou des piquants ———
const BASSE = (m) => { const P = [['racine', null, 0, 0, 0], ['corps', 'racine', 0, m.y, 0], ['cou', 'corps', 0, m.cou[0], m.cou[1]], ['tete', 'cou', 0, m.tete[0], m.tete[1]]]; for (const [n, s, k] of [['AG', 1, 0], ['AD', -1, 0], ['PG', 1, 1], ['PD', -1, 1]]) P.push(['patte' + n, 'corps', s * m.pattes[k][0], m.pattes[k][1], m.pattes[k][2]]); return P; };
const COINS = ['AG', 'AD', 'PG', 'PD'], CALE = [0, 0.5, 0.5, 0];
/** options.serre : 0 dehors, 1 rentré (tortue dans sa carapace, hérisson en boule). */
function animerBasse(nom, geo, m, o) {
  const g = garder(nom + (o.cle ?? ''), geo), depart = lireDetail(o), { maille, os } = habiller(g(depart), BASSE(m), m.rayon, m.y), alea = hasard((o.graine ?? 1) * 3.3); let phase = alea(), t = alea() * 30, v = 0, serre = 0, but = 0, broute = 0, veut = false; const e = o.taille || 1;
  const bete = {
    groupe: new THREE.Group(), maille, os, hauteur: m.haut, brouter(oui = true) { veut = !!oui; }, serrer(oui) { but = oui ? 1 : 0; }, get serre() { return serre; },
    liberer() { bete.groupe.removeFromParent(); maille.skeleton.dispose(); },
    maj(dt, etat = {}) {
      dt = Math.min(dt, 0.1); t += dt; const vv = Math.abs(etat.vitesse || 0) / e; v = suivre(v, vv, 8, dt); serre = suivre(serre, but, but ? 9 : 1.2, dt); broute = suivre(broute, veut && v < 0.05 ? 1 : 0, 3, dt); phase = frac(phase + (dt * vv) / m.foulee);
      const am = borner(v / m.v0, 0, 1) * (1 - serre), a = phase * TAU;
      os.corps.position.y = m.y - serre * m.tombe + 0.03 * m.y * am * Math.sin(2 * a) + 0.012 * m.y * Math.sin(t * 2); os.corps.rotation.set(serre * m.roule + 0.02 * am * Math.sin(2 * a), 0, m.roulis * am * Math.sin(a));
      os.cou.scale.setScalar(1 - 0.75 * serre); os.cou.position.z = m.cou[1] - serre * m.rentre; os.cou.rotation.set(0.5 * broute + 0.12 * onduler(t * 0.6, 2) * (1 - serre), 0.35 * onduler(t * 0.45, 7) * (1 - am * 0.6), 0); os.tete.rotation.x = 0.35 * broute + 0.12 * broute * Math.sin(t * 7);
      for (let i = 0; i < 4; i++) { const q = (phase + CALE[i]) * TAU, p = os['patte' + COINS[i]], s = i % 2 ? -1 : 1; p.rotation.set(-m.pas * am * Math.sin(q), s * m.tourne * am * Math.sin(q), s * (0.25 * am * Math.max(0, Math.cos(q)) + 1.0 * serre)); p.scale.setScalar(1 - 0.6 * serre); }
    },
  };
  maille.scale.setScalar(e); bete.groupe.add(maille); munirDetail(bete, g, depart); bete.groupe.name = nom; bete.maj(0.0001, {}); return bete;
}

const HERISSON = { y: 0.05, cou: [0.05, 0.075], tete: [0.047, 0.1], pattes: [[0.032, 0.035, 0.05], [0.034, 0.035, -0.055]], rayon: 0.3, haut: 0.12, foulee: 0.1, v0: 0.2, tombe: 0.012, roule: 0.25, rentre: 0.055, roulis: 0.06, pas: 0.55, tourne: 0.1 };
export function creerHerisson(options = {}) {
  return animerBasse('herisson', (d) => {
    const m = HERISSON, b = new Batisseur(BASSE(m).map((l) => l[0])), h = hasard(3), peau = '#6b584a', face = '#d9ccb4', brun = '#4a3628'; b.matiere = MATIERES.poil; b.parCouleur = { '#0c0807': MATIERES.oeil, '#120d0b': MATIERES.cuir };
    b.zone = 'corps'; const S = [[-0.105, 0.045, 0.01, 0.015, 0.012], [-0.09, 0.052, 0.04, 0.038, 0.03], [-0.045, 0.06, 0.057, 0.055, 0.035], [0.01, 0.06, 0.058, 0.055, 0.036], [0.055, 0.057, 0.046, 0.044, 0.033], [0.085, 0.053, 0.03, 0.028, 0.026]];
    b.fuseau(S.map(([z, y, w, av, ar]) => ({ c: [0, y, z], rx: w, av, ar })), { n: niveau(d, 7, 12, 22), sub: niveau(d, 1, 1, 3), axe: 'z', couleur: peau, os: 'corps', nuancer: (q, a, p, k) => { virer(k, face, 0.8 * adoucir(-0.15, -0.6, Math.cos(a))); virer(k, '#2a201a', 0.7 * adoucir(0, 0.3, Math.cos(a))); } });
    b.zone = 'tete'; b.fuseau([[0.066, 0.05, 0.03, 0.026], [0.085, 0.048, 0.027, 0.023], [0.103, 0.043, 0.0195, 0.0165], [0.122, 0.037, 0.0115, 0.01], [0.137, 0.034, 0.0065, 0.006], [0.143, 0.0335, 0.0025, 0.0025]].map(([z, y, w, hh], i) => ({ c: [0, y, z], rx: w, av: hh, ar: hh, os: i < 1 ? 'cou' : 'tete' })), { n: niveau(d, 6, 9, 16), sub: niveau(d, 1, 1, 3), axe: 'z', couleur: face, nuancer: (q, a, p, k) => { virer(k, brun, 0.75 * adoucir(0.108, 0.122, p[2])); virer(k, brun, 0.5 * adoucir(0.5, 0.9, Math.cos(a)) * adoucir(0.09, 0.1, p[2])); } }); b.zone = ''; b.souder('corps', 'tete', 0.02);
    b.boule([0, 0.0345, 0.144], 0.0042, 0.0038, 0.0036, '#120d0b', 'tete', niveau(d, 4, 6, 9), niveau(d, 3, 4, 6));
    for (const s of [1, -1]) { b.boule([s * 0.0145, 0.0475, 0.11], 0.0024, 0.0034, 0.0034, '#0c0807', 'tete', niveau(d, 4, 6, 9), niveau(d, 3, 4, 6)); b.boule([s * 0.023, 0.064, 0.084], 0.0075, 0.0085, 0.0035, '#a58d76', 'tete', niveau(d, 4, 6, 10), niveau(d, 3, 4, 6)); }
    COINS.forEach((c, i) => { const [x, y, z] = m.pattes[i >> 1], s = i % 2 ? -1 : 1; b.fuseau([[y + 0.008, 0, 0.013], [y * 0.55, 0.004, 0.0085], [0.008, 0.006, 0.007], [0.002, 0.012, 0.0085]].map(([yy, dz, w]) => ({ c: [s * x, yy, z + dz], rx: w, av: w * (yy < 0.005 ? 1.7 : 1) })), { n: niveau(d, 4, 6, 9), sub: niveau(d, 1, 1, 2), couleur: '#8a7460', os: 'patte' + c }); });
    // Piquants : bruns à pointe claire, en désordre, couchés vers l'arrière
    const n = niveau(d, 90, 420, 1500), or = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, z = 0.078 - 0.18 * u, a = ((i * or) % TAU) - Math.PI; if (Math.abs(a) > 1.72) continue; const k = Math.max(0, 1 - Math.abs((z + 0.012) / 0.095) ** 2.6) ** 0.5, rx = 0.012 + 0.045 * k, ry = 0.012 + 0.044 * k, nx = Math.sin(a), ny = Math.cos(a), nz = -(z + 0.012) * -3.5, l = (0.021 + 0.007 * h()) * (d ? 1 : 1.25), ex = (h() - 0.5) * 0.9, ez = (h() - 0.5) * 0.7 - 0.45 + nz * 0.6, ey = (h() - 0.5) * 0.5, p = [nx * rx * 0.95, 0.058 + ny * ry * 0.95, z], q = [p[0] + (nx + ex) * l * 0.72, p[1] + (ny + ey) * l * 0.72, p[2] + ez * l], w = niveau(d, 0.0032, 0.0017, 0.00095), c = nuance('#e0d3b6', '#8a7050', h() * 0.7);
      b.grille(2, 3, (e, j) => { const r = [w, w * 1.05, 0][e], t = e / 2, b2 = (j / 3) * TAU; return [p[0] + (q[0] - p[0]) * t + Math.cos(b2) * r, p[1] + (q[1] - p[1]) * t + Math.sin(b2) * r * 0.6, p[2] + (q[2] - p[2]) * t + Math.sin(b2) * r]; }, c, 'corps', { pli: 150, nuancer: (e, j, x, t) => virer(t, '#33251c', e === 1 ? 0.75 : e ? 0 : 0.35) });
    }
    return b.geometrie();
  }, HERISSON, options);
}

const TORTUE = { y: 0.045, cou: [0.038, 0.068], tete: [0.05, 0.105], pattes: [[0.05, 0.03, 0.055], [0.05, 0.03, -0.055]], rayon: 0.35, haut: 0.12, foulee: 0.09, v0: 0.05, tombe: 0.028, roule: 0, rentre: 0.05, roulis: 0.05, pas: 0.3, tourne: 0.6 };
export function creerTortue(options = {}) {
  return animerBasse('tortue', (d) => {
    const m = TORTUE, b = new Batisseur(BASSE(m).map((l) => l[0])), ecaille = '#8a7440', noir = '#2a2219', peau = '#6b6046'; b.matiere = MATIERES.cuir; b.parCouleur = { '#0c0807': MATIERES.oeil };
    // Dossière : un dôme découpé en écailles, chacune bordée de noir avec ses cernes de croissance
    const nu = niveau(d, 6, 14, 40), nv = niveau(d, 12, 24, 72), CENTRES = [];
    for (let i = 0; i < 5; i++) CENTRES.push([0, 0.075 - 0.0375 * i, 1]); for (const s of [1, -1]) for (let i = 0; i < 4; i++) CENTRES.push([s * 0.052, 0.056 - 0.0375 * i, 1]); for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * TAU; CENTRES.push([Math.sin(a) * 0.081, Math.cos(a) * 0.104, 0.55]); }
    b.grille(nu, nv, (i, j) => { const t = i / nu, a = (j / nv) * TAU, r = Math.sin(Math.min(1, t * 1.03) * Math.PI * 0.5) ** 0.85, x = Math.sin(a) * 0.074 * r * (1 + 0.03 * Math.cos(2 * a)), z = Math.cos(a) * 0.095 * r, y = 0.034 + 0.066 * Math.pow(Math.max(0, 1 - t * t), 0.62); let d1 = 9, d2 = 9; for (const [cx, cz, w] of CENTRES) { const e = Math.hypot(x - cx, z - cz) / w; if (e < d1) { d2 = d1; d1 = e; } else if (e < d2) d2 = e; } return [x, y + 0.004 * adoucir(0, 0.016, d2 - d1), z, d1, d2 - d1]; }, ecaille, 'corps', { pli: 150, nuancer(i, j, p, k) { const e = p[4]; virer(k, noir, 0.9 * adoucir(0.007, 0.001, e)); virer(k, noir, 0.55 * adoucir(0.011, 0.004, p[3])); virer(k, '#5c4c2a', 0.35 * (0.5 + 0.5 * Math.sin(p[3] * 1900)) * adoucir(0, 0.01, e)); } });
    b.boule([0, 0.034, 0], 0.07, 0.012, 0.09, '#5a4c32', 'corps', niveau(d, 8, 14, 24), 4);
    b.zone = 'cou'; b.fuseau([[0.04, 0.06, 0.017], [0.045, 0.085, 0.0145], [0.05, 0.1, 0.0145], [0.0525, 0.112, 0.015], [0.051, 0.123, 0.0115], [0.048, 0.1305, 0.0045]].map(([y, z, w], i) => ({ c: [0, y, z], rx: w, av: w * 0.88, ar: w * 0.8, os: i < 2 ? 'cou' : 'tete' })), { n: niveau(d, 6, 9, 16), sub: niveau(d, 1, 1, 3), axe: 'z', couleur: peau, nuancer: (q, a, p, k) => { virer(k, noir, 0.45 * adoucir(0.3, 0.9, Math.sin(p[2] * 520) * Math.cos(a * 5))); virer(k, '#a09060', 0.4 * adoucir(-0.2, -0.8, Math.cos(a))); } }); b.zone = '';
    for (const s of [1, -1]) b.boule([s * 0.0128, 0.0555, 0.1165], 0.0022, 0.0032, 0.0034, '#0c0807', 'tete', niveau(d, 4, 6, 9), niveau(d, 3, 4, 6));
    COINS.forEach((c, i) => { const [x, y, z] = m.pattes[i >> 1], s = i % 2 ? -1 : 1, av = i < 2 ? 1 : -1; b.fuseau([[x - 0.012, y + 0.006, z, 0.018], [x + 0.014, y - 0.004, z + av * 0.014, 0.0155], [x + 0.022, 0.012, z + av * 0.022, 0.013], [x + 0.023, 0.001, z + av * 0.026, 0.0145]].map(([px, py, pz, w]) => ({ c: [s * px, py, pz], rx: w * 0.85, av: w })), { n: niveau(d, 5, 7, 12), sub: niveau(d, 1, 1, 3), couleur: peau, os: 'patte' + c, nuancer: (q, a, p, k) => { virer(k, noir, 0.5 * adoucir(0.2, 0.8, Math.sin(a * 6 + p[1] * 700) * Math.sin(p[1] * 520))); virer(k, '#b0a070', 0.35 * adoucir(0.3, 0.9, Math.cos(a * 5 + p[1] * 400))); } }); if (d) for (let e = -2; e < 3; e++) b.boule([s * (x + 0.023) + e * 0.0052, 0.003, z + av * 0.026 + 0.0125], 0.0018, 0.0022, 0.0042, '#3a3024', 'patte' + c, 5, 3); });
    b.meche([[0, 0.032, -0.085, 0.008], [0, 0.025, -0.1, 0.005], [0, 0.02, -0.108, 0.0008]], { n: 5, couleur: peau, os: 'corps' });
    return b.geometrie();
  }, TORTUE, options);
}
