import {decouper,monde,limites,racine} from './dessin.mjs';
import {Box3,Triangle} from '../../../../vendor/three/three.core.js';
const boite=new Box3(),triangle=new Triangle();
// Une coque soudée peut englober tout un patio. Vérifier les faces de
// la maçonnerie, même quand les boîtes englobantes s'interpénètrent.
function touche(a,b){
  if(!b.geo)return true;
  const {p,I,faces}=b.geo;
  boite.min.set(a.x-.03,a.y-.03,a.z-.03);
  boite.max.set(a.X+.03,a.Y+.03,a.Z+.03);
  for(const k of faces){
    const i=I[k]*3,j=I[k+1]*3,l=I[k+2]*3;
    if(Math.max(p[i],p[j],p[l])<boite.min.x||Math.min(p[i],p[j],p[l])>boite.max.x||
       Math.max(p[i+2],p[j+2],p[l+2])<boite.min.z||Math.min(p[i+2],p[j+2],p[l+2])>boite.max.z)continue;
    triangle.a.fromArray(p,i);triangle.b.fromArray(p,j);triangle.c.fromArray(p,l);
    if(boite.intersectsTriangle(triangle))return true;
  }
  return false;
}
const cle=(x,z)=>x+z*1048576;
const ecart=(a,b)=>Math.max(a.x-b.X,b.x-a.X,0)**2+Math.max(a.y-b.Y,b.y-a.Y,0)**2+Math.max(a.z-b.Z,b.z-a.Z,0)**2;
// Une grappe de pièces peut se tenir et pourtant être tout entière sous
// le terrain. Contrôler aussi le repère des scènes ancrées hors des rues.
export function socles(d,lieu,signaler){
  if(!d.relief||!lieu.bornes)return;
  const [x,z,X,Z]=lieu.bornes;
  let total=0,rates=0;
  for(const [nom,de,,t] of d.lots){
    if(de>0||!/^Decors\/d\d+$/.test(nom))continue;
    const a=t[3],b=t[11];
    if(a>=x&&a<=X&&b>=z&&b<=Z)continue;
    const ecart=t[7]-d.solPays(a,b);
    total++;
    if(Math.abs(ecart)>.03){
      signaler(1,nom+(ecart>0?' surélevé':' enterré'),a,t[7],b,Math.abs(ecart));
      rates++;
    }
  }
  console.log(total,'origines hors les murs,',rates,'à plus de 3 cm du relief');
}

export function appuis(d,signaler,sabotage=false){
  const groupes=new Map(),pieces=[],cellules=new Map();
  const appui=new Set(),murs=[],attaches=[],ais=[],bras=[],fils=[],plafonds=[];
  let total=0;
  for(const s of d.surfaces()){
    if(s.matiere==='trace'||s.matiere==='lueur')continue;
    let liste=groupes.get(s.offset);
    if(!liste){
      liste=decouper(s);
      if(!s.nom.startsWith('Quartiers/'))groupes.set(s.offset,liste);
    }
    const p=monde(s);
    const mural=/appentis|enseigne|[ée]tag[èe]re|volets|lanterne|perche/i.test(s.origine);
    const origine=s.origine;
    let borne;
    for(const g of liste){
      const b=limites(g.ids,p);
      total++;
      const x=(b.x+b.X)/2,z=(b.z+b.Z)/2;
      const terre=d.terrain(x,z);
      if(mural){
        if(!borne)borne={...b};
        else {
          borne.x=Math.min(borne.x,b.x);borne.y=Math.min(borne.y,b.y);borne.z=Math.min(borne.z,b.z);
          borne.X=Math.max(borne.X,b.X);borne.Y=Math.max(borne.Y,b.Y);borne.Z=Math.max(borne.Z,b.Z);
        }
      }
      const i=pieces.length;
      b.origine=origine;b.i=i;b.faces=g.faces.length;b.lot=s.nom;b.indice=g.faces[0];
      pieces.push(b);
      if(b.y<=terre+.03)appui.add(i);
      if(s.matiere==='bati'){
        const h=b.Y-b.y,l=Math.max(b.X-b.x,b.Z-b.z),e=Math.min(b.X-b.x,b.Z-b.z);
        if(h>.21&&l<.085)fils.push(b);
        if(h<1.6&&l>1.4&&e>.032){
          plafonds.push({...b,geo:{p,I:s.I,faces:g.faces}});
        }
        if(h>1.5&&l>.25){
          b.geo={p,I:s.I,faces:g.faces};
          murs.push(b);
        }
        if(h>1.7&&e>.035&&e<.095&&l>.11&&l<.32&&g.faces.length>12)ais.push(b);
        if(h<.24&&h>.05&&l>.18&&l<2.5&&g.faces.length<=24)bras.push(b);
        if(h>1.65&&l>.70&&l<1.6&&e>.045&&e<.12&&g.faces.length>=8)
          attaches.push([b,'panneau vertical']);
      }
    }
    if(borne&&origine==='lanterne'){
      const support=bras.find(b=>b.y>s.y+.3&&b.y<s.y+.6&&ecart(b,borne)<.001);
      const fil=fils.find(b=>b.y>s.y+.25&&b.y<s.y+1&&ecart(b,borne)<.0009);
      if(!support&&fil)attaches.push([fil,'suspension']);
      else attaches.push([support??borne,'potence']);
    }else if(borne&&origine.startsWith('appentis')){
      for(const b of pieces.slice(-liste.length)){
        if(b.faces===24&&b.Y-b.y>.25&&b.Y-b.y<.65&&Math.max(b.X-b.x,b.Z-b.z)>.5)
          attaches.push([b,'perche']);
      }
    }else if(borne)attaches.push([borne,origine]);
  }
  // Réunir les ais du battant sans emprunter leur appui au sol.
  const reste=new Set(ais);
  while(reste.size){
    const premier=reste.values().next().value;
    reste.delete(premier);
    const chaine=new Set([premier]),b={...premier};
    for(const a of chaine)for(const q of reste){
      if(ecart(a,q)>.0009||Math.abs(q.y-a.y)>.04)continue;
      reste.delete(q);chaine.add(q);
      b.x=Math.min(b.x,q.x);b.X=Math.max(b.X,q.X);b.z=Math.min(b.z,q.z);b.Z=Math.max(b.Z,q.Z);
    }
    if(chaine.size>=3)attaches.push([b,'battant']);
  }
  if(sabotage){
    const b={x:0,X:1,y:999,Y:1001,z:0,Z:.1,i:pieces.length,origine:'sabotage'};
    pieces.push(b);attaches.push([b,b.origine]);
  }
  const parents=Int32Array.from({length:pieces.length+1},(_,i)=>i),sol=pieces.length;
  for(const i of appui)parents[i]=sol;
  for(const a of pieces){
    const i=a.i;
    for(let x=Math.floor(a.x-.015);x<=Math.floor(a.X+.015);x++)for(let z=Math.floor(a.z-.015);z<=Math.floor(a.Z+.015);z++){
      const c=cle(x,z);
      let l=cellules.get(c);
      if(!l){l=[];cellules.set(c,l);}
      for(const b of l){
        if(a.y>b.Y+.03||a.Y<b.y-.03||ecart(a,b)>.0009)continue;
        const u=racine(parents,i),v=racine(parents,b.i);
        if(u!==v&&touche(a,b)&&touche(b,a)){
          if(u===sol)parents[v]=sol;
          else parents[u]=v;
        }
      }
      l.push(a);
    }
  }
  const vus=new Set();
  for(const a of pieces){
    const k=racine(parents,a.i);
    if(k===sol||vus.has(k))continue;
    vus.add(k);
    signaler(1,a.origine,(a.x+a.X)/2,a.y,(a.z+a.Z)/2,Math.max(a.X-a.x,a.Y-a.y,a.Z-a.z),[a.lot,a.indice,a.faces,...[a.X-a.x,a.Y-a.y,a.Z-a.z].map(q=>+q.toFixed(3))]);
  }
  for(const [a,nom] of attaches){
    let dist=Infinity;
    for(const b of nom==='suspension'?plafonds:murs){
      if(a===b||a.y>b.Y+.03||a.Y+.03<b.y||nom==='battant'&&b.y>a.y+.2)continue;
      const d=ecart(a,b);
      if(d<dist&&(d>.0009||touche(a,b)))dist=d;
      if(dist<=.0009)break;
    }
    if(dist>.0009)signaler(2,nom,(a.x+a.X)/2,a.y,(a.z+a.Z)/2,Math.sqrt(dist));
  }
  console.log(total,'pièces soudées,',attaches.length,'attaches');
}

