import {terrain as reliefPays} from '../three/relief.mjs';
import fs from 'node:fs';
export function lire(prefixe,source) {
  const d=JSON.parse(fs.readFileSync(prefixe+'.json')),b=fs.readFileSync(prefixe+'.bin');
  const tableau=(o,n,type=Float32Array)=>new type(b.buffer,o+b.byteOffset,n);
  const noms=new Map();
  let i=0;
  for(const s of source.series)for(const l of s.lots)noms.set('Series/s'+(++i),s.nom.split('|')[0]);
  i=0;
  for(const q of source.decors)noms.set('Decors/d'+(++i),q.nom);
  for(const l of source.poses)noms.set('Decors/p'+(++i),source.formes[l.f].nom);
  const sol=d.nappes.find(a=>a.length===7);
  const rue=sol?hauteurs(...sol):()=>source.sol;
  const dehors= d.relief ? reliefPays() : null;
  const terrain=(x,z)=>{
    const h=rue(x,z);
    return Number.isFinite(h)||!dehors?h:dehors(x,z);
  };
  function hauteurs(o,w,h,x,y,z,e){
    const t=tableau(o,w*h);
    return (X,Z)=>{
      const u=Math.round((X-x)/e+(w-1)/2),v=Math.round((Z-z)/e+(h-1)/2);
      if(u<0||u>=w||v<0||v>=h)return NaN;
      return y+e*t[u+v*w];
    };
  }
  function* surfaces(loin=false){
    for(const [nom,debut,faces,T,place,pas,n,,,entree,,,simple] of d.lots){
      if((debut>0||nom.startsWith("Series/")&&(simple??entree>0))!==loin)continue;
      for(const [matiere,offset,N,L] of faces){
        if(!N||place>=0&&!pas)continue;
        const P=tableau(offset,N*3),I=L?tableau(offset+12*N,L,Int32Array):Int32Array.from({length:N},(_,i)=>i);
        const origine=noms.get(nom.replace(/_haut$/,''))||matiere||nom.split('/')[0];
        for(let j=0;j<n;j++){
          const m=place<0?T:tableau(place+4*j*pas,12);
          const x=m[3]+(place<0?0:T[3]),y=m[7]+(place<0?0:T[7]),z=m[11]+(place<0?0:T[11]);
          yield {P,I,m,x,y,z,offset,matiere,nom,origine,j,pavage:matiere==='menu'?terrain:null};
        }
      }
    }
  }
  function matrice(l,i) {
    return l[4]<0?l[3]:tableau(l[4]+4*i*l[5],12);
  }
  return {...d,terrain,surfaces,matrice,solPays:dehors,cintres:(d.cintres??[]).map(([o,n])=>tableau(o,3*n))};
}
export function racine(parents,i){
  while(parents[i]!==i)i=parents[i]=parents[parents[i]];
  return i;
}
// Souder également les coutures de normales et de couleur. L'indice
// graphique n'est pas un indice topologique.
export function decouper({P,I}){
  const n=P.length/3,parents=new Int32Array(n),sommets=new Map();
  for(let i=0;i<n;i++){
    const cle=(Math.round(P[i*3]*1000)*262144+Math.round(P[i*3+1]*1000))*262144+Math.round(P[i*3+2]*1000);
    const k=sommets.get(cle);
    parents[i]=k??i;
    if(k===undefined)sommets.set(cle,i);
  }
  for(let i=0;i<I.length;i+=3){
    const a=racine(parents,I[i]);
    parents[racine(parents,I[i+1])]=a;
    parents[racine(parents,I[i+2])]=a;
  }
  const groupes=new Map();
  for(let i=0;i<I.length;i+=3){
    const a=racine(parents,I[i]);
    let q=groupes.get(a);
    if(!q){q={ids:[],faces:[]};groupes.set(a,q);}
    q.faces.push(i);
  }
  for(let i=0;i<n;i++)groupes.get(racine(parents,i))?.ids.push(i*3);
  return [...groupes.values()];
}
export function monde({P,m,x,y,z,pavage}) {
  const p=new Float32Array(P.length);
  for(let i=0;i<P.length;i+=3){
    const a=P[i],b=P[i+1],c=P[i+2];
    p[i]=m[0]*a+m[1]*b+m[2]*c+x;
    p[i+1]=m[4]*a+m[5]*b+m[6]*c+y;
    p[i+2]=m[8]*a+m[9]*b+m[10]*c+z;
  }
  // menu.gdshader reconstruit chaque brin sur le pavage, à sa pleine
  // taille de près. Ne pas réutiliser l'altitude de l'ancien semis.
  if(pavage){
    const L=Math.hypot(m[1],m[5],m[9]);
    if(L>1e-8)for(let i=0;i<p.length;i+=3){
      const h=((p[i]-x)*m[1]+(p[i+1]-y)*m[5]+(p[i+2]-z)*m[9])/L;
      const t=Math.max(0,Math.min(1,(h-.004)/.01));
      const sol=pavage(p[i],p[i+2]);
      if(Number.isFinite(sol))p[i+1]=sol+h-.002-.004*t*t*(3-2*t);
    }
  }
  return p;
}
export function limites(ids,p){
  let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
  for(const i of ids){
    x=Math.min(x,p[i]);y=Math.min(y,p[i+1]);z=Math.min(z,p[i+2]);
    X=Math.max(X,p[i]);Y=Math.max(Y,p[i+1]);Z=Math.max(Z,p[i+2]);
  }
  return {x,y,z,X,Y,Z};
}

