// Une volée est une suite de nez parallèles, équidistants et de dénivelé constant.
export function volees(S) {
  const liste = [];
  for (let i=0;i+2<S.length;i++) {
    const [x,y,z,l,h,p,a]=S[i], b=S[i+1], dx=b[0]-x,dz=b[2]-z, dy=b[4]-h;
    const d=Math.hypot(dx,dz);
    if (dy<.08 || dy>.48 || d<.2 || d>1.5 || Math.min(Math.abs(d+.01-l),Math.abs(d+.01-p))>.018) continue;
    let n=1;
    while (i+n<S.length) {
      const q=S[i+n];
      if (Math.hypot(q[0]-x-n*dx,q[2]-z-n*dz)>.04 || Math.abs(q[1]-y)>.006 ||
         Math.abs(q[3]-l)+Math.abs(q[5]-p)>.01 || Math.abs(q[4]-S[i+n-1][4]-dy)>.016 || q[6]!==a) break;
      n++;
    }
    if(n<3) continue;
    const fin=S[i+n-1], X=fin[0]-x,Z=fin[2]-z,L=Math.hypot(X,Z),u=X/L,v=Z/L,g=L/(n-1);
    liste.push({i,n,x:x-u*g/2,y,z:z-v*g/2,u,v,g,l:Math.abs(d-l)<Math.abs(d-p)?p:l,h:fin[4],a});
    i+=n-1;
  }
  return liste;
}

