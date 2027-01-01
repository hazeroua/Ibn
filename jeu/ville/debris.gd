extends Node3D
## Les pailles restent dans leurs cases d'origine. Le moteur trie les boîtes
## et la rue dessine les deux faces avec sa propre hauteur, même de dos.
var _lots: Array[MultiMeshInstance3D] = []
var _matieres: Dictionary[Mesh,ShaderMaterial] = {}
var _hauteurs: Dictionary[Mesh,float] = {}
var _marges := PackedFloat32Array()

func repartir(decors: Node) -> void:
	name = "Debris"
	for n in decors.get_children():
		var i := n as MultiMeshInstance3D
		if not i: continue
		var m := i.multimesh
		if m.mesh.surface_get_material(0)!=Ambiance.matiere(&"menu"): continue
		var donnees: Array = i.get_meta(&"bornes_sol") if i.has_meta(&"bornes_sol") else preload("res://principal/series.gd").sol(m)
		if i.has_meta(&"bornes_sol"): i.remove_meta(&"bornes_sol")
		i.set_meta(&"pavage",true)
		var hauteur: float = donnees[1]
		var boite: AABB = donnees[0]
		boite.position.y += Monde.SOL_TUNIS-i.position.y
		i.custom_aabb = boite
		i.visibility_range_end = 0.
		i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		_hauteurs[m.mesh] = maxf(hauteur,_hauteurs.get(m.mesh,0.))
		_lots.append(i)
		_marges.append(i.custom_aabb.size.length()*.5)

func _ready() -> void:
	Reglages.change.connect(_regler)
	_regler()

func _regler() -> void:
	var source := Ambiance.matiere(&"menu")
	for forme in _hauteurs:
		if not _matieres.has(forme):
			_matieres[forme] = source.duplicate()
		var mat := _matieres[forme]
		mat.set_shader_parameter(&"finesse",Reglages.profil)
		# Le fondu du pavage commence aux 72 % du rayon.
		mat.set_shader_parameter(&"fin_debris",Reglages.vision.limite(_hauteurs[forme])/.72)
	for k in _lots.size():
		var i := _lots[k]
		var m := i.multimesh
		var mat := _matieres[m.mesh]
		i.material_override = mat
		i.visibility_range_end_margin = 0.
		i.visibility_range_end = float(mat.get_shader_parameter(&"fin_debris"))+_marges[k]
		m.visible_instance_count = ceili(m.instance_count*Reglages.vision.densite)
