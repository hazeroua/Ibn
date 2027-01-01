// Série d'essais hors écran. Verrou temporaire commun à outils/godot.mjs.
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync,writeFileSync,unlinkSync,rmdirSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const [scene='rue',...options]=process.argv.slice(2);
const nom=scene==='postures'&&options.includes('--double')?'postures-double':scene;
const finale=options.includes('--final')||['finale','enfant','portages','prosternation'].includes(scene);
const dossier=resolve('.moteur/revue/naturel',finale?'final':'general'), verrou='.moteur/occupe', pid=verrou+'/pid';
const attendre=()=>Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,scene==='reportage'?44:scene==='village'?240:78);
const controle=['allures','postures','appuis','liens','village','contacts','pieges'].includes(scene);
const sans=controle||options.includes('--sans')||scene==='importer';
const args=['--path','jeu','--position','-4000,-4000','--audio-driver','Dummy','--fixed-fps',scene==='budget'?'60':scene==='village'?'8':scene==='appuis'?'12':scene==='reportage'?'24':'30',
  '--log-file',dossier+'/journal-'+nom+'.txt', '--quit-after','9000'];
if(sans)args.push('--headless');
else args.push('--windowed','--resolution',process.env.FORMAT||(scene==='reportage'&&!options.includes('--film')?'1600x900':'1280x720'),'--disable-vsync');
if(controle)args.push(scene==='pieges'?'res://essais/pieges.tscn':'res://foule/outils/essai_'+scene+'.tscn','--',...options);
else if(scene==='importer')args.push('-s','res://corps/naturel/importer.gd');
else args.push('res://corps/naturel/'+scene+'.tscn','--',...options);
mkdirSync(dossier,{recursive:true});
const fin=Date.now()+540000;
while(true) {
  try { mkdirSync(verrou); writeFileSync(pid,String(process.pid));break; }
  catch(e) { if(e.code!=='EEXIST'||Date.now()>fin)throw e;attendre(); }
}
try {
  const r=spawnSync(resolve('.moteur/Godot_v4.8-stable_win64.exe'),args,
    {env:{...process.env,VUES:dossier},encoding:'utf8',timeout:59000,windowsHide:true,maxBuffer:16000000});
  const journal=dossier+'/journal-'+nom+'.txt';
  const sortie=existsSync(journal)?readFileSync(journal,'utf8'):(r.stdout||'')+(r.stderr||'');
  const rang=scene==='finale'&&options.includes('--mosquee');
  const incomplet=rang&&(!sortie.includes('BILAN rang 0 défauts')||!sortie.includes('Paume 3 ')||!sortie.includes('Paume 6 ')||!sortie.includes('Temps 8 '));
  if(scene==='prosternation'&&options.includes('--tous')&&!options.includes('--cuire')){
    const niveau=options.find(a=>/^--niveau=[0-3]$/.test(a))?.slice(-1)??'0';
    writeFileSync(dossier+'/verif-'+niveau+'.txt',sortie);
  }
  const erreur=incomplet||(scene==='village'&&!sortie.includes('VERDICT village OK'))||/SCRIPT ERROR|SHADER ERROR|Failed to load script|Écriture interrompue/.test(sortie);
  console.log(sortie.split(/\r?\n/).filter(l=>!/^\s+|f\.is_null|root certificate/.test(l)).join('\n').slice(-1450));
  if(r.error)console.error(r.error.message);
  process.exitCode=erreur?1:(r.status??1);
} finally {
  if(readFileSync(pid,'utf8')===String(process.pid)){unlinkSync(pid);rmdirSync(verrou);}
}