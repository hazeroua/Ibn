// Avant la fabrication, garder le relevé dessin.{json,bin} sous le nom depart.
// node jeu/ville/outils/integrite/cadres.mjs [fichier de lieu sans extension]
// Coût de la passe couleur hors occlusion. Toutes les instances d'un lot soumis
// comptent, même si le nuanceur en replie ensuite certaines à zéro.
import fs from 'node:fs';
import {Box3, Vector3, Matrix4, Frustum, PerspectiveCamera} from '../../../../vendor/three/three.core.js';
const racine='jeu/ville/.banc/';
const json=nom=>JSON.parse(fs.readFileSync(nom+'.json'));
const lieu=json(process.argv[2]??'jeu/ville/lieux/tunis');
const fin=json(racine+'dessin');
const seuils=new Map(fin.lots.map(l=>[l[0],l.slice(7)]));
const vues=lieu.vues.map(([but,recul,fov])=>{
  const camera=new PerspectiveCamera(fov,16/9,.03,4000);
  camera.position.fromArray(but).add(new Vector3(...recul));
  camera.lookAt(new Vector3(...but));
  camera.updateMatrixWorld();
  const champ=new Frustum().setFromProjectionMatrix(camera.projectionMatrix.multiply(camera.matrixWorldInverse));
  return {champ,oeil:camera.position,pixel:2*Math.tan(fov*Math.PI/360)/1080};
});

function compter(nom){
  const rapport=json(racine+nom),b=fs.readFileSync(racine+nom+'.bin');
  const valeurs=(o,n)=>new Float32Array(b.buffer,b.byteOffset+o,n);
  const matrice=m=>new Matrix4().set(...m,0,0,0,1);
  const sorties=vues.map(()=>[0,0]);
  const formes=new Map();
  let inconnus=0;
  for(const [id,de,faces,t,offset,pas,n,a,marge,avant,relais=[]] of rapport.lots){
    if(offset>=0&&!pas) continue;
    const [max=0,plus=0,moins=0]=a==null?(seuils.get(id)??[]):[a,marge,avant];
    if(a==null&&!seuils.has(id))inconnus++;
    const locale=new Box3(),boite=new Box3();
    for(const [,o,N,L] of faces){
      if(!formes.has(o))formes.set(o,new Box3().setFromArray(valeurs(o,3*N)));
      locale.union(formes.get(o));
    }
    const objet=matrice(t);
    if(offset<0)boite.copy(locale).applyMatrix4(objet);
    else for(let j=0;j<n;j++)
      boite.union(locale.clone().applyMatrix4(objet.clone().multiply(matrice(valeurs(offset+4*pas*j,12)))));
    const centre=boite.getCenter(new Vector3());
    for(const [i,{oeil,champ,pixel}] of vues.entries()){
      // Un enfant à portée nulle cesse d'être dessiné quand le parent
      // prend le relais. Les relevés anciens utilisaient une portée directe.
      if(relais.length && oeil.distanceTo(new Vector3(...relais))>relais[3]+relais[4])continue;
      const d=centre.distanceTo(oeil);
      if(d<de-moins||max>0&&d>max+plus||!champ.intersectsBox(boite))continue;
      const tolerance=Math.max(.1,boite.distanceToPoint(oeil))*pixel;
      let tri=0;
      for(const [,,N,L,niveaux=[]] of faces){
        let indices=L||N;
        for(const [erreur,nombre] of niveaux)if(erreur<tolerance)indices=Math.min(indices,nombre);
        tri+=indices/3;
      }
      sorties[i][0]+=n*tri;
      sorties[i][1]+=faces.length;
    }
  }
  if(inconnus)console.warn(inconnus,'lots sans portée commune');
  return sorties;
}
const a=compter(process.argv[3]??'depart'),b=compter('dessin');
function ligne([t,a],[u,b]){
  return {avant:t,apres:u,triangles_pct:+(100*(u/t-1)).toFixed(2),lots_avant:a,lots_apres:b,appels_pct:+(100*(b/a-1)).toFixed(2)};
}
const somme=v=>v.reduce(([p,q],[r,s])=>[p+r,q+s],[0,0]);
console.table(a.map((x,i)=>ligne(x,b[i])));
console.log(ligne(somme(a),somme(b)));
