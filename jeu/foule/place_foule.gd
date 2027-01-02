class_name PlaceFoule
extends RefCounted
## Une place à occuper : un étal et son vendeur, un seuil, une halte ou un banc.

var repere: Node3D
var role: StringName
var depot: MeshInstance3D
var sonde: RayCast3D
var vendeur := false
var entree := false
var spectateur := false
var au_sol := false
var metier := &""
var centre := Vector3.ZERO
var postes: Array[Vector3] = []
var caps: Array[float] = []
var assis: Array[bool] = []
var gens: Array[PassantFoule] = []
var distance := INF
## Aucune place saine ici : on n'y revient pas.
var refusee := false

func reserver_objet(parent: Node,qui: StringName) -> void:
	role=qui
	depot=MeshInstance3D.new()
	depot.visible=false
	parent.add_child(depot)
	sonde=RayCast3D.new()
	sonde.enabled=false
	sonde.collision_mask=Monde.COUCHE_DECOR
	sonde.target_position=Vector3.DOWN*1.1
	parent.add_child(sonde)

func hauteur(q: Vector3) -> float:
	sonde.global_position=q+Vector3.UP*.46
	sonde.force_raycast_update()
	return sonde.get_collision_point().y if sonde.is_colliding() else INF

static func etal(n: Node3D) -> PlaceFoule:
	var p := PlaceFoule.new()
	p.repere = n
	p.vendeur = true
	p.metier = StringName(str(n.get_meta(&"metier", "")))
	p.centre = n.global_position
	# vendeurs.js : le marchand est assis sur la natte, le client à 2,10 m du mât.
	for parasol: Vector3 in [Vector3(23, 0.5, -22), Vector3(30, 0, -23.4), Vector3(49.5, -PI / 2, -5), Vector3(24, 1.2, 4), Vector3(48.8, -PI / 2, 6.6)]:
		var mat := Vector3(parasol.x, Monde.SOL_TUNIS, parasol.z)
		if mat.distance_to(p.centre) < 1.0:
			p.centre = mat + Vector3(sin(parasol.y), 0, cos(parasol.y)) * 0.42
			p._ajouter(p.centre, parasol.y + PI, true)
			return p
	p.postes.append(p.centre)
	p.caps.append(n.global_rotation.y)
	p.assis.append(false)
	return p


## Deux ou trois personnes tournées l'une vers l'autre, jamais en ligne ni à égale distance.
static func groupe(n: Node3D, r: RandomNumberGenerator) -> PlaceFoule:
	var p := PlaceFoule.new()
	p.repere = n
	var devant := -n.global_basis.z
	if n.get_meta(&"assise", false):
		var a := n.global_position
		var b := a + devant.rotated(Vector3.UP, r.randf_range(-0.45, 0.45)) * r.randf_range(1.0, 1.25)
		p.centre = (a + b) * 0.5
		p._ajouter(a, n.global_rotation.y, true)
		p._ajouter(b, _vers(b, a), false)
		return p
	p.centre = n.global_position + devant * 0.35
	var combien := 2 if r.randf() < 0.6 else 3
	var depart := r.randf() * TAU
	for i in combien:
		var angle := depart + (2.78 if combien == 2 else 1.94) * i + r.randf_range(-0.17, 0.17)
		var q := p.centre + Vector3(sin(angle), 0.0, cos(angle)) * r.randf_range(0.65, 0.86)
		p._ajouter(q, _vers(q, p.centre) + r.randf_range(-0.22, 0.22), false)
	return p


static func _vers(de: Vector3, a: Vector3) -> float:
	return atan2(de.x - a.x, de.z - a.z)


func _ajouter(p: Vector3, angle: float, est_assis: bool) -> void:
	postes.append(p)
	caps.append(angle)
	assis.append(est_assis)


func quitter(p: PassantFoule) -> void:
	gens.erase(p)
	for autre in gens:
		if autre.lien.voisin == p:
			autre.lien.voisin = null

## Une seule rencontre du même genre à portée de voix.
static func occupe(f: Foule, scene: int, ici: Vector3) -> bool:
	for p in f.gens:
		if p.visible and p.lien.scene==scene and p.position.distance_squared_to(ici)<100:
			return true
	return false

static func cible(p: PassantFoule) -> Vector3:
	var q := p.tete() - p.global_basis.z * 3.8
	var score := 121.0
	for pl in (p.get_parent() as Foule).places:
		var d := pl.centre.distance_squared_to(p.global_position)
		if pl.vendeur and d < score and p.to_local(pl.centre).z < 0:
			score = d
			q = pl.centre + Vector3.UP * 1.12
	return q


## Haltes de personnages/ville/habitants.js. Dans Godot, l'avant est -Z.
static func peupler_place(places: Array[PlaceFoule], chemins: Array[Vector3]) -> void:
	for cercle: Vector4 in [Vector4(55.8, 2.8, 3, 0.1), Vector4(53.3, -3.1, 2, 0.3), Vector4(44.2, 2.6, 2, 0.8), Vector4(25.4, -20.6, 4, 0.2), Vector4(17.9, -6.9, 4, 2.2), Vector4(36.2, 21.2, 4, 0.5), Vector4(22.6, 18.2, 3, 0.1)]:
		var p := PlaceFoule.new()
		p.centre = Vector3(cercle.x, Monde.SOL_TUNIS, cercle.y)
		p.entree = cercle.x > 43.0
		var n := int(cercle.z)
		p.au_sol = n==4 and not p.entree
		for k in n:
			var a := cercle.w + TAU * k / n + 0.25 * sin(k * 5 + cercle.x)
			var r := (0.55 + n * 0.07) * (0.9 + 0.2 * absf(sin(k * 3 + cercle.y)))
			p._ajouter(p.centre + Vector3(sin(a), 0, cos(a)) * r, a, p.au_sol)
		places.append(p)
	for a: float in [0.4, 1.9, 3.2, 4.7]:
		_halte(places, Vector3(30, 12, -14) + Vector3(sin(a), 0, cos(a)) * 2.95, a)
	for i in places.size():
		var p := places[i]
		if p.vendeur and p.assis[0]:
			var a := p.caps[0] - PI
			_halte(places, p.centre + Vector3(sin(a), 0, cos(a)) * 1.68, a)
			places.back().entree = p.centre.x > 45.0
	for k in 5:
		var a := 2.2 + k * 1.9 / 4
		var r := 4.7 + 0.4 * sin(k * 4.1 + 38)
		_halte(places, Vector3(38, 12, 11.6) + Vector3(sin(a), 0, cos(a)) * r, a)
	for q: Vector2 in [Vector2(33.6, 8.5), Vector2(35.1, 7), Vector2(36.6, 7.4), Vector2(40.2, 6.4), Vector2(41.9, 8.4)]:
		_halte(places, Vector3(q.x, 12, q.y), atan2(q.x - 38, q.y - 12), true)
	# Les trois premiers passages alimentent la voie centrale dès l’ouverture.
	for q: Vector2 in [Vector2(52, 0), Vector2(53.6, -2), Vector2(55, -0.5), Vector2(46, -1), Vector2(40, -2), Vector2(28.4, -3), Vector2(21.4, -2.2), Vector2(16.8, -1.6), Vector2(16.4, -18), Vector2(30, -26), Vector2(26.4, -17.4), Vector2(26, -12.6), Vector2(27.4, -8), Vector2(33.6, -7.4), Vector2(43.8, -8.6), Vector2(28.6, 7), Vector2(30.6, 19.4), Vector2(43.2, 17.8)]:
		chemins.append(Vector3(q.x, Monde.SOL_TUNIS, q.y))


static func _halte(places: Array[PlaceFoule], q: Vector3, angle: float, assis_par_terre := false) -> void:
	var p := PlaceFoule.new()
	p.centre = q
	p.spectateur = true
	p.au_sol = assis_par_terre
	p._ajouter(q, angle, assis_par_terre)
	places.append(p)


## Allées entre les boutiques et débouchés de la rue, reliés aux étals par la navigation.
static func ajouter_passages(buts: Array[Vector3]) -> void:
	for q: Vector2 in [Vector2(29, 42), Vector2(30.8, 53), Vector2(29.3, 66), Vector2(30, 82), Vector2(105, -2), Vector2(114, -1.5), Vector2(125, -2.5), Vector2(134, -3)]:
		buts.append(Vector3(q.x, Monde.SOL_TUNIS, q.y))
