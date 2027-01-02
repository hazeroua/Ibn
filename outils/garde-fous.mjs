// node outils/garde-fous.mjs
// Section 13. Les noms correspondent aux contrôles ci-dessous. Un essai partiel
// n'atteste que ce qu'il mesure. Les contrôles en préparation sont facultatifs.
const regles = [
  [1, 'Volumes fermés et opaques', 'formes', 'volumes', 'intégrité'],
  [2, 'Objets entiers et posés', 'intégrité', 'formes', 'volumes'],
  [3, 'Sortir de tout creux', 'creux', 'intégrité'],
  [4, 'Même qualité partout', 'village', 'pluie', 'limites en dur pas encore contrôlées'],
  [5, 'Aucune frontière visible', 'apparitions', 'silhouettes', 'pluie', 'village'],
  [6, 'Pluie, lumière, vent et ciel progressifs', 'pluie'],
  [7, 'Sources de lumière et visages lisibles', 'pas encore contrôlé'],
  [8, 'Direction et appui des pieds', 'démarches', 'pieds', 'balade', 'murs'],
  [9, 'Poses justifiées', 'postures', 'prière'],
  [10, 'Mains occupées', 'gestes'],
  [11, 'Tissu et jambes', 'capes', 'manches'],
  [12, 'Voisins différents', 'postures', 'village', 'gestes'],
  [13, 'Contacts sans glissement', 'contacts'],
  [14, 'Détail des volumes de près', 'formes'],
  [15, 'Vues de face, de dos et de près', 'pas encore contrôlé']
]

import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const racine = fileURLToPath(new URL('../', import.meta.url))
const moteur = path.join(racine, '.moteur')
const revue = path.join(moteur, 'revue', 'pluie')
const executable = fs.existsSync(moteur) && fs.readdirSync(moteur).find(f => /^Godot.*stable.*(?:\.exe|\.x86_64)$/.test(f) && !f.includes('console'))
const fichiers = [
  ['verifier', 'outils/verifier.gd', /verifier : [1-9]\d* fichiers, 0 erreurs/],
  ['balade', 'faune/outils/balade.tscn', /essai : tout passe/],
  ['scenes', 'foule/outils/scenes.tscn', /VERDICT scènes OK/],
  ['murs', 'foule/outils/murs.tscn', /VERDICT murs OK/],
  ['manches', 'corps/couture/outils/controle_manches.tscn', /VERDICT manches OK/],
  ['gens', 'foule/outils/gens.tscn', /VERDICT gens OK/],
  ['aiguillage', 'corps/naturel/aiguillage.tscn', /Erreurs 0\b/],
  ['gestes', 'foule/outils/essai_gestes.tscn', /VERDICT essai_gestes .* 0 raté\(s\), 0 sans objet/],
  ['village', 'foule/outils/essai_village.tscn', /VERDICT village OK/],
  ['contacts', 'foule/outils/essai_contacts.tscn', /VERDICT essai_contacts .* 0 raté\(s\), 0 sans objet/],
  ['apparitions', 'outils/apparitions.tscn', /VERDICT apparitions OK/],
  ['silhouettes', 'ville/outils/silhouettes.gd', /VERDICT silhouettes OK/],
  ['prière', 'corps/outils/controle_priere.tscn', /contrôle de la prière : tout passe/],
  ['intégrité', 'ville/outils/integrite/releve.tscn', /Relevé [1-9]\d* lots/],
  ['pieds', 'essais/pieds.tscn', /VERDICT pieds .* 0 raté\(s\), 0 sans objet/],
  ['démarrage', 'principal/outils/parcours_titre.gd', /VERDICT parcours titre OK/],
  ['pluie', 'lumiere/outils/controle_pluie.tscn', /VERDICT pluie 0 défaut/]
]
const attendus = [
  ['formes', 'terre/outils'],
  ['démarches', 'foule/outils', 'essai_allures'],
  ['postures', 'foule/outils', 'essai_allures'],
  ['creux', 'heros/outils'],
  ['capes', 'corps/couture/outils', 'retombee']
]
const lire = f => fs.readFileSync(f, 'utf8')
const existe = fs.existsSync
const bilan = new Map()
// Sans nom, tout est contrôlé. Avec des noms, seulement ceux-là.
const demandes = process.argv.slice(2)
const obligatoires = fichiers.length
const memoire = os.freemem()/2**30
const limites = Math.min(3, Math.max(1, Math.floor(os.availableParallelism()/3)), memoire<6 ? 1 : memoire<16 ? 2 : 3)
let base, jeu

// Une copie de travail permet à l'import, au relevé des collisions et au
// parcours du titre de ne rien écrire dans le jeu ni dans la partie en cours.
function preparer() {
  fs.mkdirSync(revue, {recursive:true})
  base = fs.mkdtempSync(path.join(revue, 'banc-'))
  jeu = path.join(base, 'jeu')
  const source = path.join(racine, 'jeu')
  // Le contrôle des réserves compare aussi les dates aux scènes de fabrication.
  fs.cpSync(source, jeu, {recursive:true, preserveTimestamps:true, filter(f) {
    const rel = path.relative(source,f).split(path.sep)
    if (rel[0]==='.godot') return rel.length===1 || ['imported','global_script_class_cache.cfg','uid_cache.bin','.gdignore'].includes(rel[1])
    return !rel.at(-1).startsWith('.') && !fs.lstatSync(f).isSymbolicLink()
  }})
  const outils = path.join(base,'outils')
  fs.mkdirSync(outils)
  for (const f of fs.readdirSync(path.join(racine,'outils'))) {
    if (f.endsWith('.mjs')) fs.copyFileSync(path.join(racine,'outils',f),path.join(outils,f))
  }
  const projet = path.join(jeu,'project.godot')
  fs.writeFileSync(projet,lire(projet).replace('window/size/mode=3',
    'window/size/mode=0\nwindow/size/initial_position_type=0\nwindow/size/initial_position=Vector2i(-8000,-8000)'))
  const inventaire = fs.readdirSync(jeu,{recursive:true}).map(f => f.split(path.sep).join('/'))
  for (const [nom,dossier,commun] of attendus) {
    const mot = nom.normalize('NFD').replace(/\p{M}/gu,'')
    const chemins = [dossier,'essais','outils','corps/outils','foule/outils','terre/outils','ville/outils','heros/outils']
    const noms = ['controle_'+mot,'essai_'+mot,mot]
    if (commun) noms.push(commun)
    const choix = ['tscn','gd','mjs'].flatMap(ext => noms.flatMap(n => chemins.map(d => d+'/'+n+'.'+ext)))
    const fichier = choix.find(f => inventaire.includes(f) &&
      (!f.endsWith('.gd') || /^extends SceneTree/m.test(lire(path.join(jeu,f))))) ??
      noms.map(n => '../outils/'+n+'.mjs').find(f => existe(path.join(jeu,f)))
    const verdict = fichier?.endsWith('/essai_allures.tscn') ? /VERDICT allures OK/
      : fichier?.endsWith('/retombee.tscn') ? /VERDICT retombée 0 refus/
      : nom==='creux' ? /VERDICT creux .* 0 erreurs/ : null
    if (fichier) fichiers.push([nom,fichier,verdict])
    else bilan.set(nom, ['—','pas encore contrôlé'])
  }
}

// Le processus lancé est le moteur lui-même, sans relais console à tuer.
async function lancer(programme,args,nom,secondes) {
  const dossier = path.join(base,nom)
  fs.mkdirSync(dossier,{recursive:true})
  if (nom==='démarrage') {
    const titre = lire(path.join(jeu,'project.godot')).match(/config\/name="([^"]+)"/)[1]
    const profil = path.join(dossier,'Godot','app_userdata',titre)
    fs.mkdirSync(profil,{recursive:true})
    // Réutiliser en lecture les shaders déjà compilés par le pilote. Sans
    // cache, un premier dessin de la rue peut prendre plus d'une minute.
    const donnees = process.env.APPDATA || process.env.XDG_DATA_HOME || path.join(os.homedir(),'.local/share')
    for (const nomCache of ['shader_cache','vulkan']) {
      const origine = path.join(donnees,'Godot','app_userdata',titre,nomCache)
      if (existe(origine)) fs.cpSync(origine,path.join(profil,nomCache),{
        recursive:true,filter:f=>!fs.lstatSync(f).isSymbolicLink()
      })
    }
    fs.writeFileSync(path.join(profil,'reglages.cfg'),'[image]\nqualite=0\n')
  }
  const journal = path.join(dossier,'moteur.log')
  const godot = programme!==process.execPath
  if (godot) args = ['--path',jeu,'--log-file',journal,...args]
  const env = {...process.env, APPDATA:dossier, LOCALAPPDATA:dossier, TEMP:dossier, TMP:dossier,
    XDG_DATA_HOME:dossier, XDG_CACHE_HOME:dossier, VUES:dossier}
  // Sous Windows les tubes anonymes peuvent être refusés avant le lancement.
  const sortie = path.join(dossier,'console.log')
  const fd = process.platform==='win32' ? fs.openSync(sortie,'w') : null
  let enfant
  try {
    enfant = spawn(programme,args,{cwd:base,windowsHide:true,env,stdio:['ignore',fd??'pipe',fd??'pipe']})
  } finally {
    if (fd!==null) fs.closeSync(fd)
  }
  let texte = '', delai = false
  for (const flux of [enfant.stdout,enfant.stderr].filter(Boolean)) {
    flux.setEncoding('utf8')
    flux.on('data',s => { texte += s })
  }
  const minuterie = setTimeout(() => { delai = true; enfant.kill('SIGKILL') },secondes*1000)
  const code = await new Promise((ok,non) => {
    enfant.on('error',non)
    enfant.on('close',ok)
  }).finally(() => clearTimeout(minuterie))
  if (fd!==null) texte = lire(sortie)
  if (godot && existe(journal) && !texte.includes('Godot Engine')) texte += '\n'+lire(journal)
  const traces = path.join(revue,'controles')
  fs.mkdirSync(traces,{recursive:true})
  const utiles = texte.replaceAll(base,'').split(/\r?\n/).filter(x=>x.trim() &&
    (nom!=='import'||/error|erreur|leak|invalid/i.test(x)))
  const extrait = utiles.length>590 ? [...utiles.slice(0,200),'…',...utiles.slice(-390)] : utiles
  fs.writeFileSync(path.join(traces,nom+'.log'),extrait.join('\n')+'\n')

  const lignes = texte.split(/\r?\n/).map(s=>s.trim()).filter(s => s &&
    !/Failed to read the root certificate store|at: get_system_ca_certificates/.test(s))
  const erreur = lignes.find(x => /SCRIPT ERROR|SHADER ERROR|Parse Error|^ERROR:|^ERREUR|^REFUS |^ÉCHEC|WARNING: .*leak|VERDICT .*ÉCHEC/.test(x))
  if (delai) throw Error('délai de '+secondes+' s dépassé · '+(erreur || lignes.at(-1)))
  if (erreur || code!==0) {
    const ici = lignes.find(x => /res:\/\/.*\.gd:\d+/.test(x))
    const lieu = erreur?.startsWith('VERDICT allures') && lignes.find(x=>/^(Glisse |Posture |Neutre |Cap |Pied |Main |BILAN )/.test(x))
    if (erreur?.includes('leaked at exit')) {
      const fuite = lignes.find(x => x.includes('ObjectDB instances were leaked')) || erreur
      const n = fuite.match(/\d+/)?.[0]
      throw Error((n==='1'?'1 objet non libéré':(n?n+' ':'')+'objets non libérés')+' à la fermeture · '+nom+'.log')
    }
    const raison = erreur || lignes.find(x => x.startsWith('Error')) || lignes.at(-1) || 'sortie '+code
    throw Error([ici,lieu || raison].filter(Boolean).join(' '))
  }
  return lignes.join('\n')
}

function preparerReleve() {
  for (const nom of ['vendor/three','src']) {
    fs.cpSync(path.join(racine,nom),path.join(base,nom),{recursive:true,
      filter:f=>!fs.lstatSync(f).isSymbolicLink()})
  }
  const d = JSON.parse(lire(path.join(jeu,'ville/lieux/tunis.json')))
  const source = d.source+'.json'
  fs.mkdirSync(path.dirname(path.join(base,source)),{recursive:true})
  fs.copyFileSync(path.join(racine,source),path.join(base,source))
  // Certaines versions du contrôle des volumes relisent aussi les sommets
  // du décor source. Les versions récentes livrent déjà le catalogue.
  const composition = path.join(jeu,'ville/lieux/compositions_'+d.cle+'.json')
  const flore = 'ressources/vegetation/formes.bin'
  for (const nom of [flore,...(existe(composition) ? [] : [d.source+'.bin'])]) {
    if (!existe(path.join(racine,nom))) continue
    fs.mkdirSync(path.dirname(path.join(base,nom)),{recursive:true})
    fs.copyFileSync(path.join(racine,nom),path.join(base,nom))
  }
  const banc = path.join(jeu,'ville/.banc')
  fs.mkdirSync(banc,{recursive:true})
  fs.copyFileSync(path.join(base,d.parcours),path.join(banc,'volees.json'))
}

async function essayer([nom,fichier,verdict]) {
  // Allures mesure à la fois les démarches et les postures. Les deux
  // règles bénéficient de la même observation continue, jouée une fois.
  const partage = fichiers.find(([autre,lieu])=>lieu===fichier && autre!==nom && bilan.has(autre))
  if (partage && nom!=='volumes') {
    bilan.set(nom,bilan.get(partage[0]))
    return
  }
  const rendu = nom==='démarrage'
  const moteurJeu = path.join(moteur,executable)
  try {
    if (!existe(path.join(jeu,fichier))) throw Error('fichier absent')
    if (nom==='verifier') await lancer(moteurJeu,['--headless','--import'],'import',180)
    if (nom==='intégrité') preparerReleve()
    if (rendu) {
      // Même observateur que controler_demarrage.mjs --titre, sans référence externe.
      const projet = path.join(jeu,'project.godot')
      fs.writeFileSync(projet,lire(projet).replace('[display]','Parcours="*res://'+fichier+'"\n\n[display]'))
    }
    const cible = fichier.endsWith('.gd') ? ['--script','res://'+fichier] : ['res://'+fichier]
    const args = rendu ? ['--windowed','--position','-8000,-8000','--resolution','640x360',
      '--audio-driver','Dummy','--disable-vsync','--fixed-fps','30'] :
      ['--headless','--fixed-fps','30',...cible]
    if (nom==='volumes') args.push('--','--pays','--integrite-formes')
    const sortie = fichier.endsWith('.mjs')
      ? await lancer(process.execPath,[path.join(jeu,fichier)],nom,120)
      : await lancer(moteurJeu,args,nom,rendu || nom==='pluie' || nom==='apparitions' ? 59 : 180)
    if (verdict && !verdict.test(sortie)) throw Error('verdict absent ou incomplet')
    if (nom==='intégrité') {
      // Le relevé vient de finir. L'analyse est celle du contrôle complet.
      try {
        await lancer(process.execPath,['outils/integrite.mjs','--releve'],'analyse',180)
      } catch (e) {
        const rapport = path.join(jeu,'ville/.banc/rapport.json')
        if (existe(rapport)) {
          const {pires,cas} = JSON.parse(lire(rapport))
          const pire = pires[0]
          if (pire) throw Error(cas.length+' défauts · '+pire.regle+' '+pire.origine+' '+pire.position.join(', '))
        }
        throw e
      }
    }
    if (nom==='volumes') {
      const outil = 'jeu/ville/outils/integrite_formes.mjs'
      try {
        const analyse = await lancer(process.execPath,[outil,'--releve'],'formes-ville',240)
        if (!analyse.includes('VERDICT intégrité des formes 0 cas')) throw Error('verdict absent')
      } catch (e) {
        const rapport = path.join(jeu,'ville/.banc/integrite_formes.json')
        if (existe(rapport)) {
          const {cas} = JSON.parse(lire(rapport))
          if (cas.length) throw Error(cas.length+' défauts · '+cas[0].type+' '+cas[0].nom+' '+cas[0].p.join(', '))
        }
        throw e
      }
    }
    bilan.set(nom,['réussi',fichier])
  } catch (e) {
    const raison = e.message.replaceAll(base,'').replace(/\s+/g,' ').replace(/^(ERROR: |ERREUR essai, |ERREUR : |ERREUR )/,'')
      .replace(/(\d+\.\d{3})\d+/g,'$1').replace(/^\[\d+\] \w+ \(res:\/\/([^)]*)\) ERROR: /,'$1 · ')
    bilan.set(nom,['raté',(raison.startsWith('res://')?'':fichier+' · ')+raison.slice(0,105)])
  }
}

// Un groupe se termine avant le suivant. Les scènes du monde entier
// restent sur la même file, et le titre a seul accès au rendu.
async function groupe(files) {
  const restantes = files.slice()
  async function travail() {
    while (restantes.length) {
      const file = restantes.shift()
      for (const essai of file) await essayer(essai)
    }
  }
  await Promise.all(Array.from({length:Math.min(limites,files.length)},travail))
}

async function verifier() {
  if (!executable) throw Error('Godot manque dans .moteur')
  preparer()
  const parNom = nom => fichiers.find(f => f[0]===nom)
  const voulu = nom => !demandes.length || demandes.includes(nom)
  const inconnus = demandes.filter(nom => nom!=='volumes' && !parNom(nom))
  if (inconnus.length) throw Error('contrôle inconnu : '+inconnus.join(', '))
  // « verifier » importe aussi la copie : toujours en premier.
  await essayer(parNom('verifier'))
  await groupe([
    ['murs'].filter(voulu).map(parNom),
    ['balade','village','pieds'].filter(voulu).map(parNom),
    ['scenes','manches','gens','aiguillage','gestes','contacts','prière','silhouettes','pluie'].filter(voulu).map(parNom),
    fichiers.slice(obligatoires).filter(f => voulu(f[0]))
  ])
  if (voulu('apparitions')) await essayer(parNom('apparitions'))
  if (voulu('intégrité') || voulu('volumes')) await essayer(parNom('intégrité'))
  if (voulu('volumes') && existe(path.join(jeu,'ville/outils/integrite_formes.mjs')))
    await essayer(['volumes',...parNom('intégrité').slice(1)])
  if (voulu('démarrage')) await essayer(parNom('démarrage'))
  // Un contrôle inscrit mais jamais lancé donnait un tableau rassurant et faux.
  for (const [nom] of fichiers)
    if (voulu(nom) && !bilan.has(nom)) bilan.set(nom,['raté','inscrit mais jamais lancé'])
}

try {
  await verifier()
} catch (e) {
  bilan.set('préparation',['raté',e.message])
} finally {
  if (base && path.dirname(base)===revue && path.basename(base).startsWith('banc-')) {
    try { fs.rmSync(base,{recursive:true,force:true,maxRetries:3}) }
    catch (e) { bilan.set('nettoyage',['raté',e.message]) }
  }
}
console.log('Règle                Résultat  Où')
for (const [nom,[etat,ou]] of bilan) {
  const numeros = regles.filter(r => r.includes(nom)).map(r => r[0]).join(',')
  console.log((nom+(numeros?' '+numeros:'')).padEnd(21)+etat.padEnd(10)+ou)
  if (etat==='raté') process.exitCode = 1
}
