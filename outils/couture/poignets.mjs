// Les lèvres ont leurs propres sommets et UV. Vérifier leurs positions
// après les formes de posture, les rotations du bras et le nuanceur.
import {animer} from './maille.mjs';
import {appliquer} from './capsules.mjs';

export function verifierPoignets(m,exiger){
  const h=m.habit, tours=[], indices=[];
  for(let i=0;i<h.n;i++){
    const u=h.uv[2*i],v=h.uv[2*i+1];
    if(u<=0||u>=.383||v<.818||v>.821)continue;
    if(!tours.length||tours.at(-1).at(-1)!==i-1)tours.push([]);
    tours.at(-1).push(i);
  }
  if(tours.length!==2||tours.some(r=>r.length<8)){
    exiger(false,'bord de manche absent');
    return;
  }
  // Les doubles de couture doivent tous être raccordés aux deux
  // triangles du rembord, indépendamment de la diagonale du patron.
  const aretes=new Set();
  for(let i=0;i<h.faces.length;i+=3){
    for(let k=0;k<3;k++){
      const a=h.faces[i+k],b=h.faces[i+(k+1)%3];
      aretes.add(Math.min(a,b)*h.n+Math.max(a,b));
    }
  }
  for(const r of tours){
    const base=r.at(-1)+1;
    let soude=true,independant=true;
    for(let j=0;j<r.length;j++){
      const a=r[j],b=base+3*j;
      const bras=h.liens[4*a];
      if(bras!==10&&bras!==34)independant=false;
      for(const i of [a,b,b+1,b+2]){
        for(let k=4*i;k<4*i+4;k++){
          if(h.poids[k]>.0001&&h.liens[k]!==bras&&h.liens[k]!==bras+1)independant=false;
        }
      }
      if(!aretes.has(b*h.n+b+1)||!aretes.has((b+1)*h.n+b+2))soude=false;
      if(j===0)continue;
      if(!aretes.has((a-1)*h.n+a))soude=false;
      for(let i=b;i<=b+2;i++)if(!aretes.has((i-3)*h.n+i))soude=false;
    }
    exiger(soude,'arête manquante au poignet');
    exiger(independant,'la paume entraîne la manche');
    indices.push(...r);
    for(let i=0;i<3*r.length;i++)indices.push(base+i);
  }
  let fente=0,epaisseur=Infinity,retrait=Infinity;
  for(const pose of m.poses){
    const p=animer(h,pose,indices);
    appliquer(h,pose,indices);
    for(const r of tours){
      const debut=r.at(-1)+1;
      let x=0,y=0,z=0;
      for(let j=1;j<r.length;j++){
        const a=3*r[j];
        x+=p[a];y+=p[a+1];z+=p[a+2];
      }
      const n=r.length-1;
      x/=n;y/=n;z/=n;
      const ecart=(a,b)=>Math.hypot(p[a]-p[b],p[a+1]-p[b+1],p[a+2]-p[b+2]);
      for(let j=0;j<=n;j++){
        const a=3*r[j],b=3*(debut+3*j);
        fente=Math.max(fente,ecart(a,b));
        if(j===n){
          for(let k=0;k<9;k+=3)fente=Math.max(fente,ecart(b+k,3*debut+k));
        }
        const dx=p[a]-x,dy=p[a+1]-y,dz=p[a+2]-z;
        const rayon=Math.hypot(dx,dy,dz);
        const dedans=i=>((p[a]-p[i])*dx+(p[a+1]-p[i+1])*dy+(p[a+2]-p[i+2])*dz)/rayon;
        epaisseur=Math.min(epaisseur,dedans(b+3));
        retrait=Math.min(retrait,dedans(b+6));
      }
    }
  }
  exiger(fente<.0002,'couture ouverte au poignet',fente);
  exiger(epaisseur>.001,'galon retourné',epaisseur);
  exiger(retrait>.003,'doublure saillante',retrait);
}
