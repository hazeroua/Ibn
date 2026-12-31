class_name Etalonnage
## L'image finale de la version Three.js : un réglage par lieu et par heure, et l'on glisse de l'un à l'autre.
## Les tables de couleurs sont calculées d'avance par ville/outils/three/fabriquer_tables.mjs, avec leurs pas intermédiaires.

const OEIL: Array[String] = ["regard", "cible", "regardMin", "regardMax", "vignette", "grain", "eclat", "occlusion"]

## Ce que l'œil vise en ce moment : mêmes noms que dans src/coeur/rendu/ambiances.js.
var oeil: Dictionary[String, float] = {}
var nom := "jour"
var table: ImageTexture3D

var _planches: Planches
var _cote := 0
var _pas := 0
var _noms: Dictionary[String, int] = {}
var _tables: Dictionary[String, ImageTexture3D] = {}
# Indices du fondu en cours, résolus une fois au changement de lieu ou d'heure.
var _fondu: Array[ImageTexture3D] = []
var _avant := "jour"
var _t := 1.0
var _duree := 1.0


func _init() -> void:
	_planches = Ambiance.planches("tables")
	_cote = _planches.infos["cote"]
	_pas = _planches.infos["pas"]
	var noms: Array = _planches.infos["noms"]
	for k in noms.size():
		_noms[noms[k]] = k
	_fondu.resize(_pas + 1)
	_preparer_fondu()
	_poser()


func aller(vers: String, secondes: float) -> void:
	if vers == nom:
		return
	_avant = nom if _t >= 0.5 else _avant
	nom = vers
	_duree = maxf(secondes, 0.001)
	_t = 0.0 if secondes > 0.0 else 1.0
	_preparer_fondu()
	_poser()


## Vrai quand la table de couleurs a changé.
func avancer(delta: float) -> bool:
	if _t >= 1.0:
		return false
	_t = minf(1.0, _t + delta / _duree)
	var avant := table
	_poser()
	return table != avant


func _poser() -> void:
	var t := smoothstep(0.0, 1.0, _t)
	var a: Dictionary = _planches.infos["ambiances"][_avant]
	var b: Dictionary = _planches.infos["ambiances"][nom]
	for k in OEIL:
		oeil[k] = lerpf(a[k], b[k], t)
	table = _fondu[roundi(t * _pas)]


func _preparer_fondu() -> void:
	_fondu[0] = _table(_avant)
	_fondu[_pas] = _table(nom)
	if _t >= 1.0:
		return
	for i in range(1, _pas):
		var cle := "%s|%s|%d" % [_avant, nom, i]
		if not _noms.has(cle):
			cle = "%s|%s|%d" % [nom, _avant, _pas - i]
		_fondu[i] = _table(cle) if _noms.has(cle) else _fondu[i - 1]


func _table(cle: String) -> ImageTexture3D:
	if not _tables.has(cle):
		_tables[cle] = _planches.volume(_noms[cle] * _cote, _cote)
	return _tables[cle]
