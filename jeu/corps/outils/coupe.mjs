// Coupe à plat dans le repère du jeu. La maille MakeHuman fournit à la fois
// le patron du haut, sa continuité sous l'aisselle et les quatre poids par point.
import { mannequin, section, rayon, budget } from './mannequins.mjs';
import { normales } from './chair.mjs';
import { adoucir, mixer, borner, unite, moins, long } from './maths.mjs';
import { RANG, J } from './squelette.mjs';
import { reduire } from './quadriques.mjs';
import { parements } from './parements.mjs';
import { tomber, bandouliere } from './tombe.mjs';
import { ranger, reperes } from './reduction.mjs';

const {abs,sign,hypot,sin,cos,atan2,min,max} = Math;
const lire=(p,i)=>Array.from(p.subarray(3*i,3*i+3));
const cloche=(x,r)=>Math.exp(-((x/r)**2));
const facteur=(c,k)=>c.map(x=>x*k);

function bords(faces) {
  const aretes=new Map();
  for(const f of faces)for(let k=0;k<3;k++){
    const a=f[k],b=f[(k+1)%3];
    if(!aretes.delete(b*65536+a))aretes.set(a*65536+b,[a,b]);
  }
  const suite=new Map(aretes.values()), anneaux=[];
  while(suite.size){
    const l=[];let i=suite.keys().next().value;
    while(suite.has(i)){l.push(i);const j=suite.get(i);suite.delete(i);i=j}
    if(i!==l[0])throw Error('Anneau ouvert');
    anneaux.push(l);
  }
  return anneaux;
}

// Tour du bas partagé avec la jupe. Traverser d'abord la diagonale courte.
function reunir(p,haut,bas,faces) {
  const a=haut.slice(),b=bas.slice();
  const angle=i=>atan2(p[3*i+2],p[3*i]);
  const sens=l=>sin(angle(l[1])-angle(l[0]));
  if(sens(a)*sens(b)<0)b.reverse();
  const distance=(i,j)=>long(moins(lire(p,i),lire(p,j)));
  let depart=0;
  for(let i=1;i<b.length;i++)if(distance(a[0],b[i])<distance(a[0],b[depart]))depart=i;
  b.push(...b.splice(0,depart));
  let i=0,j=0;
  while(i<a.length||j<b.length){
    const u=a[i%a.length],v=b[j%b.length],w=a[(i+1)%a.length],z=b[(j+1)%b.length];
    if(i<a.length&&(j===b.length||distance(w,v)<distance(u,z))){faces.push([w,u,v]);i++}
    else {faces.push([u,v,z]);j++}
  }
}

export function tailler(d,index,t,{teinte,etoffeDe,relief,tirer,fin}) {
  const h=mannequin(t.mannequin), court=t.manches.longue===false;
  const n=d.matieres.length,cap=n+h.n+12000;
  for(const [k,l] of Object.entries(d)){d[k]=new l.constructor(cap*l.length/n);d[k].set(l)}
  const {p,poids,osJeu,no,couture,couleurs,matieres,repos}=d;
  const pieces=i=>couture[3*i], y=i=>p[3*i+1];
  if(couture.some((v,i)=>i%3===0&&v===2))throw Error('Deux patrons de manche');
  const plis=tirer(t), laine=teinte(t.robe.couleur), bord=teinte(t.robe.parement||t.robe.couleur);
  const fibre=etoffeDe(t,'robe'),fil=etoffeDe(t,'manche');
  const coupes=new Map();
  function tranche(y,cote=0){
    const mm=Math.round(y*200)*5, cle=mm+cote*3000;
    if(!coupes.has(cle))coupes.set(cle,section(h,mm/1000,cote));
    return coupes.get(cle);
  }
  // Sous le col, la trame suit la pente réelle des deux trapèzes.
  // Sans la tête ni les jambes, il reste quatre bords naturels.
  const tissu=[],faces=[],patron=[];
  const dedans=i=>{
    const niveau=h.p[3*i+1];
    return niveau<1.54 && niveau>(h.membre[i]>.2 ? (court?1.255:.961) : 1.126);
  };
  for(let j=0;j<h.index.length;j+=3){
    const f=Array.from(h.index.subarray(j,j+3));
    if(f.every(dedans))patron.push(f);
  }
  const ourlets=bords(patron);
  if(ourlets.length!==4)throw Error('Vérifier la coupe de '+h.nom);
  const sommets=new Set(patron.flat());
  const epaules=tranche(J.epaule[1],1);
  const drap=tomber(t,tranche);
  const largeur=max(...epaules.points.map(q=>q.x));
  const axe=i=>h.repos[RANG[i+'D']*3];
  const ample=t.manches.ample??1;
  const libre=adoucir.bind(null,1.1,.93);
  const vides={...t,coiffe:null,burnous:null};
  const base=(i,x,Y,z,zone,c,usure=0)=>{
    p.set([x,Y,z],3*i);
    matieres[i]=5;couleurs.set(c,3*i);
    const manche=zone===2;
    const u=manche?atan2(z-.005,x-sign(x)*axe('bras'))*.068:atan2(x,-z)*.17;
    couture.set([zone,u,(manche?fil:fibre)+.5*usure],3*i);
    repos[4*i+3]=manche?.3*libre(Y)*ample:0;
  };
  const peser=(i,k)=>{
    osJeu.set(h.osJeu.subarray(4*k,4*k+4),4*i);
    poids.set(h.poids.subarray(4*k,4*k+4),4*i);
  };
  // Le mètre suit la section de chaque personne. Le décalage se fait
  // suivant la normale au deltoïde puis dans le plan des anneaux du bras.
  for(const i of sommets) {
    const [x,Y,z]=lire(h.p,i),s=sign(x),w=h.membre[i], bras=w>.5;
    const norm=lire(h.no,i), a=atan2(x,-z), bas=libre(Y);
    let direction=norm, pli, marge;
    if(bras) {
      const q=tranche(min(1.3,Y),s),rad=unite([x-q.x,0,z-q.z]);
      const vers=adoucir(1.36,1.275,Y);
      direction=unite(norm.map((v,k)=>mixer(v,rad[k],vers)));
      pli=relief(2,-s*(J.epaule[0]+abs(x)-abs(q.x)),Y,-z,plis,vides);
      const coude=cloche(Y-J.coude[1],.062);
      const aisance=hypot(x-q.x,z-q.z)*(court?.171:t.mannequin==='porteuse'?.187:.161);
      marge=mixer(.008,aisance,vers)+.010*coude+(.019+.009*ample)*bas+borner(pli,-.002,.002);
      marge+=.003*cloche(Y-1.339,.012)-.002*cloche(Y-1.319,.008);
    }else{
      pli=relief(1,-x,Y,-z,plis,t);
      marge=mixer(.018,.009,adoucir(1.37,1.52,Y))+borner(pli,-.006,.013);
    }
    const pos=[x,Y,z].map((v,k)=>v+marge*direction[k]);
    // La chaîne tombe en lignes verticales. La trame franchit les creux.
    if(!bras){
      const f=adoucir(1.465,1.36,Y)*(1-adoucir(.18,.49,w));
      const [X,Z,r]=drap(x,Y,z);
      pos[0]=mixer(pos[0],X,f);pos[2]=mixer(pos[2],Z,f);
      pos[1]=mixer(pos[1],Y,f);
      pli=mixer(pli,r,f);
    }
    // Le col descend sur la gorge et laisse voir la nuque.
    pos[1]-=adoucir(1.43,1.54,Y)*(.024+.017*cos(a));
    const haut=adoucir(1.34,1.455,Y);
    const cote=adoucir(.065,largeur*.87,abs(x));
    // Descente de la couture au-delà du trapèze. Le dessus de la robe
    // se tasse sous la laine, sans retoucher la chute des pans.
    pos[1]-=haut*cote*(t.burnous?.044:t.mannequin==='porteur'?.024:.013);
    if(t.burnous){
      const f=adoucir(1.26,1.41,Y);
      pos[0]*=1-.069*f;pos[2]*=1-.081*f;
    }
    const ton=bras?teinte(t.manches.couleur):laine;
    base(n+i,...pos,bras?2:1,facteur(ton,1+borner(pli*13,-.25,.16)));
    peser(n+i,i);
  }
  for(const f of patron)tissu.push(f.map(i=>n+i));
  // Lisser la tension entre mesures voisines. Les poids restent ceux du corps.
  const voisins=new Map();
  for(const f of tissu)for(const i of f){
    if(!voisins.has(i))voisins.set(i,new Set());
    for(const j of f)if(j!==i)voisins.get(i).add(j);
  }
  for(let passe=0;passe<3;passe++){
    const source=p.slice();
    for(const [i,l] of voisins){
      const dose=pieces(i)===2?.15:.37;
      for(let k=0;k<3;k++){
        let somme=0;for(const j of l)somme+=source[3*j+k];
        p[3*i+k]=mixer(source[3*i+k],somme/l.size,dose);
      }
    }
  }

  // Descendre la couture sur le bras. La pente part du cou et se
  // raccorde à la verticale de la manche sans déplacer le biceps.
  const fort=['porteur','forgeron'].includes(t.mannequin);
  const coteCorps=max(...[...sommets].filter(i=>h.p[i*3+1]>=1.31&&h.p[i*3+1]<=1.415)
    .map(i=>abs(h.p[i*3])));
  for(const j of sommets){
    const i=n+j,k=3*i,x=abs(p[k]),Y=p[k+1];
    if(Y<1.265||x<.065)continue;
    const distance=adoucir(.065,coteCorps-.008,x);
    const haut=adoucir(1.265,1.435,Y);
    const pente=fort?.035:t.burnous?.004:.014;
    p[k+1]-=pente*distance*haut;
    const bord=coteCorps*(fort?1.017:1.04);
    const jeu=max(0,x-bord+.032);
    p[k]-=sign(p[k])*adoucir(1.265,1.34,Y)*jeu*jeu/(jeu+.030);
  }

  // Reprendre le bas de robe, ses plis, le gilet, le baudrier et la ceinture
  // ensemble, en reportant le même déplacement sur les épaisseurs superposées.
  const references=[];
  for(let i=0;i<n;i++)if(pieces(i)===1)references.push(lire(p,i));
  const deplacement=(x,Y,z)=>{
    const l=hypot(x,z)||1,dx=x/l,dz=z/l;
    const [X,Z]=drap(x,Y,z);
    let d=0,total=0;
    for(const [a,b,c] of references){
      const v=hypot(a,c)||1;
      const k=cloche(b-Y,.047)*cloche(1-(a*dx+c*dz)/v,.066);
      d+=k*v;total+=k;
    }
    return (hypot(X,Z)-d/(total||1))*adoucir(.61,.9,Y)*adoucir(1.48,1.32,Y);
  };
  for(let i=0;i<n;i++){
    const k=3*i,[x,Y,z]=lire(p,i),l=hypot(x,z)||1,s=sign(x),zone=pieces(i);
    if(zone===0&&matieres[i]===16&&abs(x)>.09&&Y>.59&&Y<1.25){
      // L'axe du poignet Three est commun. Le placer sur celui du mannequin
      // avant la liaison, et reprendre l'avant-bras nu de la manche courte.
      const q=tranche(borner(Y,J.poignet[1],1.24),s);
      const [dx,,dz]=unite([x-s*J.epaule[0],0,z-.005]);
      const r=rayon(q,dx,dz), f=adoucir(.864,.933,Y);
      p[k]=mixer(x+s*(axe('main')-J.epaule[0]),q.x+dx*r,f);
      p[k+2]=mixer(z,q.z+dz*r,f);
      if(f>.5) {
        const a=atan2(dz,dx);
        const point=q.points.reduce((u,v)=>cos(v.angle-a)>cos(u.angle-a)?v:u);
        peser(i,point.t<.5?point.a:point.b);
      }
    } else if(zone===5&&Y>.72){
      const a=adoucir(.72,.92,Y)*adoucir(1.52,1.44,Y);
      const c=adoucir(.055,.175,abs(x));
      p[k]+=s*c*a*(t.burnous.rejete?.011*adoucir(1.16,1.36,Y):max(.032,largeur-.19));
      p[k+1]+=a*(.010+.019*c)*adoucir(1.20,1.38,Y);
      p[k+2]+=a*z/l*(t.burnous.rejete?.015*adoucir(1.125,1.34,Y):.026);
    } else if(zone===8&&Y<1.51){
      const cote=adoucir(.07,.2,abs(x)), tombe=adoucir(1.52,1.42,Y)*adoucir(.83,1.17,Y);
      p[k]+=s*cote*tombe*max(.016,largeur+.04-.24);
      p[k+1]+=.034*adoucir(.01,.12,abs(x))*adoucir(1.27,1.41,Y)*adoucir(1.51,1.455,Y);
      p[k+2]+=.021*tombe*z/l;
    } else if(Y>.61&&Y<1.48&&([3,4,10].includes(zone)||(!zone&&[5,6].includes(matieres[i])&&!t.feminin))){
      const delta=deplacement(x,Y,z);
      p[k]+=delta*x/l;p[k+2]+=delta*z/l;
      if(zone===3){
        const haut=adoucir(1.34,1.45,Y);
        p[k+1]+=(.061-.058*adoucir(.05,.21,abs(x)))*haut;
        p[k]*=1-.075*haut;
        p[k+2]+=.016*haut*z/l;
      }
      if(zone===4){
        const saillie=(t.gilet ? .011 : .005)*cloche(Y-1.07,.053);
        p[k]+=saillie*x/l;p[k+2]+=saillie*z/l;
      }
    }
  }
  // Décaler la sacoche, son livre et le bouton ensemble sur le devant
  // de la hanche. La sangle du dos reprend le déport jusqu'à la taille.
  if(t.mannequin==='heros')for(let i=0;i<n;i++){
    const x=p[3*i],z=p[3*i+2],Y=y(i);
    if(pieces(i)!==0||x>-.04||Y<.82||Y>1.32||![6,17].includes(matieres[i]))continue;
    const sac=osJeu[4*i]===RANG.bassin&&poids[4*i]>.99;
    const part=sac?1:adoucir(1.30,1.016,Y)*(z>0?1:adoucir(-.156,-.02,z));
    const a=1.09*part;
    p[3*i]=cos(a)*x-sin(a)*z;
    p[3*i+2]=sin(a)*x+cos(a)*z;
    const u=no[3*i],v=no[3*i+2];
    no[3*i]=cos(a)*u-sin(a)*v;
    no[3*i+2]=sin(a)*u+cos(a)*v;
  }
  // Réserver le passage de la paume et du pouce dans les plis latéraux.
  // Une borne commune aux deux côtés reste valable entre deux anneaux.
  const doigts=[];
  for(let i=0;i<n;i++)if(!pieces(i)&&matieres[i]===16&&y(i)>.6&&y(i)<.864)doigts.push(abs(p[3*i]));
  const place=min(...doigts)-.010;

  for(let j=0;j<index.length;j+=3){
    const f=Array.from(index.subarray(j,j+3));
    if(pieces(f[0])!==1)faces.push(f);
  }
  let suivant=n+h.n;
  // Les deux lèvres se rejoignent sur une même arête, même sous la ceinture.
  function joindre(a,b,bord){
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length;
      for(const f of [[a[k],a[j],b[j]],[a[k],b[j],b[k]]]){
        f.bord=bord;tissu.push(f);
      }
    }
  }
  const bas=t.robe.bas??.13, ourlet=bas+(t.robe.bord??.035);
  for(const boucle of ourlets){
    let anneau=boucle.map(i=>i+n);
    const Y=y(anneau[0]),manche=pieces(anneau[0])===2;
    if(!manche&&Y<1.3){
      const sens=sign(anneau.reduce((v,i,j)=>{
        const k=anneau[(j+1)%anneau.length];
        return v+p[3*i]*p[3*k+2]-p[3*k]*p[3*i+2];
      },0));
      const niveaux=[1.09,1.065,1.035,.989,.94,.865,.76,.635,.53,.42,.31,.23,.16].filter(h=>h>ourlet+.032);
      niveaux.push(ourlet,bas);
      let precedent;
      for(const hauteur of niveaux){
        const l=Array.from({length:40},(_,j)=>{
          const a=sens*j*Math.PI/20,u=sin(a),v=-cos(a),id=suivant++;
          const [x,z,r]=drap(u,hauteur,v);
          const jeu=adoucir(.32,.61,hauteur)*adoucir(1.025,.87,hauteur)*adoucir(.15,.08,abs(z));
          const X=sign(x)*mixer(abs(x),min(abs(x),place+.01*adoucir(-.04,.015,z)),jeu);
          base(id,X,hauteur,z,1,facteur(laine,1+borner(r*(z<0&&bas<.3?19:10),-.39,.18)));
          osJeu[4*id]=RANG.bassin;osJeu[4*id+1]=RANG.ventre;
          poids[4*id+1]=adoucir(1,1.12,hauteur);
          poids[4*id]=1-poids[4*id+1];
          repos[4*id+3]=adoucir(.96,bas,hauteur);
          return id;
        });
        if(precedent)joindre(precedent,l,hauteur===bas);
        else reunir(p,anneau,l,tissu);
        precedent=l;
      }
      continue;
    }
    const s=sign(p[3*anneau[0]]),phase=t.graine+2*s;
    const q=tranche(manche?(court?1.233:.943):1.515,manche?s:0);
    const centre=manche?q:{x:0,z:.01};
    const hauteur=manche?(court?1.213:.912):1.507;
    const a=anneau.map(i=>atan2(p[3*i+2]-centre.z,p[3*i]-centre.x));
    const sens=sign(a.reduce((v,x,j)=>v+sin(a[(j+1)%a.length]-x),0));
    // Le bord hérité du corps est en escalier. Le remailler à pas constant.
    const delta=a.map((v,j)=>v-sens*j*2*Math.PI/a.length);
    const depart=atan2(delta.reduce((v,x)=>v+sin(x),0),delta.reduce((v,x)=>v+cos(x),0));
    for(let rang=0;rang<3;rang++){
      const l=anneau.map((i,j)=>{
        const id=rang?suivant++:i,angle=depart+sens*j*2*Math.PI/a.length;
        const u=cos(angle),v=sin(angle);
        const cible=manche?hauteur+.003*v:hauteur+.015*v;
        const niveau=cible+(manche?[court?.028:.032,0,.009]:[-.014,0,-.013])[rang];
        const e=(manche?(court?[1.151,1.172,1.114]:[1.90,2.04,1.86]):[1.29,1.16,.83])[rang];
        const R=manche?(rayon(q,u,v)||.051):borner(rayon(q,u,v),.048,.060);
        const r=manche&&!court?(.032+.0025*cos(3*angle+phase))*e:R*e;
        base(id,centre.x+u*r,niveau,centre.z+v*r,manche?2:1,manche?teinte(t.manches.couleur):laine);
        if(manche){
          const nb=court?10:7;
          if(Math.floor((j+1)*nb/a.length)!==Math.floor(j*nb/a.length))d.ancre[id]=1;
          osJeu.fill(0,id*4,id*4+4);poids.fill(0,id*4,id*4+4);
          osJeu[4*id]=RANG[(court?'bras':'avantBras')+(s<0?'G':'D')];
          poids[4*id]=1;
        }else peser(id,boucle[j]);
        return id;
      });
      if(rang)joindre(anneau,l,true);
      anneau=l;
    }
  }
  // Galons du devant sur la surface cousue. Le relief et la pesée sont
  // interpolés dans la facette rencontrée au lieu de plaquer un ruban droit.
  function devant(x,Y){
    let z=0,appui;
    for(const f of tissu){
      const [a,b,c]=f;
      if(pieces(a)!==1||max(y(a),y(b),y(c))<Y||min(y(a),y(b),y(c))>Y)continue;
      const ux=p[3*b]-p[3*a],uy=y(b)-y(a),vx=p[3*c]-p[3*a],vy=y(c)-y(a);
      const det=ux*vy-uy*vx;
      if(abs(det)<1e-10)continue;
      const u=((x-p[3*a])*vy-(Y-y(a))*vx)/det,v=(ux*(Y-y(a))-uy*(x-p[3*a]))/det;
      if(u<0||v<0||u+v>1)continue;
      const w=[1-u-v,u,v],r=f.reduce((q,i,k)=>q+p[i*3+2]*w[k],0);
      if(r<z){z=r;appui={f,w}}
    }
    return {z,appui};
  }
  for(let i=0;i<n;i++)if(!t.feminin&&!pieces(i)&&matieres[i]===5&&abs(p[3*i])<.012&&y(i)>1.24&&y(i)<1.43){
    const {z}=devant(0,y(i));
    if(z<0)p[3*i+2]=z-.009+.005*no[3*i+2];
  }
  if(t.mannequin==='porteur')suivant=bandouliere(d,t,devant,suivant,faces,teinte);
  const N=normales(p,tissu.map(([a,b,c])=>[a,c,b]));
  for(const i of new Set(tissu.flat()))no.set(N.subarray(i*3,i*3+3),3*i);
  if(!p.every(Number.isFinite)){
    const i=Math.floor(p.findIndex(v=>!Number.isFinite(v))/3);
    throw Error(JSON.stringify({i,n,h:h.n,suivant,v:lire(p,i),zone:pieces(i),avant:lire(p,i-1)}));
  }
  const finition=parements(d,tissu,t,bord,suivant);
  suivant=finition.suivant;
  for(let i=0;i<suivant;i++)repos.set(p.subarray(i*3,i*3+3),4*i);
  for(const [k,v] of Object.entries(d))d[k]=v.slice(0,suivant*v.length/cap);
  return Int32Array.from([...faces,...finition.sortie].flat());
}

// Le patron de réserve garde la résolution publiée de chaque costume.
export function reduireBase(d,index,nom) {
  const f=Array.from({length:index.length/3},(_,j)=>Array.from(index.subarray(j*3,j*3+3)));
  const fixe=[],habit=[];
  for(const t of f)(t.every(i=>d.p[3*i+1]>1.41&&d.couture[3*i]===0&&abs(d.p[i*3])<.12)?fixe:habit).push(t);
  const limites=budget(nom);
  const {formes,garde}=reperes(d,habit);
  const poids=i=>garde.has(i)?1e12:d.couture[i*3]===2?6:1;
  const niveaux=reduire(habit,formes,[limites[0]-fixe.length],poids,d);
  niveaux[0].push(...fixe);
  if(limites.length>1)niveaux.push(...reduire(niveaux[0],formes,limites.slice(1),poids,d));
  niveaux.forEach((f,j)=>d[j?'lod'+(j-1):'index']=Int32Array.from(f.flat()));
  return ranger(d);
}
