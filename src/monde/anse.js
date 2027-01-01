// Ruban de terre étiré entre col et épaule. La section ovale
// s'écrase et s'évase là où les doigts l'appliquent contre la panse.
export function anse(col,epaule,haut,bas,saillie,sommet,n=16,m=8){
  const arc=[
    [col-.023,haut-.016],[col+.023,sommet-.021],[saillie+.046,sommet+.03],
    [saillie,bas+.092],[saillie-.022,bas+.01],[epaule+.04,bas+.039],[epaule-.022,bas-.015]
  ];
  const pt=t=>{
    const j=t<=.55?0:3, u=j?(t-.55)/.45:t/.55,v=1-u;
    return [0,1].map(k=>arc[j][k]*v**3+3*arc[j+1][k]*v*v*u+3*arc[j+2][k]*u*u*v+arc[j+3][k]*u**3);
  };
  return Array.from({length:n+1},(_,i)=>{
    const t=i/n,[r,y]=pt(t),a=pt(t-.001),b=pt(t+.001);
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]),x=-Math.sin(angle),h=Math.cos(angle);
    const soudure=Math.pow(Math.abs(2*t-1),5);
    const ep=.013+.011*soudure, largeur=.033+.032*soudure;
    return Array.from({length:m},(_,j)=>{
      const u=2*Math.PI*j/m,q=Math.cos(u),s=Math.sin(u);
      const k=.74*soudure;
      return [r+x*ep*q,y+h*ep*q,largeur*s,x*q*(1-k)+k,h*q*(1-k)+(t>.5?.76:-.14)*k,s*ep/largeur];
    });
  });
}
