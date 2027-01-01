// Édition autonome et banc de démarrage, Windows, Node 24, Godot 4.8.
// On ne copie jamais un cache de l'éditeur, d'un joueur ou du pilote.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const script = fileURLToPath(import.meta.url)
export const jeu = path.resolve(path.dirname(script), '..')
const moteur = 'Godot_v4.8-stable_win64'
export function atelier() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'depart-'))
  const bin = path.join(base, '.moteur')
  fs.mkdirSync(bin)
  for (const suffixe of ['.exe', '_console.exe']) {
    const nom = moteur + suffixe
    fs.copyFileSync(path.resolve(jeu, '..', '.moteur', nom), path.join(bin, nom))
  }
  fs.writeFileSync(path.join(bin, '_sc_'), '')
  return base
}

export function lancer(base, args, journal, consoleGodot = false) {
  const fichier = path.join(base, journal + '.txt')
  const exe = path.join(base, '.moteur', moteur + (consoleGodot ? '_console' : '') + '.exe')
  const sortie = consoleGodot ? fs.openSync(fichier, 'w') : 'ignore'
  if (!consoleGodot) args = ['--log-file', fichier, ...args]
  const resultat = spawnSync(exe, args, {
    cwd: base, windowsHide: true, stdio: ['ignore', sortie, sortie],
    env: {...process.env, APPDATA: base, LOCALAPPDATA: base, TMP: base, TEMP: base,
      PHOTOS_BANC: '', DEPART_MS: String(Date.now())}
  })
  if (consoleGodot) fs.closeSync(sortie)
  if (resultat.error || resultat.status !== 0) throw resultat.error || Error('Échec de Godot. Voir ' + fichier)
  return fs.readFileSync(fichier, 'utf8').replaceAll('\r', '')
}

export function copier(source, destination) {
  // Liste blanche pour les fichiers internes. Pas de jonctions ni de dossiers cachés.
  if (!fs.existsSync(path.join(source, '.godot/global_script_class_cache.cfg')) ||
      !fs.existsSync(path.join(source, '.godot/imported'))) throw Error('Imports absents dans ' + source)
  fs.cpSync(source, destination, {recursive:true, errorOnExist:true, force:false, filter(f) {
    const rel = path.relative(source, f).split(path.sep).join('/')
    if (path.basename(f) === '.jouable' || fs.lstatSync(f).isSymbolicLink()) return false
    if (rel === '.godot' || rel === '.godot/imported' || rel.startsWith('.godot/imported/')) return true
    if (rel.startsWith('.godot/')) return ['.gdignore','global_script_class_cache.cfg','uid_cache.bin'].includes(path.basename(f))
    return !rel.startsWith('.') && !rel.includes('/.')
  }})
}

const profil = `[preset.0]
name="Windows Vulkan"
platform="Windows Desktop"
runnable=true
export_filter="all_resources"
include_filter="*.json,*.csv,*.txt"
exclude_filter=""
export_path="../jeu.exe"

[preset.0.options]
shader_baker/enabled=true
binary_format/architecture="x86_64"
`

function cuire(source, dossier, reglages, profilExport) {
  fs.mkdirSync(dossier, {recursive:true})
  const projet = reglages.replace(/\[autoload\][^]*?\[display\]/, '[display]')
    .replace('res://principal/principal.tscn', 'res://vide.tscn')
  fs.writeFileSync(path.join(dossier, 'project.godot'), projet)
  fs.writeFileSync(path.join(dossier, 'vide.tscn'), '[gd_scene format=3]\n[node name="Vide" type="Node"]\n')
  fs.writeFileSync(path.join(dossier, 'export_presets.cfg'), profilExport)
  let n = 0
  function visiter(rel) {
    for (const entree of fs.readdirSync(path.join(source, rel), {withFileTypes:true})) {
      if (entree.isSymbolicLink() || entree.name.startsWith('.') || ['outils','essais'].includes(entree.name)) continue
      const f = rel + entree.name
      if (entree.isDirectory()) {
        visiter(f + '/')
        continue
      }
      if (!/\.gdshader(inc)?$/.test(f)) continue
      const cible = path.join(dossier,f)
      fs.mkdirSync(path.dirname(cible), {recursive:true})
      fs.copyFileSync(path.join(source,f), cible)
      if (!f.endsWith('.gdshader')) continue
      const matiere = [
        '[gd_resource type="ShaderMaterial" format=3]',
        '[ext_resource type="Shader" path="res://' + f + '" id="1"]',
        '[resource]',
        'shader=ExtResource("1")',
        ''
      ]
      fs.writeFileSync(path.join(dossier, 'matiere' + (++n) + '.tres'), matiere.join('\n'))
    }
  }
  visiter('')
  return n
}

export function precuire(source, base, destination) {
  // Les ShaderMaterial créés par script échappent au parcours des scènes exportées.
  // Une matière par fichier dans un projet jetable suffit à les présenter au Baker.
  const atelier = path.join(base, 'four')
  const reglages = fs.readFileSync(path.join(source, 'project.godot'), 'utf8').replaceAll('\r','')
  const n = cuire(source, atelier, reglages, profil)
  const trace = lancer(base, ['--path', 'four', '--rendering-driver', 'vulkan', '--audio-driver', 'Dummy',
    '--export-pack', 'Windows Vulkan', path.join(base,'cuisson.pck')], 'cuisson', true)
  if (/SHADER ERROR|Failed to compile shader/.test(trace)) throw Error('Échec de compilation dans cuisson.txt')
  const sorties = path.join(atelier, '.godot/exported')
  let total = 0
  for (const f of fs.readdirSync(sorties, {recursive:true})) {
    const rel = f.split(path.sep).join('/').split('/shader_baker/Windows/vulkan/')[1]
    if (!rel?.endsWith('.vulkan.cache')) continue
    const cible = path.join(destination, '.godot/shader_cache', rel)
    fs.mkdirSync(path.dirname(cible), {recursive:true})
    fs.copyFileSync(path.join(sorties, f), cible)
    total++
  }
  if (!total) throw Error('Aucun SPIR-V produit. Voir cuisson.txt')
  console.log(n + ' matières présentées, ' + total + ' fichiers Vulkan préparés.')
  return total
}

if (path.resolve(process.argv[1]) === script) {
  const base = atelier()
  console.log('Construction dans ' + base)
  const edition = path.join(base,'Windows')
  fs.mkdirSync(edition)
  const cible = path.join(edition,'jeu')
  copier(jeu, cible)
  precuire(cible, base, cible)
  fs.copyFileSync(path.join(base,'.moteur',moteur+'.exe'),path.join(edition,moteur+'.exe'))
  fs.writeFileSync(path.join(edition,'Jouer.bat'),
    '@echo off\r\ncd /d "%~dp0"\r\nstart "" "' + moteur + '.exe" --path jeu\r\n')
  console.log('Dossier prêt à emporter, sans import au lancement\n' + edition)
}
