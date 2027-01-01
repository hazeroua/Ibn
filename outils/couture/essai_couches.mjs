// Lancement depuis la racine du dépôt. Pas de rendu ni de dépendance npm.
// Une série incomplète ou une seule inversion renvoie un code non nul.
import {spawnSync} from 'node:child_process';
import {existsSync,mkdtempSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {costumes} from './mesurer.mjs';

const ici=fileURLToPath(new URL('.',import.meta.url));
const racine=resolve(ici,'../..');
const moteur=process.env.GODOT||join(racine,'.moteur','Godot_v4.8-stable_win64.exe');
if(!existsSync(moteur))throw Error('Indiquer le moteur dans GODOT');
const args=process.argv.slice(2);
const noms=costumes.map(c=>c.cle);
if(noms.length<19||new Set(noms).size!==noms.length)throw Error('Catalogue incomplet');
const tenue=args.find(x=>x.startsWith('--tenue='))?.slice(8);
if(tenue&&!noms.includes(tenue))throw Error('Tenue inconnue '+tenue);
const selection=args.includes('--photo')?['porteur','forgeron','paysan','porteur_marche']:tenue?[tenue]:noms;
const dossier=mkdtempSync(join(ici,'.mesure-'));
const env={...process.env,MESURE:dossier,TMP:dossier,TEMP:dossier,APPDATA:dossier,LOCALAPPDATA:dossier};
let echec=false;
const rapide=args.includes('--finitions');
const cadences=args.includes('--photo')||rapide?[30]:[30,60];
try{
  for(const hz of cadences){
    console.log('Contrôle à',hz,'images/s');
    for(let i=0;i<selection.length;i+=7){
      const commande=['--headless','--audio-driver','Dummy','--path',join(racine,'jeu'),
        '--fixed-fps',String(hz),'--log-file',join(dossier,'releve.log'),
        'res://corps/couture/outils/relever_couches.tscn','--',
        ...hz===60?['--60']:[],...rapide?['--bref']:[],...args.includes('--atelier')?['--atelier']:[],
        '--choix',...selection.slice(i,i+7)];
      const r=spawnSync(moteur,commande,{env,timeout:54000,windowsHide:true,encoding:'utf8'});
      if(r.error||r.status!==0||/SCRIPT ERROR|Parse Error/.test(r.stderr+r.stdout)){
        console.error(r.stderr,r.stdout);
        throw r.error||Error('Relevé de poses interrompu');
      }
    }
    const test=spawnSync(process.execPath,[join(ici,rapide?'finitions.mjs':'controle_couches.mjs'),dossier,
      ...rapide?[]:['--hz='+hz,...args.filter(a=>a.startsWith('--'))],...selection],{env,stdio:'inherit',windowsHide:true});
    if(test.error)throw test.error;
    if(test.status!==0)echec=true;
  }
}finally{
  rmSync(dossier,{recursive:true,force:true,maxRetries:3});
}
if(echec)process.exitCode=1;
