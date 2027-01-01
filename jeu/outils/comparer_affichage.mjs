// Deux copies isolées, mêmes caches de pilote, même caméra, même pas de jeu.
// node jeu/outils/comparer_affichage.mjs [niveau...] ou --films
import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
const racine = path.resolve('.moteur/revue/affichage')
const dossier = path.join(racine,'budget')
const donnees = n => path.join(dossier,n)
const godot = path.resolve('.moteur/Godot_v4.8-stable_win64.exe')
const essais = process.argv.slice(2)
const films = essais.includes('--films')
const projets = {A:path.join(racine,'jeu'), B:path.join(racine,'apres')}
const niveaux = films ? [2] : essais.length===0 ? [2,0,1,3,4] : essais.map(Number)
const env = {...process.env,VUES:dossier,APPDATA:path.join(os.tmpdir(),'banc-affichage-1347-bis')}
const trace = message => {
  const ligne = new Date().toISOString()+' '+message
  fs.appendFileSync(donnees('Alternance.log'),ligne+'\n')
  console.log(message)
}
const empreinte = fichier => createHash('sha256').update(fs.readFileSync(fichier)).digest('hex')
for(const f of ['ville/decors_lies.scn','ville/series_liees.scn','ville/quartiers_lies.scn','fabrique/mosquees.scn',
    'terre/donnees/lieux.scn','ambiance/bati.gdshader','ambiance/toile.gdshader','outils/banc_affichage.gd']) {
  const h = empreinte(path.join(projets.A,f))
  if(h!==empreinte(path.join(projets.B,f)))throw Error('Sources différentes '+f)
  trace(f+' '+h)
}
function passage(version,tour,niveau,numero) {
  const projet = projets[version]
  const id = version+(films?'plan':'mesure')+tour
  const prefixe = id+'-'+niveau
  const mode = films ? 'film' : 'double'
  const tentative = numero>0 ? '-reprise'+numero : ''
  const log = donnees(prefixe+tentative)
  trace('Début '+prefixe+tentative)
  return new Promise((ok,rejet)=>{
    const fichiers = ['.txt','.err'].map(ext=>fs.openSync(log+ext,'w'))
    const enfant = spawn(godot,['--path',projet,'--audio-driver','Dummy','--windowed','--position','-4000,-4000',
      '--resolution','1920x1080','--disable-vsync','--fixed-fps','30','res://outils/banc_affichage.tscn',
      '--',id,String(niveau),mode],{windowsHide:true,env,stdio:['ignore',...fichiers]})
    for(const f of fichiers)fs.closeSync(f)
    const limite = setTimeout(()=>enfant.kill(),58000)
    enfant.on('error',rejet)
    enfant.on('exit',code=>{
      clearTimeout(limite)
      const lignes = fs.readFileSync(log+'.txt','utf8')
      const erreurs = fs.readFileSync(log+'.err','utf8')
      const valide = code===0 && lignes.includes('FIN ') && lignes.includes('module ville') &&
        !/SCRIPT ERROR|SHADER ERROR|ERROR: (?!Failed to read the root certificate)/.test(erreurs)
      if(!valide) {
        trace('Incomplet '+prefixe+tentative)
        if(numero<1)ok(passage(version,tour,niveau,numero+1))
        else rejet(Error(prefixe+' incomplet'))
        return
      }
      if(tentative)for(const ext of ['.txt','.err']) {
        fs.copyFileSync(donnees(prefixe+ext),donnees(prefixe+'-incomplet'+ext))
        fs.copyFileSync(log+ext,donnees(prefixe+ext))
      }
      const chiffres = fs.readFileSync(donnees(prefixe+'-temps.csv'),'utf8').trim().split('\n').slice(1)
        .map(l=>l.split(';'))
      const parcours = chiffres.filter(l=>l[0]!=='second')
      const moyenne = k=>Math.round(parcours.reduce((s,l)=>s+Number(l[k]),0)/parcours.length)
      const pic = Math.max(...chiffres.filter(l=>l[0]==='second').map(l=>Number(l[2])))
      trace(prefixe+' '+parcours.length+' images '+moyenne(5)+' triangles '+moyenne(6)+' appels'+(films?'':' second '+pic.toFixed(2)+' ms'))
      if(parcours.length!==(films?453:252))rejet(Error('Durée incohérente'))
      else ok()
    })
  })
}
for(const q of niveaux) {
  if(!(q>=0 && q<=4))throw Error('Niveau inconnu')
  for(const tour of [1,2])for(const version of ['A','B'])await passage(version,tour,q,0)
}
