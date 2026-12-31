// node controle_membres.mjs <dossier data de MakeHuman>
import { readFileSync,writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { OS,J,RANG,deployer } from './squelette.mjs';
import { qAxe,qVec,versJeu,moins,plus,fois,long } from './maths.mjs';
import { charger,incarner } from './chair.mjs';
import { GENS } from './gens.mjs';
import { membres } from './membres.mjs';
import { simplifier } from '../../../outils/simplifier.mjs';
import assert from 'node:assert/strict';
const dossier=process.argv[2]||process.env.MH_DATA;
const mh=charger(dossier),photos={},bilan=[];
const lire=(p,i)=>Array.from(p.subarray(3*i,3*i+3));
// Module virtuel sans fichier de repli. Aucun accès aux fonctions d'écriture du catalogue.
const virtuel=new URL('./membres_constructeur_virtuel.mjs',import.meta.url).href;
const original=readFileSync(new URL('./exporter_personnages_three.mjs',import.meta.url),'utf8');
const finBloc=original.indexOf('const corps={');
assert(finBloc>0);
const prefixe=original.slice(0,original.indexOf(';',finBloc)+1)
  .replace(/^if \(!selection\) writeFileSync.*$/m,'')
  .replace(/^mkdirSync.*$/m,'').replace(/^  if \(!filtre\) writeFileSync.*$/m,'').replace(/^} else if \(!filtre\) writeFileSync.*$/m,'}')
  .replace('import { readFileSync, writeFileSync }','import { readFileSync }')
  .replace(/^import \{ mkdirSync .*$/m,'')
  .replace(/const mesure = noms.includes.*;/,'const mesure=false;')
  .replace('const peau = teinte(personnage.peau);',`
    personnage.manches.longue=false;
    personnage.robe.bas=.445;
    personnage.jambes.nues=true;
    delete personnage.jambes.bottes;
    const peau=teinte(personnage.peau);`);
assert(!/writeFile|mkdirSync|ecrire\(/.test(prefixe));
registerHooks({resolve(nom,c,suivant){
  if(nom.startsWith(virtuel))return {url:nom,shortCircuit:true};
  return suivant(nom,c);
},load(url,c,suivant){
  if(!url.startsWith(virtuel))return suivant(url,c);
  return {source:prefixe+'globalThis.examiner(nom,personnage,corps,index,fin,(d,f)=>{habillerCorps(d,f,d.matieres.length,personnage,graine);return sculpter(d,f,debutTete,tete,personnage,teinte,os.get("tete"),yeux);});}',format:'module',shortCircuit:true};
}});
const sections=new WeakMap();
const reperes={epaule:1.305,biceps:1.181,coude:1.109,avantBras:1.054,poignet:.916,mollet:.375,cheville:.135};
const angles=[[0,0],[45,0],[90,0],[0,90],[0,130]];
globalThis.examiner=examiner;
for(const mode of ['--base','--fin']){
  process.argv.splice(2,Infinity,mode,'^(garcon|paysan|porteur)_ceinte_0$');
  await import(virtuel+'?'+mode);
}
for(const [i,nom] of ['garcon','porteur','paysan','coude'].entries()){
  const blocs=photos[nom];
  assert(blocs);
  writeFileSync(new URL('sortie/membres'+(i+1)+'.bin',import.meta.url),Buffer.concat(blocs));
}
writeFileSync(new URL('sortie/membres.json',import.meta.url),JSON.stringify(bilan,null,2));
function pose(d,leve,pli){
  const L=OS.map(()=>[0,0,0,1]);
  for(const [nom,angle,axe] of [['bras',leve,[0,0,1]],['avantBras',-pli,[1,0,0]],
      ['deltoide',leve/2,[0,0,1]],['coude',-pli/2,[1,0,0]]])
    L[RANG[nom+'G']]=qAxe(axe,angle*Math.PI/180);
  const {p,q}=deployer({L,bassin:J.bassin});
  const P=new Float32Array(d.p.length);
  d.matieres.forEach((_,i)=>{
    const v=versJeu(lire(d.p,i));
    let somme=[0,0,0];
    for(let k=i*4;k<i*4+4;k++)if(d.poids[k]){
      const o=d.osJeu[k];
      somme=plus(somme,fois(plus(p[o],qVec(q[o],moins(v,OS[o][2]))),d.poids[k]));
    }
    P.set(versJeu(somme),3*i);
  });
  return P;
}
// Longueur des segments d'intersection du corps dense, sans rééchantillonnage.
function reference(h,y){
  let total=0;
  for(const f of mh.tris){
    const l=[];
    for(let k=0;k<3;k++){
      const i=f[k],j=f[(k+1)%3],a=h.P[3*i+1],b=h.P[3*j+1];
      if((a>y)===(b>y))continue;
      const t=(y-a)/(b-a);
      l.push(plus(fois(lire(h.P,i),1-t),fois(lire(h.P,j),t)));
    }
    if(l.length!==2||l[0][0]<0)continue;
    if(y>.6&&!f.some(i=>mh.poids[i].some(([o,w])=>/^(bras|avantBras|radius|main)G/.test(OS[o][0])&&w>.35)))continue;
    total+=long(moins(...l));
  }
  return total;
}

function enregistrer(nom,d,pli){
  const pos=pose(d,pli?23:9,pli?112:0);
  const a=[new Int32Array([d.matieres.length,d.index.length]),pos,d.couleurs,d.index];
  (photos[nom]??=[]).push(...a.map(v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength)));
}

// Le plan est défini au repos. Les mêmes points barycentriques sont suivis
// quand le bras tourne, même si le cercle ne reste pas tout à fait plan.
function trianglesDe(d,zone){
  let liste=sections.get(d);
  if(!liste){
    liste={0:[],9:[]};
    for(let k=0;k<d.index.length;k+=3){
      const f=lire(d.index,k/3),piece=d.couture[f[0]*3];
      if(!liste[piece]||!f.every(i=>d.matieres[i]===16&&d.couture[3*i]===piece&&d.p[3*i]<0))continue;
      const y=f.map(i=>d.p[3*i+1]);
      liste[piece].push({f,bas:Math.min(...y),haut:Math.max(...y)});
    }
    sections.set(d,liste);
  }
  return liste[zone];
}
function coupe(d,y){
  const segments=[],degre=new Map();
  const zone=y<.60?9:0;
  for(const {f,bas,haut} of trianglesDe(d,zone)){
    if(y<bas||y>=haut)continue;
    const points=[];
    for(let j=0;j<3;j++){
      const a=f[j],b=f[(j+1)%3],h=d.p[3*a+1],g=d.p[3*b+1];
      if((h>y)===(g>y))continue;
      const t=(y-h)/(g-h);
      points.push(p=>plus(fois(lire(p,a),1-t),fois(lire(p,b),t)));
      const cle=Math.min(a,b)*d.matieres.length+Math.max(a,b);
      degre.set(cle,(degre.get(cle)||0)+1);
    }
    if(points.length===2)segments.push(points);
  }
  if(!segments.length)return null;
  const ferme=[...degre.values()].every(n=>n===2);
  return {ferme,tour:p=>segments.reduce((s,[u,v])=>s+long(moins(u(p),v(p))),0)};
}
function mesures(d,h){
  const poses=angles.map(l=>pose(d,...l));
  const resultats={};
  let mini=1;
  for(const [nom,y] of Object.entries(reperes)){
    const c=coupe(d,y);
    resultats[nom]={y,source_mm:Math.round(1000*reference(h,y))};
    if(c){
      const tour=c.tour(d.p);
      Object.assign(resultats[nom],{mm:Math.round(1000*tour),ferme:c.ferme,
        poses_mm:poses.map(p=>Math.round(1000*c.tour(p)))});
    }else resultats[nom].couvert=true;
  }
  for(let mm=912;mm<=1182;mm+=2){
    const c=coupe(d,mm/1000);
    if(!c)continue;
    assert(c.ferme,'Tour ouvert à '+mm);
    const repos=c.tour(d.p);
    mini=Math.min(mini,...poses.map(p=>c.tour(p)/repos));
  }
  return {resultats,mini};
}
function examiner(nom,t,d,index,fin,finaliser){
  if(fin)d=finaliser(d,index);
  else{
    d.index=index;
    const faces=Array.from({length:index.length/3},(_,j)=>lire(index,j));
    const lod=simplifier(faces,[d.p],[1450,750],i=>d.matieres[i]===19?.01:d.p[3*i+1]<.22||d.couture[3*i]===2?2:1);
    d.lod0=Int32Array.from(lod[0].flat());
    d.lod1=Int32Array.from(lod[1].flat());
  }
  const origine=structuredClone(d),h=incarner(GENS[nom].m);
  const debut=process.cpuUsage();
  const n=membres(d,t,GENS[nom],dossier);
  const temps=process.cpuUsage(debut),ms=(temps.user+temps.system)/1000;
  assert.equal(d.p.length,n*3);
  for(const [k,v] of Object.entries(d)){
    assert(v.every(Number.isFinite),k);
    if(k==='index'||k.startsWith('lod'))assert(v.every(i=>i>=0&&i<n));
    else assert.equal(v.length/n,origine[k].length/origine.matieres.length,k);
  }
  for(let i=0;i<n;i++)if(d.matieres[i]===16){
    let poids=0;
    for(let j=4*i;j<4*i+4;j++)poids+=d.poids[j];
    // Les poids des mains et du visage sont quantifiés sur huit bits.
    assert(Math.abs(poids-1)<2.1/255);
  }

  // Les coordonnées de repos du visage sont aussi ses coordonnées de peinture.
  // Comparer par valeur car ranger renumérote les sommets après la découpe.
  const conserves=r=>{
    const l=[];
    for(const i of new Set(r.index)){
      const [x,y]=lire(r.p,i);
      if(r.matieres[i]<16||r.matieres[i]>=17||r.couture[3*i]>=1)continue;
      if(y>=1.517||y>.59&&y<=.912&&Math.abs(x)>.09)
        l.push([x,y,r.p[3*i+2],...lire(r.couleurs,i),...r.repos.subarray(i*4,i*4+4),
          ...r.osJeu.subarray(i*4,i*4+4),...r.poids.subarray(i*4,i*4+4)].join('/'));
    }
    return l.sort();
  };
  assert.deepEqual(conserves(d),conserves(origine));
  const avant=mesures(origine,h),maintenant=mesures(d,h);
  const triangles=r=>['index','lod0','lod1','lod2','lod3','lod4'].filter(k=>r[k]).map(k=>r[k].length/3);
  const initial=triangles(origine),final=triangles(d);
  assert(final.every((n,i)=>n<=initial[i]));
  console.log(nom,fin,Math.round(ms),initial,final,maintenant.mini);
  console.log(Object.keys(reperes).map(k=>k+' '+[avant.resultats[k].mm,maintenant.resultats[k].mm,maintenant.resultats[k].source_mm].join('/')).join(' '));
  assert(maintenant.mini>=.85);
  for(const r of Object.values(maintenant.resultats))assert(r.couvert||r.ferme);
  // Manche relevée uniquement dans cette copie de contrôle, jamais écrite.
  // L'ancien bras s'arrêtait à 1,235 m. Il n'avait aucun tour au deltoïde.
  const essai=structuredClone(origine);
  for(let i=0;i<essai.matieres.length;i++)if(essai.couture[i*3]===2)
    essai.p[3*i+1]=Math.max(1.29,essai.p[3*i+1]);
  membres(essai,t,GENS[nom],dossier);
  const deltoide=coupe(essai,reperes.epaule);
  assert(deltoide?.ferme);
  const epaule_mm=angles.map(l=>Math.round(1000*deltoide.tour(pose(essai,...l))));
  console.log('Deltoïde, manche relevée',epaule_mm);
  assert(Math.min(...epaule_mm)>=.85*epaule_mm[0]);
  bilan.push({nom,fin,ms,initial,final,angles,avant,maintenant,epaule_mm});
  if(fin)for(const r of [origine,d]){
    enregistrer(nom,r,0);
    if(nom==='porteur')enregistrer('coude',r,1);
  }
}
