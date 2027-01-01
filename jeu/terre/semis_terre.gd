class_name SemisTerre
extends Node3D
## Une silhouette permanente par plante. Les lots des détails sont préparés
## par espèce en tranches, dans toutes les directions, avant leur fondu.
const COTE := 16.
const GARDE := 6.5
## Hauteurs projetées en pixels de référence pour les relais. Zéro indique
## le dernier modèle, dont la fin dépend seulement de la projection commune.
const ARBRE := [760.,320.,128.,52.,0.]
const PALMIER := [440.,136.,0.]
const BUISSON := [300.,135.,54.,0.]
const PIERRE := [65.,0.]
const CAILLASSE := [32.,0.]
const MURET := [135.,44.,0.]
const FRICHE := [55.,0.]
const ROSEAU := [95.,0.]
const FAMILLES: Dictionary[StringName, Array] = {
	&"lentisque_a": BUISSON, &"lentisque_c": BUISSON, &"epineux_a": BUISSON, &"laurier": BUISSON, &"tamaris": BUISSON,
	&"bloc_a": PIERRE, &"bloc_c": PIERRE, &"bloc_d": PIERRE, &"pierre_a": CAILLASSE, &"pierre_b": CAILLASSE,
	&"palmier_a": PALMIER, &"palmier_b": PALMIER, &"muret": MURET, &"roseau": ROSEAU, &"asphodeles": FRICHE,
}
const OMBRE := 15.0

var flore: DonneesFlore
var semis: DonneesSemis
var matieres: Array[ShaderMaterial] = []
var feuillages_proches: Array[ShaderMaterial] = []


class Ilot:
	var boite := AABB()
	var retenu := false
	var centre: Vector2
	var rayon := 0.
	var places := PackedFloat32Array()
	var hauteur := 0.


class Espece:
	var portees: Array[float] = []
	var nom: StringName
	var dimensions: Vector3
	var cases := {}
	var centre := Vector2.INF
	var ilots: Array[Ilot] = []
	var maximum := 0.
	var dernier := Vector2.INF
	## Un lot par niveau, puis celui des ombres.
	var lots: Array[MultiMesh] = []
	var noeuds: Array[MultiMeshInstance3D] = []
	var tampons: Array[PackedFloat32Array] = []
	var tailles := PackedInt32Array()


	## Copier les douze valeurs sur place, sans créer de tranche temporaire.
	func copier(k: int, plantes: PackedFloat32Array, debut: int, nombre: int) -> void:
		var t := tampons[k]
		var cible := tailles[k]
		for i in nombre:
			t[cible + i] = plantes[debut + i]
		tailles[k] = cible + nombre


var _especes: Array[Espece] = []
var _faites: Dictionary[String, ShaderMaterial] = {}
var _oeil := Vector2.INF
var _rang := 0
var _rang_ilot := 0
var _derniere_projection := Vector4.ZERO
var _en_selle := false
var _couleurs: TextureLayered
var _reliefs: TextureLayered


func _ready() -> void:
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	_couleurs = load("res://terre/flore/couleurs.webp") as TextureLayered
	_reliefs = load("res://terre/flore/reliefs.webp") as TextureLayered
	# Les arbres des cours et des places viennent avec la ville.
	var ville: DonneesSemis = null
	if ResourceLoader.exists("res://fabrique/arbres.res"):
		ville = load("res://fabrique/arbres.res")
	for nom in semis.places:
		_preparer(nom, ville.places.get(nom, PackedFloat32Array()) if ville else PackedFloat32Array())
	if ville:
		for nom in ville.places:
			if not semis.places.has(nom):
				_preparer(nom, ville.places[nom])
	_regler()
	Reglages.change.connect(_regler)
	_poser_troncs()


func _regler() -> void:
	_oeil = Vector2.INF
	for e in _especes:
		e.dernier = Vector2.INF
		for bloc in e.ilots:
			bloc.rayon = Reglages.vision.limite(bloc.hauteur)*Reglages.vision.BORD+bloc.boite.size.length()*.5+48.


static func matiere_dattier() -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load("res://terre/palme.gdshader")
	m.set_shader_parameter(&"pennon", load("res://terre/palme_feuille.res"))
	m.set_shader_parameter(&"ecorce", load("res://terre/palme_bois.res"))
	m.set_shader_parameter(&"regimes", load("res://terre/palme_dattes.res"))
	m.set_shader_parameter(&"silhouettes", load("res://terre/palme_vues.res"))
	return m


func _matiere(dimensions: Vector3, de: float, a: float, dattier := false, ombre := false) -> ShaderMaterial:
	var cle := str(dimensions,de," ",a," ",dattier," ",ombre)
	if not _faites.has(cle):
		var m := matiere_dattier() if dattier else ShaderMaterial.new()
		if not dattier:
			m.shader = load("res://terre/flore.gdshader")
			m.set_shader_parameter(&"couleurs", _couleurs)
			m.set_shader_parameter(&"reliefs", _reliefs)
		_faites[cle] = m
		matieres.append(m)
		m.set_shader_parameter(&"semis_dimensions",dimensions)
		m.set_shader_parameter(&"portee",Vector4(de,a,float(ombre),1.))
		if not ombre and a>0.:
			feuillages_proches.append(m)
	return _faites[cle]


func _preparer(nom: StringName, en_plus: PackedFloat32Array) -> void:
	var formes: Array = [_friche(true), _friche(false)] if nom == &"asphodeles" else flore.formes[nom]
	var places: PackedFloat32Array = semis.places.get(nom, PackedFloat32Array())
	places = places + en_plus
	var dattier := nom in [&"palmier_a", &"palmier_b"]
	if dattier:
		# Au chargement seulement. Respecter l'azimut et la taille tirés au semis.
		for i in range(0, places.size(), 12):
			var b := Basis(Vector3(places[i], places[i+4], places[i+8]), Vector3(places[i+1], places[i+5], places[i+9]), Vector3(places[i+2], places[i+6], places[i+10]))
			var tirage := sin(places[i+3]*6.47 + places[i+11]*9.21)
			var h := 9.35 if nom == &"palmier_a" else 8.55
			var taille := b.y.length()
			b = b.orthonormalized() * Basis(Vector3.BACK, tirage*0.047)
			var largeur := clampf(taille, 0.94, 1.04)
			b = b * Basis.from_scale(Vector3(largeur, clampf(taille+0.045*tirage,7.1/h,10.9/h), largeur))
			for j in 3:
				for k in 3:
					places[i+j*4+k] = b[k][j]
	var e := Espece.new()
	e.nom = nom
	e.portees.assign(FAMILLES.get(nom, ARBRE))
	# Les dernières mailles des pierres atteignent encore 268 faces. Un
	# volume partagé ou une couronne de feuillage suffit au bout du champ.
	if e.portees==ARBRE:
		# La cime croisée conserve le ton des feuilles de la même espèce.
		formes = formes.duplicate()
		formes.append(_profil(formes.back(),true,false,true))
		e.portees.insert(e.portees.size()-1,24.)
	elif e.portees!=PALMIER:
		var feuilles := e.portees==BUISSON or e.portees==ROSEAU or e.portees==FRICHE
		formes = formes.duplicate()
		formes.append(_profil(formes.back(),feuilles,e.portees==MURET))
		e.portees.insert(e.portees.size()-1,21. if feuilles else 17.)
	var fin := e.portees.size()-1
	e.dimensions = formes[0].get_aabb().size.max(formes[fin].get_aabb().size)
	var ilots := {}
	for j in range(0,places.size(),12):
		var pied := Vector2(places[j+3],places[j+11])
		var c := Vector2i((pied/COTE).floor())
		var tuile := Vector2i((pied/88.).floor())
		if not e.cases.has(c): e.cases[c] = PackedFloat32Array()
		if not ilots.has(tuile):
			var ilot := Ilot.new()
			ilots[tuile] = ilot
			e.ilots.append(ilot)
		var t := places.slice(j,j+12)
		e.cases[c].append_array(t)
		var bloc: Ilot = ilots[tuile]
		var sommet := Vector3(t[3],t[7],t[11])
		bloc.boite = AABB(sommet,Vector3.ZERO) if bloc.places.is_empty() else bloc.boite.expand(sommet)
		bloc.places.append_array(t)
		bloc.hauteur = maxf(bloc.hauteur,Vector3(t[4],t[5],t[6]).abs().dot(e.dimensions))
		e.maximum = maxf(e.maximum,bloc.hauteur)
	for k in e.portees.size():
		var mat := _matiere(e.dimensions,e.portees[k-1] if k else 0.,e.portees[k],dattier)
		_lot(e,formes[k],mat,false)
	_lot(e, formes[1 if dattier else mini(3,formes.size()-1)], _matiere(e.dimensions,0.,OMBRE,dattier,true), true)
	e.tailles.resize(e.lots.size())
	# Borne commune de préparation, jamais utilisée comme seuil de disparition.
	var detail := _capacite(places,180.) # 92 × 1,70 + réserve et rayon de case
	var proche := _capacite(places,82.)
	for k in e.lots.size():
		if k==fin:
			for bloc in e.ilots:
				var p := bloc.boite.get_center()
				bloc.centre = Vector2(p.x,p.z)
			e.lots[k].instance_count = places.size()/12
			e.tampons[k].resize(places.size())
			continue
		var capacite := detail if k==fin-1 or (k<fin and e.maximum*940./e.portees[k]>24.) else proche
		e.lots[k].instance_count = capacite
		e.tampons[k].resize(capacite*12)
	_especes.append(e)


## Un tampon par matière. Les îlots sont regroupés sans tri ni découpe
## par angle. À 12 m/s, 48 m de garde couvrent plus de deux tours de file.
func _assembler(e: Espece,ici: Vector2) -> void:
	var change := not e.dernier.is_finite()
	e.dernier=ici
	for bloc in e.ilots:
		var utile := ici.distance_squared_to(bloc.centre)<bloc.rayon*bloc.rayon
		if utile!=bloc.retenu: change=true
		bloc.retenu=utile
	if not change: return
	var k := e.portees.size()-1
	e.tailles[k]=0
	var boite := AABB()
	for bloc in e.ilots:
		if not bloc.retenu: continue
		boite = bloc.boite if e.tailles[k]==0 else boite.merge(bloc.boite)
		e.copier(k,bloc.places,0,bloc.places.size())
	var n := e.noeuds[k]
	n.visible = e.tailles[k]>0
	e.lots[k].visible_instance_count = e.tailles[k]/12
	if n.visible:
		e.lots[k].buffer = e.tampons[k]
		n.custom_aabb = boite.grow(2.*maxf(e.maximum,e.dimensions.length())+1.)


func _profil(source: ArrayMesh,feuilles: bool,muret: bool,arbre := false) -> Mesh:
	var a := source.surface_get_arrays(0)
	var couleurs: PackedColorArray = a[Mesh.ARRAY_COLOR]
	var ton := couleurs[0]
	var b := source.get_aabb()
	var s := SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	if feuilles:
		# Une couronne reprend la vignette du premier bouquet. Afficher
		# la planche entière alignerait seize bouquets séparés dans le ciel.
		var vignettes: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
		var cadre := Rect2(Vector2.ZERO,Vector2.ONE)
		for j in couleurs.size():
			var code := roundi(couleurs[j].r*255.)
			if code>=16 and code<80:
				ton = couleurs[j]
				if code<48 and j+3<vignettes.size():
					var image := Rect2(vignettes[j],Vector2.ZERO)
					for k in range(j+1,j+4): image=image.expand(vignettes[k])
					if image.has_area(): cadre=image
				break
		if arbre:
			# Les quatre triangles du feuillage laissent le tronc visible.
			var bas := b.get_center()-Vector3.UP*b.size.y*.5
			for axe: Vector3 in [Vector3.RIGHT,Vector3.BACK]:
				for v: Vector3 in [-axe*.025,axe*.025,Vector3.UP*.54]:
					s.set_normal(Vector3.UP)
					s.set_uv(Vector2(.5,.5))
					s.set_color(couleurs[0])
					s.add_vertex(bas+b.size*v)
			b.position.y += b.size.y*.2
			b.size.y *= .8
		for axe: Vector3 in [Vector3.RIGHT,Vector3.BACK]:
			for k: int in [0,1,2,1,3,2]:
				var u := Vector2(k%2,k/2)
				s.set_uv(cadre.position+u*cadre.size)
				s.set_color(ton)
				s.set_normal((axe.cross(Vector3.UP)+Vector3.UP).normalized())
				s.add_vertex(b.get_center()+b.size*(axe*(u.x-.5)+Vector3.UP*(u.y-.5)))
	elif muret:
		# Le parement garde sa longueur et son arase. Une coupe au milieu
		# maintient l'épaisseur quand on le regarde dans son axe.
		for axe: Vector3 in [Vector3.RIGHT,Vector3.BACK]:
			for k: int in [0,1,2,1,3,2]:
				var u := Vector2(k%2,k/2)
				s.set_color(ton)
				s.set_uv(u)
				s.set_normal(axe.cross(Vector3.UP))
				s.add_vertex(b.get_center()+b.size*(axe*(u.x-.5)+Vector3.UP*(u.y-.5)))
	else:
		for j in 4:
			var p := Vector3.RIGHT.rotated(Vector3.UP,j*PI*.5)
			var q := Vector3.RIGHT.rotated(Vector3.UP,(j+1)*PI*.5)
			for v: Vector3 in [p,q,Vector3.UP,q,p,Vector3.DOWN]:
				s.set_color(ton)
				s.set_uv(Vector2(v.x+v.z,v.y)*.45+Vector2(.5,.5))
				s.set_normal(v)
				s.add_vertex(b.get_center()+b.size*v*.5)
	s.index()
	return s.commit()


## Un carré de côté deux rayons tient dans quatre cases de ce côté.
## Compter à la pose la plus peuplée de ces fenêtres, une fois pour toutes.
func _capacite(places: PackedFloat32Array, rayon: float) -> int:
	var comptes: Dictionary[Vector2i, int] = {}
	var maximum := 1
	for i in range(0, places.size(), 12):
		var c := Vector2i(floori(places[i + 3] / (2.0 * rayon)), floori(places[i + 11] / (2.0 * rayon)))
		for j in 4:
			var coin := c - Vector2i(j % 2, j / 2)
			var n := int(comptes.get(coin, 0)) + 1
			comptes[coin] = n
			maximum = maxi(maximum, n)
	return maximum


func _lot(e: Espece, forme: Mesh, matiere: Material, ombre: bool) -> void:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = forme
	var n := MultiMeshInstance3D.new()
	n.multimesh = mm
	n.material_override = matiere
	n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY if ombre else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(n)
	e.lots.append(mm)
	e.noeuds.append(n)
	e.tampons.append(PackedFloat32Array())


func suivre(p: Vector3, _avant: Vector3) -> void:
	var ici := Vector2(p.x,p.z)
	var vue := Reglages.vision
	if vue.projection!=_derniere_projection or _en_selle or vue.galop>0.:
		_derniere_projection = vue.projection
		_en_selle = vue.galop>0.
		for m in matieres: vue.transmettre(m)
	# Première pose ou téléportation. Sinon, au plus quatre espèces par
	# image. La réserve couvre un cycle entier à 12 m/s et 15 images/s.
	var saut := ici.distance_squared_to(_oeil)>GARDE*GARDE
	for j in (_especes.size() if saut else 1):
		var e := _especes[_rang_ilot]
		_rang_ilot = (_rang_ilot+1)%_especes.size()
		if saut or ici.distance_squared_to(e.dernier)>400.: _assembler(e,ici)
	_oeil = ici
	for j in (_especes.size() if saut else 4):
		var e := _especes[_rang]
		_rang = (_rang+1)%_especes.size()
		if saut or ici.distance_squared_to(e.centre)>2.25:
			_preparer_detail(e,ici)


func _preparer_detail(e: Espece,ici: Vector2) -> void:
	var vue := Reglages.vision
	e.centre = ici
	var ombres := e.portees.size()
	var fin := ombres-1
	var precision := vue.projection.z
	var ombre := OMBRE*minf(1.,precision)
	var rayon := maxf(ombre,minf(92.,e.maximum*940./e.portees[fin-1]*(1.46 if vue.galop>0. else 1.))*precision)
	var secteur := maxf(rayon,vue.avance+18. if vue.galop>0. else 0.)+GARDE
	var a := Vector2i(((ici-Vector2.ONE*secteur)/COTE).floor())
	var b := Vector2i(((ici+Vector2.ONE*secteur)/COTE).floor())
	for k in e.tailles.size():
		if k!=fin: e.tailles[k]=0
	for z in range(a.y,b.y+1):
		for x in range(a.x,b.x+1):
			var c := Vector2i(x,z)
			if not e.cases.has(c): continue
			var centre := (Vector2(c)+Vector2(.5,.5))*COTE
			var d := centre.distance_to(ici)
			var bord := COTE*.71
			var pres := d-bord
			var t: PackedFloat32Array = e.cases[c]
			var couloir := vue.galop>0. and (Geometry2D.get_closest_point_to_segment(centre,vue.origine,vue.milieu).distance_to(centre)<bord+20. or Geometry2D.get_closest_point_to_segment(centre,vue.milieu,vue.arrivee).distance_to(centre)<bord+20.)
			if pres>rayon+GARDE and not couloir: continue
			for j in range(0,t.size(),12):
				var pied := Vector2(t[j+3],t[j+11])
				var l := pied.distance_to(ici)
				if l<ombre+GARDE: e.copier(ombres,t,j,12)
				var h := Vector3(t[j+4],t[j+5],t[j+6]).abs().dot(e.dimensions)
				var bas := 0.
				for k in fin:
					var seuil := minf(92.,h*940./e.portees[k])*precision
					var haut := minf(92.*precision,seuil*1.46) if vue.galop>0. else seuil
					# Le niveau intermédiaire attend déjà le cavalier au prochain virage.
					if couloir and k==fin-1: haut = maxf(haut,vue.avance+12.)
					if l<haut+GARDE and l>bas-GARDE: e.copier(k,t,j,12)
					bas = seuil*.61
	for k in e.lots.size():
		if k!=fin:
			_remplir(e.lots[k],e.noeuds[k],e.tampons[k],e.tailles[k]/12,secteur+16.,ici)


## La capacité ne varie pas quand la caméra tourne.
func _remplir(mm: MultiMesh, n: MultiMeshInstance3D, t: PackedFloat32Array, nombre: int, rayon: float, oeil: Vector2) -> void:
	n.visible = nombre > 0
	if nombre == 0:
		return
	mm.visible_instance_count = nombre
	mm.buffer = t
	n.custom_aabb = AABB(Vector3(oeil.x - rayon, -30.0, oeil.y - rayon), Vector3(rayon * 2.0, 400.0, rayon * 2.0))


## Le lot de rendu et le corps reprennent la même pose, pente et échelle comprises.
static func pose(v: PackedFloat32Array, i: int) -> Transform3D:
	var b := Basis(Vector3(v[i], v[i+4], v[i+8]), Vector3(v[i+1], v[i+5], v[i+9]), Vector3(v[i+2], v[i+6], v[i+10]))
	return Transform3D(b, Vector3(v[i+3], v[i+7], v[i+11]))


func _poser_troncs() -> void:
	var formes: Dictionary[int, CylinderShape3D] = {}
	var corps: Dictionary[Vector2i, StaticBody3D] = {}
	var rochers: Dictionary[Vector3, bool] = {}
	for nom: StringName in [&"muret", &"bloc_a", &"bloc_c", &"bloc_d"]:
		if not semis.places.has(nom):
			continue
		var v: PackedFloat32Array = semis.places[nom]
		var modele: Mesh = flore.formes[nom][0]
		var forme := modele.create_convex_shape(true, true)
		_garder.append(forme)
		for i in range(0, v.size(), 12):
			var t := pose(v, i)
			if nom != &"muret":
				rochers[t.origin] = true
				# Les cailloux plus bas qu'une marche restent dans le sol.
				if (t * modele.get_aabb()).end.y - t.origin.y < 0.3:
					continue
			var s := _corps(corps, t.origin)
			PhysicsServer3D.body_add_shape(s.get_rid(), forme.get_rid(), t)
	for t in semis.troncs:
		if not rochers.has(Vector3(t.x, t.y, t.z)):
			_ajouter(corps, formes, t)
	for c in corps:
		add_child(corps[c])


## Les formes partagées doivent vivre aussi longtemps que les corps.
var _garder: Array[Shape3D] = []


func _ajouter(corps: Dictionary[Vector2i, StaticBody3D], formes: Dictionary[int, CylinderShape3D], t: Vector4) -> void:
	var cran := clampi(roundi(t.w * 10.0), 2, 24)
	if not formes.has(cran):
		var f := CylinderShape3D.new()
		f.radius = cran / 10.0
		f.height = 3.0
		formes[cran] = f
		_garder.append(f)
	var forme := formes[cran]
	var ou := Vector3(t.x, t.y + forme.height * 0.5 - 0.3, t.z)
	PhysicsServer3D.body_add_shape(_corps(corps, ou).get_rid(), forme.get_rid(), Transform3D(Basis.IDENTITY, ou))


func _corps(corps: Dictionary[Vector2i, StaticBody3D], ou: Vector3) -> StaticBody3D:
	var c := Vector2i(floori(ou.x / 128.0), floori(ou.z / 128.0))
	if not corps.has(c):
		var s := StaticBody3D.new()
		s.collision_layer = Monde.COUCHE_DECOR
		s.collision_mask = 0
		corps[c] = s
	return corps[c]


## Triangles et lots, pour l'essai : ce que la caméra demanderait ici.
func compter(vue: Callable, ombres := false) -> Vector2i:
	var r := Vector2i.ZERO
	for n: Node in get_children():
		var m := n as MultiMeshInstance3D
		if m == null or not m.visible or ombres != (m.cast_shadow == GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY):
			continue
		var boite := m.custom_aabb if m.custom_aabb.has_volume() else m.multimesh.get_aabb()
		if m.visibility_range_end > 0.0 and boite.get_center().distance_to(Vector3(_oeil.x, boite.get_center().y, _oeil.y)) > m.visibility_range_end:
			continue
		if vue.call(boite):
			var q := m.multimesh.visible_instance_count
			r += Vector2i((q if q >= 0 else m.multimesh.instance_count) * m.multimesh.mesh.surface_get_array_index_len(0) / 3, 1)
	return r


## Les lots les plus lourds du moment, pour savoir où alléger.
func plus_lourds(combien: int) -> String:
	var t: Array = []
	for r in _especes.size():
		for k in _especes[r].portees.size():
			var mm := _especes[r].lots[k]
			if _especes[r].noeuds[k].visible:
				t.append([mm.visible_instance_count * mm.mesh.surface_get_array_index_len(0) / 3, "%s niveau %d : %d plantes" % [semis.places.keys()[r], k, mm.visible_instance_count]])
	t.sort_custom(func(a: Array, b: Array) -> bool: return a[0] > b[0])
	return str(t.slice(0, combien))



## Feuilles en rubans, hampes crème et graminées sèches partagent le même lot.
func _friche(proche: bool) -> ArrayMesh:
	var s := SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	var r := RandomNumberGenerator.new()
	r.seed = 472
	for j in 9:
		var pied := Vector3(r.randfn(0, 0.49), 0, r.randfn(0, 0.31)) if j else Vector3.ZERO
		for i in (10 if proche else 3):
			var axe := Vector3.RIGHT.rotated(Vector3.UP, r.randf() * TAU)
			var haut := r.randf_range(0.17, 0.46)
			var pointe := pied + axe * r.randf_range(0.06, 0.35) + Vector3.UP * haut
			_ruban(s, pied, pointe, axe.cross(Vector3.UP), 0.023 if proche else 0.062, 0, 4 if j == 0 else 3, r.randf())
	for i in (3 if proche else 1):
		var axe := Vector3.RIGHT.rotated(Vector3.UP, i * 2.4)
		var haut := Vector3.UP * (0.85 - i * 0.11) + axe * (0.05 + i * 0.09)
		for sens: Vector3 in [axe, axe.cross(Vector3.UP)]:
			_ruban(s, Vector3.ZERO, haut, sens, 0.008, 0.005, 6, 0.6)
			_ruban(s, haut * 0.78, haut, sens, 0.026, 0.009, 5, 0.5)
		if proche:
			for j in 12:
				var p := haut * (0.76 + 0.019 * j)
				var d := axe.rotated(Vector3.UP, j * 2.4)
				_ruban(s, p, p + d * 0.045 + Vector3.UP * 0.022, d.cross(Vector3.UP), 0.005, 0.019, 5, r.randf())
	s.index()
	return s.commit()


func _ruban(s: SurfaceTool, bas: Vector3, haut: Vector3, axe: Vector3, a: float, b: float, genre: int, ton: float) -> void:
	for i: int in ([0, 1, 2, 2, 1, 3] if b > 0 else [0, 1, 2]):
		var p := (bas if i < 2 else haut) + axe * (a if i < 2 else b) * (-1 if i % 2 else 1)
		s.set_color(Color(genre * 16.0 / 255.0, p.y * 0.09, 0.78 + p.y * 0.2, ton))
		s.set_uv(Vector2(0, float(i / 2)))
		s.set_normal((Vector3.UP + axe * 0.35).normalized())
		s.add_vertex(p)
