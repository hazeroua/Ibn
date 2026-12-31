// Une seule définition pour le tirage logiciel et la carte graphique.
// Le patron n'utilise que des scalaires et des opérations sur Vector3.
import {readFileSync,writeFileSync} from 'node:fs';
const entree=new URL('patron_plie.gd',import.meta.url);
const sortie=new URL('../patron_plie.gdshaderinc',import.meta.url);
const type=t=>t==='Vector3'?'vec3':t;
let profondeur=0;
const texte=['// Produit par outils/coudre_pose.mjs depuis outils/patron_plie.gd.'];
for(let ligne of readFileSync(entree,'utf8').replaceAll('\r','').split('\n')){
  const n=ligne.length-ligne.trimStart().length;
  ligne=ligne.trim();
  if(!ligne||ligne.startsWith('extends')||ligne.startsWith('##'))continue;
  while(profondeur>n)texte.push('\t'.repeat(--profondeur)+'}');
  const f=ligne.match(/^static func (\w+)\((.+)\) -> (\w+):$/);
  if(f){
    const args=f[2].split(', ').map(a=>{let [k,t]=a.split(': ');return type(t)+' '+k});
    texte.push('',type(f[3])+' '+f[1]+'('+args.join(', ')+') {');profondeur++;continue;
  }
  if(ligne.startsWith('#'))ligne='//'+ligne.slice(1);
  else if(ligne.startsWith('if ')){ligne='if ('+ligne.slice(3,-1)+') {';profondeur++}
  else if(ligne==='else:'){ligne='else {';profondeur++}
  else ligne=ligne.replace(/^var (\w+) := /,/^var (tgenou|tcheville|tposition|tcoord|tbut|tancien|tv|tcentre|tlat|trad|tpente|tdevant|tderriere) :=/.test(ligne)||ligne.includes('Vector3(')||ligne.includes('pg+(')||ligne.includes('pt+(')||ligne.includes('.cross(')||ligne.includes('.normalized()')?'vec3 $1 = ':'float $1 = ')+';';
  texte.push('\t'.repeat(n)+ligne.replaceAll('Vector3(','vec3(').replaceAll(' or ',' || ').replaceAll('lerpf(','mix(').replaceAll('signf(','sign(').replaceAll(' and ',' && ').replace(/(vec3\([^)]+\)|plat|tlat)\.cross\((\w+)\)/g,'cross($1,$2)').replaceAll('tpente.dot(tpente)','dot(tpente,tpente)').replaceAll('tpente.normalized()','normalize(tpente)').replace(/return (.+)\.normalized\(\);/g,'return normalize($1);').replace(/= (.+)\.normalized\(\);/g,'= normalize($1);').replace(/(max|min|abs|clamp)f\(/g,'$1('));
}
while(profondeur>0)texte.push('\t'.repeat(--profondeur)+'}');
writeFileSync(sortie,texte.join('\n')+'\n');
