// Photographies binaires sans occultation. Même focale, même pose et mêmes
// triangles que dans les deux index chargés. On regarde légèrement de biais
// pour inclure le retour de la pierre et le nez des marches.
import fs from 'node:fs'
import path from 'node:path'
import {deflateSync} from 'node:zlib'
const fichier=process.argv[2], dossier=path.dirname(fichier)
const {poses,modeles}=JSON.parse(fs.readFileSync(fichier,'utf8'))
const N=224, angles=[4,8,15,25,40], f=305
const grille=Buffer.alloc(N*5*N*3*3)
const brutes=Buffer.alloc(N*N), vues=Buffer.alloc(N*N), fond=Buffer.alloc(N*N)
const hauteurs=new Float32Array(Math.max(...modeles.flatMap(m=>[m.sommets.length,m.visibles.length]),...poses.map(o=>o.loin?.length||0)))
let nombres=0, erreurs=0, pire=0, manque=0
const bilan=['famille;position;distance_m;pixels_sans_allégement;pixels_jeu;absents_intérieurs;écart_maximal']
const comptes={}
const tirages={}
function projeter(sommets,indices,ech,d,sy,masque,bassin) {
  const horizontal=bassin ? 0 : .18, avant=Math.sqrt(1-horizontal**2), inclinaison=bassin ? .50 : .06
  const ca=Math.sqrt(1-inclinaison**2)
  const e=hauteurs
  for(let i=0;i<sommets.length;i+=3) {
    const x=sommets[i]*ech[0], y=sommets[i+1]*ech[1]-sy, z=sommets[i+2]*ech[2]
    const profondeur=x*horizontal+z*avant
    const facteur=(bassin?82:f)/(d-profondeur*ca-y*inclinaison)
    e[i]=N/2+(x*avant-z*horizontal)*facteur
    e[i+1]=N/2-(y*ca-profondeur*inclinaison)*facteur
  }
  for(let i=0;i<(indices?indices.length:sommets.length/3);i+=3){
    const a=indices?indices[i]*3:i*3,b=indices?indices[i+1]*3:a+3,c=indices?indices[i+2]*3:a+6
    const ax=e[a],ay=e[a+1],bx=e[b],by=e[b+1],cx=e[c],cy=e[c+1]
    const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay
    const det=dx*ey-dy*ex
    if(Math.abs(det)<.00001)continue
    const premier=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),dernier=Math.min(N-1,Math.floor(Math.max(ay,by,cy)-.5))
    const gauche=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),droite=Math.min(N-1,Math.floor(Math.max(ax,bx,cx)-.5))
    for(let y=premier;y<=dernier;y++){
      let u=((gauche+.5-ax)*ey-(y+.5-ay)*ex),v=(dx*(y+.5-ay)-dy*(gauche+.5-ax))
      for(let x=gauche;x<=droite;x++,u+=ey,v-=dy){
        if(det>0?u>=0&&v>=0&&u+v<=det:u<=0&&v<=0&&u+v>=det)masque[y*N+x]=1
      }
    }
  }
}
function comparer(o,d){
  const m=modeles[o.forme],bassin=o.genre==='fontaine'
  let bas=Infinity,haut=-Infinity
  for(let i=1;i<m.sommets.length;i+=3){bas=Math.min(bas,m.sommets[i]);haut=Math.max(haut,m.sommets[i])}
  const sy=(haut+bas)*.5*o.taille[1]
  brutes.fill(0);vues.fill(0)
  projeter(m.sommets,m.brut,o.taille,d,sy,brutes,bassin)
  // Résolution interne et seuil géométrique de Belle. Les ouvrages
  // protégés ne doivent plus dépendre d’un index intermédiaire destructif.
  let index=m.fin
  for(const [erreur,triangles] of m.variantes)if(erreur*935*.67<=d*1.8)index=triangles
  // Le regard vise le milieu de la pièce. Comme dans les deux nuanceurs,
  // c’est la distance au pied de la porte qui pilote aussi son arc.
  const distance=Math.hypot(d*Math.sqrt(1-.06**2),d*.06+sy+o.pivot)
  const relais=Math.min(18,o.h*30)
  const u=bassin ? 0 : Math.max(0,Math.min(1,(distance/relais-.80)/.20))
  const part=u*u*(3-2*u)
  if(part<1)projeter(m.visibles,index,o.taille,d,sy,vues,bassin)
  if(part>0&&o.loin){
    fond.fill(0)
    projeter(o.loin,null,o.taille,d,sy,fond,false)
    if(part===1)vues.set(fond)
    else for(let i=0;i<vues.length;i++){
      const seuil=(52.9829189*((i%N*.06711056+Math.floor(i/N)*.00583715)%1))%1
      if(seuil<part)vues[i]=fond[i]
    }
  }
  let a=0,b=0,absents=0,suite=0,large=0
  for(let i=0;i<vues.length;i++){
    a+=brutes[i];b+=vues[i]
    // Un pixel de tolérance aux arêtes. Un vide au milieu du montant
    // compte même si le seuil et l'arc ont gardé la boîte intacte.
    if(brutes[i]&&!vues[i]&&!vues[i-1]&&!vues[i+1]&&!vues[i-N]&&!vues[i+N]){
      absents++;suite++;large=Math.max(large,suite)
    }else suite=0
  }
  const ecart=absents/Math.max(a,1)
  const defaut=!a||!b||ecart>.02||large>2
  if(defaut)erreurs++
  nombres++
  if(ecart>pire)pire=ecart
  manque=Math.max(manque,large)
  bilan.push([o.genre,o.origine,d,a,b,absents,large].join(';'))
  const cle=o.genre+d
  if(!tirages[cle]||tirages[cle].note<ecart){
    tirages[cle]={note:ecart}
    const y0=['porte','arc','fontaine'].indexOf(o.genre)*N,x0=angles.indexOf(d)*N*3
    for(let i=0;i<vues.length;i++){
      const p=(y0+Math.floor(i/N))*N*15+x0+i%N
      grille[p]=brutes[i]*255
      grille[p+N]=vues[i]*255
      grille[p+2*N]=(vues[i]^brutes[i])*255
    }
  }
}
for(const o of poses){
  comptes[o.genre]=(comptes[o.genre]||0)+1
  for(const d of angles)comparer(o,d)
}
function mot(n){const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b}
function bloc(type,donnees){
  const t=Buffer.concat([Buffer.from(type),donnees])
  let c=-1
  for(const n of t){ c^=n;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0) }
  return Buffer.concat([mot(donnees.length),t,mot(~c)])
}
const lignes=[]
for(let i=0;i<grille.length;i+=N*15)lignes.push(Buffer.from([0]),grille.subarray(i,i+N*15))
fs.writeFileSync(path.join(dossier,'ouvrages.png'),Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
  bloc('IHDR',Buffer.concat([mot(N*15),mot(N*3),Buffer.from([8,0,0,0,0])])),
  bloc('IDAT',deflateSync(Buffer.concat(lignes))),bloc('IEND',Buffer.alloc(0))]))
fs.writeFileSync(path.join(dossier,'ouvrages.csv'),bilan.join('\n')+'\n')
if(!comptes.porte||!comptes.arc||!comptes.fontaine)erreurs++
console.log('VERDICT images',erreurs?'ECHEC':'OK',comptes,nombres,'vues',erreurs,'erreurs, pire manque',pire,'largeur',manque)
process.exitCode=Number(erreurs>0)
