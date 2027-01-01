// Coupe commune aux nappes des décors et du bâti. t part de la perche.
// Le décalage d'un pli est commun aux deux pans, pour éviter de les croiser.
export function tombe(u,t,phase,largeur,rayon=.013,frequence=18) {
  const biais=.082*Math.sin(phase*3.6), serrage=Math.sin(u*Math.PI);
  const q=phase+u*frequence+1.24*Math.sin(u*6+phase)+1.2*t*(u-.5);
  const plis=Math.sin(q)+.20*Math.sin(q*2.15);
  return {
    x:t*biais+.017*t*Math.sin(5*t+phase+u),
    y:-.053*serrage*Math.min(1,5*t)-t*(.037*Math.sin(u*8+phase)+.025*plis+1.6*biais*(u-.5)),
    z:(.003+.043*Math.sqrt(t)+.021*t)*plis+.044*t*t*Math.sin(phase),
    ep:rayon+.023*t,
    largeur:largeur*(.948+.047*Math.sin(phase))
  };
}
