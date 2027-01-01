// Node 24. Sans argument, refabrique les données. --verifier ne touche à rien.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';

const url = p => new URL(p, import.meta.url);
const source = p => url('../../../src/' + p + '.js');
const lire = p => readFileSync(p, 'utf8');
const sortie = url('../donnees/');
const verifier = process.argv.includes('--verifier');
if (!verifier) mkdirSync(sortie, {recursive: true});

// Lever le drapeau de mise en pause
// en mémoire pour que secrets et muletier donnent leur version histoire.
registerHooks({
  load(nom, contexte, suite) {
    if (nom === source('monde/decors/bivouac_abandonne').href) {
      const t = lire(new URL(nom));
      return {format:'module',shortCircuit:true,source:
        "import { creerHasard } from '../../coeur/hasard.js';\n"+
        t.slice(t.indexOf('const PI2'),t.indexOf('export function creerBivouac'))+'\nexport {scenes};'};
    }
    if (nom === source("recit/objets").href) {
      const texte = lire(new URL(nom));
      const debut = texte.indexOf("let cuir"), fin = texte.indexOf("/** Le même, fermé");
      assert.ok(debut>0 && fin>debut);
      return {format:'module', shortCircuit:true, source:
        "import * as THREE from '../../vendor/three/three.module.js';\n"+texte.slice(debut,fin)};
    }
    // Les seules déclarations nécessaires, sans initialisation du rendu ni chargement de textures.
    if (nom === source('monde/tunis').href) return {format:'module', shortCircuit:true,
      source: 'export { ANCRES } from "./batiments/plan.js";'};
    if (nom === source('monde/lieux').href) {
      const bloc = lire(new URL(nom)).match(/const PI = Math.PI;[\s\S]*?export const ANCRES_LIEUX = \{[\s\S]*?\n\};/);
      return {format:'module', shortCircuit:true, source:bloc[0]};
    }
    if (nom === source('regions/region').href) return {format:'module', shortCircuit:true,
      source:lire(new URL(nom)).replace('const HISTOIRE = false', 'const HISTOIRE = true')};
    return suite(nom, contexte);
  }
});

const totaux = {};
let matin = 0, enquete = 0;
function paroles(objet, cle = '') {
  if (typeof objet === 'string') return ['texte','t','textes','attendre','attrape','tombe','encouragements','mensonge','souffle','relances'].includes(cle) ? [objet] : [];
  if (Array.isArray(objet)) return objet.flatMap(x => paroles(x,cle));
  if (!objet || typeof objet !== 'object') return [];
  return Object.entries(objet).flatMap(([k,x]) => paroles(x,cle==='rate' ? 'texte' : k));
}

function exporter(nom, donnees) {
  const fichier = new URL(nom+'.json', sortie);
  // Une entrée par ligne pour les listes de répliques.
  const contenu = nom.startsWith('mission') ? JSON.stringify(donnees,null,2)
    .replace(/\{\s+"qui": "[^"]+",\s+"texte": "(?:[^"\\]|\\.)*"(?:,\s+"geste": "[^"]+")?\s+\}/g,
      ligne=>JSON.stringify(JSON.parse(ligne))) : Array.isArray(donnees) ? '[\n'+donnees.map(x=>'  '+JSON.stringify(x)).join(',\n')+'\n]' :
    '{\n'+Object.entries(donnees).map(([k,v])=>'  '+JSON.stringify(k)+': '+JSON.stringify(v)).join(',\n')+'\n}';
  assert.ok(contenu.split('\n').length<600,nom);
  if (!verifier) writeFileSync(fichier, contenu+'\n');
  const relu = JSON.parse(lire(fichier));
  const phrases = v => nom==='preuves' ? Object.values(v) : paroles(v);
  const avant = phrases(donnees), apres = phrases(relu);
  assert.equal(avant.length, apres.length, nom);
  assert.deepEqual(avant, apres, nom);
  assert.deepEqual(relu, JSON.parse(JSON.stringify(donnees)), nom);
  if (avant.length) totaux[nom] = avant.length;
  if (nom==='mission2') {
    matin = paroles(relu.etapes.slice(0,6)).length;
    const [,indices,retour] = relu.etapes.slice(6,9);
    enquete = paroles(retour.dialogue).length;
    for (const p of indices.preuves) enquete += paroles(p.dialogue).length + (p.textes?.length || 0);
  }
}

for (const fichier of readdirSync(url('../../../src/recit/donnees/')).filter(x=>x.endsWith('.js'))) {
  const module = await import(source('recit/donnees/'+fichier.slice(0,-3)));
  for (const [k,v] of Object.entries(module)) {
    if (k === 'apparence') continue;
    if (k === 'PERSONNAGES') {
      exporter('personnages', Object.fromEntries(Object.entries(v).map(([id,p])=>[id,{...p,apparence:module.apparence(id)}])));
    } else exporter(k.toLowerCase(),v);
  }
}

// Les films contiennent leurs phrases dans des appels, sans module de données.
for (const nom of ['prologue','serment','arrivee','mule','tente']) {
  const texte = lire(source('recit/scenes/'+nom));
  const phrases = [...texte.matchAll(/k\.dire\([^,]+,\s*(?:'([^']+)'|null),\s*'([^']+)'/g)]
    .map(([,qui,texte])=>({qui:qui||'',texte}));
  assert.equal(phrases.length,texte.split('k.dire(').length-1);
  assert.ok(phrases.length);
  if (nom==='mule' || nom==='arrivee') {
    const dates = [...texte.matchAll(/k\.dire\((?:T\()?([\d.]+)\)?,\s*'[^']+',\s*'[^']+',\s*([\d.]+)/g)];
    assert.equal(dates.length,phrases.length);
    phrases.forEach((p,i)=>Object.assign(p,{seconde:Number(dates[i][1]),duree:Number(dates[i][2])}));
  }
  exporter(nom,phrases);
}

const {creerAncres} = await import(source('recit/ancres'));
const {ANCRES} = await import(source('monde/tunis'));
const {ANCRES_LIEUX} = await import(source('monde/lieux'));
const {LIEUX} = await import(source('coeur/relief'));
const repertoire = lire(source('recit/ancres')).split('const REPLI = {')[1].split('};')[0];
const noms = new Set([...repertoire.matchAll(/(\w+):\s*\{\s*x:/g)].map(m=>m[1]));
for (const table of [ANCRES, ANCRES_LIEUX]) for (const [nom,p] of Object.entries(table)) if (Number.isFinite(p.x)) noms.add(nom);
noms.add('lecon_place');
noms.add('rempart_rachid');
const a = await creerAncres({terrain:{LIEUX,hauteur:()=>0},collisions:{sol:()=>0,libre:()=>false}});
const parcours = a.parcours();
assert.ok(parcours.some(x=>x.saut),'Le parcours des toits manque');
const ancres = Object.fromEntries([...noms].map(n=>[n,a.ancre(n)]));
// Le relevé à vide employait le repli de la cour. Reprendre les places
// réellement réservées dans la salle par la journée Three.
const jour = await import(source('personnages/priere/journee'));
const {SALLE} = await import(source('monde/batiments/mosquee_plan'));
jour.placesDuJour();
const ecole = (await creerAncres({terrain:{LIEUX,hauteur:()=>0},collisions:{sol:()=>SALLE.sol,libre:()=>true}})).ecole();
assert.ok(ecole.salle);
const places = {lecon_place:ecole.place,maitre:ecole.maitre};
ecole.voisins.forEach((v,i)=>places[['younes','eleve1','eleve2','eleve3'][i]]=v);
exporter('ecole',{salle:SALLE,places});
const {babouche,livre} = await import(source('recit/objets'));
exporter('lecture',livre().children.flatMap(aile=>aile.children.map(o=>{
  const {width,height,depth}=o.geometry.parameters;
  return {angle:aile.rotation.z,centre:o.position.toArray(),taille:[width,height,depth],couleur:o.material.color.getHexString()};
})));
const arrondir = a=>Array.from(a,x=>+x.toFixed(5));
exporter('babouche',babouche().children.map(({geometry:g,material:m})=>({
  points:arrondir(g.attributes.position.array), normales:arrondir(g.attributes.normal.array),
  indices:g.index?Array.from(g.index.array):[], couleur:m.color.getHexString()
})));
const {scenes} = await import(source('monde/decors/bivouac_abandonne'));
const {foyers} = scenes(0,0);
assert.equal(foyers.length,60);
exporter('foyers',foyers.map(f=>[+f.x.toFixed(3),+f.z.toFixed(3),f.groupe]));
const descente = a.chemin(['maison_descente']);
for (const [prefixe,liste] of [['descente',descente],['toit',parcours]]) liste.forEach((p,i)=>ancres[prefixe+i]=p);
exporter('ancres',ancres);
exporter('chemins',{maison_descente:descente.map((_,i)=>'descente'+i),parcours:parcours.map((_,i)=>'toit'+i)});
console.log('Textes contrôlés, choix inclus',totaux,'Ancres',Object.keys(ancres).length);
console.log('Première mission',totaux.prologue + totaux.mission1 + totaux.serment);
const annonces = paroles(JSON.parse(lire(new URL('mission2.json',sortie))).etapes.find(e=>e.id==='m2_tambours').annonce);
console.log('De la rumeur à Damas',annonces.length + totaux.arrivee + totaux.mule + totaux.tente);
console.log('De la maison à Bab Jedid',matin + totaux.lecon);
console.log('Enquête et joute par mots, choix compris',enquete + totaux.duel + totaux.preuves);

