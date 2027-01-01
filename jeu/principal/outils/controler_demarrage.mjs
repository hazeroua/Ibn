// node jeu/principal/outils/controler_demarrage.mjs [--reference=commit] [--pilote=d3d12]
// --titre seul pour le parcours. --vues=chemin pour relire un banc déjà terminé.
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {atelier, copier, lancer, jeu} from '../../outils/preparer_windows.mjs'

const option = (nom, defaut) => process.argv.find(v => v.startsWith('--' + nom + '='))?.split('=')[1] ?? defaut
const lire = f => fs.readFileSync(f, 'utf8').replaceAll('\r', '')
const pilote = option('pilote', 'vulkan')
const reference = option('reference', '801b9de7dd96ea5e7aac8be74e65d0835ef0b302')
const parties = [3, 1, 4]
const compte = {1:12, 3:14, 4:12}
const titreSeul = process.argv.includes('--titre')
if (titreSeul && option('vues','')) throw Error('Choisir le parcours ou la relecture')
const base = atelier()
const vues = path.resolve(option('vues', base))
const nouveau = path.join(base, 'nouveau')
const fichiers = ['principal/principal.gd', 'principal/menu.gd', 'ecrans/livre.gd', 'ville/ville.gd', 'ville/debris.gd']

function configurer(dossier, nom) {
  const fichier = path.join(dossier, 'project.godot')
  const projet = lire(fichier).replace('window/size/mode=3', 'window/size/mode=0')
  fs.writeFileSync(fichier, projet + '\n[application]\nconfig/use_custom_user_dir=true\nconfig/custom_user_dir_name="' + nom + '"\n')
}

function preparer() {
  if (vues !== base) {
    // Relire seulement les JPEG sans recopier la ville ni déclencher d'import.
    const outil = 'principal/outils/comparer_vues.gd'
    fs.mkdirSync(path.join(nouveau, 'principal/outils'), {recursive:true})
    fs.writeFileSync(path.join(nouveau, 'project.godot'), 'config_version=5\n')
    fs.copyFileSync(path.join(jeu, outil), path.join(nouveau, outil))
    configurer(nouveau, 'relecture')
    return
  }
  copier(jeu, nouveau)
  if (!titreSeul) {
    // Même instantané de la foule, des lieux, du récit et de tous les autres chantiers.
    const ancien = path.join(base, 'ancien')
    copier(nouveau, ancien)
    if (!/^[a-f0-9]{7,40}$/i.test(reference)) throw Error('Empreinte Git requise')
    for (const f of fichiers) {
      const contenu = execFileSync('git', ['show', reference + ':jeu/' + f], {cwd: jeu, windowsHide:true})
      fs.writeFileSync(path.join(ancien, f), contenu)
    }
    configurer(ancien, 'controle-ancien')
  }
  configurer(nouveau, 'controle-nouveau')
}

function rendre(dossier, id, partie) {
  process.env.VUES = path.join(base, id)
  fs.mkdirSync(process.env.VUES)
  const args = ['--path', dossier, '--rendering-driver', pilote, '--audio-driver', 'Dummy',
    '--windowed', '--resolution', '1600x900', '--disable-vsync', '--fixed-fps', '30']
  if (partie) args.push('res://essais/tournee.tscn', '--', '--partie=' + partie)
  console.log('Rendu', id)
  const log = lancer(base, args, id)
  if (/SCRIPT ERROR|SHADER ERROR|Délai dépassé|pixels absents/.test(log)) throw Error('Voir ' + id + '.txt')
  console.log(log.match(/^VERDICT .+$/m)?.[0] ?? 'Verdict absent')
  return log
}

function comparer(partie) {
  const noms = []
  const [a, b] = ['ancien', 'nouveau'].map(version => version + partie)
  const [avant, apres] = [a, b].map(id => lire(path.join(vues, id + '.txt')))
  const moteur = log => log.match(/^(Vulkan|D3D12) .+Forward\+.+$/m)?.[0]
  if (!moteur(avant) || moteur(avant) !== moteur(apres)) throw Error('Rendus incompatibles ' + partie)
  for (const log of [avant, apres]) {
    if (/SCRIPT ERROR|SHADER ERROR|Délai dépassé|pixels absents/.test(log)) throw Error('Série invalide ' + partie)
    const verdict = log.match(/VERDICT tournee : (\d+) bon\(s\), 0 raté\(s\), 0 sans objet/)
    if (!verdict || (partie === 3 && Number(verdict[1]) < 70)) throw Error('Tournée incomplète ' + partie)
  }
  if (apres.match(/^VERDICT .+$/m)[0] !== avant.match(/^VERDICT .+$/m)[0]) throw Error('Verdicts différents ' + partie)
  for (let i = 1; i <= compte[partie]; i++) {
    const nom = 'det-' + partie + '-' + i
    const cadre = log => log.split('\n').find(l => l.startsWith(nom + '.jpg | ') && l.includes(' | caméra ['))
    if (!cadre(avant) || cadre(avant) !== cadre(apres)) throw Error('Cadrage différent ou incomplet ' + nom)
    for (const id of [a, b]) {
      if (!fs.statSync(path.join(vues, id, nom + '.jpg')).size) throw Error('Image vide ' + nom)
    }
    // Les quatre pages du livre ont leur propre contrôle dans la tournée.
    if (partie !== 4 || i > 4) noms.push(nom)
  }
  // Seule la relecture des JPEG se fait sans fenêtre.
  const log = lancer(base, ['--headless', '--path', 'nouveau', '--script',
    'res://principal/outils/comparer_vues.gd', '--', path.join(vues,a), path.join(vues,b), ...noms], 'images' + partie, true)
  if (!log.includes('VERDICT images · ' + noms.length + ' vues · 0 défaut(s)')) throw Error('Comparaison absente')
  console.log(log.slice(log.indexOf(noms[0])).trim())
}

function parcours() {
  const fichier = path.join(nouveau, 'project.godot')
  const projet = lire(fichier).replace('[display]', 'Parcours="*res://principal/outils/parcours_titre.gd"\n\n[display]')
  fs.writeFileSync(fichier, projet)
  const log = rendre('nouveau', 'parcours')
  if (!log.includes('VERDICT parcours titre OK')) throw Error('Parcours incomplet')
}

console.log('Dossier du contrôle', base)
const echecs = []
function verifier(nom, action) {
  try {
    action()
  } catch (e) {
    const journal = path.join(base, nom + '.txt')
    if (fs.existsSync(journal)) {
      for (const ligne of lire(journal).split('\n')) {
        if (/^det-.*ÉCHEC|^ERREUR |^SCRIPT ERROR|Délai dépassé|^VERDICT/.test(ligne)) console.error(ligne)
      }
    }
    console.error(nom, e.message)
    echecs.push(nom)
  }
}

preparer()
if (!titreSeul) {
  for (const p of parties) {
    const avant = echecs.length
    if (vues === base) {
      for (const version of ['ancien', 'nouveau']) {
        verifier(version + p, () => rendre(version, version + p, p))
      }
    }
    if (echecs.length === avant) verifier('images' + p, () => comparer(p))
  }
}
if (vues === base) verifier('parcours', parcours)
if (echecs.length) {
  console.error('VERDICT ÉCHEC', echecs.join(', '))
  process.exitCode = 1
} else {
  console.log('VERDICT OK')
}
