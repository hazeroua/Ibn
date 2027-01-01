// Données issues du moteur. Usage normal par essai_couches.mjs.
import {costumes} from './mesurer.mjs';
import {lire} from './maille.mjs';
import {verifierFinitions} from './finitions.mjs';
import {preparer,equiper,essai,complet} from './rayons.mjs';
import {join} from 'node:path';
import {readdirSync} from 'node:fs';
const [dossier,...choix]=process.argv.slice(2);
const noms=choix.filter(x=>!x.startsWith('-'));
const photo=choix.includes('--photo'),giron=choix.includes('--giron')||photo;
const hz=Number(choix.find(x=>x.startsWith('--hz='))?.slice(5)||0);
const echantillon=photo?['porteur','forgeron','paysan','forgeron','porteur_marche']:
  noms.length?noms:readdirSync(dossier).filter(x=>x.endsWith('.le')).map(s=>s.slice(0,-3)).sort();
const secteurs=['cuisse G','cuisse D',...giron?[]:['paume G','paume D','devant','dos'],'arrière G','arrière D'];
const etats=['','debout ou retour','marche','course','banc','tailleur','accroupi','prière','selle'];
let erreurs=0,poses=0,rayons=0,portraits=0;
// La liste des pièces vient du patron, indépendamment du classement
// des triangles. Un export sans seroual ne peut pas valider le giron.
function verifierPatron(m,nom){
  const fiche=costumes.find(p=>p.cle===nom);
  if(!fiche||m.portraits.length!==(nom==='heros'?1:4))throw Error(nom+' : portraits manquants');
  const presents=new Set();
  for(const id of m.habit.faces)presents.add(m.habit.pli[2*id]);
  const pieces=[2];
  if(fiche.seroual)pieces.push(1);
  if(fiche.lien!=='sans')pieces.push(6);
  if(['cuir','tablier'].includes(fiche.port))pieces.push(3);
  else if(fiche.port==='gilet')pieces.push(4);
  else if(fiche.port!=='simple')pieces.push(5);
  for(const id of pieces)if(!presents.has(id))throw Error(nom+' : couche absente '+id);
}
for(const nom of echantillon){
  const m=lire(join(dossier,nom+'.le'));
  verifierPatron(m,nom);
  if(!giron){
    const refus=verifierFinitions(m,nom).erreurs;
    if(refus.length)console.error(nom,'finitions',refus.join(', '));
    erreurs+=refus.length;
  }
  preparer(m,choix.includes('--dense')||photo?3:1);
  if(!giron)equiper(m);
  portraits+=m.portraits.length;
  const compte=new Map();
  let n=0,nb=0;
  if(hz&&m.poses.length!==Math.round(53.9*hz))throw Error(nom+' : série incomplète ('+m.poses.length+')');
  const vus=new Set();
  for(let i=0;i<m.poses.length;i++){
    const v=m.poses[i];
    if(photo&&(v[0]!==7||Math.abs(v[1]-21.2666667)>.004))continue;
    if(v[2]!==0)throw Error(nom+' : mauvaise maille à '+i);
    vus.add(v[0]);
    const resultat=giron?essai(m,v):complet(m,v);
    poses++;
    n++;
    let defaut=false;
    for(let k=0;k<resultat.length;k++){
      const [nb,manque,dessous,dessus,delta]=resultat[k];
      rayons+=nb;
      if(manque+dessous+dessus===0)continue;
      if(!defaut){defaut=true;erreurs++}
      const cle=secteurs[k]+' '+etats[v[0]];
      if(!compte.has(cle))compte.set(cle,[0,0,0,0,0]);
      const bilan=compte.get(cle);
      if(!bilan[0]&&choix.includes('--detail'))console.log(nom,cle,'image',i,'temps',v[1].toFixed(3));
      bilan[0]++;
      for(const [j,d] of [manque,dessous,dessus,delta].entries())bilan[j+1]=Math.max(d,bilan[j+1]);
    }
    if(defaut)nb++;
  }
  if(!n||photo&&n!==1||hz&&!photo&&vus.size!==8)throw Error(nom+' : posture manquante');
  console.log(nom,n,nb?'défauts '+nb+' '+Array.from(compte,([k,a])=>k+'='+a.join('/')).join(' '):'OK');
}
console.log("Bilan",portraits,"portraits",poses,"poses",rayons,"rayons",erreurs,"images en défaut");
if(!poses||!rayons||erreurs)process.exitCode=1;
