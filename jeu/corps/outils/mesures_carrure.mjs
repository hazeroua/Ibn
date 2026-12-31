// node mesures_carrure.mjs [filtre] : mètres de couturière sur triangles
// après peau linéaire. Les deux côtés sont mesurés séparément.
// Témoins habillés dans sortie/temoins. Aucun patron de chair sur disque.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {mannequin,noms,profils,budget} from './mannequins.mjs';
import {fabriquerGestes} from './gestes.mjs';
import {fileURLToPath} from 'node:url';
import {deployer} from './squelette.mjs';
import {OS,J,RANG,PARENT} from './squelette.mjs';
import {qAxe,qBase,qMul,qInv,qVec,versJeu,plus,moins,fois,point,croix,unite} from './maths.mjs';

const {abs,min,max,hypot,PI,sin,cos}=Math;
const v=(p,i)=>[p[i*3],p[i*3+1],p[i*3+2]];
const url=nom=>new URL('sortie/'+nom,import.meta.url);
function ouvrir(n){
  const b=readFileSync(url(n+'.bin')),h=b.readUInt32LE(0)+4;
  const entete=JSON.parse(b.subarray(4,h));
  const d={};
  for(const [k,[i,m]] of Object.entries(entete.donnees)){
    const T=/^(index|lod|osJeu)/.test(k)?Int32Array:/^(lisere|duvet|jeu)/.test(k)?Uint8Array:Float32Array;
    d[k]=new T(Uint8Array.from(b.subarray(h+i,h+i+m)).buffer);
  }
  d.n=entete.sommets;
  d.yeux=entete.yeux;
  return d;
}

// Les rangs sont réordonnés selon la distance. Comparer les attributs
// des sommets du visage effectivement référencés, clignement compris.
function visage(d){
  const empreintes=[];
  const attributs=['p','osJeu','poids','clin','jeu0','jeu1','jeu2'].filter(k=>d[k]);
  for(const i of new Set(d.index)){
    if(d.matieres[i]!==19)continue;
    empreintes.push(attributs.map(k=>{
      const a=d[k],pas=a.byteLength/d.n;
      return Buffer.from(a.buffer,a.byteOffset+i*pas,pas).toString('hex');
    }).join(','));
  }
  return empreintes.sort().join('\n');
}

function pose(h,nom){
  const L=OS.map(()=>[0,0,0,1]),p=[],q=[];
  for(const s of [-1,1]){
    const c=s===-1?'G':'D',i=RANG['bras'+c];
    const a=Number(nom)||0;
    L[i]=qAxe([0,0,1],s*a*PI/180);
    if(nom==='plié')L[i+1]=qAxe([1,0,0],PI/2);
    if(nom==='croisé'){
      // Deux avant-bras superposés devant le buste. Le poignet passe
      // devant le biceps opposé sans rabattre la main contre la poitrine.
      const angle=(s>0?78:39)*PI/180;
      const haut=[0,cos(angle),sin(angle)];
      const avant=unite([-s,.015,-.36]);
      const axe=unite(croix(avant,haut));
      L[i]=qBase(axe,haut,croix(axe,haut));
      L[i+1]=qAxe([1,0,0],Math.acos(-point(haut,avant)));
    }
    for(let k=0;k<2;k++){
      const u=L[i+k].slice();u[3]++;
      L[RANG[(k?'coude':'deltoide')+c]]=fois4(u,1/hypot(...u));
    }
  }
  for(let i=0;i<OS.length;i++){
    const j=PARENT[i];
    q[i]=i?qMul(q[j],L[i]):L[i];
    p[i]=i?plus(p[j],qVec(q[j],moins(v(h.repos,i),v(h.repos,j)))):v(h.repos,i);
  }
  return {p,q};
}
function fois4(u,k){return u.map(x=>x*k)}
function deformer(d,h,pose,ancien){
  const {p,q}=pose;
  const liens=OS.map(([nom,,a],i)=>{
    const origine=v(h.repos,i);
    if(ancien&&/^(bras|avantBras|radius|main|pouce|index|majeur|annulaire|auriculaire)/.test(nom))
      origine[0]=versJeu(a)[0];
    return moins(p[i],qVec(q[i],origine));
  });
  const r=new Array(d.n);
  for(let i=0;i<d.n;i++){
    const u=v(d.p,i);let somme=0,b=[0,0,0];
    for(let j=4*i;j<4*i+4;j++){
      const w=d.poids[j],k=d.osJeu[j];
      if(!w)continue;
      b=plus(b,fois(plus(qVec(q[k],u),liens[k]),w));somme+=w;
    }
    r[i]=fois(b,1/(somme||1));
  }
  return r;
}

// Périmètre du ruban tendu sur le contour projeté dans le repère du bras.
function tour(l){
  if(l.length<3)return 0;
  l.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const e=[],det=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  for(let k=0;k<2;k++){
    const n=e.length;
    for(const a of l){while(e.length>=n+2&&det(e.at(-2),e.at(-1),a)<=0)e.pop();e.push(a)}
    e.pop();l.reverse();
  }
  return e.reduce((t,a,i)=>{const b=e[(i+1)%e.length];return t+hypot(a[0]-b[0],a[1]-b[1])},0);
}

const niveaux=['index','lod0','lod1','lod2','lod3','lod4'];
const pos=(d,i)=>[0,1,2].map(j=>Math.round(d.p[i*3+j]*1e5)).join(',');
function couture(d,F,poses){
  const zone=i=>d.couture[3*i];
  const y=i=>d.p[3*i+1];
  const cles=new Map(),table=new Map(),aretes=new Map(),coupons=new Map();
  let melanges=0;
  const souder=i=>{
    if(table.has(i))return table.get(i);
    const cle=pos(d,i);
    if(!cles.has(cle))cles.set(cle,i);
    const j=cles.get(cle);
    // Deux lèvres qui coïncident au repos doivent rester cousues
    // lorsque les rotations des articulations changent.
    if(i!==j)for(const [,p] of poses){
      if(hypot(...moins(p[i],p[j]))>.00005)throw Error("Couture ouverte au bord "+cle);
    }
    table.set(i,j);
    return j;
  };
  for(let k=0;k<F.length;k+=3){
    const t=[F[k],F[k+1],F[k+2]];
    if(!t.every(i=>zone(i)===1||zone(i)===2))continue;
    const c=d.lisere[t[0]];
    if(t.some(i=>d.lisere[i]!==c))melanges++;
    const f=t.map(souder);
    for(let j=0;j<3;j++){
      const a=f[j],b=f[(j+1)%3],cle=min(a,b)*65536+max(a,b);
      if(!aretes.delete(cle))aretes.set(cle,[a,b]);
    }
  }
  const bas=min(...[...cles.values()].filter(i=>zone(i)===1).map(y));
  const poignet=min(...[...cles.values()].filter(i=>zone(i)===2).map(y));
  const trous=[...aretes.values()].filter(([a,b])=>{
    const H=max(y(a),y(b)),B=min(y(a),y(b));
    if(zone(a)===2&&zone(b)===2)return H>poignet+.034;
    return H>bas+.001&&B<1.46;
  });
  if(process.env.DETAIL&&trous.length)console.log(trous.slice(0,4).map(t=>t.map(i=>pos(d,i))));
  return {trous:trous.length,melanges};
}
function largeur(d,F){
  let x=0;
  for(const i of F){
    const y=d.p[3*i+1];
    if(y>=1.31&&y<=1.415&&(!d.couture||[1,2].includes(d.couture[i*3])))x=max(x,abs(d.p[3*i]));
  }
  return 2*x;
}
// La silhouette visible englobe les châles, le patron d'épaule les exclut.
// Comparer les contours individuels à la ressource portée au premier plan.
function contour(d,F){
  let x=0;
  for(const i of F){
    const y=d.p[3*i+1];
    if(y>1.31&&y<1.415)x=max(x,abs(d.p[3*i]));
  }
  return 2*x;
}
function biceps(d,F){
  const l=[[],[]], y=i=>d.p[3*i+1];
  for(let j=0;j<F.length;j+=3){
    for(let k=0;k<3;k++){
      const a=F[j+k],b=F[j+(k+1)%3];
      if(y(a)>1.24||y(b)<=1.24)continue;
      if(d.membre?d.membre[a]<.5:d.couture[3*a]!==2)continue;
      const t=(1.24-y(a))/(y(b)-y(a));
      const [x,,z]=plus(fois(v(d.p,a),1-t),fois(v(d.p,b),t));
      l[+(x>0)].push([x,z]);
    }
  }
  return (tour(l[0])+tour(l[1]))/2;
}

const series=new Map();
function attitudes(h,g){
  const maintien=g.maintien||'droit';
  if(!series.has(maintien)){
    const clips=fabriquerGestes(fileURLToPath(new URL('../../../ressources/gestes.bin',import.meta.url)),maintien);
    series.set(maintien,Object.fromEntries(clips.map(c=>[c.nom,c.poses])));
  }
  const clips=series.get(maintien),repos=OS.map((_,i)=>versJeu(v(h.repos,i)));
  const poses=['repos','45','90','135','plié','croisé'].map(n=>[n,pose(h,n)]);
  for(const [nom,k] of [['assis',0],['en_selle',0],['priere',150],['priere',250],['marche',8],['course',4]]){
    const {q,p}=deployer(clips[nom][k],repos);
    poses.push([nom+k,{p:p.map(versJeu),q:q.map(([x,y,z,w])=>[-x,y,-z,w])}]);
  }
  return poses;
}
function rencontre(a,b,c,d,e){
  const r=moins(b,a),u=moins(d,c),w=moins(e,c),n=croix(r,w),det=point(u,n);
  if(abs(det)<1e-12)return false;
  const s=moins(a,c),x=point(s,n)/det;
  if(x<0||x>1)return false;
  const t=croix(s,u),y=point(r,t)/det;
  if(y<0||x+y>1)return false;
  const k=point(w,t)/det;
  return k>0&&k<1;
}

// Rechercher les traversées sur les deux côtés de la manche.
// Inclure le retour intérieur et les deux côtés du vêtement.
function preparer(d,f){
  const peau=[],manche=[],appuis=[],tete=[],objets=new Map();
  for(let k=0;k<f.length;k+=3){
    const a=f[k],b=f[k+1],c=f[k+2],z=d.couture[3*a],y=d.p[3*a+1];
    if((z===7||z<1&&Math.floor(d.matieres[a])===16)&&y>1.47)tete.push(a,b,c);
    if((z===1||z===2)&&y>.76)appuis.push(a,b,c);
    if(z===2&&y<1.32||z===1&&y>.62)manche.push([a,b,c]);
    if(z===0&&d.matieres[a]===16&&y>.6&&y<1.29&&abs(d.p[3*a])>.065)peau.push([a,b,c]);
    if([3,4,5,6,8,10].includes(z)||d.lisere[a]===2){
      const cle=d.lisere[a]===2?11:z;
      if(!objets.has(cle))objets.set(cle,[]);
      objets.get(cle).push(a,b,c);
    }
  }
  return {peau,manche,objets,tete,appuis};
}
function traverser({peau,manche},p,d){
  let nombre=0;
  const L=manche.map(([i,j,k])=>{
    const a=p[i],b=p[j],c=p[k];
    return [a,b,c,min(a[0],b[0],c[0]),max(a[0],b[0],c[0]),min(a[1],b[1],c[1]),max(a[1],b[1],c[1]),min(a[2],b[2],c[2]),max(a[2],b[2],c[2])];
  });
  for(const [i,j,k] of peau){
    const a=p[i],b=p[j],c=p[k];
    const x=min(a[0],b[0],c[0]),X=max(a[0],b[0],c[0]),y=min(a[1],b[1],c[1]),Y=max(a[1],b[1],c[1]),z=min(a[2],b[2],c[2]),Z=max(a[2],b[2],c[2]);
    for(const l of L){
      if(X<l[3]||x>l[4]||Y<l[5]||y>l[6]||Z<l[7]||z>l[8])continue;
      const u=l[0],v=l[1],w=l[2];
      if(rencontre(a,b,u,v,w)||rencontre(b,c,u,v,w)||rencontre(c,a,u,v,w)||
        rencontre(u,v,a,b,c)||rencontre(v,w,a,b,c)||rencontre(w,u,a,b,c)){
        if(process.env.DETAIL&&nombre===0)console.log('contact', [i,j,k].map(i=>pos(d,i)),[u,v,w].map(x=>pos(d,p.indexOf(x))));
        nombre++;break;
      }
    }
  }
  return nombre;
}
// Distance au morceau de tissu le plus proche, y compris au centre
// d'une grande maille. Les tabliers sont aussi liés à la ceinture.
function proche(p,a,b,c,r){
  const u=moins(b,a),v=moins(c,a),w=moins(p,a);
  const x=point(u,u),y=point(u,v),z=point(v,v),s=point(w,u),t=point(w,v);
  const det=x*z-y*y;
  if(det>1e-18){
    const i=(s*z-t*y)/det,j=(t*x-s*y)/det;
    if(i>=0&&j>=0&&i+j<=1)return point(w,w)-i*s-j*t<r*r;
  }
  for(const [h,k] of [[a,b],[b,c],[c,a]]){
    const d=moins(k,h),e=moins(p,h);
    const l=moins(e,fois(d,min(1,max(0,point(d,e)/(point(d,d)||1)))));
    if(point(l,l)<r*r)return true;
  }
  return false;
}
function detachees({appuis,objets,tete},p,j){
  const ecart=[.026,.028,.030,.034,.04,.045][j];
  const loin=[];
  for(const [zone,l] of objets){
    const base=zone===8||zone===6?appuis.concat(tete):zone===10?appuis.concat(objets.get(4)||[]):appuis;
    let touche=false;
    for(const i of new Set(l)){
      const u=p[i];
      for(let k=0;k<base.length;k+=3){
        const a=p[base[k]],b=p[base[k+1]],c=p[base[k+2]];
        if(u[1]+ecart<min(a[1],b[1],c[1])||u[1]-ecart>max(a[1],b[1],c[1]))continue;
        if(u[0]+ecart<min(a[0],b[0],c[0])||u[0]-ecart>max(a[0],b[0],c[0]))continue;
        if(proche(u,a,b,c,ecart)){touche=true;break}
      }
      if(touche)break;
    }
    if(!touche)loin.push(zone);
  }
  return loin;
}
const pivots=JSON.parse(readFileSync(url('temoins/pivots.json')));
const publies=JSON.parse(readFileSync(url('temoins/regards.json')));
function yeux(d){
  return [...new Set(d.index)].filter(i=>d.matieres[i]===19)
    .map(i=>Buffer.from(d.p.slice(3*i,3*i+3).buffer).toString('hex')).sort().join('');
}
const filtre=new RegExp(process.argv[2]||'.');
const bilan=[];
for(const nom of noms.filter(n=>filtre.test(n)))for(const type of ['fin','three']){
  const fichier=type+'_'+nom;
  const d=ouvrir(fichier),ancien=existsSync(url('temoins/'+fichier+'.bin'))?ouvrir('temoins/'+fichier):null;
  if(!d.lisere)throw Error('Export absent '+nom);
  const profil=nom.split('_')[0],h=mannequin(profil);
  const epaule=largeur(h,h.index),reference=biceps(h,h.index),cibles=budget(nom,type==='fin');
  const regard=Buffer.from(Float32Array.from(d.yeux.flat()).buffer).toString('hex')===pivots[fichier]&&
    (type==='three'||(yeux(d)===publies[fichier].sort().join('')&&
      (!ancien||yeux(ancien)!==yeux(d)||visage(d)===visage(ancien))));
  const poses=attitudes(h,profils[profil]).map(([nom,g])=>[nom,deformer(d,h,g,false)]);
  const proche=contour(d,d.index);
  const q=cibles.map((b,j)=>{
    const f=d[niveaux[j]],{trous,melanges}=couture(d,f,poses),zones=preparer(d,f);
    const contacts=poses.map(([nom,p])=>traverser(zones,p,d));
    if(nom==='heros'){
      const sac=[];
      for(let k=0;k<f.length;k+=3){
        const i=f[k];
        if(d.couture[3*i]===0&&[6,17].includes(d.matieres[i])&&d.osJeu[4*i]===RANG.bassin&&d.poids[4*i]>.99)
          sac.push([i,f[k+1],f[k+2]]);
      }
      for(const [k,[pose,p]] of poses.entries()){
        const touche=traverser({peau:zones.peau,manche:sac},p,d);
        if(touche)console.log(fichier,j,pose,'sacoche',touche);
        contacts[k]+=touche;
      }
    }
    const detache=[...new Set(poses.flatMap(([,p])=>detachees(zones,p,j)))];
    const r={fichier,j,largeur:proche,ecart:abs(contour(d,f)-proche),epaules:largeur(d,f)/epaule,detache,regard,trous,melanges,ratio:Math.round(1000*biceps(d,f)/reference)/1000,avant:b,apres:f.length/3,contacts};
    bilan.push(r);
    return [trous,melanges,r.ratio,r.apres-b,max(...contacts),detache];
  });
  console.log(fichier,regard,JSON.stringify(q));
}
const echec=r=>r.ecart>.001||r.epaules>1.08||r.ratio<1.10||r.ratio>1.18||r.trous||r.melanges||r.detache.length||!r.regard||max(...r.contacts)>0||abs(r.apres/r.avant-1)>.02;
const refuses=new Set(bilan.filter(echec).map(r=>r.fichier.slice(r.fichier.indexOf('_')+1)));
const accepte=noms.filter(n=>filtre.test(n)&&!refuses.has(n));
const suffixe=process.argv[3]||'';
writeFileSync(url('controle-carrures'+suffixe+'.json'),JSON.stringify(bilan));
writeFileSync(url('retenues'+suffixe+'.txt'),accepte.join('\n'));
console.log('Retenues',accepte.length,'écartées',refuses.size,[...refuses]);
if(refuses.size)process.exitCode=1;
