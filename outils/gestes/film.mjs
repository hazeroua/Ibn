// Le compteur reprend après la dernière image complète. Une seule
// fenêtre, chaque exécution s'arrête au plus tard au bout de 59 s.
import {spawnSync} from 'node:child_process';
import {existsSync,statSync} from 'node:fs';
const image=i=>'.moteur/revue/naturel/ruban/'+String(i).padStart(4,'0')+'.jpg';
let debut=Number(process.argv[2]||0);
const fin=Number(process.argv[3]||480);
while(debut<fin){
  const precedent=debut, heure=Date.now();
  const r=spawnSync(process.execPath,['outils/gestes/essai.mjs','rue','--film','--de='+debut,'--a='+fin],
    {encoding:'utf8',windowsHide:true});
  while(debut<fin&&existsSync(image(debut))&&statSync(image(debut)).mtimeMs>=heure)debut++;
  console.log('Ruban',precedent,'à',debut-1, r.stdout.split('\n').filter(l=>/Image |Rue |Reprise |SCRIPT ERROR|Fin /.test(l)).join(' '));
  if(r.status!==0||debut===precedent){console.error(r.stdout.slice(-600),r.stderr);process.exit(1);}
}

if(fin===480 && process.env.FFMPEG){
  const film=spawnSync(process.env.FFMPEG,['-loglevel','error','-y','-framerate','24','-i','ruban/%04d.jpg',
    '-frames:v','480','-an','-c:v','libx264','-threads','4','-pix_fmt','yuv420p','-crf','17',
    '-movflags','+faststart','film.mp4'],{cwd:'.moteur/revue/naturel',windowsHide:true,stdio:'inherit'});
  if(film.error)throw film.error;
  process.exitCode=film.status??1;
}