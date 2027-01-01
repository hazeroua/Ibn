// node jeu/principal/outils/mesurer_demarrage.mjs [--revoir | --avant=.../jeu | --sans-cuisson]
import fs from 'node:fs'
import path from 'node:path'
import z from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {atelier, copier, lancer, jeu, precuire} from '../../outils/preparer_windows.mjs'

const outils = path.dirname(fileURLToPath(import.meta.url))
const lire = f => fs.readFileSync(f, 'utf8').replaceAll('\r', '')
const archive = () => JSON.parse(lire(path.join(outils,'mesures.json')))

// On instrumente la copie, jamais le script lancé par le joueur.
// L'ancienne version n'a ni file de lecture, ni attente explicite du premier rendu.
function instrumenter(source) {
  function tracer(avant, apres, facultatif = false) {
    if (!facultatif && !source.includes(avant)) throw Error('Sonde à adapter, ligne introuvable\n' + avant)
    source = source.replace(avant, apres)
  }
  tracer('var scene := await _charger','var sonde := Time.get_ticks_usec()\n\tvar scene := await _charger')
  tracer('var n := scene.instantiate()','var lu := Time.get_ticks_usec()\n\tvar n := scene.instantiate()\n\tvar fait := Time.get_ticks_usec()')
  tracer('print("module %s','print("ETAPE ", nom," ",lu-sonde," ",fait-lu," ",Time.get_ticks_usec()-fait)\n\tprint("module %s')
  tracer('var heros :=','print("HEROS ", Time.get_ticks_usec())\n\tvar heros :=')
  tracer('_ajouter(heros)','_ajouter(heros)\n\tprint("PHYSIQUE ", Time.get_ticks_usec())')
  tracer('heros.placer','print("PLACEMENT ",Time.get_ticks_usec())\n\theros.placer')
  const attente = 'await lectures.attendre(nom, NOMS[nom], i * pas, pas)'
  tracer(attente, 'var debut_lecture := Time.get_ticks_usec()\n\t\t' + attente +
    '\n\t\tprint("LECTURE ",nom," ",Time.get_ticks_usec()-debut_lecture)', true)
  tracer('vue.disable_3d = sans_3d','print("DESSIN ",Time.get_ticks_usec())\n\t\tvue.disable_3d = sans_3d', true)
  return source
}

// Mesure séparée, sans carte. L'horloge de ResourceLoader inclut des attentes
// de dépendances et la création des ressources. Elle ne mesure pas le disque seul.
function fichiers(source, trace) {
  const chemins = new Set(Array.from(trace.matchAll(/^Loading resource: res:\/\/(.+?\.(?:res|scn)) remapped:/gm), m => m[1]))
  let lu = 0, dc = 0, taille = 0, deplie = 0, n = 0
  for (const f of chemins) {
    let t = performance.now()
    const b = fs.readFileSync(path.join(source, f))
    lu += performance.now() - t
    taille += b.length
    if (b.toString('ascii', 0, 4) !== 'RSCC' || b.readUInt32LE(4) !== 2) continue
    // En-tête RSCC, table des blocs, flux Zstd concaténés, signature de fin.
    const fin = b.readUInt32LE(12)
    const pos = 16 + 4 * (1 + Math.floor(fin / b.readUInt32LE(8)))
    t = performance.now()
    let total = z.zstdDecompressSync(b.subarray(pos, -4)).length
    // Certaines versions de Node s'arrêtent au premier flux Zstd.
    if (total !== fin) {
      let offset = pos
      total = 0
      for (let i = 16; i < pos; i += 4) {
        const octets = b.readUInt32LE(i)
        if (octets) total += z.zstdDecompressSync(b.subarray(offset, offset+octets)).length
        offset += octets
      }
    }
    dc += performance.now() - t
    if (total !== fin) throw Error('Taille décompressée inattendue dans ' + f)
    n++
    deplie += fin
  }
  if (!n) throw Error('Aucun bloc RSCC trouvé dans la trace')
  return {lu, dc, taille, deplie, n}
}

function cpu(trace) {
  const poids = trace.match(/^POIDS \[(\d+), (\d+)\] (\d+)/m)
  if (!poids || !/^CPU /m.test(trace)) throw Error('Bilan du processeur incomplet')
  const nombre = cle => Number(trace.match(new RegExp('^'+cle+' ([0-9.]+)','m'))?.[1])
  return {triangles:+poids[1], appels:+poids[2], textures:+poids[3], cpu:nombre('CPU'),
    pret:nombre('PRET'), carte:nombre('CARTE'), reserve:nombre('RESERVE')}
}

function analyser(trace) {
  const ligne = trace.match(/^RESULTAT (.+)$/m)
  if (!ligne || /SCRIPT ERROR|SHADER ERROR/m.test(trace)) throw Error('Essai incomplet ou invalide, voir le journal')
  const r = JSON.parse(ligne[1])
  r.pilote = trace.match(/^(Vulkan|D3D12|OpenGL) [^\n]*/m)?.[1]
  if (!r.pilote) throw Error('Pilote graphique inconnu')
  r.etapes = {}
  for (const [,nom,a,b,c] of trace.matchAll(/^ETAPE (\w+) (\d+) (\d+) (\d+)/gm)) {
    const avant = trace.match(new RegExp('^LECTURE '+nom+' (\\d+)','m'))
    r.etapes[nom] = [+a + Number(avant?.[1] || 0), +b, +c]
  }
  if (Object.keys(r.etapes).length !== 7 || !r.reserve || !r.pire) throw Error('Départ incomplet')
  const point = nom => Number(trace.match(new RegExp('^'+nom+' (\\d+)','m'))?.[1])
  r.heros = point('PHYSIQUE') - point('HEROS')
  r.attente = point('PLACEMENT') - point('PHYSIQUE')
  // Première image longue sur laquelle le compteur SURFACE monte.
  // Une fenêtre de temps avec compilation, jamais un chronomètre du seul pilote.
  const blocs = Array.from(trace.matchAll(/^ATTENTE \d+ \+(\d+) .+? \[([^[]+?)\]$/gm))
  const premier = blocs.find(m => JSON.parse('['+m[2]+']')[2] > 0)
  if (premier) r.dessin = +premier[1]
  return r
}

function mesurer(source, cuisson) {
  if (path.resolve(source).split(path.sep).some(f => f.toLowerCase() === '.jouable'))
    throw Error('Le dossier jouable de l’auteur est exclu du banc')
  const base = atelier()
  console.log('Journaux et copie isolée dans ' + base)
  const cible = path.join(base, 'jeu')
  copier(source, cible)
  const spv = cuisson ? precuire(cible, base, cible) : 0
  const principal = path.join(cible,'principal/principal.gd')
  fs.writeFileSync(principal, instrumenter(lire(principal)))
  const dossier = path.join(cible, 'principal/outils')
  fs.mkdirSync(dossier, {recursive:true})
  const projet = path.join(cible,'project.godot')
  const monde = 'Monde="*res://commun/monde.gd"'
  if (!lire(projet).includes(monde)) throw Error('Autoload Monde introuvable')
  fs.writeFileSync(projet, lire(projet).replace(monde,monde+'\nObservatoire="*res://principal/outils/sonde.gd"') +
    '\n[application]\nconfig/use_custom_user_dir=true\nconfig/custom_user_dir_name="'+path.basename(base)+'"\n')
  const sonde = nom => fs.copyFileSync(path.join(outils,nom+'.gd'),path.join(dossier,'sonde.gd'))
  sonde('sonde_demarrage')
  const resultat = {spv}
  for (const essai of ['froid','chaud']) {
    console.log('Départ à ' + essai)
    const trace = lancer(base, ['--path','jeu','--windowed','--resolution','1920x1080','--position','0,0',
      '--audio-driver','Dummy','--','--jouer'], essai)
    resultat[essai] = analyser(trace)
    console.log('Rue en ' + (resultat[essai].rue/1e6).toFixed(2) + ' s')
  }
  sonde('sonde_processeur')
  fs.writeFileSync(path.join(dossier,'compter.gd'), 'extends "res://essais/poids.gd"\nfunc _ready() -> void:\n\tpass\n')
  const trace = lancer(base, ['--path','jeu','--headless','--verbose','--fixed-fps','30','--quit-after','1500'], 'processeur', true)
  resultat.cpu = {...cpu(trace), ...fichiers(cible, trace)}
  fs.writeFileSync(path.join(base,'resultats.json'), JSON.stringify(resultat,null,2))
  return resultat
}

function autreEssai(autre) {
  if (!autre) return
  console.log('\nContrôle sur une copie plus récente, modules modifiés entre les essais')
  console.log('Secondes          Titre        Rue    Pire image   Images   SURFACE/DRAW')
  for (const nom of ['froid','chaud']) {
    const r = autre[nom]
    const s = t => (t/1e6).toFixed(2).replace('.', ',').padStart(11)
    console.log(nom.padEnd(12) + s(r.titre) + s(r.rue) + s(r.pire) + String(r.images).padStart(9) +
      (r.jeu[2] + '/' + r.jeu[3]).padStart(14))
  }
  console.log('\nComparaison à contenu constant')
}

function tableau({avant, apres}) {
  const essais = [avant.froid, apres.froid, avant.chaud, apres.chaud]
  const fmt = (n, dec = 2) => Number.isFinite(n) ? n.toFixed(dec).replace('.', ',') : '—'
  function ligne(titre, valeurs) {
    console.log(titre.padEnd(35) + valeurs.map(v => String(v).padStart(14)).join(''))
  }
  function ligneS(titre, lire, dec = 2) {
    ligne(titre, essais.map(r => fmt(lire(r) / 1e6, dec)))
  }
  const somme = (r, i) => Object.values(r.etapes).reduce((a,v) => a+v[i], 0)
  console.log(apres.froid.pilote, apres.froid.gpu, apres.froid.taille, 'qualité', apres.froid.qualite,
    '· SPIR-V livrés', avant.spv, '→', apres.spv)
  ligne('Durées en secondes', ['Avant froid','Après froid','Avant chaud','Après chaud'])
  ligneS('Lancement → sonde', r => r.moteur)
  ligneS('Lancement → livre', r => r.livre)
  ligneS('Lancement → titre interactif', r => r.titre)
  ligneS('Attente des lectures des modules', r => somme(r,0))
  ligneS('Instanciation des racines', r => somme(r,1), 4)
  for (const nom of Object.keys(apres.froid.etapes)) ligneS('Montage de '+nom, r => r.etapes[nom]?.[2], 3)
  ligneS('  dont réserve des passants', r => r.reserve)
  ligneS('Montage du héros', r => r.heros)
  ligneS('Deux pas physiques, rendu inclus', r => r.attente, 3)
  ligneS('Entre étapes avant Monde.pret¹', r =>
    r.pret-r.livre-somme(r,0)-somme(r,1)-somme(r,2)-r.heros-r.attente)
  ligneS('Lancement → signal Monde.pret', r => r.pret)
  ligneS('Signal → rue, rendu compris', r => r.rue-r.pret)
  ligneS('Peuplement complet si terminé', r => r.installation || undefined)
  ligneS('Image avec premiers pipelines 3D', r => r.dessin)
  ligneS('Pire image du livre', r => r.pire_livre, 3)
  ligneS('Lancement → rue jouable', r => r.rue)
  ligneS('Trois images suivantes', r => r.premieres, 3)
  ligneS('Pire image sur les 30 s', r => r.pire, 3)
  ligne('Images observées', essais.map(r => r.images))
  ligne('MESH / SURFACE / DRAW au départ', essais.map(r => r.pipelines.slice(1,4).join('/')))
  ligne('SURFACE / DRAW / SPÉC. en jeu', essais.map(r => r.jeu.slice(2).join('/')))
  ligne('Physique en jeu, ms²', essais.map(r => fmt(r.physique/1000,3)))
  ligne('Navigation en jeu, ms²', essais.map(r => fmt(r.navigation/1000,3)))
  console.log('¹ Inclut les changements de page et les attentes entre modules. Plusieurs lignes se recouvrent.')
  console.log('² Dernier échantillon du moteur. Le temps de compilation seul reste inconnu.')
  ligne('Sans carte graphique', ['Avant','Après'])
  const paire = (nom, lire) => ligne(nom, [avant.cpu,apres.cpu].map(lire))
  paire('Lecture isolée des .res/.scn, ms', c => fmt(c.lu,0))
  paire('Décompression Zstd isolée, ms', c => fmt(c.dc,0))
  paire('Ressources compressées', c => c.n)
  paire('Carte de navigation prête, s', c => fmt(c.carte/1e6))
  paire('Signal Monde.pret, s', c => fmt(c.pret/1e6))
  paire('Triangles estimés', c => c.triangles)
  paire('Appels estimés', c => c.appels)
  paire('Planches de ville, Mio', c => fmt(c.textures/1048576,1))
  paire('CPU par image sur 300, ms', c => fmt(c.cpu/1000))
  const echecs = []
  for (const [etat,limite] of [['froid',40],['chaud',15]]) {
    const r = apres[etat]
    if (!(r.titre < 5e6)) echecs.push('titre à '+etat)
    if (!(r.rue < limite*1e6)) echecs.push('rue à '+etat)
    if (r.pire_livre > 1e6/30) echecs.push('fluidité du livre à '+etat)
    if (r.jeu.slice(0,4).some(Boolean)) echecs.push('nouveaux pipelines à '+etat)
    if (r.pire > 1e6/30) echecs.push('image de plus de 33 ms à '+etat)
  }
  if (essais.some(r => r.taille !== essais[0].taille || r.qualite !== essais[0].qualite || r.gpu !== essais[0].gpu || r.pilote !== essais[0].pilote))
    echecs.push('conditions différentes')
  console.log('VERDICT ' + (echecs.length ? 'HORS CIBLE — '+echecs.join(', ') : 'OK sur cet échantillon'))
}

// Une fermeture très lente du pilote peut interrompre le lanceur une fois
// les trois relevés terminés. Réutiliser les mesures sans relancer la 3D.
function relire(base) {
  if (base.split(path.sep).some(f => f.toLowerCase() === '.jouable') ||
      !path.basename(base).startsWith('depart-') || !fs.existsSync(path.join(base,'.moteur/_sc_')))
    throw Error('Choisir le dossier temporaire annoncé par le banc')
  const cible = path.join(base,'jeu')
  const cache = path.join(cible,'.godot/shader_cache')
  const spv = fs.existsSync(cache) ? fs.readdirSync(cache,{recursive:true}).filter(f => f.endsWith('.vulkan.cache')).length : 0
  const froid = analyser(lire(path.join(base,'froid.txt')))
  const chaud = analyser(lire(path.join(base,'chaud.txt')))
  const trace = lire(path.join(base,'processeur.txt'))
  console.log('Relecture des journaux. Les lectures isolées et la décompression sont remesurées.')
  return {spv, froid, chaud, cpu:{...cpu(trace), ...fichiers(cible,trace)}}
}

try {
  const reprise = process.argv.find(arg => arg.startsWith("--journaux="))
  const ref = process.argv.find(arg => arg.startsWith('--avant='))
  if (process.argv.slice(2).some(a => !['--revoir','--sans-cuisson',ref,reprise].includes(a)) || ref === '--avant=')
    throw Error('Options possibles  --journaux=dossier  --revoir  --avant=chemin/jeu  --sans-cuisson')
  if (reprise) {
    tableau({avant:archive().avant, apres:relire(path.resolve(reprise.slice(11)))})
  } else if (process.argv.includes('--revoir')) {
    console.log('Relecture des mesures enregistrées')
    const enregistre = archive()
    const c = enregistre.derniereCouture
    if (c) console.log('Dernière couture sans rendu ·', c.triangles, 'triangles,', c.appels, 'appels,',
      (c.textures/1048576).toFixed(1), 'Mio de planches,', (c.cpu/1000).toFixed(2), 'ms CPU/image')
    autreEssai(enregistre.actualise)
    tableau(enregistre)
  } else {
    if (!ref) console.log('Avant issu des mesures enregistrées. Utiliser --avant=chemin/jeu pour le rejouer.')
    const avant = ref ? mesurer(path.resolve(ref.slice(8)),false) : archive().avant
    const apres = mesurer(jeu, !process.argv.includes('--sans-cuisson'))
    tableau({avant,apres})
  }
} catch (e) {
  console.error('VERDICT INCOMPLET — ' + e.message)
  process.exitCode = 1
}
