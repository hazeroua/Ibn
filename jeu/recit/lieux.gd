extends RefCounted
## Noms Three et sens d'origine conservés. Les ajouts du lieu ne masquent jamais la source.
var ancres: Dictionary
var ville: Dictionary
var ecole: Dictionary
var points: Dictionary[String,Vector3] = {}
var chemins: Dictionary
var marche: Array[String] = []
var course: Array[String] = []
var sauts: Dictionary[String,bool] = {}

static func lire(nom: String) -> Variant:
	var chemin := "res://recit/donnees/"+nom+".json"
	if not FileAccess.file_exists(chemin):
		return null
	return JSON.parse_string(FileAccess.get_file_as_string(chemin))

func ouvrir(etapes: Array) -> bool:
	ancres = lire("ancres")
	ville = lire("tunis")
	ecole = lire("ecole")
	ancres.merge(ecole.places,true)
	chemins = lire("chemins")
	var ecarts: Dictionary = lire("ecarts")
	for nom: String in ancres:
		var a: Dictionary = ancres[nom]
		points[nom] = Vector3(a.x,a.y,a.z)
		if a.get("saut",false):
			sauts[nom] = true
	for table: Dictionary in [ecarts,ville.reperes]:
		for nom: String in table:
			var p: Array = table[nom]
			points[nom] = Vector3(p[0],p[1],p[2])
	for nom: String in ville.sauts:
		sauts[nom] = true
	for e: Dictionary in etapes:
		if e.type == "suivre":
			for nom: String in e.chemin:
				marche.append_array(chemins.get(nom,[nom]))
		if e.type == "poursuite":
			for nom: String in chemins[e.parcours]:
				course.append_array(ville.avant.get(nom,[]))
				course.append(nom)
	for nom in marche+course:
		if not points.has(nom):
			return false
	return not marche.is_empty() and not course.is_empty()

func cap(nom: String) -> float:
	return wrapf(float(ancres[nom].angle)+PI,-PI,PI)
