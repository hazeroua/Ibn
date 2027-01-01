// Le contrôle doit fonctionner sur une copie propre, sans l'export de 290 Mo.
// Conserver les quantités et les matières attendues avant l'assemblage Godot.
import fs from 'node:fs';

const tissu=/^(?:lessive|robes_m|appentis_[ab]|linge_[ab]|toile_[ab]|teint_seche|peaux_t|cuirs_e)$/;
export function catalogue(prefixe) {
  const b=fs.readFileSync(prefixe+'.bin'),s=JSON.parse(fs.readFileSync(prefixe+'.json'));
  function modele({nom,genre,f}) {
    const m={nom,genre};
    if(!tissu.test(nom)||!f?.cou||!f.ind)return m;
    const fin=f.ind[0]+f.ind[1];
    let debut=-1,couche=-1;
    const bandes=[];
    for(let i=f.ind[0];i<=fin;i+=12){
      const k=(i-f.ind[0])/4;
      let valeur=-1;
      if(i<fin){
        const t=[i,i+4,i+8].map(j=>Math.round(255*b.readFloatLE(f.cou[0]+16*b.readUInt32LE(j)+12)));
        if([4,5,6,7,25].includes(t[0])&&t.every(v=>v===t[0]))valeur=t[0];
      }
      if(valeur!==couche){
        if(couche>=0)bandes.push([debut,k,couche]);
        debut=k;
        couche=valeur;
      }
    }
    if(bandes.length)m.etoffe=[f.n,f.tri,bandes];
    return m;
  }
  return {
    sol:s.sol,
    series:s.series.map(q=>[q.nom.split('|')[0],q.lots.map(l=>[l.x,l.z,l.n]),q.loin]),
    decors:s.decors.map(q=>[modele(q),q.pres,q.loin,q.x,q.y,q.z]),
    formes:s.formes.map(modele),
    poses:s.poses.map(q=>[q.f,q.pres,q.x,q.z,q.n,q.court??0]),
  };
}

export function charger(c) {
  const decors=c.decors.map(([m,pres,loin,x,y,z])=>({...m,pres,loin,x,y,z}));
  const poses=c.poses.map(([f,pres,x,z,n,court])=>({f,pres,x,z,n,court}));
  const series=c.series.map(([nom,blocs,loin])=>({nom,lots:blocs.map(([x,z,n])=>({x,z,n})),loin}));
  return {sol:c.sol,formes:c.formes,decors,poses,series};
}

// Les rangs sont ceux de la surface originale. En cas de redécoupage
// d'une surface, refuser la dérogation au lieu de changer de matière.
export function derogation(source,s,k) {
  if(s.matiere!=='decor'||!tissu.test(s.origine))return null;
  const numero=Number(s.nom.slice(8))-1;
  const f=s.nom[7]==='p'?source.formes[source.poses[numero-source.decors.length]?.f]:source.decors[numero];
  if(!f?.etoffe||f.nom!==s.origine)return null;
  const [n,tri,bandes]=f.etoffe;
  if(n*3!==s.P.length||tri*3!==s.I.length)return null;
  return bandes.find(([u,v])=>k>=u&&k<v)?.[2]??null;
}
