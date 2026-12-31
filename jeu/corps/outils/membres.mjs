// Dans l'exporteur, avant réduction, pour conserver des anneaux entiers.
// Définir MH_DATA pour la fabrication hors jeu.
import { ranger } from './reduction.mjs';
import { charger,incarner,normales } from './chair.mjs';
import { RANG,J,OS } from './squelette.mjs';
import { adoucir,mixer } from './maths.mjs';

let source, chemin;
const cache=new WeakMap();
const {abs,hypot,min,max}=Math;
function anatomie(personne,dossier){
  if(!dossier)throw Error('Indiquer MH_DATA');
  if(chemin!==dossier){
    source=charger(dossier);
    chemin=dossier;
  }
  let h=cache.get(personne);
  if(h?.source===source)return h;
  const corps=incarner(personne.m), P=corps.P;
  // Regrouper les triangles par altitude pour ne pas parcourir le corps à chaque rayon.
  const bandes=new Map();
  for(const f of source.tris){
    const Y=f.map(i=>Math.floor(100*P[3*i+1]));
    for(let k=min(...Y);k<=max(...Y);k++){
      if(!bandes.has(k))bandes.set(k,[]);
      bandes.get(k).push(f);
    }
  }
  h={source,corps,P,bandes};
  cache.set(personne,h);
  return h;
}

// Découpe exacte du triangle par le plan horizontal, puis par le rayon.
// Les deux interpolations donnent les coordonnées barycentriques de la peau.
function section(h,y,x,z,type){
  const {P,bandes,source}=h, segments=[];
  for(const f of bandes.get(Math.floor(y*100))||[]){
    const points=[];
    for(let k=0;k<3;k++){
      const a=f[k],b=f[(k+1)%3],ya=P[3*a+1],yb=P[3*b+1];
      if((ya>y)===(yb>y))continue;
      const t=(y-ya)/(yb-ya);
      points.push({x:-mixer(P[3*a],P[3*b],t)-x,z:-mixer(P[3*a+2],P[3*b+2],t)-z,a,b,t});
    }
    if(points.length===2)segments.push(points);
  }
  return (u,v)=>{
    let r=Infinity,prise;
    for(const [a,b] of segments){
      const A=a.x*v-a.z*u,B=b.x*v-b.z*u;
      if(A*B>0||A===B)continue;
      const t=A/(A-B),d=mixer(a.x,b.x,t)*u+mixer(a.z,b.z,t)*v;
      if(d<.009||d>=r||d>(type==='jambe' ? .105 : .095))continue;
      const poids=new Map();
      for(const [p,w] of [[a,1-t],[b,t]]){
        for(const [i,l] of [[p.a,1-p.t],[p.b,p.t]]){
          for(const [os,m] of source.poids[i])poids.set(os,(poids.get(os)||0)+m*l*w);
        }
      }
      const filtre=type==='bras'?/^(bras|avantBras|radius|epaule|main)/:
        type==='jambe'?/^(tibia|cuisse|pied)/:/^(cou|tete|torse|epaule)/;
      if([...poids].reduce((s,[o,w])=>s+(filtre.test(OS[o][0])?w:0),0)<.36)continue;
      r=d; prise={r,poids};
    }
    return prise;
  };
}

// Une rotation intermédiaire évite que la moyenne des deux rotations
// opposées réduise le diamètre à cos(angle/2). Garder la torsion du radius.
function charniere(p,c,y){
  for(const [parent,enfant,demi,pivot] of [
    ['bras','avantBras','coude',J.coude[1]],['epaule','bras','deltoide',J.epaule[1]]]){
    const a=RANG[parent+c],b=RANG[enfant+c],m=RANG[demi+c];
    let A=p.get(a)||0,B=p.get(b)||0;
    if(A+B<.001)continue;
    const t=abs(y-pivot),s=A+B;
    const k=adoucir(.041,.009,t);
    // Raccourcir la transition hors de la saignée pour que le biceps
    // n'accompagne pas le poignet lorsque la main revient vers l'épaule.
    const brut=A/s;
    const net=brut**2/(brut**2+(1-brut)**2);
    const f=mixer(mixer(brut,net,adoucir(.012,.053,t)),.5,k);
    p.set(m,s*2*min(f,1-f));
    p.set(a,s*max(0,2*f-1));p.set(b,s*max(0,1-2*f));
  }
}
function peser(d,i,p,k){
  const q=new Map();
  for(const [o,w] of p)q.set(o,k*w);
  for(let j=4*i;j<4*i+4;j++){
    const o=d.osJeu[j];
    q.set(o,(q.get(o)||0)+(1-k)*d.poids[j]);
  }
  const liste=[...q].filter(([,w])=>w>1e-6).sort((a,b)=>b[1]-a[1]).slice(0,4);
  const somme=liste.reduce((s,[,w])=>s+w,0);
  for(let j=0;j<4;j++){
    const [o,w]=liste[j]||[0,0];
    d.osJeu[4*i+j]=o;d.poids[4*i+j]=w/somme;
  }
}
function hauteurs(n,fin){
  if(fin<1.10)return Array.from({length:n},(_,i)=>mixer(.91,fin,(i+1)/n));
  if(n===3)return [1.01,1.109,fin];
  if(n<=2)return n===1?[fin]:[1.109,fin];
  if(n===6)return [.945,1.04,1.078,1.109,1.157,fin];
  const guides=[.916,.946,.981,1.018,1.05,1.08,1.109,1.134,1.157,1.18,fin];
  if(n===11){
    guides[9]=mixer(1.157,fin,.52);
    if(fin>1.225)guides.splice(8,2,mixer(1.134,fin,.31),mixer(1.134,fin,.68));
    return guides;
  }
  return Array.from({length:n},(_,i)=>{
    const a=(i+1)*10/n,j=Math.floor(a);
    guides[9]=mixer(1.157,fin,.52);
    return j===10?fin:mixer(guides[j],guides[j+1],a-j);
  });
}

// Réemploi des emplacements du patron. Aucun indice ajouté, même aux coutures.
// Les couleurs peintes et les ongles restent sur leurs sommets d'origine.
export function membres(d,t,personne,dossier=process.env.MH_DATA,brut=false){
  
  if(!t.robe||!t.manches||!t.jambes)throw Error('Tenue complète requise');
  const h=anatomie(personne,dossier),{p,no,osJeu,matieres,couture,repos}=d;
  const usines=new Set(),masques=new Set(),tranches=new Map();
  const Y=i=>p[3*i+1], X=i=>p[3*i], Z=i=>p[3*i+2];
  const court=t.manches.longue===false;
  const bras=[new Map(),new Map()],jambes=[new Map(),new Map()];
  let bas=Infinity;
  for(let i=0;i<matieres.length;i++){
    const y=Y(i),x=X(i),zone=couture[3*i];
    if(zone===2&&y>.85)bas=min(bas,y);
    if(matieres[i]!==16)continue;
    const cote=x>0?1:0;
    const os=OS[d.osJeu[4*i]][0];
    const l=zone===0&&abs(x)>.08&&y>.9121&&y<1.32&&/^(avantBras|radius|bras|coude)/.test(os)?bras[cote]:
      zone===9&&y>.059&&y<.66?jambes[cote]:null;
    if(!l)continue;
    if(!l.has(y))l.set(y,[]);
    l.get(y).push(i);
  }
  function poser(i,type,s,y,fondu){
    if(fondu<=0)return;
    const cou=type==='cou',b=type==='bras';
    const axe=b?h.corps.axe(y):cou?0:J.genou[0];
    const x=s*axe,z=cou ? .012 : b ? .005 : 0;
    const cle=type+'/'+s+'/'+y;
    if(!tranches.has(cle))tranches.set(cle,section(h,y,x,z,type));
    const dx=X(i)-(b&&!t.mannequin?s*J.epaule[0]:x),dz=Z(i)-z,l=hypot(dx,dz);
    if(l<.005)return;
    const u=dx/l,v=dz/l;
    let point=tranches.get(cle)(u,v);
    // À l'aisselle le bras et le flanc se rejoignent. Suivre la dernière
    // intersection distincte sous le pli pour finir le bord dans la manche.
    for(let j=1;!point&&b&&y-.005*j>1.205;j++){
      const niveau=y-.005*j,ref=type+'/'+s+'/'+niveau;
      if(!tranches.has(ref))tranches.set(ref,section(h,niveau,s*h.corps.axe(niveau),z,type));
      point=tranches.get(ref)(u,v);
    }
    if(!point)return;
    const {r,poids}=point;
    // Le squelette standard ne décale pas ses poignets. Le mannequin sur
    // mesure, lui, utilise les trois axes de repos issus de chair.mjs.
    const centre=b&&!t.mannequin?s*J.epaule[0]:x;
    const rayon=cou?min(r,l*1.22):r;
    const q=[mixer(X(i),centre+u*rayon,fondu),y,mixer(Z(i),z+v*rayon,fondu)];
    if(b)charniere(poids,s<0?'G':'D',y);
    peser(d,i,poids,fondu);
    p.set(q,3*i);
    if(!cou||couture[3*i]===0)repos.set(q,4*i);
    usines.add(i);
  }
  // Le bord de manche est ondulé. Ne jamais le laisser rabattre le
  // dernier tour derrière le poignet conservé (coupe Three à 0,912 m).
  const fin=brut?(court?1.233:.932):max(court?1.17:.922,min(1.405,(isFinite(bas)?bas:court?1.19:.93)+.022));
  if(brut!=='cou')for(const s of [-1,1]){
    const tours=[...bras[+(s>0)]].sort(([a],[b])=>a-b);
    if(!brut&&!court&&fin<.98){
      for(const [,l] of tours.splice(fin<.935?1:2))for(const i of l)masques.add(i);
    }
    const niveaux=hauteurs(tours.length,fin);
    tours.forEach(([,l],j)=>{
      const y=niveaux[j];
      for(const i of l){
        poser(i,'bras',s,y,adoucir(.889,.969,y));
        if(brut){
          p[3*i+1]=repos[4*i+1]=y;
          if(court&&y>1.15){
            const r=1-.19*adoucir(1.19,1.233,y);
            const centre=s*h.corps.axe(y);
            p[3*i]=repos[4*i]=centre+(p[3*i]-centre)*r;
            p[3*i+2]=repos[4*i+2]=.005+(p[3*i+2]-.005)*r;
          }
          if(court&&y>1.16){
            osJeu.fill(0,4*i,4*i+4);
            osJeu[4*i]=RANG['bras'+(s<0?'G':'D')];
            d.poids.set([1,0,0,0],4*i);
          }
        }
      }
    });
    if(brut&&court){
      for(const hauteur of [1.109,1.16]){
        const proches=tours[niveaux.reduce((a,v,j)=>abs(v-hauteur)<abs(niveaux[a]-hauteur)?j:a,0)][1];
        for(let j=0;j<6;j++)d.ancre[proches[Math.floor(j*proches.length/6)]]=1;
      }
    }
    const limite=min(.535,(t.robe.bas??.13)+.024);
    for(const [y,l] of jambes[+(s>0)]){
      if(y<.073)continue;
      if(brut&&!t.jambes.nues&&y<.26){
        for(const [j,i] of l.entries()){
          poser(i,'jambe',s,y,adoucir(.064,.090,y));
          if(abs(y-.092)<.001&&j%2===0)d.ancre[i]=1;
        }
        continue;
      }
      for(const i of l){
        if(y>limite&&t.jambes.nues){
          if(!brut){masques.add(i);continue}
          poser(i,'jambe',s,limite,1);
          continue;
        }
        if(y>.08||l.length>=4)poser(i,'jambe',s,y,adoucir(.07,.105,y));
      }
    }
  }
  if(brut!==true)for(let i=0;i<matieres.length;i++){
    const y=Y(i);
    if(matieres[i]>=16&&matieres[i]<17&&couture[3*i]<1&&abs(X(i))<.108&&y>1.39&&y<1.517){
      poser(i,'cou',0,y,adoucir(1.517,1.49,y)*adoucir(1.426,1.465,y));
    }
  }
  const faces=[];
  for(const cle of ['index','lod0','lod1','lod2','lod3','lod4']){
    const index=d[cle],reste=[];
    if(!index)continue;
  for(let k=0;k<index.length;k+=3){
    const a=index[k],b=index[k+1],c=index[k+2];
    if(masques.has(a)||masques.has(b)||masques.has(c)){
      if(min(Y(a),Y(b),Y(c))>(couture[3*a]===0?fin-.001:(t.robe.bas??.13)+.024))continue;
    }
    reste.push(a,b,c);
    if(cle==='index'&&(usines.has(a)||usines.has(b)||usines.has(c)))faces.push([a,c,b]);
  }
    d[cle]=Int32Array.from(reste);
  }
  const N=normales(p,faces);
  for(const i of usines)if(hypot(...N.subarray(i*3,i*3+3))>.5)no.set(N.subarray(i*3,i*3+3),i*3);
  return brut?matieres.length:ranger(d).matieres.length;
}
