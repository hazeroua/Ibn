// Une seule coupe du fond à la lèvre, vue des deux côtés de la margelle.
// Les bois prennent appui sur le dallage, indépendamment de la cuve.
import {C,de,ton} from './outils.js';

const pierre=C.pierreClaire, humide=ton(C.pierre,.47);
const chanvre=de(0xa2865c,'laine');
function cuve(m,fin) {
  const bas=ton(C.pierre,.65),eau=de(0x29544f,'oeil');
  eau.m=26;
  if(!fin){
    m.empiler([[0,0,bas],[0,1.8,bas],[.75,1.8,pierre],[.75,1.4,pierre],[.54,1.4,humide],[.54,1.4,eau],[.54,0,eau]]
      .map(([y,l,c])=>({y,lx:l,lz:l,r:l*.067,c:ton(c,1)})),0,0,1);
    return;
  }
  // Cuvelage continu en retrait des joints. Le chant reste mouillé
  // au-dessus du miroir, sous le débord de la dernière assise.
  m.empiler([[0,0,bas],[0,1.76,bas],[.12,1.78,bas],[.15,1.70,C.pierre],
    [.585,1.69,bas],[.66,1.69,bas],[.66,1.402,C.pierre],[.59,1.402,humide],
    [.54,1.402,humide],[.54,1.402,eau],[.54,.99,eau],[.54,0,eau]]
    .map(([y,l,c])=>({y,lx:l,lz:l,r:l*.05,c:ton(c,1)})),0,0,3);
  for(let rang=0;rang<3;rang++)for(let cote=0;cote<4;cote++){
    const levre=rang===2, demi=levre?.908:.871, ep=levre?.225:.14;
    const court=(rang+cote)%2, a=demi-(court?ep:0), n=court?3:4;
    m.pose(0,0,0,cote*Math.PI/2);
    let u=-a;
    for(let j=0;j<n;j++){
      const bruit=Math.sin(cote*7.7+rang*3+j*9.6);
      const v=j===n-1?a:a*(2*(j+1)/n-1)+.067*bruit;
      const tonLocal=ton(levre?pierre:C.pierre,.94+.061*bruit);
      const y=levre?.594:.124+rang*.235;
      const large=ep+.004*bruit;
      m.boite((u+v)/2,y,demi-ep*.5,v-u,levre?.159+.006*bruit:.235,large,
        ton(tonLocal,levre?.69:.64+rang*.10),
        {haut:tonLocal,dessus:ton(tonLocal,1.06),arr:levre?.022+.005*bruit:.013,plein:true});
      u=v;
    }
    m.fin();
  }
}

function treuil(m,fin) {
  const bois=C.boisSombre;
  // Tourillons, joues et fût sur le même axe. Le dernier tour quitte le
  // tambour à la tangente, dans le plan de l'anse.
  m.pose(0,2.4,0,0,0,-Math.PI/2);
  m.tour(0,0,0,[[0,-1.106],[.049,-1.106],[.063,-1.09],[.063,-.88],
    [.079,-.85],[.079,.85],[.063,.88],[.063,1.09],[.049,1.106],[0,1.106]],fin?16:8,bois);
  for(const s of [-1,1]) {
    const x=s*.133;
    m.tour(0,x,0,[[.075,-.023],[.148,-.023],[.166,-.012],[.165,.013],[.15,.023],[.075,.023]],fin?18:8,C.bois);
    if(fin)m.tour(0,s*1.065,0,[[.059,-.014],[.074,-.014],[.074,.014],[.059,.014]],12,C.fer);
  }
  m.tour(0,0,0,[[.078,-.111],[.099,-.111],[.099,.111],[.078,.111]],fin?18:8,chanvre);
  if(fin)for(let k=-4;k<=4;k++)
    m.tour(0,k*.024,0,[[.096,-.012],[.105,-.006],[.105,.005],[.096,.012]],14,ton(chanvre,1+.06*Math.sin(k*7)));
  m.fin();
  m.poutre([.096,2.4,.103],[.096,1.124,.103],.021,chanvre);
}

function seau(m,fin) {
  const n=fin?18:8;
  m.tour(.096,.525,.103,[[0,0],[.143,0],[.185,.345],[.18,.356],[.16,.356],
    [.12,.024,boisHumide()],[0,.024,boisHumide()]],n,C.bois,0,0);
  for(const y of [.062,.279]){
    const r=.148+y*.122;
    m.tour(.096,.525+y,.103,[[r-.008,-.014],[r,-.014],[r+.003,.014],[r-.006,.014]],n,C.fer);
  }
  const pas=fin?16:8;
  let p;
  for(let i=0;i<=pas;i++){
    const a=i*Math.PI/pas,q=[.096+.182*Math.cos(a),.812+.322*Math.sin(a),.103];
    if(p)m.poutre(p,q,.017,C.fer);
    p=q;
  }
  if(fin)for(let i=0;i<4;i++)m.cylindre(.096,1.125+i*.014,.103,.022,.015,8,chanvre);
}
function boisHumide(){return ton(C.boisSombre,.52);}

// Le lien et le sac partagent exactement le contour du resserrement.
export function balle(B,k,i) {
  const toile=de(k,'laine'), h=.54+.034*Math.cos(i*13.4);
  const x=.74+.028*Math.sin(i*7.9),z=.60+.034*Math.sin(i*9.1);
  function corps(m,fin) {
    if(!fin){
      m.empiler([[0,0],[0,.88],[h*.69,1],[h,.85],[h,0]].map(([y,s])=>({
        y:y+.066,lx:s*x,lz:s*z,r:.128*s,c:ton(toile,.6+.4*y/h)})),0,0,1);
      return;
    }
    // Une coupe autour du ballot, resserrée sous les deux tours de corde.
    // Les cordes reprennent exactement les sommets du creux du tissu.
    const rayon=t=>Math.sign(t)*Math.pow(Math.abs(t),.57),N=16;
    const coupe=[[0,.75],[.062,.94],[.195,1],[.36,1.015],[.46,.985],
      [.5,.916],[.54,.98],[.75,1.015],[.895,.96],[.97,.78],[1,.44]];
    const p=(u,v)=>{
      const [t,s]=coupe[v],a=2*Math.PI*u/N;
      const affaisse=t*t*(.025*Math.cos(2*a+i)+.021*Math.sin(a+i*3));
      const b=s*(1+.029*Math.sin(a*3+5*i+t)+.012*Math.cos(6*a+t*7+i));
      return [x*b*rayon(Math.cos(a))*.5+t*.026*Math.sin(i+1),
        .066+h*(t+affaisse),z*b*rayon(Math.sin(a))*.5+t*.022*Math.cos(i)];
    };
    const vec=(a,b)=>a.map((k,j)=>k-b[j]);
    const noeud=(u,v)=>{
      const [a,b,c]=vec(p(u+1,v),p(u-1,v));
      const [d,e,f]=vec(p(u,Math.min(v+1,10)),p(u,Math.max(v-1,0)));
      const n=[e*c-f*b,f*a-d*c,d*b-e*a];
      const k=.58+.42*coupe[v][0]+.043*Math.sin(i+u*5+v*.45)-(v===5?.29:0);
      return {p:p(u,v),n,c:ton(toile,k)};
    };
    for(let u=0;u<N;u++){
      for(let v=0;v<10;v++){
        const a=[noeud(u,v),noeud(u+1,v),noeud(u+1,v+1),noeud(u,v+1)];
        m.pan(...a.map(q=>q.p),...a.map(q=>q.n),...a.map(q=>q.c));
      }
      for(const v of [0,10]){
        const a=noeud(u,v),b=noeud(u+1,v),n=[0,v?1:-1,0];
        m.facette(a.p,b.p,[0,.066+(v?h:0),0],a.n,b.n,n,a.c,b.c,a.c);
      }
      // Deux brins de chanvre torsadés, jamais une ceinture flottante.
      const fil=(j,dy)=>{
        const [X,Y,Z]=p(j,5);
        return [X*1.028,Y+dy,Z*1.028];
      };
      for(const dy of [-.006,.006])m.poutre(fil(u,dy),fil(u+1,dy),.014,ton(chanvre,dy>0?.95:.73));
    }
    const [X,Y,Z]=p(3,5);
    m.poutre([X-.025,Y-.014,Z*1.03],[X+.031,Y+.015,Z*1.04],.034,chanvre);
    m.poutre([X,Y,Z*1.04],[X+.048,Y-.096,Z*1.135],.012,chanvre);
  }
  B.d.seul(m=>corps(m,true));
  B.d.lointain(m=>corps(m,false));
}

export function puisage(B,x,z) {
  B.pose(x,0,z);
  B.g.seul(m=>cuve(m,true));
  B.g.lointain(m=>cuve(m,false));
  // Quatre appuis périphériques, le fond abaissé et le seau. Ne pas
  // laisser un plan de collision invisible tendu au-dessus de l'eau.
  for(const s of [-1,1]) {
    B.solide(s*.8,0,0,.2,.75,1.8);
    B.solide(0,0,s*.8,1.4,.75,.2);
    B.bloc(s*.978,0,0,.154,2.545,.177,C.bois,{haut:C.boisClair,arr:.018});
    B.g.boite(s*.978,.067,0,.192,.16,.22,C.pierre,{arr:.017});
    B.d.boite(s*.978,2.29,0,.165,.19,.19,C.boisSombre,{arr:.014,plein:true});
  }
  B.solide(0,0,0,1.4,.54,1.4);
  B.rond(.096,.54,.103,.181,.37);
  B.g.seul(m=>{treuil(m,true);seau(m,true);});
  B.g.lointain(m=>{treuil(m,false);seau(m,false);});
  B.fin();
}
