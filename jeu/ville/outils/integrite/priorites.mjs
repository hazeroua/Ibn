import fs from 'node:fs';

// Distance au bord des chaussées, y compris les rues de terre. Ce classement
// ne soustrait rien du verdict. Les cours éloignées restent dans le rapport.
export function priorites(lieu,cas,fichier) {
  const plan=fs.readFileSync(new URL('../plan_'+lieu.cle+'.gd',import.meta.url),'utf8');
  const section=plan.match(/const RUES[^=]+= (\[[\s\S]*?\n\])/);
  if(!section)throw Error('Plan des rues introuvable');
  const rues=JSON.parse(section[1].replace(/,\s*\]/g,']'));
  const axes=[];
  for(const [largeur,,points] of rues){
    for(let i=2;i<points.length;i+=2){
      const x=points[i-2],z=points[i-1],u=points[i]-x,v=points[i+1]-z;
      if(u||v)axes.push([x,z,u,v,u*u+v*v,largeur/2]);
    }
  }
  function distance([x,,z]){
    let d=Infinity;
    for(const [X,Z,u,v,l,r] of axes){
      const k=Math.max(0,Math.min(1,((x-X)*u+(z-Z)*v)/l));
      d=Math.min(d,Math.hypot(x-X-k*u,z-Z-k*v)-r);
    }
    return Math.max(0,d);
  }
  function raison({type,detail:d}){
    if(type==='appui'&&d)return d[2]===1?'triangle isolé':d[2]+' faces sans appui';
    if((type==='collision'||type==='trou')&&d){
      const [,,,u,v,r]=d[1],axe=u||v?'flanc':'sommet';
      if(!Number.isFinite(r))return axe+' sans surface';
      return axe+(r<0?' vu de dos':r<((u||v) ? .5 : 1.55)?' en saillie':' en retrait');
    }
    if(type==='dos'&&d)return Math.abs(d[4])>Math.hypot(d[3],d[5])?'face horizontale':'pan vertical ou pente';
    return ({rive:'arête sans retour',fente:'jour entre parois',revers:'dos visible',attache:'liaison manquante'})[type]||type;
  }
  const lignes=cas.map(c=>{
    const d=distance(c.p);
    return [d<15?1:2,c.type,c.nom.split('/')[0]==='Quartiers'?'quartier':c.nom,raison(c),
      +d.toFixed(2),...c.p,c.taille,JSON.stringify(c.detail??[])];
  });
  lignes.sort((a,b)=>a[0]-b[0]||a[1].localeCompare(b[1])||a[2].localeCompare(b[2])||a[3].localeCompare(b[3])||a[4]-b[4]);
  const titre='priorité;type;famille;observation;distance rue (m);x;y;z;mesure;sonde';
  fs.writeFileSync(fichier,titre+'\n'+lignes.map(l=>l.map(a=>String(a).replaceAll(';',',')).join(';')).join('\n')+'\n');
  console.log(lignes.filter(a=>a[0]===1).length,'signalements à moins de 15 m du bord des rues');
}
