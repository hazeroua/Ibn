// Extension clairsemée du champ urbain. Inclure les hauts des ouvrages
// et refuser les yeux logés à l'intérieur d'un pilier ou sous le terrain.
export function postes(d,carte,lieu) {
  const [a,b,c,e]=lieu.bornes, secteurs=new Map();
  const ville=(x,z)=>x>=a&&z>=b&&x<c&&z<e;
  const cle=(x,z)=>Math.floor(x/4)+1048576*Math.floor(z/4);
  for(const [x,y,z,l,h,p,angle,forme] of d.solides) {
    const C=Math.cos(angle),S=Math.sin(angle),L=l/2,P=p/2;
    const A=Math.abs(C)*L+Math.abs(S)*P+.30,B=Math.abs(C)*P+Math.abs(S)*L+.30;
    if(ville(x-A,z-B)&&ville(x+A,z+B))continue;
    const q={x,y,z,L,P,C,S,haut:y+h,rond:forme==='rond'};
    for(let i=Math.floor((x-A)/4);i<=Math.floor((x+A)/4);i++)
      for(let j=Math.floor((z-B)/4);j<=Math.floor((z+B)/4);j++) {
        const k=i+j*1048576;
        if(!secteurs.has(k))secteurs.set(k,[]);
        secteurs.get(k).push(q);
      }
  }
  // Le tablier est une collision concave. La pile ne fournit donc pas
  // automatiquement une position où poser les pieds. Couper la vraie
  // voûte sur la verticale pour conserver le passage sous chaque arche.
  const polygones=new Map();
  for(const p of d.cintres)for(let k=0;k<p.length;k+=9) {
    const x=p[k],y=p[k+1],z=p[k+2],a=p[k+3]-x,b=p[k+4]-y,c=p[k+5]-z;
    const A=p[k+6]-x,B=p[k+7]-y,C=p[k+8]-z,D=a*C-c*A;
    if(Math.abs(D)<1e-7)continue;
    const q={x,y,z,a,b,c,A,B,C,D};
    for(let i=Math.floor(x+Math.min(0,a,A));i<=Math.floor(x+Math.max(0,a,A));i++)
      for(let j=Math.floor(z+Math.min(0,c,C));j<=Math.floor(z+Math.max(0,c,C));j++) {
        const id=i+1048576*j;
        if(!polygones.has(id))polygones.set(id,[]);
        polygones.get(id).push(q);
      }
  }
  function dedans(q,x,z) {
    const dx=x-q.x,dz=z-q.z;
    if(q.rond)return dx*dx+dz*dz<(.30+q.L)**2;
    const u=Math.max(0,Math.abs(dx*q.C-dz*q.S)-q.L),v=Math.max(0,Math.abs(dx*q.S+dz*q.C)-q.P);
    return u*u+v*v<.09;
  }
  const aucun=[];
  function sonderPays(x,z,f) {
    if(ville(x,z))return;
    const h=d.solPays(x,z),g=secteurs.get(cle(x,z))??aucun;
    const arcs=polygones.get(Math.floor(x)+1048576*Math.floor(z));
    if(!g.length&&!arcs){f(x,h,z);return;}
    const dessous=[],dessus=[];
    if(arcs)for(const q of arcs){
      const u=((x-q.x)*q.C-(z-q.z)*q.A)/q.D,v=((z-q.z)*q.a-(x-q.x)*q.c)/q.D;
      if(u>=0&&v>=0&&u+v<=1)(q.D>0?dessus:dessous).push(q.y+u*q.b+v*q.B);
    }
    const libre=y=>{
      if(arcs) {
        // Les corniches et le canal se recouvrent. Additionner les
        // orientations au-dessus de l'œil plutôt que le seul premier hit.
        let nombre=0;
        for(const v of dessous){
          if(v>y+.004&&v<y+1.75)return false;
          if(v>=y+1.75)nombre--;
        }
        for(const v of dessus)if(v>y+.004)nombre++;
        if(nombre>0)return false;
      }
      for(const q of g)if(q.haut>y+.006&&q.y<y+1.75&&dedans(q,x,z))return false;
      return true;
    };
    if(libre(h))f(x,h,z);
    for(const v of dessus)if(v>=h&&libre(v))f(x,v,z);
    for(const q of g)if(q.haut>h+.006&&dedans(q,x,z)&&libre(q.haut))f(x,q.haut,z);
  }
  function accessible(x,y,z) {
    if(ville(x,z))return carte.accessible(x,y,z);
    let ok=false;
    sonderPays(x,z,(_,h)=>{if(Math.abs(h-y)<.40)ok=true;});
    return ok;
  }
  function debout(x,y,z) {
    if(ville(x,z))return carte.debout(x,y,z);
    let resultat=NaN,ecart=Infinity;
    sonderPays(x,z,(_,h)=>{
      const d=Math.abs(h+1.57-y);
      if(d<ecart){resultat=h;ecart=d;}
    });
    return resultat;
  }
  return {sonder:carte.sonder,sonderPays,accessible,debout};
}
