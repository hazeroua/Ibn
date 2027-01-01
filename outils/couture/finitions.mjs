// Mesurer les pièces du patron sur la maille rendue. Toutes les distances
// sont en mètres. Utilisable aussi sur les relevés d'une version antérieure.
import {verifierPoignets} from './poignets.mjs';
import {animer,lire} from './maille.mjs';
import {costumes} from './mesurer.mjs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const abs=Math.abs, mm=x=>Math.round(x*1000);
const sommet=(p,i)=>[p[i*3],p[i*3+1],p[i*3+2]];
const soustraire=(a,b)=>a.map((v,k)=>v-b[k]);
const distance=(a,b)=>Math.hypot(...soustraire(a,b));
const point=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*t);
const scalaire=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const intervalle=a=>Math.max(...a)-Math.min(...a);
const u=(h,i)=>h.uv[i*2]*1024,v=(h,i)=>h.uv[i*2+1]*1024;
const couche=(h,i)=>h.pli[i*2];
const ids=(h,filtre)=>Array.from({length:h.n},(_,i)=>i).filter(filtre);

function rubans(h,filtre){
  const liens=new Map(),lots=[];
  for(let k=0;k<h.faces.length;k+=3){
    if(!filtre(h.faces[k]))continue;
    for(let j=0;j<3;j++){
      const i=h.faces[k+j];
      if(!liens.has(i))liens.set(i,[]);
      liens.get(i).push(h.faces[k+(j+1)%3]);
    }
  }
  while(liens.size){
    const file=[liens.keys().next().value],lot=[];
    while(file.length){
      const i=file.pop();
      if(!liens.has(i))continue;
      file.push(...liens.get(i));
      liens.delete(i);
      lot.push(i);
    }
    lots.push(lot.sort((a,b)=>a-b));
  }
  return lots;
}

// Distance à la surface, y compris si la projection tombe hors d'une face.
function segment(p,a,b){
  const d=soustraire(b,a),t=scalaire(soustraire(p,a),d)/Math.max(1e-12,scalaire(d,d));
  return distance(p,point(a,b,Math.min(1,Math.max(0,t))));
}
function proximite(p,tri){
  let meilleur=Infinity;
  for(const [a,b,c,borne] of tri){
    if(distance(p,a)>meilleur+borne)continue;
    const r=soustraire(p,a),x=soustraire(b,a),y=soustraire(c,a);
    const xx=scalaire(x,x),yy=scalaire(y,y),xy=scalaire(x,y);
    const rx=scalaire(r,x),ry=scalaire(r,y),det=xx*yy-xy*xy;
    const s=(rx*yy-ry*xy)/det,t=(ry*xx-rx*xy)/det;
    if(det>1e-15&&s>=0&&t>=0&&s+t<=1){
      meilleur=Math.min(meilleur,Math.hypot(...r.map((v,k)=>v-x[k]*s-y[k]*t)));
    }else meilleur=Math.min(meilleur,segment(p,a,b),segment(p,b,c),segment(p,c,a));
  }
  return meilleur;
}
function surface(h,points,filtre){
  const tri=[];
  for(let k=0;k<h.faces.length;k+=3){
    const i=h.faces[k];
    if(!filtre(i))continue;
    const a=sommet(points,i),b=sommet(points,h.faces[k+1]),c=sommet(points,h.faces[k+2]);
    tri.push([a,b,c,Math.max(distance(a,b),distance(a,c))]);
  }
  return tri;
}

function controlerCol(h,exiger){
  const col=rubans(h,i=>u(h,i)===0).find(l=>l.length===125&&h.p[3*l[0]+1]>1.39);
  const ouverture=ids(h,i=>u(h,i)>0&&u(h,i)<289&&v(h,i)<6);
  if(!col||!ouverture.length){exiger(false,'encolure absente');return}
  const milieu=ouverture[ouverture.length>>1];
  let ecart=0;
  for(let j=-2;j<=2;j++){
    const bord=col[30+j*5],x=milieu+j*(ouverture.length===19?.5:1/3);
    const a=sommet(h.p,Math.floor(x)),b=sommet(h.p,Math.ceil(x));
    ecart=Math.max(ecart,distance(sommet(h.p,bord),point(a,b,x-Math.floor(x))));
  }
  exiger(ecart<.009,'col décollé du corsage',ecart);
}

function foulards(m,exiger){
  const liens=[];
  for(const h of m.portraits){
    const coiffes=rubans(h,i=>h.uv[i*2+1]===7&&h.uv[i*2]===5);
    for(const l of coiffes){
      const bas=Math.min(...l.map(i=>h.p[i*3+1]));
      if(bas>1.546||Math.min(...l.map(i=>h.p[i*3+2]))<.056)continue;
      const pointe=l.filter(i=>h.p[i*3+1]<bas+.016);
      liens.push([h,pointe]);
    }
  }
  if(!liens.length)return;
  // À genoux et pendant les deux prosternations. Mesurer les extrémités
  // dans le repère animé, pas leur altitude dans la pose de confection.
  const h=m.habit;
  let pire=0;
  for(const t of [14.4,21.266667,24,28.4,33]){
    const pose=m.poses.find(q=>q[0]===7&&abs(q[1]-t)<.0166);
    if(!pose){exiger(false,'temps de prière absent '+t);continue}
    const dos=surface(h,animer(h,pose),i=>[2,4,5].includes(couche(h,i))&&
      h.p[3*i+1]>1.16&&h.p[3*i+2]>.01&&u(h,i)>0);
    for(const [visage,pan] of liens){
      const p=animer(visage,pose,pan);
      for(const i of pan)pire=Math.max(pire,proximite(sommet(p,i),dos));
    }
  }
  exiger(pire<.027,'pointe de coiffe hors du dos',pire);
  return liens.length;
}

function manche(h,exiger){
  for(const x of [4,201]){
    const selection=ids(h,i=>u(h,i)>x&&u(h,i)<x+190&&v(h,i)>574&&v(h,i)<842);
    const poignet=selection.filter(i=>v(h,i)>838).map(i=>sommet(h.p,i));
    const diametre=Math.max(...poignet.flatMap(a=>poignet.map(b=>distance(a,b))));
    const bord=Math.max(...poignet.slice(1).map((a,j)=>distance(a,poignet[j])));
    exiger(poignet.length>=7&&diametre<.104&&diametre>.07&&bord<.043,'poignet évasé ou cassé',diametre);
    const tours=new Map();
    for(const i of selection){
      const y=Math.round(v(h,i));
      if(y<681||y>744)continue;
      if(!tours.has(y))tours.set(y,[]);
      tours.get(y).push(sommet(h.p,i));
    }
    const plis=Array.from(tours.values()).map(ligne=>intervalle(ligne.map(a=>a[1])));
    exiger(plis.length>=3&&Math.min(...plis)>.009&&Math.max(...plis)<.035,'pli du coude',Math.max(...plis));
  }
}

function manteau(h,exiger){
  const dos=ids(h,i=>couche(h,i)===5&&u(h,i)>579&&v(h,i)<611);
  const taille=dos.filter(i=>abs(h.p[i*3+1]-1.06)<.091);
  const largeur=intervalle(taille.map(i=>h.p[i*3]));
  exiger(taille.length>0&&largeur<.4,'largeur du manteau à la taille',largeur);
  for(const cote of [-1,1]){
    const debut=cote<0?575.5:744.5,hauteur=cote<0?160:159;
    const bord=ids(h,i=>couche(h,i)===5&&abs(u(h,i)-569.5)<.2&&abs((v(h,i)-debut)/hauteur-.135)<.01);
    const autre=dos.find(i=>abs(u(h,i)-799.5-219*cote)<.5&&abs((v(h,i)-4.5)/605-.135)<.01);
    if(!bord.length||autre===undefined){exiger(false,'emmanchure absente');continue}
    // Le dessous de l'ouverture doit contourner le gousset. Une
    // emmanchure trop étroite laisse ressortir sa pointe au salut.
    const bas=ids(h,i=>couche(h,i)===5&&abs(u(h,i)-569.5)<.2&&abs((v(h,i)-debut)/hauteur-.192)<.009);
    const retour=dos.find(i=>abs(u(h,i)-799.5-219*cote)<.5&&abs((v(h,i)-4.5)/605-.192)<.009);
    const passage=Math.min(cote*h.p[bas[0]*3],cote*h.p[retour*3]);
    exiger(passage>.163&&passage<.182,'gousset hors du manteau',passage);
    const avant=sommet(h.p,bord[0]),arriere=sommet(h.p,autre);
    exiger(avant[2]<-.055&&arriere[2]>.06&&abs(avant[0])<.182,'pas de passage du bras',arriere[2]-avant[2]);
  }
}

function gilet(h,exiger){
  for(const cote of [-1,1]){
    const dos=ids(h,i=>couche(h,i)===4&&v(h,i)<6);
    const bord=ids(h,i=>couche(h,i)===4&&abs(v(h,i)-419.5)<1&&h.p[3*i]*cote>0).slice(-6);
    const points=bord.map(i=>sommet(h.p,i));
    if(points.length!==6||!dos.length){exiger(false,'épaule incomplète');continue}
    const haut=ids(h,i=>couche(h,i)===2&&u(h,i)>0&&u(h,i)<289&&v(h,i)<6&&h.p[3*i]*cote>.175);
    const tete=haut.map(i=>sommet(h.p,i)).sort((a,b)=>cote*(a[0]-b[0])).slice(-3);
    const marche=tete[0]?.[1]-tete[1]?.[1];
    exiger(tete.length===3&&marche>.007&&marche<.032&&tete[2][1]<tete[1][1],'plateau en tête de manche',marche);
    const joint=Math.max(...points.map(a=>Math.min(...dos.map(i=>distance(a,sommet(h.p,i))))));
    const pente=points[0][1]-points.at(-1)[1];
    const pas=points.slice(1).map((a,i)=>Math.abs(a[1]-points[i][1]));
    exiger(joint<.006&&pente>.026&&Math.max(...pas)<.018,'épaule du gilet',joint);
  }
}

// Au sol le tablier peut remonter plus haut que le dos. Depuis le
// dessus de chaque triangle des omoplates, sonder la verticale en
// plusieurs points, et comparer les deux profondeurs sur ce rayon.
function verifierDos(m,exiger){
  const h=m.habit;
  for(const t of [24,33]){
    const pose=m.poses.find(q=>q[0]===7&&abs(q[1]-t)<.0166);
    if(!pose){exiger(false,'prosternation absente');continue}
    const p=animer(h,pose);
    const dos=surface(h,p,i=>couche(h,i)===2&&u(h,i)>290&&u(h,i)<575&&v(h,i)<150&&h.p[i*3+2]>.038);
    const dessus=surface(h,p,i=>couche(h,i)===3);
    let inverse=-Infinity,rayons=0;
    for(const [a,b,c] of dos){
      for(let j=0;j<=5;j++)for(let k=0;k<=5-j;k++){
        const [x,y,z]=a.map((v,i)=>v+(b[i]-v)*j/5+(c[i]-v)*k/5);
        if(y<.37)continue;
        rayons++;
        for(const [r,s,t] of dessus){
          const dx=s[0]-r[0],dz=s[2]-r[2],ex=t[0]-r[0],ez=t[2]-r[2];
          const det=dx*ez-dz*ex;
          if(abs(det)<1e-10)continue;
          const u=((x-r[0])*ez-(z-r[2])*ex)/det;
          const v=((z-r[2])*dx-(x-r[0])*dz)/det;
          if(u<0||v<0||u+v>1)continue;
          const haut=r[1]+u*(s[1]-r[1])+v*(t[1]-r[1]);
          inverse=Math.max(inverse,haut-y);
        }
      }
    }
    exiger(rayons>100&&inverse<0,'tablier à travers le dos à '+t+' s',inverse);
  }
}

function tablier(h,port,exiger){
  const tri=surface(h,h.p,i=>couche(h,i)===2&&u(h,i)>0&&v(h,i)<570&&h.p[3*i+1]>.95);
  if(port==='cuir'){
    const sangles=rubans(h,i=>u(h,i)===0).filter(l=>l.length>32&&
      l.every(i=>abs(h.p[3*i])>.055&&abs(h.p[3*i])<.17)&&
      intervalle(l.map(i=>h.p[3*i+1]))>.45);
    const boutons=ids(h,i=>couche(h,i)===3&&h.p[3*i+1]>1.20);
    const ecarts=sangles.flat().filter(i=>h.p[3*i+1]>1.036).map(i=>proximite(sommet(h.p,i),tri));
    const jeu=Math.max(...boutons.map(i=>proximite(sommet(h.p,i),tri)));
    exiger(sangles.length===2&&Math.max(...ecarts)<.021,'jour sous la bretelle',Math.max(...ecarts));
    exiger(boutons.length>0&&jeu<.023,'jour sous la bavette',jeu);
  }
  // Les deux lèvres doivent rester superposées, jusque dans les plis.
  const retours=ids(h,i=>couche(h,i)===3.25);
  const tunique=ids(h,i=>couche(h,i)===2);
  let ouv=0;
  for(const i of retours){
    const j=tunique.find(j=>distance(sommet(h.p,i),sommet(h.p,j))<.0002);
    if(j===undefined){ouv=Infinity;break}
    for(const f of h.cibles)ouv=Math.max(ouv,distance(sommet(f,i),sommet(f,j)));
    for(let k=0;k<4;k++){
      if(h.liens[i*4+k]!==h.liens[j*4+k]||abs(h.poids[i*4+k]-h.poids[j*4+k])>.0001)ouv=Infinity;
    }
  }
  exiger(retours.length>20&&ouv<.0003,'retour décousu du tablier',ouv);
  const bord=ids(h,i=>couche(h,i)===3&&v(h,i)>760);
  const ecart=Math.max(...bord.map(i=>-h.p[i*3+2]));
  exiger(bord.length>4&&ecart<.218,'bord projeté devant la robe',ecart);
}

function cavalier(h,exiger){
  for(const debut of [4,292]){
    const bord=ids(h,i=>u(h,i)>debut&&u(h,i)<debut+281&&abs(v(h,i)-564.5)<1);
    const y=bord.map(i=>h.p[i*3+1]);
    const cassure=Math.max(...y.slice(1,-1).map((a,j)=>abs(a-(y[j]+y[j+2])*.5)));
    exiger(bord.length>=15&&intervalle(y)>.028&&cassure<.010,'ourlet plat ou en pointe',intervalle(y));
  }
  for(const [a,b] of [[575.5,160],[744.5,159]]){
    const dos=ids(h,i=>abs(u(h,i)-399.5)<1&&v(h,i)>a+.24*b&&v(h,i)<a+.75*b);
    const flanc=dos.map(i=>sommet(h.cibles[3],i));
    const cassure=Math.max(...flanc.slice(1,-1).map((p,j)=>{
      const x=soustraire(p,flanc[j]),y=soustraire(flanc[j+2],p);
      return Math.acos(Math.min(1,scalaire(x,y)/(Math.hypot(...x)*Math.hypot(...y))))*180/Math.PI;
    }));
    exiger(flanc.length>=8&&cassure<44,'angle du revers en selle, degrés '+Math.round(cassure));
  }
}

export function verifierFinitions(m,nom){
  const {port}=costumes.find(c=>c.cle===nom);
  const h=m.habit,erreurs=[];
  function exiger(ok,quoi,valeur){
    if(!ok)erreurs.push(quoi+(valeur===undefined?'':' ('+mm(valeur)+' mm)'));
  }
  verifierPoignets(m,exiger);
  controlerCol(h,exiger);
  const pans=foulards(m,exiger)||0;
  if(['paysan','paysan_berger','boulanger'].includes(nom))exiger(pans>=2,'coiffe incomplète');
  if(['ferme','gilet'].includes(port))manche(h,exiger);
  if(port==='ferme')manteau(h,exiger);
  if(port==='gilet')gilet(h,exiger);
  if(port==='cuir'||port==='tablier'){
    tablier(h,port,exiger);
    verifierDos(m,exiger);
  }
  if(port==='cavalier')cavalier(h,exiger);
  return {erreurs,pans};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [dossier,...choix]=process.argv.slice(2);
  let total=0,refus=0,liens=0;
  for(const {cle} of costumes){
    if(choix.length&&!choix.includes(cle))continue;
    const {erreurs,pans}=verifierFinitions(lire(join(dossier,cle+'.le')),cle);
    total++;liens+=pans;
    if(erreurs.length)console.error(cle,erreurs.join(', '));
    refus+=erreurs.length;
  }
  if(!total||refus)process.exitCode=1;
  console.log('Finitions',total,'patrons',liens,'pointes',refus,'refus');
}
