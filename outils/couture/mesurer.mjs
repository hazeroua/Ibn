import { ouvrir, composer } from '../makehuman.mjs';
import { GENS, HEROS } from '../../jeu/corps/outils/gens.mjs';
import { mannequin, section } from '../../jeu/corps/outils/mannequins.mjs';
import { OS } from '../../jeu/corps/outils/squelette.mjs';
import { pathToFileURL } from 'node:url';

export const costumes = [
  { corps:'marchand', tenue:'burnous', patron:'jebba', laine:'cead78', dessus:'52302e', bande:'713426', fil:'d39d55', largeur:.572, bas:1.174, port:'ouvert' },
  { corps:'porteuse', tenue:'haik', patron:'robe', laine:'29535a', dessus:'d2b88e', bande:'9a4b30', fil:'edbd72', largeur:.506, bas:1.065, port:'voile' },
  // Tuniques de travail, chausses amples et dessus de métier.
  { corps:'porteur', tenue:'ceinte', patron:'tunique', laine:'af8552', dessus:'364c5c', bande:'693428', fil:'cda465', largeur:.625, bas:.806, ourlet:.589, port:'gilet', seroual:'605343', fibre:1 },
  { corps:'boulanger', tenue:'tablier', patron:'tunique', laine:'d6c5a1', dessus:'aa8356', bande:'76462e', fil:'bf9459', largeur:.71, bas:.948, ourlet:.45, port:'tablier', seroual:'73503a', fibre:2 },
  { corps:'paysan', tenue:'ceinte', patron:'tunique', laine:'838550', dessus:'ad8645', bande:'583629', fil:'c6ac72', largeur:.507, bas:.767, ourlet:.542, port:'simple', seroual:'64543c', fibre:1 },
  { corps:'forgeron', tenue:'tablier', patron:'tunique', laine:'606766', dessus:'74432b', bande:'402020', fil:'bc8953', largeur:.645, bas:.837, ourlet:.51, port:'cuir', seroual:'483931', fibre:1 },
  { corps:'apprenti', tenue:'ceinte', patron:'tunique', laine:'984633', dessus:'654235', bande:'40302c', fil:'d99d57', largeur:.483, bas:.723, ourlet:.642, port:'capuchon', seroual:'56575b', fibre:2 },
  // Robes droites, port de la cape et des voiles.
  { corps:'ancien', tenue:'burnous', patron:'jebba', laine:'978567', dessus:'344954', bande:'482f22', fil:'96784f', largeur:.495, bas:.951, ourlet:.185, port:'ferme', ceint:false },
  { corps:'lettre', tenue:'burnous', patron:'jebba', laine:'b9a784', dessus:'773937', bande:'3d3028', fil:'dda451', largeur:.558, bas:1.035, ourlet:.194, port:'rejete', cape:.928 },
  { corps:'tisseuse', tenue:'foulard', patron:'robe', laine:'933e36', dessus:'be883f', bande:'473e36', fil:'e5bb72', largeur:.568, bas:1.052, ourlet:.189, port:'foulard', fibre:1 },
  { corps:'mere', tenue:'haik', patron:'robe', laine:'546553', dessus:'d4c6a9', bande:'5c4936', fil:'a27f51', largeur:.677, bas:1.17, ourlet:.126, port:'haik', ceint:false, traine:.429, jet:.142, drap:.406 },
  { corps:'garcon', tenue:'ceinte', patron:'tunique', laine:'44697b', dessus:'93613e', bande:'905233', fil:'caa264', largeur:.492, bas:.74, ourlet:.484, port:'simple', seroual:'a08862', fibre:2 },
  { corps:'fillette', tenue:'foulard', patron:'robe', laine:'b67836', dessus:'804138', bande:'793727', fil:'e4bc82', largeur:.485, bas:.942, ourlet:.218, port:'foulard', fibre:2, ceint:false },
  { corps:'heros', tenue:'burnous', patron:'jebba', laine:'a3977f', dessus:'33424e', bande:'4a302b', fil:'ae8e58', largeur:.559, bas:1.117, ourlet:.192, port:'cavalier', cape:1.101, cuir:'5f4529' }
];

// Seules les pièces d'apparat reçoivent un fil contrasté. La teinte du
// col et la teinte du lien peuvent différer même s'ils viennent du même lé.
const liens = {
  marchand:['etoffe','813929'], porteuse:['etoffe','a34d30'], porteur:['corde','996f41'],
  boulanger:['corde','87634a'], paysan:['corde','97704d'], forgeron:['cuir','583824'],
  apprenti:['cuir','815537'], lettre:['cuir','593522'], garcon:['corde','986449'],
  heros:['cuir','633928']
};
for(const c of costumes){
  c.cle=c.corps;
  c.galon=['marchand','lettre','ancien','mere'].includes(c.corps);
  [c.lien,c.teinte_lien]=liens[c.corps]||['sans',c.bande];
  if(c.lien==='sans')c.ceint=false;
}
const autre=(profil,nom,options)=>{
  const fiche=costumes.find(p=>p.corps===profil);
  costumes.push({...fiche,...options,cle:profil+'_'+nom,second:true});
};
autre('marchand','ville',{tenue:'ample',port:'simple',laine:'8e5139',bande:'572822',fil:'c79a5e',bas:1.034,ceint:false,lien:'sans'});
autre('porteur','marche',{tenue:'tablier',port:'tablier',laine:'526268',dessus:'98663c',ourlet:.5,lien:'cuir',teinte_lien:'59432e'});
autre('paysan','berger',{tenue:'burnous',port:'ouvert',laine:'ad926d',dessus:'674534',cape:.957,ourlet:.521,lien:'etoffe',teinte_lien:'574136'});
autre('porteuse','simple',{tenue:'foulard',port:'foulard',laine:'944433',dessus:'b8a382',ceint:false,lien:'sans',ourlet:.174,bas:.997});
autre('apprenti','atelier',{tenue:'ample',port:'simple',laine:'487375',ourlet:.564,lien:'corde',teinte_lien:'a27b4f'});

function original(nom) {
  const mh=ouvrir(process.env.MH_DATA), p=composer(mh,(nom==='heros'?HEROS:GENS[nom]).m);
  const liste=mh.base.groupes.get('body'), hauteurs=liste.map(i=>p[3*i+1]);
  const bas=Math.min(...hauteurs), k=1.75/(Math.max(...hauteurs)-bas);
  const joint=n=>mh.os(p,n+'.L').tete.map((v,i)=>k*(v-(i==1?bas:0)));
  const os=['upperarm01','lowerarm01','wrist'].map(joint);
  const longueurs=os.slice(1).map((q,i)=>Math.hypot(...q.map((x,j)=>x-os[i][j])));
  const pts=liste.map(i=>[k*p[3*i],k*(p[3*i+1]-bas),k*p[3*i+2]]);
  // Repère de la clavicule abaissée sur le squelette commun.
  const cl=joint('clavicle');
  const appui=cl[1]-(os[0][0]-cl[0])*Math.sin(.2)+(os[0][1]-cl[1])*Math.cos(.2);
  return {os,longueurs,pts,appui,hanche:joint('upperleg01')};
}
function dimensions(l) {
  return [0,1,2].map(j=>{
    const a=l.map(p=>p[j]);return [Math.min(...a),Math.max(...a)];
  });
}
const mm=q=>q.map(v=>Math.round(v*1000)).join(' ');
export function comparer(nom) {
  const ref=original(nom), h=mannequin(nom), repos=h.repos;
  const dansJeu=[9,10,12].map(i=>Array.from(repos.slice(3*i,3*i+3)));
  console.log(nom,'mm, échelle rig 1750, longueurs bras/avant-bras origine, jeu',mm(ref.longueurs),
    mm(dansJeu.slice(1).map((v,i)=>Math.hypot(...v.map((q,j)=>q-dansJeu[i][j])))));
  console.log('origine épaule coude poignet hanche',...ref.os.map(mm),mm(ref.hanche),'jeu',...dansJeu.map(mm));
  // Intersection des mêmes triangles, en excluant les bras par leurs poids
  // plutôt que par une largeur fixe. Les deux contours restent numériques.
  const profil={...h,p:Float32Array.from(ref.pts.flat())};
  if(profil.p.length!==h.p.length)throw Error('Correspondance anatomique perdue');
  const main=[...Array(h.n).keys()].filter(i=>h.osJeu[4*i]>=33+3&&h.osJeu[4*i]<52);
  function diametre(pts){
    let d=0;
    for(const i of main)for(const j of main)if(j>i)
      d=Math.max(d,Math.hypot(...[0,1,2].map(a=>pts[3*i+a]-pts[3*j+a])));
    return d;
  }
  console.log('étendue main origine / jeu',mm([diametre(profil.p),diametre(h.p)]));
  for(const y of [1.515,1.48,1.45,1.42,1.385,1.33,1.27,1.2,1.12,1.07,1.01,.965,.925,.86]){
    const s=section(h,y).points;
    const yr=y>1.385 ? ref.appui+y-1.385 : ref.hanche[1]+(y-.925)*(y<.925?1:(ref.appui-ref.hanche[1])/.46);
    const a=dimensions(section(profil,yr).points.map(({x,z})=>[x,y,z]));
    const b=dimensions(s.map(({x,z})=>[x,y,-z]));
    console.log(Math.round(y*1000),'face et profil, origine / jeu',mm([a[0][1]-a[0][0],a[2][1]-a[2][0]]),mm([b[0][1]-b[0][0],b[2][1]-b[2][0]]));
  }
  return ref.longueurs;
}

export function charger(fiche){
  const longueurs=comparer(fiche.corps), h=mannequin(fiche.corps);
  const grouper=(t,n)=>Array.from({length:t.length/n},(_,i)=>Array.from(t.slice(i*n,i*n+n)));
  const placer=t=>grouper(t,3).map(([x,y,z])=>[x,y,-z]);
  return {fiche, longueurs, p:placer(h.p), f:grouper(h.index,3), os:grouper(h.osJeu,4),
    poids:grouper(h.poids,4), repos:placer(h.repos), noms:OS.map(o=>o[0])};
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url)
  for(const c of costumes) if(!c.second) comparer(c.corps);
