// Sections anatomiques en mm. Chaque anneau décrit les deux poses de la
// même peau. Les sommets retenus au loin appartiennent aussi au plan proche.
import { Vector3 as V } from '../../../vendor/three/three.module.js';

import {peigne} from './fabriquer_estive_poil.mjs';
const {sin,cos,PI,abs,round,min,max,hypot}=Math;
const sat=x=>min(1,max(0,x));
const signe=(x,k)=>Math.sign(x)*abs(x)**k;
const melange=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*sat(t));
const ton=(a,k)=>a.map(x=>sat(x*k));
const couleur=s=>s.match(/../g).map(x=>(parseInt(x,16)/255)**2.2);
const [blanc,creux,miel,fauve,brun,nez]=
  'fff4dc c49870 e5c28e b97e4c 754833 251e20'.split(' ').map(couleur);
const tete=[1,1,0,0];
const onde=p=>sin(.061*p.x+.041*p.z-.023*p.y)+.54*cos(.038*p.x-.087*p.z+.042*p.y);
function poil(p,k=0) {
  const chaud=.09+.48*sat((605-p.y)/290)+k;
  return ton(melange(blanc,creux,chaud),.98+.065*onde(p));
}

export function berger(controle={}) {
  const v=[], faces=[], milieu=[], loin=[];
  function point(p,q,c,w,os=0,uv=null) {
    v.push({p,q,c,w,os,uv});
    return v.length-1;
  }
  // Deux pôles, les couronnes entre eux. Une rangée éliminée rejoint
  // la rangée conservée la plus proche, y compris au cours de l'assise.
  function volume(n,table,centre,extreme,section) {
    const debut=v.length, dernier=table.length-1;
    const id=(i,j)=>debut+(i===0?0:i===dernier?1+(i-1)*n:1+(i-1)*n+(j%n));
    function cible(i,j,[m,liste]) {
      if(!m) return debut;
      const r=[0,...liste,dernier].reduce((a,b)=>abs(a-i)<=abs(b-i)?a:b);
      return id(r,round(round(j*m/n)*n/m));
    }
    for(let i=0;i<=dernier;i++) for(let j=0;j<(i&&i<dernier?n:1);j++) {
      const t=2*PI*j/n+PI/2;
      section(table[i],cos(t),sin(t),i,j);
      milieu.push(cible(i,j,centre));
      // Le dernier niveau est un sous-ensemble du précédent.
      const [m,liste]=extreme;
      const a=centre[0];
      loin.push(cible(i,round(round(j*m/n)*a/(m||1))*n/a,[a,liste]));
      if(!i||i===dernier) continue;
      const l=id(i,j), r=id(i,j+1);
      faces.push([l,r,id(i+1,j)]);
      if(i===1) faces.push([r,l,debut]);
      else faces.push([l,id(i-1,j+1),r]);
    }
    if(!extreme[0]) loin.fill(loin[face+1+3*20+(v[debut].p.x>0?15:5)],debut);
    return debut;
  }

  // Pointe du panache -> sternum. Dessus et dessous indépendants, pour
  // porter le volume du poil SOUS la queue. Aucun raccord à la croupe.
  // z, haut, bas, demi-largeur, puis z, haut, bas assis.
  const dos=[
    [-785,353,353,0,-722,72,72],
    [-761,326,258,17,-685,85,12],
    [-710,287,194,33,-626,99,1],
    [-661,271,151,47,-568,109,0],
    [-607,286,148,50,-494,117,0],
    [-550,341,191,51,-428,124,0],
    [-502,426,258,51,-374,143,1],
    [-453,511,341,48,-318,163,15],
    [-409,568,431,46,-282,189,49],
    [-368,606,482,58,-249,220,68],
    [-346,631,370,90,-233,265,14],
    [-300,656,337,119,-195,318,0],
    [-226,665,347,130,-153,365,0],
    [-141,660,388,115,-90,428,37],
    [-68,661,382,110,-32,486,97],
    [28,668,349,126,37,555,192],
    [123,680,326,138,103,621,274],
    [192,679,322,135,156,674,315],
    [260,660,338,115,225,658,338],
    [321,607,377,88,296,614,364],
    [359,551,441,52,331,548,426],
    [366.4,495,495,0,343,488,488]];
  const tronc=volume(12,dos,[8,[3,5,8,10,12,14,17,19]],[4,[3,8,12,17]],
    ([z,h,b,r,z2,h2,b2],u,t,i)=>{
      const panache=sat((11-i)/3);
      const x=u*r, f=(1+t)/2;
      const p=new V(x,b+(h-b)*f,z);
      const q=new V(x,b2+(h2-b2)*f,z2);
      point(p,q,poil(p,.11*(1-f)-panache*.27),[0,0,0,panache]);
    });

  // Encolure, des épaules à la nuque. Sous la collerette, 129 mm pour
  // un crâne de 194. La gorge recule sous l'angle de la mandibule.
  const col=[
    [445,213,0,0],[472,228,95,98],[527,238,115,117],[587,251,112,107],
    [648,261,97,96],[703,283,77,76],[744,304,194/3+6,69],[797,348,65,58],[826,364,0,0]];
  const encolure=volume(16,col,[6,[2,4,6]],[4,[4]],([y,z,r,l],u,t,i)=>{
    const p=new V(u*r,y+t*l*.36,z-t*l);
    const f=sat((i-1)/5);
    const q=p.clone().add(new V(0,12*f,-25-68*f));
    point(p,q,poil(p,.06+.13*t),[sat((i-1)/4),sat((i-5)/2),0,0]);
  });

  // Occiput, arcades, cassure frontale puis chanfrein de 136 mm.
  const front=[
    [290,806,806,0],[299,852,752,48],[321,876,727,81],[353,887,713,95],
    [382,884,708,97],[402,871,707,93],[417,851,707,83],[426,827,707,74],
    [438,811,707,63],[463,805,707,55],[501,801,709,53],[528,798,713,51],
    [544,806,722,44],[555,802,749,35],[561,794,762,22],[562,778,778,0]];
  const face=volume(20,front,[6,[2,4,7,10,13]],[3,[4,10]],([z,h,b,r],u,t,i)=>{
    const k=i>=8?.64:.84;
    const p=new V(r*signe(u,k),(h+b+(h-b)*signe(t,k))*.5-14*sat((z-427)/130),z);
    const x=abs(p.x);
    const masque=sat((x-10+(p.y-820)*.08)/24)*sat((465-z)/41)*sat((p.y-746)/39);
    let c=melange(blanc,miel,masque*.96);
    c=melange(c,fauve,.95*masque*sat((888-p.y)/51));
    c=melange(c,creux,.35*sat((761-p.y)/39));
    c=melange(c,nez,sat((z-532)/11)*sat((p.y-731-.008*x*x)/13));
    point(p,p.clone().add(new V(0,12,-93)),c,tete);
  });

  for(const s of [-1,1]) {
    // Bord avant et bord arrière se rejoignent sous la joue.
    volume(8,[[65,847,345,0,0],[83,842,344,18,40],[98,825,345,23,55],
      [107,797,351,22,55],[106,754,361,18,40],[101,722,374,12,21],[97,700,386,0,0]],
      [3,[2,4]],[0,[]],([x,y,z,r,l],u,t)=>{
        const p=new V(x*s+r*u-s*t*t*r*.42,y+t*5,z+t*l);
        point(p,p.clone().add(new V(0,12,-93)),melange(brun,fauve,(y-698)/158+.14*t),tete);
      });

    // Épaule, coude, carpe et pied. Cuisse, grasset, jarret, métatarse.
    // Les sections du jarret pivotent vers l'horizontale en position assise.
    for(const avant of [true,false]) {
      const dz=-s*(avant?34:39);
      const membre=avant?[
        [598,200,0,0],[541,215,56,89],[462,201,65,90],[386,176,58,77],
        [332,162,45,56],[288,177,38,44],[225,191,31,34],[154,201,26,28],
        [111,204,30,34],[84,210,28,30],[63,223,35,39],[47,239,45,55],
        [31,246,50,64],[14,248,49,65],[1,247,44,59],[0,244,0,0]]:
        [[602,-242,0,0,295,-116],[534,-245,53,85,269,-110],
        [453,-238,72,117,213,-86],[384,-219,74,119,165,-75],
        [325,-190,61,99,131,-60],[283,-173,53,72,113,-30],
        [234,-223,42,60,86,-88],[177,-302,33,49,59,-169],
        [154,-323,32,42,35,-201],[108,-322,24,29,29,-168],
        [66,-308,29,34,30,-133],[47,-291,41,52,38,-110],
        [32,-277,46,61,28,-100],[14,-275,45,62,13,-98],[1,-276,41,55,1,-99],[0,-280,0,0,0,-103]];
      volume(8,membre,avant?[4,[2,4,8,13]]:[4,[2,5,8,13]],avant?[3,[4,13]]:[3,[5,13]],
        ([y,z,r,l,y2,z2],u,t,i,j)=>{
          const x=s*91+u*r, d=dz*sat((445-y)/225);
          const doigt=i>=11&&t>0?(j===0?5:-3):0;
          const p=new V(x,y,z+d+t*l+doigt);
          const q=avant?p.clone():new V(x,y2,z2+d+t*l+doigt);
          if(!avant && i>=7 && i<=10) {
            q.y+=t*[16,34,28,21][i-7];
            q.z-=t*[8,26,22,10][i-7];
          }
          if(!avant&&i>=1&&i<=6) {
            q.y+=t*[0,9,20,33,45,38,28][i];
            q.z+=t*[0,20,32,30,26,12,0][i];
          }
          const poids=sat((522-y)/170);
          const c=melange(poil(p,.08*(1-t)),blanc,.77*sat((308-y)/154));
          point(p,q,ton(c,.75+.25*sat(y/34)),[0,0,poids,0]);
        });
    }
  }

  // Mesures sur les sommets avant réduction. Repères médians de la
  // colonne et ligne horizontale de la tête, sans compter les oreilles.
  const garrot=v[tronc+1+15*12], croupe=v[tronc+1+11*12];
  const taille=garrot.p.y;
  const longueur=v[encolure-1].p.z-v[tronc+1+8*12].p.z;
  const crane=v[face+281].p.z-v[face].p.z;
  const museau=v[face+281].p.z-v[face+1+6*20].p.z;
  const largeur=2*v[face+1+3*20+15].p.x;
  const cou=2*(v[encolure+1+5*16+12].p.x-6);
  const angle=Math.atan2(garrot.q.y-croupe.q.y,garrot.q.z-croupe.q.z)*180/PI;
  const sol=min(...v.slice(tronc+1+10*12,encolure).map(a=>a.q.y));
  const mesures=[taille,longueur,crane,museau,largeur,cou,croupe.p.y,angle,sol];
  const attendues=[680,1.08*taille,.4*taille,.5*crane,194,largeur*2/3,665,45,0];
  if(!mesures.every((x,j)=>abs(x-attendues[j])<.01)) throw Error('Proportions du chien '+mesures);
  Object.assign(controle,{taille,longueur,crane,museau,largeur,cou,croupe:croupe.p.y,angle,sol});

  const base=v.length;
  function normale(a,b,c,cle) {
    return v[b][cle].clone().sub(v[a][cle]).cross(v[c][cle].clone().sub(v[a][cle])).normalize();
  }
  function lisser(indices,triangles,cle,champ) {
    for(const k of indices) v[k][champ]=new V();
    for(const f of triangles) {
      const n=normale(...f,cle);
      for(const k of f) v[k][champ].add(n);
    }
    for(const k of indices) v[k][champ].normalize();
  }
  const tous=Array.from(v.keys());
  lisser(tous,faces,'p','n');
  lisser(tous,faces,'q','assis');
  // Fondre l'ombrage des masses musculaires dans les flancs.
  for(const a of v) {
    const {x,y,z}=a.p;
    const k=sat((y-332)/92)*sat((621-y)/65)*sat((abs(x)-50)/48);
    if(k>0 && abs(z)<350) {
      const n=new V(Math.sign(x),(y-490)/240,z>0?(z-180)/260:(z+211)/230).normalize();
      a.n.lerp(n,k*.96).normalize();
      a.assis.lerp(n,k*(z>0?.91:.48)).normalize();
    }
  }
  function ancre(p,test) {
    let k=0, d=Infinity;
    for(let i=0;i<base;i++) {
      const e=p.distanceToSquared(v[i].p);
      if(e<d&&test(v[i])) {k=i;d=e}
    }
    return k;
  }
  // Orbite oblique, l'œil regarde à la fois vers l'avant et de côté.
  for(const s of [-1,1]) {
    const centre=new V(56*s,819,424);
    const k=ancre(centre,a=>a.w===tete);
    const n=new V(.68*s,.07,.73).normalize();
    const u=new V(.73*s,0,-.68).normalize();
    const h=n.clone().cross(u).multiplyScalar(s);
    // Mesurer le plan de la joue sur les triangles, y compris au bord du canthus.
    function peau(p) {
      let d=-100;
      for(const f of faces) {
        if(f[0]<face||f[0]>=face+282) continue;
        const [A,B,C]=f.map(k=>v[k].p.clone().sub(p));
        const l=B.sub(A), r=C.sub(A);
        const det=l.clone().cross(r).dot(n);
        if(det<1e-5) continue;
        const a=r.clone().cross(A).dot(n)/det,b=A.clone().cross(l).dot(n)/det;
        if(a>=0&&b>=0&&a+b<=1) d=max(d,A.dot(n)+a*l.dot(n)+b*r.dot(n));
      }
      if(d===-100) throw Error('Œil hors joue');
      return d;
    }
    const debut=v.length, N=10;
    function iris(x,y,d) {
      const p=centre.clone().addScaledVector(u,x*15).addScaledVector(h,y*10+1.1*x);
      p.addScaledVector(n,d+peau(p));
      point(p,p.clone().add(new V(0,12,-93)),brun,tete,6,[x,y]);
      const a=v.at(-1);
      a.n=n.clone().addScaledVector(u,x*.37).addScaledVector(h,y*.34).normalize();
      a.assis=a.n;
      milieu.push(milieu[k]);
    }
    iris(0,0,4);
    for(const [r,d] of [[.85,2],[1.12,3],[1.55,-3]]) {
      const index=v.length;
      for(let j=0;j<N;j++) {
        const a=index+j,b=index+(j+1)%N,t=j*PI*2/N;
        iris(r*cos(t),r*sin(t)*(.84+.16*abs(sin(t))),d);
        const tri=index===debut+1?[[debut,a,b]]:[[a-N,a,b],[a-N,b,b-N]];
        for(const f of tri) faces.push(s>0?f:f.reverse());
      }
    }
  }

  const meche=peigne(v,faces,milieu,true);
  for(const s of [-1,1]) {
    // De la joue au poitrail, les pointes suivent la pesanteur puis
    // se rabattent vers l'épaule. Deux étages de longueurs différentes.
    for(const [x,y,z,dx,dy,dz,l] of [
      [60,753,309,29,-68,-45,22],[68,728,285,32,-82,-36,25],
      [40,714,237,19,-68,-72,23],[24,677,199,8,-50,-67,26],
      [78,689,278,27,-91,-35,31],[90,640,255,36,-103,-58,30],
      [102,591,249,42,-101,-41,32],[100,565,289,38,-96,-19,36],
      [72,623,331,41,-100,11,26],[54,583,354,32,-97,20,28],
      [30,565,362,13,-104,19,23],[26,496,357,16,-89,8,24],
      [81,497,332,29,-91,-2,32],[96,451,305,20,-79,-9,24],
      [115,459,-322,30,-93,-33,32],[100,432,-346,23,-101,-33,29],
      [71,410,-348,15,-97,-54,32],[57,374,-339,19,-91,-39,26],
      [122,394,-318,20,-95,-32,29],[141,374,-284,18,-84,-35,27],
      [136,357,-255,26,-100,-29,26],[138,339,-208,16,-71,-30,25],
      [101,322,105,4,-86,-20,21],[100,274,130,6,-85,-19,19],
      [88,220,150,6,-85,-17,16],[91,283,-259,6,-72,-58,20],
      [98,238,-288,4,-69,-63,21],[96,158,-356,8,-63,-4,13],
      [94,385,24,7,-42,-58,24],[72,369,68,6,-44,-61,23],[82,390,-52,11,-36,-58,26]
    ]) meche(s*x,y,z,s*dx,dy,dz,l);
    for(const [y,z,dy,dz] of [[455,-408,-110,-16],[400,-436,-104,-20],
      [348,-456,-105,-14],[293,-485,-111,-23],[239,-514,-104,-28],
      [196,-544,-93,-32],[164,-582,-75,-38],[147,-620,-59,-42],
      [158,-668,-44,-61],[189,-708,-19,-54]])
      meche(s*21,y,z,s*6,dy*.79,dz*1.24,21,8);
  }

  // Les sommets retenus constituent eux-mêmes la cible du fondu.
  const second=[...new Set(milieu)];
  const dernier=[...new Set(second.map(k=>loin[k]))];
  const niveaux=[Array.from(v.keys()),second,dernier];
  let triangles=faces;
  return niveaux.map((ids,i)=>{
    const suivant=i===0?milieu:loin;
    const index=new Map(ids.map((k,j)=>[k,j]));

    // Deux octets libres au-dessus des poids portent la normale assise
    // en projection octaédrique. Ni attribut ni transfert supplémentaire.
    function poids(a) {
      const {x,y,z}=a.assis, l=abs(x)+abs(y)+abs(z);
      const oct=(u,b)=>round(127.5*(1+(z<0?(u<0?-1:1)*(1-abs(b)/l):u/l)));
      return [0,2].map(j=>round(255*a.w[j])+256*round(255*a.w[j+1])+65536*(j?oct(y,x):oct(x,y)));
    }
    const ligne=a=>[...a.p.toArray().map(x=>x*.001),...a.n.toArray(),...a.c];
    const pose=a=>a.uv||[a.q.y*.001,a.q.z*.001];
    // Mêmes normales en bout de fondu et au début du niveau suivant.
    const courants=ids.map(k=>({...v[k]}));
    const reduites=i<2?triangles.map(f=>f.map(k=>suivant[k])).filter(([a,b,c])=>a!==b&&a!==c&&b!==c):[];
    if(i<2) {
      lisser(niveaux[i+1],reduites,'p','n');
      lisser(niveaux[i+1],reduites,'q','assis');
    }
    const sommets=ids.map((k,j)=>{
      const a=courants[j], b=i===2?a:v[suivant[k]];
      return [...ligne(a),...ligne(b),i===0?a.os:-1,...pose(a),...pose(b),...poids(a),...poids(b)]
        .map(x=>round(x*1e6)/1e6);
    });
    const indices=triangles.flatMap(([a,b,c])=>[index.get(a),index.get(c),index.get(b)]);
    if(!sommets.flat().every(Number.isFinite)||!indices.every(Number.isInteger)) throw Error('Maillage incomplet '+i+' '+sommets.find(a=>!a.every(Number.isFinite)));
    triangles=reduites;
    return {sommets,faces:indices};
  });
}
