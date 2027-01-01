// node outils/integrite.mjs [--assembler | --avant | --sabotage] [--lieu=...]
import fs from 'node:fs';
import {spawn,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {lire} from '../jeu/ville/outils/integrite/dessin.mjs';
import {retour} from '../jeu/ville/outils/integrite/retour.mjs';
import {mesurer} from '../jeu/ville/outils/integrite/rayons.mjs';
import {appuis,socles} from '../jeu/ville/outils/integrite/appuis.mjs';
import {volees} from '../jeu/ville/outils/integrite/volees.mjs';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const cpu=process.cpuUsage(), debut=performance.now(), args=process.argv.slice(2), option=k=>args.includes('--'+k);
const D='jeu/ville/.banc/', dossier='jeu/ville/outils/integrite/';
fs.mkdirSync(D,{recursive:true});
const json=f=>JSON.parse(fs.readFileSync(f+'.json','utf8'));
const lieu=json(args.find(x=>x.startsWith('--lieu='))?.slice(7)??'jeu/ville/lieux/tunis');
if(option('formes'))lieu.source=D+lieu.cle;
const source=lieu.source?json(lieu.source):{sol:lieu.sol,series:[],decors:[],poses:[],solides:[]};
function lancer(...a){
  let r;
  do r=spawnSync(process.execPath,a,{stdio:'inherit',windowsHide:true});
  while(r.status===3 && option('formes') && a[0]==='outils/godot.mjs');
  if(r.status!==0)process.exit(r.status||1);
}
// Le moteur conserve son verrou jusqu’à sa fermeture. Dès que les deux
// fichiers sont clos, l'analyse peut travailler sans attendre le démontage.
let fin;
async function relever(){
  const jeton='pret-'+process.pid, fichier=D+jeton;
  fs.rmSync(fichier,{force:true});
  const moteur=spawn(process.execPath,['outils/godot.mjs','integrite',lieu.scene,...args,'--jeton='+jeton],
    {stdio:'inherit',windowsHide:true});
  let termine=false;
  fin=new Promise(ok=>moteur.once('exit',code=>{termine=true;ok(code);}));
  while(!fs.existsSync(fichier)){
    if(termine){
      const code=await fin;
      // Une fabrication en trois passes peut attendre les autres ateliers.
      if(code===3 && option('assembler') && option('formes'))return relever();
      process.exit(code||1);
    }
    await new Promise(ok=>setTimeout(ok,80));
  }
  fs.unlinkSync(fichier);
}
const avant=option('avant'),sabotage=option('sabotage');
const tour=Number(args.find(x=>x.startsWith('--tour='))?.slice(7)??0);
const etapes=tour===2?['--raccorder','--suite']:tour===1?['--raccorder']:[];
if(option('assembler')&&(!lieu.source||avant||sabotage))throw Error("La fabrication exige un export Three et un relevé normal");
if(!option('releve')){
  if(!lieu.source||avant)fs.writeFileSync(D+(avant?'temoin_':'')+'volees.json',JSON.stringify(lieu.volees??volees(source.solides)));
  else if(!option('assembler')&&lieu.parcours&&fs.existsSync(lieu.parcours))fs.copyFileSync(lieu.parcours,D+'volees.json');
  else lancer(dossier+'assembler.mjs',lieu.source,...etapes);
  await relever();
  if(avant){
    for(const fin of ['dessin.json','dessin.bin'])fs.copyFileSync(D+fin,D+'avant_'+fin);
    fs.copyFileSync(D+'passages.json',D+'avant.json');
  }
}
const archive=avant&&option('releve'), d=lire(D+(archive?'avant_dessin':'dessin'),source);
if(!d.lots.length||!d.solides.length)throw Error('Relevé vide');
const noms=['','appui','attache','fente','trou','collision','escalier','piège'];
const comptes=noms.map(()=>0),origines=noms.map(()=>({})),cas=[];
function signaler(r,origine,x,y,z,gravite){
  comptes[r]++;
  const o=origines[r];
  o[origine]=(o[origine]||0)+1;
  cas.push({regle:noms[r],origine,position:[x,y,z].map(v=>+v.toFixed(3)),gravite:+gravite.toFixed(3)});
}
if(sabotage){
  const [x,y,z]=lieu.rue;
  d.solides.push([x,y,z,1,3,1,0,'sabotage']);
}
const carte=retour(d.solides,lieu,d.terrain,signaler);
if(!avant&&!sabotage){
  fs.writeFileSync(D+'vides.json',JSON.stringify(carte.poches()));
  fs.writeFileSync(D+'retours.bin',carte.octets);
  fs.writeFileSync(D+'grille.json',JSON.stringify(carte.grille));
}
console.log('Parcours',Math.round(performance.now()-debut),'ms');
mesurer(d,carte,lieu,signaler);
if(!avant&&!sabotage)fs.writeFileSync(D+'parois.json',JSON.stringify(d.passoires));
socles(d,lieu,signaler);
appuis(d,signaler,sabotage);
for(const [i,sens,x,y,z] of json(D+(archive?'avant':'passages')))
  signaler(6,(sens>0?'montée ':'descente ')+i,x,y,z,1);
if(fin&&(await fin)!==0)throw Error("Échec du relevé Godot");
const pires=cas.sort((a,b)=>b.gravite-a.gravite).slice(0,20);
const temps=process.cpuUsage(cpu);
const rapport={lieu:lieu.cle,regles:noms,temps_ms:Math.round(performance.now()-debut),cpu_analyse_ms:Math.round((temps.user+temps.system)/1000),triangles:d.triangles,appels:d.appels,comptes,origines,pires,cas};
fs.writeFileSync(D+(sabotage?'sabotage':avant?'temoin':'rapport')+'.json',JSON.stringify(rapport));
console.table(noms.slice(1).map((regle,k)=>({regle,nombre:comptes[k+1],origines:Object.keys(origines[k+1]).length})));
console.table(pires);
console.log(d.triangles,'triangles,',d.appels,'surfaces,',Math.round(performance.now()-debut),'ms');
if(sabotage){
  if(![1,2,4,5].every(r=>origines[r].sabotage))throw Error('Sabotage passé inaperçu');
  console.log('Sabotage détecté');
}else if(!avant&&lieu.source&&option('assembler')){
  // La recherche suivante dépend des niveaux rendus atteignables par la précédente.
  if(tour<2&&(comptes[7]||d.passoires.length)){
    const prefixe=tour?'suite_':'base_';
    for(const fin of ['grille.json','retours.bin','vides.json','parois.json','rapport.json'])
      fs.copyFileSync(D+fin,D+prefixe+fin);
    lancer('outils/integrite.mjs',...args.filter(x=>!x.startsWith('--tour=')&&x!=='--releve'),'--tour='+(tour+1));
  }else{
    // Dans le banc de formes, relire la grille définitive et les maillages
    // ensemble, avec le même contrôle que « godot.mjs integrite ».
    lancer('outils/godot.mjs','integrite','--grille',...(option('formes')?[]:['--seul']));
    if(comptes[6])throw Error("Une volée n’est pas praticable, voir passages.json");
    if(lieu.parcours)fs.writeFileSync(lieu.parcours,'[\n'+json(D+'volees').map(v=>JSON.stringify(v)).join(',\n')+'\n]\n');
  }
}
if(!sabotage&&cas.length&&!option('assembler'))process.exitCode=1;

