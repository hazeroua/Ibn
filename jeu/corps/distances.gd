extends Node
## Un seul arbitrage par vue. Toutes les tailles sont arrêtées avant le
## premier changement de maille. Les bascules franches n'ajoutent pas de passe.
const PATRONS := ["marchand_ceinte_0","paysan_burnous_3","porteuse_foulard_0","mere_haik_2"]
const SEUILS := [3.0,7.5,14.7,24.5,29.5]
const RETOURS := [2.75,7.0,14.0,23.5,28.5]
const PLAFOND := 220000
const TAILLE_CELLULE := 18.0

class Figure:
	var chair: MeshInstance3D
	var corps: CorpsAnime
	var rang := false
	var mailles: Array[ArrayMesh] = []
	var pliees: Array[ArrayMesh] = []
	var tailleurs: Array[ArrayMesh] = []
	var assis := false
	var cout_debout := PackedInt32Array()
	var cout_plie := PackedInt32Array()
	var cout := PackedInt32Array()
	var niveau := 0
	var demande := 0
	var distance := 0.0
	var cellule := Vector2i.ZERO
	var silhouette := 0
	var largeur := 0.0
	var variante := -1
	var personne := &""
	var identite := -1
	var couleur := Color.WHITE
	var priorite := 0.0
	var origine: NodePath
	var objet: Mesh
	var chef: Figure
	var voisin := false
	var accessoire: MeshInstance3D
	var poids := 0

class Lot:
	var lieu := Vector2i.ZERO
	var forme := 0
	var nombre := 0
	var objet := MultiMeshInstance3D.new()

var figures: Array[Figure] = []
var ordre: Array[Figure] = []
var lots: Array[Lot] = []
var patrons: Array[ArrayMesh] = []
var largeurs := PackedFloat32Array()
var dernier_total := 0
var appels := 0
var _tour := 0
var _candidats: Array[Figure] = []
var _sondes: Array[CorpsAnime] = []
var _curseur := 0
var _nombre := 0
var _poses := 0
var sature := false
var _cout := 0.0
func compter(us: int) -> void:
	_cout = lerpf(_cout,float(us),0.05)
	sature = _cout > (1100 if sature else 1300)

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
	f.origine = chair.skeleton
	if c.get_parent() is PassantFoule:
		f.accessoire = (c.get_parent() as PassantFoule).geste._objet
	f.rang = rang
	f.mailles.append(source)
	f.mailles.append_array(source.get_meta(&"distances"))
	f.pliees = preload("res://corps/indices_plis.gd").reserver(source,f.mailles)
	for k in f.mailles.size():
		f.cout_debout.append(f.mailles[k].surface_get_array_index_len(0)/3)
		f.cout_plie.append(f.pliees[k].surface_get_array_index_len(0)/3)
	f.cout = f.cout_debout
	f.silhouette = int(c.get_meta(&"femme",false))*2 + int(c.traine)
	f.largeur = source.get_meta(&"demi_largeur",0.0)
	var teinte := sin(c.phase*54.1)
	f.couleur = Color(1.0+0.19*teinte,1.0,1.0-0.18*teinte,1.0)
	figures.append(f)
	if c.pose==&"assis":
		preparer_tailleur(c)
	ordre.resize(figures.size())
	_candidats.resize(figures.size())
	_sondes.resize(figures.size())
	chair.tree_exiting.connect(_oublier.bind(f),CONNECT_ONE_SHOT)


func preparer_tailleur(c: CorpsAnime) -> void:
	for f in figures:
		if f.corps==c and not f.rang and f.tailleurs.is_empty():
			for m in f.pliees:
				f.tailleurs.append(preload("res://corps/tailleur.gd").preparer(m))


func _oublier(f: Figure) -> void:
	figures.erase(f)
	ordre.clear()
	ordre.resize(figures.size())


func _ready() -> void:
	process_priority = 90
	process_physics_priority = -20
	_matiere.shader = preload("res://corps/silhouettes.gdshader")
	# Les quatre lots utilisent la même coupe que le dernier niveau individuel.
	for nom: String in PATRONS:
		var m := load("res://corps/donnees/fins/three_"+nom+".res") as ArrayMesh
		if m.has_meta(&"distances"):
			patrons.append(m.get_meta(&"distances")[4])
	for modele in patrons:
		var largeur := 0.0
		var donnees := modele.surface_get_arrays(0)
		var points: PackedVector3Array = donnees[Mesh.ARRAY_VERTEX]
		for i in donnees[Mesh.ARRAY_INDEX]:
			var p := points[i]
			if p.y > 1.31 and p.y < 1.415:
				largeur = maxf(largeur,absf(p.x))
		largeurs.append(largeur)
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
	var objets := 0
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
		if not c.sobre:
			k = 0
		elif k==0 and not f.voisin:
			k = 1
		if c.sobre and d>3.0 and (p-origine).dot(arriere)>2.0:
			k = maxi(k,3)
		f.assis = c.pose==&"assis" or c.pose==&"assis_siege" or c.pose==&"priere" or c.pose==&"en_selle"
		f.cout = f.cout_plie if f.assis else f.cout_debout
		f.demande = k
		f.distance = d if c.sobre else -1.0
		f.cellule = Vector2i(floori(p.x/TAILLE_CELLULE),floori(p.z/TAILLE_CELLULE))
		ordre[nombre] = f
		nombre += 1
		total += f.cout[k]
		objets += 1
		if f.accessoire and f.accessoire.mesh and d<=(36.0 if Reglages.qualite==0 else 60.0) and not c.rang:
			if f.objet!=f.accessoire.mesh:
				f.objet = f.accessoire.mesh
				var m := f.objet as ArrayMesh
				f.poids = maxi(m.surface_get_array_index_len(0),m.surface_get_array_len(0))/3
			total+=f.poids
			objets+=1
		if not f.rang and c._marteau and c._marteau.visible and d < 7.5:
			total += 280
			objets+=1
	var meilleur: Figure
	for i in nombre:
		var f := ordre[i]
		if f.demande==0 and f.corps.sobre:
			if not meilleur or f.distance<meilleur.distance:
				var avant := meilleur
				meilleur = f
				f = avant
			if f:
				total -= f.cout[0]-f.cout[1]
				f.demande = 1
	if total > PLAFOND or objets>160:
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
		if objets>160 and i>=nombre-(objets-160) and not f.rang and not f.corps.rang and f.distance>10:
			visible = false
			dernier_total -= f.cout[k]
		var limite := 12.0 if Reglages.qualite==0 else 20.0
		var fin := 36.0 if Reglages.qualite==0 else 60.0
		var ombre := k<4 and f.distance < limite
		if not f.rang:
			var drape := f.corps._drape
			drape.distance = 0 if f.corps.rang else smoothstep(fin-5,fin,f.distance)
			drape.tramer(drape._effacement,smoothstep(limite-5,limite,f.distance))
			f.corps._ombre = ombre
		var mode := GeometryInstance3D.SHADOW_CASTING_SETTING_ON if ombre else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if f.chair.cast_shadow != mode:
			f.chair.cast_shadow = mode
		if not visible:
			pass
		elif f.distance > (36.0 if Reglages.qualite == 0 else 60.0) and not f.rang and f.corps.pose != &"priere":
			visible = false
			dernier_total -= f.cout[k]
		elif k == 5 and not f.rang and f.corps.pose == &"debout" and (not f.accessoire or not f.accessoire.mesh) and f.corps._drape._effacement == 0.0 and f.distance >= 29.5:
			visible = not _grouper(f)
			if not visible:
				dernier_total += patrons[f.silhouette].surface_get_array_index_len(0)/3 - f.cout[k]
		if f.accessoire and f.accessoire.mesh:
			var montre := visible and not f.corps.rang and not (f.corps.get_parent() as PassantFoule).protege()
			if f.accessoire.visible!=montre:
				f.accessoire.visible = montre
			if montre:
				appels += 1
		if not f.rang:
			f.corps.en_lot = not visible and k == 5
		if f.chair.visible != visible:
			f.chair.visible = visible
		if visible:
			appels += 1
			var surface := f.pliees[k] if f.assis else f.mailles[k]
			if f.corps.pose==&"assis" and not f.tailleurs.is_empty():
				surface = f.tailleurs[k]
			if f.chair.mesh != surface:
				f.chair.mesh = surface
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
			var ecart := f.largeur - largeurs[l.forme] if f.largeur > 0 else 0.0
			m.set_instance_custom_data(l.nombre,Color(f.corps._cycle+f.corps._decalage,f.corps._marche,f.corps._drape.distance,ecart))
			l.nombre += 1
			return true
	return false


## Même registre pour la réserve, les quartiers et les bergers.
func _physics_process(_dt: float) -> void:
	var cam := get_viewport().get_camera_3d()
	if not cam:
		return
	if _tour%6==0:
		_choisir(cam)
	_tour += 1
	for i in _nombre:
		if not is_instance_valid(_sondes[i]):
			_nombre = 0
			return
		_sondes[i]._pieds.sonder = false
	if _nombre:
		var reste := 2
		for i in _nombre:
			var c := _sondes[_curseur%_nombre]
			_curseur += 1
			if (c._tour+1)%2==0 and c.distance<=(4 if Reglages.qualite==0 else 6):
				c._pieds.sonder = true
				reste-=1
				if reste==0:
					break

func _choisir(cam: Camera3D) -> void:
	var basse := Reglages.qualite==0
	var limite := 7.0 if basse else 10.0
	var n := 0
	_poses = 1
	var origine := cam.global_position
	for f in figures:
		var c := f.corps
		if not c.sobre or not c.is_visible_in_tree() or f.chair!=c._drape.maille:
			continue
		if c.rang or c.pose==&"priere":
			if f.chef:
				f.chef = null
				f.chair.skeleton = f.origine
			c.partage = false
			_poses += 1
			continue
		var p := c.global_position
		var d := origine.distance_to(p)
		var dans := d<2 or cam.is_position_in_frustum(p+Vector3.UP)
		var priorite := d - (1 if f.voisin else 0)
		if Monde.heros and d<limite:
			var r := p-Monde.heros.global_position
			var u := Monde.heros.velocity
			if (r-u*clampf(r.dot(u)/maxf(0.01,u.length_squared()),0,1.1)).length_squared()<2.25:
				priorite -= 2
		f.distance = d
		f.priorite = priorite if dans else d+100
		var j := n
		while j>0 and _candidats[j-1].priorite>f.priorite:
			_candidats[j] = _candidats[j-1]
			j-=1
		_candidats[j] = f
		n+=1
	_nombre = 0
	var tissus := 0
	for i in n:
		var f := _candidats[i]
		var c := f.corps
		f.voisin = _nombre<10 and f.distance<limite and f.priorite<100
		c.voisin = f.voisin
		c.ressort = not basse and f.voisin and tissus<2 and f.distance<4
		if c.ressort:
			tissus+=1
		if f.voisin:
			_sondes[_nombre] = c
			_nombre += 1
		else:
			c._pieds.sonder = false
		var chef: Figure
		var actif := f.distance< (36.0 if basse else 60.0) and (f.priorite<100 or f.distance<(12.0 if basse else 20.0))
		if actif and _poses>=(24 if basse else 40) and not f.voisin and not (f.accessoire and f.accessoire.mesh):
			for j in i:
				var g := _candidats[j]
				if g.personne==f.personne and g.corps.pose==c.pose and not g.corps.partage and not g.corps.en_lot and absf(wrapf(g.corps._cycle-c._cycle,-0.5,0.5))<0.24:
					chef = g
					break
		if chef!=f.chef:
			f.chef = chef
			f.chair.skeleton = f.chair.get_path_to(chef.corps.squelette) if chef else f.origine
		c.partage = chef!=null or not actif or _poses>=(24 if basse else 40)
		if not c.partage and not c.en_lot:
			_poses+=1
