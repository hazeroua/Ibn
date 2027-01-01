import {monde} from './dessin.mjs';
// Index des contacts. Les positions et indices restent groupés par lot,
// ne pas dupliquer une structure de rayon pour chacun des millions de triangles.
export function indexerContacts(d) {
  const cases=new Map(),lots=[],paquets=[];
  const cle=(x,z)=>x+z*1048576;
  const cibles=[];
  for(const s of d.surfaces()) {
    if(['trace','plante'].includes(s.matiere))continue;
    const P=monde(s),I=s.I;
    const id=lots.push({P,I,nom:s.nom,origine:s.origine,matiere:s.matiere,peau:s.matiere==="lueur"||s.matiere==="toile"})-1;
    if(s.matiere==='decor'||s.matiere==='serie'||s.matiere==='camp') {
      let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
      for(let j=0;j<P.length;j+=3){
        x=Math.min(x,P[j]);X=Math.max(X,P[j]);
        y=Math.min(y,P[j+1]);Y=Math.max(Y,P[j+1]);
        z=Math.min(z,P[j+2]);Z=Math.max(Z,P[j+2]);
      }
      cibles.push([id,x,y,z,X,Y,Z]);
    }
    for(let i=0;i<I.length;i+=72) {
      let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
      const fin=Math.min(I.length,i+72);
      for(let j=i;j<fin;j++){
        const a=3*I[j];
        x=Math.min(x,P[a]);X=Math.max(X,P[a]);
        y=Math.min(y,P[a+1]);Y=Math.max(Y,P[a+1]);
        z=Math.min(z,P[a+2]);Z=Math.max(Z,P[a+2]);
      }
      const k=paquets.push({id,i,fin,x,y,z,X,Y,Z})-1;
      for(let u=Math.floor(x);u<=Math.floor(X);u++)for(let v=Math.floor(z);v<=Math.floor(Z);v++) {
        const c=cle(u,v);
        let l=cases.get(c);
        if(!l){l=[];cases.set(c,l);}
        l.push(k);
      }
    }
  }
  rayon.cibles=cibles;
  rayon.lots=lots;
  rayon.impact=-1;
  return rayon;
  function rayon(x,y,z,dx,dy,dz,max,vue=false) {
    let t=Infinity;
    const u=x+max*dx,v=y+max*dy,w=z+max*dz;
    const X=Math.max(x,u),Y=Math.max(y,v),Z=Math.max(z,w);
    const A=Math.min(x,u),B=Math.min(y,v),C=Math.min(z,w);
    for(let a=Math.floor(A);a<=Math.floor(X);a++)
      for(let b=Math.floor(C);b<=Math.floor(Z);b++){
        const l=cases.get(cle(a,b));
        if(!l)continue;
        for(let i=0;i<l.length;i++) {
          const g=paquets[l[i]];
          if(g.y>Y||g.Y<B||g.x>X||g.X<A||g.z>Z||g.Z<C)continue;
          // Le verre des lanternes et les toiles arrêtent la vue mais pas le héros.
          const {P,I,peau}=lots[g.id];
          if(peau&&!vue)continue;
          for(let j=g.i;j<g.fin;j+=3) {
            const h=3*I[j],m=3*I[j+2],n=3*I[j+1];
            const p=P[h],q=P[h+1],r=P[h+2];
            const ax=P[m]-p,ay=P[m+1]-q,az=P[m+2]-r,bx=P[n]-p,by=P[n+1]-q,bz=P[n+2]-r;
            const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
            const det=nx*dx+ny*dy+nz*dz;
            if(Math.abs(det)<.000001)continue;
            const ex=p-x,ey=q-y,ez=r-z;
            const d=(nx*ex+ny*ey+nz*ez)/det;
            if(d<0||d>max||d>=Math.abs(t))continue;
            const l1=ey*dz-ez*dy,l2=ez*dx-ex*dz,l3=ex*dy-ey*dx;
            const f=(l1*bx+l2*by+l3*bz)/det,k=-(l1*ax+l2*ay+l3*az)/det;
            if(f>=-.00001&&k>=-.00001&&f+k<=1.00001){t=det>0?-d:d;rayon.impact=g.id;rayon.face=j;}
          }
        }
      }
    return t;
  };
}

// Une sonde isolée peut passer entre deux pieds, traverser une anse ou
// tomber sur une marchandise avant la planche. Chercher dans l'empreinte
// de la capsule le contact réel avec le plateau ou le montant du même objet.
export function contact(rayon,[b,p]) {
  const [,y,,l,h,e]=b,[x,,z,u,v]=p;
  const haut=y+h;
  if(u===0&&v===0) {
    for(const a of [0,.12,-.12,.22,-.22])for(const c of [0,.12,-.12,.22,-.22]) {
      if(a*a+c*c>.26**2)continue;
      const t=rayon(x+a,haut+.08,z+c,0,-1,0,.14);
      if(t>=.02&&t<=.14)return true;
    }
  } else {
    const P=Math.min(l,e)/2;
    for(const a of [0,.13,-.13,.22,-.22]) {
      const arrondi=.30-Math.sqrt(.09-a*a);
      for(const hauteur of [.025,h-.025,.33*h,.67*h,.15,.55,1,1.52]) {
        if(hauteur<0||hauteur>Math.min(1.75,h))continue;
        const t=rayon(x+v*a+.26*u,y+hauteur,z-u*a+.26*v,u,0,v,.31);
        if(t>=.18-arrondi&&t<=.24+Math.min(.06,P))return true;
      }
    }
  }
  return false;
}

// La grille des murs manquerait les petites pièces et les objets de série.
// Viser chaque exemplaire depuis ses côtés, dans le champ des vrais appuis.
// Le rayon est arrêté aussi par la maçonnerie ou par un objet voisin.
export function voirObjets(rayon,parcours,signaler,exception) {
  let mesures=0;
  for(const [id,x,y,z,X,Y,Z] of rayon.cibles) {
    const u=(x+X)/2,w=(z+Z)/2;
    const graine=Math.floor((u+w)*10);
    for(let i=0;i<4;i++) {
      const t=(graine%31)*.101+i*Math.PI/2;
      const a=Math.sin(t),b=Math.cos(t);
      const h=y+(.29+.13*i)*(Y-y);
      const d=.82+Math.min(1.9,(Math.abs(a)*(X-x)+Math.abs(b)*(Z-z))*.5);
      const p=u+a*d,q=w+b*d,v=parcours.debout(p,h,q)+1.57;
      if(!Number.isFinite(v)||Math.hypot(d,v-h)>4)continue;
      mesures++;
      const l=rayon(p,v,q,u-p,h-v,w-q,1.18,true);
      if(l>=0||l>-.005||rayon.impact!==id)continue;
      const s=rayon.lots[id];
      const lieu=[p-l*(u-p),v-l*(h-v),q-l*(w-q)];
      if(!exception(s,rayon.face,lieu))
        signaler('revers',s.origine,...lieu,Math.abs(l)*Math.hypot(d,v-h),[s.nom,p,v,q,rayon.face]);
      break;
    }
  }
  console.log(rayon.cibles.length,'objets de série et de décor,',mesures,'visées');
}
