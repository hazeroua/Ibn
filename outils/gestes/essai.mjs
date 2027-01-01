// Série d'essais hors écran. Verrou temporaire commun à outils/godot.mjs.
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync,writeFileSync,unlinkSync,rmdirSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const [scene='rue',...options]=process.argv.slice(2);
const dossier=resolve('.moteur/revue/naturel'), verrou='.moteur/occupe', pid=verrou+'/pid';
const attendre=()=>Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,220);
const sans=options.includes('--sans')||scene==='importer';
const args=['--path','jeu','--position','-4000,-4000','--audio-driver','Dummy','--fixed-fps',scene==='budget'?'60':'30',
  '--log-file',dossier+'/journal-'+scene+'.txt', '--quit-after','1800'];
if(sans)args.push('--headless');
else args.push('--windowed','--resolution',process.env.FORMAT||'1280x720','--disable-vsync');
if(scene==='importer')args.push('-s','res://corps/naturel/importer.gd');
else args.push('res://corps/naturel/'+scene+'.tscn','--',...options);
mkdirSync(dossier,{recursive:true});
const fin=Date.now()+360000;
while(true) {
  try { mkdirSync(verrou); writeFileSync(pid,String(process.pid));break; }
  catch(e) { if(e.code!=='EEXIST'||Date.now()>fin)throw e;attendre(); }
}
try {
  const r=spawnSync(resolve('.moteur/Godot_v4.8-stable_win64.exe'),args,
    {env:{...process.env,VUES:dossier},encoding:'utf8',timeout:59000,windowsHide:true,maxBuffer:16000000});
  const journal=dossier+'/journal-'+scene+'.txt';
  const sortie=existsSync(journal)?readFileSync(journal,'utf8'):(r.stdout||'')+(r.stderr||'');
  const erreur=/SCRIPT ERROR|SHADER ERROR|Failed to load script|Écriture interrompue/.test(sortie);
  console.log(sortie.split(/\r?\n/).filter(l=>!/^\s+|f\.is_null|root certificate/.test(l)).join('\n').slice(-6500));
  if(r.error)console.error(r.error.message);
  process.exitCode=erreur?1:(r.status??1);
} finally {
  if(readFileSync(pid,'utf8')===String(process.pid)){unlinkSync(pid);rmdirSync(verrou);}
}
