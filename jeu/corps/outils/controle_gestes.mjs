// Contrôle chiffré des gestes, sans moteur : node jeu/corps/outils/controle_gestes.mjs
// Glissement du pied d'appui, hauteur des pieds et du front, contacts de la prière.
import { fileURLToPath } from 'node:url';
import { APPUI, MAINTIENS, SELLE, fabriquerGestes, foulee, paume } from './gestes.mjs';
import { deployer, RANG } from './squelette.mjs';
import { courbe, plus, qVec } from './maths.mjs';

const G = Object.fromEntries(fabriquerGestes(fileURLToPath(new URL('../../../ressources/gestes.bin', import.meta.url))).map((g) => [g.nom, g]));
// Une main levée revient sous le coude entre les phrases, même dos voûté.
for (const maintien of Object.keys(MAINTIENS)) {
  const clips = fabriquerGestes(fileURLToPath(new URL('../../../ressources/gestes.bin', import.meta.url)), maintien);
  for (const g of clips.filter(g => ['parler', 'vendre', 'marteler'].includes(g.nom))) {
    let pli = 180, largeur = 0;
    for (const pose of g.poses) {
      const { p } = deployer(pose);
      for (const c of ['G', 'D']) {
        const q = pose.L[RANG['avantBras' + c]];
        pli = Math.min(pli, Math.acos(Math.abs(q[3])) * 360 / Math.PI);
        largeur = Math.max(largeur, Math.abs(p[RANG['main' + c]][0]));
      }
    }
    if (pli < 40 || largeur > 0.45) throw Error(`${maintien} ${g.nom} : coude ${pli}°, main à ${largeur} m`);
    if (g.nom !== 'marteler') {
      const hauteurs = g.poses.map(x => deployer(x).p[RANG.mainD][1]);
      if (Math.abs(hauteurs[0] - hauteurs.at(-2)) > 0.02 || Math.max(...hauteurs) - hauteurs[0] < 0.14)
        throw Error('Geste incomplet : ' + maintien + ' ' + g.nom);
    }
  }
}
// Points de la semelle : talon, plante, bout, dans le repère de leur os
const POINTS = [['pied', [0, -0.085, -0.055]], ['pied', [0, -0.085, 0.095]], ['orteils', [0, -0.025, 0.07]]];
const semelle = (d, c) => POINTS.map(([o, l]) => plus(d.p[RANG[o + c]], qVec(d.q[RANG[o + c]], l)));

for (const [nom, v] of [['marche_lente', 0.8], ['marche', 1.4], ['marche_vive', 1.9], ['trot', 3.4], ['course', 5.4], ['marche_vieux', 0.8]]) {
  const g = G[nom], F = foulee(v), n = g.n - 1, porte = courbe(APPUI, v) - 1.5 / n, D = g.poses.map((p) => deployer(p)); let pire = 0, bas = 9, pene = 0;
  for (const c of ['G', 'D']) {
    // À chaque image, le point le plus bas porte ; il doit reculer exactement de la vitesse
    let glisse = 0, serie = 0;
    for (let e = 0; e < porte * n; e++) {
      const k = e + (c === 'G' ? 0 : n / 2);
      const a = semelle(D[k % n], c), b = semelle(D[(k + 1) % n], c), i = a.reduce((m, x, q) => (x[1] < a[m][1] ? q : m), 0); bas = Math.min(bas, a[i][1]); pene = Math.min(pene, a[i][1]);
      glisse += b[i][2] - a[i][2] + F / n; serie = Math.max(serie, Math.abs(glisse));
    }
    for (const d of D) bas = Math.min(bas, ...semelle(d, c).map((x) => x[1])); pire = Math.max(pire, serie);
  }
  console.log(`${nom.padEnd(13)} ${v} m/s : glissement ${(pire * 100).toFixed(1)} cm par pas, semelle au plus bas ${(bas * 100).toFixed(1)} cm`);
}
for (const nom of ['repos', 'assis', 'marteler', 'petrir', 'balayer', 'parler']) { const d = deployer(G[nom].poses[0]); console.log(nom.padEnd(10), 'pied', d.p[RANG.piedG].map((x) => x.toFixed(2)).join(' '), 'main D', d.p[RANG.mainD].map((x) => x.toFixed(2)).join(' '), 'bassin', d.p[RANG.bassin][1].toFixed(2)); }
{ const g = G.priere, vu = (t) => { const d = deployer(g.poses[Math.round((t / g.duree) * (g.n - 1))]), front = plus(d.p[RANG.tete], qVec(d.q[RANG.tete], [0, 0.1, 0.12])), paume = plus(d.p[RANG.mainG], qVec(d.q[RANG.mainG], [0, -0.09, 0])); return `front ${front.map((x) => x.toFixed(2)).join(' ')} | paume ${paume.map((x) => x.toFixed(2)).join(' ')} | genou ${d.p[RANG.tibiaG].map((x) => x.toFixed(2)).join(' ')} | cheville ${d.p[RANG.piedG].map((x) => x.toFixed(2)).join(' ')}`; };
  for (const [t, n] of [[8, 'debout'], [15, 'incliné'], [25, 'prosterné'], [29, 'assis']]) console.log('prière', n.padEnd(10), vu(t)); }
// En selle : écart de la plante à l'étrier, des paumes aux rênes, bassin au-dessus du siège, et place de la jambe le long du cheval
for (const nom of ['en_selle', 'en_selle_galop']) {
  let ep = 0, em = 0, bas = 9, haut = 0, genou = 9, mollet = 9; const loin = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (const d of G[nom].poses.map((p) => deployer(p))) {
    for (const [s, c] of [[1, 'G'], [-1, 'D']]) {
      const [x, y, z] = SELLE.etrier, [rx, ry, rz] = SELLE.renes, t = d.p[RANG['tibia' + c]], p = d.p[RANG['pied' + c]];
      ep = Math.max(ep, loin(semelle(d, c)[1], [s * x, y, z])); em = Math.max(em, loin(paume(d, c), [s * rx, ry, rz])); genou = Math.min(genou, s * t[0]); mollet = Math.min(mollet, (s * (t[0] + p[0])) / 2);
    }
    const h = d.p[RANG.bassin][1] - SELLE.siege; bas = Math.min(bas, h); haut = Math.max(haut, h);
  }
  console.log(`${nom} : plante à ${(1000 * ep).toFixed(0)} mm de l'étrier, paumes à ${(100 * em).toFixed(1)} cm des rênes au plus, bassin ${(100 * bas).toFixed(0)} à ${(100 * haut).toFixed(0)} cm au-dessus du siège, genou à ${(100 * genou).toFixed(0)} cm du milieu, mollet à ${(100 * mollet).toFixed(0)} (cheval : ${(100 * SELLE.flanc).toFixed(0)})`);
}
