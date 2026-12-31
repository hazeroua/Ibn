import {decouper,limites} from './dessin.mjs';
import {indexer} from './rayons.mjs';
// Rayon sur les vraies faces, sans prendre les grandes boîtes des cours
// et les percements des voûtes pour des appuis.
export function supports(quartiers,sol,modifier){
  const repere=[1,0,0,0,0,1,0,0,0,0,1,0];
  const rayon=indexer({surfaces:function*(){
    for(const m of quartiers){
      const f=m.plans[0];
      yield {matiere:'bati',P:f.p,I:f.I,m:repere,x:m.x,y:sol,z:m.z};
    }
  }});
  // Une fenêtre peut renvoyer le rayon sur un volet, à 25 cm en retrait.
  // Pour la fixation, ne retenir que les coques porteuses de la façade.
  const echelles=[],tablettes=[];
  const mur=indexer({surfaces:function*(){
    for(const m of quartiers){
      const {p:P,I}=m.plans[0],faces=[];
      for(const g of decouper({P,I})){
        const b=limites(g.ids,P),h=b.Y-b.y;
        if(g.faces.length<=12&&h>.025&&h<.095&&Math.max(b.X-b.x,b.Z-b.z)>1.2){
          tablettes.push({x:m.x+(b.x+b.X)/2,z:m.z+(b.z+b.Z)/2,y:sol+b.y,h,
            points:g.ids.map(i=>[m.x+P[i],m.z+P[i+2]])});
        }
        if(h<1.5)continue;
        if(g.faces.length===10&&b.X-b.x<.12&&b.Z-b.z>.7&&b.Z-b.z<1.6){
          const haut=g.ids.find(i=>P[i+1]===b.Y);
          echelles.push({x:m.x+(b.x+b.X)/2,z:m.z+(b.z+b.Z)/2,y:sol+b.y,h,
            l:b.Z-b.z,s:Math.sign(P[haut+2]-(b.z+b.Z)/2)});
        }
        if(Math.max(b.X-b.x,b.Z-b.z)<.25)continue;
        for(const i of g.faces)faces.push(I[i],I[i+1],I[i+2]);
      }
      yield {matiere:'bati',P,I:faces,m:repere,x:m.x,y:sol,z:m.z};
    }
  }});
  // Les deux montants inclinés et leurs barreaux se déplacent ensemble.
  for(const a of echelles)for(const b of echelles){
    if(b.x-a.x<.25||b.x-a.x>.65||Math.abs(a.z-b.z)+Math.abs(a.h-b.h)+Math.abs(a.y-b.y)>.01||a.s!==b.s)continue;
    const x=(a.x+b.x)/2,z=a.z+a.s*a.l/2;
    const d=Math.abs(mur(x,a.y+a.h-.04,z,0,0,a.s,.65));
    if(!isFinite(d)||d<.03)continue;
    modifier(x,a.y,a.z,a.l,(dx,dy,dz)=>{
      if(Math.abs(dx)>(b.x-a.x)/2+.09||dy<-.01||dy>a.h+.01||Math.abs(dz-a.s*a.l*(dy/a.h-.5))>.065)return;
      return [dx,dy+sol-a.y,dz+a.s*(d+.035)];
    });
  }
  function ancrer(ancre,lot,nom){
    const l=Math.hypot(ancre[0],ancre[8]),p=Math.hypot(ancre[2],ancre[10]);
    const u=ancre[2]/p,v=ancre[10]/p;
    const x=ancre[3]+lot.x,z=ancre[11]+lot.z,y=ancre[7]+sol+(nom==='appentis_a'?2:1.9);
    const largeur=l*(nom==='appentis_a'?1.95:1.7)*.48;
    let cout=1e6,lat=0,profondeur=0;
    for(const q of [0,.12,-.12,.25,-.25,.4,-.4,.62,-.62]){
      const portee=t=>Math.abs(rayon(x+u*.36+v*(q+t),y,z+v*.36-u*(q+t),-u,0,-v,.85));
      const a=portee(largeur),b=portee(-largeur);
      if(!isFinite(a+b))continue;
      const d=Math.min(.29,Math.max(0,Math.max(a,b)-.32));
      const note=d+Math.abs(q)+Math.abs(a-b)*.65;
      if(note<cout){cout=note;lat=q;profondeur=d;}
    }
    const racines=(q)=>[-largeur,largeur].map(t=>Math.abs(mur(x+u*.44+v*(q+t),y,z+v*.44-u*(q+t),-u,0,-v,.94)));
    if(Math.max(...racines(lat))>.44+profondeur-.01){
      let meilleur=Infinity;
      for(let j=-12;j<=12;j++){
        const q=j*.08,[a,b]=racines(q);
        if(!isFinite(a+b)||Math.abs(a-b)>.12)continue;
        const note=Math.abs(q)+Math.abs(a-b)+Math.abs(a-.44);
        if(note<meilleur){meilleur=note;lat=q;profondeur=Math.max(a,b)-.39;}
      }
    }
    ancre[3]+=lat*v-profondeur*u;
    ancre[11]-=lat*u+profondeur*v;
    return ancre;
  }
  function suspendre(x,y,z){
    let haut=0;
    modifier(x,y,z,.04,(dx,dy,dz)=>{
      if(Math.hypot(dx,dz)<.022&&dy>1.3&&dy<3)haut=Math.max(haut,dy);
    });
    if(!haut)return;
    const portee=(u,v)=>Math.abs(rayon(x+u,y+1.6,z+v,0,1,0,2.4));
    let cote=portee(.032,0),cale;
    if(!isFinite(cote)){
      // Traverser l'oculus avec une barre qui prend sur les deux lèvres.
      for(const [u,v]of [[0,1],[1,0]]){
        for(let l=.25;l<=1.65;l+=.09){
          const a=portee(u*l,v*l),b=portee(-u*l,-v*l);
          if(!isFinite(a+b)||Math.abs(a-b)>.1)continue;
          cote=Math.max(a,b);
          cale=[x,y+1.6+cote-.036,z,u?l*2+.25:.05,.07,v?l*2+.25:.05,0];
          break;
        }
        if(cale)break;
      }
    }
    if(!isFinite(cote))return;
    modifier(x,y,z,.05,(dx,dy,dz)=>{
      if(Math.hypot(dx,dz)<.025&&Math.abs(dy-haut)<.03)return [dx,1.6+cote+.012,dz];
    });
    return cale;
  }
  return {ancrer,suspendre,mur,tablettes};
}
