// Depuis la racine, node jeu/ville/outils/integrite/rues.mjs
// --etalonner est réservé au renouvellement explicite après revue visuelle.
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
const rep='.moteur/occupe', pid=rep+'/pid';
const godot=process.env.GODOT || path.resolve('.moteur',fs.readdirSync('.moteur').find(f=>/^Godot.*win64.exe$/i.test(f)));
const pause=new Int32Array(new SharedArrayBuffer(4));
const lieu=JSON.parse(fs.readFileSync(new URL('../../lieux/rues_tunis.json',import.meta.url)));
const vues=lieu.vues.slice(1).map(v=>v[0]);
const dossier=path.resolve(process.env.VUES||'.moteur/revue/integrite');
fs.mkdirSync(dossier,{recursive:true});
for(;;) {
  try {fs.mkdirSync(rep);break;}
  catch(e){if(e.code!=='EEXIST')throw e;Atomics.wait(pause,0,0,20);}
}
fs.writeFileSync(pid,String(process.pid));
try {
  const etalon=process.argv.includes('--etalonner');
  const journal=path.join(dossier,'rues.log');
  const debut=Date.now();
  const r=spawnSync(godot,['--windowed','--position','-4000,-4000','--resolution','1152x648',
    '--no-focus','--audio-driver','Dummy','--disable-vsync','--fixed-fps','30','--path','jeu',
    '--log-file',journal,'res://ville/outils/integrite/rues.tscn',
    '--',...(etalon?['--etalonner']:[])],{timeout:56500,stdio:'inherit',
       env:{...process.env,VUES:dossier,ETAPE:etalon?'temoin':'controle'}});
  if(r.error)throw r.error;
  const code=r.status??2;
  const trace=fs.readFileSync(journal,'utf8');
  if(code>1||/SCRIPT ERROR:|SHADER ERROR:/.test(trace))throw Error('Échec du tirage Godot');
  const ecarts=[];
  for(const cle of vues){
    const nom=path.join(dossier,cle+(etalon?'-temoin.webp':'-comparaison.png'));
    if(!fs.existsSync(nom)||fs.statSync(nom).mtimeMs<debut-1000)throw Error('Vue manquante '+cle);
    if(etalon)continue;
    const ligne=trace.split(String.fromCharCode(10)).find(l=>l.startsWith(cle+' blocs modifiés '));
    if(!ligne)throw Error('Comparaison incomplète '+cle);
    const n=Number(ligne.split(' ').at(-1));
    if(!Number.isInteger(n)||n<0)throw Error('Planche non enregistrée '+cle);
    if(n)ecarts.push([cle,n]);
  }
  if(etalon){
    if(code)throw Error('Étalonnage interrompu');
    // Valider tout le tirage avant de toucher à la première référence.
    for(const cle of vues)fs.copyFileSync(path.join(dossier,cle+'-temoin.webp'),
      new URL('./temoins/'+cle+'.webp',import.meta.url));
  } else {
    const resume='<meta charset=utf-8><title>Contrôle des vues</title>'+
      '<style>body{background:#161817;color:#faf8f3;font:16px system-ui;margin:2%}img{width:100%;max-width:1440px}figure{margin:2em 0}</style>'+
      '<h1>'+ecarts.length+' vues modifiées sur '+vues.length+'</h1>'+
      '<p>Référence à gauche, jeu au centre, écarts à droite. Les croix indiquent les blocs signalés.</p>'+
      [...ecarts,...vues.filter(k=>!ecarts.some(([c])=>k===c)).map(k=>[k,0])].map(([k,n])=>
        '<figure><figcaption>'+k+' · '+n+' blocs modifiés</figcaption><img src="'+k+'-comparaison.png"></figure>').join('');
    fs.writeFileSync(path.join(dossier,'comparaisons.html'),resume);
  }
  process.exitCode=code||Number(ecarts.length>0);
} finally {
  if(fs.readFileSync(pid,'utf8')===String(process.pid)){fs.unlinkSync(pid);fs.rmdirSync(rep);}
}
