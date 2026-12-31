// Portées dans le plan horizontal des murs. Intersection d'une droite avec
// les deux bandes d'une boîte orientée, même pour les îlots en biais.
export function coupe(b,x,z,u,v) {
  const c=Math.cos(b[6]),s=Math.sin(b[6]),a=x-b[0],d=z-b[2];
  const p=c*a-s*d,q=s*a+c*d,f=c*u-s*v,g=s*u+c*v;
  const L=b[3]/2,P=b[5]/2;
  if((Math.abs(f)<1e-7&&Math.abs(p)>L)||(Math.abs(g)<1e-7&&Math.abs(q)>P))return Infinity;
  const A=f>0?(-L-p)/f:f<0?(L-p)/f:-Infinity,B=g>0?(-P-q)/g:g<0?(P-q)/g:-Infinity;
  const fin=Math.min(f>0?(L-p)/f:f<0?(-L-p)/f:Infinity,g>0?(P-q)/g:g<0?(-P-q)/g:Infinity);
  return fin<0||fin<Math.max(A,B)?Infinity:Math.max(A,B);
}
export function facades(S,sol) {
  const murs=[];
  for(const b of S){
    const [x,y,z,L,H,P,a]=b;
    if(Math.abs(y-sol)>.015||H<2.8||Math.min(L,P)<.38||Math.max(L,P)<1.2)continue;
    murs.push({x,z,L,H,P,a,b,r:Math.hypot(L,P)/2});
  }
  return murs;
}
export function jointoyer(S,sol,bloc,vols) {
  const murs=facades(S,sol), escaliers=new Set(vols.flatMap(w=>Array.from({length:w.n},(_,i)=>S[w.i+i])));
  // Un patio peut avoir un socle bas. Remonter le long de la façade,
  // sans déborder sur le parapet ni sur les baies.
  for(const m of murs){
    if(escaliers.has(m.b))continue;
    for(const b of S){
      if(Math.abs(b[1]-sol-m.H)<.005&&Math.abs(b[3]-m.L)<.005&&b[6]===m.a&&b[4]>1.8&&b[5]<m.P&&Math.hypot(b[0]-m.x,b[2]-m.z)<m.r){
        m.H+=b[4]; break;
      }
    }
  }
  const ajouts=[];
  for(const m of murs){
    if(escaliers.has(m.b)||Math.min(m.L,m.P)<1.2)continue;
    const voisins=murs.filter(q=>q!==m&&!escaliers.has(q.b)&&Math.hypot(m.x-q.x,m.z-q.z)<m.r+q.r+1.25);
    for(let k=0;k<4;k++){
      const a=m.a+k*Math.PI/2,c=Math.cos(a),s=Math.sin(a),l=k%2?m.P:m.L,p=k%2?m.L:m.P;
      const X=m.x+p*s/2,Z=m.z+p*c/2,n=Math.ceil(l/.12),pas=l/n;
      let precedent,largeur,debut;
      for(let j=0;j<=n;j++){
        const t=(j+.5)*pas-l/2,x=X+t*c,z=Z-t*s;
        let voisin,d=1.2;
        if(j<n)for(const q of voisins){
          const h=coupe(q.b,x,z,s,c);
          if(h<d){voisin=q;d=h;}
        }
        if(d<.006||voisin&&Math.min(voisin.L,voisin.P)>=1.2&&voisin.b!==m.b&&
           (voisin.x<m.x||voisin.x===m.x&&voisin.z<m.z)&&Math.abs(Math.sin(2*(voisin.a-a)))<.005)voisin=null;
        if(precedent&&(precedent!==voisin||Math.abs(largeur-d)>.09)){
          const milieu=(debut+j)*pas/2-l/2, L=(j-debut)*pas;
          const h=Math.min(m.H,precedent.H);
          ajouts.push([X+milieu*c+s*largeur/2,sol,Z-milieu*s+c*largeur/2,L+.012,h-.009,largeur+.065,a]);
          precedent=null;
        }
        if(voisin){
          if(!precedent){debut=j;largeur=d;}
          largeur=Math.max(d,largeur);
          precedent=voisin;
        }
      }
    }
  }
  for(const b of ajouts)bloc(b);
  // Limon continu sous la dalle qui borde une volée. Son épaisseur
  // dépend du nu réel de la dalle et de celui des piliers.
  for(const w of vols){
    const {x,y,z,u,v,n,g,h,l}=w;
    if(y>sol+.05||g>.9)continue;
    for(const signe of [-1,1]){
      const nx=v*signe,nz=-u*signe, X=x+u*n*g/2+nx*l/2,Z=z+v*n*g/2+nz*l/2;
      for(const b of S.slice(0,S.length-ajouts.length)){
        if(Math.abs(b[1]+b[4]-y-h)>.015||b[4]>.6||Math.max(b[3],b[5])<g*n)continue;
        const d=coupe(b,X,Z,nx,nz);
        if(d<.02||d>.35)continue;
        const piliers=S.filter(q=>Math.abs(q[1]-y)<.01&&Math.abs(q[4]+b[4]-h)<.02&&
          Math.abs((q[0]-X)*nx+(q[2]-Z)*nz-d)<.1&&Math.abs((q[0]-X)*u+(q[2]-Z)*v)<n*g/2);
        if(!piliers.length)continue;
        const e=d+Math.min(piliers[0][3],piliers[0][5])*.5;
        bloc([X+nx*(e/2-.012),y,Z+nz*(e/2-.012),e+.03,b[1]-y,n*g,Math.atan2(u,v)]);
      }
    }
  }
}

