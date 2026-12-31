// node mannequins.mjs <dossier data de MakeHuman>
// Avant la découpe des parties cachées de fabriquer_gens.mjs. Même repère, mêmes poids.
// Ces patrons CC0 ne sont jamais chargés par un passant.
import { readFileSync, mkdirSync, existsSync, copyFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { charger, incarner, normales } from './chair.mjs';
import { HEROS, GENS } from './gens.mjs';
import { reposDe, OS } from './squelette.mjs';
import { versJeu } from './maths.mjs';

const local=nom=>new URL('sortie/'+nom,import.meta.url);
export const profils={...GENS,heros:HEROS};
export const noms=Object.entries(GENS).flatMap(([nom,g])=>g.tenues.flatMap(t=>
  Array.from({length:4},(_,j)=>nom+'_'+t.nom+'_'+j))).concat('heros');
const registre=local('temoins/budgets.json');
const mesures=existsSync(registre)?JSON.parse(readFileSync(registre)):{};
export function budget(nom,fin=false){
  const cle=(fin?'fin_':'three_')+nom;
  if(mesures[cle]?.length===(fin?6:nom==='heros'?1:3))return mesures[cle];
  const b=readFileSync(local('temoins/'+(fin?'fin_':'three_')+nom+'.bin'));
  const fiche=JSON.parse(b.subarray(4,b.readUInt32LE(0)+4));
  return ['index','lod0','lod1','lod2','lod3','lod4'].filter(k=>fiche.donnees[k]).map(k=>fiche.donnees[k][1]/12);
}
const cache=new Map();
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv[2])process.env.MH_DATA=process.argv[2];
  mkdirSync(local('temoins/'),{recursive:true});
  for(const nom of noms)for(const type of ['fin','three']){
    const fichier=type+'_'+nom+'.bin';
    if(existsSync(local(fichier))&&!existsSync(local('temoins/'+fichier)))copyFileSync(local(fichier),local('temoins/'+fichier));
  }
  for(const nom of Object.keys(profils))mannequin(nom);
}
function mesurer(nom){
  if(!process.env.MH_DATA)throw Error('Indiquer MH_DATA');
  const c=charger(process.env.MH_DATA);
  const h = incarner(profils[nom].m), table = new Map(c.corps.map((i,j)=>[i,j]));
  const n = table.size, p = new Float32Array(3*n), os = new Int32Array(4*n), w = new Float32Array(4*n);
  for(const [i,j] of table) {
    p.set(versJeu(h.P.subarray(3*i,3*i+3)),3*j);
    c.poids[i].forEach(([b,v],k)=>{os[4*j+k]=b;w[4*j+k]=v});
  }
  const f = c.tris.map(t=>t.map(i=>table.get(i)));

  const repos=Float32Array.from(reposDe(h).flatMap(versJeu));
  const index=Int32Array.from(f.flatMap(([i,j,k])=>[i,k,j]));
  const no=Float32Array.from(normales(p,f));
  const osJeu=os,poids=w;
  const membre = new Float32Array(n);
  for(let i=0;i<4*n;i++) if(/^(bras|avantBras|radius|main|pouce|index|majeur|annulaire|auriculaire)/.test(OS[osJeu[i]][0]))
    membre[i>>2]+=poids[i];

  return {n,p,no,osJeu,poids,index,membre,repos,nom};
}
export function mannequin(nom){
  if(!cache.has(nom))cache.set(nom,mesurer(nom));
  return cache.get(nom);
}
// Coupe des triangles, sans dépendre de la densité des sommets ni d'une ellipse.
export function section(h,y,cote=0) {
  const {p,index,membre}=h, points=[];
  for(let j=0;j<index.length;j+=3){
    for(let k=0;k<3;k++){
      const a=index[j+k], b=index[j+(k+1)%3];
      if(p[3*a+1]>y || p[3*b+1]<=y) continue;
      const t=(y-p[3*a+1])/(p[3*b+1]-p[3*a+1]);
      const x=p[3*a]*(1-t)+p[3*b]*t, z=p[3*a+2]*(1-t)+p[3*b+2]*t;
      const bras=membre[a]*(1-t)+membre[b]*t;
      if(cote ? x*cote>0 && bras>.5 : bras<=.5) points.push({x,z,a,b,t});
    }
  }
  const milieu = k=>{
    const v=points.map(p=>p[k]);return (Math.min(...v)+Math.max(...v))/2;
  };
  const x=cote?milieu('x'):0,z=milieu('z');
  for(const p of points)p.angle=Math.atan2(p.z-z,p.x-x);
  points.sort((a,b)=>a.angle-b.angle);
  return {x,z,points};
}

// Intersection d'une demi-droite avec l'enveloppe mesurée.
export function rayon(s,dx,dz) {
  let r=0;
  for(let i=0;i<s.points.length;i++){
    const a=s.points[i], b=s.points[(i+1)%s.points.length];
    const u=b.x-a.x,v=b.z-a.z,det=dx*v-dz*u;
    if(Math.abs(det)<1e-10)continue;
    const t=((a.x-s.x)*dz-(a.z-s.z)*dx)/det;
    if(t>=-1e-6&&t<=1.000001)r=Math.max(r,((a.x-s.x)*v-(a.z-s.z)*u)/det);
  }
  return r;
}
