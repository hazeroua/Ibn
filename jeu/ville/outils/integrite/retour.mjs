// Champ multicouche. Une colonne contient tous ses intervalles solides,
// dilatés du rayon de la capsule. Les ponts conservent leur passage inférieur.
export function retour(S, lieu, terrain, signaler) {
  const {bornes:[x0,z0,x1,z1],rue,sol}=lieu, pas=.2;
  const W=Math.ceil((x1-x0)/pas),H=Math.ceil((z1-z0)/pas),N=W*H;
  const X=i=>x0+(i%W+.5)*pas,Z=i=>z0+(Math.floor(i/W)+.5)*pas;
  const numero=(x,z)=>Math.floor((x-x0)/pas)+W*Math.floor((z-z0)/pas);
  const premier=new Int32Array(N), capacite=N*6;
  const bas=new Float32Array(capacite),haut=new Float32Array(capacite),suite=new Int32Array(capacite);
  let nombre=0;
  for(const [x,y,z,l,h,p,a,genre] of S){
    const c=Math.cos(a),s=Math.sin(a),A=l/2,B=p/2,r=.30;
    const rx=Math.abs(A*c)+Math.abs(B*s)+r,rz=Math.abs(A*s)+Math.abs(B*c)+r;
    const gauche=Math.max(0,Math.floor((x-rx-x0)/pas)),droite=Math.min(W-1,Math.floor((x+rx-x0)/pas));
    for(let j=Math.max(0,Math.floor((z-rz-z0)/pas));j<=Math.min(H-1,Math.floor((z+rz-z0)/pas));j++){
      const dz=z0+(j+.5)*pas-z;
      for(let k=gauche;k<=droite;k++){
        const dx=x0+(k+.5)*pas-x;
        const u=Math.max(0,Math.abs(dx*c-dz*s)-A),v=Math.max(0,Math.abs(dx*s+dz*c)-B);
        if(genre==='rond'?dx*dx+dz*dz>(r+A)**2:u*u+v*v>r*r)continue;
        const i=j*W+k;
        if(++nombre===capacite)throw Error('Trop de couches superposées');
        bas[nombre]=y;haut[nombre]=y+h;suite[nombre]=premier[i];premier[i]=nombre;
      }
    }
  }
  const tete=new Int32Array(N),suiv=new Int32Array(N*3),zone=new Int32Array(N*3);
  const alt=new Float32Array(N*3),caseDe=new Int32Array(N*3);
  let n=0;
  for(let i=0;i<N;i++){
    const solI=terrain(X(i),Z(i));
    if(!Number.isFinite(solI))continue;
    for(let k=premier[i];;k=suite[k]){
      const y=k?haut[k]:solI;
      let libre=y>=solI-.03;
      for(let j=premier[i];libre&&j;j=suite[j])
        if(bas[j]<y+1.75&&haut[j]>y+.006||j<k&&Math.abs(haut[j]-y)<.006)libre=false;
      if(libre){n++;alt[n]=y;caseDe[n]=i;suiv[n]=tete[i];tete[i]=n;}
      if(!k)break;
    }
  }
  const voisins=[1,-1,W,-W],file=new Int32Array(n+1),zones=[null];
  let rueId,dmin=Infinity;
  for(let p=1;p<=n;p++){
    if(zone[p])continue;
    const id=zones.length, q={id,entree:new Set(),sortie:new Set(),min:p,t:0};
    zones.push(q);
    let debut=0,fin=1;
    file[0]=p;zone[p]=id;
    while(debut<fin){
      const k=file[debut++],i=caseDe[k],y=alt[k],x=X(i),z=Z(i);
      if(alt[q.min]>y)q.min=k;
      const d=(x-rue[0])**2+(z-rue[2])**2+(y-rue[1])**2;
      if(d<dmin){dmin=d;rueId=id;}
      for(const delta of voisins){
        if(delta===1&&i%W===W-1||delta===-1&&i%W===0)continue;
        for(let j=tete[i+delta];j;j=suiv[j]){
          if(zone[j]||Math.abs(alt[j]-y)>.435)continue;
          zone[j]=id;file[fin++]=j;
        }
      }
    }
    q.t=fin;
  }
  // Arcs balistiques depuis les ruptures de niveau. Tester l'enveloppe de
  // la capsule tout au long de la parabole, pas seulement la réception.
  function possible(i,y,j,b,dist){
    const dy=b-y;
    for(const v of [5.4,0]){
      const disc=v*v-28*dy;
      if(disc<0)continue;
      const temps=(v+Math.sqrt(disc))/14;
      if(dist>5.4*temps+.02)continue;
      const m=Math.ceil(Math.max(dist/.14,temps*18));
      let ok=true;
      for(let k=1;k<m&&ok;k++){
        const f=k/m,t=temps*f,h=y+v*t-7*t*t;
        const l=i+Math.round((j%W-i%W)*f)+W*Math.round((Math.floor(j/W)-Math.floor(i/W))*f);
        for(let a=premier[l];a;a=suite[a]){
          if(bas[a]<h+1.74&&haut[a]>h+.045){ok=false;break;}
        }
      }
      if(ok)return true;
    }
    return false;
  }
  const directions=[];
  for(let a=0;a<12;a++){
    const u=Math.cos(a*Math.PI/6),v=Math.sin(a*Math.PI/6);
    const ligne=[];
    for(let k=1;k<=90;k++){
      const x=Math.round(u*k),z=Math.round(v*k);
      ligne.push([x,x+z*W,pas*Math.hypot(x,z)]);
    }
    directions.push(ligne);
  }
  for(let p=1;p<=n;p++){
    const i=caseDe[p],y=alt[p],q=zones[zone[p]];
    let bord=false;
    for(const d of voisins){
      let proche=false;
      for(let k=tete[i+d];k;k=suiv[k])if(zone[k]===q.id&&Math.abs(alt[k]-y)<.435)proche=true;
      if(!proche){bord=true;break;}
    }
    if(!bord)continue;
    const limite=Math.ceil((5.4*(5.4+Math.sqrt(5.4**2+28*Math.max(0,y-sol)))/14)/pas);
    for(const ligne of directions){
      for(let l=0;l<limite&&l<ligne.length;l++){
        const point=ligne[l],x=i%W+point[0],j=i+point[1];
        if(x<0||x>=W||j<0||j>=N)break;
        let mur=false;
        for(let a=premier[j];a;a=suite[a])if(bas[a]<y+1.7&&haut[a]>y+1.05){mur=true;break;}
        if(mur)break;
        for(let b=tete[j];b;b=suiv[b]){
          const dest=zone[b];
          if(dest===q.id||q.sortie.has(dest)||alt[b]>y+1.05)continue;
          let passe=possible(i,y,j,alt[b],point[2]);
          // Un saut vers le haut s'amorce avant le nez de la marche.
          if(!passe&&alt[b]>y+.43&&l<6){
            const recul=ligne[3],depart=i-recul[1];
            for(let k=tete[depart];k;k=suiv[k]){
              if(zone[k]===q.id&&Math.abs(alt[k]-y)<.1&&possible(depart,alt[k],j,alt[b],point[2]+recul[2])){
                passe=true;break;
              }
            }
          }
          if(passe){
            q.sortie.add(dest);zones[dest].entree.add(q.id);
          }
        }
      }
    }
  }
  function propager(cle){
    const vu=new Set([rueId]);
    for(const id of vu)for(const d of zones[id][cle])vu.add(d);
    return vu;
  }
  const acces=propager('sortie'),retour=propager('entree');
  const octets=Buffer.alloc(N*4);
  for(let k=1;k<=n;k++){
    if(!retour.has(zone[k]))continue;
    const i=caseDe[k],a=Math.max(1,Math.round((alt[k]-sol)*100)+1024);
    if(!octets.readUInt16LE(i*4)||a<octets.readUInt16LE(i*4))octets.writeUInt16LE(a,i*4);
    if(a>octets.readUInt16LE(i*4+2))octets.writeUInt16LE(a,i*4+2);
  }
  for(const id of acces){
    if(retour.has(id))continue;
    const q=zones[id],k=q.min,i=caseDe[k];
    signaler(7,'chute sans retour',X(i),alt[k],Z(i),q.t*pas*pas);
  }
  console.log(n,'appuis',zones.length-1,'zones',acces.size,'accessibles',retour.size,'avec retour');
  function poches(){
    const parZone=new Map();
    for(let k=1;k<=n;k++){
      const id=zone[k];
      if(!acces.has(id)||retour.has(id))continue;
      if(!parZone.has(id))parZone.set(id,[]);
      const i=caseDe[k];
      parZone.get(id).push([+X(i).toFixed(3),+alt[k].toFixed(3),+Z(i).toFixed(3)]);
    }
    return [...parZone.values()];
  }
  return {poches,grille:[x0,z0,W,H,pas,sol],octets,accessible:(x,y,z)=>{
    const i=numero(x,z);
    for(let k=tete[i];k;k=suiv[k])if(acces.has(zone[k])&&Math.abs(alt[k]-y)<.4)return true;
    return false;
  },debout(x,y,z){
    let h=NaN, distance=Infinity;
    for(let k=tete[numero(x,z)];k;k=suiv[k]){
      if(!acces.has(zone[k]))continue;
      const d=Math.abs(alt[k]+1.57-y);
      if(d<distance){h=alt[k];distance=d;}
    }
    return h;
  },sonder(f){for(let k=1;k<=n;k++)if(acces.has(zone[k]))f(X(caseDe[k]),alt[k],Z(caseDe[k]),k);}};
}

