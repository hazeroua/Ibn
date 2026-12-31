// Visibilité du ciel à courte portée dans la pose de coupe. Les rayons
// trop longs (bras devant une robe, pans écartés) ne laissent pas d'empreinte.
// Le résultat voyage dans la couleur du sommet, même au dernier niveau.
export function ombrer({p,no,couleurs,matieres,couture},index,n) {
  const cote=896, taille=1.28, pas=cote/taille, directions=36;
  const profondeur=new Float32Array(cote*cote);
  const x=new Float32Array(n), y=new Float32Array(n), z=new Float32Array(n);
  const manque=new Float32Array(n), total=new Float32Array(n);
  for(let j=0;j<directions;j++){
    const b=2*(j+0.5)/directions-1, r=Math.sqrt(1-b*b), angle=j*2.399963;
    const u=Math.cos(angle), v=Math.sin(angle), a=r*u, c=r*v;
    profondeur.fill(-2);
    for(let i=0;i<n;i++){
      const X=p[3*i],Y=p[3*i+1]-1.265,Z=p[3*i+2];
      x[i]=(X*v-Z*u)*pas+cote/2;
      y[i]=((X*u+Z*v)*b-Y*r)*pas+cote/2;
      z[i]=a*X+b*Y+c*Z;
    }
    for(let f=0;f<index.length;f+=3){
      const i=index[f], k=index[f+1], l=index[f+2];
      if(matieres[i]===19) continue;
      const X=x[i], Y=y[i];
      const x0=Math.max(0,Math.ceil(Math.min(X,x[k],x[l])));
      const x1=Math.min(cote-1,Math.floor(Math.max(X,x[k],x[l])));
      if(x0>x1) continue;
      const y0=Math.max(0,Math.ceil(Math.min(Y,y[k],y[l])));
      const y1=Math.min(cote-1,Math.floor(Math.max(Y,y[k],y[l])));
      const ux=x[k]-X,uy=y[k]-Y,vx=x[l]-X,vy=y[l]-Y;
      const det=ux*vy-uy*vx;
      if(Math.abs(det)<1e-6) continue;
      const ds=vy/det,dt=-uy/det;
      const h=z[i], hs=z[k]-h, ht=z[l]-h;
      for(let ligne=y0;ligne<=y1;ligne++){
        let s=((x0-X)*vy-(ligne-Y)*vx)/det;
        let t=((ligne-Y)*ux-(x0-X)*uy)/det;
        for(let m=ligne*cote+x0,fin=ligne*cote+x1;m<=fin;m++,s+=ds,t+=dt){
          if(s<0||t<0||s+t>1) continue;
          const d=h+s*hs+t*ht;
          if(d>profondeur[m]) profondeur[m]=d;
        }
      }
    }
    for(let i=0;i<n;i++){
      const k=3*i;
      if(p[k+1]<0.67) continue;
      const face=no[k]*a+no[k+1]*b+no[k+2]*c;
      if(face<0.08) continue;
      const poids=face*(1+0.38*b);
      total[i]+=poids;
      const e=profondeur[Math.round(y[i])*cote+Math.round(x[i])]-z[i];
      if(e>0.0013/face && e<0.115) manque[i]+=poids/(1+e*e*240);
    }
  }
  // Diffusion sur la surface, sans propager une ombre au-delà d'une couture.
  const ombre=new Float32Array(n), somme=new Float32Array(n), voisins=new Uint16Array(n);
  for(let i=0;i<n;i++) ombre[i]=manque[i]/(total[i]||1);
  for(let f=0;f<index.length;f+=3){
    for(let j=0;j<3;j++){
      const i=index[f+j];
      somme[i]+=ombre[index[f+(j+1)%3]]+ombre[index[f+(j+2)%3]];
      voisins[i]+=2;
    }
  }
  for(let i=0;i<n;i++){
    if(matieres[i]===19) continue;
    const peau=Math.round(matieres[i])===16;
    const force=peau ? 0.63 : couture[3*i]===7 ? 0.76 : 0.58;
    const q=Math.min(peau ? 0.17 : 1,force*(0.56*ombre[i]+0.44*somme[i]/(voisins[i]||1)));
    couleurs[3*i]*=1-q*(peau ? 0.89 : 1);
    couleurs[3*i+1]*=1-q;
    couleurs[3*i+2]*=1-q*(peau ? 1.05 : 0.92);
  }
}
