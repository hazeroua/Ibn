// Silhouette de face, ligne du profil et arcade. Les mesures sont en millimètres.
const patrons = [
  ['homme1', 'homme4', 2, 1, -3, 3], ['homme2','homme5',-2,2,2,0],
  ['homme3','homme1',0,4,-1,4], ['homme4','homme2',3,-3,3,-2],
  ['homme5','homme3',-1,2,-2,1], ['savant','homme1',1,1,1,-1],
  ['vieil_ibn','homme3',-2,2,1,3], ['vieux_rachid','savant',3,-1,1,0],
  ['jeune_rachid','homme4',1,-1,0,2], ['jeune_ibn','homme1',0,-2,-1,-1],
  ['femme1','femme3',0,1,1,-2], ['femme2','femme1',-1,3,-2,2],
  ['femme3','femme2',1,-2,1,1], ['femme1','femme2',2,-1,-2,3],
  ['femme2','femme3',-2,0,2,-2], ['femme3','femme1',0,2,-1,1]
];
const profils = {
  marchand:[0,1,2,3], boulanger:[2,4,0,1], porteur:[1,3,4,0],
  forgeron:[4,1,0,3], paysan:[3,0,1,4], ancien:[6,5,7,2], lettre:[5,7,2,6],
  apprenti:[8,9,0,3], garcon:[9,8,1,0], fillette:[10,14,12,11],
  mere:[11,13,14,15], tisseuse:[10,15,11,13], porteuse:[12,10,15,14]
};
const palette = ['#493029','#704939','#98694f','#bc906f','#cea887','#815440',
  '#a97759','#b68562','#58392f','#925e46','#c29475','#754839','#ac7657'];
const barbes = {
  ancien:['longue','pleine','collier','longue'], lettre:['pleine','bouc','longue','courte'],
  forgeron:['pleine','courte','moustache','collier'], boulanger:['collier','courte',null,'moustache'],
  marchand:['courte','pleine','bouc',null], porteur:[null,'courte','moustache','collier'],
  paysan:['moustache','collier','courte','pleine']
};

export function dessiner(t,g,nom,variante,habit,graine) {
  t.heros=true;
  const v=t.visage;
  const hasard=k=>{const x=Math.sin(graine*33.19+72.43*k)*43758.54; return x-Math.floor(x);};
  const enfant=v.forme.match(/enfant:[^,]*/)?.[0];
  const [a,b,arete,joues,pointe,menton]=patrons[profils[nom]?.[variante]??9];
  const part=Math.round(64+30*hasard(4));
  const gras=g ? g.poidsVisage*3 : 0;
  v.forme=g ? a+':'+part+','+b+':'+(100-part)+'/arete:'+arete+',joues:'+joues+
    ',pointe:'+pointe+',menton:'+menton+',gras:'+gras+',long:'+(8*hasard(6)-4)+
    ',machoire:'+(9*hasard(7)-4.5)+',nez:'+(6*hasard(8)-3)+',narines:'+(3*hasard(9)-1.5)+
    ',pommettes:'+(5*hasard(10)-2)+(enfant ? ','+enfant : '') : 'jeune_ibn:100/menton:1.2,arete:0.6,pommettes:1.2';
  v.age=g ? Math.min(1,Math.max(0,(g.ans-20+10*hasard(11)-5)/55)) : 0;
  v.arc=hasard(12);
  v.pli=1.5*hasard(13);
  v.joue=8*hasard(14)-4;
  v.bouche=g ? 21.5+6.5*hasard(15) : 23;
  v.epaisseur=g ? 3*hasard(16)-1.5 : -0.3;
  // Inclinaison du regard au repos et forme de la paupière, indépendantes du geste.
  v.fente=g ? 6.65+1.25*hasard(17)-0.15*v.age : 7.05;
  v.pente=g ? 1.65*hasard(18)-0.32 : 0.53;
  v.amande=g ? 0.66+0.38*hasard(19) : 0.78;
  v.sourcil=g ? 0.74+0.44*hasard(20) : 1.04;
  v.coins=g ? 1.9*hasard(21)-0.7 : 0.38;
  if(nom==='mere'){
    v.forme+=',larg:3.2,mentl:1.6,arcade:1.1';
    v.pente=-0.35;
    v.bouche=25.8;
    v.coins=0.85;
  } else if(nom==='tisseuse'){
    v.forme+=',mentl:-2.2,long:3.4,larg:-1.6';
    v.pente=1.25;
    v.sourcil=0.8;
  } else if(nom==='ancien'){
    v.pente=-0.38;
    v.coins=0.7;
  } else if(nom==='porteur'){
    v.forme+=',mentl:2.5,aile:1.8';
    v.sourcil=1.12;
  }
  v.cou=nom==='forgeron'?59: g?48+5*g.poidsVisage+4*g.muscleVisage:46;
  v.rides=[nom==='forgeron'&&variante===1?2:graine%2, v.age*0.68];
  t.barbe=barbes[nom]?.[variante]??null;
  t.poil=v.age>0.77?'#72685e':v.age>0.57?'#493b34':'#30201b';
  t.peau=!g?'#a77b5d':nom==='porteuse'&&!variante?'#704939':palette[Math.floor(hasard(3)*palette.length)];
  t.iris=['#40281b','#32211a','#563a21','#38251c'][variante];
  if(!g) return;
  if(nom==='forgeron'){
    t.gilet=null;
    t.tache={couleur:'#362925',force:0.39,doigts:true};
  }
  if(nom==='boulanger') t.tache={couleur:'#c2a789',force:0.23};
  if (habit !== 'burnous') t.burnous = null;
  if (habit === 'ample' || habit === 'robe') t.ceinture = null;
  if (habit === 'tablier') t.gilet = null;
  if (t.burnous) t.burnous.capuche = 'basse';
  if (t.coiffe?.type === 'voile') {
    t.coiffe.couleur = habit === 'haik' ? ['#d3bf9e','#bda685','#e3d3b5','#c6b59d'][variante] :
      ['#903e38','#326268','#aa733f','#454d65'][variante];
  }
  const ouvrage = ['forgeron','porteur','paysan','apprenti'].includes(nom);
  t.robe.etoffe = ouvrage ? 'laine' : variante % 2 ? 'coton' : 'lin';
  t.robe.sale = ouvrage ? 1.55 : 0.37;
  t.robe.fente ??= 'col';
  if (t.coiffe) t.coiffe.etoffe = variante % 2 ? 'coton' : 'lin';
  // Le poignet et les trois phalanges sont à la cote du squelette du jeu.
  t.mains = 1;
}

