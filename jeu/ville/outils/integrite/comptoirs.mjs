// Retrouver la pose du déballage qui a fourni l'emprise de réservation.
// La collision suit sa rotation réelle et les coupes de sa géométrie.
export function accorder(source,lire){
  const poses=[];
  for(const lot of source.poses){
    if(!lot.pres||lot.court||lot.menu)continue;
    const t=lire(lot.places);
    for(let i=0;i<t.length;i+=16){
      if(Math.abs(t[i+7])>.08)continue;
      poses.push({x:t[i+3]+lot.x,z:t[i+11]+lot.z,a:Math.atan2(t[i+2],t[i+10]),
        k:Math.hypot(t[i+2],t[i+10]),id:lot.f});
    }
  }
  const coupes=new Map();
  function profil(id,h){
    const cle=id+' '+h;
    if(coupes.has(cle))return coupes.get(cle);
    const f=source.formes[id].f,P=lire(f.pos),ind=lire(f.ind);
    const I=new Int32Array(ind.buffer,ind.byteOffset,ind.length),tranches=[];
    // Une coupe entre les pieds d'un banc et un panier à son côté
    // décalait la collision jusque dans la rue. Chercher en premier une
    // planche porteuse, dans le maillage qui possède les montants.
    const dessus=new Map();
    for(let i=0;i<I.length;i+=3) {
      const a=3*I[i],b=3*I[i+1],c=3*I[i+2],y=P[a+1];
      if(Math.abs(y-h)>.11||Math.abs(P[b+1]-y)>.006||Math.abs(P[c+1]-y)>.006)continue;
      const d=(P[b]-P[a])*(P[c+2]-P[a+2])-(P[b+2]-P[a+2])*(P[c]-P[a]);
      if(d<1e-6)continue;
      const k=Math.round(y*100),q=dessus.get(k)??[Infinity,-Infinity,Infinity,-Infinity,y,0];
      for(const j of [a,b,c]) {
        q[0]=Math.min(q[0],P[j]);q[1]=Math.max(q[1],P[j]);
        q[2]=Math.min(q[2],P[j+2]);q[3]=Math.max(q[3],P[j+2]);
      }
      q[5]+=d/2;
      dessus.set(k,q);
    }
    for(const q of [...dessus.values()].sort((a,b)=>b[5]-a[5])) {
      if(q[5]<.15||q[1]-q[0]<.7||q[5]<.65*(q[1]-q[0])*(q[3]-q[2]))continue;
      const r=q.slice(0,5);
      coupes.set(cle,r);
      return r;
    }
    for(const y of [.5*h,.65*h,.75*h]){
      const segments=[];
      for(let j=0;j<I.length;j+=3){
        const q=[];
        for(let e=0;e<3;e++){
          const a=3*I[j+e],b=3*I[j+(e+1)%3];
          if((P[a+1]>y)===(P[b+1]>y))continue;
          const t=(y-P[a+1])/(P[b+1]-P[a+1]);
          q.push(P[a]+t*(P[b]-P[a]),P[a+2]+t*(P[b+2]-P[a+2]));
        }
        if(q.length===4)segments.push(q);
      }
      tranches.push(segments);
    }
    const contour=[];
    for(const axe of [0,1]){
      const bas=[],haut=[];
      for(const segments of tranches){
        let min=Infinity,max=-Infinity;
        for(const q of segments){
          min=Math.min(min,q[1-axe],q[3-axe]);max=Math.max(max,q[1-axe],q[3-axe]);
        }
        for(let i=0;i<17;i++){
          const t=min+(max-min)*(i+.5)/17;
          let m=Infinity,M=-Infinity;
          for(const q of segments){
            const a=q[1-axe],b=q[3-axe];
            if((t>a)===(t>b))continue;
            const x=q[axe]+(q[axe+2]-q[axe])*(t-a)/(b-a);
            m=Math.min(m,x);M=Math.max(M,x);
          }
          if(M>m){bas.push(m);haut.push(M);}
        }
      }
      const quantile=(q,t)=>q.sort((a,b)=>a-b)[Math.floor(q.length*t)];
      contour.push(quantile(bas,.3),quantile(haut,.7));
    }
    // Un centre situé dans le vide entre deux piles ne porte rien.
    // Rechercher la plage d'appui la plus proche sur leurs vraies faces.
    let meilleur=Infinity,appui;
    const [u,U,v,V]=contour;
    if(Number.isFinite(u))for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
      const dx=i*.035,dz=j*.035;
      if(dx*dx+dz*dz>=meilleur)continue;
      const x=(u+U)/2+dx,z=(v+V)/2+dz;
      let haut=0;
      for(let m=0;m<I.length;m+=3){
        const a=3*I[m],b=3*I[m+1],c=3*I[m+2];
        if(x<Math.min(P[a],P[b],P[c])||x>Math.max(P[a],P[b],P[c])||
           z<Math.min(P[a+2],P[b+2],P[c+2])||z>Math.max(P[a+2],P[b+2],P[c+2]))continue;
        const A=P[b]-P[a],B=P[b+2]-P[a+2],C=P[c]-P[a],D=P[c+2]-P[a+2];
        const d=A*D-B*C;
        if(d<=1e-7)continue;
        const r=((x-P[a])*D-(z-P[a+2])*C)/d,t=((z-P[a+2])*A-(x-P[a])*B)/d;
        if(r<0||t<0||r+t>1)continue;
        haut=Math.max(haut,P[a+1]*(1-r-t)+r*P[b+1]+t*P[c+1]);
      }
      if(haut<h*.48||haut>h*1.65)continue;
      const note=dx*dx+dz*dz+(haut-h)**2*.36;
      if(note<meilleur){meilleur=note;appui=[dx,dz,haut];}
    }
    // Une poignée ou une anse haute ne doit pas relever tout l'obstacle.
    if(appui&&appui[2]<h+.05){
      const [x,z,H]=appui;
      contour[0]+=x;contour[1]+=x;contour[2]+=z;contour[3]+=z;
      contour.push(H);
    }
    coupes.set(cle,contour);
    return contour;
  }
  let nombre=0;
  for(const b of source.solides){
    const [x,y,z,l,h,p,a]=b;
    if(Math.abs(y-source.sol)>.01||l<.7||l>3||p>.95||h>1.3||h<.2)continue;
    let choix,meilleur=.056;
    for(const q of poses){
      if(Math.abs(q.x-x)>1||Math.abs(q.z-z)>1||Math.cos(q.a-a)<.96)continue;
      const dx=x-q.x,dz=z-q.z;
      const d=Math.min(...[p*.36/.7-.02,p*.4/.7].map(t=>Math.hypot(dx-Math.sin(a)*t,dz-Math.cos(a)*t)));
      if(d<meilleur){choix=q;meilleur=d;}
    }
    if(!choix)continue;
    const {x:X,z:Z,k,id,a:A}=choix,[u,U,v,V,H]=profil(id,h);
    const L=U-u,P=(V-v)*k;
    if(!(L>l*.55&&L<l*1.6&&P>p*.4&&P<p*1.95))continue;
    const dx=(u+U)/2,dz=(v+V)*k/2,c=Math.cos(A),s=Math.sin(A);
    b[0]=X+c*dx+s*dz;b[2]=Z-s*dx+c*dz;b[3]=L;if(H)b[4]=H;b[5]=P;b[6]=A;
    nombre++;
  }
  console.log('Déballages ajustés',nombre);
}

// L'enveloppe de réservation des étagères ne doit pas servir de mur.
// Trouver les tablettes superposées, dans le repère du fond, et conserver
// son parement extérieur. Aucun décalage d'indice des boîtes existantes.
export function etageres(S,tablettes){
  let fonds=0;
  const ajout=[];
  for(const b of S){
    const [x,y,z,l,h,p,a]=b;
    if(h<2.1||l<1.6||p<.65||p>1.8)continue;
    const c=Math.cos(a),s=Math.sin(a),planches=[];
    for(const t of tablettes){
      const dx=t.x-x,dz=t.z-z;
      if(Math.abs(dx)+Math.abs(dz)>p||Math.abs(dx*c-dz*s)>.06||t.y<y+.5||t.y>y+h)continue;
      let u=Infinity,U=-Infinity,v=Infinity,V=-Infinity;
      for(const [X,Z] of t.points){
        const r=(X-x)*c-(Z-z)*s,d=(X-x)*s+(Z-z)*c;
        u=Math.min(u,r);U=Math.max(U,r);v=Math.min(v,d);V=Math.max(V,d);
      }
      if(U-u<.72*l||U-u>l||V-v<.12||V-v>p*.55||v<.10-p*.5||V>p*.5)continue;
      planches.push({v,V,box:[t.x,t.y,t.z,U-u,t.h,V-v,a]});
    }
    if(planches.length<2||planches.some(t=>Math.abs(t.v-planches[0].v)>.01))continue;
    const delta=planches[0].v-p*.5;
    b[0]+=s*delta*.5;b[2]+=c*delta*.5;b[5]+=delta;
    for(const t of planches)ajout.push(t.box);
    fonds++;
  }
  S.push(...ajout);
  console.log('Fonds de boutiques',fonds,'tablettes',ajout.length);
}
