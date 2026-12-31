// Millimètres, museau vers +Z. Champ continu des herbivores, sections articulées du chien.
// node jeu/terre/outils/estive.mjs (contrôles) ou fabriquer_estive.gd (cuisson).
import { Vector3 as V } from '../../../vendor/three/three.module.js';

import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {berger} from './fabriquer_estive_chien.mjs';
import {peigne} from './fabriquer_estive_poil.mjs';

const { sin, cos, PI, round, max, min, abs, sqrt, exp, hypot } = Math;
const saturer = t => max(0,min(1,t));
const doux = (a,b,x) => {const t=saturer((x-a)/(b-a)); return t*t*(3-2*t)};
const meler = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);
const ton = (a,k) => a.map(v=>saturer(v*k));
const couleur = s => s.match(/../g).map(x=>(parseInt(x,16)/255)**2.2);
const [creme,paille,terre,brun,cuir,nuit,rose,corne] =
  'e4d4b8 bfa17b 92694a 613c2c 452d25 1e1718 925d50 342826'.split(' ').map(couleur);
const X = new V(1,0,0);
const pas=9, nx=77, ny=141, nz=188, plan=nx*ny;
const sommet=(x,y,z)=>new V((x-38)*pas,(y-4.25)*pas,(z-102)*pas);

// Union polynomiale : les poids du squelette suivent exactement le même
// arrondi que la surface. Pas de parois cachées à la racine des membres.
function champ() {
  const d=new Float32Array(plan*nz).fill(500);
  const poids=Array.from({length:4},()=>new Float32Array(d.length));
  function ajouter(centre,boite,k,os,distance) {
    const [cx,cy,cz]=centre, [rx,ry,rz]=boite;
    const x0=max(0,Math.floor(38+(cx-rx-k)/pas)), x1=min(nx-1,38+(cx+rx+k)/pas);
    const y0=max(0,Math.floor(4.25+(cy-ry-k)/pas)), y1=min(ny-1,4.25+(cy+ry+k)/pas);
    const z0=max(0,Math.floor(102+(cz-rz-k)/pas)), z1=min(nz-1,102+(cz+rz+k)/pas);
    for(let z=z0;z<=z1;z++) for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) {
      const i=x+y*nx+z*plan;
      const a=distance((x-38)*pas-cx,(y-4.25)*pas-cy,(z-102)*pas-cz);
      if(a>=d[i]+k) continue;
      const f=saturer(.5+.5*(d[i]-a)/k);
      d[i]+=(a-d[i])*f-k*f*(1-f);
      for(let j=0;j<4;j++) poids[j][i]+=f*((os[j]||0)-poids[j][i]);
    }
  }
  function ell(c,r,k,os=[],angle=0) {
    const [a,b,h]=r, m=min(...r), u=cos(angle), v=sin(angle);
    ajouter(c,[a,hypot(b*u,h*v),hypot(h*u,b*v)],k,os,(x,y,z)=>
      (sqrt((x/a)**2+((u*y+v*z)/b)**2+((u*z-v*y)/h)**2)-1)*m);
  }
  function courbe(points,k,os,largeur=1) {
    for(let i=1;i<points.length;i++){
      const [x,y,z,r]=points[i-1],[a,b,c,t]=points[i];
      const u=(a-x)/largeur,v=b-y,w=c-z, l=u*u+v*v+w*w, dr=t-r;
      const R=max(r,t);
      ajouter([x,y,z],[abs(a-x)+R*largeur,abs(v)+R,abs(w)+R],i===1?k:min(k,R*.28),os,(dx,dy,dz)=>{
        dx/=largeur;
        const f=saturer((dx*u+dy*v+dz*w)/l);
        return sqrt((dx-f*u)**2+(dy-f*v)**2+(dz-f*w)**2)-r-dr*f;
      });
    }
  }
  return {d,poids,ajouter,ell,courbe};
}

function sculpter(espece) {
  const brebis=espece===0, bouc=espece===1;
  const g=champ(), {ell,courbe,ajouter}=g;
  const cou=[1], tete=[1,1], queue=[0,0,0,1], jambe=[0,0,1];
  const pivot=new V(0,895,435);
  const pente=bouc?.48:.56, fin=bouc?.84:1;
  const crane=(x,y,z)=>new V(x*fin,y,z).applyAxisAngle(X,pente).add(pivot);
  const local=p=>p.clone().sub(pivot).applyAxisAngle(X,-pente);

  if(brebis) {
    ell([0,535,-273],[211,226,217],30);
    ell([0,509,-40],[238,242,358],81);
    ell([0,535,189],[204,231,226],85);
    ell([0,581,269],[169,209,148],90,cou,.5);
    ell([0,730,331],[119,205,111],62,cou,.48);
    ell([0,533,-491],[111,130,79],32,queue);
    courbe([[0,459,-505,67],[0,379,-483,43],[0,319,-502,18]],28,queue);
  } else {
    ell([0,551,-251],[153,164,183],30);
    ell([0,514,-29],[178,197,300],48);
    ell([0,540,184],[153,203,200],58);
    ell([0,614,269],[102,193,118],68,cou,.44);
    ell([0,754,350],[78,184,80],46,cou,.44);
    courbe([[0,616,-373,38],[0,659,-430,41],[0,705,-470,33],[0,770,-495,11]],26,queue);
  }
  ell([0,837,399],[86*fin,123,86*fin],38,cou,.59);

  // La boîte crânienne et le menton se rejoignent sous les lèvres.
  function face(y,z,w,h,l,k,angle=0) {
    ell(crane(0,y,z).toArray(),[w*fin,h,l],k,tete,pente+angle);
  }
  face(0,30,94,96,101,44);
  face(-4,101,76,82,92,30,.05);
  face(-12,176,56,60,67,24,.15);
  face(-53,155,47,33,78,19,-.13);
  face(-19,222,47,39,33,16);
  if(bouc) courbe([[0,755,558,28],[0,702,566,33],[0,652,558,23],[0,591,536,9]],17,tete,.85);
  for(const s of [-1,1]) {
    // Conque cintrée, bord roulé et bout arrondi. Coordonnées dans le plan
    // de l'oreille : t le long du pavillon, u dans sa largeur.
    ajouter([s*(bouc?125:144),bouc?879:898,419],[117,124,80],14,tete,(x,y,z)=>{
      const t=s*x/(bouc?78:94), u=(y+(bouc?48:32)*t+15*t*t)/39;
      const pli=z+29*t+14*(1-u*u)-7*t*t;
      return (sqrt(t*t+u*u+(pli/16)**2)-1)*16;
    });
    if(bouc) courbe([[s*42,951,439,33],[s*48,1007,423,29],[s*64,1064,381,25],
      [s*87,1109,312,19],[s*112,1137,229,13],[s*139,1147,147,7]],12,tete);
    for(const avant of [true,false]) {
      const x=s*(bouc?96:117), dz=-s*(avant?34:39);
      const pied=(avant?280:-276)+dz;
      const trajet=avant?[[480,237,80],[335,220,56],[231,256,34],[185,258,26],[91,246,25],[52,262,23]]:
        [[493,-293,107],[344,-233,89],[230,-338,42],[195,-334,28],[91,-309,27],[53,-294,22]];
      const chemin=trajet.map(([y,z,r])=>[x,y,z+dz*doux(516,243,y),r*(bouc?.84:1)]);
      courbe(chemin,63,jambe,.85);
      const k=bouc?.85:1;
      ell([x,28,pied-11],[30*k,31,39*k],12,jambe);
      for(const doigt of [-1,1])
        ell([x+doigt*15*k,18,pied+16],[17*k,22,36*k],6,jambe,.18);
    }
  }
  return {g,bouc,brebis,local,crane,fin};
}


// Un sommet par cube traversé, au barycentre des intersections. Les quatre
// cubes autour d'une arête traversée donnent un quadrilatère orienté.
function extraire({d,poids}) {
  const v=[], faces=[], ids=new Int32Array(d.length).fill(-1);
  const axes=[1,nx,plan];
  // Lever les ambiguïtés de selle de la grille avant triangulation.
  for(let tour=0;tour<5;tour++) {
    let n=0;
    for(let i=plan;i<d.length-plan-nx;i++) if(abs(d[i])<pas*2) {
      for(let j=0;j<3;j++) {
        const a=i+axes[j],b=i+axes[(j+1)%3],c=a+b-i;
        if((d[i]<0)===(d[c]<0) && (d[a]<0)===(d[b]<0) && (d[a]<0)!==(d[i]<0)){
          const k=[i,a,b,c].reduce((u,v)=>abs(d[u])<abs(d[v])?u:v);
          d[k]=d[k]<0?2:-2;
          n++;
        }
      }
    }
    if(!n) break;
  }
  const coins=[0,1,nx,nx+1,plan,plan+1,plan+nx,plan+nx+1];
  for(let z=1;z<nz-1;z++) for(let y=1;y<ny-1;y++) for(let x=1;x<nx-1;x++) {
    const i=x+y*nx+z*plan;
    if(abs(d[i])>pas*3) continue;
    let masque=0;
    for(let j=0;j<8;j++) if(d[i+coins[j]]<0) masque|=1<<j;
    if(!masque||masque===255) continue;
    let n=0;
    const p=new V(), w=[0,0,0,0];
    for(let j=0;j<8;j++) for(let a=0;a<3;a++) {
      if(j&(1<<a)) continue;
      const l=i+coins[j], r=l+axes[a];
      if((d[l]<0)===(d[r]<0)) continue;
      const t=d[l]/(d[l]-d[r]);
      p.add(sommet(x+(j&1),y+((j>>1)&1),z+(j>>2)));
      p.setComponent(a,p.getComponent(a)+pas*t);
      for(let m=0;m<4;m++) w[m]+=poids[m][l]*(1-t)+poids[m][r]*t;
      n++;
    }
    ids[i]=v.length;
    v.push({p:p.multiplyScalar(1/n),w:w.map(b=>b/n)});
    for(let a=0;a<3;a++) {
      if((d[i]<0)===(d[i+axes[a]]<0)) continue;
      const u=axes[(a+1)%3],h=axes[(a+2)%3];
      const A=ids[i], B=ids[i-u], C=ids[i-u-h], D=ids[i-h];
      if(min(B,C,D)<0) throw Error('Champ tronqué');
      if(d[i]<0) faces.push([A,B,C],[A,C,D]);
      else faces.push([A,C,B],[A,D,C]);
    }
  }
  return {v,faces};
}

function normale(v,[a,b,c]) {
  return v[b].p.clone().sub(v[a].p).cross(v[c].p.clone().sub(v[a].p));
}
function voisinage({v,faces}) {
  for(const a of v) {a.voisins=new Set(); a.faces=[]}
  for(const f of faces) {
    f.n=normale(v,f).normalize();
    for(let k=0;k<3;k++) {
      const a=v[f[k]];
      a.voisins.add(f[(k+1)%3]);
      a.faces.push(f);
    }
  }
}
function lisser(m,force) {
  voisinage(m);
  const {v}=m;
  for(const a of v) {
    const p=new V(), w=[0,0,0,0];
    for(const i of a.voisins) {
      p.add(v[i].p);
      for(let j=0;j<4;j++) w[j]+=v[i].w[j];
    }
    a.q=p.multiplyScalar(1/a.voisins.size);
    a.w2=meler(a.w,w.map(x=>x/a.voisins.size),.32);
  }
  for(const a of v) {
    a.p.lerp(a.q,force);
    a.w=a.w2;
  }
}

// Contractions indépendantes, classées par erreur aux plans tangents.
// Une contraction garde l'un des deux sommets : toutes les faces restantes
// existent à l'identique à la fin du fondu, même en mouvement.
function reduire(m,limite,modele) {
  const origine=m.v.map((_,i)=>i);
  // Réserver des appuis réels et les extrémités, même à cent triangles.
  const fixes=new Set();
  function fixer(x,y,z) {
    const p=new V(x,y,z);
    fixes.add(m.v.reduce((a,b)=>a.p.distanceToSquared(p)<b.p.distanceToSquared(p)?a:b));
  }
  const {bouc}=modele;
  if(limite<1000) {
    fixer(0,770,675);
    fixer(0,750,-245);
    fixer(0,740,122);
    fixer(0,990,455);
    fixer(0,500,-461);
    for(const s of [-1,1]) {
      if(bouc) fixer(137*s,1147,147);
      fixer(102*s,887,512);
      if(limite>100) {
        fixer(s*48,763,628);
        fixer(s*(bouc?189:214),857,405);
        fixer(s*(bouc?157:179),914,425);
      }
      fixer(190*s,528,140);
      fixer(181*s,528,-231);
      for(const avant of [true,false]) {
        const x=s*(bouc?96:117), z=(avant?280:-276)-s*(avant?34:39);
        fixer(x-29,0,z-19); fixer(x+23,0,z+27);
        if(limite===100) {
          const genou=z+(avant?-30:-47);
          fixer(x,235,genou-39); fixer(x,235,genou+36);
        } else {
          fixer(x+32,0,z-24); fixer(x,0,z+54);
        }
        if(limite>100) {
          fixer(x,65,z-39); fixer(x-26,65,z+15); fixer(x+26,65,z+15);
        }
      }
    }
  }
  while(m.faces.length>limite) {
    voisinage(m);
    const {v,faces}=m;
    const candidats=[];
    for(const [i,a] of v.entries()) {
      if(fixes.has(a)) continue;
      let cout=Infinity, cible;
      for(const j of a.voisins) {
        const b=v[j], delta=b.p.clone().sub(a.p);
        let e=delta.lengthSq()*.035;
        for(const f of a.faces) e+=f.n.dot(delta)**2;
        if(limite<1000) {
          e+=a.w.reduce((s,w,k)=>s+(w-b.w[k])**2,0)*1100;
          if(a.p.y<14 && b.p.y>20) e+=9000;
          // Une diagonale de l'aine au pied donnerait une jambe en voile.
          for(const k of a.voisins) {
            const p=v[k].p;
            if(min(p.y,b.p.y)<160)
              e+=2*max(0,abs(p.z-b.p.z)-107,abs(p.x-b.p.x)-89,abs(p.y-b.p.y)-290)**2;
          }
        }
        if(faces.length<260) candidats.push({i,j,cout:e*(a.p.y<250?1.35:1)});
        if(e<cout) {cout=e;cible=j}
      }
      if(faces.length<260) continue;
      const {x,y,z}=a.p;
      if(limite>1000) {
        if(y<68) cout*=3.4;
        if(y>630 && z>365) cout*=4.2;
        if(y>625 && z>530) cout*=2.6;
        if(y>955 && modele.bouc) cout*=1.6;
        if(modele.brebis && y>265 && z<343) cout*=1.5;
      }
      if(limite<1000 && y<250) cout*=limite===100?1.35:2.4;
      candidats.push({i,j:cible,cout});
    }
    candidats.sort((a,b)=>a.cout-b.cout);
    const renvoi=v.map((_,i)=>i), pris=new Uint8Array(v.length);
    let n=0;
    for(const {i,j} of candidats) {
      if(pris[i]||pris[j]||j===undefined) continue;
      const a=v[i], b=v[j];
      let commun=0;
      for(const k of a.voisins) if(b.voisins.has(k)) commun++;
      if(commun!==2) continue;
      let valide=true;
      for(const f of a.faces) if(!f.includes(j)) {
        const h=normale(v,f.map(k=>k===i?j:k));
        if(h.dot(f.n)<max(.001,h.length()*(limite>1000?.45:.06))) {valide=false;break}
      }
      if(!valide) continue;
      renvoi[i]=j;
      pris[i]=pris[j]=1;
      for(const k of a.voisins) pris[k]=1;
      if(++n*2>=faces.length-limite) break;
    }
    if(!n) throw Error('Réduction bloquée à '+faces.length);
    const reste=[], index=[];
    for(const [i,a] of v.entries()) if(renvoi[i]===i) {index[i]=reste.length;reste.push(a)}
    const vers=renvoi.map(j=>index[j]);
    for(let i=0;i<origine.length;i++) origine[i]=vers[origine[i]];
    m={v:reste,faces:faces.map(f=>f.map(k=>vers[k])).filter(([a,b,c])=>a!==b&&a!==c&&b!==c)};
  }
  return {...m,origine};
}
function verifier(m) {
  const {v,faces}=m, aretes=new Set();
  for(const f of faces) {
    if(normale(v,f).length()<.001) throw Error('Face plate');
    for(let i=0;i<3;i++) {
      const a=f[i],b=f[(i+1)%3], cle=a*v.length+b;
      if(aretes.has(cle)) throw Error('Arête multiple en '+JSON.stringify(v[a].p));
      aretes.add(cle);
    }
  }
  if(faces.length!==2*v.length-4) throw Error('Peau non sphérique '+(2*v.length-faces.length));
  for(const cle of aretes) if(!aretes.has((cle%v.length)*v.length+Math.floor(cle/v.length))) throw Error('Bord libre');
}
function normales(m) {
  const {v,faces}=m;
  for(const a of v) a.n=new V();
  for(const f of faces) {
    const n=normale(v,f).normalize();
    for(let i=0;i<3;i++) {
      const a=v[f[i]], b=v[f[(i+1)%3]], c=v[f[(i+2)%3]];
      const angle=b.p.clone().sub(a.p).angleTo(c.p.clone().sub(a.p));
      a.n.addScaledVector(n,angle);
    }
  }
  for(const a of v) a.n.normalize();
}


// Les mèches principales sont des bosses du derme. Superposer des ondes
// obliques déphasées évite les lignes de latitude et les cellules de Voronoï.
function peindre(m,b) {
  const {bouc,brebis,local,fin}=b;
  const poil=bouc?terre:creme;
  normales(m);
  for(const a of m.v) {
    const {p,n,w}=a, {y,z}=p, x=abs(p.x), [cou,tete,patte,queue]=w;
    const q=local(p), u=abs(q.x)/fin;
    const bas=doux(405,205,y)*patte;
    const laine=(1-tete)*(1-bas);
    const t=.044*z+sin(.032*y+.014*x), r=.052*y+.6*cos(.038*x-.022*z);
    const f=sin(t+.026*p.x)*sin(r-.014*z)+.61*cos(.047*p.x+.76*r-.63*t)+.34*sin(1.7*t+.69*r);
    const touffe=Math.tanh(.94*f);
    const ombre=doux(536,273,y);
    let c=meler(poil,bouc?cuir:paille,ombre*.75);
    if(bouc) c=meler(c,cuir,doux(600,749,y)*(1-cou)*.73);
    const relief=brebis?11:4;
    p.addScaledVector(n,laine*touffe*relief);
    p.y-=laine*ombre*(bouc?19:8)*(.5+.5*sin(.061*z+.036*x+sin(t)));
    c=ton(c,(1-.24*ombre+.09*n.y)*(1+laine*touffe*(brebis?.19:.09)));
    if(brebis) c=meler(c,paille,.29*laine*doux(.08,-.9,touffe));
    let robe=bouc?cuir:brun;
    const arcade=exp(-(((q.y-23)/36)**2+((q.z-81)/41)**2));
    robe=meler(robe,paille,.35*doux(48,90,q.y));
    robe=meler(robe,terre,.31*doux(117,213,q.z));
    robe=ton(robe,(.94+.14*n.y)*(1-.5*arcade));
    const oreille=doux(79,108,u)*doux(86,28,q.z);
    if(y>795 && oreille>0) {
      const t=(x-(bouc?125:144))/(bouc?78:94);
      const h=(y-(bouc?879:898)+(bouc?48:32)*t+15*t*t)/39;
      p.z-=oreille*10*exp(-2*t*t-4*h*h);
    }
    const pavillon=meler(ton(brun,.81),rose,doux(.15,.83,n.z));
    robe=meler(robe,pavillon,oreille);
    if(bouc) {
      robe=meler(robe,meler(paille,corne,doux(921,1133,y)),doux(956,990,y));
      robe=meler(robe,meler(cuir,nuit,doux(752,620,y)),doux(773,744,y)*doux(485,545,z));
    }
    const truffe=doux(216,242,q.z)*doux(-58,-24,q.y);
    robe=meler(robe,corne,truffe);
    c=meler(c,robe,max(oreille*doux(784,845,y),doux(.09,.9,tete)));
    c=meler(c,meler(cuir,terre,.36),bas);
    c=meler(c,nuit,doux(57,36,y));
    if(y<8) p.y=max(0,y);
    a.c=c;
    a.uv=[0,0];
  }
  normales(m);
  adoucir(m,.56);
  adoucir(m,.32);
}
function adoucir(m,k) {
  voisinage(m);
  for(const a of m.v) {
    a.q=new V();
    for(const i of a.voisins) a.q.add(m.v[i].n);
  }
  for(const a of m.v) a.n.lerp(a.q.normalize(),k*doux(45,112,a.p.y)*(1-.56*a.w[1])).normalize();
}

// La cornée et le rebord des paupières suivent le plan de la joue.
// Mesurer l'abscisse sur les triangles définitifs, pas sur l'ellipsoïde.
function regard(m,b,s) {
  const {local,crane,fin}=b;
  const z0=82,y0=23;
  const joue=m.v.map(a=>local(a.p));
  function surface(y,z) {
    let x=0;
    for(const f of m.faces) {
      const [a,p,q]=f.map(k=>joue[k]);
      const u=p.y-a.y,v=p.z-a.z,h=q.y-a.y,k=q.z-a.z;
      const det=u*k-v*h;
      if(abs(det)<1e-6) continue;
      const i=((y-a.y)*k-(z-a.z)*h)/det,j=((z-a.z)*u-(y-a.y)*v)/det;
      const hJoue=s*(a.x+(p.x-a.x)*i+(q.x-a.x)*j);
      if(i>=0&&j>=0&&i+j<=1 && hJoue<107) x=max(x,hJoue);
    }
    return x;
  }
  const v=[],faces=[], N=12;
  function point(u,h,d) {
    const y=y0+14*h+(8)*u,z=z0+20*u-(5)*h;
    const p=crane(s*(surface(y,z)+d)/fin,y,z);
    v.push({p,c:cuir,os:6,w:[1,1,0,0],uv:[u,h]});
  }
  point(0,0,8);
  for(const [r,d] of [[.85,4],[1.08,6],[1.42,-3]]) {
    const index=v.length;
    for(let i=0;i<N;i++) {
      const t=2*PI*i/N, j=index+i,l=index+(i+1)%N;
      point(r*cos(t),r*sin(t)*(.9+.1*abs(sin(t))),d);
      if(index===1) faces.push([0,j,l]);
      else faces.push([j-N,j,l],[j-N,l,l-N]);
    }
  }
  if(s>0) for(const f of faces) f.reverse();
  normales({v,faces});
  return {v,faces};
}

// Quelques poils de garde, groupés par deux ou trois. La racine, la
// normale, la teinte et la cible du fondu sont celles du sommet porteur.
function franges(m,suivant,b) {
  const sources=m.v.slice();
  for(const s of [-1,1]) {
    const lieux=[[147,651,294],[117,341,63],[126,354,-149],[154,330,-252],[91,471,-452]];
    for(const [x,y,z] of lieux) {
      const centre=new V(s*x,y,z);
      const k=sources.reduce((j,a,i)=>a.p.distanceToSquared(centre)<sources[j].p.distanceToSquared(centre)?i:j,0);
      const a=sources[k], n=a.n;
      const d=new V(-s*.13,-1,-.55);
      const l=d.cross(n).normalize();
      for(let j=-1;j<=1;j++) {
        const longueur=22*(1-.24*abs(j)+.1*j);
        const axe=new V(-s*.13,-1,-.55).normalize().multiplyScalar(longueur);
        const debut=a.p.clone().addScaledVector(l,3*j).addScaledVector(n,-2);
        const bout=a.p.clone().add(axe).addScaledVector(l,8*j).addScaledVector(n,6);
        const index=m.v.length;
        for(const p of [debut.clone().addScaledVector(l,-1.7),debut.clone().addScaledVector(l,1.7),bout]) {
          const uv=a.uv;
          m.v.push({...a,p,uv});
          suivant.origine.push(suivant.origine[k]);
        }
        m.faces.push([index,index+1,index+2],[index,index+2,index+1]);
      }
    }
  }
}

function poilChevre(m,suivant) {
  const meche=peigne(m.v,m.faces,suivant.origine,false);
  for(const s of [-1,1]) {
    // Barbiche en éventail, deux nappes sous le ventre et aux cuisses.
    for(const [x,y,z,dx,dy,dz,l] of [
      [16,704,568,9,-108,4,16],[12,672,559,3,-97,-32,15],[16,695,546,9,-87,-44,17],
      [101,389,191,8,-76,-41,28],[128,392,126,6,-109,-45,33],
      [122,365,73,4,-94,-39,31],[100,350,18,4,-87,-39,34],
      [104,357,-47,8,-108,-49,36],[126,383,-107,8,-124,-52,39],
      [121,391,-170,7,-108,-44,36],[139,394,-232,9,-106,-45,31],
      [132,402,-296,14,-94,-55,31],[99,416,-362,9,-104,-43,26],
      [64,633,337,29,-91,3,25],[86,556,322,22,-94,8,32],
      [99,284,190,5,-69,-7,15],[92,290,-317,6,-67,-38,18],
      [24,748,185,4,7,-99,25],[19,735,115,6,6,-107,24],
      [23,716,33,8,9,-89,25],[22,706,-41,6,7,-115,24],
      [27,699,-122,9,13,-95,28],[19,713,-209,9,9,-116,23]
    ]) meche(s*x,y,z,s*dx,dy,dz,l,9);
  }
}

export function fabriquer(espece) {
  const b=sculpter(espece);
  const brut=extraire(b.g);
  verifier(brut);
  lisser(brut,.52); lisser(brut,.37);
  const proche=reduire(brut,espece===0?2620:2524,b);
  lisser(proche,.28);
  // Détendre les couronnes du bout du nez après les contractions.
  voisinage(proche);
  for(const a of proche.v) {
    const moyenne=new V();
    for(const k of a.voisins) moyenne.add(proche.v[k].p);
    a.arrondi=a.p.clone().lerp(moyenne.multiplyScalar(1/a.voisins.size),.33*doux(495,565,a.p.z));
  }
  for(const a of proche.v) a.p=a.arrondi;
  peindre(proche,b);
  const moyen=reduire(proche,espece===1?382:376,b);
  const loin=reduire(moyen,100,b);
  const niveaux=[proche,moyen,loin];
  for(const m of niveaux) {
    verifier(m);
    // Chaque distance a ses propres normales.
    m.v=m.v.map(({p,n,c,w,uv})=>({p,n,c,w,uv}));
    if(m!==proche) {normales(m);adoucir(m,.25)}
    // Sur un jarret réduit à quelques faces, ramener la moyenne des
    // normales du bon côté du plan sans dédoubler les sommets.
    for(let tour=0;tour<12;tour++) {
      for(const f of m.faces) {
        const n=normale(m.v,f).normalize();
        const moyenne=f.reduce((s,k)=>s.add(m.v[k].n),new V()).multiplyScalar(1/3);
        const manque=.09-n.dot(moyenne);
        if(manque>0) for(const k of f) m.v[k].n.addScaledVector(n,manque).normalize();
      }
    }
  }
  for(const m of niveaux) {
    for(const f of m.faces) {
      const somme=f.reduce((s,k)=>s.add(m.v[k].n),new V());
      if(!(somme.dot(normale(m.v,f))>0)) throw Error('Normale rentrante');
    }
  }
  if(b.bouc) poilChevre(proche,moyen);
  else franges(proche,moyen,b);
  for(const s of [-1,1]) {
    const oeil=regard(proche,b,s);
    const base=proche.v.length;
    const centre=oeil.v[0].p;
    const cible=moyen.v.reduce((k,a,i)=>a.p.distanceToSquared(centre)<moyen.v[k].p.distanceToSquared(centre)?i:k,0);
    for(const a of oeil.v) {proche.v.push(a);moyen.origine.push(cible)}
    proche.faces.push(...oeil.faces.map(f=>f.map(k=>base+k)));
  }
  const ligne=a=>[...a.p.toArray().map(x=>x*.001),...a.n.toArray(),...a.c];
  const poids=a=>[0,2].map(j=>round(255*a.w[j])+256*round(255*a.w[j+1]));
  return niveaux.map(({v,faces},i)=>{
    const suivant=niveaux[i+1];
    if(suivant) {
      const repliees=faces.map(f=>f.map(k=>suivant.origine[k]))
        .filter(([a,b,c])=>a!==b&&a!==c&&b!==c);
      if(JSON.stringify(repliees)!==JSON.stringify(suivant.faces))
        throw Error('Discontinuité au changement de niveau');
    }
    const sommets=v.map((a,k)=>{
      const fin=suivant?suivant.v[suivant.origine[k]]:a;
      return [...ligne(a),...ligne(fin),i===0?(a.os||0):-1,...a.uv,...fin.uv,...poids(a),...poids(fin)].map(x=>round(x*1e6)/1e6);
    });
    return {sommets,faces:faces.flatMap(([a,b,c])=>[a,c,b])};
  });
}

// Entrée
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const moutons=fabriquer(0);
  if(createHash('sha256').update(JSON.stringify(moutons)).digest('hex')!=='398dc8f2efdd9cb50efedc989e7ee52631e0b501d474b6226811f924bf6ca3a9')
    throw Error('Régression des trois niveaux des moutons');
  const resultat=[...moutons,...fabriquer(1),...berger()];
  if(process.argv.includes('--donnees')) console.log(JSON.stringify(resultat));
  else for(const {faces,sommets} of resultat) console.log(faces.length/3, sommets.length);
}

