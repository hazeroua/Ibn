import {adoucir,mixer} from './maths.mjs';
import {RANG} from './squelette.mjs';

const {sin,cos,hypot,atan2,abs,min,max}=Math;
const pli=(x,r)=>Math.exp(-((x/r)**2));

// Une enveloppe par section de soutien, indépendante du détail anatomique.
// Des plis de chaîne étroits se resserrent au passage de la ceinture.
export function tomber(t,tranche){
  function mesure(h){
    const l=tranche(h).points;
    return [max(...l.map(p=>abs(p.x))),max(...l.map(p=>-p.z)),max(...l.map(p=>p.z))];
  }
  const prendre=(...l)=>[0,1,2].map(i=>max(...l.map(v=>v[i])));
  const haut=prendre(mesure(1.235),mesure(1.285),mesure(1.33));
  const taille=mesure(1.07), bas=prendre(mesure(.895),mesure(.945));
  const ample=prendre(haut,taille,bas),f=t.feminin;
  return (x,y,z)=>{
    const a=atan2(x,-z),u=sin(a),v=-cos(a),k=t.graine*.72;
    const noeud=t.ceinture?pli(y-1.071,.058):0;
    const chute=adoucir(1.37,.91,y);
    const evase=max(0,.93-y)*(t.robe.ampleur||1);
    const cote=i=>{
      const ligne=mixer(haut[i],bas[i],chute);
      const largeur=max(mixer(ligne,ample[i],f?.65:.27),taille[i]*pli(y-1.07,.19));
      return mixer(largeur+.015,taille[i]+.014,noeud)+evase*(i?.039:.052);
    };
    const A=cote(0),B=cote(z<0?1:2);
    const devant=adoucir(.96,.67,y)*adoucir(.3,.72,-v)*(t.robe.bas<.3||t.robe.bas==null?1:0);
    const onde=a+.04*sin(a*3+2*y)+.055*sin(4*y+k);
    const creux=cos(9*onde+k)+.47*sin(14*onde+1.6*y+k);
    const r=(.004+.010*adoucir(1.42,.61,y)+.005*pli(y-1.145,.052))*
      (creux-.28*creux*creux)*(1-.69*noeud)*(.39+.61*adoucir(.17,.48,abs(u)));
    const rayon=(abs(u/A)**2.32+abs(v/B)**2.32)**(-1/2.32)+r;
    // Déplacer le devant en profondeur, sans dévier les deux galons.
    const phase=12*onde+.47*sin(k)+.18*y;
    const crete=cos(phase)+.36*cos(2*phase-.7)+.30*sin(9*onde+k);
    const chaine=devant*(.010+.005*adoucir(.82,.25,y))*crete;
    return [rayon*u,rayon*v-chaine,r+chaine];
  };
}

// Une seule lanière continue de la ligature au fond de l'outre.
// Les bords passent par-dessus le trapèze sans changer de largeur au sommet.
export function bandouliere(d,t,devant,suivant,faces,teinte){
  const {p,no,poids,osJeu,matieres,couleurs,lisere}=d;
  const trajet=[[.116,1.377,.129],[.115,1.41,.138],[.112,1.447,.122],
    [.109,1.472,.093],[.106,1.499,.041],[.103,1.501,-.003],[.101,1.494,-.047],
    [.093,1.467,-.09],[.079,1.433],[.059,1.404],[.027,1.362],
    [-.005,1.319],[-.04,1.277],[-.073,1.23],[-.102,1.18],
    [-.128,1.13],[-.151,1.087],[-.164,1.053,-.067],
    [-.173,1.034,-.025],[-.172,1.027,.023],[-.158,1.03,.076],[-.14,1.04,.134]];
  const c=teinte('#78522e');
  for(const [j,[X,Y,Z]] of trajet.entries()){
    const k=adoucir(6,10,j)*adoucir(19,15,j);
    for(const s of [-1,1]){
      const i=suivant++,x=X+s*(.014-.003*k),y=Y-s*.009*k;
      const q=devant(x,y),z=j>=6&&j<=17?min(Z??0,q.z-.010):Z;
      p.set([x,y,z],i*3);matieres[i]=6;lisere[i]=2;
      couleurs.set(c,3*i);
      const a=adoucir(0,8,j)*Math.PI;
      no.set([0,sin(a),cos(a)],3*i);
      const f=adoucir(1.23,1.1,Y);
      osJeu.set([RANG.torse,RANG.ventre,RANG.bassin,0],4*i);
      poids.set([1-f,.72*f,.28*f,0],4*i);
    }
    const i=suivant-2;
    if(j)faces.push([i-2,i-1,i],[i-1,i+1,i]);
  }
  return suivant;
}


// Réserver un couloir à la main au repos, même entre deux plis.
// Tenir compte de la saillie du pouce et de la pente du bras nu.
export function degager(d,profil){
  const {p,couture,matieres,repos}=d;
  const {abs,min,max,sign}=Math;
  const lisse=(a,b,x)=>{const u=max(0,min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
  let main=.30,bras=.30,poignet=.30;
  for(let i=0;i<matieres.length;i++){
    const x=abs(p[3*i]),y=p[3*i+1];
    if(couture[3*i]||matieres[i]!==16||x<.065)continue;
    if(y>.63&&y<.945)main=min(main,x);
    if(y>.869&&y<.946)poignet=min(poignet,x);
    if(y>=.945&&y<=1.24)bras=min(bras,x);
  }
  for(let i=0;i<matieres.length;i++){
    const k=3*i,x=p[k],y=p[k+1],z=p[k+2],zone=couture[k];
    if(![1,3,4,10].includes(zone)||y<.45||y>1.41)continue;
    const marge=zone===1?0:.008;
    const bas=lisse(1.18,1.042,y)*lisse(.47,.67,y);
    const haut=lisse(.87,1,y)*lisse(1.37,1.308,y);
    const espace=mixer(main,poignet,lisse(.86,.99,y));
    const limite=min(.29+bas*(espace-.303),.29+haut*(bras-.309))+marge;
    const epaisseur=lisse(.16,.095,abs(z));
    const a=abs(x),q=max(0,a-limite+.014);
    p[k]=repos[4*i]=sign(x)*(a-epaisseur*q*q/(q+.014));
    if(profil==='boulanger'&&z<-.135){
      p[k+2]=repos[4*i+2]=z+(-.135-z)*.79*lisse(1.45,1.29,y)*lisse(.74,1.01,y);
    }
  }
}
