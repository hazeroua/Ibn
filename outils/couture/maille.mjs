// Lecture des données compactes de relever_couches. Les quatre visages
// partagent une maille de laine, jamais la géométrie des mains.
import {readFileSync} from 'node:fs';
export function lire(chemin) {
  const b=readFileSync(chemin);
  let k=0;
  const nombre=()=>b.readUInt32LE((k+=4)-4);
  const tableau=(n,type=Float32Array)=>new type(b.buffer,b.byteOffset+(k+=n*4)-n*4,n);
  const version=nombre(),contacts=version===0x47495232,nb=contacts?nombre():version,os=nombre();
  function surface(){
    const n=nombre(),nt=nombre(),formes=nombre();
    const p=tableau(n*3),uv=tableau(n*2),pli=tableau(n*2),tons=contacts?tableau(n):null,liens=tableau(n*4,Int32Array),poids=tableau(n*4),faces=tableau(nt,Int32Array);
    const cibles=Array.from({length:formes},()=>tableau(n*3));
    return {n,p,uv,pli,tons,liens,poids,faces,cibles,points:new Float32Array(3*n)};
  }
  const habit=surface(),portraits=Array.from({length:nb},surface),repos=tableau(os*3);
  const largeur=9+os*12+(contacts?44:0);
  if((b.length-k)%(4*largeur))throw Error("Pose incomplète "+chemin);
  const poses=Array.from({length:(b.length-k)/(4*largeur)},()=>tableau(largeur));
  return {habit,portraits,repos,poses,contacts};
}
export function os(r,v,i){
  const k=9+12*i,x=r[3*i],y=r[3*i+1],z=r[3*i+2];
  return [0,1,2].map(j=>v[k+j]*x+v[k+j+3]*y+v[k+j+6]*z+v[k+j+9]);
}
export function animer(m,v,indices=m.indices){
  const {p,liens,poids,cibles,points}=m;
  for(let j=0;j<(indices?indices.length:m.n);j++){
    const i=indices?indices[j]:j,k=3*i;
    const a=p[k],b=p[k+1],c=p[k+2];
    let x=a,y=b,z=c;
    for(let s=0;s<cibles.length;s++){
      const f=v[s+3],q=cibles[s];
      if(f>0){x+=f*(q[k]-a);y+=f*(q[k+1]-b);z+=f*(q[k+2]-c)}
    }
    let X=0,Y=0,Z=0;
    for(let t=4*i;t<4*i+4;t++){
      const f=poids[t];
      if(f===0)continue;
      const h=12*liens[t]+9;
      X+=f*(x*v[h]+y*v[h+3]+z*v[h+6]+v[h+9]);
      Y+=f*(x*v[h+1]+y*v[h+4]+z*v[h+7]+v[h+10]);
      Z+=f*(x*v[h+2]+y*v[h+5]+z*v[h+8]+v[h+11]);
    }
    points[k]=X;points[k+1]=Y;points[k+2]=Z;
  }
  return points;
}
