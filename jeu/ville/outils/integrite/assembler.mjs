import {embrasures} from './embrasures.mjs';
import {decouper} from './dessin.mjs';
import {paliers} from './paliers.mjs';
import {accorder,etageres} from './comptoirs.mjs';
import {raccorder} from './raccords.mjs';
import {supports} from './supports.mjs';
import fs from 'node:fs';
import {suspendre} from './suspensions.mjs';
import {volees} from './volees.mjs';
import {jointoyer,coupe} from './joints.mjs';
const dossier='jeu/ville/.banc/', fichier=process.argv[2]??'.moteur/export/tunis';
const source=JSON.parse(fs.readFileSync(fichier+'.json')), octets=fs.readFileSync(fichier+'.bin');
const S=source.solides, sol=source.sol, vols=volees(S);
const sortie={source:fichier,nombre:S.length,solides:S,degres:{},changements:{},poses:{}};
const lire=([a,b])=>new Float32Array(octets.buffer,octets.byteOffset+a,b/4);
accorder(source,lire);
Object.assign(sortie,suspendre(source,lire));
const quartiers=[];
source.morceaux.forEach((m,k)=>{
  if(m.genre!=='bati'||!m.pres||!m.murs)return;
  const plans=[];
  for(const [nom,f,j] of [['pres',m.pres,0],['moyen',m.objets,0],['moyen',m.murs,1],['loin',m.murs,0]]) {
    if(!f||nom==='moyen'&&!m.objets)continue;
    const chemin='Quartiers/'+nom+'_'+(k+1), p=lire(f.pos), couleur=lire(f.cou);
    const fiche=()=>((sortie.changements[chemin]??={})[j]??={n:f.n,modifs:[],blocs:[]});
    plans.push({nom,p,fiche,couleur,j,I:new Int32Array(octets.buffer,octets.byteOffset+f.ind[0],3*f.tri)});
  }
  quartiers.push({x:m.x,z:m.z,plans});
});
function modifier(x,y,z,rayon,filtre,tous=false) {
  let compte=0;
  for(const m of quartiers){
    if(Math.hypot(m.x-x,m.z-z)>rayon+23) continue;
    for(const f of m.plans){
      if(!tous && (f.nom==='loin'||f.j)) continue;
      const p=f.p, candidats=new Map();
      for(let i=0;i<p.length;i+=3){
        const dx=m.x+p[i]-x,dz=m.z+p[i+2]-z;
        if(Math.abs(dx)>rayon||Math.abs(dz)>rayon)continue;
        const dy=p[i+1]+sol-y, q=filtre(dx,dy,dz);
        if(!q) continue;
        candidats.set(i/3,[x+q[0]-m.x,y+q[1]-sol,z+q[2]-m.z,q[3]??0]);
      }
      if(!candidats.size)continue;
      const fiche=f.fiche();
      if(!tous){
        for(const [id,q] of candidats)fiche.modifs.push(id,...q);
        compte+=candidats.size;
        continue;
      }
      // Le coin inférieur du premier nez coïncide parfois avec un coin
      // du patio. Ne déplacer que les triangles complets de la volée.
      const indices=new Map(),fixes=new Set(),I=f.I;
      for(let k=0;k<I.length;k+=3){
        if(!candidats.has(I[k])&&!candidats.has(I[k+1])&&!candidats.has(I[k+2]))continue;
        if(!candidats.has(I[k])||!candidats.has(I[k+1])||!candidats.has(I[k+2])){
          fixes.add(I[k]);fixes.add(I[k+1]);fixes.add(I[k+2]);continue;
        }
        for(let l=k;l<k+3;l++){
          if(!indices.has(I[l]))indices.set(I[l],[]);
          indices.get(I[l]).push(l);
        }
      }
      for(const [id,liste] of indices){
        let cible=id;
        if(fixes.has(id)){
          cible=fiche.n+(fiche.copies??=[]).length;
          fiche.copies.push(id);
          for(const k of liste)(fiche.indices??=[]).push(k,cible);
        }
        fiche.modifs.push(cible,...candidats.get(id));
        compte++;
      }
    }
  }
  return compte;
}
// Le matériau est celui du mur le plus proche dans le lot hôte.
function bloc(b,fer=false) {
  const [x,y,z]=b;
  let m,d=Infinity;
  for(const q of quartiers){
    const dist=(q.x-x)**2+(q.z-z)**2;
    if(dist<d){m=q;d=dist;}
  }
  for(const f of m.plans){
    if(fer?f.nom!=='pres':(f.nom==='moyen'&&!f.j))continue;
    const p=f.p;
    let k=0,D=Infinity;
    for(let i=0;i<p.length;i+=3){
      if(!fer&&f.couleur[4*i/3+3]<.5)continue;
      const a=(p[i]+m.x-x)**2+(p[i+2]+m.z-z)**2+(p[i+1]+sol-y)**2;
      if(a<D){D=a;k=i/3;}
    }
    f.fiche().blocs.push(x-m.x,y-sol,z-m.z,...b.slice(3,7),k);
  }
  if(!fer)S.push(b);
}
// Les deux murs d'une baie et leur linteau donnent le nu et la largeur.
// Rechercher les ais hauts dans le prolongement de chaque tableau.
const vantaux=[];
for(let i=2;i<S.length;i++){
  const [x,y,z,l,h,p,a]=S[i],g=S[i-2],d=S[i-1];
  if(y-sol<1.6||l>4||l<1||p>1.5||g[6]!==a||d[6]!==a||Math.abs(g[5]-p)>.01||Math.abs(d[5]-p)>.01)continue;
  const c=Math.cos(a),s=Math.sin(a);
  if(Math.abs((d[0]-g[0])*c-(d[2]-g[2])*s-(g[3]+d[3])/2-l)>.01)continue;
  for(const sens of [-1,1]) for(const face of [-1,1]){
    const m=quartiers.find(m=>m.plans[0].p.some((q,k,P)=>k%3===0&&Math.abs(q+m.x-x)<l&&Math.abs(P[k+2]+m.z-z)<2&&P[k+1]>y-sol-.3&&P[k+1]<y-sol-.05));
    if(!m)continue;
    const test=(X,Y,Z)=>{
      const u=sens*(X*c-Z*s),v=face*(X*s+Z*c)-p/2;
      return u>l/2-.16&&u<l/2&&v>0&&v<l*.58&&Y>-.01&&Y<y-sol-.05;
    };
    const t=m.plans[0].p, hauts=[];
    for(let j=0;j<t.length;j+=3){
      const X=t[j]+m.x-x,Y=t[j+1],Z=t[j+2]+m.z-z;
      if(Y>y-sol-.3&&test(X,Y,Z))hauts.push(face*(X*s+Z*c)-p/2);
    }
    if(hauts.length<10)continue;
    const min=Math.min(...hauts),longueur=Math.max(...hauts)-min+.008;
    if(longueur<l*.36||longueur>l*.55)continue;
    const du=sens*.045,dv=-face*(min+.05);
    const n=modifier(x,sol,z,l,(X,Y,Z)=>test(X,Y,Z)?[X+c*du+s*dv,Y,Z-s*du+c*dv]:null);
    const xx=sens*(l/2-.025),zz=face*(p/2+longueur/2-.05);
    S.push([x+c*xx+s*zz,sol+.02,z-s*xx+c*zz,.09,y-sol-.15,longueur,a]);
    vantaux.push([x,z,sens,face,longueur,n]);
  }
}
// Une baie surélevée s'ouvre sur le palier. Rabattre les panneaux et
// leur ferrure dans la profondeur du tableau, hors de la ligne des nez.
for(const w of vols){
  const seuil=S[w.i-1],linteau=S[w.i-2];
  if(!linteau||Math.abs(seuil[4]-w.h)>.01||Math.abs(seuil[3]-linteau[3])>.01||
    Math.hypot(linteau[0]-seuil[0],linteau[2]-seuil[2])>.01)continue;
  const [x,y,z,l,h,p]=seuil,{u,v}=w;
  const solY=y+h-sol;
  for(const cote of [-1,1]){
    let pose;
    for(const m of quartiers){
      if(Math.hypot(m.x-x,m.z-z)>22)continue;
      for(const f of m.plans){
        if(f.j||f.nom==='loin')continue;
        const groupes=[];
        for(const g of decouper({P:f.p,I:f.I})){
          let bas=Infinity,haut=-Infinity,a=Infinity,b=-Infinity,r=Infinity,t=-Infinity;
          for(const j of g.ids){
            const dx=m.x+f.p[j]-x,dz=m.z+f.p[j+2]-z,Y=f.p[j+1];
            const lat=cote*(dx*v-dz*u),prof=-dx*u-dz*v;
            if(Y<solY+.003||Y>linteau[1]-sol||lat<l*.43||lat>l*.51||prof<0||prof>l*.75){bas=-Infinity;break;}
            bas=Math.min(bas,Y);haut=Math.max(haut,Y);
            a=Math.min(a,lat);b=Math.max(b,lat);r=Math.min(r,prof);t=Math.max(t,prof);
          }
          if(!isFinite(bas))continue;
          groupes.push(g);
          if(haut-bas>1.6&&t-r>l*.35&&t-r<l*.55)pose={a,b,r,t,haut,bas};
        }
        if(!pose||!groupes.length)continue;
        const {a,b,r,t}=pose;
        const devers=cote*(l/2+.012-b),retrait=r+p/2-.012;
        for(const g of groupes)for(const j of g.ids)
          f.fiche().modifs.push(j/3,f.p[j]+u*retrait+v*devers,f.p[j+1],f.p[j+2]+v*retrait-u*devers,0);
      }
    }
    if(!pose)continue;
    const {a,b,r,t,haut,bas}=pose;
    const q=cote*(l/2+.012-(b-a)/2),d=p/2-.012-(t-r)/2;
    S.push([x+u*d+v*q,sol+bas,z+v*d-u*q,b-a,haut-bas,t-r,Math.atan2(u,v)]);
    vantaux.push([x,z,cote,t-r]);
  }
}
console.log('Vantaux',vantaux);
// Essayer les deux sens de chaque rive et plusieurs reculs. Les emprises
// des voisins se chevauchent parfois jusque dans la cour.
function choisir(w,largeur,profondeur,H) {
  const {a,i,l,n,y}=w, maison=S[i-5], r=l/2+.03;
  const voisins=S.filter(([x,Y,z,L,h,P],k)=>(k<i-5||k>=i+n)&&
    Y+h>y+.05&&Y<y+H+1.76&&Math.hypot(x-maison[0],z-maison[2])<Math.hypot(L,P)/2+7);
  let meilleur, cout=Infinity;
  for(const cote of [0,2,1,3]){
    const angle=a+cote*Math.PI/2, u=-Math.sin(angle),v=-Math.cos(angle);
    const L=cote%2?profondeur:largeur,P=cote%2?largeur:profondeur;
    for(const bord of [-1,1])for(const avance of [0,.45,.95,1.45])for(const recul of [1.05,1.6,2.1,P-2.36]){
      if(recul<.96||P-recul<2.1||avance+r>L/2)continue;
      const t=bord*(L/2-r-avance);
      const x=maison[0]-v*t+u*(recul-P/2),z=maison[2]+u*t+v*(recul-P/2),g=(P-recul+.012)/n;
      let note=avance+Math.abs(recul-1.05)+cote*.01;
      // Dans la descente, une autre rive à portée de bras à la dernière
      // marche déclenche l'escalade. Préférer un palier où l'on peut freiner.
      for(const [X,Y,Z,l,b,p,A] of voisins){
        if(Y+b<y+.5||Y+b>y+2.35||Y>y+1.4)continue;
        const dx=x-u*1.1-X,dz=z-v*1.1-Z,c=Math.cos(A),s=Math.sin(A);
        if(Math.abs(dx*c-dz*s)<l/2+.12&&Math.abs(dx*s+dz*c)<p/2+.12)note+=2;
      }
      for(let d=-.57;d<P-recul+.6;d+=.12){
        const h=y+Math.min(H,Math.max(0,Math.ceil(d/g)*(H-.3)/n));
        for(const [X,Y,Z,l,b,p,A] of voisins){
          if(Y+b<=h+.04||Y>=h+1.76)continue;
          const dx=x+d*u-X,dz=z+d*v-Z,c=Math.cos(A),s=Math.sin(A);
          if(Math.max(0,Math.abs(dx*c-dz*s)-l/2)**2+Math.max(0,Math.abs(dx*s+dz*c)-p/2)**2<.34**2)note+=100;
        }
        if(note>=cout)break;
      }
      if(note<cout){cout=note;meilleur={x,z,u,v,g,a:angle};}
      if(!note)return meilleur;
    }
  }
  return meilleur;
}
// Mesurer les deux bords du patio dans le repère de la volée.
jointoyer(S,sol,bloc,vols);
const ancrer=paliers(S,sol,source.cylindres),priorites=[];
let patios=0;
for(const w of vols){
  const {x,y,z,u,v,n,g,h,l,i,a}=w;
  if(g>.9) continue; // chaussée continue
  for(let k=i;k<i+n;k++) sortie.degres[k]=1;
  const fond=S[i-4], flanc=S[i-3];
  if(!fond||Math.abs(fond[1]-y)>.005||fond[4]<=h||Math.abs(flanc[4]-fond[4])>.01||fond[6]!==a)continue;
  const profondeur=flanc[5];
  const c=Math.sin(a),s=Math.cos(a);
  const X=fond[0]+c*(fond[5]/2+profondeur)-s*(flanc[3] ? S[i-5][3]/2-flanc[3]-l/2 : 0);
  const Z=fond[2]+s*(fond[5]/2+profondeur)+c*(S[i-5][3]/2-flanc[3]-l/2);
  if(Math.hypot(x-X,z-Z)>.025)continue;
  // Recaler les joues et les nez dans les trois niveaux sans toucher aux dalles.
  const candidat=choisir(w,S[i-5][3]-2*flanc[3],profondeur,fond[4]);
  const place=ancrer(w,candidat,true);
  priorites.push({w,candidat,place});
}
for(const entree of priorites.sort((a,b)=>Number(!a.place)-Number(!b.place))){
  const {w,candidat}=entree,{x,y,z,n,g,h,l,i,a}=w,c=Math.sin(a),s=Math.cos(a);
  const place=entree.place??ancrer(w,candidat,false);
  const nouveau=place.g;
  const flanc=S[i-3],profondeur=flanc[5];
  const rive=(place.x-S[i-5][0])*(-place.v)+(place.z-S[i-5][2])*place.u;
  const largeur=Math.abs(Math.cos(place.a-a))>.5?S[i-5][3]-2*flanc[3]:profondeur;
  const joint=largeur/2-Math.abs(rive)-l/2;
  const nb=modifier(x,y,z,g*n+1,(dx,dy,dz)=>{
    const t=-c*dx-s*dz,q=s*dx-c*dz;
    if(Math.abs(Math.abs(q)-l/2)>.009||dy<-.002||dy>h+.004||t<-.01||t>n*g+.01)return;
    const cote=Math.round(t/g)*g;
    if(Math.min(Math.abs(t-cote),Math.abs(t-cote-.045))>.01)return;
    const r=nouveau*cote/g+(t-cote);
    // Fermer la joue sur la rive sans changer le profil du nez.
    const bord=q+(q*rive>0 && joint>=0 && joint<.035 ? Math.sign(q)*(joint+.006) : 0);
    return [place.x-x-place.v*bord+place.u*r,place.y-y+dy*place.hauteur/h,place.z-z+place.u*bord+place.v*r,place.a-a];
  },true);
  if(nb<100)throw Error('Escalier sans dessin '+i+' '+nb);
  Object.assign(w,place,{approche:.55});
  for(let k=0;k<n;k++){
    const t=(k+.5)*nouveau;
    S[i+k]=[w.x+w.u*t,w.y,w.z+w.v*t,l,(k+1)*place.hauteur/n,nouveau,w.a];
  }
  patios++;
}
console.log('Patios',patios,'vers terrasse',vols.filter(w=>w.terrasse).length);
// Retrouver les extrémités de la ferrure dans le repère de la cage.
// Une lampe suspendue au plafond n'a pas de bras vers la façade.
const attaches=supports(quartiers,sol,modifier);
let potences=0;
for(const serie of source.series){
  if(serie.loin||!serie.nom.startsWith('lanterne|'))continue;
  for(const lot of serie.lots){
    const t=lire(lot.places);
    for(let j=0;j<t.length;j+=20){
      const x=t[j+3]+lot.x,y=t[j+7]+sol,z=t[j+11]+lot.z;
      const e=Math.hypot(t[j+2],t[j+10]),u=-t[j+2]/e,v=-t[j+10]/e;
      if(Math.abs(e-1)>.01){
        const barre=attaches.suspendre(x,y,z);
        if(barre)bloc(barre,true);
        continue;
      }
      let mur=Infinity;
      for(const b of S){
        if(b[1]>y+.45||b[1]+b[4]<y+.55||Math.abs(x-b[0])+Math.abs(z-b[2])>b[3]+b[5]+2)continue;
        const d=coupe(b,x,z,u,v);
        if(d>.15&&d<mur)mur=d;
      }
      // Les lanternes à bras nul sont sous une voûte. Allonger seulement
      // le bout libre du fer jusqu'à la sous-face de la dalle porteuse.
      let plafond=Infinity;
      for(const b of S){
        if(b[1]<y+.58||b[1]>y+1.4||coupe(b,x,z,0,0)>0)continue;
        plafond=Math.min(plafond,b[1]-y);
      }
      if(isFinite(plafond)){
        let gorge=0;
        modifier(x,y,z,.06,(dx,dy,dz)=>{
          if(Math.hypot(dx,dz)<.04&&Math.abs(dy-.56)<.012)gorge++;
        });
        if(gorge>=4){
          modifier(x,y,z,.06,(dx,dy,dz)=>{
            if(Math.hypot(dx,dz)<.04&&Math.abs(dy-.56)<.012)return [dx,plafond+.018,dz];
          });
          continue;
        }
      }
      const face=Math.abs(attaches.mur(x,y+.50,z,u,0,v,1.3));
      if(face>.15&&face<1.3)mur=face;
      if(mur>1.3)continue;
      let longueur=0;
      const extremite=(dx,dy,dz)=>{
        const d=dx*u+dz*v;
        return d>.15&&d<1.3&&Math.abs(dy-.5)<.027&&Math.abs(dx*v-dz*u)<.031?d:0;
      };
      modifier(x,y,z,1.3,(dx,dy,dz)=>{longueur=Math.max(longueur,extremite(dx,dy,dz));});
      if(!longueur||Math.abs(longueur-mur)>.52)continue;
      const n=modifier(x,y,z,1.3,(dx,dy,dz)=>{
        const d=extremite(dx,dy,dz);
        if(!d||longueur-d>.022)return;
        return [dx+u*(mur+.036-longueur),dy,dz+v*(mur+.036-longueur)];
      });
      if(n)potences++;
    }
  }
}
console.log('Potences',potences);
let place=source.decors.length, auvents=0;
for(const lot of source.poses){
  place++;
  const nom=source.formes[lot.f].nom;
  if(nom==='lanternes_t'){
    const t=lire(lot.places);
    for(let j=0;j<t.length;j+=16){
      const x=t[j+3]+lot.x,z=t[j+11]+lot.z,y=t[j+7]+sol+3.6;
      const l=Math.hypot(t[j],t[j+8]),u=t[j]/l,v=t[j+8]/l;
      const murs=[Infinity,Infinity];
      for(const b of S){
        if(b[1]>y||b[1]+b[4]<y||Math.hypot(x-b[0],z-b[2])>b[3]+b[5]+6)continue;
        for(const k of [0,1]){
          const d=coupe(b,x,z,(2*k-1)*u,(2*k-1)*v);
          if(d>.5&&d<murs[k])murs[k]=d;
        }
      }
      const [a,b]=murs;
      if(Math.abs(a-l*1.65)>.8||Math.abs(b-l*1.65)>.8)continue;
      const L=(a+b+.10)/3.3;
      (sortie.poses['Decors/p'+place]??=[]).push(j,L*u,t[j+1],t[j+2],t[j+3]+(b-a)*u/2,
        t[j+4],t[j+5],t[j+6],t[j+7],L*v,t[j+9],t[j+10],t[j+11]+(b-a)*v/2);
    }
    continue;
  }
  if(!nom.startsWith('appentis'))continue;
  const t=lire(lot.places);
  for(let j=0;j<t.length;j+=16){
    const x=t[j+3]+lot.x,z=t[j+11]+lot.z,y=t[j+7]+sol,nx=t[j+2],nz=t[j+10];
    let best=1.18, ancre;
    for(const [X,Y,Z,L,H,P,A] of S){
      if(Y>y+1.6||Y+H<y+2.6||Math.abs(X-x)+Math.abs(Z-z)>L+P+2)continue;
      for(let k=0;k<4;k++){
        const a=A+k*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
        if(nx*s+nz*c<.85*Math.hypot(nx,nz))continue;
        const d=(x-X)*s+(z-Z)*c-(k%2?L:P)/2;
        const borne=(k%2?P:L)/2-(nom==='appentis_a'?1.09:.98);
        if(borne<0)continue;
        const lat=(x-X)*c-(z-Z)*s;
        const decalage=Math.max(-borne,Math.min(borne,lat))-lat;
        const depasse=Math.abs(decalage);
        if(Math.abs(d)+depasse>=best)continue;
        best=Math.abs(d)+depasse;
        const largeur=Math.hypot(t[j],t[j+8]),p=Math.hypot(nx,nz);
        ancre=[c*largeur,0,s*p,t[j+3]-s*(d+.079)+decalage*c,0,t[j+5],0,t[j+7],-s*largeur,0,c*p,t[j+11]-c*(d+.079)-decalage*s];
      }
    }
    if(!ancre)ancre=Array.from(t.slice(j,j+12));
    const fixation=attaches.ancrer(ancre,lot,nom);
    (sortie.poses['Decors/p'+place]??=[]).push(j,...fixation);
    auvents++;
  }
}
etageres(S,attaches.tablettes);
console.log('Appentis',auvents,'ajouts',S.length-sortie.nombre);
if(process.argv.includes('--raccorder')){
  const fiche=nom=>JSON.parse(fs.readFileSync(dossier+'base_'+nom+'.json'));
  S.push(...fiche('parois'));
  raccorder(fiche('vides'),fiche('grille'),fs.readFileSync(dossier+'base_retours.bin'),vols,bloc);
  if(process.argv.includes('--suite')){
    const suite=nom=>JSON.parse(fs.readFileSync(dossier+'suite_'+nom+'.json'));
    S.push(...suite('parois'));
    raccorder(suite('vides'),suite('grille'),fs.readFileSync(dossier+'suite_retours.bin'),vols,bloc);
    if(process.argv.includes('--finition')){
      const fin=nom=>JSON.parse(fs.readFileSync(dossier+'fins_'+nom+'.json'));
      raccorder(fin('vides'),fin('grille'),fs.readFileSync(dossier+'fins_retours.bin'),vols,bloc);
      // Relevé du personnage, puis vérification dans le jeu sur le nouveau relief.
      const recoins=JSON.parse(fs.readFileSync(new URL('../../lieux/recoins_tunis.json',import.meta.url)));
      for(const volume of recoins.volumes)bloc(volume);
    }
  }
}
embrasures(source,lire);
// Le relevé du moteur peut être en attente pendant la préparation.
const plan=dossier+'liaisons.json';
fs.writeFileSync(plan+'.tmp',JSON.stringify(sortie));
fs.renameSync(plan+'.tmp',plan);
fs.writeFileSync(dossier+'volees.json',JSON.stringify(vols));
