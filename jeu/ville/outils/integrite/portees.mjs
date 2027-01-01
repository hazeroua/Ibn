// Vérifier les lots réellement présents après montage. Un nom seul ne
// suffit pas : une même enseigne peut être placée à plusieurs endroits.
export function portees(d,source,signaler) {
  // Les portées et les centres peuvent concorder alors que les pièces
  // sont toutes hors du cadre (lecture de matrices identité sans GPU).
  const cadresFaux=new Set(),cadresLots=new Map(d.lots.map(l=>[l[0],l[11]]));
  for(const loin of [false,true])for(const s of d.surfaces(loin)){
    if(s.matiere==='menu'||!s.nom.startsWith('Decors/p')||cadresFaux.has(s.nom))continue;
    const b=cadresLots.get(s.nom);
    if(!b||b.length!==6||b[3]+b[4]+b[5]===0)continue;
    const {m,P}=s;
    verif:for(let k=0;k<P.length;k+=3)for(let i=0;i<3;i++){
      const j=4*i,v=P[k]*m[j]+P[k+1]*m[j+1]+P[k+2]*m[j+2]+m[j+3];
      if(v<b[i]-.002||v>b[i]+b[i+3]+.002){
        cadresFaux.add(s.nom);
        signaler('hors boîte',s.nom,s.x,s.y,s.z,Math.max(b[i]-v,v-b[i]-b[i+3]));
        break verif;
      }
    }
  }
  const lots=new Map(d.lots.map(l=>[l[0],l])),groupes=new Map();
  function verifier(nom,cle,q,n,pres,loin) {
    const l=lots.get(nom);
    if(!l||l[6]!==n||!l[2].length||!l[2].every(f=>f[2]>=3)||
       Math.abs(l[3][3]-q.x)>.002||Math.abs(l[3][11]-q.z)>.002) {
      signaler('incomplet',nom,q.x,q.y??source.sol,q.z,n);
      return;
    }
    for(let i=0;i<n;i++) {
      const m=d.matrice(l,i);
      const det=m[0]*(m[5]*m[10]-m[6]*m[9])-m[1]*(m[4]*m[10]-m[6]*m[8])+m[2]*(m[4]*m[9]-m[5]*m[8]);
      if(!m.every(Number.isFinite)||Math.abs(det)<1e-8)
        signaler('matrice',nom,q.x,q.y??source.sol,q.z,i);
    }
    if(pres&&loin)return;
    const g=groupes.get(cle)??{q,proche:[],lointain:[]};
    groupes.set(cle,g);
    (pres?g.proche:g.lointain).push(l);
  }
  // Le jeu regroupe les variantes lointaines d'un même modèle par tuile.
  // Le premier lot porte les poses de ses voisins dans son propre repère.
  // Le banc identifie les exemplaires par leurs sommets et leurs indices
  // dans chaque maillage fusionné. Un même ancien lot peut couvrir plusieurs îlots.
  const fusions=new Map();
  let totalFusion=0;
  for(const l of d.lots){
    const entete=/^Lointains\/(Bati|Objets)\d+_/.exec(l[0]);
    if(!entete)continue;
    const origine={x:0,y:0,z:0};
    verifier(l[0],l[0],origine,1,true,true);
    if(l[1]||l[9]||(entete[1]==='Bati' ? l[7]!==0||l[8]!==0 : !(l[7]>l[8]&&l[8]>0)))
      signaler('portée',l[0],0,source.sol,0,l[7]);
    for(const ligne of l[0].slice(entete[0].length).split(/_(?=s)/)){
      const morceau=/^(s\d+(?:_haut)?)x([1-9]\d*)$/.exec(ligne);
      if(!morceau)throw Error('Effectif de fusion illisible dans '+l[0]);
      const nom='Series/'+morceau[1],n=Number(morceau[2]);
      fusions.set(nom,(fusions.get(nom)??0)+n);
      totalFusion+=n;
    }
  }
  console.log(totalFusion,'exemplaires fusionnés contrôlés');
  let numero=0;
  for(const s of source.series){
    let compte=0,attendu=0;
    for(const bloc of s.lots){
      const nom='Series/s'+(++numero);
      const niveaux=[lots.get(nom),lots.get(nom+'_haut')].filter(Boolean);
      let total=0;
      if(s.loin)for(const id of [nom,nom+'_haut']){
        total+=fusions.get(id)??0;
        fusions.delete(id);
      }
      for(const l of niveaux){
        total+=l[6];
        verifier(l[0],l[0],bloc,l[6],true,true);
        if(!!s.loin!==(l[12]??(l[1]>0||l[9]>0)))
          signaler('niveau',nom,bloc.x,source.sol,bloc.z,l[1]);
      }
      if(!s.loin&&total!==bloc.n)signaler('série incomplète',nom,bloc.x,source.sol,bloc.z,Math.abs(total-bloc.n));
      attendu+=bloc.n;
      compte+=total;
    }
    if(s.loin&&compte!==attendu)
      signaler('série incomplète',s.nom,s.lots[0].x,source.sol,s.lots[0].z,Math.abs(compte-attendu));
  }
  for(const [nom,n] of fusions)signaler('série inattendue',nom,0,source.sol,0,n);
  let k=0;
  const debris=new Map();
  for(const q of source.decors) {
    const nom='Decors/d'+(++k);
    if(q.genre!=='decor')continue; // Les empreintes et le feuillage n'ont pas de charge.
    verifier(nom,[q.x,q.y,q.z,q.nom].join('|'),q,1,q.pres,q.loin);
  }
  for(const q of source.poses) {
    const nom='Decors/p'+(++k);
    if(q.court&&source.formes[q.f].genre==='menu') {
      // debris.gd libère les anciens nœuds. Seuls ces accessoires de sol
      // passent dans un tampon par modèle, contrôlé après redistribution.
      if(lots.has(nom)||!d.debris?.length)verifier(nom,nom,q,q.n,true,true);
      else debris.set(q.f,(debris.get(q.f)??0)+q.n);
      continue;
    }
    verifier(nom,[q.x,q.z,source.formes[q.f].nom].join('|'),q,q.n,q.pres,!q.pres);
  }
  if(d.debris?.length){
    const attendus=Array.from(debris.values());
    for(let i=0;i<Math.max(attendus.length,d.debris.length);i++)
      if(attendus[i]!==d.debris[i])signaler('débris','tampon '+i,0,source.sol,0,Math.abs((attendus[i]||0)-(d.debris[i]||0)));
  }
  for(const [cle,{q,proche,lointain}] of groupes) {
    const seuils=new Set(),cadres=new Set(),centres=new Set();
    let pres=0,loin=0,manque=false;
    for(const l of proche) {
      pres+=l[6];
      if(l[7]||!l[10]?.length)manque=true;
      else {
        seuils.add(l[10].slice(3,5).join());
        centres.add(l[10].slice(0,3).join());
      }
    }
    // Les objets relayés par les îlots ont un fondu de 7 %. Les plantes
    // conservent leur portée propre. Le seuil de relais reste commun.
    const ilot=l=>l[2].every(f=>f[0]==='decor')&&l[7]>0&&Math.fround(l[7]*.07)===Math.fround(l[8]);
    const plante=l=>l[2].every(f=>f[0]==='plante');
    const mixte=lointain.some(ilot)&&lointain.some(plante)&&lointain.every(l=>ilot(l)||plante(l));
    const feuillage=new Set();
    for(const l of lointain) {
      loin+=l[6];
      seuils.add([l[1],l[9]].join());
      if(mixte&&plante(l)){
        feuillage.add([l[7],l[8]].join());
        if(!(l[8]>0&&lointain.every(i=>!ilot(i)||l[7]-l[8]>i[7])))manque=true;
      }else cadres.add([l[7],l[8]].join());
    }
    if(new Set([...proche,...lointain].map(l=>l[11]?.join())).size!==1)manque=true;
    if(!pres||pres!==loin)signaler('incomplet',cle,q.x,q.y??source.sol,q.z,Math.abs(pres-loin));
    // Le nombre peut être identique avec deux exemplaires au même
    // emplacement et un emplacement vide. Comparer les poses par multiensemble.
    const positions=liste=>{
      const a=[];
      for(const l of liste)for(let i=0;i<l[6];i++)
        a.push(Array.from(d.matrice(l,i),x=>Math.round(x*1000)).join(','));
      return a.sort().join('|');
    };
    if(pres===loin&&positions(proche)!==positions(lointain))
      signaler('relais déplacé',cle,q.x,q.y??source.sol,q.z,pres);
    if(mixte){
      for(const filtre of [plante,l=>!plante(l)])
        if(positions(proche.filter(filtre))!==positions(lointain.filter(filtre)))manque=true;
    }
    if(manque||feuillage.size>1||seuils.size!==1||centres.size!==1||cadres.size!==1)
      signaler('portée',cle,q.x,q.y??source.sol,q.z,proche.length+lointain.length);
  }
  console.log(groupes.size,'groupes de décor avec relais');
}
