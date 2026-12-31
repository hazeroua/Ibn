// La couture traverse les facettes. Les deux lèvres partagent position,
// normale et pesée, jusque dans les variantes réduites.
export function parements(d,faces,t,bord,suivant){
  const {p,poids,osJeu,couture,couleurs,lisere}=d;
  const n=lisere.length, coupes=new Map(),doubles=new Map();
  const attributs=Object.entries(d).filter(([k])=>k!=='poids'&&k!=='osJeu');
  const ajouter=(a,b,u)=>{
    const i=suivant++;
    if(i>=n)throw Error('Réserve de couture épuisée');
    for(const [,v] of attributs){
      const pas=v.length/n;
      for(let j=0;j<pas;j++)v[pas*i+j]=(1-u)*v[pas*a+j]+u*v[pas*b+j];
    }
    const influences=new Map();
    for(const [v,x] of [[a,1-u],[b,u]])for(let k=4*v;k<4*v+4;k++)
      if(poids[k])influences.set(osJeu[k],(influences.get(osJeu[k])||0)+poids[k]*x);
    const l=[...influences].sort((a,b)=>b[1]-a[1]).slice(0,4);
    const total=l.reduce((q,v)=>q+v[1],0);
    l.forEach(([os,w],k)=>{osJeu[4*i+k]=os;poids[4*i+k]=w/total});
    return i;
  };
  const doubler=a=>{
    if(doubles.has(a))return doubles.get(a);
    const i=ajouter(a,a,0);
    doubles.set(a,i);
    // Garder les angles droits où le galon rejoint l'ourlet.
    const bas=(t.robe.bas??.13)+(t.robe.bord??.035);
    if(Math.abs(y(a)-bas)<.00001&&z(a)<0&&
       [.030,.046].some(q=>Math.abs(Math.abs(x(a))-q)<.00001))d.ancre[a]=d.ancre[i]=1;
    lisere[i]=1;
    couleurs.set(bord,3*i);
    couture[3*i+2]=Math.floor(couture[3*a+2])+.2;
    return i;
  };
  const x=i=>p[3*i],y=i=>p[3*i+1],z=i=>p[3*i+2];
  const longue=t.robe.fente==='longue'||t.robe.devant;
  const lignes=longue?[-.046,-.030,.030,.046]:[-.013,.013];
  // Prolonger la découpe hors du galon évite une jonction en T.
  const plans=lignes.map(c=>i=>x(i)-c);
  if(!longue)plans.push(i=>y(i)-1.24);
  const decouper=(polygone,plan,rang)=>{
    const val=polygone.map(plan);
    if(Math.min(...val)>=-1e-6||Math.max(...val)<=1e-6)return [polygone];
    const g=[],d=[];
    for(let k=0;k<polygone.length;k++){
      const j=(k+1)%polygone.length,a=polygone[k],b=polygone[j],u=val[k],v=val[j];
      if(u<=1e-6)g.push(a);
      if(u>=-1e-6)d.push(a);
      if(Math.abs(u)<=1e-6||Math.abs(v)<=1e-6||u*v>=0)continue;
      const cle=rang+'/'+Math.min(a,b)+'/'+Math.max(a,b);
      if(!coupes.has(cle))coupes.set(cle,ajouter(a,b,u/(u-v)));
      const i=coupes.get(cle);
      g.push(i);d.push(i);
    }
    return [g,d];
  };
  const sortie=[];
  for(const f of faces){
    const liseret=f.bord;
    if(!f.every(i=>couture[3*i]===1)){
      sortie.push(liseret?f.map(doubler):f);continue;
    }
    let liste=[f];
    plans.forEach((plan,j)=>{liste=liste.flatMap(q=>decouper(q,plan,j))});
    for(const polygone of liste){
      const moyenne=l=>polygone.reduce((a,i)=>a+l(i),0)/polygone.length;
      const X=Math.abs(moyenne(x)),Y=moyenne(y);
      const galon=moyenne(z)<0&&(longue?X>.030&&X<.046:Y>1.24&&X<.013);
      const q=galon||liseret?polygone.map(doubler):polygone;
      for(let k=2;k<q.length;k++)sortie.push([q[0],q[k-1],q[k]]);
    }
  }
  return {sortie,suivant};
}
