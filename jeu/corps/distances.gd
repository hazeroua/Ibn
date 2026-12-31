extends Node
## Un seul arbitrage par vue. Toutes les tailles sont arrêtées avant le
## premier changement de maille. Les bascules franches n'ajoutent pas de passe.
const SEUILS := [3.0,7.5,14.7,24.5,29.5]
const RETOURS := [2.75,7.0,14.0,23.5,28.5]
const PLAFOND := 220000
const TAILLE_CELLULE := 18.0

class Figure:
	var chair: MeshInstance3D
	var corps: CorpsAnime
	var rang := false
	var mailles: Array[ArrayMesh] = []
	var cout := PackedInt32Array()
	var niveau := 0
	var demande := 0
	var distance := 0.0
	var cellule := Vector2i.ZERO
	var silhouette := 0
	var variante := -1
	var personne := &""
	var identite := -1
	var couleur := Color.WHITE

class Lot:
	var lieu := Vector2i.ZERO
	var forme := 0
	var nombre := 0
	var objet := MultiMeshInstance3D.new()

var figures: Array[Figure] = []
var ordre: Array[Figure] = []
var lots: Array[Lot] = []
var patrons: Array[ArrayMesh] = []
var dernier_total := 0
var appels := 0
var _matiere := ShaderMaterial.new()


# À la naissance seulement. Deux tenues du même acteur retrouvent la
# même variante. Les demandes explicites des scènes restent prioritaires.
func choisir(c: CorpsAnime, chemin: String) -> String:
	if not c.sobre or c.get_meta(&"variante_imposee",false):
		return chemin
	var nom: StringName = c.get_meta(&"personne")
	var identite: int = c.get_meta(&"identite")
	var occupe := 0
	var prefere := chemin.get_basename().right(1).to_int()
	for f in figures:
		if f.personne != nom or f.rang:
			continue
		if f.identite == identite:
			prefere = f.variante
			occupe = 0
			break
		if f.chair.global_position.distance_squared_to(c.global_position) < 100.0:
			occupe |= 1 << f.variante
	for k in 4:
		var j := (prefere+k)%4
		if not (occupe & (1 << j)):
			return chemin.left(-5)+str(j)+".res"
	return chemin


func inscrire(c: CorpsAnime, chair: MeshInstance3D, source: ArrayMesh, rang: bool) -> void:
	if not source.has_meta(&"distances"):
		return
	var f := Figure.new()
	f.corps = c
	f.personne = c.get_meta(&"personne",&"heros")
	f.identite = c.get_meta(&"identite",-1)
	if c.sobre:
		f.variante = source.resource_path.get_basename().right(1).to_int()
	f.chair = chair
	f.rang = rang
	f.mailles.append(source)
	f.mailles.append_array(source.get_meta(&"distances"))
	for m in f.mailles:
		f.cout.append(m.surface_get_array_index_len(0)/3)
	f.silhouette = int(c.get_meta(&"femme",false))*2 + int(c.traine)
	var teinte := sin(c.phase*54.1)
	f.couleur = Color(1.0+0.19*teinte,1.0,1.0-0.18*teinte,1.0)
	figures.append(f)
	ordre.resize(figures.size())
	chair.tree_exiting.connect(_oublier.bind(f),CONNECT_ONE_SHOT)


func _oublier(f: Figure) -> void:
	figures.erase(f)
	ordre.clear()
	ordre.resize(figures.size())


func _ready() -> void:
	process_priority = 90
	_matiere.shader = preload("res://corps/silhouettes.gdshader")
	for nom: String in ["marchand_ceinte_0","paysan_burnous_3","porteuse_foulard_0","mere_haik_2"]:
		var m := load("res://corps/donnees/fins/three_"+nom+".res") as ArrayMesh
		if m.has_meta(&"distances"):
			patrons.append(m.get_meta(&"distances")[4])
	# Réserve fixe. Au-delà, la silhouette individuelle garde sa pose.
	for i in 16:
		var l := Lot.new()
		var m := MultiMesh.new()
		m.transform_format = MultiMesh.TRANSFORM_3D
		m.use_colors = true
		m.use_custom_data = true
		m.instance_count = 64
		m.visible_instance_count = 0
		l.objet.multimesh = m
		l.objet.material_override = _matiere
		l.objet.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(l.objet)
		lots.append(l)


func _process(_delta: float) -> void:
	var cam := get_viewport().get_camera_3d()
	if not cam:
		return
	var nombre := 0
	var total := 0
	var origine := cam.global_position
	var arriere := cam.global_basis.z
	for f in figures:
		var c := f.corps
		if not f.chair.get_parent_node_3d().is_visible_in_tree():
			continue
		var p := f.chair.global_position
		var d := p.distance_to(origine)
		var k := f.niveau
		while k < 5 and d >= SEUILS[k]:
			k += 1
		while k > 0 and d < RETOURS[k-1]:
			k -= 1
		if d>3.0 and (p-origine).dot(arriere)>2.0:
			k = maxi(k,3)
		f.demande = k
		f.distance = d if c.sobre else -1.0
		f.cellule = Vector2i(floori(p.x/TAILLE_CELLULE),floori(p.z/TAILLE_CELLULE))
		ordre[nombre] = f
		nombre += 1
		total += f.cout[k]
		if not f.rang and c._marteau and c._marteau.visible and d < 7.5:
			total += 280
	if total > PLAFOND:
		# Tri exceptionnel, dans la réserve déjà dimensionnée.
		for i in range(1,nombre):
			var f := ordre[i]
			var j := i
			while j > 0 and ordre[j-1].distance > f.distance:
				ordre[j] = ordre[j-1]
				j -= 1
			ordre[j] = f
	for palier in range(1,6):
		if total <= PLAFOND:
			break
		for i in range(nombre-1,-1,-1):
			var f := ordre[i]
			if f.demande >= palier or f.distance < 0:
				continue
			total -= f.cout[f.demande]-f.cout[palier]
			f.demande = palier
			if total <= PLAFOND:
				break
	dernier_total = total
	appels = 0
	for l in lots:
		l.nombre = 0
	for i in nombre:
		var f := ordre[i]
		var k := f.demande
		var visible := true
		var ombre := k<4 and f.distance < (10.0 if Reglages.qualite==0 else 24.0)
		var mode := GeometryInstance3D.SHADOW_CASTING_SETTING_ON if ombre else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if f.chair.cast_shadow != mode:
			f.chair.cast_shadow = mode
		if f.distance > (36.0 if Reglages.qualite == 0 else 60.0) and not f.rang and f.corps.pose != &"priere":
			visible = false
			dernier_total -= f.cout[k]
		elif k == 5 and not f.rang and f.corps.pose == &"debout" and f.corps._drape._effacement == 0.0 and f.distance >= 29.5:
			visible = not _grouper(f)
			if not visible:
				dernier_total += patrons[f.silhouette].surface_get_array_index_len(0)/3 - f.cout[k]
		if not f.rang:
			f.corps.en_lot = not visible and k == 5
		if f.chair.visible != visible:
			f.chair.visible = visible
		if visible:
			appels += 1
			if f.chair.mesh != f.mailles[k]:
				f.chair.mesh = f.mailles[k]
		f.niveau = k
	for l in lots:
		if l.nombre > 0:
			appels += 1
		if l.objet.multimesh.visible_instance_count != l.nombre:
			l.objet.multimesh.visible_instance_count = l.nombre


func _grouper(f: Figure) -> bool:
	if patrons.size() < 4:
		return false
	for l in lots:
		if not l.nombre:
			l.lieu = f.cellule
			l.forme = f.silhouette
			if l.objet.multimesh.mesh != patrons[l.forme]:
				l.objet.multimesh.mesh = patrons[l.forme]
		if l.lieu == f.cellule and l.forme == f.silhouette and l.nombre < 64:
			var m := l.objet.multimesh
			m.set_instance_transform(l.nombre,f.chair.global_transform)
			m.set_instance_color(l.nombre,f.couleur)
			m.set_instance_custom_data(l.nombre,Color(f.corps.phase,f.corps._marche,0,0))
			l.nombre += 1
			return true
	return false
