// Exporte les maillages de src/personnages vers le squelette animé de Godot, sans navigateur.
// node jeu/corps/outils/exporter_personnages_three.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { simplifier } from '../../../outils/simplifier.mjs';

const racine = fileURLToPath(new URL('../../../', import.meta.url)).replaceAll('\\', '/').replace(/\/$/, '');
registerHooks({ resolve(nom, contexte, suivant) {
  if (nom === 'three') return { url: pathToFileURL(racine + '/vendor/three/three.module.js').href, format: 'module', shortCircuit: true };
  if (nom.startsWith('three/addons/')) return { url: pathToFileURL(racine + '/vendor/three/addons/' + nom.slice(13)).href, format: 'module', shortCircuit: true };
  const resultat = suivant(nom, contexte);
  return resultat.url.startsWith(pathToFileURL(racine).href) && resultat.url.endsWith('.js') ? { ...resultat, format: 'module' } : resultat;
} });
globalThis.fetch = async (adresse) => {
  const chemin = fileURLToPath(adresse);
  return new Response(readFileSync(chemin));
};
const contexte = new Proxy(function () {}, { get: (cible, cle) => cle === 'getImageData' || cle === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * (w || x || 1) * (h || y || 1)), width: w || x, height: h || y }) : contexte, apply: () => contexte, set: () => true });
const toile = () => ({ width: 1, height: 1, style: {}, getContext: () => contexte, addEventListener() {}, setAttribute() {} });
globalThis.document = { createElement: toile, createElementNS: toile, body: toile(), fonts: { ready: Promise.resolve() } };
globalThis.window = globalThis;
globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });
globalThis.OffscreenCanvas = class { constructor(w, h) { Object.assign(this, toile(), { width: w, height: h }); } };
const { modeler } = await import(pathToFileURL(racine + '/src/personnages/humain.js').href);
const { lireTete, EXPRESSIONS } = await import(pathToFileURL(racine + '/src/personnages/corps/donnees.js').href);
const { composer } = await import(pathToFileURL(racine + '/src/personnages/corps/tenues.js').href);
const { PLAN } = await import(pathToFileURL(racine + '/src/personnages/corps/squelette.js').href);
const { PIECE, etoffesPretes, uniformesEtoffes } = await import(pathToFileURL(racine + '/src/personnages/corps/etoffes.js').href);
await etoffesPretes;
writeFileSync(fileURLToPath(new URL('sortie/tissages.bin', import.meta.url)), uniformesEtoffes.tissages.value.image.data);
const { OS } = await import('./squelette.mjs');
const { GENS } = await import('./gens.mjs');
const os = new Map(OS.map(([nom], i) => [nom, i]));
const rabattre = (nom) => {
  if (os.has(nom)) return nom;
  if (/^(pouce|index|majeur|annulaire|auriculaire)[GD]$/.test(nom)) return nom.slice(0, -1) + '1' + nom.at(-1);
  if (/^(m|o)\d+$/.test(nom)) return 'bassin';
  if (/^manche/.test(nom)) return nom.replace('manche', 'avantBras');
  if (/^deltoide/.test(nom)) return nom.replace('deltoide', 'bras');
  if (/^coude/.test(nom)) return nom.replace('coude', 'avantBras');
  if (/^(barbe|pan|portee)$/.test(nom)) return 'tete';
  if (nom === 'charge') return 'torse';
  if (nom === 'outil') return 'mainD';
  if (nom === 'pendant') return 'auriculaireG';
  return 'torse';
};
const correspondance = PLAN.map(([nom]) => os.get(rabattre(nom)));
const profils = [
  ['heros', 'etudiant', 1332, 2], ['marchand', 'marchand', 3, 1],
  ['porteur', 'porteur', 8, 1], ['boulanger', 'marchand', 19, 1],
  ['paysan', 'nomade', 23, 1], ['forgeron', 'garde', 29, 1],
  ['ancien', 'abd_salam', 31, 1], ['lettre', 'savant', 37, 1],
  ['apprenti', 'gamin', 41, 1], ['tisseuse', 'femme', 43, 1],
  ['mere', 'femme', 47, 1], ['porteuse', 'femme', 53, 1],
  ['garcon', 'gamin', 59, 1], ['fillette', 'femme', 61, 1],
];
const choix = profils.flatMap(([nom, tenue, graine, detail]) => nom === 'heros' ? [[nom, nom, tenue, '', graine, detail]] : GENS[nom].tenues.flatMap(({ nom: habit }) => Array.from({ length: 4 }, (_, variante) => [`${nom}_${habit}_${variante}`, nom, tenue, habit, graine + variante * 101, detail])));

for (const [sortie, nom, tenue, habit, graine, detail] of choix) {
  const options = { tenue, graine };
  if (nom === 'garcon') options.taille = 1.36;
  if (nom === 'fillette') options.taille = 1.31;
  const personnage = composer(options), variante = sortie === 'heros' ? 0 : Number(sortie.at(-1));
  // Les rôles récurrents gardent leur habit de référence, avec des visages réellement distincts.
  const visages = {
    ancien: ['homme3', 'savant', 'vieux_rachid', 'tamerlan'],
    lettre: ['savant', 'homme3', 'homme1', 'vieux_rachid'],
    apprenti: ['jeune_rachid', 'jeune_ibn', 'homme1', 'homme4'],
    garcon: ['jeune_rachid', 'jeune_ibn', 'homme1', 'homme4'],
    fillette: ['femme1', 'femme2', 'femme3', 'femme1:60,femme3:40/nez:2'],
  };
  if (visages[nom]) {
    const enfant = personnage.visage.forme.match(/enfant:[^,]*/)?.[0];
    personnage.visage.forme = visages[nom][variante];
    if (enfant) personnage.visage.forme += (personnage.visage.forme.includes('/') ? ',' : ':100/') + enfant;
  }
  if (habit === 'tablier') personnage.tablier = { couleur: '#684d36', cuir: nom === 'forgeron' || nom === 'porteur', bas: 0.53, bavette: true };
  if (habit === 'burnous' && !personnage.burnous) personnage.burnous = { couleur: '#343a44', bord: '#6b5533', bas: 0.29, ouverture: 0.62, capuche: 'basse' };
  if (habit === 'ample' || habit === 'robe') personnage.robe.ampleur = 1.12;
  if (habit === 'ceinte2') personnage.robe.couleur = '#857860';
  if (habit === 'haik' && personnage.coiffe?.type === 'voile') Object.assign(personnage.coiffe, { style: 'long', bas: 0.5 });
  if (habit === 'foulard' && personnage.coiffe?.type === 'voile') Object.assign(personnage.coiffe, { style: 'court', bas: 1.2 });
  const g = modeler(personnage, detail), a = g.attributes, n = a.position.count;
  const p = Float32Array.from(a.position.array), no = Float32Array.from(a.normal.array);
  const couleurs = Float32Array.from(a.color.array), osJeu = new Int32Array(n * 4);
  const poids = Float32Array.from(a.skinWeight.array), matieres = Float32Array.from(a.aMat.array);
  // La seconde liste de triangles de Three est son substitut pour les ombres.
  // Superposée à la première, elle perçait de taches les plis du burnous.
  const index = Int32Array.from(g.index.array.subarray(0, g.userData.visibles ?? g.index.count));
  const repos = new Float32Array(4 * n), couture = new Float32Array(3 * n);
  const pan = PLAN.findIndex(([nom]) => nom === 'pan');
  const saturer = x => Math.min(1, Math.max(0, x));
  for (let i = 0; i < n; i++) {
    p[3 * i] *= -1; p[3 * i + 2] *= -1;
    no[3 * i] *= -1; no[3 * i + 2] *= -1;
    for (let k = 0; k < 4; k++) osJeu[4 * i + k] = correspondance[a.skinIndex.array[4 * i + k]] ?? 0;
    // Garder les coutures et les vraies pièces, indépendamment de leur teinture.
    const h = g.userData.habits[i], f = a.aTissu.array;
    const x = p[3 * i], y = p[3 * i + 1], z = p[3 * i + 2];
    // Three classe le tablier parmi les accessoires. Son pan sous la ceinture
    // porte pourtant les poids de la jupe et doit accompagner les cuisses.
    const tablier = personnage.tablier && !h && y < 1.1 && z < -0.035 &&
      (matieres[i] === 5 || matieres[i] === 6) && (osJeu[4 * i] === os.get('bassin') || osJeu[4 * i] === os.get('ventre'));
    const piece = tablier ? 10 : h & 15;
    let libre = Math.abs(f[4 * i + 1]), bord = h & 16 ? 0.35 : 0;
    if (piece === PIECE.coiffe) {
      libre = 0;
      for (let k = 0; k < 4; k++) if (a.skinIndex.array[4 * i + k] === pan) libre += poids[4 * i + k];
      bord = Math.max(bord, saturer((libre - 0.92) * 14));
    }
    if (piece === PIECE.burnous || piece === PIECE.robe) {
      const bas = piece === PIECE.robe ? personnage.robe.bas ?? 0.13 : personnage.burnous.bas ?? 0.26;
      bord = Math.max(bord, saturer(1 - Math.abs(y - bas) / 0.035));
      // La poche de la capuche est cousue au torse, libre sous la nuque.
      if (piece === PIECE.burnous && y > 1.15 && z > 0.09 && Math.floor(a.aRide.array[4 * i + 2]) === 4 &&
          osJeu[4 * i] === os.get('torse') && poids[4 * i] > 0.999)
        libre = -saturer((1.44 - y) / 0.26);
    }
    if (piece === PIECE.manche) bord = Math.max(bord, saturer((0.955 - y) * 18));
    repos.set([x, y, z, libre], 4 * i);
    const u = tablier || piece === PIECE.voile || piece === PIECE.ceinture || piece === PIECE.jambes
      ? x + 0.72 * z : f[4 * i + 2];
    couture.set([piece, u, (tablier ? 6 : f[4 * i] & 15) + 0.5 * bord], 3 * i);
  }
  for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
  // La tête est le premier bloc brut de Batisseur. Ses niveaux sont des préfixes
  // du même visage, y compris au niveau 1 où Three n'exporte pas les expressions.
  const tete = lireTete(personnage.visage.forme, detail === 2 ? 3 : 1);
  const yeux = tete.yeux.map(({ c: [x, y, z] }) => [-x, y, -z]);
  const debutTete = matieres.findIndex((m, i) => (m === 16 || m === 18 || Math.abs(m - 5.4) < 0.001)
    && couture[i * 3] === 0 && p[3 * i + 1] > 1.42 && Math.abs(p[3 * i]) < 0.12);
  const clin = new Float32Array(3 * n);
  const { rangs, d } = EXPRESSIONS.cligner;
  let mobiles = 0;
  rangs.forEach((v, j) => {
    if (v >= tete.nb) return;
    const k = 3 * (debutTete + v);
    if (Math.abs(p[k + 1] - tete.p[3 * v + 1]) > 0.001) throw Error('Rang de paupière incorrect ' + sortie);
    const facteur = tete.echelle;
    clin[k] = -d[3 * j] * facteur;
    clin[k + 1] = d[3 * j + 1] * facteur;
    clin[k + 2] = -d[3 * j + 2] * facteur;
    if (Math.abs(clin[k + 1]) > 0.002) mobiles++;
  });
  if (!mobiles) throw Error('Paupières immobiles ' + sortie);
  // Deux listes d'indices, sans deuxième surface ni copie des sommets animés.
  // Le bas des pans et les poignets doivent encore se lire en mouvement.
  const faces = Array.from({ length: index.length / 3 }, (_, i) => Array.from(index.subarray(3 * i, 3 * i + 3)));
  const niveaux = detail === 1 ? simplifier(faces, [p], [1450, 750], i =>
    matieres[i] === 19 ? 0.01 : p[3 * i + 1] < 0.22 || couture[3 * i] === 2 ? 2 : 1) : [];
  const lods = Object.fromEntries(niveaux.map((l, i) => ['lod' + i, Int32Array.from(l.flat())]));
  const donnees = {}, blocs = []; let debut = 0;
  for (const [cle, tableau] of Object.entries({ p, no, couleurs, osJeu, poids, matieres, index, repos, couture, clin, ...lods })) {
    const b = Buffer.from(tableau.buffer, tableau.byteOffset, tableau.byteLength);
    donnees[cle] = [debut, b.length]; blocs.push(b); debut += b.length;
  }
  const entete = Buffer.from(JSON.stringify({ nom: sortie, tenue, yeux, sommets: n, triangles: index.length / 3, donnees }));
  const longueur = Math.ceil(entete.length / 4) * 4, h = Buffer.alloc(4 + longueur, 32);
  h.writeUInt32LE(longueur, 0); entete.copy(h, 4);
  writeFileSync(fileURLToPath(new URL(`sortie/three_${sortie}.bin`, import.meta.url)), Buffer.concat([h, ...blocs]));
  console.log(sortie, n, 'sommets,', index.length / 3, 'triangles');
}
