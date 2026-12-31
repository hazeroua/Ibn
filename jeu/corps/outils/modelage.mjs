// Finitions des maillages de proximité, en mètres, avant réduction des triangles.
import { ombrer } from './contacts.mjs';
import { DOIGTS } from './squelette.mjs';

const borner = x => Math.max(0, Math.min(1, x));
const fondu = (a,b,x) => { const t = borner((x-a)/(b-a)); return t*t*(3-2*t); };
const bosse = (x,r) => Math.exp(-((x/r)**2));

// Une lanière incurvée à tranche retournée. Le départ recouvre la bavette,
// les deux extrémités croisées passent sous la ceinture dans le dos.
export function bretelles(b, t, section, lien, e) {
  const g = t.carrure;
  for (const s of [-1,1]) {
    const devant = (y,x,d) => {
      const q = section(t,y);
      return [s*x*g, y, (q.av+e+d)*Math.sqrt(1-(x*g/(q.rx+e+d))**2)];
    };
    const trajet = [devant(1.307,0.055,0.016), devant(1.33,0.056,0.017),
      devant(1.378,0.072,0.015), devant(1.42,0.084,0.016),
      [s*0.095*g,1.458,0.071], [s*0.101*g,1.478,0.016],
      [s*0.10*g,1.473,-0.047], [s*0.085*g,1.435,-0.11],
      [s*0.052*g,1.35,-section(t,1.35).ar-e],
      [-s*0.026*g,1.21,-section(t,1.21).ar-e-0.003*s],
      [-s*0.072*g,1.08,-section(t,1.08).ar-e+0.009]];
    const lire = (u,k) => {
      const j = Math.floor(u), f = u-j;
      const v = i => trajet[Math.min(trajet.length-1,Math.max(0,i))][k];
      const a=v(j-1), h=v(j), c=v(j+1), d=v(j+2);
      return h+0.5*f*(c-a+f*(2*a-5*h+4*c-d+f*(3*(h-c)+d-a)));
    };
    const coupe = [[-1,0],[-0.93,0.8],[-0.71,0.85],[0,1.25],[0.71,0.85],[0.93,0.8],[1,0],[0,-0.6]];
    b.grille(30, coupe.length, (i,j) => {
      const u=i/3, [a,h]=coupe[j], y=lire(u,1), z=lire(u,2);
      const dy=lire(u+0.01,1)-lire(u-0.01,1), dz=lire(u+0.01,2)-lire(u-0.01,2);
      const epaisseur=0.002*h/Math.hypot(dy,dz);
      const largeur=a*(0.0105+0.002*fondu(2,0,u));
      return [lire(u,0)+largeur,y-dz*epaisseur,z+dy*epaisseur-s*largeur*0.34*fondu(4,2,u)];
    }, lien, (i) => i <= 24 ? 'torse' : ['torse',1-(i-24)/6,'ventre',(i-24)/6],
    { pli: 65, nuancer(i,j,p,c) {
      const patine = [0.48,1.32,0.82,1,0.87,1.33,0.48,0.6][j];
      for (let k=0;k<3;k++) c[k] *= patine*(0.98+0.065*Math.sin(i*9.3+j));
    } });
  }
}

function manche(d,i,graine) {
  const k=3*i, x=d.p[k], y=d.p[k+1], z=d.p[k+2];
  if(y>1.3) return;
  const axe=Math.sign(x)*0.176, a=Math.atan2(z-0.005,x-axe);
  const coude=bosse(y-1.11,0.076);
  const bas=fondu(1.025,0.93,y);
  const pli=Math.sin(a*3+graine+1.9*Math.sin(22*y))+0.55*Math.cos(a*5-17*y);
  const creux=Math.sin(87*y+Math.sin(2*a+graine));
  const ampleur=1+bas*(0.062*pli-0.085)+coude*(0.058*creux+0.033*pli);
  d.p[k]=axe+(x-axe)*ampleur;
  d.p[k+2]=0.005+(z-0.005)*ampleur;
  d.p[k+1]-=0.011*bas;
  for(let j=0;j<3;j++) d.couleurs[k+j]*=1+0.065*bas*pli+0.097*coude*creux;
}

function main(d,i) {
  const {p,no,couleurs:c}=d,k=3*i;
  const x=Math.abs(p[k]), y=p[k+1], z=-p[k+2];
  const dos=fondu(0,0.7,Math.sign(p[k])*no[k]);
  let articulation=0, tendon=0, ongle=0;
  for(let j=0;j<15;j++){
    const [a,b,h]=DOIGTS[j];
    const distance=(x-a)**2+(y-b)**2+(z-h)**2;
    articulation=Math.max(articulation,Math.exp(-distance/0.00023));
    if(j>=3 && j%3===0) {
      const u=fondu(b,0.858,y);
      tendon+=bosse(z-h*(1-0.47*u),0.004)*fondu(b-0.01,b+0.015,y)*(1-u);
    }
    if(j%3===2) {
      const [a0,b0,h0]=DOIGTS[j-1];
      const e=(x-a-0.68*(a-a0))**2+(y-b-0.68*(b-b0))**2+(z-h-0.68*(h-h0))**2;
      ongle=Math.max(ongle,fondu(0.00016,0.000055,e));
    }
  }
  p[k]+=Math.sign(p[k])*dos*0.00135*tendon;
  const rougi=dos*articulation;
  for(let j=0;j<3;j++){
    const effet=0.94+0.07*tendon*dos-[0.028,0.16,0.14][j]*rougi;
    c[k+j]=c[k+j]*effet+dos*ongle*[0.052,0.038,0.032][j];
  }
}


export function habillerCorps(d,index,n,t,graine) {
  const {p,matieres:m,couture}=d;
  for(let i=0;i<n;i++){
    const k=3*i,x=p[k],y=p[k+1],z=p[k+2],piece=couture[k];
    if(piece===2 && !t.mannequin) manche(d,i,graine);
    if(t.coiffe?.type==='turban' && piece===7) {
      p[k+2]-=0.0105*fondu(-0.027,-0.096,z)*fondu(1.759,1.694,y);
    }
    if(t.coiffe?.type==='voile' && (piece===7||piece===8)) {
      p[k+2]+=0.006*bosse(y-1.534,0.041)*fondu(-0.01,-0.08,z);
    }
    if(graine===1332 && piece>0 && piece<7)
      p[k+1]+=0.012*bosse(y-1.47,0.05)*fondu(0.17,0.08,Math.hypot(x,z));
    if(m[i]===16 && y>0.61 && y<1.02 && Math.abs(x)>0.09) main(d,i);
    d.repos.set(p.subarray(k,k+3),4*i);
  }
  ombrer(d,index,n);
}
