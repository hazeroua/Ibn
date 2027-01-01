// Relief en millimètres dans le patron du visage et atlas de mèches.
// Node 24, puis fabriquer_portraits.gd. Aucun fichier de la foule modifié.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const ici = p=>new URL(p,import.meta.url);
const sortie = ici('../.essai/');
mkdirSync(sortie,{recursive:true});
const ecrire = (nom,t)=>writeFileSync(new URL(nom,sortie),Buffer.from(t.buffer));
const corps = readFileSync(ici('../../../ressources/corps.bin'));
const base = 4+corps.readUInt32LE();
const tete = JSON.parse(corps.subarray(4,base)).tete;
const noms = JSON.parse(readFileSync(ici('../donnees/damas.json'))).personnes.map(p=>p.id);
for(const nom of ['canon',...noms]){
  const q = nom==='canon'?tete.canon:tete.formes[nom].positions;
  const p = new Float32Array(q.n);
  for(let i=0;i<p.length;i++){
    const k=i%3, a=corps.readUInt16LE(base+q.debut+2*i)/65535;
    p[i]=(k===1?1:-1)*(q.min[k]+a*(q.max[k]-q.min[k]));
  }
  ecrire(nom+'.bin',p);
}
const {sin,cos,exp,min,max,abs,floor}=Math;
let etat=1401;
const hasard=()=> (etat=Math.imul(1664525,etat)+1013904223>>>0)/4294967296;
const borner=x=>max(0,min(1,x));
const courbe=x=>x*x*(3-2*x);
const fondu=(a,b,x)=>courbe(borner((x-a)/(b-a)));
const cloche=(x,r)=>exp(-x*x/(r*r));
const grain=Float32Array.from({length:65536},()=>hasard()*2-1);
function bruit(x,y,pas){
  x=x/pas+103;y=y/pas;
  const i=floor(x),j=floor(y),u=courbe(x-i),v=courbe(y-j);
  const a=(i+j*256)&65535;
  return (grain[a]*(1-u)+grain[(a+1)&65535]*u)*(1-v)
    +(grain[(a+256)&65535]*(1-u)+grain[(a+257)&65535]*u)*v;
}
// Le relief reste solidaire des joues même pendant une réplique.
const N=768;
const rides=new Uint8Array(N*N*4);
for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const x=176*((i+.5)/N-.5),y=1518+204*(j+.5)/N;
  const fin=bruit(x,y,.44), peau=bruit(x,y,1.52), tache=bruit(x,y,4.2);
  const a=abs(x), h=y+.27*peau+.45*tache+.10*fin;
  let hauteur=.032*fin+.045*peau;
  let ton=.76+.052*fin+.036*peau+.045*tache+.044*bruit(x,y,13);
  function sillon(d,largeur,force){
    const creux=cloche(d,largeur),bourrelet=cloche(d-1.6*largeur,1.3*largeur);
    hauteur+=force*(-.29*creux+.145*bourrelet);
    ton+=force*(-.235*creux+.048*bourrelet);
  }
  // Front, ride du lion et paupière inférieure.
  if(y>1650){
    for(let k=0;k<4;k++){
      const ligne=1667+k*5.9+1.6*sin(.14*x+.65*k)+1.85*cos(.068*x)-.002*x*x;
      sillon(h-ligne,.51+.08*(k%2),(.64+.18*cos(.23*x+k))*fondu(54,24,a)*fondu(1655,1665,h));
    }
    sillon(a-3.1-.18*(h-1653)+.58*sin(h*.53),.78,.74*cloche(h-1659,9));
  }
  if(a>38&&a<74&&y>1610&&y<1665){
    for(let k=0;k<4;k++){
      const pente=(k-2)*.38;
      sillon(h-1640-(a-44)*pente+1.35*sin(.25*a+k),.48,.83*cloche(a-54-k,8)*fondu(44,49,a));
    }
  }
  if(y>1605&&y<1650){
    const bord=1626+.016*(a-31)**2+.95*sin(x*.21);
    sillon(h-bord,.79,.87*cloche(a-31,14)*fondu(1638,1631,h));
    sillon(h-bord+3.8,.51,.5*cloche(a-36,10));
    ton-=.080*cloche(h-bord-4,5)*cloche(a-31,15);
  }
  if(y<1610){
    const ride=a-17.5-.46*(1599-h)+.0037*(1599-h)**2+.52*sin(.33*h);
    sillon(ride,.97,.99*cloche(h-1580,20));
    sillon(ride-3.5,.51,.45*cloche(h-1573,13));
    sillon(a-27-.18*(1569-h),.62,.52*cloche(h-1562,7));
  }
  const lentigo=fondu(.53,.87,peau*.67+tache*.44+fin*.23);
  const k=4*(j*N+i);
  rides[k]=255*borner(.5+.47*hauteur);
  rides[k+1]=255*borner(ton-.12*lentigo);
  rides[k+2]=255*borner(.48+.19*tache+.23*bruit(x,y,8)+.3*lentigo);
  rides[k+3]=255;
}
ecrire('relief.bin',rides);

// Huit bouquets de densités décroissantes. Les extrémités, la longueur
// et la courbure de chaque poil varient. Le deuxième canal nuance le gris.
const L=128,H=384;
const atlas=new Uint8Array(8*L*H*2);
for(let m=0;m<8;m++){
  const n=[106,91,78,67,49,39,26,17][m];
  for(let f=0;f<n;f++){
    const racine=hasard()*1.7-.85, depart=.004+.16*hasard()**2;
    const fin=.64+.355*hasard()-.12*abs(racine);
    const courbe=.25*(hasard()-.5),souffle=6*hasard(),gris=.31+.66*hasard();
    const largeur=.61+.88*hasard(), pointe=.25*(hasard()-.5);
    for(let y=Math.ceil(depart*H);y<fin*H;y++){
      const t=(y/H-depart)/(fin-depart);
      const u=racine*(1-.45*t)+courbe*sin(t*4.1)+.042*sin(8*t+souffle)+.017*sin(21*t+souffle)+pointe*t;
      const centre=(u*.48+.5)*L;
      const rayon=largeur*fondu(1,.68,t)**.47;
      for(let x=floor(centre)-2;x<=centre+2;x++){
        if(x<2||x>=L-2)continue;
        const k=2*(y*8*L+m*L+x);
        const a=borner(rayon+.45-abs(x+.5-centre))*fondu(0,.085,t)*fondu(1,.92,t);
        atlas[k+1]=255*gris*a+(1-a)*atlas[k+1];
        atlas[k]=255*a+(1-a)*atlas[k];
      }
    }
  }
}
ecrire('meches.bin',atlas);
