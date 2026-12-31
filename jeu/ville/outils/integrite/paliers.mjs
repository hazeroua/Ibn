// Deux paliers doivent réellement exister, avec une place pour arriver et
// repartir. Tester la capsule contre les voisines, joints et parapets compris.
export function paliers(S,sol,cylindres) {
  const B=S.map(([x,y,z,l,h,p,a],i)=>({x,z,y,y1:y+h,i,l:l/2,p:p/2,a,c:Math.cos(a),s:Math.sin(a),r:Math.hypot(l,p)/2}));
  const limites=B.length, reserves=[];
  for(const [x,y,z,r,h] of cylindres)B.push({x,y,z,l:r,p:r,y1:y+h,c:1,s:0,i:B.length,r:r*1.42});
  function reserver(w){
    const {x,y,z,g,u,v,n,h,i}=w,d=g*n/2;
    reserves.push({x:x+d*u,y,z:z+d*v,l:.42,p:d+.67,y1:y+h+1.79,c:-v,s:-u,i,r:d+1.1});
  }
  function distance(b,x,z){
    const dx=x-b.x,dz=z-b.z;
    return Math.max(0,Math.abs(dx*b.c-dz*b.s)-b.l)**2+Math.max(0,Math.abs(dx*b.s+dz*b.c)-b.p)**2;
  }
  function libre(w,voisins){
    const {x,y,z,u,v,g,n,h}=w;
    for(let d=-.58;d<g*n+.6;d+=.09){
      const pied=y+Math.max(0,Math.min(n,Math.ceil(d/g)))*h/n;
      for(const b of voisins){
        if(b.y1<=pied+.028||b.y>pied+1.79||b.i>=w.i&&b.i<w.i+n)continue;
        if(distance(b,x+u*d,z+v*d)<.324**2)return false;
      }
    }
    return true;
  }
  return (w,place,premier)=>{
    const {n,i,l}=w;
    const maison=B[i-5];
    for(let j=0;j<i;j++)if(B[j].marche){const [x,y,z,l,h,p,a]=S[j];Object.assign(B[j],{x,y,z,y1:y+h,l:l/2,p:p/2,a,c:Math.cos(a),s:Math.sin(a),r:Math.hypot(l,p)/2});B[j].marche=false;}
    for(let j=i;j<i+n;j++)B[j].marche=true;
    const proches=B.filter(b=>b.y1>sol+.3&&Math.hypot(b.x-maison.x,b.z-maison.z)<b.r+35&&!(b.i>=i&&b.i<i+n));
    const voisins=proches.filter(b=>b.i<i-5||b.i>=i+n);
    if(premier){
      if(!libre({...w,...place},voisins))return;
      reserver({...w,...place});
      return {...place,y:w.y,hauteur:w.h,arrivee:.42,h:B[i-4].y1-w.y};
    }
    // Le fond est occupé par une autre maison. Relier les deux terrasses
    // voisines les plus proches offrant une rive droite et deux appuis libres.
    let meilleur,cout=Infinity;
    for(const mur of proches){
      if(mur.i>=limites||mur.y1<sol+2||Math.min(mur.p,mur.l)<.44)continue;
      if(distance(mur,maison.x,maison.z)>cout+16)continue;
      for(let k=0;k<4;k++){
        const a=mur.a+k*Math.PI/2,u=-Math.sin(a),v=-Math.cos(a);
        const L=k%2?mur.p:mur.l,P=k%2?mur.l:mur.p;
        for(let t=-L+.48;t<=L-.48;t+=.32){
          const X=mur.x-v*t-u*P,Z=mur.z+u*t-v*P;
          const d=(X-maison.x)**2+(Z-maison.z)**2;
          if(d>cout||d>30**2)continue;
          const secteur=proches.filter(b=>b.y1>=mur.y1-2.45&&b.y<mur.y1+1.85&&distance(b,X,Z)<12);
          if(secteur.some(b=>b.y1>mur.y1+.025&&distance(b,X+u*.44,Z+v*.44)<.35**2))continue;
          for(const g of [.47,.40,.34]){
            const x=X-u*(g*n-.009),z=Z-v*(g*n-.009);
            for(const bas of secteur){
              const y=bas.y1,h=mur.y1-y;
              if(bas.i>=limites||h<1.08||h>2.42||Math.min(bas.p,bas.l)<.38)continue;
              const note=d+Math.abs(h-2.4)*3+(.47-g)*6;
              if(note>=cout)continue;
              if(reserves.some(b=>b.y1>y&&b.y<y+h+1.8&&distance(b,X,Z)<12&&
                (distance(b,x-u*.6,z-v*.6)<.5**2||distance(b,x,z)<.5**2||distance(b,X+u*.5,Z+v*.5)<.5**2||
                 distance(b,X,Z)<.5**2||distance(b,(x+X)/2,(z+Z)/2)<.68**2)))continue;
              if(distance(bas,x-.6*u,z-.6*v)>0||distance(bas,X-.08*u,Z-.08*v)>0)continue;
              const hauteur=h*n/(n+1);
              if(!libre({x,y,z,u,v,g,h:hauteur,n,i},secteur.filter(b=>b!==mur)))continue;
              if(secteur.some(b=>b!==mur&&b.y1>y+.03&&distance(b,x-u*.55,z-v*.55)<.36**2))continue;
              meilleur={x,y,z,a,u,v,g,h,hauteur,arrivee:.45,terrasse:true};
              cout=note;
            }
          }
        }
      }
    }
    if(meilleur)reserver({...w,...meilleur});
    if(!meilleur)console.log("Aucune rive dégagée",i);
    return meilleur??{...place,y:w.y,hauteur:w.h,arrivee:.42,h:B[i-4].y1-w.y};
  };
}