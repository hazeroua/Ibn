// Dépouillement des deux paires, sans retenir le passage le plus favorable.
// node jeu/outils/bilan_affichage.mjs
import fs from 'node:fs'
import path from 'node:path'
const dossier = '.moteur/revue/affichage/budget'
const lire = nom=>fs.readFileSync(path.join(dossier,nom),'utf8')
const ecrire = (nom,s)=>fs.writeFileSync(path.join(dossier,nom),s+'\n')
const qualites = ['Légère','Normale','Belle','Très belle','Ultra']
const vues = ['place','souk','toits','route','second']
const fmt = (n,k=2)=>n.toLocaleString('fr-FR',{minimumFractionDigits:k,maximumFractionDigits:k})
const entier = n=>fmt(n,0)
const max = (t,i)=>Math.max(...t.map(l=>l[i]))
const min = (t,i)=>Math.min(...t.map(l=>l[i]))
const moyenne = (t,i)=>t.reduce((s,l)=>s+l[i],0)/t.length
const resume = [], etapes=[], pics=[], detail=[], bruts=[], demarrages=[]
const resultats = []
const titre = '|Niveau|Triangles A → B|B/A|Appels A → B|B/A|'
const regle = '|:--|--:|--:|--:|--:|'
function charger(version,q,tour) {
  const fichier = version+'mesure'+tour+'-'+q
  const txt = lire(fichier+'.txt')
  const ms = +txt.match(/module ville .*?(\d+) ms/)[1]
  const lignes = lire(fichier+'-temps.csv').trim().split('\n').slice(1).map(l=>{
    const v=l.split(';')
    return [v[0],...v.slice(1).map(Number)]
  })
  for(const [i,vue] of vues.entries()){
    const t=lignes.filter(l=>l[0]===vue)
    if(t.length!==(i>=3?90:54))throw Error(fichier+' '+vue)
    const p=t.find(l=>l[2]===max(t,2))
    const compilation=[7,8,9].map(k=>max(t,k)-min(t,k))
    const stats=[moyenne(t,5),moyenne(t,6),moyenne(t,4),moyenne(t,3),max(t,16),1000/moyenne(t,2),max(t,2),
      min(t,15),max(t,15),...compilation,max(t,10),max(t,11),p[1],p[12],p[13],p[14],p[3]]
    bruts.push([qualites[q],version,tour,vue,ms,...stats.map(v=>Number(v.toFixed(3)))].join(';'))
    if(i>=3) pics.push('|'+[qualites[q],version+tour,vue,fmt(min(t,15),1),fmt(p[2]),t.filter(l=>l[2]>33).length,
      compilation.join(' / '),fmt(max(t,10)/1000),fmt(max(t,11)/1000),[12,13,14].map(k=>fmt(p[k])).join(' / ')].join('|')+'|')
  }
  return {ms,lignes}
}
function rapport(nom,a,b) {
  const c=[nom]
  for(const k of [5,6]){
    const x=moyenne(a,k),y=moyenne(b,k)
    c.push(entier(x)+' → '+entier(y),fmt(y/x,3))
  }
  return '|'+c.join('|')+'|'
}
for(let q=0;q<5;q++) {
  if(!fs.existsSync(path.join(dossier,'Bmesure2-'+q+'-temps.csv')))continue
  const p = ['A','B'].map(v=>[1,2].map(t=>charger(v,q,t)))
  const [a,b]=p.map(s=>s.flatMap(o=>o.lignes.filter(l=>l[0]!=='second')))
  const [r,s]=p.map(s=>s.flatMap(o=>o.lignes.filter(l=>l[0]==='second')))
  const nom = qualites[q]
  resume.push(rapport(nom,a,b))
  for(const vue of vues.slice(0,4))etapes.push(rapport(nom+' · '+vue,a.filter(l=>l[0]===vue),b.filter(l=>l[0]===vue)))
  const couple=(x,y,n=2)=>fmt(x,n)+' → '+fmt(y,n)
  detail.push('|'+[nom,couple(moyenne(a,4),moyenne(b,4)),couple(moyenne(a,3),moyenne(b,3)),couple(max(a,16),max(b,16),1),
    couple(1000/moyenne(a,2),1000/moyenne(b,2),1),couple(max(r,2),max(s,2)),s.filter(l=>l[2]>33).length].join('|')+'|')
  demarrages.push('|'+[nom,...[0,1].flatMap(t=>p.map(v=>entier(v[t].ms))),fmt((p[1][0].ms+p[1][1].ms)/(p[0][0].ms+p[0][1].ms),3)].join('|')+'|')
  resultats.push({nom,triangles:[moyenne(a,5),moyenne(b,5)],appels:[moyenne(a,6),moyenne(b,6)],
    ville:p.map(x=>x.map(l=>l.ms)),pire:[max(r,2),max(s,2)],plus33:s.filter(l=>l[2]>33).length})
}
console.log(resume.join('\n')+'\n'+detail.join('\n')+'\n'+demarrages.join('\n'))
ecrire('Mesures.csv',['niveau;version;passage;trajet;ville_ms;triangles;appels;cpu_ms;gpu_ms;textures_Mio;ips;pire_ms;v_min;v_max;compil_surface;compil_dessin;compil_specialisation;semis_max_us;sol_max_us;image_lente;physique_ms;traitement_ms;dessin_ms;gpu_image_ms',...bruts].join('\n'))
ecrire('Mesures.json',JSON.stringify(resultats,null,2))
ecrire('Mesures.md',[
  '# Quatre trajets, deux paires par niveau','',
  'A désigne la version de départ de cette reprise. B désigne le nouvel affichage. Les scènes finales sont communes. Le journal [Alternance](Alternance.log) contient les empreintes des sources et les heures de passage. [Données par passage](Mesures.csv).','',
  'Godot 4.8, Forward+, 1 920 × 1 080, fenêtre en (−4000, −4000), sans synchronisation verticale. Un seul rendu du banc à la fois, délai maximal de 58 s, sans capture dans les passages de mesure. Chaque niveau garde son échelle de rendu et sa distance par défaut.','',
  'La moyenne porte sur chacune des 504 images par version et par niveau. On compte deux fois 54 images de place, 54 de souk, 54 de toits et 90 de galop vers les Trois Meules. Les compteurs du moteur sont les primitives et appels totaux par image, passes d’ombre comprises. Les rapports divisent les moyennes avant arrondi. Un rapport inférieur à 1 indique une baisse.','',
  titre,regle,...resume,'','## Par trajet','',
  titre,regle,...etapes,'','## Indications sur cette machine partagée','',
  'Les temps dépendent de la charge. Le processeur et le GPU correspondent au rendu de la vue. La mémoire est le maximum de textures signalé par le moteur. La cadence est le nombre total d’images divisé par le temps mural. Le second galop est exclu des quatre moyennes. Sa colonne indique la pire image des deux retours, sans retrait de valeur extrême.','',
  '|Niveau|CPU ms|GPU ms|Textures Mio|i/s|Second galop ms|B > 33 ms|','|:--|--:|--:|--:|--:|--:|--:|',...detail,'',
  '## Montage de la ville en millisecondes','',
  'Le temps du module couvre l’instanciation et la préparation dans la ville après la lecture des ressources demandées. Il ne couvre pas tout le lancement. Le fichier des lots est demandé pendant la lecture du terrain.','',
  '|Niveau|A1|B1|A2|B2|B/A|','|:--|--:|--:|--:|--:|--:|',...demarrages,'',
  '## Chaque galop','',
  'Tous les galops rejouent les poses et les vitesses d’un galop réel enregistré sur la piste, afin de parcourir le même virage même si un passant traverse entre deux prises. La physique, les passants, la conduite et le rendu continuent. Les vitesses sont mesurées après le pas de physique.','',
  'Compilations donne les incréments surface, dessin et spécialisation. Les maxima des semis et du reste du sol mesurent le travail CPU. La dernière colonne découpe la pire image entre fin du rendu précédent et début du traitement, traitement jusqu’au signal de dessin, puis dessin jusqu’au signal de fin. Ces intervalles incluent les attentes et le partage de l’ordinateur. Ils ne mesurent pas isolément la durée du matériel.','',
  '|Niveau|Essai|Galop|Min m/s|Max ms|> 33 ms|Compilations|Semis ms|Sol ms|Découpage ms|','|:--|:--|:--|--:|--:|--:|--:|--:|--:|--:|',...pics
].join('\n'))
