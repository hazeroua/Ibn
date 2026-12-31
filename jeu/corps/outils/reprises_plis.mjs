// Après controle_plis.tscn --couper, assembler les seules paires
// (face, sommet réintroduit) utiles. Aucune position ni animation copiée.
import { readFileSync, writeFileSync } from 'node:fs';
const fichier = nom => new URL(nom,import.meta.url);
const reprises = new Map();
const lignes = readFileSync(fichier('sortie/reprises-1.txt'),'utf8').trim().split(/\r?\n/);
for (const ligne of lignes) {
  const [,nom,cle,suite] = ligne.match(/^(\w+) (\d+) (\[.*\])$/);
  const niveaux = reprises.get(nom) ?? new Map();
  const indices = JSON.parse(suite);
  if (indices.length%2 || niveaux.has(cle)) throw Error(ligne);
  niveaux.set(cle,indices);
  reprises.set(nom,niveaux);
}
// Certaines décimations ont gardé le gland du cordon mais perdu
// le fil jusqu'à la main, ou le pan de ceinture sans sa boucle.
function lire(nom) {
  const b=readFileSync(fichier('sortie/fin_'+nom+'.bin'));
  const debut=4+b.readUInt32LE(0),table=JSON.parse(b.subarray(4,debut)).donnees;
  const d={};
  for (const k of ['index','lod0','lod1','lod2','lod3','lod4','matieres','p','couture','osJeu']) {
    const [i,m]=table[k];
    const Type=['p','matieres','couture'].includes(k)?Float32Array:Int32Array;
    d[k]=new Type(Uint8Array.from(b.subarray(debut+i,debut+i+m)).buffer);
  }
  return d;
}
function rattacher(nom){
  const d=lire(nom),x=i=>d.p[3*i],y=i=>d.p[3*i+1],z=i=>d.p[3*i+2],zone=i=>d.couture[3*i];
  const fil=i=>zone(i)===0&&[6,17].includes(d.matieres[i])&&d.osJeu[4*i]>=13&&d.osJeu[4*i]<=27;
  const perles=[...new Set(d.index)].filter(fil);
  const ancre=perles.filter(i=>y(i)>.752&&d.matieres[i]===6).sort((a,b)=>y(b)-y(a))[0];
  const niveaux=reprises.get(nom)??new Map();
  for(let k=0;k<6;k++){
    const f=d[k?'lod'+(k-1):'index'], cle=String(k), ops=niveaux.get(cle)??[];
    const attacher=(coin,v)=>{
      if(coin<0||v===undefined||ops.length+1>f.length*.02/3)return;
      ops.push(-1-coin,v); niveaux.set(cle,ops);
    };
    const brin=[],boucle=[];
    for(let j=0;j<f.length;j+=3){
      if(fil(f[j]))brin.push(j,j+1,j+2);
      if(zone(f[j])===4)boucle.push(j,j+1,j+2);
    }
    const suivant=j=>j%3===2?j-2:j+1;
    const longueur=(i,j)=>Math.hypot(x(i)-x(j),y(i)-y(j),z(i)-z(j));
    if(brin.length&&ancre!==undefined){
      const bas=brin.filter(j=>y(f[j])<.667&&y(f[suivant(j)])<.667&&d.matieres[f[j]]===6);
      const sommet=Math.max(...bas.map(j=>y(f[j])));
      const debut=Math.min(...brin.map(j=>y(f[j])).filter(v=>v>=.667));
      if(bas.length&&debut-sommet>.022){
        const note=j=>longueurCible(f[j],f[suivant(j)]);
        function longueurCible(i,b){return Math.abs(longueur(i,b)-.004)+2*Math.abs(y(i)-sommet)+2*Math.abs(y(b)-sommet)}
        bas.sort((u,v)=>note(u)-note(v));
        attacher(bas[0],ancre);
      }
    }
    if(k<3)continue;
    const bout=boucle.filter(j=>y(f[j])<.9);
    const ruban=boucle.filter(j=>y(f[j])>1.0&&y(f[suivant(j)])>1.0);
    if(bout.length>=2&&bout.length<=3&&ruban.length){
      const liens=bout.flatMap(j=>Array.from(f.slice(j-j%3,j-j%3+3)));
      const i=liens.sort((a,b)=>y(b)-y(a)).find(v=>y(v)>1.0);
      if(i===undefined||ruban.some(j=>f[j]===i))continue;
      const note=j=>longueur(i,f[j])+longueur(i,f[suivant(j)])+longueur(f[j],f[suivant(j)]);
      ruban.sort((a,b)=>note(a)-note(b));
      if(Math.min(...ruban.map(j=>longueur(i,f[j])))>.045)attacher(ruban[0],i);
    }
  }
  // La dernière réduction peut perdre une semelle entière. Reprendre
  // les sommets de la chaussure fine, avec leur matière et leurs poids.
  // Une face relie les deux bords de la cheville à la plante du pied.
  const k='5', ops=niveaux.get(k)??[], f=d.lod4;
  let marge=Math.floor(f.length/3*.02)-ops.length;
  const point=i=>zone(i)===9&&d.matieres[i]===6&&y(i)<.145;
  const bouts=[];
  for(const cote of [-1,1]){
    const chaussure=i=>point(i)&&cote*x(i)>0;
    const reste=[...new Set(f)].filter(chaussure);
    if(reste.some(i=>y(i)<.005))continue;
    const tous=[...new Set(d.index)].filter(chaussure);
    if(!tous.length)continue;
    const pres=(a,b,c)=>tous.reduce((i,j)=>{
      const dist=v=>(x(v)*cote-a)**2+(y(v)-b)**2+(z(v)-c)**2;
      return dist(i)<dist(j)?i:j;
    });
    const plante=pres(.114,.001,-.112);
    const dedans=pres(.059,.045,.005), dehors=pres(.121,.045,.005);
    const pointe=pres(.094,.026,-.194);
    const face=(a,b,c)=>{
      if(marge<1)return;
      for(const i of (cote<0?[a,b,c]:[a,c,b]))ops.push(-2147483648,i);
      niveaux.set(k,ops);
      marge--;
    };
    if(reste.length>=3)face(dedans,plante,pointe);
    else{
      face(dedans,dehors,plante);
      bouts.push(()=>face(dedans,plante,pointe));
    }
  }
  for(const bout of bouts)bout();
  if(niveaux.size)reprises.set(nom,niveaux);
}
import {readdirSync} from 'node:fs';
for(const nom of readdirSync(fichier('sortie/')).filter(n=>/^fin_.*\.bin$/.test(n)).sort())
  rattacher(nom.slice(4,-4));
const ecrit = ['extends RefCounted','## Produit par outils/reprises_plis.mjs, après la coupe des poses.','const COUTURES := {'];
for (const [nom,niveaux] of reprises) {
  const liste = [...niveaux].map(([k,indices]) => k+':'+JSON.stringify(indices));
  ecrit.push('\t"'+nom+'": {'+liste.join(', ')+'},');
}
ecrit.push('}','');
writeFileSync(fichier('../reprises_plis.gd'),ecrit.join('\n'));
console.log(reprises.size,'tenues et',lignes.length,'niveaux repris');
