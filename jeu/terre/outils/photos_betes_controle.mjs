// Rendu de contrôle orthographique sur processeur, sans pilote graphique.
import {deflateSync} from 'node:zlib';
import {crc32} from 'node:zlib';
import {writeFileSync} from 'node:fs';
import {fabriquer} from './estive.mjs';
import {berger} from './fabriquer_estive_chien.mjs';

const W=2300,H=970, pixels=Buffer.alloc((3*W+1)*H,247);
for(let i=0;i<H;i++)pixels[i*(3*W+1)]=0;
const fond=new Float32Array(W*H).fill(-10);
function bloc(n,b) {
  const x=Buffer.alloc(12+b.length);
  x.writeUInt32BE(b.length);x.write(n,4);b.copy(x,8);
  x.writeUInt32BE(crc32(x.subarray(4,-4)),8+b.length);
  return x;
}
function enregistrer() {
  const h=Buffer.alloc(13);
  h.writeUInt32BE(W);h.writeUInt32BE(H,4);h[8]=8;h[9]=2;
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    bloc('IHDR',h),bloc('IDAT',deflateSync(pixels)),bloc('IEND',Buffer.alloc(0))]);
}
const {sin,cos,min,max,floor,ceil,abs,hypot}=Math;
const sat=x=>min(1,max(0,x));
function fraction(x){return x-floor(x)}
function grain(x){
  const h=fraction(x*.1031),p=h*(h+33.33);
  return fraction(2*p*p);
}
function lisse(x){const t=sat(x);return t*t*(3-2*t)}
function bruit(x,y,z) {
  const i=floor(x)+57*floor(y)+113*floor(z);
  const a=lisse(fraction(x)),b=lisse(fraction(y)),c=lisse(fraction(z));
  const axe=j=>grain(j)*(1-c)+grain(j+113)*c;
  return (axe(i)*(1-a)+axe(i+1)*a)*(1-b)+(axe(i+57)*(1-a)+axe(i+58)*a)*b;
}
function vue({sommets,faces},cx,cy,e,angle,assis,noir,regard=0,chevre=false) {
  const c=cos(angle),s=sin(angle);
  const pts=sommets.map(a=>{
    let [x,y,z,nx,ny,nz,r,g,b]=a;
    const oeil=a[18]===6;
    if(assis) {
      if(!oeil) {y=a[19];z=a[20]} else {y+=.012;z-=.093}
      let u=floor(a[23]/65536)/127.5-1,v=floor(a[24]/65536)/127.5-1;
      nz=1-abs(u)-abs(v);
      nx=nz<0?Math.sign(u)*(1-abs(v)):u;
      ny=nz<0?Math.sign(v)*(1-abs(u)):v;
    }
    const w=a[23]%256/255, tete=floor(a[23]/256)%256/255;
    const queue=floor(a[24]/256)%256/255;
    const f=sat((-a[2]-.34)/.44);
    if(assis)x+=queue*f*f*(3-2*f)*.24;
    const tour=regard*w, h=cos(tour),k=sin(tour);
    const pivot=assis?.205:.29;
    const zz=z-pivot;
    [x,z]=[x*h-zz*k,pivot+zz*h+x*k];
    [nx,nz]=[nx*h-nz*k,nz*h+nx*k];
    return [cx+e*(x*c-z*s),cy-e*y,x*s+z*c,nx,ny,nz,r,g,b,a[19],a[20],a[0],a[1],a[2],tete,w,queue,a[24]%256/255];
  });
  for(let i=0;i<faces.length;i+=3) {
    const A=pts[faces[i]],B=pts[faces[i+1]],C=pts[faces[i+2]];
    const [x,y]=A,d=B[0]-x,h=B[1]-y,j=C[0]-x,k=C[1]-y,det=d*k-h*j;
    if(det<=.00001) continue;
    const interp=(a,b,t)=>A[t]+a*(B[t]-A[t])+b*(C[t]-A[t]);
    const oeil=sommets[faces[i]][18]===6;
    for(let l=max(0,ceil(min(y,B[1],C[1])));l<=min(H-1,max(y,B[1],C[1]));l++)
    for(let m=max(0,ceil(min(x,B[0],C[0])));m<=min(W-1,max(x,B[0],C[0]));m++){
      const a=((m-x)*k-(l-y)*j)/det,b=((l-y)*d-(m-x)*h)/det;
      if(a<0||b<0||a+b>1)continue;
      const z=interp(a,b,2),p=l*W+m;
      if(z<fond[p])continue;
      fond[p]=z;
      const q=p*3+l+1;
      if(noir){pixels.fill(8,q,q+3);continue}
      const u=interp(a,b,3),v=interp(a,b,4),w=interp(a,b,5);
      const lumière=.32+.14*v+.64*max(0,(.42*u+.74*v+.52*w)/hypot(u,v,w));
      const X=abs(interp(a,b,11)),Y=interp(a,b,12),Z=interp(a,b,13);
      let color=[6,7,8].map(t=>interp(a,b,t));
      if(oeil) {
        const U=interp(a,b,9),V=interp(a,b,10);
        color=hypot(U-.24,V-.34)<.13?[.9,.85,.7]:hypot(U,V)<.56?[.005,.004,.003]:
          hypot(U,V)<.91?[.22,.079,.023]:[.028,.013,.009];
      } else {
        const tete=interp(a,b,14),patte=interp(a,b,17);
        const long=(1-tete)*(1-patte*(1-lisse((Y-.21)/.18)));
        if(long>.01) {
          const couche=lisse((Z+.45)/.22)*(1-lisse((Z-.12)/.24));
          const R=interp(a,b,11),S=Y-.49+.41*Z,T=Z-(Y-.49)*(.26+.38*couche);
          const nappe=bruit(19*R,5*S,26*T),o=1.52*nappe;
          const pinceau=nappe-.5+.78*(bruit(94*R+o,12*S+o,103*T+o)-.5);
          const ombre=1-lisse((pinceau+.57)/.78);
          color=color.map((x,i)=>x*(1-[.08,.19,.31][i]*long*ombre)*(1+long*(.29*pinceau+.08*lisse((Y-.4)/.27))));
        }
        if(!chevre && tete>.01) {
          const orb=hypot((X-.06)/.037,(Y-.82)/.031,(Z-.42)/.036);
          const arc=hypot((X-.06)/.049,(Y-.851)/.019,(Z-.408)/.044);
          const nez=lisse((Z-.532)/.012)*lisse((Y-.724-8*X*X)/.013);
          const trou=1-lisse((hypot((X-.021)/.011,(Y-.763-.39*(X-.021))/.007)-.5)/.6);
          const ombre=1+.32*(1-lisse((arc-.2)/.8))-.74*(1-lisse((orb-.25)/.75));
          color=color.map((x,i)=>x*ombre*(1-nez)+nez*[.025,.019,.02][i]*(1-.93*trou));
        }
        if(Y<.064&&!chevre) {
          const doigts=lisse((Z-(Z>0?.248:-.279)+Math.sign(interp(a,b,11))*(Z>0?.034:.039)+.002)/.03);
          const t=abs(X-.091),sep=(1-lisse((min(t,abs(t-.024))-.001)/.003))*(1-lisse((Y-.026)/.031));
          color=color.map(x=>x*(1-.56*sep*doigts));
        }
      }
      for(let t=0;t<3;t++)pixels[q+t]=255*sat(color[t]*lumière)**.4545;
    }
  }
}
const mesures={}, niveau=Number(process.argv[2]||0);
const chien=berger(mesures)[niveau], bouc=fabriquer(1)[niveau];
console.log(mesures);
for(const [y,noir] of [[463,true],[945,false]]) {
  vue(chien,282,y,463,Math.PI/2,false,noir);
  vue(chien,750,y,457,0,false,noir);
  vue(chien,1046,y,423,.71,false,noir);
  vue(chien,1480,y,443,Math.PI/2,true,noir,noir?0:-.66);
  vue(bouc,2065,y,374,1.29,false,noir,0,true);
}
const png=enregistrer();

const legende=(x,y,t,taille=22)=>`<text x="${x}" y="${y}" font-size="${taille}">${t}</text>`;
const {taille,longueur,crane,museau,largeur,cou,croupe,angle}=mesures;
const planche=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="1170" viewBox="0 0 ${W} 1170">
<rect width="100%" height="100%" fill="#f7f7f7"/>
<g font-family="Segoe UI, sans-serif" fill="#222f35">
${legende(28,48,'Chien de berger   /   Silhouettes et volumes',34)}
${legende(1535,46,'Rendu logiciel orthographique · lumière de contrôle',24)}
<image y="66" width="${W}" height="${H}" xlink:href="data:image/png;base64,${png.toString('base64')}"/>
<path d="M25 531H${W-25} M25 1013H${W-25}" stroke="#c3c6c6"/>
${legende(29,1065,'Profil   ·   garrot '+taille+' mm   /   croupe '+croupe+' mm',25)}
${legende(29,1110,'Poitrail à fesse   '+String(longueur).replace('.',',')+' mm   ·   × 1,08')}
${legende(649,1065,'Face',25)}
${legende(649,1110,'Crâne '+largeur+' mm')}
${legende(649,1140,'Cou nu '+cou.toFixed(1).replace('.',',')+' mm')}
${legende(914,1065,'Trois quarts',25)}
${legende(914,1110,'Tête '+crane+' mm   ·   × 0,40')}
${legende(914,1140,'Museau '+museau+' mm   ·   ½ tête')}
${legende(1292,1065,'Assis   ·   dos à '+angle+'°',25)}
${legende(1292,1110,'Bassin au sol, regard de côté en bas')}
${legende(1853,1065,'Chèvre',25)}
${legende(1853,1110,'Barbe, jupe et frange dorsale')}
</g></svg>`;
// Document autonome pour garder la planche hors des textures importées par le jeu.
writeFileSync(new URL('photos_betes_controle.html',import.meta.url),
  `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Estive · Contrôle des proportions</title>
  <style>body{margin:0;background:#f7f7f7}svg{display:block;width:100%;height:auto}</style>
  <body>${planche}</body></html>`);
