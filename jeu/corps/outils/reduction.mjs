import { simplifier } from '../../../outils/simplifier.mjs';

// Le budget est appliqué sur les indices définitifs, accessoires compris.
export function niveaux(d,{peau,limites,habits,traits,barbe,dents,moyen,lointain}){
  const joints=new Set(limites.flat());
  const poids=i=>{
    const a=Math.abs(d.p[3*i]),y=d.p[3*i+1],z=-d.p[3*i+2];
    if(joints.has(i))return 1e15;
    if(z>0.095&&y>1.59&&y<1.628&&a<0.022)return 7;
    return a>0.068&&z<0.018?1.12:z>0.03?2:1;
  };
  const b=simplifier(barbe,[d.p],[120])[0];
  const [proche,rue]=simplifier(peau,[d.p],[4200-traits.length-barbe.length-dents.length,1500-moyen.length-b.length],poids);
  proche.push(...traits,...barbe,...dents);rue.push(...moyen,...b);
  const tetes=[proche,rue,...simplifier(peau.concat(lointain,barbe),[d.p],[480,180,64],
    i=>-d.p[3*i+2]>0.087?4:1)];
  const corps=simplifier(habits,[d.p],[7500,4300,2300,1020,600,490],i=>{
    const a=Math.abs(d.p[3*i]),y=d.p[3*i+1];
    if(d.matieres[i]===16&&a>0.10&&y>0.63&&y<1.07)return 12;
    return y>1.47?2:1;
  });
  tetes.splice(4,0,tetes[4]);
  const budgets=[12000,6000,3000,1300,700,600];
  for(let k=0;k<6;k++){
    const f=tetes[k].concat(corps[k]);
    if(f.length>budgets[k])throw Error('Budget dépassé au niveau '+k);
    d[k?'lod'+(k-1):'index']=Int32Array.from(f.flat());
  }
  // Les indices les plus lointains occupent le début de chaque attribut.
  const table=new Map();
  for(const k of ['lod4','lod3','lod2','lod1','lod0','index']){
    d[k]=d[k].map(i=>{
      if(!table.has(i)) table.set(i,table.size);
      return table.get(i);
    });
  }
  const capacite=d.matieres.length;
  for(const [k,l] of Object.entries(d)){
    if(k==='index'||k.startsWith('lod'))continue;
    const pas=l.length/capacite;
    const q=new l.constructor(table.size*pas);
    for(const [i,j] of table)q.set(l.subarray(i*pas,(i+1)*pas),j*pas);
    d[k]=q;
  }
  return d;
}
