// Une mèche est un ruban opaque cambré, effilé et visible des deux côtés.
// Attache barycentrique sur une face de la peau, aussi pour la pose assise.
import { Vector3 as V, Triangle } from '../../../vendor/three/three.module.js';
const {min,max,sin}=Math;
export function peigne(v,faces,origine,chien) {
  const peau=faces.length;
  const tri=new Triangle(), tmp=new V(), cible=new V();
  let rang=0;
  function meche(x,y,z,dx,dy,dz,largeur,bombe=12) {
    cible.set(x,y,z);
    let r=Infinity,f,b=new V();
    for(let i=0;i<peau;i++) {
      const t=faces[i];
      tri.set(v[t[0]].p,v[t[1]].p,v[t[2]].p);
      tri.closestPointToPoint(cible,tmp);
      const d=cible.distanceToSquared(tmp);
      if(d<r){f=t;r=d;tri.getBarycoord(tmp,b)}
    }
    const poids=b.toArray(), k=f[poids.indexOf(max(...poids))];
    function vecteur(cle) {
      return f.reduce((p,j,i)=>p.addScaledVector(v[j][cle],poids[i]),new V());
    }
    function valeurs(cle) {
      return v[k][cle].map((_,l)=>f.reduce((p,j,i)=>p+v[j][cle][l]*poids[i],0));
    }
    const p=vecteur('p'),n=vecteur('n').normalize(),w=valeurs('w'),c=valeurs('c');
    const q=chien?vecteur('q'):p,m=chien?vecteur('assis').normalize():n;
    const d=new V(dx,dy,dz).multiplyScalar((chien?.76:.93)+.14*sin(++rang*7.14));
    const l=new V().crossVectors(n,d).normalize().multiplyScalar(largeur*1.35);
    const debut=v.length;
    for(const [t,h,relief,teinte] of [[-.12,-1,-9,.82],[-.12,1,-9,.86],[.47,-.67,bombe*.64,.98],
      [.39,.71,bombe*.7,1.01],[1,.16*sin(rang),bombe*.18,1.02]]) {
      const a=p.clone().addScaledVector(d,t).addScaledVector(l,h).addScaledVector(n,relief);
      const assise=q.clone().addScaledVector(d,t).addScaledVector(l,h).addScaledVector(m,relief);
      if(chien) {
        assise.y=max(1,assise.y);
        if(w[3]>.3 || p.z<0&&w[2]>.2) {
          assise.y=max(1,q.y+(assise.y-q.y)*.45);
          assise.z-=t*23;
        }
      }
      const normale=n.clone().addScaledVector(l,h*.003).normalize();
      v.push({p:a,q:assise,n:normale,assis:m,w,c:c.map(x=>min(1,x*teinte)),uv:chien?null:[0,0],os:0});
      origine.push(origine[k]);
    }
    for(const t of [[0,1,2],[2,1,3],[2,3,4]]) {
      const indices=t.map(j=>j+debut);
      faces.push(indices,[...indices].reverse());
    }
  }
  return meche;
}
