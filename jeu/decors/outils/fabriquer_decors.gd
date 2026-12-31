extends SceneTree
## Fabrique tous les décors en maillages Godot, rangés dans `decors/modeles/`, avec leur poids en triangles.
## `node outils/godot.mjs script res://decors/outils/fabriquer_decors.gd [etal] [coin] [eau]` ; après `fabriquer_images.gd` et `importer`.

const DOSSIER := "res://decors/modeles/"
const VARIANTES := 2

var _scans: ObjetsScannes
var _matiere: ShaderMaterial
var _eau: ShaderMaterial
var _total := 0


func _initialize() -> void:
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(DOSSIER))
	_scans = ObjetsScannes.new()
	_matiere = _ranger_matiere("decor", true)
	_eau = _ranger_matiere("eau", false)
	print("nom : triangles de l'ombre et du fin, de près / à mi-distance / au loin")
	for i in EtalsDecor.METIERS.size():
		# Deux comptoirs par métier pour les niches de la ville, un étal complet sous sa toile pour dehors.
		for v in VARIANTES + 1:
			if not _voulu("etal"):
				continue
			var a := AtelierDecor.new(_scans, 100 + i * 10 + v)
			var toile := v == VARIANTES
			EtalsDecor.faire(a, EtalsDecor.METIERS[i], v % VARIANTES, toile)
			_ranger(a, "etal_" + EtalsDecor.METIERS[i] if toile else "comptoir_%s_%d" % [EtalsDecor.METIERS[i], v])
	var g := 500
	for nom: StringName in CoinsDecor.GROUPES:
		g += 1
		if not _voulu("coin" if nom in CoinsDecor.GROUPES else "eau"):
			continue
		var a := AtelierDecor.new(_scans, g)
		CoinsDecor.faire(a, nom)
		_ranger(a, "coin_" + nom)
	for nom: String in ["puits", "fontaine"]:
		g += 1
		if not _voulu("coin" if nom in CoinsDecor.GROUPES else "eau"):
			continue
		var a := AtelierDecor.new(_scans, g)
		var eau := LotDecor.new()
		if nom == "puits":
			EauxDecor.puits(a, eau)
		else:
			EauxDecor.fontaine(a, eau)
		_ranger(a, nom)
		_sauver(eau, nom + "_eau", _eau)
	print("en tout : %.1f Mo" % (_total / 1048576.0))
	quit()


## Tout, ou seulement les familles nommées sur la ligne de commande : etal, coin, eau.
func _voulu(famille: String) -> bool:
	var l := OS.get_cmdline_args()
	return famille in l or not ("etal" in l or "coin" in l or "eau" in l)


func _ranger_matiere(nom: String, avec_couleurs: bool) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load("res://decors/%s.gdshader" % nom)
	if avec_couleurs:
		m.set_shader_parameter(&"couleurs", load("res://decors/images/couleurs.webp"))
	m.set_shader_parameter(&"reliefs", load("res://decors/images/reliefs.webp"))
	var chemin := "res://decors/%s.tres" % nom
	ResourceSaver.save(m, chemin)
	m.take_over_path(chemin)
	return m


func _ranger(a: AtelierDecor, nom: String) -> void:
	_sauver(a.gros, nom, _matiere)
	_sauver(a.petits, nom + "_fin", _matiere)
	var l := PackedStringArray()
	for i in 3:
		l.append("%d+%d" % [a.gros.triangles(i), a.petits.triangles(i)])
	var b := _bornes(a.gros.points).merge(_bornes(a.petits.points))
	print("%-26s %s   x %.2f..%.2f  y %.2f..%.2f  z %.2f..%.2f" % [nom, " / ".join(l), b.position.x, b.end.x, b.position.y, b.end.y, b.position.z, b.end.z])


func _sauver(lot: LotDecor, nom: String, matiere: Material) -> void:
	var chemin := DOSSIER + nom + ".res"
	if lot.points.is_empty():
		return
	var e := ResourceSaver.save(lot.maille(matiere), chemin, ResourceSaver.FLAG_COMPRESS)
	if e != OK:
		printerr("ERREUR : ", chemin, " : ", error_string(e))
	_total += FileAccess.get_file_as_bytes(chemin).size()


func _bornes(p: PackedVector3Array) -> AABB:
	var b := AABB(p[0] if p.size() else Vector3.ZERO, Vector3.ZERO)
	for q in p:
		b = b.expand(q)
	return b
