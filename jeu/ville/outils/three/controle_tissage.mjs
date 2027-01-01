// Après exporter.mjs --formes. Contrôle du dessin avant assemblage.
// Les stations sont les sommets intérieurs des tapis dépliés.
// Un appui doit couvrir le point sondé dans le plan XZ.
import fs from 'node:fs';
const fichier=process.argv[2]??'jeu/ville/.banc/tunis';
const ville=JSON.parse(fs.readFileSync(fichier+'.json'));
const donnees=fs.readFileSync(fichier+'.bin');
const vue=([a,b],T=Float32Array)=>new T(donnees.buffer,donnees.byteOffset+a,b/4);
const cases=new Map(), cle=(x,z)=>Math.floor(x)+','+Math.floor(z);
const stations=[],dessins=new Set();
let pasMin=Infinity,pasMax=0,triangles=0;
// Comme metier() dans kilim.gdshaderinc. Sur le bâti les deux coordonnées
// sont quantifiées sur huit bits. Les séries gardent leurs flottants.
function controlerChamp(f,tissu) {
  if(!tissu.size)return;
  const ind=vue(f.ind,Int32Array);
  for(let j=0;j<ind.length;j+=3){
    const a=tissu.get(ind[j]),b=tissu.get(ind[j+1]),c=tissu.get(ind[j+2]);
    if(!a&&!b&&!c)continue;
    if(!a||!b||!c||a.code!==b.code||a.code!==c.code)
      throw Error('Triangle de laine à cheval sur deux dessins');
    if((b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x)<=0)
      throw Error('Dessus du tapis retourné');
    triangles++;
    for(const [p,q] of [[a,b],[b,c],[c,a]]){
      const distance=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);
      const pas=.20*distance/Math.hypot(p.u-q.u,p.v-q.v);
      pasMin=Math.min(pasMin,pas);
      pasMax=Math.max(pasMax,pas);
    }
  }
}
const quartiers=ville.morceaux.filter(m=>m.genre==='bati'&&m.pres);
function placer(f,x,z,serie=null){
  const tissu=new Map();
  const echelle=k=>serie?Math.hypot(serie[k],serie[4+k],serie[8+k]):1;
  const quantifier=v=>serie?v:Math.round(v*255)/255;
  const c=vue(f.cou??f.propre), p=vue(f.pos),normales=vue(f.nor);
  for(let i=0;i<f.n;i++){
    const code=Math.round(c[i*4+3]*(serie?1:255));
    if(code<32||code>=128||normales[3*i+1]<.999)continue;
    const u=c[i*4],v=c[i*4+1],large=Math.round(c[i*4+2]*255);
    if(!Number.isFinite(u+v)||u<0||u>1||v<0||v>1||!((large%64)>0)||large>191||code===32)
      throw Error('Coordonnées de laine invalides');
    const a=3*i;
    const proj=j=>serie?serie[j]*p[a]+serie[j+1]*p[a+1]+serie[j+2]*p[a+2]+serie[j+3]:p[a+j/4];
    const q={x:x+proj(0),y:proj(4),z:z+proj(8),ecart:Infinity,serie:!!serie};
    dessins.add(Math.floor(large/64));
    tissu.set(i,{...q,code:large*256+code,u:quantifier(u)*(large%64)*.1*echelle(0),
      v:quantifier(v)*(code-32)*.1*echelle(2)});
    if(u<.04||u>.96||v<.04||v>.96)continue;
    const k=cle(q.x,q.z);
    if(!cases.has(k))cases.set(k,[]);
    cases.get(k).push(q);
    stations.push(q);
  }
  controlerChamp(f,tissu);
}
// Pour les tissus suspendus, suivre les plis pendant un motif entier.
// Un segment isolé de 5 cm au creux du pli surestime l'étirement.
function tentures(){
  let mini=Infinity,maxi=0,nombre=0;
  for(const morceau of ville.morceaux){
    const f=morceau.pres;
    if(morceau.genre!=='toile'||!f)continue;
    const c=vue(f.cou),uv=vue(f.uv),p=vue(f.pos),ind=vue(f.ind,Int32Array);
    const largeur=i=>Math.round(c[i*4+2]*255);
    const hauteur=i=>Math.round(uv[i*2+1])-32;
    for(const axe of [0,1]){
      const suite=new Map();
      for(let j=0;j<ind.length;j+=3)for(let k=0;k<3;k++){
        const a=ind[j+k],b=ind[j+(k+1)%3];
        if(hauteur(a)<0)continue;
        if(largeur(a)!==largeur(b)||hauteur(a)!==hauteur(b))throw Error('Coupure du dessin suspendu');
        if(c[a*4+1-axe]!==c[b*4+1-axe]||c[a*4+axe]>=c[b*4+axe])continue;
        const distance=Math.hypot(p[a*3]-p[b*3],p[a*3+1]-p[b*3+1],p[a*3+2]-p[b*3+2]);
        const taille=(axe?hauteur(a):largeur(a)%64)*.1;
        const pas=taille*(Math.round(c[b*4+axe]*255)-Math.round(c[a*4+axe]*255))/255;
        if(pas<=0)throw Error('Motif écrasé dans un pli');
        suite.set(a,{b,distance,pas});
      }
      for(let i of suite.keys()){
        let longueur=0,reste=.20;
        while(reste>0 && suite.has(i)){
          const {b,distance,pas}=suite.get(i);
          longueur+=distance*Math.min(1,reste/pas);
          reste-=pas;
          i=b;
        }
        if(reste>0)continue;
        nombre++;
        mini=Math.min(mini,longueur);
        maxi=Math.max(maxi,longueur);
      }
    }
  }
  console.log(nombre,'motifs suspendus mesurés sur les plis, de',mini*100,'à',maxi*100,'cm');
  if(nombre && !(mini>=.10 && maxi<=.25))throw Error('Échelle des tentures hors limites');
}
tentures();
for(const m of quartiers)placer(m.pres,m.x,m.z);
for(const s of ville.series)if(s.nom.startsWith('tapis ')&&!s.loin){
  for(const d of s.lots){
    const t=vue(d.places);
    for(let i=0;i<d.n;i++)placer(s.forme,d.x,d.z,t.subarray(i*20,i*20+12));
  }
}
console.log(triangles,'triangles,',dessins.size,'dessins, motifs de',pasMin*100,'à',pasMax*100,'cm');
if(!(pasMin>=.10 && pasMax<=.25))throw Error('Échelle du motif hors limites');
for(const m of quartiers){
  const f=m.pres,p=vue(f.pos),c=vue(f.cou),ind=vue(f.ind,Int32Array);
  for(let j=0;j<ind.length;j+=3){
    const mat=Math.round(c[ind[j]*4+3]*255)%128;
    if(mat===5||mat>=32)continue;
    const i=3*ind[j],a=3*ind[j+1],b=3*ind[j+2];
    const x=m.x+p[i],z=m.z+p[i+2];
    const A=p[a]-p[i],B=p[a+2]-p[i+2],C=p[b]-p[i],D=p[b+2]-p[i+2];
    const det=A*D-B*C;
    if(Math.abs(det)<.00001)continue;
    const x1=x+Math.max(0,A,C),z1=z+Math.max(0,B,D);
    for(let u=Math.floor(x+Math.min(0,A,C));u<=x1;u++)
      for(let v=Math.floor(z+Math.min(0,B,D));v<=z1;v++){
        const points=cases.get(cle(u,v));
        if(!points)continue;
        for(const q of points){
          const dx=q.x-x,dz=q.z-z,r=(D*dx-C*dz)/det,t=(A*dz-B*dx)/det;
          if(r<-.00001||t<-.00001||r+t>1.00001)continue;
          const d=q.y-(p[i+1]*(1-r-t)+p[a+1]*r+p[b+1]*t);
          if(d>=-.012 && d<q.ecart){q.ecart=d;q.mat=mat;}
        }
      }
  }
}
for(const serie of [false,true]){
  const p=stations.filter(q=>q.serie===serie), traverses=p.filter(q=>q.ecart<.001);
  const loin=p.filter(q=>q.ecart>.03);
  console.log(serie?'Séries':'Quartiers',p.length,'sondes,',traverses.length,'intersections,',loin.length,'sans appui bâti à 3 cm');
  if(!p.length)throw Error('Marquage de laine perdu');
  if(traverses.length)console.log(traverses.slice(0,2),Object.fromEntries([...new Set(traverses.map(q=>q.mat))].map(k=>[k,traverses.filter(q=>q.mat===k).length])));
  if(loin.length)console.log(loin.slice(0,2));
}
