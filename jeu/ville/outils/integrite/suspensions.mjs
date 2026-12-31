import {decouper,limites} from './dessin.mjs';
// Travail une seule fois dans le repère du prototype. Les variantes
// proches et lointaines ont des indices et des dimensions différents.
export function suspendre(source,lire) {
  const partages={}, affectations={};
  source.formes.forEach(({nom,f},id)=>{
    if(!['verdure','vannerie_m','cages_m'].includes(nom))return;
    const P=lire(f.pos),I=new Int32Array(P.buffer,P.byteOffset+f.ind[0]-f.pos[0],3*f.tri);
    const groupes=decouper({P,I}).map(g=>({...g,...limites(g.ids,P)}));
    const corrections=[];
    if(nom==='verdure'){
      // Rattacher les feuilles isolées à la ramure la plus proche en
      // déplaçant la feuille entière. Conserver la courbure et les UV.
      const fixes=groupes.filter(g=>g.faces.length>4);
      const libres=new Set(groupes.filter(g=>g.faces.length<=4));
      const distance=(a,b)=>Math.max(a.x-b.X,b.x-a.X,0)**2+Math.max(a.y-b.Y,b.y-a.Y,0)**2+Math.max(a.z-b.Z,b.z-a.Z,0)**2;
      for(let debut=0;libres.size&&debut<fixes.length;){
        const fin=fixes.length;
        for(const a of libres){
          for(let k=debut;k<fin;k++){
            const b=fixes[k],d=distance(a,b);
            if(d<(a.d??Infinity)){a.d=d;a.b=b;}
          }
          if(a.d<.0004){fixes.push(a);libres.delete(a);}
        }
        debut=fin;
        if(fixes.length>fin||!libres.size)continue;
        let a;
        for(const q of libres)if(!a||q.d<a.d)a=q;
        if(!a?.b||a.d>.04)break;
        const b=a.b;
        const offset=(x,X,y,Y)=>Math.max(0,y-X)+Math.min(0,Y-x);
        const dx=offset(a.x,a.X,b.x,b.X),dy=offset(a.y,a.Y,b.y,b.Y),dz=offset(a.z,a.Z,b.z,b.Z);
        for(const j of a.ids)corrections.push(j/3,P[j]+dx,P[j+1]+dy,P[j+2]+dz);
        a.x+=dx;a.X+=dx;a.y+=dy;a.Y+=dy;a.z+=dz;a.Z+=dz;
        fixes.push(a);libres.delete(a);
      }
    }else{
      // Le fil doit finir à l'anse, pas à une hauteur forfaitaire.
      for(const a of groupes){
        if(a.X-a.x>.045||a.Z-a.z>.045||a.Y-a.y<.08)continue;
        let anse,d=.24**2;
        for(const b of groupes){
          if(b===a||b.Y>a.y+.03)continue;
          for(const j of b.ids){
            const r=(P[j]-(a.X+a.x)/2)**2+(P[j+1]-a.y)**2+(P[j+2]-(a.Z+a.z)/2)**2;
            if(r<d){anse=j;d=r;}
          }
        }
        if(anse===undefined)continue;
        for(const j of a.ids){
          const q=(a.Y-P[j+1])/(a.Y-a.y);
          corrections.push(j/3,P[j]+q*(P[anse]-(a.X+a.x)/2),P[j+1]+q*(P[anse+1]-a.y),P[j+2]+q*(P[anse+2]-(a.Z+a.z)/2));
        }
      }
    }
    if(!corrections.length)return;
    partages[id]=corrections;
    source.poses.forEach((l,k)=>{if(l.f===id)affectations['Decors/p'+(source.decors.length+k+1)]=id;});
  });
  return {partages,affectations};
}

