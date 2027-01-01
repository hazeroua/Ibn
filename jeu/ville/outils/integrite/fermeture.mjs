// Une arête a deux rives de sens contraires. Découper les joints en T
// sur les sommets communs, même si les couleurs et les normales diffèrent.
import '../three/monter.mjs';
const {Maille}=await import('../../../../src/monde/batiments/maille.js');

const {arcFer}=await import('../../../../src/monde/batiments/mosquee_salle.js');

export function ouvertes(m) {
  const p=m.pos,sommets=new Map(),lignes=new Map();
  for(let i=0;i<m.n*3;i+=3) {
    const a=Array.from(p.subarray(i,i+3),x=>Math.round(x*100000));
    sommets.set(a.join(),a);
  }
  function arete(i,j) {
    const a=Array.from(p.subarray(i,i+3),x=>Math.round(x*100000));
    const b=Array.from(p.subarray(j,j+3),x=>Math.round(x*100000));
    const v=b.map((x,t)=>x-a[t]),L=v.reduce((s,x)=>s+x*x,0);
    if(!L)return;
    const points=[];
    for(const c of sommets.values()){
      const t=c.reduce((s,x,k)=>s+(x-a[k])*v[k],0)/L;
      if(t>=0&&t<=1&&c.every((x,k)=>Math.abs(x-a[k]-t*v[k])<.001))
        points.push([t,c.join()]);
    }
    points.sort((a,b)=>a[0]-b[0]);
    for(let k=1;k<points.length;k++) {
      const x=points[k-1][1],y=points[k][1],cle=x<y?x+' '+y:y+' '+x;
      lignes.set(cle,(lignes.get(cle)||0)+(x<y?1:-1));
    }
  }
  for(let i=0;i<m.n*3;i+=9){arete(i,i+3);arete(i+3,i+6);arete(i+6,i);}
  return Array.from(lignes).filter(([,n])=>n!==0);
}

export function eprouver() {
  let total=0;
  function tester(nom,faire) {
    const m=new Maille(undefined,{couche:'g',double:true});
    faire(m);
    for(const niveau of [m,m.loin]) {
      const v=ouvertes(niveau);
      if(v.length)throw Error(nom+' '+(niveau.simple?'loin':'près')+' '+v.length+' rives '+JSON.stringify(v.slice(0,4)));
      total++;
    }
  }
  for(let k=1;k<64;k++){
    const faces=[...'EOSNHB'].filter((_,j)=>k&(1<<j)).join('');
    tester('bloc '+faces,m=>m.boite(0,0,0,1.3,1,.4,0xeeeedd,{faces}));
  }
  for(const opt of [{},{cotes:true},{retrait:[.18,0]},{retrait:[0,.18]},{hn:2.9}])
    tester('arc '+JSON.stringify(opt),m=>m.murArc({l:3,h:4,e:.36,ouv:2.5,hn:2,n:6,coul:0xeeeedd,...opt}));
  tester("arc outrepassé",m=>arcFer(m,{l:3.6,h:4.1,R:1.55,n:24}));
  const ouvert=new Maille();
  ouvert.quad([0,0,0],[1,0,0],[1,1,0],[0,1,0],0xffffff);
  if(ouvertes(ouvert).length!==4)throw Error('Le témoin sans épaisseur doit échouer');
  console.log(total,'profils fermés, témoin ouvert détecté');
}
if(import.meta.main)eprouver();
