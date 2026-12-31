class_name ObjetsScannes
## Lit `ressources/objets/*.bin` (format : outils/fabriquer_objets.mjs) et donne chaque objet prêt à poser.

const FAMILLES: Array[String] = ["poterie", "cuivre", "bois", "table", "nature", "etoffe"]
## Les coussins n'ont pas d'image : ils prennent la laine.
const CASE_LAINE := 6


class Objet:
	var points: PackedVector3Array
	var normales: PackedVector3Array
	var uv: PackedVector2Array
	## Trois niveaux de détail, qui partagent les mêmes points.
	var niveaux: Array[PackedInt32Array] = []
	var taille: Vector3
	var case_image: int


var objets: Dictionary[StringName, Objet] = {}


func _init() -> void:
	var racine := ProjectSettings.globalize_path("res://").path_join("../ressources/objets").simplify_path()
	for i in FAMILLES.size():
		_ouvrir(racine.path_join(FAMILLES[i] + ".bin"), i if FAMILLES[i] != "etoffe" else CASE_LAINE)


func _ouvrir(chemin: String, case_image: int) -> void:
	var d := FileAccess.get_file_as_bytes(chemin)
	var lt := d.decode_u32(0)
	var tete: Dictionary = JSON.parse_string(d.slice(4, 4 + lt).get_string_from_utf8())
	# Chaque bloc est aligné sur quatre octets à partir du début du fichier.
	var o := _aligner(4 + lt + int(tete["image"]))
	var liste: Dictionary = tete["objets"]
	for nom: String in liste:
		var t: Dictionary = liste[nom]
		var n := int(t["sommets"])
		var mini := _vecteur(t["min"])
		var maxi := _vecteur(t["max"])
		var ob := Objet.new()
		ob.taille = maxi - mini
		ob.case_image = case_image
		var op := o
		var on := _aligner(op + n * 6)
		var ou := _aligner(on + n * 4)
		var oc := _aligner(ou + n * 4)
		var oi := _aligner(oc + n * 4)
		for i in n:
			var p := Vector3(d.decode_s16(op + i * 6), d.decode_s16(op + i * 6 + 2), d.decode_s16(op + i * 6 + 4))
			ob.points.append(mini + (p + Vector3.ONE * 32768.0) / 65535.0 * ob.taille)
			ob.normales.append(Vector3(d.decode_s8(on + i * 4), d.decode_s8(on + i * 4 + 1), d.decode_s8(on + i * 4 + 2)).normalized())
			var uv := Vector2(d.decode_u16(ou + i * 4), d.decode_u16(ou + i * 4 + 2)) / 65535.0
			# Sans image, le fichier ne range pas d'uv : on projette la laine de face.
			var q := ob.points[i]
			ob.uv.append(Vector2(q.x, q.y + q.z) / 0.64 if case_image == CASE_LAINE else uv)
		for k: float in t["niveaux"]:
			var ids := PackedInt32Array()
			for i in int(k):
				ids.append(d.decode_u16(oi + i * 2))
			ob.niveaux.append(ids)
			oi += int(k) * 2
		o = _aligner(oi)
		objets[StringName(nom)] = ob


func _aligner(v: int) -> int:
	return (v + 3) & ~3


func _vecteur(a: Array) -> Vector3:
	return Vector3(a[0], a[1], a[2])
