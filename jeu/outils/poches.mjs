// Cartographie de départ uniquement. Aucun saut, aucune sortie supposée.
// La scène vérifie ensuite chaque poche avec le vrai personnage et Jolt.
import fs from 'node:fs';
const fichier=fs.readFileSync(process.argv[2]),fin=4+fichier.readUInt32LE(0);
const {solides,grille,carte}=JSON.parse(fichier.toString("utf8",4,fin));
const [x0,z0,w,h,pas,sol]=grille;
// Le relief mesuré sous les bassins et les rues vient du HeightMap de Jolt.
const [large,prof,mx,my,mz,echelle]=carte;
function hauteur(x,z){
 if(!large)return sol;
 const i=Math.round((x-mx)/echelle+(large-1)*.5),j=Math.round((z-mz)/echelle+(prof-1)*.5);
 if(i<0||j<0||i>=large||j>=prof)return sol;
 const y=my+fichier.readFloatLE(fin+4*(j*large+i))*echelle;
 return Number.isFinite(y)?y:sol;
}
const W=Math.ceil(w*pas/.16), H=Math.ceil(h*pas/.16), N=W*H, d=.16;
const X=i=>x0+(i%W+.5)*d,Z=i=>z0+((i/W|0)+.5)*d;
const index=(x,z)=>Math.floor((x-x0)/d)+W*Math.floor((z-z0)/d);
const blocs=solides.map(([x,y,z,l,h,p,a,rond])=>({
 x,z,y,haut:y+h, a:l/2,b:p/2,c:Math.cos(a),s:Math.sin(a),rond:rond===1||rond==='rond'
}));
const premier=new Int32Array(N), suivant=new Int32Array(6*N), id=new Int32Array(6*N);
let nb=0;
function touche(b,x,z,r){
 const u=x-b.x,v=z-b.z;
 if(b.rond)return u*u+v*v<(r+b.a)**2;
 const i=Math.max(0,Math.abs(b.c*u-b.s*v)-b.a),j=Math.max(0,Math.abs(b.s*u+b.c*v)-b.b);
 return i*i+j*j<r*r;
}
const secteurs=new Map(),cellule=(x,z)=>Math.floor(x/4)+65536*Math.floor(z/4);
for(let k=0;k<blocs.length;k++){
 const b=blocs[k],rx=Math.abs(b.a*b.c)+Math.abs(b.b*b.s)+.31,rz=Math.abs(b.a*b.s)+Math.abs(b.b*b.c)+.31;
 const x=Math.max(0,Math.floor((b.x-rx-x0)/d)),z=Math.max(0,Math.floor((b.z-rz-z0)/d));
 for(let j=z;j<H&&z0+j*d<=b.z+rz;j++)for(let i=x;i<W&&x0+i*d<=b.x+rx;i++){
  const t=i+W*j;
  if(!touche(b,X(t),Z(t),.2995))continue;
  if(++nb>=id.length)throw Error("Trop de couches");
  id[nb]=k;suivant[nb]=premier[t];premier[t]=nb;
 }
 for(let j=Math.floor((b.z-rz-1)/4);j<=Math.floor((b.z+rz+1)/4);j++)for(let i=Math.floor((b.x-rx-1)/4);i<=Math.floor((b.x+rx+1)/4);i++){
  const cle=i+j*65536;
  if(!secteurs.has(cle))secteurs.set(cle,[]);
  secteurs.get(cle).push(k);
 }
}
// Pour les ponts et les pièces couvertes, conserver chaque étage habitable.
const debut=new Int32Array(N),alt=new Float32Array(3*N),col=new Int32Array(3*N),suite=new Int32Array(3*N);
let n=0;
for(let i=0;i<N;i++){
 const rue=hauteur(X(i),Z(i));
 for(let j=premier[i];;j=suivant[j]){
  const y=j?blocs[id[j]].haut:rue;
  let libre=y>=rue-.02;
  for(let k=premier[i];libre&&k;k=suivant[k]){
   const b=blocs[id[k]];
   if(b.y<y+1.74&&b.haut>y+.009||k>j&&Math.abs(b.haut-y)<.009)libre=false;
  }
  if(libre){
   if(++n>=alt.length)throw Error("Trop d'étages");
   alt[n]=y;col[n]=i;suite[n]=debut[i];debut[i]=n;
  }
  if(!j)break;
 }
}
const directions=[1,-1,W,-W],file=new Int32Array(n+1),vu=new Uint8Array(n+1),cas=[];
for(let p=1;p<=n;p++){
 if(vu[p])continue;
 let a=0,b=1,ouvert=false,min=p,sortie=Infinity,cap=0,point=p;
 vu[p]=1;file[0]=p;
 while(a<b){
  const k=file[a++],i=col[k],y=alt[k];
  if(i<W||i>=N-W||i%W===0||i%W===W-1){ouvert=true;continue;}
  if(y<alt[min])min=k;
  for(let dir=0;dir<4;dir++){
   const j=i+directions[dir];
   for(let q=debut[j];q;q=suite[q]){
    const dh=alt[q]-y;
    if(Math.abs(dh)<=.425){
     if(!vu[q]){file[b++]=q;vu[q]=1;}
    }else if(dh<0){
     let vide=true;
     for(let l=premier[j];l;l=suivant[l]){
      const r=blocs[id[l]];
      if(r.haut>alt[q]+.01&&r.y<y+1.74){vide=false;break;}
     }
     if(vide)ouvert=true;
    }else if(dh<sortie){sortie=dh;point=k;cap=dir;}
   }
  }
 }
 if(!ouvert){
  // Point juste devant le rebord le plus bas et sens pour le franchir.
  cas.push([X(col[point]),alt[point],Z(col[point]),cap,b,Math.min(99,sortie)]);
 }
}
const pleins=cas.length;

// Entre les pixels du plan, tester les intersections des faces décalées
// du rayon du personnage. C'est notamment le cas au coin de deux murets.
function faces(b){
 const lignes=[];
 for(let k=0;k<4;k++){
  const i=k%2, signe=k<2?1:-1;
  const x=signe*(i?b.s:b.c),z=signe*(i?b.c:-b.s);
  const a=(i?b.b:b.a)+.303;
  lignes.push([x,z,b.x+x*a,b.z+z*a,(i?b.a:b.b)+.29]);
 }
 return lignes;
}
const lignes=blocs.map(faces),traites=new Set(),coins=new Map();
function coin(x,z,voisins){
 const i=index(x,z);
 if(i<W||i>=N-W||x<x0||x>x0+w*pas)return;
 const intervalles=[];
 for(const a of voisins){
  const r=blocs[a];
  if(touche(r,x,z,.299))intervalles.push(r);
 }
 const rue=hauteur(x,z);
 for(let j=-1;j<intervalles.length;j++){
  const y=j<0?rue:intervalles[j].haut;
  if(y<rue-.02||intervalles.some(r=>r.haut>y+.009&&r.y<y+1.74))continue;
  let connu=false;
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
   for(let q=debut[i+dx+dz*W];q;q=suite[q])if(Math.abs(alt[q]-y)<.13)connu=true;
  }
  if(connu)continue;
  let min=99,sens=0,large=0;
  for(let k=0;k<4;k++){
   const u=x+[1,-1,0,0][k]*.21,v=z+[0,0,1,-1][k]*.21;
   let mur=0;
   for(const a of voisins){
    const r=blocs[a];
    if(r.haut>y+.425&&r.y<y+1.74&&touche(r,u,v,.299))mur=Math.max(mur,r.haut-y);
   }
   if(!mur)large++;
   if(mur>0&&mur<min){sens=k;min=mur;}
  }
  if(large>=2)continue;
  const voisin=cellule(x,z);
  if(!coins.has(voisin))coins.set(voisin,[]);
  const liste=coins.get(voisin);
  if(liste.some(p=>Math.abs(p[1]-y)<.3&&Math.hypot(p[0]-x,p[2]-z)<.33))continue;
  const casFin=[x,y,z,sens,0,min];
  liste.push(casFin);cas.push(casFin);
 }
}
for(const [cle,voisins] of secteurs){
 for(const i of voisins)for(const j of voisins){
  if(j<=i)continue;
  const a=blocs[i],b=blocs[j];
  if(Math.abs(a.x-b.x)>a.a+a.b+b.a+b.b+.62||Math.abs(a.z-b.z)>a.a+a.b+b.a+b.b+.62)continue;
  if(traites.has(i*blocs.length+j))continue;
  traites.add(i*blocs.length+j);
  if(a.rond||b.rond){
   const r=a.rond?a:b,R=r.a+.303;
   if(a.rond&&b.rond){
    const dx=b.x-a.x,dz=b.z-a.z,D=Math.hypot(dx,dz);
    if(D<.001)continue;
    const u=(D*D+R*R-(b.a+.303)**2)/(2*D);
    if(Math.abs(u)>R)continue;
    const h=Math.sqrt(R*R-u*u);
    for(const v of [h,-h])coin(a.x+(u*dx-v*dz)/D,a.z+(u*dz+v*dx)/D,voisins);
   }else{
    for(const [u,v,x,z,l] of lignes[a.rond?j:i]){
     const t=(r.x-x)*u+(r.z-z)*v;
     if(Math.abs(t)>R)continue;
     const h=Math.sqrt(R*R-t*t);
     for(const k of [h,-h]){
      const px=r.x-t*u-v*k,pz=r.z-t*v+u*k;
      if(Math.abs((px-x)*v-(pz-z)*u)<=l)coin(px,pz,secteurs.get(cellule(px,pz))??voisins);
     }
    }
   }
   continue;
  }
  for(const [u,v,x,z,l] of lignes[i])for(const [s,t,X,Z,L] of lignes[j]){
   const det=u*t-v*s;
   if(Math.abs(det)<.01)continue;
   const g=((X-x)*s+(Z-z)*t)/det;
   if(Math.abs(g)>l)continue;
   const px=x-v*g,pz=z+u*g;
   if(Math.abs((px-X)*t-(pz-Z)*s)>L)continue;
   coin(px,pz,secteurs.get(cellule(px,pz))??voisins);
  }
 }
}
console.log(JSON.stringify({appuis:n,grille:pleins,coins:cas.length-pleins,cas}));
