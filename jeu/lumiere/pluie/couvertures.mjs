// node jeu/lumiere/pluie/couvertures.mjs
// Projection verticale des triangles de l'export local. Les toiles ne sont
// pas toutes solides, les prendre sur leur maillage et non sur les collisions.
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
const lieu = JSON.parse(readFileSync('jeu/ville/lieux/tunis.json'));
const ville = JSON.parse(readFileSync(lieu.source+'.json'));
const buf = readFileSync(lieu.source+'.bin');
const vue = ([pos,octets], Type=Float32Array) => new Type(buf.buffer,buf.byteOffset+pos,octets/4);
const pas = .25, [large,haut] = lieu.nappe.map(n=>n/pas);
const ciel = Buffer.alloc(large*haut);

function projeter(p, a,b,c) {
  const h = Math.max(p[a+1],p[b+1],p[c+1]);
  if (h < 1.22) return;
  const ax=p[a], az=p[a+2], bx=p[b], bz=p[b+2], cx=p[c], cz=p[c+2];
  const det=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
  if (Math.abs(det)<.001) return;
  const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))), x1=Math.min(large,Math.ceil(Math.max(ax,bx,cx)));
  const z0=Math.max(0,Math.floor(Math.min(az,bz,cz))), z1=Math.min(haut,Math.ceil(Math.max(az,bz,cz)));
  for (let z=z0;z<z1;z++) for (let x=x0;x<x1;x++) {
    const u=((bz-cz)*(x+.5-cx)+(cx-bx)*(z+.5-cz))/det;
    const v=((cz-az)*(x+.5-cx)+(ax-cx)*(z+.5-cz))/det;
    if (u<0 || v<0 || u+v>1) continue;
    const y=u*p[a+1]+v*p[b+1]+(1-u-v)*p[c+1];
    const i=z*large+x;
    ciel[i]=Math.max(ciel[i],Math.min(255,Math.ceil(y*8)));
  }
}

function placer(forme, d, lot=false) {
  if (!forme) return;
  const src=vue(forme.pos), ind=vue(forme.ind,Uint32Array);
  const pos=new Float32Array(src.length);
  const m=lot?vue(d.places):null;
  const n=lot?d.n:1;
  for(let k=0;k<n;k++){
    const j=lot?k*m.length/n:0;
    for(let i=0;i<src.length;i+=3){
      const x=src[i],y=src[i+1],z=src[i+2];
      pos[i]=(d.x+(m?m[j]*x+m[j+1]*y+m[j+2]*z+m[j+3]:x))/pas+large/2;
      pos[i+1]=m?m[j+4]*x+m[j+5]*y+m[j+6]*z+m[j+7]:y+((d.y??ville.sol)-ville.sol);
      pos[i+2]=(d.z+(m?m[j+8]*x+m[j+9]*y+m[j+10]*z+m[j+11]:z))/pas+haut/2;
    }
    for(let i=0;i<ind.length;i+=3) projeter(pos,3*ind[i],3*ind[i+1],3*ind[i+2]);
  }
}
for(const d of ville.morceaux) if(d.genre!=='lueur') placer(d.pres,d);
for(const d of ville.mosquees) placer(d.f,d);
for(const d of ville.decors) if(d.pres&&!d.menu) placer(d.f,d);
for(const d of ville.pieces) for(const lot of d.lots) placer(d.pres,lot,true);
for(const d of ville.series) if(!d.loin) for(const lot of d.lots) placer(d.forme,lot,true);
for(const d of ville.poses) if(d.pres&&!d.menu) placer(ville.formes[d.f].f,d,true);

// Une case de garde englobe les bords obliques et le débattement des toiles.
const masque=Buffer.from(ciel);
for(let z=1;z<haut-1;z++) for(let x=1;x<large-1;x++){
  const i=z*large+x;
  for(let k=-1;k<=1;k++) {
    const j=i+k*large;
    masque[i]=Math.max(masque[i],ciel[j-1],ciel[j],ciel[j+1]);
  }
}
const data={cle:lieu.cle,large,haut,pas,sol:ville.sol,carte:deflateSync(masque).toString('base64')};
writeFileSync(new URL('./couvertures.json',import.meta.url),JSON.stringify(data)+'\n');
console.log(large,haut,'texels dont',masque.filter(v=>v>0).length,'couverts');
