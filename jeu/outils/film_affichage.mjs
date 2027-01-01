// node jeu/outils/film_affichage.mjs [dossier] [prise A] [prise B]
// Onze photographies par trajet du rendu pour chaque version. Aucun réencodage.
import fs from 'node:fs'
import path from 'node:path'

const racine = process.argv[2] || '.moteur/revue/affichage/budget'
const prises = process.argv.slice(3,5)
if (prises.length !== 2) prises.splice(0,2,'Aplan1','Bplan1')
const fichier = nom => path.join(racine,nom)
const scenes = ['souk','est','route']
const noms = ['Dans le souk','Rue est','Vers les Trois Meules']
if(prises.every(id=>fs.existsSync(fichier(id+'-2-chemin-00.jpg')))) {
  scenes.splice(2,0,'chemin')
  noms.splice(2,1,'Sur la route à pied','Au galop vers les Trois Meules')
}
const nombre = scenes.length*11
const serie = id => scenes.flatMap(s => Array.from({length:11}, (_,i) =>
  id+'-2-'+s+'-'+String(i).padStart(2,'0')+'.jpg'))

function mots(...entiers) {
  const b = Buffer.alloc(entiers.length*4)
  entiers.forEach((v,i)=>b.writeUInt32LE(v>>>0,4*i))
  return b
}
const texte = s => Buffer.from(s,'ascii')
const paquet = (cle,b) => Buffer.concat([texte(cle),mots(b.length),b,Buffer.alloc(b.length%2)])
const liste = (type,...blocs) => paquet('LIST',Buffer.concat([texte(type),...blocs]))

function film(photos, sortie) {
  const images = photos.map(nom => fs.readFileSync(fichier(nom)))
  const l = 1920, h = 1080, cadence = 2, n = images.length
  const maxi = Math.max(...images.map(b=>b.length))
  const entete = paquet('avih',mots(1000000/cadence,maxi*cadence,0,16,n,0,1,maxi,l,h,0,0,0,0))
  const flux = paquet('strh',Buffer.concat([texte('vidsMJPG'),
    mots(0,0,0,1,cadence,0,n,maxi,-1,0,0,l+(h<<16))]))
  const format = paquet('strf',Buffer.concat([mots(40,l,h,1+(24<<16)),texte('MJPG'),mots(l*h*3,0,0,0,0)]))
  const index = []
  let debut = 4
  const trames = images.map(b => {
    const bloc = paquet('00dc',b)
    index.push(texte('00dc'),mots(16,debut,b.length))
    debut += bloc.length
    return bloc
  })
  const film = paquet('RIFF',Buffer.concat([texte('AVI '),liste('hdrl',entete,liste('strl',flux,format)),
    liste('movi',...trames),paquet('idx1',Buffer.concat(index))]))
  // Vérifier l'index en retrouvant chaque photographie originale.
  const table = film.lastIndexOf('idx1')+8
  const base = film.indexOf('movi')
  for(let i=0;i<n;i++) {
    const p = table+i*16+8
    const a = base+film.readUInt32LE(p)+8
    if(!film.subarray(a,a+film.readUInt32LE(p+4)).equals(images[i])) throw Error('Index '+i)
  }
  fs.writeFileSync(fichier(sortie),film)
}
const plans = prises.map(serie)
film(plans[0],'Avant.avi')
film(plans[1],'Apres.avi')
const page = `<!doctype html><html lang="fr"><meta charset="utf-8">
<title>Dans les pas du joueur</title>
<style>
body{background:#211c17;color:#f4e3bf;margin:2.5vw;font:18px Georgia,serif}
h1{font-weight:normal}main,nav{display:flex;gap:1vw;align-items:center}figure{margin:0;flex:1}
img{width:100%;margin:12px 0}button,a{color:#ffd882;font:inherit;background:none;border:1px solid #906f49;
padding:.5em .9em;cursor:pointer;text-decoration:none}input{flex:1;accent-color:#eac18a}
#titre{font-size:1.55em}small{color:#d7c6a9}figure:fullscreen{background:#211c17;display:grid;place-items:center}
figure:fullscreen img{max-height:92vh;object-fit:contain}
</style>
<h1>Dans les pas du joueur</h1>
<p id="titre"></p>
<main><figure>Avant · Belle<img alt="Avant"></figure><figure>Après · Belle<img alt="Après"></figure></main>
<nav><button id="jouer">Lire</button><button id="moins">− ½ s</button>
<input id="temps" aria-label="Image" type="range" min="0" max="${nombre-1}" value="0">
<button id="plus">+ ½ s</button><a href="Avant.avi">Avant · AVI</a><a href="Apres.avi">Après · AVI</a></nav>
<p><small>Deux vues par seconde de jeu · cliquer sur une vue pour le plein écran · flèches pour avancer ou reculer · espace pour la lecture</small></p>
<script>
const noms=${JSON.stringify(noms)},plans=${JSON.stringify(plans)}
let t=0, horloge
const vues=document.querySelectorAll('img')
for(const vue of vues)vue.onclick=()=>vue.parentElement.requestFullscreen()
function montrer(v){
  t=(v+${nombre})%${nombre}
  temps.value=t
  titre.textContent=noms[Math.floor(t/11)]+' · '+((t%11)*.5).toFixed(1).replace('.',',')+' s'
  vues.forEach((el,k)=>el.src=plans[k][t])
}
function pause(){clearInterval(horloge);horloge=undefined;jouer.textContent='Lire'}
jouer.onclick=()=>{if(horloge)return pause();jouer.textContent='Pause';horloge=setInterval(()=>montrer(t+1),500)}
temps.oninput=()=>{pause();montrer(+temps.value)}
moins.onclick=()=>{pause();montrer(t-1)}
plus.onclick=()=>{pause();montrer(t+1)}
onkeydown=e=>{
 if(!['ArrowLeft','ArrowRight',' '].includes(e.key))return
 e.preventDefault()
 if(e.key===' ')jouer.click()
 else (e.key==='ArrowLeft'?moins:plus).click()
}
montrer(0)
</script></html>`
fs.writeFileSync(fichier('Films.html'),page)
