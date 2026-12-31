// Exporte les maillages de src/personnages vers le squelette animé de Godot, sans navigateur.
// node jeu/corps/outils/exporter_personnages_three.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { simplifier } from '../../../outils/simplifier.mjs';
import { degager } from './tombe.mjs';
import { membres } from './membres.mjs';
import { noms,profils as corpsDe,mannequin } from './mannequins.mjs';
import { tailler, reduireBase } from './coupe.mjs';
import { dessiner } from './traits.mjs';
import { habillerCorps } from './modelage.mjs';
import { sculpter } from './portrait.mjs';
import { mkdirSync } from 'node:fs';
mkdirSync(new URL('sortie/',import.meta.url),{recursive:true});

// --fin laisse le catalogue des rangs intact. Un argument supplémentaire filtre les noms.
const fin = process.argv[2] === '--fin';
const filtre = process.argv[3];
const selection = filtre === 'carrure' ? null : new RegExp(filtre || '');

const racine = fileURLToPath(new URL('../../../', import.meta.url)).replaceAll('\\', '/').replace(/\/$/, '');
registerHooks({ load(url, contexte, suivant) {
  if(url.endsWith('/personnages/corps/vetements.js')){
    // Les robes longues n'avaient que deux anneaux, à 70 et 160 mm.
    const repere='if (!detail) { an.splice(3, 1);';
    const ajout=`if(t.mannequin && cachee && !j.bottes && !nu){
      an.splice(-2,2,...[.245,.19,.15,.117,.092,.073,.046].map(y=>({
        c:[x,y,-.004],rx:y<.05?.024:.033,av:y<.05?.027:.038,
        os:y<.05?P:y<.08?[T,.4,P,.6]:T,coul:bas
      })));
    }
    `;
    const brut=readFileSync(fileURLToPath(url),'utf8');
    if(!brut.includes(repere))throw Error('Anneaux des chevilles introuvables');
    return {source:brut.replace(repere,ajout+repere),format:'module',shortCircuit:true};
  }
  if(url.endsWith('/personnages/corps/accessoires.js')){
    const source=readFileSync(fileURLToPath(url),'utf8')
      .replace("bandouliere(b, t, '#6b5533'", "if (!t.mannequin) bandouliere(b, t, '#6b5533'");
    return {source,format:'module',shortCircuit:true};
  }
  if (url.endsWith('/personnages/humain.js') || url.endsWith('/personnages/corps/etoffes_plis.js')) {
    const source = readFileSync(fileURLToPath(url),'utf8')
      .replace("piece('manche'); manches(", "piece('manche'); if (!t.mannequin) manches(")
      .replace('function relief(piece,', 'export function relief(piece,')
      .replace('function tirer(t)', 'export function tirer(t)');
    return {source,format:'module',shortCircuit:true};
  }
  // Le niveau 3 assemble yeux, mains et expressions. Lui donner les listes
  // entières de corps.bin, sans la subdivision de cinéma du niveau 4.
  if (fin && url.endsWith('/personnages/corps/donnees.js')) {
    const source = readFileSync(fileURLToPath(url), 'utf8').replace('4 - detail;', 'detail === 3 ? 0 : 4 - detail;');
    return { source, format: 'module', shortCircuit: true };
  }
  // Adapter uniquement la construction en mémoire des modèles détaillés.
  if (fin && url.endsWith('/personnages/corps/pieces.js')) {
    const piece = readFileSync(fileURLToPath(url), 'utf8');
    const ancre = /if \(q\.bavette\) for .*b\.meche\(.*$/m;
    if (!ancre.test(piece)) throw Error('Coupe du tablier inconnue');
    const module = new URL('modelage.mjs', import.meta.url).href;
    const source = `import { bretelles } from '${module}';\n` +
      piece.replace(ancre, 'if (q.bavette) bretelles(b, t, section, lien, e);');
    return { source, format: 'module', shortCircuit: true };
  }
  if (fin && url.endsWith('/personnages/corps/tete.js')) {
    // Conserver le crâne et son prolongement sous le col. Les ouvertures
    // et leurs bords seront retaillés ensemble dans le patron commun.
    const source=readFileSync(fileURLToPath(url),'utf8')
      .replace(/  if \(finesse > 1\) \{ const d = bouche.*$/m,'')
      .replace(/  if \(finesse < 4\) q.yeux.forEach.*$/m,'');
    return {source,format:'module',shortCircuit:true};
  }
  if (fin && url.endsWith('/personnages/corps/turban.js')) {
    // Prolonger la calotte sous le premier tour pour fermer les jours
    // laissés par la pente de la bande. Affiner les plis transversaux.
    const source = readFileSync(fileURLToPath(url), 'utf8')
      .replace('0.02 + 0.98 * (i / mc)', '-0.068 + 1.068 * (i / mc)')
      .replace('0.001 + 0.007 * v', '0.0028 + 0.0052 * v')
      .replaceAll('(j / n) * TAU', 'Math.PI + (j / n) * TAU')
      .replace('(j / nc) * TAU', 'Math.PI + (j / nc) * TAU')
      .replace('b.fin ? 34 : 26', '38').replaceAll('b.fin ? 5 : 4', '6');
    return { source, format: 'module', shortCircuit: true };
  }
  return suivant(url, contexte);
}, resolve(nom, contexte, suivant) {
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
const { RIDES, reliefsPrets } = await import(pathToFileURL(racine + '/src/personnages/corps/reliefs.js').href);
const { composer } = await import(pathToFileURL(racine + '/src/personnages/corps/tenues.js').href);
const { teinte } = await import(pathToFileURL(racine + '/src/personnages/corps/batisseur.js').href);
const { PLAN } = await import(pathToFileURL(racine + '/src/personnages/corps/squelette.js').href);
const { tirer, relief } = await import(pathToFileURL(racine + '/src/personnages/corps/etoffes_plis.js').href);
const { etoffeDe, PIECE, etoffesPretes, uniformesEtoffes } = await import(pathToFileURL(racine + '/src/personnages/corps/etoffes.js').href);
await etoffesPretes;
if (fin) {
  await reliefsPrets;
  if (!filtre) writeFileSync(new URL('sortie/sillons.bin', import.meta.url), RIDES.image.data.subarray(0, 3 * 4194304));
} else if (!filtre) writeFileSync(fileURLToPath(new URL('sortie/tissages.bin', import.meta.url)), uniformesEtoffes.tissages.value.image.data);
const { OS } = await import('./squelette.mjs');
const { GENS } = await import('./gens.mjs');
const os = new Map(OS.map(([nom], i) => [nom, i]));
const rabattre = (nom) => {
  if (os.has(nom)) return nom;
  if (/^(pouce|index|majeur|annulaire|auriculaire)[GD]$/.test(nom)) return nom.slice(0, -1) + '1' + nom.at(-1);
  if (/^(m|o)\d+$/.test(nom)) return 'bassin';
  if (/^manche/.test(nom)) return nom.replace('manche', 'avantBras');
  if (/^(barbe|pan|portee)$/.test(nom)) return 'tete';
  if (nom === 'charge') return 'torse';
  if (nom === 'outil') return 'mainD';
  if (nom === 'pendant') return 'auriculaire1G';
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

// Garder les coupes du marché, sans les armes cousues au costume du garde
// et du nomade. Un outil de travail ne se porte pas en promenade.
const coiffes = {
  marchand: ['turban', 'calotte', 'turban', 'chechia'],
  boulanger: ['foulard', 'chechia', 'calotte', 'turban'],
  forgeron: ['calotte', 'foulard', 'chechia', 'foulard'],
  porteur: ['chechia', 'turban', 'foulard', 'calotte'],
  paysan: ['cheche', 'foulard', 'cheche', 'turban'],
  ancien: ['turban', 'turban', 'calotte', 'turban'],
  lettre: ['turban', 'calotte', 'turban', 'calotte'],
  apprenti: [null, 'foulard', 'calotte', null],
  garcon: ['calotte', null, null, 'chechia'],
};
// Les portraits de réserve publiés précèdent les portraits fins.
// Conserver aussi leurs pivots oculaires et le correctif d'enfance.
const jeunes=['jeune_rachid','jeune_ibn','homme1','homme4'];
const visagesReserve={
  ancien:['homme3','savant','vieux_rachid','tamerlan'],
  lettre:['savant','homme3','homme1','vieux_rachid'],
  apprenti:jeunes,garcon:jeunes,
  fillette:['femme1','femme2','femme3','femme1:60,femme3:40'],
};
const laines = ['#b2a288', '#917449', '#914034', '#476575', '#827e59', '#ccbb98', '#795146'];
function habiller(t, nom, variante, habit) {
  t.objets = t.objets.filter(([objet]) => objet !== 'lance' && objet !== 'sabre');
  t.garde = false;
  const type = coiffes[nom]?.[variante];
  if (!type) return;
  const rang = (Object.keys(coiffes).indexOf(nom) + 3 * variante + (habit === 'tablier' ? 2 : 0)) % laines.length;
  t.coiffe = { type, couleur: laines[rang], accent: t.robe.parement ?? '#765536',
    volume: [1.12, 0.94, 1.21, 1.03][variante], pan: variante === 0 || variante === 3,
    longueur: 0.19 + 0.036 * variante, penche: [0.018, (variante - 1.5) * 0.047] };
  if (t.cheveux === 'boucles') t.cheveux = 'courts';
}

for (const [sortie, nom, tenue, habit, graine, detail] of choix) {
  const mesure = noms.includes(sortie);
  if (selection ? !selection.test(sortie) : !mesure) continue;
  const options = { tenue, graine };
  if (fin && GENS[nom]) {
    const { m, ans, taille } = GENS[nom];
    options.corps = { ans, poids: GENS[nom].poidsVisage, muscle: GENS[nom].muscleVisage };
    options.taille = taille;
  }
  if (nom === 'garcon') options.taille = 1.36;
  if (nom === 'fillette') options.taille = 1.31;
  const personnage = composer(options), variante = sortie === 'heros' ? 0 : Number(sortie.at(-1));
  if (habit === 'tablier') personnage.tablier = { couleur: '#684d36', cuir: nom === 'forgeron' || nom === 'porteur', bas: 0.53, bavette: true };
  if (habit === 'burnous' && !personnage.burnous) personnage.burnous = { couleur: '#343a44', bord: '#6b5533', bas: 0.29, ouverture: 0.62, capuche: 'basse' };
  if (habit === 'ample' || habit === 'robe') personnage.robe.ampleur = 1.12;
  if (habit === 'ceinte2') personnage.robe.couleur = '#857860';
  if (habit === 'haik' && personnage.coiffe?.type === 'voile') Object.assign(personnage.coiffe, { style: 'long', bas: 0.5 });
  if (habit === 'foulard' && personnage.coiffe?.type === 'voile') Object.assign(personnage.coiffe, { style: 'court', bas: 1.2 });
  if (detail === 1) habiller(personnage, nom, variante, habit);
  if (fin) dessiner(personnage, GENS[nom], nom, variante, habit, graine);
  if(!fin&&visagesReserve[nom]){
    const forme=visagesReserve[nom][variante],enfant=personnage.visage.forme.split('/').find(s=>s.startsWith('enfant:'));
    personnage.visage.forme=forme+(enfant?(forme.includes(':')?'/':':100/')+enfant:'');
  }
  if (mesure) personnage.mannequin = nom;
  personnage.sortie=sortie;
  const peau = teinte(personnage.peau);
  const g = modeler(personnage, fin ? 2 : detail), a = g.attributes, n = a.position.count;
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
    if (fin && (!mesure||y<.9121) && matieres[i] === 16 && Math.abs(x) > 0.091 && y < 1.08 && y > 0.6) {
      p[3 * i + 1] -= 0.023 * saturer((1.08-y)/0.196);
    }
    // Même pigment que le visage sur les membres. Atténuer l'ombre peinte
    // entre les doigts, déjà ombragés en jeu, sans effacer ongles et plis.
    if (!fin && matieres[i] === 16 && y < 1.48) {
      for (let k = 0; k < 3; k++) {
        const j = 3 * i + k;
        couleurs[j] = peau[k] * 0.42 + 0.58 * Math.max(peau[k] * 0.53, couleurs[j]);
      }
    }
    // Les sillons ont déjà une ombre géométrique : adoucir les rayures
    // peintes des enroulements, en particulier sur les turbans clairs.
    if (detail === 1 && (h & 15) === PIECE.coiffe && y > 1.65 && ['turban', 'cheche'].includes(personnage.coiffe?.type)) {
      const base = teinte(personnage.coiffe.couleur);
      for (let k = 0; k < 3; k++) couleurs[3 * i + k] = 0.65 * couleurs[3 * i + k] + 0.35 * base[k];
    }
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
  const tete = lireTete(personnage.visage.forme, fin || detail === 2 ? 3 : 1);
  const yeux = tete.yeux.map(({ c: [x, y, z] }) => [-x, y, -z]);
  const debutTete = matieres.findIndex((m, i) => (m === 16 || m === 18 || Math.abs(m - 5.4) < 0.001)
    && couture[i * 3] === 0 && p[3 * i + 1] > 1.42 && Math.abs(p[3 * i]) < 0.12);
  const clin = new Float32Array(3 * n);
  const lisere=Uint8Array.from({length:n},(_,i)=>g.userData.habits[i]&16?1:0);
  const corps={ancre:new Uint8Array(n),lisere,p,no,couleurs,osJeu,poids,matieres,repos,couture,clin};
  let facesCoupe = mesure ? tailler(corps,index,personnage,{teinte,etoffeDe,relief,tirer,fin}) : index;
  if(mesure){
    corps.index=facesCoupe;
    membres(corps,personnage,corpsDe[nom],process.env.MH_DATA,true);
    facesCoupe=corps.index;
    delete corps.index;
  }
  if (fin) {
    habillerCorps(corps,facesCoupe,corps.matieres.length,personnage,graine);
    const d=sculpter(corps,facesCoupe,debutTete,tete,personnage,teinte,os.get('tete'),yeux);
    for(const [cle,valeurs] of Object.entries(d))
      if(!valeurs.every(Number.isFinite)) throw Error(sortie+' : '+cle+' '+valeurs.findIndex(v=>!Number.isFinite(v))+' '+d.matieres.length);
    ecrire(d,'fin',sortie,tenue,personnage,habit,yeux,d.matieres.length);
    console.log(sortie,...[d.index,d.lod0,d.lod1,d.lod2,d.lod3,d.lod4].map(l=>l.length/3));
    continue;
  }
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
  if (mesure) {
    corps.clin.set(clin);
    const d = reduireBase(corps,facesCoupe,sortie);
    ecrire(d,'three',sortie,tenue,personnage,habit,yeux,d.matieres.length);
    console.log(sortie,...[d.index,d.lod0,d.lod1].filter(Boolean).map(a=>a.length/3));
    continue;
  }
  // Deux listes d'indices, sans deuxième surface ni copie des sommets animés.
  // Le bas des pans et les poignets doivent encore se lire en mouvement.
  const faces = Array.from({ length: index.length / 3 }, (_, i) => Array.from(index.subarray(3 * i, 3 * i + 3)));
  const niveaux = detail === 1 ? simplifier(faces, [p], [1450, 750], i =>
    matieres[i] === 19 ? 0.01 : p[3 * i + 1] < 0.22 || couture[3 * i] === 2 ? 2 : 1) : [];
  const lods = Object.fromEntries(niveaux.map((l, i) => ['lod' + i, Int32Array.from(l.flat())]));
  ecrire({ p, no, couleurs, osJeu, poids, matieres, index, repos, couture, clin, ...lods }, 'three', sortie, tenue, personnage, habit, yeux, n);
  console.log(sortie, n, 'sommets,', index.length / 3, 'triangles');
}

function ecrire(champs, prefixe, sortie, tenue, personnage, habit, yeux, n) {
  if(personnage.mannequin)n=membres(champs,personnage,corpsDe[personnage.mannequin],process.env.MH_DATA,'cou');
  if(personnage.mannequin)degager(champs,personnage.mannequin);
  delete champs.ancre;
  const donnees = {}, blocs = []; let debut = 0;
  const index = champs.index;
  for (const [cle, tableau] of Object.entries(champs)) {
    const b = Buffer.from(tableau.buffer, tableau.byteOffset, tableau.byteLength);
    donnees[cle] = [debut, b.length]; blocs.push(b); debut += b.length;
  }
  const coiffe = personnage.coiffe?.type === 'voile' ? habit : personnage.coiffe?.type ?? 'cheveux';
  const entete = Buffer.from(JSON.stringify({ nom: sortie, tenue, coiffe, yeux, mannequin:personnage.mannequin, axe:personnage.mannequin?mannequin(personnage.mannequin).repos[34*3]:undefined,
    bras:personnage.mannequin?[33,34,36].map(i=>mannequin(personnage.mannequin).repos[i*3]-.176):undefined, sommets: n, triangles: index.length / 3, donnees }));
  const longueur = Math.ceil(entete.length / 4) * 4, h = Buffer.alloc(4 + longueur, 32);
  h.writeUInt32LE(longueur, 0); entete.copy(h, 4);
  writeFileSync(fileURLToPath(new URL(`sortie/${prefixe}_${sortie}.bin`, import.meta.url)), Buffer.concat([h, ...blocs]));
}
