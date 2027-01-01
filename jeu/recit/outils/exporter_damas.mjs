// Node 24, puis convertir_damas.gd. Aucun navigateur, aucune copie des recettes.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { creerHasard } from '../../../src/coeur/hasard.js';
const url = p => new URL(p,import.meta.url);
const ancien = p => url('../../../src/'+p+'.js').href;
const tente = p => ancien('monde/damas/'+p);
const lire = nom => readFileSync(new URL(nom),'utf8');
registerHooks({
  resolve(n,c,suite){
    if(n==='three')return {url:url('../../../vendor/three/three.module.js').href,shortCircuit:true};
    return suite(n,c);
  },
  load(n,c,suite){
    let source;
    if(n===ancien('coeur/matieres')){
      const s=lire(n);
      source=s.match(/const NOMS = .*?;/)[0]+s.match(/export const MATIERES = .*?;/)[0]+'export const creerMatiere=()=>null;';
    }else if(n===tente('mobilier')){
      // Le plateau avance jusqu'aux mains. Le roi clair en est détaché.
      source=lire(n).replace('function coussin(', 'export function coussin(')
        .replace('echiquier(M, r);','').replace('function echiquier(M, r)', 'export function echiquier(M, r, roi)')
        // Rapprocher les pieds tournés et les allonger jusqu'à l'estrade.
        .replace('y0, z + t * 0.27, [[0.02, 0]', 'y0 - 0.30, z + t * 0.22, [[0.02, 0]')
        .replace('[0.024, 0.36]], 14, NOIR', '[0.024, 0.36]].map(([r,h])=>[r,h*0.66/0.36]), 14, NOIR')
        .replace('M.poser(x, haut +','if(sorte==="roi" && clair){roi.matiere(m.ivoire).tour(0,0,0,forme,32,coul,{sub:4});return;} M.poser(x, haut +');
    }else if(n===tente('tapis'))source=lire(n)+'\nexport {dessiner};';
    else if(n===ancien('monde/decors/scans')){
      source=lire(n).split('await Promise.all')[0]+`
        import {readFileSync} from "node:fs";
        for(const f of FAMILLES){
          const a=readFileSync(new URL("../../../ressources/objets/"+f+".bin",import.meta.url));
          ouvrir(a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength));
        }`;
    }else if(n===ancien('monde/decors/matiere'))source='export const matiereDecor=null;';
    else if(n===ancien('monde/decors/pose'))source=lire(n).replace(/import .*traces\.js';/,'');
    else if(n===tente('campement'))source=lire(n).split('export const GENS')[0].replace(/^import .*personnages.*$/gm,'');
    else return suite(n,c);
    return {source,shortCircuit:true,format:'module'};
  }
});
const {Mailleur}=await import(tente('mailleur'));
const {structure}=await import(tente('tente'));
const {Tapis,dessiner}=await import(tente('tapis'));
const {mobilier,sol,echiquier,coussin}=await import(tente('mobilier'));
const {Fourrures}=await import(tente('fourrure'));
const {MATIERES}=await import(ancien('coeur/matieres'));
const {Etabli}=await import(ancien('monde/decors/etabli'));
const {garnir}=await import(ancien('monde/decors/pose'));
const {ENTASSEMENT,cloisons}=await import(tente('campement'));
const chambre=new Etabli({finesse:2,graine:77});
chambre.detail={n:.62,sub:1};
cloisons(chambre);
for(const bloc of ENTASSEMENT.slice(0,9)){
  if(/échiquier|armes|ordres|invité/.test(bloc.nom))continue;
  // Le chien et son os, comme les cuivres au premier plan, masquaient le tapis.
  const objets=bloc.objets.filter(([nom])=>!['chien','os','tas_cuivres','bassine'].includes(nom)
    && !(bloc.nom.startsWith('au pied') && nom==='aiguiere'));
  garnir(chambre,{...bloc,objets},undefined,1401);
}
const hasard=creerHasard(1401);
const objets=new Mailleur({n:.74,sub:2}), mur=new Mailleur({n:.62,sub:1}), tapis=new Tapis(), peau=new Fourrures();
const jeu=new Mailleur(),roi=new Mailleur();
mur.poser(0,0,2.6);
structure(mur,new Mailleur(),hasard);
mobilier(objets,peau,hasard);
objets.matiere(MATIERES.laine);
coussin(objets,0,.60,5.36,1.08,.078,.79,-.015,0x623429);
sol(tapis);
jeu.poser(0,.25,.75);
echiquier(jeu,hasard,roi);
if(roi.i.length===0 || !jeu.p.some((y,j)=>j%3===1 && y<.30))throw Error("Vérifier la séparation du roi et des pieds du plateau");
const sortie=url('../.essai/');
mkdirSync(sortie,{recursive:true});
const blocs=[], surfaces=new Map();
const entiers=a=>blocs.push(Buffer.from(new Uint32Array(a).buffer));
const reels=a=>blocs.push(Buffer.from(new Float32Array(a).buffer));
function ranger(m,groupe=0){
  const lots=new Map();
  for(let i=0;i<m.i.length;i+=3){
    const j=m.i[i], type=m.m[j];
    if(m===peau.M && (peau.k[2*j]<.52 || peau.k[2*j]>.57 || peau.k[2*j+1]<0))continue;
    if(!lots.has(type))lots.set(type,{indices:[],points:new Map()});
    const {indices,points}=lots.get(type);
    for(const n of [j,m.i[i+2],m.i[i+1]]){
      if(!points.has(n))points.set(n,points.size);
      indices.push(points.get(n));
    }
  }
  for(const [type,{indices,points}] of lots){
    const v=[...points.keys()], p=[],n=[],c=[],u=[];
    for(const j of v){
      for(let k=0;k<3;k++){
        p.push(m.p[j*3+k]);n.push(m.n[j*3+k]);
        const x=m.c[j*3+k];
        c.push(Math.min(1,x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055));
      }
      c.push(1);
      const uv=m===tapis.M?tapis.u2:m.u;
      u.push(uv[2*j],uv[2*j+1]);
    }
    const nom=type===MATIERES.tapis && m!==tapis.M?'laine':Object.keys(MATIERES).find(k=>MATIERES[k]===type);
    const cle=groupe+':'+nom;
    if(!surfaces.has(cle))surfaces.set(cle,{groupe,nom,p:[],n:[],c:[],u:[],i:[]});
    const surface=surfaces.get(cle),debut=surface.p.length/3;
    for(const j of indices)surface.i.push(j+debut);
    for(const [attribut,tableau] of Object.entries({p,n,c,u})){
      for(const x of tableau)surface[attribut].push(x);
    }
  }
}
ranger(chambre);ranger(mur);ranger(objets);ranger(tapis.M);ranger(peau.M);ranger(jeu,1);ranger(roi,2);
for(const {groupe,nom,p,n,c,u,i} of surfaces.values()){
  if(![p,n,c,u].every(t=>t.every(Number.isFinite)))throw Error("Sommet invalide dans "+nom);
  console.log(groupe,nom,i.length/3);
  const id=Buffer.from(nom);
  entiers([groupe,id.length]);blocs.push(id);entiers([p.length/3,i.length]);
  reels(p);reels(n);reels(c);reels(u);entiers(i);
}
writeFileSync(new URL('damas.bin',sortie),Buffer.concat(blocs));
writeFileSync(new URL('tapis.bin',sortie),dessiner().image.data);
