// Contre-épreuve CPU du déplacement vertex. Le fichier contient les
// extrémités et les rayons émis sur cette image par naturel/tissu.gd et
// Couture. Ne pas déduire une deuxième forme de main du nom des os.
const saturation=x=>Math.min(1,Math.max(0,x));
function lisse(a,b,x){
  const u=saturation((x-a)/(b-a));
  return u*u*(3-2*u);
}
function segment(v,i,bras=false){
  const a=v[i],b=v[i+1],c=v[i+2],x=v[i+4]-a,y=v[i+5]-b,z=v[i+6]-c;
  const h=1/Math.sqrt(z*z+(y-.000001)**2);
  return {a,b,c,x,y,z,r:v[i+3],s:v[i+7],f:1/Math.max(bras?.001:.0001,x*x+y*y+z*z),u:-z*h,w:(y-.000001)*h};
}
function supporter(p,k,q,plus,mode,face){
  const A=p[k]-q.a,B=p[k+1]-q.b,C=p[k+2]-q.c;
  const t=saturation((A*q.x+B*q.y+C*q.z)*q.f);
  const x=A-q.x*t,y=B-q.y*t,z=C-q.z*t;
  const d=face*(y*q.u+z*q.w),r=q.r+(q.s-q.r)*t+plus;
  const h=Math.max(0,x*x+y*y+z*z-d*d)*(.83-.46*Math.max(face<0?1.59*lisse(.28,.80,t)*lisse(.086,.154,Math.abs(q.x)):0,mode< -2.5?1.31*lisse(.57,.90,t):0,.83*lisse(.65,.94,t),lisse(.10,.214,Math.abs(q.x))*lisse(.27,.65,t)));
  if(h>=1.56*r*r||d<=-.178)return;
  const repousse=(1-lisse(.76,1.56,h/(r*r)))*Math.min(.131,Math.max(0,Math.sqrt(Math.max(0,r*r-h*.64))-d))*lisse(-.178,-.083,d);
  const pose=face>0&&mode<0&&mode>=-2.5?lisse(.115,.046,Math.abs(q.y))*lisse(.148,.09,Math.abs(q.x)):0;
  const soutien=face*repousse*(1-pose*lisse(.031,.094,Math.abs(x)));
  p[k+1]+=q.u*soutien;
  p[k+2]+=q.w*soutien;
}
function enfoncement(q,x,y,z,u,v,w){
  x-=q.a;y-=q.b;z-=q.c;
  const t=saturation((x*q.x+y*q.y+z*q.z)*q.f);
  x-=q.x*t;y-=q.y*t;z-=q.z*t;
  const d=x*u+y*v+z*w,l=q.r*q.r,h=x*x+y*y+z*z-d*d;
  if(h>=l*1.65||d<=-.115)return 0;
  const marge=Math.sqrt(Math.max(0,l-h*.64))-d;
  return (1-lisse(.68*l,1.65*l,h))*Math.min(.086,Math.max(0,marge))*lisse(-.115,-.045,d);
}
function manche(p,k,q){
  const A=p[k]-q.a,B=p[k+1]-q.b,C=p[k+2]-q.c;
  const t=saturation((A*q.x+B*q.y+C*q.z)*q.f);
  const x=A-t*q.x,y=B-t*q.y,z=C-t*q.z;
  const f=(q.r+(.041-q.r)*t)/Math.max(.001,Math.sqrt(x*x+y*y+z*z))-1;
  if(f>0){p[k]+=x*f;p[k+1]+=y*f;p[k+2]+=z*f}
}
export function appliquer(m,v,indices){
  if(!m.tons)return;
  const i=v.length-44,mode=v[i+3];
  if(Math.abs(mode)<.5)return;
  const g=segment(v,i+28),d=segment(v,i+36);
  const ag=segment(v,i+4),ad=segment(v,i+16),mg=segment(v,i+8),md=segment(v,i+20);
  mg.r=mg.s;md.r=md.s;
  const p=m.points;
  for(let j=0;j<indices.length;j++){
    const a=indices[j],k=a*3,t=m.pli[2*a],sens=m.pli[2*a+1];
    const flanc=mode===3&&v[i+11]>0;
    if(!flanc&&(t<1.5||t>5.5))continue;
    if(t===2&&sens===0){
      // Même bande cousue que dans cou_habiller.
      if(m.uv[2*a+1]>=.8125&&m.uv[2*a+1]<.824)continue;
      if(m.uv[2*a+1]>.55||p[k+1]<v[i+1]+.21){
        manche(p,k,ag);manche(p,k,ad);
      }
      if(!flanc)continue;
    }
    if(t>=1.5&&g.r>.001&&Math.abs(sens)>=1&&t<3.5){
      if(Math.abs(sens)===2&&mode>0){
        const s=p[k]>v[i]?1:-1,q=s>0?d:g;
        const l=saturation(((p[k]-q.a)*q.x+(p[k+1]-q.b)*q.y+(p[k+2]-q.c)*q.z)*q.f);
        const ecart=s*(p[k]-q.a-l*q.x);
        p[k]+=s*Math.min(.108,Math.max(0,.131-ecart))*lisse(.067,.153,Math.abs(q.x))*lisse(.24,.57,l);
      }
      const plus=t===3?.022:sens===-1?.012+.028*lisse(.11,.18,Math.abs(p[k]<v[i]?g.x:d.x)):0;
      const face=sens===-1?-1:1;
      supporter(p,k,g,plus,mode,face);supporter(p,k,d,plus,mode,face);
    }
    // L'appui enregistré du salut neutralise uniquement nat_recul.
    if(Math.abs(mode)===Math.fround(2.4))continue;
    let x=p[k],y=p[k+1],z=p[k+2],ton=m.tons[a];
    if(flanc){
      if(y>1.3||m.uv[2*a]<0||(m.uv[2*a]<.383&&m.uv[2*a+1]>.556&&m.uv[2*a+1]<.824))continue;
      const s=x>v[i]?1:-1,q=s>0?md:mg,e=s>0?ad:ag;
      const j=s>0?i+20:i+8;
      const plan=Math.max(v[j+3],v[j+7]-.28*y);
      const f=saturation(((y-q.b)*q.y+(z-q.c)*q.z)/Math.max(.0001,q.y*q.y+q.z*q.z));
      const d=Math.hypot(y-q.b-f*q.y,z-q.c-f*q.z);
      e.r=.046;
      p[k]-=s*Math.max(Math.max(0,s*x-plan)*(1-lisse(.096,.174,d)),enfoncement(e,x,y,z,-s,0,0));
      continue;
    }
    if(y>1.53||ton<.25||(ton>=.75&&mode>=0)||(m.uv[2*a]<.382&&m.uv[2*a+1]>.556&&ton<.75))continue;
    const origX=x,origZ=z;
    if(mode===2&&!(m.uv[2*a]>.561||(m.uv[2*a+1]>.556&&m.uv[2*a]>.388))){
      const bas=1-lisse(-.23,.14,y-v[i+1]);
      x-=(x-v[i])*.085*bas;z-=(z-v[i+2])*.22*bas;
    }
    let u=0,h=-1,w=0;
    if(mode>0){
      u=v[i]-x;w=v[i+2]-z;
      h=(v[i+1]-y)*.19-lisse(.16,.34,Math.abs(w))*.24-.001;
      const r=1/Math.sqrt(u*u+h*h+w*w);
      u*=r;h*=r;w*=r;
    }
    const course=Math.max(enfoncement(ag,x,y,z,u,h,w),enfoncement(ad,x,y,z,u,h,w),
      enfoncement(mg,x,y,z,u,h,w),enfoncement(md,x,y,z,u,h,w));
    const dx=x-origX+u*course,dy=h*course,dz=z-origZ+w*course;
    const longueur=Math.sqrt(dx*dx+dy*dy+dz*dz);
    const pression=Math.min(1,(.009+.056*lisse(.04,.085,longueur))/Math.max(.0001,longueur));
    p[k]+=dx*pression;p[k+1]+=dy*pression;p[k+2]+=dz*pression;
  }
}
