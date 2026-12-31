// Sculpture dans le repère du portrait, millimètres, profondeur positive vers le nez.
import { niveaux } from './reduction.mjs';
const {abs,exp,sin,cos,PI,hypot,max,min,sqrt}=Math;
const fondu=(a,b,x)=>{const u=max(0,min(1,(x-a)/(b-a)));return u*u*(3-2*u);};
const cloche=(x,r)=>exp(-((x/r)**2));
const meler=(a,b,u)=>a.map((x,j)=>x*(1-u)+b[j]*u);
const valeur=(a,v)=>a.map(x=>v*x);
const unite=a=>valeur(a,1/(hypot(...a)||1));
const lire=(p,i)=>[1000*p[i*3],1000*p[i*3+1],-1000*p[i*3+2]];
const position=([x,y,z])=>[x/1000,y/1000,-z/1000];

// Ouvrir trois fenêtres sur le patron commun. Les poches internes de Three
// se détachent au découpage. Seule la composante du front reste en place.
function decouper(faces,canon) {
  const cercles=[[-30,1640,20.6,13.8,49],[30,1640,20.6,13.8,49],[0,1572,34,16,70]];
  const trou=([x,y,z])=>cercles.findIndex(([a,b,w,h,d])=>z>d&&hypot((x-a)/w,(y-b)/h)<1);
  const dedans=canon.map(trou);
  const reste=faces.filter(f=>!f.some(i=>dedans[i]>=0));
  const voisins=new Map(),vus=new Set();
  for(const f of reste) for(const i of f){
    if(!voisins.has(i)) voisins.set(i,[]);
    voisins.get(i).push(f);
  }
  const pile=[reste.find(f=>f.some(i=>canon[i][2]<-50))];
  while(pile.length){
    const f=pile.pop();
    if(vus.has(f)) continue;
    vus.add(f);
    for(const i of f) pile.push(...voisins.get(i));
  }
  const peau=reste.filter(f=>vus.has(f)), bords=new Map();
  for(const f of peau) for(let j=0;j<3;j++){
    const a=f[j],b=f[(j+1)%3];
    if(!bords.delete(b*65536+a)) bords.set(a*65536+b,[a,b]);
  }
  const limites=cercles.map(([a,b,w,h,d])=>{
    const bord=[];
    for(const [i] of bords.values()){
      const [x,y,z]=canon[i];
      if(z>d&&hypot((x-a)/w,(y-b)/h)<1.55) bord.push(i);
    }
    const suivant=new Map(bords.values()), depart=bord[0], boucle=[depart];
    while(suivant.get(boucle.at(-1))!==depart){
      boucle.push(suivant.get(boucle.at(-1)));
      if(boucle.length>100) throw Error('Découpe ouverte');
    }
    return boucle;
  });
  return {peau,limites};
}

// Joindre deux anneaux de densités différentes en suivant leur abscisse
// angulaire, dans l'ordre des arêtes du crâne.
function coudre(a,b,lirePoint,x,y,rapport,faces) {
  const angle=i=>{const [u,v]=lirePoint(i);return Math.atan2((v-y)*rapport,u-x);};
  function trier(l){
    let k=l.findIndex(i=>angle(i)===Math.min(...l.map(angle)));
    const t=l.slice(k).concat(l.slice(0,k));
    // Un détour du bord au coin de l'œil peut inverser localement deux
    // angles. Déterminer le sens sur toute la boucle.
    const aire=t.reduce((n,i,j)=>{
      const [x,y]=lirePoint(i),[u,v]=lirePoint(t[(j+1)%t.length]);
      return n+x*v-y*u;
    },0);
    if(aire<0)t.splice(1,t.length-1,...t.slice(1).reverse());
    return t;
  }
  a=trier(a);b=trier(b);
  let i=0,j=0;
  // Choisir la diagonale courte empêche les longues facettes en éventail.
  const distance=(i,j)=>hypot(...lirePoint(i).map((x,k)=>x-lirePoint(j)[k]));
  while(i<a.length||j<b.length){
    const u=a[i%a.length],v=b[j%b.length];
    if(j===b.length||(i<a.length&&distance(a[(i+1)%a.length],v)<distance(u,b[(j+1)%b.length])))
      faces.push([u,a[++i%a.length],v]);
    else faces.push([u,b[++j%b.length],v]);
  }
}

export function sculpter(brut,index,debut,q,t,teinte,os,yeux){
  const n=brut.matieres.length,cap=n+2400,v=t.visage;
  const d={duvet:new Uint8Array(cap)};
  for(const [k,l] of Object.entries(brut)){
    d[k]=new l.constructor(cap*(l.length/n)); d[k].set(l);
  }
  for(let i=0;i<3;i++)d['jeu'+i]=new Uint8Array(cap*4).fill(128);
  const base=Array.from(teinte(t.peau)),poil=Array.from(teinte(t.poil));
  const iris=Array.from(teinte(t.iris)),canon=[],habits=[],crane=[],traits=[],barbe=[],dents=[];
  const point=i=>lire(d.p,i);
  const jeu=(i,canal,delta)=>{
    for(let k=0;k<3;k++){
      const j=3*canal+k;
      d['jeu'+(j>>2)][4*i+(j&3)]=max(0,min(255,128+Math.round(delta[k]/(canal?0.09:0.29))));
    }
  };
  const [style,age]=v.rides;
  const pigment=16+0.4*age;
  let libre=n;
  function poser(p,no,c,m=pigment){
    const i=libre++;
    d.p.set(position(p),3*i); d.no.set(unite([no[0],no[1],-no[2]]),3*i);
    d.couleurs.set(c,3*i);d.osJeu[4*i]=os;d.poids[4*i]=1;
    d.matieres[i]=m;d.repos.set(position(p),4*i);
    d.couture[3*i]=m===19?0.1:m===pigment?0.1*(style+1):0;
    return i;
  }
  for(let i=0;i<index.length;i+=3){
    const f=Array.from(index.subarray(i,i+3));
    (f[0]>=debut&&f[0]<debut+q.nb?crane:habits).push(f);
  }
  const long=t.barbe==='longue'||t.barbe==='pleine';
  const voile=t.coiffe?.type==='voile';
  for(let j=0;j<q.nb;j++){
    const i=debut+j,k=3*i;
    const [u,h,w]=lire(q.canon,j),a=abs(u),z=-w;
    canon[i]=[-u,h,z];
    let [x,y,r]=point(i);
    const s=Math.sign(x),f=fondu(15,70,z),face=f*cloche(h-1615,85);
    // Dessiner les joues et les deux faisceaux du cou. La nuque et le
    // menton gardent le raccord continu et les poids d'origine.
    y+=v.joue*cloche(a-48,20)*cloche(h-1615,19)*f;
    if(h<1555){
      const cou=fondu(1555,1520,h)*fondu(85,38,z);
      const largeur=v.cou*(1+0.21*fondu(1520,1460,y));
      const angle=Math.atan2(r+10,abs(x));
      x+=cou*(s*largeur*cos(angle)-x);
      r+=cou*((largeur+4)*sin(angle)-10-r);
      r+=cou*2.7*cloche(abs(x)-18-(y-1470)*0.45,7);
    }
    if(voile&&h>1580&&abs(x)>63) x=s*(63+7.5*Math.tanh((abs(x)-63)/7.5));
    d.p.set(position([x,y,r]),k);
    d.matieres[i]=pigment;
    d.couture[k]=0.1*(style+1);
    // Patron de peinture commun. L'arc garde son asymétrie quand il monte.
    const arcade=cloche(h-1660,15)*f;
    const abscisse=(a-11)/43;
    const hauteur=(v.arc-0.5)*4.5+(s>0?v.pli:0)-1.4
      +2.6*(v.arc-0.45)*sin(PI*abscisse)+2.1*(v.sourcil-1)*abscisse;
    const repere=h-arcade*(hauteur+(v.sourcil-1)*(h-1660));
    d.repos.set(position([-u,repere,z]),4*i);
    const pommette=cloche(a-43,21)*cloche(h-1611,16),nez=cloche(a,16)*cloche(h-1606,17);
    const sang=(pommette+nez)*face+cloche(a-79,9)*cloche(h-1628,28);
    const front=f*cloche(h-1686,29),orbite=f*cloche(a-30,20)*cloche(h-1644,13);
    const ombre=min(0.18,(1-q.ao[j]/255)*0.35+0.17*orbite+0.22*cloche(y-1510,32)+0.13*front);
    const tempe=f*cloche(a-58,14)*cloche(h-1650,26);
    const joue=f*cloche(a-47,21)*cloche(h-1589,19);
    const touche=0.019*sin(0.16*x+0.07*h)*cos(0.24*h-0.04*r);
    let couleur=base.map((c,k)=>c*(1-ombre)*(1+touche-0.09*tempe-0.07*joue+
      [0.025,-0.075,-0.103][k]*sang+[0,0.039,0.069][k]*front));
    if(z>65&&h<1604&&h>1590&&a<17) couleur=valeur(couleur,1-0.6*max(0,-q.n[j*3+1])*cloche(h-1597,4));
    let masse=0;
    if(t.barbe&&t.barbe!=='moustache'){
      let ligne=1558+10*cloche(a,10)+23*fondu(13,40,a)+39*fondu(39,70,a);
      if(t.barbe==='collier') ligne-=18;
      masse=fondu(ligne+9,ligne-10,h)*fondu(1511,1534,h)*fondu(-4,19,z);
      if(t.barbe==='bouc') masse*=fondu(32,23,a);
    }
    const oreille=cloche(h-1628,33)*cloche(z+4,24)*fondu(61,74,a);
    if(!voile) masse=max(masse,fondu(1604,1636,h)*fondu(41,15,z)*(1-oreille),
        fondu(1701,1713,h+34*fondu(47,76,a)*fondu(92,30,z)));
    if(masse>0){
      const densite=long?1:t.barbe==='courte'?0.68:0.86;
      couleur=meler(couleur,poil,masse*(h>1624?0.95:densite));
    }
    d.duvet[i]=masse*255;
    d.couleurs.set(couleur,k);
    const sourire=cloche(a-31,22)*cloche(h-1583,24)*f;
    jeu(i,0,[0,-6*fondu(1576,1542,h)*fondu(1512,1530,h)*f,1.3*f*cloche(h-1540,19)]);
    jeu(i,2,[s*sourire,1.5*sourire,0]);
    jeu(i,3,[0,3*arcade*cloche(a-28,32),0]);
  }
  const {peau,limites}=decouper(crane,canon);
  const lointain=[],moyen=[];
  function bande(a,b,faces=traits){
    for(let j=1;j<a.length;j++){
      if(a[j-1]!==b[j-1])faces.push([a[j-1],a[j],b[j-1]]);
      if(a[j]!==b[j])faces.push([b[j-1],a[j],b[j]]);
    }
  }
  // Une calotte visible par orbite. Le bord du globe se déplace avec
  // la paupière. La direction de chaque iris vient des deux os d'origine.
  for(let e=0;e<2;e++){
    const s=e?1:-1, bord=limites[e];
    const X=s*max(29,min(33,abs(1000*yeux[e][0]))),Y=1000*yeux[e][1]-1.6;
    // Interpoler les deux rives à l'aplomb de la pupille. Se régler
    // sur le seul point saillant de l'arcade crée un surplomb anguleux
    // qui projette une ombre en triangle sur la joue.
    const rive=signe=>{
      const points=bord.map(point).filter(p=>(p[1]-Y)*signe>0);
      points.sort((a,b)=>abs(a[0]-X)-abs(b[0]-X));
      const [a,b]=points;
      return (a[2]+b[2])/2;
    };
    const joue=rive(-1),front=rive(1);
    const profondeur=joue+max(1.6,min(4.1,(front-joue)*0.27));
    yeux[e]=position([X,Y,profondeur-12.25]);
    const L=12, contour=[],bas=[],haut=[],grille=[[],[],[],[]];
    for(const signe of [1,-1]){
      const lignes=[[],[],[],[]],sup=signe>0;
      for(let j=0;j<=L;j++){
        const u=j*2/L-1,A=max(0,1-u*u),courbe=A**v.amande;
        const hauteur=v.fente*courbe, cote=v.pente*u-0.82-0.92*u*A;
        const h=Y+cote+(sup?0.46:-0.54)*hauteur;
        const x=X+s*u*13.2, r=profondeur-4.25*u*u-3.4*u;
        const fermeture=(sup?-0.8:0.2)*hauteur;
        const joint=(!sup&&(j===0||j===L));
        const ep=sup?1.06:0.65;
        for(let l=0;l<4;l++){
          if(joint){lignes[l].push(haut[l][j]);continue;}
          const large=[0,0.19,0.9,1.95][l],ecart=[0,ep,ep+2.1,ep+4.1][l]*sqrt(A);
          const z=r+[-0.22,0.61,sup?0.68:-0.18,sup?0.19:-1.55][l]*courbe;
          const c=sup?[0.055,0.115,0.78,0.5][l]:[0.41,0.84,0.92,0.84-0.14*age][l];
          const i=poser([x+s*large*u,h+signe*ecart,z],[s*(0.53*u+0.22),signe*[-0.41,-0.12,0.19,sup?-0.31:0.08][l],1],
            valeur(base,c*(0.91+0.09*courbe)));
          d.clin.set([0,fermeture*[1,1,0.58,0.19][l]/1000,0],3*i);
          lignes[l].push(i);
        }
        if(!sup) for(let l=0;l<4;l++){
          if(l>0&&joint){grille[l].push(grille[0].at(-1));continue;}
          const a=l/3,dy=a*hauteur;
          const i=poser([x,h+dy,r-0.22+0.24*courbe*sin(PI*a)],[s*u*0.75,(h+dy-Y)/12.25,1],iris,19);
          d.couture.set([0.1,s*u*13.2,h+dy-Y],3*i);
          d.repos.set([s,hauteur-dy,min(1,(0.2126*base[0]+0.7152*base[1]+0.0722*base[2])*7), (0.2-a)*hauteur],4*i);
          grille[l].push(i);
        }
      }
      for(let l=1;l<4;l++)bande(lignes[l-1],lignes[l]);
      (sup?haut:bas).push(...lignes);
    }
    for(let l=1;l<4;l++)bande(grille[l-1],grille[l]);
    contour.push(...haut[3],...bas[3].slice(1,-1).reverse());
    coudre(bord,contour,point,X,Y,1.8,traits);
    bande(haut[3],bas[3],lointain);
    coudre(bord,contour,point,X,Y,1.8,lointain);
    for(const l of [haut,bas]){
      bande(l[0],l[1],moyen);bande(l[1],l[3],moyen);
    }
    bande(grille[0],grille[3],moyen);
    coudre(bord,contour,point,X,Y,1.8,moyen);
  }
  // Douze intervalles identiques de chaque côté du joint. Les deux
  // commissures sont soudées. La lèvre haute dessine un arc de Cupidon.
  const largeur=v.bouche,Y=0.5*(point(debut+21)[1]+point(debut+148)[1])-0.6;
  const Z=point(debut+836)[2]-1.15;
  const coin=limites[2].filter(i=>abs(point(i)[1]-Y)<6);
  const bout=coin.reduce((a,i)=>a+point(i)[2],0)/max(1,coin.length);
  const fin=coin.length?bout+2.6:Z-13;
  const haut=[],bas=[],fond=[[],[]],ivoire=[[],[]];
  const moustache=t.barbe&&t.barbe!=='collier';
  const courbe=u=>Y+0.75*cos(2*PI*u)-0.85*cloche(u,0.17)+0.38*u+v.coins*u*u;
  const relief=u=>Z-(Z-fin)*u*u-0.75*abs(u);
  for(const s of [1,-1]){
    const L=[[],[],[],[],[],[]],sup=s>0;
    for(let j=0;j<=12;j++){
      const u=j/6-1,a=abs(u),x=u*largeur,A=1-u*u;
      const ep=A**0.72*((sup?5.3+1.35*cloche(a-0.31,0.16):7.6)+v.epaisseur);
      for(let l=0;l<6;l++){
        if(!sup&&A===0){ L[l].push(haut[l][j]);continue; }
        if(l===1&&A===0){ L[l].push(L[0][j]);continue; }
        const dy=[-0.15*A,0,0.55*sqrt(A),0.46*ep,ep,ep+2.6*A][l];
        const z=relief(u)+[-4,-1.05,-0.87,0,sup?-0.85:-1.55,sup?-1.65:-2.8][l]*A;
        let col=valeur(meler(base,[base[0],base[1]*0.56,base[2]*0.68],l===5?0:0.63),
          [0.04,0.046,0.27+0.08*cos(7*u),sup?0.64:0.9,sup?0.82:0.94,sup?0.96:0.83][l]);
        col=valeur(col,1-0.38*a**6);
        if(t.barbe && t.barbe!=='moustache' && t.barbe!=='collier'){
          const racine=fondu(0.78,1.05,a)*0.48+(sup?0.28:long?0.85:0.41)*fondu(3,5,l);
          col=meler(col,poil,racine);
        }
        if(moustache&&sup&&l===5)col=meler(col,poil,0.68-0.36*cloche(a,0.12));
        const i=poser([x+u*[0,0,0.2,0.5,1.35,2.4][l],courbe(u)+s*dy,z],
          [0.86*u,s*[-0.6,-0.45,-0.36,-0.04,0.22,0.09][l]*A,1],col);
        jeu(i,0,[0,(sup?1.15:-6.6)*A,0]);
        jeu(i,1,[-1.3*u,0,-1.6*A]);
        jeu(i,2,[1.04*u,2.5*a*a,0.7*a]);
        L[l].push(i);
      }
      if(sup)for(let k=0;k<2;k++){
        fond[k].push(poser([x*1.14,courbe(u)+(k?7:-13),relief(u)-12],[0,0,1],[0.033,0.007,0.006],20));
        ivoire[k].push(poser([x*0.68,Y+(k?4:-2.7),relief(u*0.68)-10],[u,0,1],[0.29,0.247,0.185],21));
      }
    }
    (sup?haut:bas).push(...L);
    for(let j=1;j<6;j++) bande(L[j-1],L[j]);
    bande(L[1],L[3],moyen);bande(L[3],L[5],moyen);
  }
  bande(...fond); bande(...fond,moyen); bande(...ivoire,dents);
  // La moustache fait partie de la surface labiale. Les deux rangées
  // supplémentaires suivent la même ouverture et le même sourire.
  if(moustache)for(let l=0;l<2;l++){
    const ligne=[];
    for(let j=0;j<=12;j++){
      const u=j/6-1,a=abs(u),A=1-u*u;
      if(!A){ligne.push(haut[5][j]);continue;}
      const [x,y,z]=point(haut[5][j]);
      const ep=(long?7.2:5.7)*(1-0.43*cloche(a,0.11))*A**0.36;
      const couleur=meler(base,poil,(l?0.19:long?0.99:0.9)*(1-0.37*cloche(a,0.1)));
      const i=poser([x+u*(l?2.6:1.55),y+(l?ep:ep*0.49),z+(l?-0.58:1.16)*A],
        [0.87*u,l?0.18:-0.04,1],couleur);
      jeu(i,0,[0,1.15*A,0]);jeu(i,2,[1.04*u,2.5*a*a,0.7*a]);
      d.duvet[i]=l?32:240;
      ligne.push(i);
    }
    bande(haut.at(-1),ligne);bande(haut.at(-1),ligne,moyen);
    haut.push(ligne);
  }
  const tour=haut.at(-1).concat(bas[5].slice(1,-1).reverse());
  for(const f of [traits,moyen,lointain]) coudre(limites[2],tour,point,0,Y,2,f);
  bande(haut.at(-1),haut[1],lointain);bande(haut[1],bas[5],lointain);
  // Projection sur le visage de cette personne, après mélange des profils.
  const visage=peau.concat(traits).filter(f=>f.some(i=>point(i)[1]<1620&&point(i)[2]>18))
    .map(f=>[...f.map(point),f]);
  function surface(x,y){
    let z=-80,triangle,poids;
    for(const [[a,b,c],[g,h,l],[m,n,r],f] of visage){
      const det=(g-a)*(n-b)-(m-a)*(h-b);
      if(abs(det)<1e-5)continue;
      const u=((x-a)*(n-b)-(y-b)*(m-a))/det,w=((y-b)*(g-a)-(x-a)*(h-b))/det;
      const profondeur=c+u*(l-c)+w*(r-c);
      if(u>=0&&w>=0&&u+w<=1&&profondeur>z){
        z=profondeur;triangle=f;poids=[1-u-w,u,w];
      }
    }
    if(!triangle)return null;
    const lire=champ=>[0,1,2].map(k=>triangle.reduce((s,i,j)=>s+poids[j]*champ[3*i+k],0));
    const [a,b,c]=lire(d.no);
    return {z,couleur:lire(d.couleurs),normale:[a,b,-c]};
  }
  if(long||t.barbe==='bouc'){
    // Nappe de la commissure au dessous du menton, retournée dans le cou.
    // Les trois lobes suivent des courbes différentes. Les deux derniers
    // échantillons de chaque côté rentrent sous la joue.
    const longueur=t.barbe==='longue'?75:t.barbe==='pleine'?32:24;
    const largeurBarbe=t.barbe==='bouc'?31:58;
    let avant;
    for(let j=0;j<=9;j++){
      const ligne=[];
      for(let k=-12;k<=12;k++){
        const u=k/12,a=abs(u),bord=fondu(0.78,1,a);
        const lobes=cos(3*PI*u+0.16),meche=cos(8*PI*u+0.25*j);
        const volume=0.73*lobes+0.27*meche;
        const sommet=Y-13+2*cloche(u,0.17)+(long?34:4)*a*a;
        const haut=sommet-[0,4,10,17][min(3,j)];
        const t=max(0,(j-3)/6);
        const fin=1536-longueur+(longueur*0.56+15)*a*a-5*volume;
        const y=haut+(fin-haut)*sin(t*2.15);
        const x=u*largeurBarbe*(1-0.04*t-0.32*t*t+0.028*volume*t)*(1-0.29*fondu(0.74,1,t));
        // Sous le menton, un rayon horizontal rencontrerait le cou.
        // Prolonger la tangente de la dernière attache mandibulaire.
        const peau=surface(x,haut);
        const avance=[-1.2,1.8,4.7,7.2][min(j,3)];
        const attache=(peau?.z??Z-22-52*a*a)+avance*(1+0.21*volume)-bord*18;
        // Le bord arrière suit l'ellipse de la mandibule et non un cône
        // de rayon constant. Aucun flanc vertical plaqué sur la tempe.
        const pointe=Z+1+3.4*volume-48*a*a;
        const z=attache+(pointe-attache)*fondu(0,0.65,t)+6*sin(PI*t)
          -fondu(0.56,1,t)*(68-40*a*a)-bord*12*t;
        const n=[u*0.97+0.24*sin(3*PI*u+0.16)+0.13*sin(8*PI*u+0.25*j),
          -0.19*t-0.9*fondu(0.5,0.93,t),1-1.32*fondu(0.58,1,t)];
        const col=valeur(poil,(0.78+0.05*meche+0.057*lobes)*(1-0.29*t));
        // Même teinte et même pente au point où la barbe sort de la joue.
        const lien=peau&&j<3?(1-fondu(0,6,z-peau.z))*(1-fondu(1,3,j)):0;
        const i=poser([x,y,z],peau?meler(n,peau.normale,lien):n,
          peau?meler(col,peau.couleur,lien):col,18);
        jeu(i,0,[0,-(1.7+3.3*fondu(0,3,j))*(1-bord),1]);ligne.push(i);
      }
      if(avant)bande(avant,ligne,barbe);
      avant=ligne;
    }
  }
  // Fondre les normales de la jonction dans celles des deux couronnes.
  const anneaux=new Set(limites.flat());
  const sommes=new Map();
  for(const f of peau.concat(traits))for(const i of f){
    if(!anneaux.has(i)) continue;
    if(!sommes.has(i)) sommes.set(i,[0,0,0]);
    const m=sommes.get(i);
    for(const j of f)for(let k=0;k<3;k++)m[k]+=d.no[3*j+k];
  }
  for(const [i,somme] of sommes)d.no.set(unite(somme),3*i);
  // Adoucir la pente à la sortie de l'orbite et sous la pommette,
  // sans lisser la narine, le bord des paupières ou la bouche.
  for(const i of new Set(peau.flat())){
    const [x,y,z]=point(i),a=abs(x);
    const force=fondu(30,75,z)*fondu(9,21,a)*fondu(68,52,a)*cloche(y-1628,27);
    if(force>0.01){
      const n=unite([x/100,0.12*cloche(y-1612,15)-0.07,-1]);
      d.no.set(unite(meler(Array.from(d.no.subarray(3*i,3*i+3)),n,0.57*force)),3*i);
    }
  }
  if(libre>cap)throw Error('Capacité du patron dépassée');
  return niveaux(d,{peau,limites,habits,traits,barbe,dents,moyen,lointain,nom:t.sortie});
}
