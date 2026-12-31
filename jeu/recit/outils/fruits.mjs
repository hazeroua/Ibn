// Rejouer l'étal Three hors ligne. La ville a soudé les fruits avec les étagères.
// On conserve repères, tailles, rotations et couleurs au millimètre près.
import { readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
registerHooks({
  resolve(nom, contexte, suivant) {
    if (nom === 'three') return { url:new URL('../../../vendor/three/three.module.js',import.meta.url).href,shortCircuit:true };
    return suivant(nom,contexte);
  },
  load(url, contexte, suivant) {
    // Aucun chargement de textures, catalogues ni scans pour ces deux formes procédurales.
    for (const [fin,source] of Object.entries({
      '/batiments/outils.js':'export const C={}, de=0, ton=c=>c;',
      '/batiments/elements.js':'export function panier(){}',
      '/coeur/matieres.js':'export const MATIERES={cuir:0};',
      '/decors/scans.js':'export const SCANS={};',
      '/decors/matiere.js':'export const matiereDecor=null;',
      '/decors/catalogue.js':'export const OBJETS={};',
      '/decors/objets_etoffe.js':'export const LAINES=[];'
    })) if(url.endsWith(fin)) return {source,format:'module',shortCircuit:true};
    if (url.endsWith('/batiments/souk.js')) {
      const source = readFileSync(new URL(url),'utf8')+'\nexport { MARCHANDISES };';
      return { source,format:'module',shortCircuit:true };
    }
    return suivant(url,contexte);
  }
});
const { MARCHANDISES } = await import('../../../src/monde/batiments/souk.js');
const { melons } = await import('../../../src/monde/decors/objets_rue.js');
const { Etabli } = await import('../../../src/monde/decors/etabli.js');
const figues = [], pile = [];
const etal = {
  pose(x,y,z,ry=0,rx=0,rz=0){ pile.push([x,y,z,ry,rx,rz]); },
  fin(){ pile.pop(); },
  d:{
    boite(){}, poutre(){}, lointain(){},
    seul(tracer){
      if(pile.length !== 2) return;
      tracer({tour(x,y,z,profil,n,c){
        if (n===8 && profil.length===6) figues.push([...pile.flat(),profil[2][0],c]);
      }});
    }
  }
};
MARCHANDISES.figues(etal);
if(figues.length!==224) throw Error('Vérifier le nombre de figues');
const a = new Etabli({finesse:0,graine:17});
melons(a,{n:3,k:.21});
const arrondir = liste => liste.map(x=>+x.toFixed(6));
const lignes = figues.map(f=>JSON.stringify(arrondir(f)));
const fruits = '{"figues":[\n'+lignes.join(',\n')+'\n],\n"melons":'+JSON.stringify({
  sommets:arrondir(a.p),normales:arrondir(a.n),couleurs:arrondir(a.c),indices:a.i
})+'}\n';
writeFileSync(new URL('../donnees/fruits.json',import.meta.url),fruits);
console.log(figues.length,'figues et',a.i.length/3,'triangles de melons');
