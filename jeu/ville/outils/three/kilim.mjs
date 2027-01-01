// Quatre lés sans raccord, chacun de 80 cm. Les trois premiers sont des
// champs de laine, le dernier porte les galons dans les trois coloris.
import { deflateSync } from 'node:zlib';
import { crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const teintes = [
  ['761d1b','3b1821','c7924b','ddc28b','1a2e3c','983525'],
  ['102f4b','101b30','996238','d5b571','682021','23505a'],
  ['5c3025','331e24','b87b42','daba83','224443','843627']
].map(l=>l.map(s=>s.match(/../g).map(v=>parseInt(v,16))));
const frac=x=>x-Math.floor(x), d=x=>Math.abs(frac(x)-.5);
const rnd=(x,y)=>frac(Math.sin(x*129.139+y*53.47)*43758.5453);
// Les crochets inversés suivent le contour du losange. Unité de chaîne 3 mm.
function champ(u,v,k){
  const t=k===1?u+.5*Math.floor(v):u;
  const x=d(t), y=d(v), r=x+y;
  const m=Math.max(x,y), n=Math.min(x,y), ligne=Math.floor(v);
  const inverse=(Math.floor(t)+ligne)&1;
  if(k===2 && (ligne&1)){
    if(y>.43) return 1;
    if(y>.37) return 2;
    if(y>.325) return 4;
    const s=d(u*2)+y*1.52;
    return s<.12?3:s<.24?5:s<.31?1:s<.41?2:s<.51?1:0;
  }
  if(r>.76) {
    const s=1-r;
    return s<.036?1:s<.084?2:s<.115?1:s<.16?5:0;
  }
  if (k===1 && y>.428) return y>.462?2:1;
  if(r>.452){
    if(n<.079&&m>.423)return n<.03?2:1;
    if(r<.56 && d(7*x)<.16 && d(7*y)<.22)return 2;
    return 0;
  }
  if(r>.411) return 1;
  if(r>.37) return inverse?3:2;
  if(r>.325) return 1;
  if(r>.286) return 5;
  if(r>.246 && n>.046) return 4;
  if(n<.038 && m>.139) return 3;
  if(r>.2) return 1;
  if(r>.155) return 2;
  if(m<.044 || r<.07) return 1;
  if(n<.029 || r<.117) return inverse?5:4;
  return 3;
}
function galon(x,t){
  const q=Math.min(t,1-t);
  if(q<.114)return 1;
  if(q<.157)return 2;
  if(q<.23)return 0;
  if(q<.28)return 3;
  const a=d(x*9)+Math.abs(t-.5)*2.1;
  return a<.078?1:a<.19?3:a<.3?5:a<.39?2:4;
}
export function fil(u,v,k){
  const a=frac(u), b=frac(v);
  const i=Math.floor(a*512),j=Math.floor(b*512);
  const torsion=.0011*Math.sin(b*31.416)+.00065*Math.sin(b*69.115);
  const x=(Math.round(320*(a+torsion))+.14*rnd(i,j))/320;
  const y=(Math.round(320*(b+.0015*Math.sin(18.84956*a)))+.12*rnd(j,i))/320;
  const ton=k===3?Math.floor(b*3):k;
  const c=teintes[ton][k===3?galon(x,frac(b*3)):champ(x*4,y*4,k)];
  const usure=.98+.14*(rnd(i,j)-.5)+.095*(rnd(1,j)-.5)+.055*(rnd(i,2)-.5)
            +.035*Math.sin(b*12.566+.35*Math.sin(a*6.283))+.024*Math.cos(b*43.982);
  return c.map(l=>Math.min(255,Math.round(l*usure)));
}
const entier=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b;};
function bloc(n,b){
  const s=Buffer.concat([Buffer.from(n),b]);
  return Buffer.concat([entier(b.length),s,entier(crc32(s))]);
}
export function image(f,w,h,pixel){
  const b=Buffer.alloc((3*w+1)*h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)b.set(pixel(i/w,j/h),j*(3*w+1)+1+3*i);
  const entete=Buffer.concat([entier(w),entier(h),Buffer.from([8,2,0,0,0])]);
  writeFileSync(f,Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),bloc('IHDR',entete),
    bloc('IDAT',deflateSync(b,{level:9})),bloc('IEND',Buffer.alloc(0))]));
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url)
  image(new URL('../../../ambiance/kilim.png',import.meta.url),2048,512,(u,v)=>fil(u*4,v,Math.floor(u*4)));
