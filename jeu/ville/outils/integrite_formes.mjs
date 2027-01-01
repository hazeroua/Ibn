// Depuis la racine : node jeu/ville/outils/integrite_formes.mjs
// --releve réutilise le dernier passage sans fenêtre. Aucun point de vue en entrée.
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import {catalogue,charger,derogation} from './integrite/catalogue.mjs';
import {lire} from './integrite/dessin.mjs';
import {retour} from './integrite/retour.mjs';
import {appuis} from './integrite/appuis.mjs';
import {mesurer} from './integrite/rayons.mjs';
import {postes} from './integrite/postes.mjs';
import {portees} from './integrite/portees.mjs';
import {indexerContacts,contact,voirObjets} from './integrite/impact.mjs';
import {priorites} from './integrite/priorites.mjs';
import {examiner} from './integrite/oeil.mjs';

const debut=Date.now(),base='jeu/ville/.banc/',json=f=>JSON.parse(fs.readFileSync(f+'.json'));
const lieu=json('jeu/ville/lieux/tunis');
const reference='jeu/ville/lieux/compositions_'+lieu.cle;
if (isMainThread&&process.argv.includes('--catalogue')){
  const c=catalogue(base+lieu.cle);
  fs.writeFileSync(reference+'.json',JSON.stringify(c)+'\n');
  console.log(c.poses.length,'lots de poses attendus');
  process.exit(0);
}
if(isMainThread&&!process.argv.includes('--releve')){
  // Le lanceur général peut attendre quatre minutes pour un rendu.
  // Ce relevé n'ouvre aucune fenêtre et n'écrit que dans le banc.
  fs.mkdirSync(base,{recursive:true});
  const local=fs.existsSync('.moteur')&&fs.readdirSync('.moteur').find(n=>/^Godot.*win64[.]exe$/i.test(n));
  const moteur=local?path.resolve('.moteur',local):'godot';
  const args=['--headless','--path','jeu','--log-file',path.resolve(base+'formes.log'),
    'res://ville/outils/integrite/releve.tscn','--fixed-fps','60','--quit-after','20',
    '--','--pays','--integrite-formes'];
  const r=spawnSync(moteur,args,{stdio:'inherit',windowsHide:true,timeout:55000});
  if(r.error)throw r.error;
  if(r.status!==0)process.exit(r.status||1);
  if(fs.statSync(base+'coques.json').mtimeMs<debut-1000)throw Error('Relevé périmé');
}
const temoin=process.argv.includes("--temoin")&&process.argv.includes("--releve");
const source=charger(temoin?catalogue(base+'coques0_tunis'):json(reference));
const d=lire(base+(temoin?'coques0':'coques'),source);
if(!d.lots.some(a=>a[0].startsWith('../Lieux/'))||!d.solides.length)throw Error('Relevé incomplet');
const cas=[],regles=['','appui','attache','fente','trou','collision','marches','piège'];
function signaler(r,nom,x,y,z,taille,detail){
  cas.push({type:regles[r]||r,nom,p:[x,y,z].map(v=>+v.toFixed(3)),taille:+taille.toFixed(4),detail});
}
if(!isMainThread){
  appuis(d,signaler);
  parentPort.postMessage(cas);
}else{
  const {eprouver}=await import('./integrite/fermeture.mjs');
  eprouver();
  const app=new Promise((ok,ko)=>{
    const w=new Worker(new URL(import.meta.url),{argv:process.argv.slice(2),resourceLimits:{maxOldGenerationSizeMb:3400}});
    w.on('message',ok).on('error',ko);
  });
  const carte=retour(d.solides,lieu,d.terrain,signaler);
  if(!temoin&&process.argv.includes('--preparer')){
    fs.writeFileSync(base+'fins_vides.json',JSON.stringify(carte.poches()));
    fs.writeFileSync(base+'fins_grille.json',JSON.stringify(carte.grille));
    fs.writeFileSync(base+'fins_retours.bin',carte.octets);
  }
  const trajet=postes(d,carte,lieu);
  portees(d,source,signaler);
  const rayon=indexerContacts(d);
  const exceptions=[];
  // Un pan d'étoffe se regarde de chaque côté (decor.gdshader). Exiger la matière
  // des trois sommets : aucune dérogation pour la charpente qui le porte.
  voirObjets(rayon,trajet,signaler,(s,k,p)=>{
    const matiere=derogation(source,s,k);
    if(matiere===null)return false;
    const couches=[matiere,matiere,matiere];
    exceptions.push({nom:s.origine,lot:s.nom,face:k/3,p:p.map(x=>+x.toFixed(3)),couches,
      raison:"Linge, peau ou toile suspendue. Deux faces visibles, aucun rôle porteur."});
    return true;
  });
  const recoupes={};
  examiner(d,trajet,lieu,(r,nom,x,y,z,taille,detail)=>{
    if(r==='dos'){
      const [a,b,c]=detail;
      const t=rayon(a,b,c,x-a,y-b,z-c,1.005,true);
      if(t>=0&&t<.998) {
        recoupes.masques=(recoupes.masques??0)+1;
        return;
      }
    }
    signaler(r,nom,x,y,z,taille,detail);
  },rayon);
  mesurer(d,trajet,lieu,(r,nom,x,y,z,taille,detail)=>{
    if(detail&&contact(rayon,detail)){
      recoupes[regles[r]]=(recoupes[regles[r]]??0)+1;
      return;
    }
    signaler(r,nom,x,y,z,taille,detail);
  },rayon);
  for(const q of await app)cas.push(q);
  const comptes={};
  for(const q of cas)comptes[q.type]=(comptes[q.type]??0)+1;
  priorites(lieu,cas,base+(temoin?'priorites_temoin.csv':'priorites.csv'));
  const ms=Date.now()-debut;
  fs.writeFileSync(base+(temoin?'integrite_temoin.json':'integrite_formes.json'),JSON.stringify({comptes,recoupes,ms,cas,exceptions}));
  console.log(comptes,'en',ms,'ms');
  console.log('VERDICT intégrité des formes',cas.length,'cas');
  if(cas.length)process.exitCode=1;
}
