/** MH_DATA et BLENDER désignent les installations de l'atelier.
 * node outils/couture/fabriquer.mjs [profils...] --serie
 * Sans noms, parcourir toutes les lignes de costumes dans mesurer.mjs.
 * --revue limite le travail à la coupe et aux quatre tirages par personne.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { costumes, charger } from './mesurer.mjs';
const racine=fileURLToPath(new URL('../..',import.meta.url));
const options=process.argv.slice(2), choix=options.filter(a=>!a.startsWith('--'));
if(!process.env.MH_DATA || !existsSync(join(process.env.MH_DATA,'3dobjs','base.obj')))
  throw Error('MH_DATA doit désigner le dossier data local de MakeHuman');
for(const nom of choix)if(!costumes.some(c=>c.cle===nom))throw Error('Profil inconnu '+nom);
if(options.includes('--jebba') && choix.some(n=>costumes.find(c=>c.cle===n).patron!=='jebba'))
  throw Error('Choisir un profil en jebba pour cet essayage');
if(process.env.POSES_COUTURE && choix.length!==1)throw Error('Un seul profil par relevé de poses');
const revue=join(racine,'.moteur','revue','couture');
mkdirSync(revue,{recursive:true});
function lancer(exe,args){
  const r=spawnSync(exe,args,{cwd:racine,stdio:'inherit',windowsHide:true,timeout:850000});
  if(r.error) throw r.error;
  if(r.status!==0) throw Error('Échec de la fabrication, sortie '+r.status);
}
for (const fiche of costumes){
  if(choix.length && !choix.includes(fiche.cle))continue;
  if(options.includes('--jebba') && fiche.patron!=='jebba')continue;
  const debut=Date.now(), atelier=mkdtempSync(join(revue,'temp-'));
  try{
    const source=join(atelier,'mesures.json');
    writeFileSync(source,JSON.stringify(charger(fiche)));
    writeFileSync(join(atelier,'fiche.json'),JSON.stringify(fiche));
    process.env.APPDATA=atelier;
    if(process.env.POSES_COUTURE){
      copyFileSync(process.env.POSES_COUTURE,join(atelier,'poses.json'));
    }else{
      process.env.ATELIER_COUTURE=atelier;
      const instant=spawnSync(process.execPath,['outils/godot.mjs','lancer','res://corps/couture/outils/poses.tscn','20'],
        {cwd:racine,windowsHide:true,encoding:'utf8',timeout:285000});
      if(instant.error) throw instant.error;
      const trace=[instant.stdout,instant.stderr].join('\n');
      if(!existsSync(join(atelier,'poses.json'))||/SCRIPT ERROR|Parse Error|SHADER ERROR/.test(trace))
        throw Error(trace||'Poses absentes');
      if(instant.status) console.warn(trace);
      const poses=JSON.parse(readFileSync(join(atelier,'poses.json'),'utf8'));
      const cles=['assis_siege','assis','accroupi'];
      if(['heros','forgeron','lettre'].includes(fiche.corps)) cles.push('en_selle');
      if(!poses.temoin?.f?.length || cles.some(etat=>poses[etat]?.length!==69))
        throw Error('Relevé de squelette incomplet pour '+fiche.corps);
    }
    lancer(process.env.BLENDER||'blender',['--background','--factory-startup','-t','4','--python-exit-code','1',
      '--python','outils/couture/atelier.py','--',source,...options]);
    if(options.includes('--essai')){
      const lot=join(revue,'lot-'+fiche.cle);
      mkdirSync(lot,{recursive:true});
      for(const f of ['fiche.json','relief.bin','tissu0.bin','tissu1.bin','tissu2.bin','tissu3.bin'])copyFileSync(join(atelier,f),join(lot,f));
    }else if(!options.includes('--jebba')&&!options.includes('--revue'))
      lancer(process.execPath,['outils/godot.mjs','script','res://corps/couture/outils/importer.gd','--',atelier,fiche.cle]);
    console.log(fiche.cle,((Date.now()-debut)/1000).toFixed(1),'s');
  }finally{rmSync(atelier,{recursive:true,force:true})}
}
