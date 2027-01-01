import {monde} from './dessin.mjs';
import {volees} from './volees.mjs';
import {coupe,facades} from './joints.mjs';
const cle=(x,z)=>x+z*1048576;
// Une référence par face dans chaque case traversée. Normale orientée
// suivant l'ordre horaire de Godot. Ne jamais fermer une boîte à la place du dessin.
export function indexer(d) {
  const cases=new Map(),lots=[];let nombre=0,F;
  for(const s of d.surfaces()){
    if(['lueur','toile','trace','plante'].includes(s.matiere))continue;
    const p=monde(s),I=s.I;
    const seuil=1e-10;
    for(let i=0;i<I.length;i+=3){
      const a=3*I[i],b=3*I[i+2],c=3*I[i+1];
      const x=p[a],y=p[a+1],z=p[a+2];
      const u=p[b]-x,v=p[b+1]-y,w=p[b+2]-z,U=p[c]-x,V=p[c+1]-y,W=p[c+2]-z;
      const nx=v*W-w*V,ny=w*U-u*W,nz=u*V-v*U,aire=nx*nx+ny*ny+nz*nz;
      if(aire<seuil)continue;
      const f=nombre++,o=(f&65535)*14;
      if(!o){F=new Float32Array(65536*14);lots.push(F);}
      F[o]=x;F[o+1]=y;F[o+2]=z;F[o+3]=u;F[o+4]=v;F[o+5]=w;
      F[o+6]=U;F[o+7]=V;F[o+8]=W;F[o+9]=nx;F[o+10]=ny;F[o+11]=nz;
      F[o+12]=Math.min(y,y+v,y+V);F[o+13]=Math.max(y,y+v,y+V);
      for(let j=Math.floor(Math.min(x,x+u,x+U));j<=Math.floor(Math.max(x,x+u,x+U));j++)
        for(let k=Math.floor(Math.min(z,z+w,z+W));k<=Math.floor(Math.max(z,z+w,z+W));k++){
          const id=cle(j,k);
          let l=cases.get(id);
          if(!l){l=[];cases.set(id,l);}
          l.push(f);
        }
    }
  }
  return function rayon(x,y,z,dx,dy,dz,max){
    let t=Infinity;
    for(let a=Math.floor(Math.min(x,x+max*dx));a<=Math.floor(Math.max(x,x+max*dx));a++)
      for(let b=Math.floor(Math.min(z,z+max*dz));b<=Math.floor(Math.max(z,z+max*dz));b++){
        const l=cases.get(cle(a,b));
        if(!l)continue;
        for(const f of l){
          const T=lots[f>>>16],o=(f&65535)*14;
          if(T[o+12]>y+Math.max(0,dy*max)||T[o+13]<y+Math.min(0,dy*max))continue;
          const det=dx*T[o+9]+dy*T[o+10]+dz*T[o+11];
          if(Math.abs(det)<.000001)continue;
          const X=T[o+0]-x,Y=T[o+1]-y,Z=T[o+2]-z;
          const r=(X*T[o+9]+Y*T[o+10]+Z*T[o+11])/det;
          if(r<0||r>max||r>=Math.abs(t))continue;
          const i=Y*dz-Z*dy,j=Z*dx-X*dz,k=X*dy-Y*dx;
          const u=(i*T[o+6]+j*T[o+7]+k*T[o+8])/det,v=-(i*T[o+3]+j*T[o+4]+k*T[o+5])/det;
          if(u>=-.00001&&v>=-.00001&&u+v<=1.00001)t=det>0?-r:r;
        }
      }
    return t;
  };
}

export function mesurer(d,parcours,lieu,signaler,rayon=indexer(d)){
  const S=d.solides,murs=facades(S,lieu.sol);
  const proches=new Map();
  for(const b of S){
    const c=Math.abs(Math.cos(b[6])),s=Math.abs(Math.sin(b[6]));
    const A=(b[3]*c+b[5]*s)/2+.55,B=(b[3]*s+b[5]*c)/2+.55;
    for(let i=Math.floor((b[0]-A)/2);i<=Math.floor((b[0]+A)/2);i++)
      for(let j=Math.floor((b[2]-B)/2);j<=Math.floor((b[2]+B)/2);j++){
        const id=cle(i,j);
        if(!proches.has(id))proches.set(id,[]);
        proches.get(id).push(b);
      }
  }
  function couvert(b,x,y,z,u,v){
    for(const a of proches.get(cle(Math.floor(x/2),Math.floor(z/2)))??[]){
      if(a===b||a[1]>y||a[1]+a[4]<y)continue;
      if(coupe(a,x,z,u,v)<.494)return true;
    }
    return false;
  }
  // La verticale vers le ciel n'est pas une position du joueur. Conserver
  // aussi la vue plongeante depuis les toits et l'angle rasant en bout de rue.
  let rayons=0,cavites=0;
  function visible(x,y,z,c,s,H){
    for(const cote of [-1,1]){
      for(const r of [.46,.96,1.8,3.2,5,7.5]){
        for(const t of [0,.28,-.28]){
          const X=x+c*r*cote+s*t,Z=z-s*r*cote+c*t;
          const Y=parcours.debout(X,y,Z)+1.57;
          if(!Number.isFinite(Y)||Math.abs(Y-y)>H+2)continue;
          if(Math.abs(rayon(X,Y,Z,x-X,y-Y,z-Z,.999,true))>=1)return true;
        }
      }
      // Depuis le toit, viser le joint juste sous l'arase, sans le
      // confondre avec du ciel au-dessus d'un mur plus bas.
      for(const d of [.45,.85,1.5]){
        const X=x+s*d*cote,Z=z+c*d*cote;
        const Y=parcours.debout(X,lieu.sol+H+1.57,Z)+1.57;
        if(!Number.isFinite(Y)||Y<y+1)continue;
        const bord=Math.min(Y-1.6,lieu.sol+H-.05);
        if(bord<=y)continue;
        const gauche=rayon(x,bord,z,-s,0,-c,.36),droite=rayon(x,bord,z,s,0,c,.36);
        if(gauche>0&&droite>0&&gauche+droite<=.35&&
          Math.abs(rayon(X,Y,Z,x-X,bord-Y,z-Z,.999,true))>=1)return true;
      }
    }
    return false;
  }
  for(const m of murs){
    const voisins=murs.filter(q=>q!==m&&Math.hypot(m.x-q.x,m.z-q.z)<m.r+q.r+.45);
    for(let k=0;k<4;k++){
      const a=m.a+k*Math.PI/2,c=Math.cos(a),s=Math.sin(a),l=k%2?m.P:m.L,p=k%2?m.L:m.P;
      const X=m.x+p*s/2,Z=m.z+p*c/2,n=Math.ceil(l/.22);
      let jour=0,px,pz;
      for(let j=0;j<n;j++){
        const t=((j+.5)/n-.5)*l,x=X+t*c,z=Z-t*s;
        let h=Infinity;
        for(const q of voisins)h=Math.min(h,coupe(q.b,x,z,s,c));
        if(h<.019||h>.351||h<=jour)continue;
        const y=lieu.sol+1.55;
        const a1=rayon(x+s*h/2,y,z+c*h/2,-s,0,-c,.36);
        const a2=rayon(x+s*h/2,y,z+c*h/2,s,0,c,.36);
        if(a1<0||a2<0)continue; // Le milieu tombe déjà dans la maçonnerie.
        if(a1+a2<.02||a1+a2>.35)continue;
        jour=a1+a2;px=x+s*h/2;pz=z+c*h/2;
        if(visible(px,y,pz,c,s,m.H))break;
        jour=0;
        cavites++;
      }
      if(jour)signaler(3,'maçonnerie',px,lieu.sol+1.55,pz,jour);
    }
  }
  console.log(cavites,'sondes de joints hors ligne de vue');
  const marches=new Set();
  for(const w of volees(S)){
    const {x,y,z,u,v,n,g,h,l}=w;
    for(let i=0;i<n;i++)marches.add(S[w.i+i]);
    // À la trémie, mesurer le jour depuis la rive des marches. Un rayon
    // horizontal le long du limon distingue le vide d'un joint déjà rempli.
    for(const cote of [-1,1]){
      const nx=cote*v,nz=-cote*u;
      for(const b of S){
        if(Math.abs(b[1]+b[4]-y-h)>.025||b[4]>.6||Math.max(b[3],b[5])<g*n)continue;
        const X=x+u*n*g/2+nx*l/2,Z=z+v*n*g/2+nz*l/2;
        const d=coupe(b,X,Z,nx,nz);
        if(d<.02||d>.35)continue;
        for(let i=1;i<n-1;i++){
          const a=x+u*(i+.5)*g+nx*(l+d)/2,c=z+v*(i+.5)*g+nz*(l+d)/2;
          const pied=y+h*(i+1)/n;
          if(!parcours.accessible(a-nx*(l+d)/2,pied,c-nz*(l+d)/2))continue;
          // Une arcade peut couvrir le vide sans fermer le flanc au niveau du pied.
          const hauteur=pied-.1;
          if(S.some(q=>q[1]<hauteur&&q[1]+q[4]>hauteur&&coupe(q,a,c,0,0)<=0))continue;
          if(Math.abs(rayon(a,hauteur,c,-nx,0,-nz,d+.015))>d+.015)continue;
          signaler(3,'trémie',a,pied,c,d);
          break;
        }
      }
    }
  }
  for(const b of S){
    const [x,y,z,l,h,p,a,genre]=b;
    const origine=genre!=='boite'?genre:marches.has(b)?'marche':h<.6?'socle ou acrotère':h<2?'obstacle bas':'mur';
    let trou=0,ecart=0,detail,lieuTrou;
    for(let k=0;k<4;k++){
      const c=Math.cos(a+k*Math.PI/2),s=Math.sin(a+k*Math.PI/2),L=k%2?p:l,P=k%2?l:p;
      const n=Math.ceil(L/.8);
      for(let j=0;j<n;j++){
        const t=genre==='rond'?0:((j+.5)/n-.5)*L;
        const X=x+s*(P/2+.5)+t*c,Z=z+c*(P/2+.5)-t*s;
        if(!parcours.accessible(X,y,Z))continue;
        const hauteur=y+Math.min(1.55,h*.7);
        if(couvert(b,X,hauteur,Z,-s,-c))continue;
        const r=rayon(X,hauteur,Z,-s,0,-c,.5+Math.min(P,.65));
        rayons++;
        if(h>1.8&&P>.24&&L>.4&&(r===Infinity||r<0&&Math.abs(r)>.56)){
          trou=Math.max(trou,P);
          lieuTrou=[X,hauteur,Z,-s,-c,r];
        }
        const erreur=Number.isFinite(r)?Math.abs(Math.abs(r)-.5):.5+Math.min(P,.65);
        if(erreur>.06&&erreur>ecart){
          ecart=erreur;
          detail=[X,hauteur,Z,-s,-c,r];
        }
      }
    }
    const haut=y+h;
    if(parcours.accessible(x,haut,z)&&Math.min(l,p)>.15&&!couvert(b,x,haut+.008,z,0,0)){
      const r=rayon(x,haut+1.55,z,0,-1,0,1.9);
      rayons++;
      if(!Number.isFinite(r)||r<0){
        lieuTrou=[x,haut+1.55,z,0,0,r];
        trou=Math.max(trou,h);
      }else if(Math.abs(r-1.55)>.06){
        if(Math.abs(r-1.55)>ecart)detail=[x,haut+1.55,z,0,0,r];
        ecart=Math.max(ecart,Math.abs(r-1.55));
      }
    }
    if(trou)signaler(4,origine,...lieuTrou.slice(0,3),trou,[b,lieuTrou]);
    if(ecart)signaler(5,origine,...detail.slice(0,3),ecart,[b,detail]);
  }
  // Sens inverse. Les pans verticaux qu'on peut traverser n'ont pas
  // nécessairement de solide d'où lancer le contrôle précédent.
  const traverses=new Set();
  d.passoires=[];
  for(const s of d.surfaces()){
    if(s.matiere!=='bati')continue;
    const p=monde(s),I=s.I;
    for(let j=0;j<I.length;j+=3){
      const a=3*I[j],b=3*I[j+1],c=3*I[j+2];
      const y=Math.min(p[a+1],p[b+1],p[c+1]);
      if(Math.max(p[a+1],p[b+1],p[c+1])-y<1.6)continue;
      const A=p[b]-p[a],B=p[b+1]-p[a+1],C=p[b+2]-p[a+2];
      const U=p[c]-p[a],V=p[c+1]-p[a+1],W=p[c+2]-p[a+2];
      const nx=B*W-C*V,nz=A*V-B*U,L=Math.hypot(nx,nz);
      if(L<1||Math.abs(C*U-A*W)>.02*L)continue;
      const x=(p[a]+p[b]+p[c])/3,z=(p[a+2]+p[b+2]+p[c+2])/3;
      if(!parcours.accessible(x,y,z)||!parcours.accessible(x+.4*nx/L,y,z+.4*nz/L)||!parcours.accessible(x-.4*nx/L,y,z-.4*nz/L))continue;
      const id=cle(Math.floor(x),Math.floor(z));
      if(traverses.has(id))continue;
      traverses.add(id);
      // Poser une lame dans le plan exact du pan vertical, jamais sur sa boîte axiale.
      const [m,n]=[[a,b],[a,c],[b,c]].sort(([i,j],[k,l])=>Math.hypot(p[k]-p[l],p[k+2]-p[l+2])-Math.hypot(p[i]-p[j],p[i+2]-p[j+2]))[0];
      const dx=p[n]-p[m],dz=p[n+2]-p[m+2],longueur=Math.hypot(dx,dz);
      if(longueur<=2.4)d.passoires.push([(p[m]+p[n])/2,y,(p[m+2]+p[n+2])/2,longueur,Math.max(p[a+1],p[b+1],p[c+1])-y,.06,Math.atan2(-dz,dx)]);
      signaler(5,'paroi traversable',x,y+1,z,.4);
    }
  }
  console.log(rayons,'rayons sur faces accessibles');
}

