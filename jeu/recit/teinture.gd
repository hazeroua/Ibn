extends Node
## Même squelette, mêmes patrons et mêmes distances que la foule. Le cuir
## recouvre le pied dans le maillage commun. Sa teinte change dans la salle.
## La copie des couleurs reste propre à cette instance, y compris en tailleur.
var chair: MeshInstance3D
var squelette: Skeleton3D
var dernier: Mesh
var nuances: Dictionary[Mesh,ArrayMesh] = {}
var ocre := false
var pieds_nus := false
var touches := 0

func installer(c: CorpsAnime, tunique: bool) -> void:
	squelette = c.squelette
	chair = c.squelette.get_node(^"Chair")
	ocre = tunique
	process_priority = 99
	c.add_child(self)
	set_process(ocre)

func dechausser(oui: bool) -> void:
	if pieds_nus==oui:
		return
	pieds_nus = oui
	dernier = null
	set_process(ocre or oui)
	if oui:
		squelette.skeleton_updated.connect(_voix)
	else:
		squelette.skeleton_updated.disconnect(_voix)
	if not oui and not ocre:
		chair.set_base(chair.mesh.get_rid())

func _voix() -> void:
	preload("res://recit/serment.gd").voix_basse(chair)

func _process(_delta: float) -> void:
	var m := chair.mesh as ArrayMesh
	if not m or m==dernier or not chair.is_visible_in_tree():
		return
	dernier = m
	if not nuances.has(m):
		nuances[m] = _bain(m)
	chair.set_base(nuances[m].get_rid())

func _bain(m: ArrayMesh) -> ArrayMesh:
	var a := m.surface_get_arrays(0)
	var couleurs: PackedColorArray = a[Mesh.ARRAY_COLOR]
	var pieces: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
	var repos: PackedFloat32Array = a[Mesh.ARRAY_CUSTOM0]
	touches = 0
	for i in couleurs.size():
		var piece := roundi(pieces[i].y)
		var c := couleurs[i]
		if ocre and (piece==1 or piece==2) and roundi(pieces[i].x)==5:
			# Garder l'assombrissement des coutures et les plis de la laine.
			var bain := Color("d98c21").srgb_to_linear()*clampf(.55+2.52*c.r,.73,1.18)
			couleurs[i] = Color(bain,c.a)
			touches += 1
		elif pieds_nus and repos[4*i+1]<.082 and (piece==9 or piece==0):
			var peau := Color("9c7555").srgb_to_linear()*lerpf(.62,1,smoothstep(0,.045,repos[4*i+1]))
			couleurs[i] = Color(peau,c.a)
			touches += 1
	if touches==0:
		return m
	a[Mesh.ARRAY_COLOR] = couleurs
	var copie := ArrayMesh.new()
	copie.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,[],{},Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT)
	copie.custom_aabb = m.custom_aabb
	copie.surface_set_material(0,m.surface_get_material(0))
	return copie
