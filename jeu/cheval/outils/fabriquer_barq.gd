extends SceneTree
## Fabrique Barq et le range en ressources : `node outils/godot.mjs script res://cheval/outils/fabriquer_barq.gd`.
## La peau, longue à tirer, est gardée hors du dépôt tant que sa forme ne change pas. `-- mouvements` ne refait que les allures.

const Chair := preload("res://cheval/outils/chair.gd")
const Peau := preload("res://cheval/outils/peau.gd")
const Morceaux := preload("res://cheval/outils/morceaux.gd")
const Harnais := preload("res://cheval/outils/harnais.gd")
const Crins := preload("res://cheval/outils/crins.gd")
const Mouvements := preload("res://cheval/outils/mouvements.gd")
const DOSSIER := "res://cheval/barq/"

var _debut := Time.get_ticks_msec()


func _initialize() -> void:
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(DOSSIER))
	_mouvements()
	if not "mouvements" in OS.get_cmdline_user_args():
		_corps()
	quit()


func _dire(quoi: String) -> void:
	print("%6d ms  %s" % [Time.get_ticks_msec() - _debut, quoi])


func _ranger(r: Resource, nom: String) -> void:
	var e := ResourceSaver.save(r, DOSSIER + nom, ResourceSaver.FLAG_COMPRESS)
	if e != OK:
		printerr("ERREUR : ", nom, " ne se range pas : ", error_string(e))


func _mouvements() -> void:
	var m := Mouvements.new()
	_ranger(m.bibliotheque(), "mouvements.res")
	_dire("mouvements ; membre trop court d'au plus %.1f mm" % (m.pire * 1000.0))


func _corps() -> void:
	var chair := Chair.new()
	var peau := _peau(chair)
	var choix := 0
	while peau.niveaux_tires[choix].size() / 3 > 26000:
		choix += 1
	var b := Morceaux.new(chair)
	_ajouter_peau(b, peau, peau.niveaux_tires[choix])
	_dire("peau : %d triangles, %d aretes ouvertes" % [b.t.size() / 3, Peau.trous(b.t, b.p)])
	var h := Harnais.new(b)
	h.yeux()
	h.harnacher()
	_ranger(_avec_niveaux(b), "corps.res")
	_dire("corps et harnais : %d triangles" % (b.t.size() / 3))
	var c := Crins.new(Morceaux.new(chair))
	c.pousser()
	c.b.t = c.triangles(1)
	var crins := ArrayMesh.new()
	crins.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, c.b.tableaux(), [], {0.02: c.triangles(2), 0.05: c.triangles(4)}, Morceaux.format())
	_ranger(crins, "crins.res")
	_dire("crins : %d triangles, puis %d et %d" % [c.b.t.size() / 3, c.triangles(2).size() / 3, c.triangles(4).size() / 3])
	var o := choix
	while peau.niveaux_tires[o].size() / 3 > 3200:
		o += 1
	var s := Morceaux.new(chair)
	_ajouter_peau(s, peau, peau.niveaux_tires[o], -0.007)
	var tab := s.tableaux()
	for inutile: int in [Mesh.ARRAY_COLOR, Mesh.ARRAY_TEX_UV, Mesh.ARRAY_TEX_UV2, Mesh.ARRAY_CUSTOM0]:
		tab[inutile] = null
	var ombre := ArrayMesh.new()
	ombre.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, tab)
	_ranger(ombre, "ombre.res")
	_dire("ombre : %d triangles, %d aretes ouvertes" % [s.t.size() / 3, Peau.trous(s.t, s.p)])


func _peau(chair: Chair) -> Peau:
	var peau := Peau.new(chair)
	var cle := (FileAccess.get_file_as_string("res://cheval/outils/chair.gd") + FileAccess.get_file_as_string("res://cheval/outils/peau.gd")).md5_text()
	var chemin := "user://barq_peau_%s.bin" % cle
	var conserver := not "sans-cache" in OS.get_cmdline_user_args()
	if conserver and FileAccess.file_exists(chemin):
		var lu: Array = FileAccess.open(chemin, FileAccess.READ).get_var()
		peau.points = lu[0]
		peau.normales = lu[1]
		peau.niveaux_tires = lu[2]
		_dire("peau reprise")
		return peau
	peau.tirer()
	_dire("peau tirée : %d triangles" % (peau.triangles.size() / 3))
	peau.niveaux_tires = peau.niveaux().slice(1)
	var cache := FileAccess.open(chemin, FileAccess.WRITE) if conserver else null
	if cache:
		cache.store_var([peau.points, peau.normales, peau.niveaux_tires])
	return peau


## Ne garde que les sommets utiles, et leur donne os, teinte de creux et place au repos.
func _ajouter_peau(b: Morceaux, peau: Peau, tri: PackedInt32Array, gonfle := 0.0) -> void:
	var rangs := {}
	for i in tri:
		if not rangs.has(i):
			var q := peau.points[i]
			var g := peau.normales[i]
			var creux := b.chair.degagement(q, g) if gonfle == 0.0 else 1.0
			# Relief musculaire et orientation au repos pour peindre la robe, même en pleine extension.
			var relief := clampf(b.chair.muscle(q.x, q.y, q.z), -0.03, 0.025)
			rangs[i] = b.sommet(q + g * gonfle, g, Color(1, 1, 1, creux), Vector2(relief, g.y), Vector2.ZERO, b.peser(q))
	var liste := PackedInt32Array()
	for i in tri:
		liste.append(rangs[i])
	# Revérifier les faces des plis fins après simplification et retrait de l’ombre.
	Peau.orienter(b.p, b.n, liste)
	b.t.append_array(liste)


func _avec_niveaux(b: Morceaux) -> ArrayMesh:
	var m := ImporterMesh.new()
	m.add_surface(Mesh.PRIMITIVE_TRIANGLES, b.tableaux(), [], {}, null, "barq", Morceaux.format())
	m.generate_lods(60.0, 25.0, [])
	var t := PackedStringArray()
	for i in m.get_surface_lod_count(0):
		t.append("%d (%.3f)" % [m.get_surface_lod_indices(0, i).size() / 3, m.get_surface_lod_size(0, i)])
	_dire("niveaux : " + ", ".join(t))
	return m.get_mesh()
