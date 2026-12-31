// Raccorder les poches depuis les appuis du premier relevé. Les indices de
// maille sont ceux du calcul de marche, les hauteurs sont celles des surfaces.
export function raccorder(poches,grille,octets,vols,bloc) {
  const [x0,z0,W,H,e,sol]=grille;
  const rang=(x,z)=>Math.floor((x-x0)/e)+W*Math.floor((z-z0)/e);
  const position=k=>[x0+(k%W+.5)*e,z0+(Math.floor(k/W)+.5)*e];
  const hauteur=(k,n)=>sol+(octets.readUInt16LE(k*4+n)-1024)*.01;
  const directions=[[1,0],[-1,0],[0,1],[0,-1]];
  let fermes=0,rives=0;
  function protegee(x,y,z,h,l,p){
    return vols.some(w=>{
      const dx=x-w.x,dz=z-w.z;
      const a=dx*w.u+dz*w.v,b=dx*w.v-dz*w.u;
      if(Math.abs(b)>.45+(Math.abs(l*w.v)+Math.abs(p*w.u))/2)return false;
      const r=.8+(Math.abs(l*w.u)+Math.abs(p*w.v))/2;
      if(a< -r||a>w.n*w.g+r)return false;
      const pied=w.y+w.h*Math.min(1,Math.max(0,a/(w.n*w.g)));
      return y<pied+1.9&&y+h>pied-.15;
    });
  }
  for(const zone of poches) {
    const equipe=new Map();
    for(const [x,y,z] of zone)equipe.set(rang(x,z),y);
    let rive,cout=Infinity,sortie=Infinity;
    for(const [i,y] of equipe){
      for(const [dx,dz] of directions){
        const dir=dx+dz*W;
        if(equipe.has(i+dir))continue;
        for(let distance=1;distance<=4;distance++){
          const j=i+dir*distance;
          if(j<0||j>=W*H||Math.abs(j%W-i%W)>4)break;
          for(const n of [0,2]){
            const Y=hauteur(j,n),h=Y-y;
            if(h<.43)continue;
            sortie=Math.min(sortie,Y);
            if(h>4.5||h+distance*.2>=cout)continue;
            // Une tablette est assez large pour prendre pied et sauter.
            const nombre=Math.ceil(h/.82)-1, longueur=Math.ceil(.79/e)*nombre;
            let ok=nombre>0;
            for(let k=0;k<longueur+4&&ok;k++){
              const niveau=equipe.get(i-k*dir);
              if(niveau===undefined||Math.abs(niveau-y)>.4)ok=false;
            }
            if(!ok)continue;
            const [x,z]=position(i);
            if(protegee(x-dx*longueur*e/2,y,z-dz*longueur*e/2,h,1+Math.abs(dx)*longueur*e,1+Math.abs(dz)*longueur*e))continue;
            cout=h+distance*.2;rive={x,y,z,dx,dz,h,nombre};
          }
        }
      }
    }
    if(!isFinite(sortie))continue;
    if(rive&&zone.length>60){
      const {x,y,z,dx,dz,h,nombre}=rive;
      for(let j=0;j<nombre;j++){
        const d=.39+j*.8;
        bloc([x-dx*d,y-.025,z-dz*d,dx?.82:1.04,h*(nombre-j)/(nombre+1)+.025,dz?.82:1.04,0]);
      }
      rives++;
    }else if(zone.length<=150){
      // Décomposer les contours concaves en rectangles sans empiéter sur
      // une volée ni boucher le passage sous une terrasse.
      const liste=new Set([...equipe.keys()].sort((a,b)=>a-b));
      for(const i of liste){
        let L=1,P=1;
        while(liste.has(i+L)&&i%W+L<W)L++;
        ligne:while(true){
          for(let k=0;k<L;k++)if(!liste.has(i+k+P*W))break ligne;
          P++;
        }
        let bas=Infinity;
        for(let k=0;k<L;k++)for(let j=0;j<P;j++){
          const q=i+k+j*W;
          liste.delete(q);bas=Math.min(bas,equipe.get(q));
        }
        const [X,Z]=position(i),x=X+(L-1)*e/2,z=Z+(P-1)*e/2;
        const l=L*e+.53,p=P*e+.53,y=bas-.04,h=sortie-y-.012;
        if(h>.08&&!protegee(x,y,z,h,l,p))bloc([x,y,z,l,h,p,0]);
      }
      fermes++;
    }
  }
  console.log(fermes,'creux comblés et',rives,'rives aménagées');
}
