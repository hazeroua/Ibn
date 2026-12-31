/**
 * node jeu/ville/outils/three/champ.mjs
 * Même projection des deux côtés, à partir de la vraie caméra de jeu après collisions.
 * Champ géométrique à 25 m, avant le test de profondeur, sans les débris ni les décalcomanies.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

// Les objets du bâti perdent leur nom à la fusion. Observer les sommets écrits
// par les constructeurs Three, sans modifier les fichiers ni rejouer le hasard.
const mobilier = [];
globalThis.releverMobilier = (nom, f, b, args) => {
  const m = nom === 'banc' ? b.g : nom === 'echoppe' ? b.d : b.t;
  const debut = m.n, loin = m.loin?.n;
  const resultat = f(b, ...args);
  if (m.n > debut) mobilier.push({
    nom: nom === 'echoppe' ? 'échoppe ' + args[0] : nom === 'tapisPendu' ? 'tapis pendu' : nom,
    points: m.pos.slice(debut * 3, m.n * 3), simples: m.loin?.pos.slice(loin * 3, m.loin.n * 3),
  });
  return resultat;
};
const sonde = registerHooks({ load(url, contexte, suite) {
  const r = suite(url, contexte);
  if (!/\/src\/monde\/batiments\/(toiles|elements|accidents|souk)\.js$/.test(url)) return r;
  const source = r.source.toString().replace(/function (parasol|voile|auvent|tapisPendu|banc|echoppe)\(B,/g,
    (_, nom) => 'function ' + nom + '(B,...a){return globalThis.releverMobilier("' + nom + '", construire_' + nom + ', B, a)} function construire_' + nom + '(B,');
  return { ...r, source };
} });
const { monter, messages, RACINE, THREE } = await import('./monter.mjs');
sonde.deregister();

const resultat = spawnSync(process.execPath, ['outils/godot.mjs', 'lancer', 'res://ville/outils/champ.tscn', '65', '--champ'],
  { cwd: RACINE, encoding: 'utf8', maxBuffer: 1 << 26 });
const vues = [];
for (const ligne of resultat.stdout.split(/\r?\n/)) {
  if (ligne.startsWith('CHAMP ')) vues.push(JSON.parse(ligne.slice(6)));
  else if (ligne) console.log(ligne);
}
if (vues.length !== 12 || !resultat.stdout.includes('0 raté(s)')) throw Error('Essai incomplet');
const { tunis, scene, ctx } = monter(), { camera } = ctx;
delete globalThis.releverMobilier;
const { garnir } = await import('../../../../src/monde/decors/pose.js');
const { Etabli } = await import('../../../../src/monde/decors/etabli.js');
const { separer } = await import('../../../../src/monde/decors/lots.js');
const { poserEtals } = await import('./etals.mjs');
const { creerCamera } = await import('../../../../src/coeur/camera.js');
const { creerAtmosphere } = await import('../../../../src/monde/atmosphere.js');
const { directionSoleil } = await import('../../../../src/monde/ciel.js');
const { AMBIANCES } = await import('../../../../src/coeur/rendu/ambiances.js');
const { palette, paletteVide } = await import('../../../../src/coeur/palettes.js');
const V = THREE.Vector3, B = THREE.Box3, M = THREE.Matrix4;
const cadre = new THREE.Frustum(), oeil = camera.position;
const dedans = b => b.distanceToPoint(oeil) < 25 && cadre.intersectsBox(b);
const repere = (nom, p) => nom + ' @' + [p.x, p.y, p.z].map(x => x.toFixed(2)).join('/');
const inventaire = JSON.parse(readFileSync(RACINE + '/.moteur/export/tunis.json'));
const noms = new Map();
let k = 0;
for (const d of inventaire.decors) noms.set('d' + ++k, d);
for (const d of inventaire.poses) noms.set('p' + ++k, { ...d, nom: inventaire.formes[d.f].nom });
k = 0;
for (const s of inventaire.series) for (const lot of s.lots) noms.set('s' + ++k, s);

scene.updateMatrixWorld(true);
const air = creerAtmosphere({ ...ctx, ciel: { nuit: 0 } });
for (let i = 0; i < 1000 && !messages.some(m => m.type === 'toiles'); i++) air.maj(0);
let reponse;
globalThis.onmessage = null;
globalThis.postMessage = m => { reponse = m; };
await import('../../../../src/monde/clarte_calcul.js');
for (const type of ['toiles', 'batir']) globalThis.onmessage({ data: messages.find(m => m.type === type) });
await poserEtals(ctx, tunis);

function lireCarte(point) {
  const { grille: g } = messages.find(m => m.type === 'batir');
  const a = point.map((x, i) => (x - [g.x0, g.y0, g.z0][i]) / (i === 1 ? g.haut : g.pas) - 0.5);
  const taille = [g.nx, g.ny, g.nz];
  if (a.some((x, i) => x >= taille[i] - 0.5 || (i !== 1 && x <= -0.5))) return [1, 0, 0];
  const c = [0, 0, 0];
  for (let k = 0; k < 8; k++) {
    let poids = 1;
    const [x, y, z] = a.map((q, i) => {
      const t = q - Math.floor(q), haut = k & (1 << i);
      poids *= haut ? t : 1 - t;
      return Math.min(taille[i] - 1, Math.max(0, Math.floor(q) + Number(!!haut)));
    });
    const o = 4 * (x + g.nx * (y + g.ny * z));
    for (let j = 0; j < 3; j++) c[j] += poids * reponse.ciel[o + j] / 255;
  }
  return c.map(x => x * x);
}

// Estimation diffuse du jour, sans rapatriement de pixels. Même chaux et même
// pierre que le posemètre Godot, carte exacte de clarte_calcul.js et loi MESURER.
function estimer(v, p, dir) {
  const cle = new V(dir.x * 0.75, 0.62, dir.z * 0.75).normalize();
  const lisse = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
  const chaux = new THREE.Color(0xe4d7bf);
  const lum = c => 0.2126 * c.x + 0.7152 * c.y + 0.0722 * c.z;
  function lire([q, normale, soleil]) {
    if (!normale) {
      const y = Math.max(0, q);
      return lum(p.horizon.clone().lerp(p.milieu, lisse(0, 0.26, y ** 0.8)).lerp(p.zenith, lisse(0.1, 0.85, y)));
    }
    const [c, r, t] = lireCarte(q), n = new V(...normale), u = n.dot(cle), sens = 0.8 + 0.52 * u;
    const e = p.solH.clone().lerp(p.cielH, 0.5 + n.y * 0.5).multiplyScalar(p.hemi * c * (1 - 0.42 * c) * (sens + 0.1 - 0.12 * u));
    const astre = p.lumiere.clone().multiplyScalar(p.force);
    e.addScaledVector(new V(1, 0.86, 0.68).multiply(astre), 0.56 * r * (1 - 0.46 * n.y));
    e.addScaledVector(new V(1, 0.74, 0.46).multiply(astre), 0.24 * t * (0.35 + 0.65 * Math.max(u, 0)));
    e.addScaledVector(new V(1, 0.88, 0.74), 0.21 * p.hemi * (0.35 + 0.65 * Math.sqrt(c)) * sens);
    if (soleil) e.addScaledVector(astre, n.dot(dir));
    return lum(e.multiply(n.y > 0 ? new V(0.335, 0.305, 0.262) : new V(chaux.r, chaux.g, chaux.b))) / Math.PI;
  }
  let somme = 0, poids = 0;
  v.rayons.forEach((r, i) => {
    const x = (i % 16 + 0.5) / 16 - 0.5, y = (Math.floor(i / 16) + 0.5) / 12 - 0.45;
    const w = 0.25 + Math.exp(-7 * (x * x + y * y));
    somme += w * Math.log(THREE.MathUtils.clamp(lire(r), 0.0015, 6));
    poids += w;
  });
  return Math.exp(somme / poids);
}

function lumiere(v) {
  const dir = directionSoleil(v.heure, new V());
  globalThis.onmessage({ data: { type: 'soleil', dir: dir.toArray() } });
  const c = lireCarte(v.sonde);
  ctx.temps.heure = v.heure;
  air.maj(0);
  const e = AMBIANCES[scene.userData.ambiance], p = palette(v.heure, paletteVide(() => new V()));
  const pose = l => Math.max(e.regardMin, Math.min(e.regardMax, (e.cible / l) ** e.regard));
  const reference = pose(estimer(v, p, dir));
  console.log(v.nom, 'rebond rouge Three/Godot', (c[1] * p.force * 0.56).toFixed(4),
    (v.carte[1] * p.force * 0.56).toFixed(4), 'pose estimée', reference.toFixed(3), v.pose.toFixed(3));
  if (Math.abs(pose(v.visee) - v.pose) > 0.001) throw Error('Exposition divergente');
  return [c[1] * p.force * 0.56, v.carte[1] * p.force * 0.56, reference, v.pose];
}

// L'inventaire sert uniquement à nommer les nœuds Godot. Les objets attendus viennent de la scène JS vivante.
function comparer(v) {
  camera.aspect = v.format;
  if (v.reference) {
    ctx.joueur = { position: new V(...v.heros), vitesse: new V() };
    ctx.entrees = { regardX: 0, regardY: 0 };
    const jeu = creerCamera(ctx);
    jeu.orienter(Math.atan2(v.avant[0], v.avant[2]));
    for (let i = 0; i < 165; i++) jeu.maj(1 / 30);
    camera.near = 0.1;
    if (oeil.distanceTo(new V(...v.oeil)) > 0.02 || Math.abs(camera.fov - v.angle) > 0.03 ||
      camera.getWorldDirection(new V()).distanceTo(new V(...v.avant)) > 0.001) throw Error('Cadrage Three divergent ' + v.nom);
  } else {
    camera.near = 0.08;
    camera.fov = v.angle;
    oeil.fromArray(v.oeil);
    camera.lookAt(oeil.clone().add(new V(...v.avant)));
  }
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  cadre.setFromProjectionMatrix(new M().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  tunis.decors.maj(oeil, true);
  tunis.morceaux.series.regler(camera);
  const mesures = v.reference ? null : lumiere(v);
  const attendu = [], obtenu = [], fixes = new Map(), bati = [];
  function ajouter(l, nom, m) {
    const cle = repere(nom, new V().setFromMatrixPosition(m));
    const axes = [0, 1, 2, 8, 9, 10].map(i => Math.round(m.elements[i] * 1000) || 0);
    l.push(cle + ' ' + axes.join('/'));
  }
  for (const [id, p, x, z, actif, brut] of v.prises) {
    if (!actif) continue;
    if (id.startsWith('Etal')) { ajouter(obtenu, 'étal', new M().makeBasis(new V(...x), new V(0, 1, 0), new V(...z)).setPosition(...p)); continue; }
    const d = noms.get(id);
    if (brut) {
      const b = Buffer.from(brut, 'base64');
      const points = new Float32Array(b.buffer, b.byteOffset, b.length / 4);
      if (id.includes('_')) bati.push(points);
      else fixes.set([d.nom, d.x, d.z, d.menu, d.genre].join(), { d, points });
    } else {
      const m = new M().makeBasis(new V(...x), new V(0, 1, 0), new V(...z)).setPosition(...p);
      ajouter(obtenu, d.nom.split('|')[0] + (d.menu ? ' (petits)' : ''), m);
    }
  }
  for (const [nom, l] of tunis.morceaux.series.lots) {
    if (!l.mesh.visible) continue;
    const m = new M();
    l.geo.computeBoundingBox();
    for (let j = 0; j < l.mesh.count; j++) {
      l.mesh.getMatrixAt(j, m);
      const d = oeil.distanceTo(new V().setFromMatrixPosition(m));
      // Dans le fondu, compter l'objet une fois tant que sa version proche existe.
      if (l.loin ? d < 20 || d >= 44 : d >= 20) continue;
      if (dedans(l.geo.boundingBox.clone().applyMatrix4(m))) ajouter(attendu, nom.split('|')[0], m);
    }
  }
  for (const p of tunis.decors.debord.poses) for (const e of p.pieces) {
    const lot = e.lot.maille;
    if (e.i < 0 || !lot.getVisibleAt(e.i)) continue;
    const m = lot.getMatrixAt(e.i, new M()), b = lot.getBoundingBoxAt(lot.getGeometryIdAt(e.i), new B());
    if (dedans(b.applyMatrix4(m))) ajouter(attendu, p.nom + (e.menu ? ' (petits)' : ''), m);
  }
  for (const e of scene.children) if (e.name === 'étal' && dedans(new B().setFromObject(e))) ajouter(attendu, 'étal', e.matrixWorld);
  for (const o of mobilier) {
    const b = new B().setFromArray(o.points);
    if (!dedans(b)) continue;
    const cle = repere(o.nom, b.getCenter(new V()));
    attendu.push(cle);
    if (bati.some(a => retrouve(a, o.points) || retrouve(a, o.simples))) obtenu.push(cle);
  }
  // Retrouver chaque objet soudé dans les vrais sommets Godot, en tenant compte du niveau de détail.
  for (const l of tunis.decors.ville.lots) {
    if (l.boite.distanceToPoint(oeil) > 27) continue;
    for (const [menu, liste] of separer(l.S.objets).entries()) for (const objet of liste) {
      const dessiner = finesse => {
        const a = garnir(new Etabli({ finesse }), { ...l.S, objets: [objet] }, (x, z) => ctx.terrain.hauteur(x, z) + 0.004, 1347 + l.i);
        return a.p.length ? a.p : a.plantes?.p || [];
      };
      const points = dessiner(1);
      if (!points.length) continue;
      const boite = new B().setFromArray(points);
      if (!dedans(boite)) continue;
      const cle = repere(objet[0], boite.getCenter(new V()));
      if (l.montre && (!menu || l.menus)) attendu.push(cle);
      for (const genre of ['decor', 'plante']) {
        const f = fixes.get([l.S.nom, l.x, l.z, menu, genre].join());
        if (!f) continue;
        const q = f.d.pres ? points : dessiner(2);
        if (retrouve(f.points, q)) { obtenu.push(cle); break; }
      }
    }
  }
  const ecart = (a, b) => { const reste = b.slice(); return a.filter(x => { const i = reste.indexOf(x); if (i < 0) return true; reste.splice(i, 1); return false; }); };
  const manque = ecart(attendu, obtenu), trop = ecart(obtenu, attendu);
  bilan.push({ v, attendu, obtenu, mesures });
  console.log(v.nom, v.reference ? '59°' : '60°', 'Three', attendu.length, 'Godot', obtenu.length, 'absents', manque, 'en plus', trop);
  for (const [titre, l] of [['Three', attendu], ['Godot', obtenu]]) {
    const compte = {};
    for (const s of l.sort()) { const n = s.split(' @')[0]; compte[n] = (compte[n] ?? 0) + 1; }
    console.log(titre, process.argv.includes('--positions') ? l.join('\n') : JSON.stringify(compte));
  }
  return manque.length + trop.length;
}
function retrouve(a, q) {
  if (!q?.length) return false;
  let trouve = 0;
  for (const part of [0, 0.37, 0.81]) {
    const j = 3 * Math.floor(part * q.length / 3);
    for (let i = 0; i < a.length; i += 3) {
      if (Math.abs(q[j] - a[i]) < 0.003 && Math.abs(q[j+1] - a[i+1]) < 0.003 && Math.abs(q[j+2] - a[i+2]) < 0.003) { trouve++; break; }
    }
  }
  return trouve >= 2;
}

const bilan = [];
let erreurs = 0;
for (const vue of vues) erreurs += comparer(vue);
if (process.argv.includes('--rapport') && !erreurs) rapport();
process.exit(erreurs ? 1 : 0);

function rapport() {
  const titres = { place: 'Place à 10 h, est', souk: 'Souk à 11 h, nord', ruelle: 'Ruelle à 9 h 20, est',
    soir: 'Place à 17 h, est', parasol: 'Sous le parasol à 10 h, est', sud: 'Souk à 11 h, sud' };
  const avant = { place: [938875, 274, 8.25], souk: [1027873, 200, 8.14], ruelle: [371765, 133, 5.36], soir: [933928, 272, 7.66] };
  const nombre = x => x.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  const point = p => '(' + p.map(nombre).join(' / ') + ')';
  const lignes = ['# Tunis à moins de 25 m de la caméra', '',
    'Relancer avec `node jeu/ville/outils/three/champ.mjs --rapport`. L’option `--positions` affiche également les axes des instances.',
    '', '## Place du marché', '',
    'Le héros est en (24 / 12 / −6), tourné vers +X. Le sud est +Z. Le lacet vaut +π/2 dans Three.js et −π/2 dans Godot. Les coordonnées du mobilier sont identiques.',
    '', 'Les 84 mailles de la place couvrent plusieurs vues et niveaux de détail. Les coordonnées suivantes sont données en (X / Z).', '',
    '- L’auvent rayé des dinandiers (37,3 / −15,6), ses tréteaux et les cuivres sont dans le champ à environ 19 m. Les tapis de l’îlot (38,6 / 22,2) sont à plus de 33 m.',
    '- Les trois étals de fruits viennent de vivant/objets_vifs/etals.js, après la construction de Tunis. Celui en (26,2 / 5,6) est hors cadre. Les deux autres en (47,6 / 9,4) et (48,4 / −8,2) sont au-delà de 25 m. Leur portée est de 45 m en qualité Belle. Les trois tables restent debout dans Godot.',
    '- Les tonneaux du conteur sont en (34,5 / 9,9), hors cadre, et en (41,7 / 9,5) et (42,35 / 9,85), au-delà de 25 m. Le parasol en (24 / 4) est à près de 10 m de l’œil. La vue complémentaire en (28 / 12 / 3) place la caméra dessous.',
    '- Le tapis de façade le plus proche construit par tapisPendu est en (−9,10 / 27,14), à 44,3 m derrière la caméra. Celui à l’est en (69,56 / 1,11) est à 49,4 m. Dans les 25 m, la place contient un tapis long et un rouleau.',
    '- À distance normale, les dinandiers passent au modèle simplifié à 25,21 m et sortent à 74,42 m. Le lot du conteur passe au modèle simplifié à 27,07 m et sort à 68,53 m. Ces portées ne masquent aucun des deux lots à la position demandée. Pour les séries, la transition entre les deux modèles couvre 16 à 20 m et le fondu final 38 à 44 m. La portée du lot tient compte de la dispersion des instances.',
    '- La caméra Three.js recule de 49 cm supplémentaires et réduit l’angle vertical de 1°. Sur la place, une caisse, une charrette, une ferraille et un tabouret sortent du relevé et un billot y entre. Le sol et les arbres relèvent de terre. Le contrôle a retrouvé l’olivier en (44 / −13) et le terrain à la cote 11 m, sous le pavage à 11,99 m.',
    '', '## Lumière', '',
    'Le complément de lumière diffuse s’applique aux faces à l’ombre de jour. Il s’éteint à 16 h. Le test \`node outils/godot.mjs script res://ville/outils/three/verifier_place.gd\` vérifie les quatre qualités et la traversée de la place à 17 h (33 points à l’ombre sur 43). À 11 h dans le souk, la densité de référence vaut 0,007 par mètre. En qualité Belle, le voile chaud complète la grille volumétrique de 55 m, dont la densité moyenne de départ est ramenée à 0,00385 par mètre pour limiter l’absorption. En qualité Légère, la projection solaire des ouvertures remplace la grille.', '',
    'Rebond rouge brut avant le complément local des ombres. Exposition cible estimée avec 192 rayons communs, les mêmes matériaux et masques de soleil, la carte Three.js recalculée à l’heure exacte et la carte interpolée du jeu. Le voile et le rendu final ne sont pas inclus.', '',
    '| Vue | Sonde XYZ | Rebond Three | Rebond Godot | Exposition Three | Exposition Godot |',
    '|---|---|---:|---:|---:|---:|'];
  const cas = bilan.filter(r => !r.v.reference);
  for (const { v, mesures } of cas) lignes.push('| ' + [titres[v.nom], point(v.sonde),
    ...mesures.map((x, i) => x.toFixed(i < 2 ? 4 : 3).replace('.', ','))].join(' | ') + ' |');
  lignes.push('', '## Coût estimé sans carte graphique', '',
    'Scène entière en qualité Belle, méthode de jeu/essais/poids.gd, en comptant les surfaces de la passe principale. Durée moyenne des scripts et de la physique sur deux secondes simulées après 3,5 s de stabilisation. La foule et la charge de la machine varient. Les planches de ville et de lumière occupent 224,4 Mio avant et après, mesurés dans les images chargées en mémoire centrale.', '',
    '| Vue | Triangles avant → après | Appels avant → après | Processeur en ms/image avant → après |',
    '|---|---:|---:|---:|');
  for (const { v } of cas) if (avant[v.nom]) {
    const apres = [...v.budget.total, v.ms];
    lignes.push('| ' + titres[v.nom] + ' | ' + avant[v.nom].map((x, i) => nombre(x) + ' → ' + nombre(apres[i])).join(' | ') + ' |');
  }
  lignes.push('', '## Inventaire par cadrage', '',
    'Les deux moteurs utilisent successivement la caméra Godot (60°) et celle de Three.js au repos (59°). Test des boîtes dans le champ et à moins de 25 m de l’œil, avant occultation. Le souk est testé dans les deux sens, le repère du projet regardant au nord et la boussole de la capture au sud.',
    '', 'Sont comptés les accessoires fixes, les séries, les étals, les lots de devanture, les échoppes et les principales toiles du bâti. Un lot de petits accessoires compte pour une entrée. Les personnages, traces et débris sont exclus. Les positions et axes X/Z des instances sont comparés. Pour les objets soudés, le contrôle recherche au moins deux sommets sur trois à 3 mm près dans les mailles actives. Les seuils de distance sont nominaux, hors hystérésis.');
  const type = s => s.split(' @')[0];
  for (const r of cas) {
    const t = bilan.find(b => b.v.nom === r.v.nom && b.v.reference);
    const listes = [r.attendu, r.obtenu, t.attendu, t.obtenu];
    const noms = [...new Set(listes.flat().map(type))].sort((a, b) => a.localeCompare(b, 'fr'));
    lignes.push('', '### ' + titres[r.v.nom], '', 'Héros ' + point(r.v.heros) + ', œil Godot ' + point(r.v.oeil) + ', œil Three.js ' + point(t.v.oeil) + '.', '',
      '| Élément | Three 60° | Godot 60° | Three 59° | Godot 59° |', '|---|---:|---:|---:|---:|');
    for (const nom of noms) lignes.push('| ' + nom.replaceAll('_', ' ') + ' | ' + listes.map(l => l.filter(s => type(s) === nom).length).join(' | ') + ' |');
    lignes.push('| **Total** | ' + listes.map(l => l.length).join(' | ') + ' |');
  }
  writeFileSync(new URL('../champs.md', import.meta.url), lignes.join('\n') + '\n');
}
