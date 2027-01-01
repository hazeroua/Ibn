// Rayons à hauteur d'œil. Les triangles sont ceux du moteur APRÈS découpe,
// compression et placement. Un dos se reconnaît au signe du déterminant.
import {monde} from './dessin.mjs';
const cle=(x,z)=>x+z*1048576;
const bati=s=>s.matiere==='bati'||s.matiere.startsWith('mosquee')||s.nom.startsWith('../')&&!['laine','camp'].includes(s.matiere);

export function examiner(d,parcours,lieu,signaler,scene){
  const cases=new Map(),lots=[],noms=[],limites=[];
  const dehors=new Set();
  let total=0,F,faces=0;
  const [x0,z0,x1,z1]=lieu.bornes;
  // Des cellules horizontales de 1 m et un test vertical avant le calcul barycentrique.
  for(const s of d.surfaces()){
    if(!bati(s))continue;
    const nom=noms.push(s.nom)-1,p=monde(s),I=s.I;
    const coutures=new Map(),verticales=new Map(),soudures=new Map(),ids=new Int32Array(p.length/3);
    for(let i=0;i<ids.length;i++){
      const k=(Math.round(p[3*i]*500)*65536+Math.round(p[3*i+1]*500))*2097152+Math.round(p[3*i+2]*500);
      if(!soudures.has(k))soudures.set(k,i);
      ids[i]=soudures.get(k);
    }
    const bord=(a,b)=>{
      if(Math.abs(p[a+1]-p[b+1])<.001||Math.hypot(p[a]-p[b],p[a+2]-p[b+2])>.015)return;
      const x=ids[a/3],y=ids[b/3],k=Math.min(x,y)*ids.length+Math.max(x,y);
      if(!coutures.has(k))coutures.set(k,[a,b]);else coutures.set(k,null);
    };
    for(let i=0;i<I.length;i+=3){
      const a=3*I[i],b=3*I[i+2],c=3*I[i+1];
      bord(a,b);bord(b,c);bord(c,a);
      const x=p[a],y=p[a+1],z=p[a+2];
      const u=p[b]-x,v=p[b+1]-y,w=p[b+2]-z,U=p[c]-x,V=p[c+1]-y,W=p[c+2]-z;
      const nx=v*W-w*V,ny=w*U-u*W,nz=u*V-v*U,aire=nx*nx+ny*ny+nz*nz;
      if(aire<1e-10)continue;
      const f=total++,o=(f&65535)*16;
      if(!o){F=new Float32Array(65536*16);lots.push(F);}
      F[o]=x;F[o+1]=y;F[o+2]=z;F[o+3]=u;F[o+4]=v;F[o+5]=w;
      F[o+6]=U;F[o+7]=V;F[o+8]=W;F[o+9]=nx;F[o+10]=ny;F[o+11]=nz;
      F[o+12]=Math.min(y,y+v,y+V);F[o+13]=Math.max(y,y+v,y+V);
      F[o+14]=nom;F[o+15]=Math.sqrt(aire)*.5;
      for(let j=Math.floor(Math.min(x,x+u,x+U));j<=Math.floor(Math.max(x,x+u,x+U));j++)
        for(let k=Math.floor(Math.min(z,z+w,z+W));k<=Math.floor(Math.max(z,z+w,z+W));k++){
          const id=cle(j,k);
          let l=cases.get(id);
          if(!l){l=[];cases.set(id,l);}
          l.push(f);
          if(j<x0||j>x1||k<z0||k>z1)dehors.add(id);
        }
    }
    for(const bord of coutures.values())if(bord){
      const [a,b]=bord,h=Math.abs(p[a+1]-p[b+1]);
      // Une tranche pleine face à une suite de marches ou à un
      // chanfrein découpé en tronçons n'est pas une ouverture.
      const k=cle(Math.round(p[a]*500),Math.round(p[a+2]*500));
      if(!verticales.has(k))verticales.set(k,[]);
      verticales.get(k).push([p[a],Math.min(p[a+1],p[b+1]),p[a+2],h,nom]);
    }
    for(const l of verticales.values())for(const e of l) {
      if(e[3]<1.6)continue;
      const y=e[1]+1.57;
      if(l.some(t=>t!==e&&t[1]-.002<=y&&y<=t[1]+t[3]+.002))continue;
      limites.push(e);
    }
  }
  let cible=-1,face=0,rayons=0;
  function rayon(x,y,z,dx,dy,dz,max){
    rayons++;
    let t=max,fin=max;
    cible=-1;
    const X=x+dx*max,Z=z+dz*max;
    for(let i=Math.floor(Math.min(x,X));i<=Math.floor(Math.max(x,X));i++)
      for(let j=Math.floor(Math.min(z,Z));j<=Math.floor(Math.max(z,Z));j++){
        const l=cases.get(cle(i,j));
        if(!l)continue;
        for(let k=0;k<l.length;k++){
          const f=l[k],T=lots[f>>>16],o=(f&65535)*16;
          if(T[o+12]>y+Math.max(0,dy*fin)||T[o+13]<y+Math.min(0,dy*fin))continue;
          const det=dx*T[o+9]+dy*T[o+10]+dz*T[o+11];
          if(Math.abs(det)<.000001)continue;
          const a=T[o]-x,b=T[o+1]-y,c=T[o+2]-z;
          const r=(a*T[o+9]+b*T[o+10]+c*T[o+11])/det;
          if(r<.005||r>=fin)continue;
          const h=b*dz-c*dy,m=c*dx-a*dz,n=a*dy-b*dx;
          const u=(h*T[o+6]+m*T[o+7]+n*T[o+8])/det,v=-(h*T[o+3]+m*T[o+4]+n*T[o+5])/det;
          if(u>=-.000001&&v>=-.000001&&u+v<=1.000001){
            t=det>0?-r:r;fin=r;cible=T[o+14];face=f;
          }
        }
      }
    return t;
  }
  const alertes=new Map();
  function note(type,x,y,z,nom,q,extra){
    const id=[type,nom,Math.round(x),Math.round(y),Math.round(z)].join('/');
    const a=alertes.get(id);
    if(!a||q>a[5])alertes.set(id,[type,noms[nom],x,y,z,q,extra]);
  }
  const vues=new Set();
  let stations=0;
  function sonde(x,y,z,i){
    stations++;
    const a=(i%47)*2.39996323,dx=Math.sin(a),dz=Math.cos(a);
    const dy=(i%7-2)*.31;
    const v=y+1.57;
    const t=rayon(x,v,z,dx,dy,dz,2.85);
    if(t<0&&!vues.has(face)){
      vues.add(face);
      const T=lots[face>>>16],o=(face&65535)*16;
      note("dos",x-t*dx,v-t*dy,z-t*dz,cible,T[o+15],[x,v,z,...T.slice(o+9,o+12)].map(q=>+q.toFixed(4)));
    }
  }
  parcours.sonder(sonde);
  const proches=new Set();
  for(const k of dehors)for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)proches.add(k+cle(a,b));
  const dehorsLibre=(x,y,z)=>sonde(x,y,z,stations);
  for(const k of proches){
    const j=Math.round(k/1048576),i=k-j*1048576;
    for(let a=0;a<4;a++)for(let b=0;b<4;b++){
      const x=i+.125+a*.25,z=j+.125+b*.25;
      parcours.sonderPays(x,z,dehorsLibre);
    }
  }
  // Sonder les deux lèvres d'une rive depuis huit directions. Une rive
  // masquée, un joint en T et une arête fermée donnent deux impacts voisins.
  for(const [x,y,z,h,nom] of limites){
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4+.14,u=Math.sin(a),v=Math.cos(a);
      const X=x-u*.84,Z=z-v*.84;
      const Y=y;
      if(!parcours.accessible(X,y,Z))continue;
      if(Y+1.57<y||Y+1.57>y+h)continue;
      const l=rayon(X+v*.024,Y+1.57,Z-u*.024,u,0,v,1.3);
      if(Math.abs(Math.abs(l)-.84)>.081)continue;
      const r=rayon(X-v*.024,Y+1.57,Z+u*.024,u,0,v,1.3);
      if(Math.abs(r)>.99||l*r<0){
        // La menuiserie et le retour de l'arc sont des séries distinctes
        // du mur. Reprendre LES DEUX rayons sur l'ensemble effectivement
        // dessiné pour distinguer une rive libre d'un jambage habillé.
        if(scene){
          const gauche=scene(X+v*.024,Y+1.57,Z-u*.024,u,0,v,1.3,true);
          const droite=scene(X-v*.024,Y+1.57,Z+u*.024,u,0,v,1.3,true);
          if(gauche>=0&&droite>=0&&gauche<.99&&droite<.99)continue;
        }
        note("rive",x,y+1.57,z,nom,h);break;
      }
    }
  }
  for(const a of alertes.values())signaler(...a);
  console.log(stations,'stations,',rayons,'rayons,',total,'triangles de bâti,',limites.length,'arêtes candidates');
}
