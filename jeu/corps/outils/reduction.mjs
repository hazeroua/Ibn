import { reduire } from './quadriques.mjs';
import { budget } from './mannequins.mjs';
import { simplifier } from '../../../outils/simplifier.mjs';

// La seconde position pénalise les diagonales qui relient le flanc à la
// manche en travers de l'aisselle. Elle n'est jamais exportée.
export function reperes(d,habits,renfort=false){
  const garde=new Set(),leve=d.p.slice(),liste=[...new Set(habits.flat())];
  for(const s of [-1,1]){
    let extremite=-1,contour=-1;
    const points=[],bras=[];
    for(const i of liste){
      const x=d.p[3*i]*s,y=d.p[3*i+1],piece=d.couture[3*i];
      if(x<=0)continue;
      // Mesurer le contour au même endroit que les lots distants.
      // Le point extrême du châle peut dépasser celui de la manche.
      if(y>1.31&&y<1.415&&(contour<0||x>s*d.p[3*contour]))contour=i;
      if(piece===2&&y>=1.31&&y<=1.415&&(extremite<0||x>s*d.p[3*extremite]))extremite=i;
      if(piece===1&&y>.6&&y<.94&&x>.09)points.push(i);
      if(piece===2&&Math.abs(y-1.24)<.021)bras.push(i);
      if(piece!==1&&piece!==2)continue;
      let part=0;
      for(let j=4*i;j<4*i+4;j++){
        const os=d.osJeu[j];
        if((os>=9&&os<=12)||(os>=33&&os<=36))part+=d.poids[j];
      }
      leve[3*i]+=s*part*.13;
    }
    // Même réduite à quelques triangles, la ceinture garde ses
    // appuis sur le dos et les flancs, de part et d'autre du nœud.
    const ceinture=liste.filter(i=>d.couture[3*i]===4&&s*d.p[3*i]>0);
    for(const z of [-.055,.055])if(ceinture.length){
      const cout=i=>(d.p[3*i+1]-1.063)**2+(d.p[3*i+2]-z)**2;
      garde.add(ceinture.reduce((a,b)=>cout(a)<cout(b)?a:b));
    }
    // La diagonale du flanc ne doit pas traverser l'avant-bras nu
    // en reliant directement l'épaule au bassin.
    if(liste.some(i=>d.matieres[i]===16&&Math.abs(d.p[3*i])>.09&&d.p[3*i+1]>1.14&&d.p[3*i+1]<1.24)){
      const flanc=liste.filter(i=>d.couture[3*i]===1&&s*d.p[3*i]>.075);
      for(const z of [-.045,.04]){
        const cout=i=>(d.p[3*i+1]-1.228)**2+(d.p[3*i+2]-z)**2;
        if(flanc.length)d.ancre[flanc.reduce((a,b)=>cout(a)<cout(b)?a:b)]=1;
      }
    }
    // La coiffe reste posée sur les tempes, même de loin.
    const coiffe=liste.filter(i=>d.couture[3*i]===8&&s*d.p[3*i]>0&&d.p[3*i+1]>1.55);
    if(coiffe.length){
      const cout=i=>(d.p[3*i+1]-1.60)**2+(d.p[3*i+2]-.01)**2;
      garde.add(coiffe.reduce((a,b)=>cout(a)<cout(b)?a:b));
    }
    if(contour>=0)d.ancre[contour]=1;
    if(extremite>=0)d.ancre[extremite]=1;
    // Garder les quatre génératrices du biceps et le pli de l'aisselle.
    for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1],[.71,.71],[-.71,.71],[.71,-.71],[-.71,-.71]]){
      const cote=i=>u*s*d.p[3*i]+v*d.p[3*i+2]-.5*Math.abs(d.p[3*i+1]-1.24);
      if(bras.length)garde.add(bras.reduce((a,b)=>cote(a)>cote(b)?a:b));
    }
    if(renfort&&bras.length)for(let k=0;k<8;k++){
      const a=(k+.5)*Math.PI/4;
      const cote=i=>Math.cos(a)*s*d.p[3*i]+Math.sin(a)*d.p[3*i+2]-Math.abs(d.p[3*i+1]-1.24);
      garde.add(bras.reduce((a,b)=>cote(a)>cote(b)?a:b));
    }
    for(const y of [.72,.85])for(const z of [-.058,.032]){
      const cout=i=>(d.p[3*i+1]-y)**2+(d.p[3*i+2]-z)**2;
      if(points.length)garde.add(points.reduce((a,b)=>cout(a)<cout(b)?a:b));
    }
  }
  for(const i of liste){
    if(d.couture[3*i]!==1||d.p[3*i+2]>=0)continue;
    const x=Math.abs(d.p[3*i]),y=d.p[3*i+1];
    if(Math.abs(x-.013)<1e-5&&Math.abs(y-1.24)<1e-5)garde.add(i);
  }
  return {formes:[d.p,leve],garde};
}

// Le budget est appliqué sur les indices définitifs, accessoires compris.
export function niveaux(d,{peau,limites,habits,traits,barbe,dents,moyen,lointain,nom}){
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
  // Les manches du mannequin partagent les sommets de la robe.
  const mesure=habits.some(f=>f.some(i=>d.couture[3*i]===2)&&f.some(i=>d.couture[3*i]===1));
  // Les anneaux les plus aplatis ont besoin de directions intermédiaires
  // au dernier niveau. Le quota total de la tenue reste le même.
  const renfort=/^(forgeron_|porteuse_|mere_|tisseuse_|fillette_)/.test(nom);
  const {formes,garde}=mesure?reperes(d,habits,renfort):{formes:[d.p]};
  tetes.splice(4,0,tetes[4]);
  const cibles=nom?budget(nom,true):[11700,5800,2780,1200,664,554];
  const quotas=cibles.map((b,k)=>b-tetes[k].length);
  const corps=reduire(habits,formes,quotas,i=>{
    if(d.lisere[i]===2)return 16;
    const a=Math.abs(d.p[3*i]),y=d.p[3*i+1];
    if(garde?.has(i))return 1e12;
    if(d.couture[3*i]===2&&mesure)return y>1.16?8:4;
    if(d.matieres[i]===16&&a>0.10&&y>0.63&&y<1.07)return 12;
    return y>1.47?2:1;
  },d);
  const budgets=[12000,6000,3000,1300,700,600];
  for(let k=0;k<6;k++){
    const f=tetes[k].concat(corps[k]);
    if(f.length>budgets[k])throw Error('Budget dépassé au niveau '+k+' : '+f.length);
    d[k?'lod'+(k-1):'index']=Int32Array.from(f.flat());
  }
  return ranger(d);
}

export function ranger(d){
  // Les indices les plus lointains occupent le début de chaque attribut.
  const table=new Map();
  for(const k of ['lod4','lod3','lod2','lod1','lod0','index']){
    if(!d[k])continue;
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
