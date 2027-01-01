// Rayons parallèles sur une grille orthogonale au segment observé.
// Pour un triangle projeté, ne visiter que les rayons de sa boîte.
// z est la distance vers l'extérieur. La plus grande valeur est le
// premier contact depuis l'observateur. Aucun test de couleur ou d'alpha.
import {appliquer} from './capsules.mjs';
import {animer,os} from './maille.mjs';
const produit=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unite=a=>{const n=Math.max(Math.hypot(...a),1e-8);return a.map(x=>x/n)};
const fois=(a,k)=>a.map(x=>k*x);
const moins=(a,b)=>a.map((x,i)=>x-b[i]);
const croix=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const addition=(a,b)=>a.map((x,i)=>x+b[i]);
export function grille(nx,ny){
  return {nx,ny,n:nx*ny,z:new Float32Array(nx*ny*9)};
}
export function regarder(g,a,x,y,z){
  g.z.fill(-1);
  g.x=x;g.y=y;g.normale=z;g.a=a;
}
export function trier(m,choisir){
  const faces=[],ids=new Set();
  for(let k=0;k<m.faces.length;k+=3){
    const i=m.faces[k],rang=choisir(i,k);
    if(!rang)continue;
    faces.push(rang,i,m.faces[k+1],m.faces[k+2]);
    for(let j=0;j<3;j++)ids.add(m.faces[k+j]);
  }
  return {m,faces:Int32Array.from(faces),ids:Int32Array.from(ids),ecran:new Float32Array(m.p.length)};
}
export function lancer(g,lot){
  const {m,faces,ids,ecran:e}=lot;
  const {a,x:u,y:v,normale:w,z,nx,ny,n}=g;
  const p=m.points;
  for(let j=0;j<ids.length;j++){
    const i=3*ids[j],x=p[i]-a[0],y=p[i+1]-a[1],h=p[i+2]-a[2];
    e[i]=u[0]*x+u[1]*y+u[2]*h;
    e[i+1]=v[0]*x+v[1]*y+v[2]*h;
    e[i+2]=w[0]*x+w[1]*y+w[2]*h;
  }
  for(let k=0;k<faces.length;k+=4){
    const a=3*faces[k+1],b=3*faces[k+2],c=3*faces[k+3];
    const x=e[a],r=e[b],s=e[c];
    const gauche=Math.max(0,Math.ceil(Math.min(x,r,s))),droite=Math.min(nx-1,Math.floor(Math.max(x,r,s)));
    if(droite<gauche)continue;
    const y=e[a+1],t=e[b+1],q=e[c+1];
    const haut=Math.max(0,Math.ceil(Math.min(y,t,q))),bas=Math.min(ny-1,Math.floor(Math.max(y,t,q)));
    if(bas<haut)continue;
    const dx=r-x,dy=t-y,ex=s-x,ey=q-y,d=dx*ey-dy*ex;
    if(Math.abs(d)<1e-9)continue;
    const base=faces[k]*n,H=e[a+2],I=e[b+2]-H,J=e[c+2]-H;
    for(let j=haut;j<=bas;j++)for(let i=gauche;i<=droite;i++){
      const l=((i-x)*ey-(j-y)*ex)/d,h=(dx*(j-y)-dy*(i-x))/d;
      if(l< -1e-6||h< -1e-6||l+h>1.000001)continue;
      const place=base+j*nx+i,contact=H+l*I+h*J;
      if(g.sortie&&faces[k]===7){const h=place-7*n;if(contact<g.sortie[h])g.sortie[h]=contact}
      if(contact>z[place]){z[place]=contact;if(g.source)g.source[place]=a/3;}
    }
  }
}
export function preparer(m,detail=1){
  const a=m.habit;
  m.pans=trier(a,(i,k)=>{
    const j=a.pli[2*i],f=a.pli[2*i+1];
    if(j===1)return 1;
    if(j===2&&f!==0)return f>0&&a.p[i*3+1]<1.005?2:4;
    if(j===3.25||a.pli[2*a.faces[k+1]]===3.25||a.pli[2*a.faces[k+2]]===3.25)return 8;
    if(j===3)return a.p[i*3+1]<1.04?3:4;
    return 0;
  });
  m.arriere=[0,1].map(c=>trier(a,i=>{
    const f=a.pli[2*i],s=a.pli[2*i+1];
    // À genoux, le mollet libre est derrière la cuisse, pas sous le pan.
    if(f===1)return a.p[3*i+1]>.49&&((a.p[i*3]>0)===!!c)?1:0;
    if(f!==2||s===0)return 0;
    return s<0&&a.p[i*3+1]<1.005?2:4;
  }));
  m.court=m.pans.faces.some((x,i)=>i%4===0&&x===1);
  m.tablier=m.pans.faces.some((x,i)=>i%4===0&&x===3);
  m.grille=grille(12*detail+1,36*detail+1);
}
export function cuisse(m,v,cote,dos=false){
  const g=m.grille,{nx,ny,n,z}=g;
  const a=os(m.repos,v,28+cote*24),b=os(m.repos,v,29+cote*24);
  const ligne=moins(b,a),longueur=Math.hypot(...ligne),y=unite(ligne);
  // Devant du giron. En tailleur, la jambe tourne sur son axe,
  // les rayons suivent la pente du giron et non la face interne du genou.
  const w=fois(unite([0,-y[2],y[1]]),dos?-1:1),x=unite(croix(y,w));
  regarder(g,addition(a,addition(fois(x,-.06),fois(ligne,.18))),fois(x,(nx-1)/.12),fois(y,(ny-1)/(.86*longueur)),w);
  lancer(g,dos?m.arriere[cote]:m.pans);
  let rayons=0,trous=0,inverses=0,tablier=0,pire=0;
  for(let i=0;i<n;i++){
    const ax=.18+.86*Math.floor(i/nx)/(ny-1);
    const pantalon=z[n+i],robe=z[2*n+i],dessus=z[3*n+i];
    // Quand la cuisse est horizontale, le dos du pan s'arrête au
    // siège. Sa zone de recouvrement est alors donnée par son ourlet.
    const giron=Math.max(v[3],v[4],v[5],v[6]);
    const couvert=dos?.54-.39*Math.min(1,giron*2.7):.54;
    const attendu=ax<=couvert&&(!dos||y[1]<-.88);
    const enveloppe=Math.max(robe,dessus,z[8*n+i]);
    if(attendu||robe>0||dessus>0)rayons++;
    if(attendu&&pantalon>0&&enveloppe<=0&&z[4*n+i]<=0){trous++;continue}
    if(pantalon>0&&enveloppe>0&&pantalon>=enveloppe){
      inverses++;pire=Math.max(pire,pantalon-enveloppe);
    }
    if(dessus>0&&robe>=dessus){tablier++;pire=Math.max(pire,robe-dessus)}
  }
  return [rayons,trous,inverses,tablier,Math.round(pire*1000)];
}
export function essai(m,v){
  animer(m.habit,v,m.pans.ids);
  appliquer(m.habit,v,m.pans.ids);
  return [cuisse(m,v,0),cuisse(m,v,1),cuisse(m,v,0,true),cuisse(m,v,1,true)];
}

// Rayons de proximité vers le membre porteur le plus proche. Un manteau
// dans le dos n'est pas une couche attendue sur le devant d'une main.
function support(p,a,b){
  const u=moins(b,a),d=produit(u,u);
  return moins(p,addition(a,fois(u,Math.min(1,Math.max(0,produit(moins(p,a),u)/Math.max(.00001,d))))));
}
export function equiper(m){
  const a=m.habit;
  m.haut=trier(a,i=>{
    const f=a.pli[2*i],s=a.pli[2*i+1];
    if(f===2&&s===0||f===0)return 0;
    return f===3.25?3:f;
  });
  m.torse=trier(a,(i,k)=>{
    const f=a.pli[2*i],s=a.pli[2*i+1];
    if(Math.min(a.p[3*i+1],a.p[3*a.faces[k+1]+1],a.p[3*a.faces[k+2]+1])<1.014||a.p[3*i+1]>1.5||f<2||f>6||f===2&&s===0)return 0;
    return f===3.25?0:f;
  });
  // Un pan libre peut recouvrir l'épaule en projection depuis le dos.
  // Pour la ceinture, viser le passage au droit des reins et du ventre
  // depuis le bassin, sans projeter les plis du giron sur le buste.
  m.taille=trier(a,(i,k)=>{
    const f=a.pli[2*i],s=a.pli[2*i+1],y=a.p[i*3+1];
    if(f===6&&y>.93&&y<1.056&&a.liens[4*i]===1)return 6;
    if(f===2&&s!==0){
      // La lèvre inférieure passe sur les cuisses. Seules les faces
      // comprises dans la bande prise à la taille sont sous la sangle.
      for(let j=k;j<k+3;j++){
        const h=a.p[a.faces[j]*3+1];
        if(h<.935||h>1.05)return 0;
      }
      return 2;
    }
    return 0;
  });
  m.mains=[0,1].map(c=>m.portraits.map(p=>trier(p,i=>{
    const os=p.liens[4*i]-24*c;
    return os>=12&&os<=27?7:0;
  })));
  for(const cote of m.mains)for(const lot of cote)if(!lot.faces.length)throw Error('Paume introuvable');
  m.palmaire=grille(9,11);
  m.palmaire.sortie=new Float32Array(m.palmaire.n);
  m.giron=trier(a,i=>{
    const f=a.pli[2*i],s=a.pli[2*i+1];
    if(f===2&&s===0||f===0||a.p[3*i+1]>1.01)return 0;
    return f===3.25?3:f;
  });
  m.corps=grille(15,27);
  m.dos=m.torse.faces.some((j,i)=>i%4===0&&(j===4||j===5));
}
function observer(g,o,z,x,w,h){
  const y=unite(croix(z,x)),u=unite(croix(y,z));
  regarder(g,addition(o,addition(fois(y,-h/2),fois(u,-w/2))),fois(u,(g.nx-1)/w),fois(y,(g.ny-1)/h),z);
}
export function paumes(m,v,cote){
  const g=m.palmaire,{z,n}=g;
  const pos=i=>os(m.repos,v,i),base=24*cote;
  const p=pos(12+base),fin=pos(21+base),doigt=moins(fin,p),o=addition(p,fois(doigt,.59));
  const hanche=pos(28+base),genou=pos(29+base);
  const a=support(o,pos(1),pos(4)),b=support(o,hanche,genou);
  // Sur le giron la normale de contact est verticale. Dans les gestes
  // libres le rayon est orienté vers le segment porteur le plus proche.
  const enAppui=m.contacts&&v[v.length-41]<0&&genou[1]>pos(1)[1]-.30&&o[2]<pos(1)[2]-.07&&o[1]<genou[1]+.3;
  const vers=enAppui?[0,1,0]:unite(produit(a,a)<produit(b,b)?a:b);
  const x=croix(vers,doigt);
  observer(g,o,vers,produit(x,x)>.00001?x:[1,0,0],.07,.10);
  lancer(g,enAppui?m.giron:m.haut);
  let rayons=0,erreurs=0,pire=0,point=0;
  for(const main of m.mains[cote]){
    z.fill(-1,7*n,8*n);
    g.sortie.fill(1);
    animer(main.m,v,main.ids);
    lancer(g,main);
    for(let i=0;i<n;i++){
      const peau=z[7*n+i];
      if(peau<=-.1)continue;
      rayons++;
      // Le bras peut passer sous un manteau ouvert. Une cape libre qui
      // occulte le bras à distance n'est pas le tissu sous la paume.
      // Dans ce cas contrôler l'intervalle d'entrée et sortie de la main.
      for(let k=1;k<=6;k++){
        const d=z[k*n+i];
        if(d<=-1)continue;
        if(!enAppui&&k===5){
          if(d>=g.sortie[i]&&d<=peau){
            erreurs++;
            const ecart=Math.min(peau-d,d-g.sortie[i]);
            if(ecart>pire){pire=ecart;point=i}
          }
        }else if(d>=peau&&d<.115){
          erreurs++;
          if(d-peau>pire){pire=d-peau;point=i}
        }
      }
    }
  }
  return [rayons,erreurs,0,0,Math.round(pire*1000),point];
}
export function buste(m,v,dos){
  const g=m.corps,{n,z}=g;
  const i=9+12*3;
  // Mesurer sur le segment thoracique réellement porté. En flexion
  // profonde le thorax et la colonne lombaire ne sont plus alignés.
  const origine=os(m.repos,v,1),col=os(m.repos,v,4),ligneDos=moins(col,origine);
  const cote=Array.from(v.slice(i,i+3)),axe=fois(unite(croix(cote,ligneDos)),dos?1:-1);
  observer(g,addition(origine,fois(ligneDos,.47)),axe,cote,.218,.268);
  lancer(g,m.torse);
  let rayons=0,devant=0,manteau=0,lien=0,pire=0;
  for(let j=0;j<n;j++){
    const robe=z[2*n+j],tablier=z[3*n+j],gilet=z[4*n+j],cape=z[5*n+j],ceinture=z[6*n+j];
    if(robe<=0)continue;
    rayons++;
    const dessus=Math.max(gilet,cape);
    if(dessus>0&&robe>=dessus){manteau++;pire=Math.max(pire,robe-dessus)}
    if(!dos&&tablier>0&&robe>=tablier){devant++;pire=Math.max(pire,robe-tablier)}
    
  }
  const taille=9+12,ligne=Array.from(v.slice(taille,taille+3)),verticale=Array.from(v.slice(taille+3,taille+6));
  const normale=fois(Array.from(v.slice(taille+6,taille+9)),dos?1:-1);
  observer(g,addition(os(m.repos,v,1),fois(verticale,.034)),normale,ligne,.206,.066);
  lancer(g,m.taille);
  for(let j=0;j<n;j++){
    const robe=z[2*n+j],ceinture=z[6*n+j];
    if(robe<=0||ceinture<=0)continue;
    rayons++;
    if(robe>=ceinture){lien++;pire=Math.max(pire,robe-ceinture)}
  }
  return [rayons,devant,manteau,lien,Math.round(pire*1000)];
}
export function complet(m,v){
  animer(m.habit,v,m.haut.ids);
  appliquer(m.habit,v,m.haut.ids);
  return [cuisse(m,v,0),cuisse(m,v,1),paumes(m,v,0),paumes(m,v,1),buste(m,v,false),buste(m,v,true),cuisse(m,v,0,true),cuisse(m,v,1,true)];
}
