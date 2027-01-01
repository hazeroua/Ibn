// node outils/gestes/transfert.mjs [--revue] depuis la racine.
// La pose globale animée divisée par celle de liaison donne le mouvement.
// Les deux séries ont les mêmes axes mais des noms distincts.
import { writeFileSync } from 'node:fs';
import { Vector3 as V, Quaternion as Q } from '../../vendor/three/three.core.js';
import { OS, PARENT, RANG } from '../../jeu/corps/outils/squelette.mjs';
import { lire,candidats } from './lecture.mjs';

const series=[lire(1),lire(2)];
const rad=Math.PI/180, z=new V(0,0,1), y=new V(0,1,0), x=new V(1,0,0);
const axe=(v,a)=>new Q().setFromAxisAngle(v,a*rad);
const produit=(a,b)=>a.clone().multiply(b).normalize();
const relatif=(a,b)=>produit(a.clone().invert(),b);
const tourner=q=>new Q(-q.x,q.y,-q.z,q.w);
const identite=new Q();
const dose=(q,t)=>identite.clone().slerp(q,t);
const repos=OS.map(o=>new V(...o[2]));
const indices=OS.map((_,i)=>i).filter(i=>i>0&&i!==6&&i!==7&&(i<56||i>=65));
const miroir=OS.map(([n],i)=>/[GD]$/.test(n)?RANG[n.slice(0,-1)+(n.endsWith('D')?'G':'D')]:i);
const cotes=[['G',1],['D',-1]];

// Main de liaison déjà incurvée. Passer par le repère anatomique de
// chaque segment puis revenir dans celui du parent. Les trois courbes
// restent indépendantes, y compris si un seul bout de doigt bouge.
function phalanges(L,c,s,nom) {
  for(let d=0;d<5;d++) {
    const debut=RANG['main'+c]+1+3*d;
    let parent=identite, cumul=identite;
    for(let k=0;k<3;k++) {
      const i=debut+k, q=L[i];
      if(d===0) {
        L[i]=produit(axe(x,[20,8,7][k]),dose(q,[.18,.32,.28][k]));
        continue;
      }
      const j=k===2?i-1:i;
      const v=repos[j+1].clone().sub(repos[j]).normalize();
      const liaison=new Q().setFromUnitVectors(v,new V(0,-1,0));
      const courbe=nom==='Walk_Carry_Loop'?[4,6,3]:nom.startsWith('Walk_')?[7,10,5]:[1,2,1];
      const fond=[5+2*d,9+2*d,5+d][k]+courbe[k];
      const gain=[.085+.018*d,.12+.021*d,.047+.012*d][k];
      const pli=produit(axe(z,-s*fond),dose(q,gain));
      cumul=produit(cumul,pli);
      const absolu=produit(cumul,liaison);
      L[i]=relatif(parent,absolu);
      parent=absolu;
    }
  }
}

function rapprocher(L,c,s){
  // Ramener l'appui sous le bassin sans raccourcir les segments.
  // L'autre talon reste un peu en retrait. Conserver l'orientation
  // globale du pied et la flexion animée du genou.
  const i=RANG['cuisse'+c], hanche=repos[i].clone().sub(repos[1]).applyQuaternion(L[1]);
  const cuisse=produit(L[1],L[i]), tibia=produit(cuisse,L[i+1]);
  const appui=new V(0,-.435,0).applyQuaternion(cuisse).add(new V(0,-.405,0).applyQuaternion(tibia));
  const cible=new V(s>0?.019:-.115,0,s>0?.008:-.047).sub(hanche);
  cible.y=-Math.sqrt(appui.lengthSq()-cible.x**2-cible.z**2);
  const serrer=new Q().setFromUnitVectors(appui.normalize(),cible.normalize());
  L[i]=relatif(L[1],produit(serrer,cuisse));
  L[i+2]=relatif(produit(serrer,tibia),produit(tibia,L[i+2]));
}

function semelle(L,bassin,doubleAppui=false) {
  const p=[new V()],q=[identite];
  for(const i of [1,28,29,30,31,52,53,54,55]) {
    const a=PARENT[i];
    p[i]=i===1?bassin:repos[i].clone().sub(repos[a]).applyQuaternion(q[a]).add(p[a]);
    q[i]=produit(q[a],L[i]);
  }
  const point=(i,h,av)=>new V(0,h,av).applyQuaternion(q[i]).add(p[i]);
  const bas=[30,54].map(i=>Math.min(point(i,-.085,-.055).y,point(i,-.085,.095).y,point(i+1,-.009,.12).y,point(i+1,-.024,.047).y));
  if(doubleAppui) {
    // Reporter la différence de niveau sur le bassin, en conservant
    // les rotations mondiales du torse et des deux chaussures.
    const delta=Math.atan2(bas[1]-bas[0],p[30].x-p[54].x);
    const roulis=axe(z,Math.max(-4,Math.min(4,delta/rad)));
    L[1]=produit(roulis,L[1]);
    L[2]=relatif(L[1],produit(q[1],L[2]));
    for(const i of [30,54])L[i]=relatif(produit(roulis,q[i-1]),q[i]);
    for(const [c,s] of cotes)rapprocher(L,c,s);
    return semelle(L,bassin);
  }
  bassin.y-=Math.min(...bas);
}

function convertir(nom,t,large=false) {
  const l=series.find(s=>s.clips[nom]), a=l.pose(nom,t);
  const globaux=[identite], L=OS.map(()=>identite);
  for(const i of indices) {
    const n=OS[i][0];
    if(!a[n])continue;
    let q=produit(a[n].q,l.repos[n].q.clone().invert());
    // Du T (paume vers le sol) aux bras pendants, paume vers la cuisse.
    if(i>=9&&i<=27||i>=33&&i<=51)q=produit(q,axe(z,i<28?90:-90));
    globaux[i]=q;
    L[i]=relatif(globaux[PARENT[i]],q);
  }
  for(const [c,s] of cotes) {
    const b=RANG['bras'+c],m=RANG['main'+c];
    // Écart de repos du rig stylisé par rapport au patron du jeu.
    // Calibrage de l'humérus en degrés, sans cible ni solveur de coude.
    let ouverture=0;
    if(['Idle_Loop','Idle_No_Loop','Yes','Interact','Idle_Lantern_Loop'].includes(nom))
      ouverture=(s===1?12:9)+(large?4.7:0);
    if(nom==='Walk_Loop'||nom==='Walk_Formal_Loop') ouverture=9;
    if(nom==='Idle_Talking_Loop'||nom==='Sitting_Talking_Loop')ouverture=9;
    // Le haut de la manche de liaison est plus bas que le col du rig.
    const bas=axe(z,-s*3.2);
    L[b-1]=produit(L[b-1],bas);
    L[b]=relatif(bas,produit(axe(z,-s*ouverture),L[b]));
    if(nom==='Idle_Loop'||nom==='Idle_No_Loop')
      L[b]=produit(axe(x,s>0?4:-6),L[b]);
    if(nom==='Idle_Loop'||nom==='Idle_No_Loop'||nom==='Idle_Talking_Loop') {
      rapprocher(L,c,s);
    }
    if(nom==='Walk_Loop'||nom==='Walk_Formal_Loop'){
      // Rotation autour du radius. La paume suit le flanc pendant le balancement.
      const monde=produit(globaux[b+1],L[m]);
      const lateral=x.clone().applyQuaternion(monde.clone().invert());
      const angle=Math.atan2(-lateral.z,lateral.x);
      L[m]=produit(L[m],axe(y,.86*angle/rad-s*6));
    }
    // Déviation du carpe : conserver le roulis de l'avant-bras et
    // ramener la flexion latérale stylisée dans la plage anatomique.
    if(nom==='Walk_Loop'||nom==='Idle_FoldArms_Loop'||nom==='Sitting_Idle_Loop'){
      const brut=L[m],roulis=new Q(0,brut.y,0,brut.w).normalize();
      L[m]=produit(roulis,dose(relatif(roulis,brut),nom==='Sitting_Idle_Loop'?.53:.71));
    }
    const q=L[m],torsion=new Q(0,q.y,0,q.w).normalize();
    L[m-1]=dose(torsion,.58);
    L[RANG['deltoide'+c]]=dose(L[b],.5);
    L[RANG['coude'+c]]=dose(L[b+1],.5);
    phalanges(L,c,s,nom);
  }
  if(nom==='Walk_Carry_Loop')L[2]=produit(axe(x,5),L[2]);
  const bassin=a.bassin.p.clone().sub(l.repos.bassin.p).multiplyScalar(.96/l.repos.bassin.p.y).add(repos[1]);
  if(nom.startsWith('Sitting_'))bassin.z+=.297;
  semelle(L,bassin,['Idle_Loop','Idle_No_Loop','Idle_Talking_Loop'].includes(nom));
  return {L,bassin};
}

const revue=process.argv.includes('--revue');
const choix=revue?candidats:['Idle_Loop','Idle_Talking_Loop','Idle_No_Loop','Sitting_Idle_Loop','Sitting_Talking_Loop','Crouch_Idle_Loop','Walk_Loop','Walk_Formal_Loop','Walk_Carry_Loop'];
const morceaux=[];
const entier=n=>morceaux.push(Buffer.from(new Uint32Array([n]).buffer));
const chaine=s=>{entier(s.length);morceaux.push(Buffer.from(s));};
entier(indices.length);
for(const i of indices)chaine(OS[i][0]);
function ecrire(nom,duree,poses,reflet) {
  chaine(nom+(reflet?'_M':''));
  entier(poses.length);
  const valeurs=[duree];
  for(const {bassin:p,L} of poses) {
    valeurs.push(reflet?p.x:-p.x,p.y,-p.z);
    for(const i of indices) {
      const q=tourner(L[reflet?miroir[i]:i]);
      valeurs.push(q.x,reflet?-q.y:q.y,reflet?-q.z:q.z,q.w);
    }
  }
  morceaux.push(Buffer.from(new Float32Array(valeurs).buffer));
}
for(const nom of choix) {
  const {duree}=series.find(s=>s.clips[nom]).clips[nom];
  const n=Math.round(30*duree);
  const poses=Array.from({length:n+1},(_,i)=>convertir(nom,i*duree/n));
  if(nom==='Walk_Carry_Loop'){
    // Les deux mains soutiennent la même charge souple. Garder la prise
    // du premier appui et une petite part de la variation entre les mains.
    const reference=poses[0].L;
    for(const {L} of poses)
      for(const i of indices)
        if((i>=8&&i<28)||(i>=32&&i<52)||i>=65)L[i]=reference[i].clone().slerp(L[i],.032);
  }
  for(const reflet of [false,true])ecrire(nom,duree,poses,reflet);
  if(nom==='Idle_Loop'||nom==='Idle_No_Loop') {
    // La carrure du porteur écarte déjà les poignets de six centimètres.
    const forts=Array.from({length:n+1},(_,i)=>convertir(nom,i*duree/n,true));
    for(const reflet of [false,true])ecrire(nom+'_fort',duree,forts,reflet);
  }
  if(nom==='Walk_Loop') {
    for(const melange of [.25,.5,.75]) {
      const pas=poses.map(({L,bassin},i)=>{
        const autre=convertir('Walk_Formal_Loop',i*duree/n);
        const q=L.map((v,j)=>v.clone().slerp(autre.L[j],melange));
        if(melange===.25){
          for(const j of [28,52]) {
            const tibia=produit(q[j],q[j+1]);
            q[j]=dose(q[j],.84);
            q[j+1]=dose(q[j+1],.84);
            q[j+2]=relatif(produit(q[j],q[j+1]),produit(tibia,q[j+2]));
          }
        }
        const p=bassin.clone().lerp(autre.bassin,melange);
        semelle(q,p);
        return {L:q,bassin:p};
      });
      for(const reflet of [false,true])ecrire('marche_'+Math.round(100*melange),duree,pas,reflet);
    }
  }
}
writeFileSync(new URL('./transfert.bin',import.meta.url),Buffer.concat(morceaux));
console.log(choix.length,'prises transférées');
