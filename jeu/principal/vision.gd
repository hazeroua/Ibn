extends RefCounted
## Taille à 1080 lignes, indépendante du tampon FSR. On garde le pire
## rayon du cadre même derrière l'œil. Un panoramique ne change rien.
const Plan := preload("res://ville/outils/plan_tunis.gd")
const PIXELS := 5.7
const SECONDES := 8.5
const MAX_FOCALE := 2180.0
const BORD := 1.18
const RUES := Plan.RUES
var chemin := Curve2D.new()
var rues: Array[Curve2D] = []
var origine := Vector2.ZERO
var milieu := Vector2.ZERO
var arrivee := Vector2.ZERO
var avance := 0.
var galop := 0.
var focale := 0.
var detail := 1.
var portee := 1.
var densite := 1.
var pixels := PIXELS
var projection := Vector4.ZERO
var axe := Vector4.ZERO
var suite := Vector4.ZERO
var _monde: Node
var _dernier := Vector2.INF
var _vitesse := Vector2.ZERO

func _init() -> void:
	var lieu := preload("res://terre/donnees/lieux_ifriqiya.tres")
	var c := lieu.courbes
	for k in range(0,c.size(),4):
		chemin.add_point(Vector2(lieu.origine)+c[k],c[k-2]-c[k] if k else Vector2.ZERO,c[k+1]-c[k])
	chemin.add_point(Vector2(lieu.origine)+c[-1],c[-2]-c[-1])
	chemin.get_baked_length()
	for rue in RUES:
		var points: Array = rue[2]
		var courbe := Curve2D.new()
		for i in range(0,points.size(),2):
			courbe.add_point(Vector2(points[i],points[i+1]))
		courbe.get_baked_length()
		rues.append(courbe)
	var marche := Curve2D.new()
	marche.add_point(Vector2(Plan.SOUK.get_center().x,Plan.SOUK.position.y))
	marche.add_point(Vector2(Plan.SOUK.get_center().x,Plan.SOUK.end.y))
	rues.append(marche)
	_cadre(60.,16./9.)

func regler(n: Dictionary) -> void:
	detail = n.detail
	portee = n.distance
	densite = n.densite
	pixels = PIXELS / (1.0 + .115 * n.cran + .08 * maxf(0.,detail-1.))
	projection = Vector4(focale/pixels, BORD, detail*portee, densite)

func _cadre(angle: float, format: float) -> void:
	var centre := 540. / tan(deg_to_rad(angle*.5))
	focale = sqrt(centre*centre+540.*540.*(1.+format*format))
	projection.x = focale/pixels

## Portée de sécurité du moteur, y compris le resserrement du regard.
func limite(hauteur: float) -> float:
	return maxf(hauteur*MAX_FOCALE/pixels,25.1 if hauteur>.3 else 0.)

func suivre(camera: Camera3D, delta: float) -> void:
	_cadre(camera.fov,camera.get_viewport().get_visible_rect().size.aspect())
	var p := camera.global_position
	var regard := -camera.global_basis.z
	var vitesse := Vector2.ZERO
	var ici := Vector2(p.x,p.z)
	# Les contrôles par --script compilent les réglages avant les autoloads.
	if not _monde: _monde = camera.get_tree().root.get_node_or_null(^"Monde")
	var h := _monde.get(&"heros") as CharacterBody3D if _monde else null
	if is_instance_valid(h) and is_instance_valid(h.get(&"monture")):
		var b := h.get(&"monture") as CharacterBody3D
		ici = Vector2(b.global_position.x,b.global_position.z)
		vitesse = Vector2(b.velocity.x,b.velocity.z)
	elif is_instance_valid(h):
		ici = Vector2(h.global_position.x,h.global_position.z)
	elif _dernier.is_finite() and delta>.0:
		var pas := (ici-_dernier)/delta
		if pas.length_squared()<225.: vitesse = pas
	_dernier = ici
	_vitesse = _vitesse.lerp(vitesse,clampf(delta*7.,0.,1.))
	prevoir(ici,_vitesse,Vector2(regard.x,regard.z).normalized())

func prevoir(p: Vector2, vitesse: Vector2, regard: Vector2) -> void:
	var allure := vitesse.length()
	galop = smoothstep(3.,8.,allure)
	avance = maxf(12.,SECONDES*allure+5.)
	origine = p
	var cap := (vitesse+regard*minf(1.5,allure*.2)).normalized() if allure>.5 else regard
	milieu = p+cap*avance*.5
	arrivee = p+cap*avance
	if galop>0.:
		var choisi := chemin
		var s := chemin.get_closest_offset(p)
		var ecart := p.distance_squared_to(chemin.sample_baked(s))
		if ecart>36. and Rect2(-Plan.REMPART,2.*Plan.REMPART).grow(10.).has_point(p):
			for rue in rues:
				var u := rue.get_closest_offset(p)
				var d := p.distance_squared_to(rue.sample_baked(u))
				if d<ecart:
					ecart = d
					s = u
					choisi = rue
		var avant := choisi.sample_baked(s-1.).direction_to(choisi.sample_baked(s+1.))
		if ecart<64. and absf(avant.dot(cap))>.45:
			var sens := signf(avant.dot(cap))
			milieu = _point(choisi,s+sens*avance*.5)
			arrivee = _point(choisi,s+sens*avance)
	axe = Vector4(p.x,p.y,milieu.x,milieu.y)
	suite = Vector4(arrivee.x,arrivee.y,galop,avance)

func _point(courbe: Curve2D,s: float) -> Vector2:
	var fin := courbe.get_baked_length()
	if s<0.: return courbe.sample_baked(0.)-s*courbe.sample_baked(1.).direction_to(courbe.sample_baked(0.))
	if s>fin: return courbe.sample_baked(fin)+(s-fin)*courbe.sample_baked(fin-1.).direction_to(courbe.sample_baked(fin))
	return courbe.sample_baked(s)

func priorite(p: Vector2) -> float:
	var a := Geometry2D.get_closest_point_to_segment(p,origine,milieu)
	var b := Geometry2D.get_closest_point_to_segment(p,milieu,arrivee)
	return galop*(1.-smoothstep(5.,16.,sqrt(minf(p.distance_squared_to(a),p.distance_squared_to(b)))))

func transmettre(m: ShaderMaterial) -> void:
	m.set_shader_parameter(&"vue_projection",projection)
	m.set_shader_parameter(&"vue_axe",axe)
	m.set_shader_parameter(&"vue_suite",suite)
