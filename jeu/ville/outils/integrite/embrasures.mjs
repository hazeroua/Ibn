import {coupe} from './joints.mjs';

// Quand un coffre ou un étal condamne l'entrée, la rainure entre les
// deux peut accueillir une capsule sans laisser la franchir par le côté.
// Ne la rendre pénétrable que si le joueur dispose d'un passage de 60 cm.
function libre(S,x,y,z,u,v,rayon) {
  const tests=[0,-rayon+.3,rayon-.3];
  for(const a of tests){
    const X=x+v*a,Z=z-u*a;
    let passage=true;
    for(const b of S){
      if(b[1]+b[4]<y+.4||b[1]>y+1.6||Math.abs(X-b[0])+Math.abs(Z-b[2])>b[3]+b[5]+2)continue;
      if(coupe(b,X+.05*u,Z+.05*v,u,v)<.55||
         coupe(b,X+.05*u+.22*v,Z+.05*v-.22*u,u,v)<.47||
         coupe(b,X+.05*u-.22*v,Z+.05*v+.22*u,u,v)<.47){passage=false;break;}
    }
    if(!passage)return false;
  }
  return true;
}

// Le châssis d'une porte en retrait est réservé dans la coque visuelle
// (baies.js). Appliquer la même feuillure à la boîte qui fermait la façade.
// Les axes de la pose restent valables sur les maisons tournées.
export function embrasures(source,lire){
  const S=source.solides;
  let compte=0;
  for(const famille of source.series){
    if(famille.loin||famille.nom.split('|')[0]!=='porte creusée')continue;
    for(const lot of famille.lots){
      const t=lire(lot.places),pas=t.length/lot.n;
      for(let j=0;j<t.length;j+=pas){
        const x=lot.x+t[j+3],y=source.sol+t[j+7],z=lot.z+t[j+11];
        const rayon=.675*Math.hypot(t[j],t[j+8]),haut=1.9*t[j+5]+.15;
        const a=Math.atan2(t[j+2],t[j+10]);
        if(!libre(S,x,y,z,Math.sin(a),Math.cos(a),rayon))continue;
        for(let i=0;i<S.length;i++){
          const [X,Y,Z,l,h,p,A]=S[i];
          if(Math.abs(y-Y)>.02||h<haut+.08||Math.min(l,p)<.36||
             Math.hypot(x-X,z-Z)>.5*Math.hypot(l,p)+.05)continue;
          const k=Math.round((a-A)*2/Math.PI),rot=A+k*Math.PI/2;
          if(Math.abs(a-rot)>.006)continue;
          const u=Math.sin(rot),v=Math.cos(rot),L=k%2?p:l,P=k%2?l:p;
          const d=(x-X)*u+(z-Z)*v-P/2,b=(x-X)*v-(z-Z)*u;
          if(Math.abs(d)>.035||Math.abs(b)+rayon>L/2-.05)continue;
          const retrait=.204-d;
          // Garder le gros du mur en un seul élément, y compris le toit.
          // La bande mince sur la rue s'arrête aux deux piédroits.
          const piece=(c,w,r,e,base,H)=>[X+v*c+u*r,base,Z-u*c+v*r,w,H,e,rot];
          const D=(P-retrait)/2;
          S[i]=piece(0,L,-retrait/2,P-retrait,Y,h);
          for(const sens of [-1,1]){
            const w=L/2-rayon-sens*b;
            S.push(piece(sens*(L-w)/2,w,D,retrait,Y,h));
          }
          S.push(piece(b,2*rayon,D,retrait,Y+haut,h-haut));
          compte++;
          break;
        }
      }
    }
  }
  console.log(compte,'embrasures en retrait');
}
