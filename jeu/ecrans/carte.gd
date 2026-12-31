extends "res://ecrans/plume.gd"
## Une seule projection : x à droite, z vers le bas. Le changement de plan
## est un fondu sur le même point, sans changer de système de coordonnées.
const Vignette := preload("res://ecrans/vignette.gd")
const FENETRE := Rect2(46,42,1434,996)
const CENTRE := Vector2(717,498)
const PAYS := 0.249
const VILLE := 2.55
const MAXIMUM := 6.0
const LIMITE := Vector2.ONE*Monde.DEMI_MONDE
const Veille := preload("res://ecrans/veille.gd")

@onready var _marge := preload("res://ecrans/marge_carte.gd").new()
@onready var _cadre := Control.new()
@onready var _contenu := Node2D.new()
@onready var _terrain := Node2D.new()
@onready var _fond := Sprite2D.new()
@onready var _plis := Node2D.new()
@onready var _medina := Sprite2D.new()
@onready var _heros := Node2D.new()
@onready var _barq := Node2D.new()
@onready var _fanion := Node2D.new()
@onready var _croix := Node2D.new()
@onready var _liaison := Node2D.new()
@onready var _aqueduc := Node2D.new()
@onready var _mer := Node2D.new()
var _veille: Veille
var _vues: Array[Vignette] = []
var _ici: Vector2
var _cheval: Vector2
var _zoom := PAYS
var _but := PAYS
var _origine := CENTRE
var _cible := CENTRE
var _prise := Vector2.INF
var _attache: Vector2
var _glisse := false
var _encre := 0.0
var _encre_ville := 0.0
@onready var _rues := Node2D.new()
var _inscriptions: Array[Node2D] = []
var _emprises: Array[Rect2] = []
var _sans_3d: bool
var _limites: Rect2
var _papier: Rect2
var _unite := 1.0
var _ouverture := 0.0
var _pigment := ShaderMaterial.new()
var _fin := ShaderMaterial.new()


func ouvrir(veille: Veille, pad: bool, corps: float) -> void:
	_veille = veille
	preparer()
	_sans_3d = get_viewport().disable_3d
	get_viewport().disable_3d = true
	add_child(_cadre)
	_cadre.add_child(_contenu)
	_cadre.clip_contents = true
	_contenu.add_child(_terrain)
	_pigment.shader = preload("res://ecrans/atlas.gdshader")
	_fin.shader = _pigment.shader
	_fin.set_shader_parameter(&"ville",true)
	adapter(get_viewport().get_visible_rect().size)
	_fond.texture = load("res://ecrans/pays.png")
	_fond.region_enabled = true
	_fond.region_rect = Rect2(0,0,2240,1552)
	_fond.scale = Vector2(6656,4608)/_fond.region_rect.size
	_fond.material = _pigment
	_terrain.add_child(_fond)
	_medina.texture = _fond.texture
	_medina.region_enabled = true
	_medina.region_rect = Rect2(0,1552,2240,1792)
	_medina.scale = Vector2(600,480)/_medina.region_rect.size
	_medina.material = _fin
	_terrain.add_child(_medina)
	_terrain.add_child(_rues)
	_noms_des_rues()
	var lavis := ShaderMaterial.new()
	lavis.shader = preload("res://ecrans/lavis.gdshader")
	var images := load("res://ecrans/miniatures.png") as Texture2D
	for i in Vignette.CLES.size():
		var v := Vignette.new()
		var cle := Vignette.CLES[i]
		v.installer(i,veille.decouverts.has(cle),veille.a_peindre.has(cle),corps,images,lavis)
		_contenu.add_child(v)
		_vues.append(v)
	_contenu.add_child(_aqueduc)
	_aqueduc.draw.connect(_inscrire.bind(_aqueduc,"Aqueduc",30,ENCRE))
	_aqueduc.rotation = -1.064
	_contenu.add_child(_mer)
	_mer.draw.connect(_inscrire.bind(_mer,"Mer Méditerranée",44,CLAIR))
	_contenu.add_child(_liaison)
	_liaison.draw.connect(_trait_barq)
	_contenu.add_child(_barq)
	_barq.draw.connect(_dessiner_barq)
	_barq.visible = Monde.barq != null
	if Monde.barq:
		_cheval = _sol(Monde.barq)
		_barq.rotation = -Monde.barq.global_rotation.y
	_contenu.add_child(_heros)
	_heros.draw.connect(_dessiner_heros)
	_ici = _sol(Monde.heros)
	_heros.rotation = -Monde.heros.global_rotation.y
	_contenu.add_child(_fanion)
	_fanion.draw.connect(_dessiner_fanion)
	_contenu.add_child(_croix)
	_croix.position = CENTRE
	_croix.draw.connect(_dessiner_croix)
	_croix.visible = pad
	_marge.pad = pad
	_marge.facteur = corps
	for marque in [_barq,_heros,_liaison,_fanion,_croix,_marge]:
		marque.z_index = 2
	add_child(_marge)
	_plis.z_index = 3
	_plis.draw.connect(_ombres_des_plis)
	add_child(_plis)
	poser(veille.repere)


func _exit_tree() -> void:
	get_viewport().disable_3d = _sans_3d


func adapter(taille: Vector2) -> void:
	_unite = minf(taille.x/1920,taille.y/1080)
	var plus := (taille/_unite-Vector2(1920,1080)).max(Vector2.ZERO)
	_papier = Rect2(Vector2.ZERO,taille/_unite)
	_limites = Rect2(-plus*0.5,FENETRE.size+plus)
	_cadre.position = FENETRE.position
	_cadre.size = _limites.size
	_contenu.position = plus*0.5
	_marge.position = Vector2(plus.x,plus.y*0.5)
	_marge.surplus = plus
	_plis.queue_redraw()
	_marge.queue_redraw()
	_deplier()
	if _marge.is_inside_tree():
		_actualiser()
	queue_redraw()


func _deplier() -> void:
	var part := 1.0-pow(1.0-_ouverture,3)
	scale = Vector2(0.06+0.94*part,1.0)*_unite
	position.x = _papier.size.x*(_unite-scale.x)*0.5
	modulate = Color.WHITE*(0.62+0.38*part)
	modulate.a = 1.0
	_plis.visible = _ouverture<1.0
	_plis.modulate.a = 1.0-smoothstep(0.0,1.0,_ouverture)


func _ombres_des_plis() -> void:
	# Les pans de l'accordéon s'éclaircissent à mesure qu'ils se posent.
	var ombre := Color(0.14,0.055,0.01,0.62)
	var reflet := Color(1,0.93,0.67,0.22)
	var l := _papier.size.x/4
	var h := _papier.size.y
	for i in 4:
		var x := i*l
		var gauche := ombre if i%2 else reflet
		var droite := reflet if i%2 else ombre
		_plis.draw_polygon(PackedVector2Array([Vector2(x,0),Vector2(x+l,0),
			Vector2(x+l,h),Vector2(x,h)]),PackedColorArray([gauche,droite,droite,gauche]))


func _draw() -> void:
	draw_texture_rect_region(planche,_papier,Rect2(970,70,565,788))


static func _sol(n: Node3D) -> Vector2:
	var p := n.global_position
	return Vector2(p.x,p.z)


func _process(dt: float) -> void:
	if _ouverture<1:
		_ouverture = minf(1,_ouverture+dt/0.36)
		_deplier()
	var direction := Entrees.direction()
	var loupe := -Entrees.camera().y
	if direction!=Vector2.ZERO:
		_cible -= direction*dt*810
		_croix.show()
	if loupe:
		_agrandir(CENTRE,exp(loupe*dt*2.35))
		_croix.show()
	if _cible==_origine and _but==_zoom and _encre>=1 and (_zoom<=1.2 or _encre_ville>=1):
		return
	_borner()
	var part := 1.0-exp(-15*dt)
	_zoom = lerpf(_zoom,_but,part)
	_origine = _origine.lerp(_cible,part)
	if absf(_zoom-_but)<0.00005 and _origine.distance_squared_to(_cible)<0.001:
		_zoom = _but
		_origine = _cible
	_encre = minf(1,_encre+dt*1.35)
	if _zoom>1.2:
		_encre_ville = minf(1,_encre_ville+dt*1.35)
	_actualiser()


func _borner() -> void:
	_cible = _cible.clamp(CENTRE-LIMITE*_but,CENTRE+LIMITE*_but)


func _actualiser() -> void:
	var detail := smoothstep(0.55,1.22,_zoom)
	_terrain.scale = Vector2.ONE*_zoom
	_terrain.position = _origine
	_medina.modulate.a = detail
	_medina.visible = detail>0
	var coin := (_origine-CENTRE).abs()+_limites.size*0.5
	_fond.visible = detail<1 or coin.x>282*_zoom or coin.y>225*_zoom
	_rues.modulate.a = smoothstep(3.1,4.2,_zoom)
	for v in _vues:
		var temps := _encre_ville if v.urbain else _encre
		v.situer(_origine,_zoom,detail,smoothstep(0,1,temps),_limites)
		if temps>=1 and v.visible and _veille.a_peindre.has(v.lieu) and _limites.has_point(_origine+v.point*_zoom):
			_veille.a_peindre.erase(v.lieu)
	if _zoom>3.1:
		_placer_rues()
	_heros.position = _origine+_ici*_zoom
	_liaison.hide()
	if _barq.visible:
		var ancre := _origine+_cheval*_zoom
		var distance := ancre.distance_to(_heros.position)
		_barq.position = ancre
		if distance<45:
			# Quand les deux voyageurs se touchent, un filet relie Barq à ses sabots.
			_liaison.show()
			_liaison.position = ancre
			_liaison.rotation = lerpf(0.82,-0.84,detail)
			_liaison.scale.x = 1.0-smoothstep(25,45,distance)
			_barq.position += Vector2.from_angle(_liaison.rotation)*51*_liaison.scale.x
	_fanion.visible = _veille.repere.is_finite()
	if _fanion.visible:
		_fanion.position = _origine+_veille.repere*_zoom
	_mer.position = _origine+Vector2(180,-1720)*_zoom
	_aqueduc.position = _origine+Vector2(-480,1050)*_zoom+Vector2(55,7)
	_mer.self_modulate.a = 1.0 if _limites.grow_individual(-176,-36,-176,-36).has_point(_mer.position) else 0.0
	_aqueduc.visible = _limites.grow(-65).has_point(_aqueduc.position)
	_marge.graduer(_zoom)


func basculer() -> void:
	_but = VILLE if _but<1.55 else PAYS
	_cible = CENTRE


func _agrandir(ancre: Vector2, rapport: float) -> void:
	var suivant := clampf(_but*rapport,PAYS,MAXIMUM)
	_cible = ancre+(_cible-ancre)*(suivant/_but)
	_but = suivant
	_borner()


func monde(pixel: Vector2) -> Vector2:
	return (pixel-_origine)/_zoom


func poser(q: Vector2) -> void:
	_veille.repere = q if q.is_finite() and q.abs().x<=Monde.DEMI_MONDE and q.abs().y<=Monde.DEMI_MONDE else Vector2.INF
	_marge.duree = ""
	if _veille.repere.is_finite():
		var minutes := _ici.distance_to(q)/(Barq.GALOP*60.0)
		_marge.duree = ("%.1f min à cheval" % maxf(0.1,minutes)).replace(".",",")
	_marge.queue_redraw()
	_actualiser()


## Retourne vrai si l'on touche la rubrique « Retour ».
func lire(e: InputEvent, pad: bool) -> bool:
	if pad!=_marge.pad:
		_marge.pad = pad
		_marge.queue_redraw()
	_croix.visible = pad
	if e is InputEventMouse:
		var q: Vector2 = (e.position-position)/scale-FENETRE.position+_limites.position
		if e is InputEventMouseMotion:
			if _prise.is_finite() and (_glisse or q.distance_squared_to(_prise)>25):
				_glisse = true
				_cible = _attache+q-_prise
				_borner()
		elif e is InputEventMouseButton:
			return _souris(e,q)
	elif e is InputEventKey and e.pressed and not e.echo:
		match e.keycode:
			KEY_TAB: basculer()
			KEY_MINUS,KEY_KP_SUBTRACT: _agrandir(CENTRE,0.72)
			KEY_PLUS,KEY_EQUAL,KEY_KP_ADD: _agrandir(CENTRE,1.39)
			KEY_DELETE,KEY_BACKSPACE: poser(Vector2.INF)
			KEY_ENTER,KEY_SPACE: poser(monde(CENTRE))
		_croix.show()
	elif e is InputEventJoypadButton and e.pressed:
		match e.button_index:
			JOY_BUTTON_Y: basculer()
			JOY_BUTTON_A: poser(monde(CENTRE))
			JOY_BUTTON_X: poser(Vector2.INF)
	return false


func _souris(e: InputEventMouseButton,q: Vector2) -> bool:
	var dedans := _limites.has_point(q)
	if e.button_index==MOUSE_BUTTON_LEFT and not e.pressed:
		if dedans and _prise.is_finite() and not _glisse:
			var but := monde(q)
			if but.abs().x<=Monde.DEMI_MONDE and but.abs().y<=Monde.DEMI_MONDE:
				poser(but)
		_prise = Vector2.INF
	elif e.pressed and dedans:
		match e.button_index:
			MOUSE_BUTTON_WHEEL_UP: _agrandir(q,1.34)
			MOUSE_BUTTON_WHEEL_DOWN: _agrandir(q,1.0/1.34)
			MOUSE_BUTTON_LEFT:
				_prise = q
				_attache = _cible
				_glisse = false
			MOUSE_BUTTON_RIGHT: poser(Vector2.INF)
	elif e.pressed and e.button_index==MOUSE_BUTTON_LEFT and q.x>_limites.end.x+6:
		if absf(q.y-849)<32:
			basculer()
		return absf(q.y-932)<40
	return false


func _inscrire(n: Node2D,mot: String,corps: int,c: Color) -> void:
	var l := italique.get_string_size(mot,HORIZONTAL_ALIGNMENT_LEFT,-1,corps).x
	var base := Vector2(-l/2,corps*0.31)
	n.draw_string_outline(italique,base,mot,HORIZONTAL_ALIGNMENT_LEFT,-1,corps,4,LAPIS if n==_mer else CREME)
	n.draw_string(italique,base,mot,HORIZONTAL_ALIGNMENT_LEFT,-1,corps,c)


func _noms_des_rues() -> void:
	# La plume suit le milieu du tronçon du plan de Tunis.
	_rue("Rue de la Mer",0,1,4)
	_rue("Rue des Potiers",13,1,4)
	_rue("Rue Haute",14,1,4)
	_rue("Rue des Teinturiers",11,2,5)
	_rue("Ruelle des Forgerons",28,0,3)
	_rue("Ruelle de la Laine",37,2,6)
	_rue("Rue du Vizir",10,0,3)
	_rue("Ruelle des Palmes",27,0,2)
	_rue("Rue des Andalous",20,2,-1)


func _rue(mot: String, numero: int, debut: int, fin: int) -> void:
	const Plan := preload("res://ville/outils/plan_tunis.gd")
	var ligne := Plan.points(Plan.RUES[numero])
	var a := ligne[debut]
	var b := ligne[fin]
	var angle := wrapf((b-a).angle(),-PI/2,PI/2)
	var l := italique.get_string_size(mot,HORIZONTAL_ALIGNMENT_LEFT,-1,31).x
	var k := minf(0.16,0.87*a.distance_to(b)/l)
	var n := Node2D.new()
	n.position = a.lerp(b,0.5)
	n.rotation = angle
	n.scale = Vector2.ONE*k
	_rues.add_child(n)
	n.draw.connect(_inscrire.bind(n,mot,31,ENCRE))
	_inscriptions.append(n)
	_emprises.append(n.transform*Rect2(-l/2,-19,l,38))


func _placer_rues() -> void:
	# La boite du mot pivote avec la rue. On ne garde que les noms entiers
	# et on donne la priorité aux monuments à tous les grossissements.
	var cadre := _limites.grow(-10)
	for i in _inscriptions.size():
		var r := _terrain.transform*_emprises[i]
		var libre := cadre.encloses(r)
		if libre:
			for j in range(10,18):
				if _vues[j].occupe(r):
					libre = false
					break
		_inscriptions[i].self_modulate.a = 1.0 if libre else 0.0


func _dessiner_heros() -> void:
	_heros.draw_circle(Vector2.ZERO,24,ENCRE,true,-1,true)
	_heros.draw_circle(Vector2.ZERO,21,CREME,true,-1,true)
	_heros.draw_colored_polygon(PackedVector2Array([Vector2(0,-19),Vector2(-14,13),
		Vector2(0,7),Vector2(14,13)]),LAPIS)


func _dessiner_barq() -> void:
	_barq.draw_circle(Vector2.ZERO,18,ENCRE,true,-1,true)
	_barq.draw_circle(Vector2.ZERO,16,CLAIR,true,-1,true)
	_barq.draw_colored_polygon(PackedVector2Array([Vector2(0,-20),Vector2(-6,-9),Vector2(6,-9)]),ROUGE)
	_barq.draw_arc(Vector2(0,-1),9,-0.6,PI+0.6,16,ENCRE,4,true)


func _trait_barq() -> void:
	_liaison.draw_line(Vector2.ZERO,Vector2(51,0),ENCRE,2,true)
	_liaison.draw_circle(Vector2.ZERO,3,ENCRE)


func _dessiner_fanion() -> void:
	_fanion.draw_line(Vector2.ZERO,Vector2(0,-58),ENCRE,5,true)
	_fanion.draw_circle(Vector2.ZERO,6,ROUGE)
	var tissu := PackedVector2Array([Vector2(0,-53),Vector2(14,-56),Vector2(35,-50),
		Vector2(47,-52),Vector2(42,-40),Vector2(47,-27),Vector2(32,-25),Vector2(14,-31),
		Vector2(0,-28),Vector2(0,-53)])
	_fanion.draw_colored_polygon(tissu,ROUGE)
	_fanion.draw_polyline(tissu,ENCRE,2,true)
	_fanion.draw_circle(Vector2(0,-59),5,OR)


func _dessiner_croix() -> void:
	for i in 4:
		var v := Vector2.from_angle(i*PI/2)
		_croix.draw_line(v*8,v*28,CREME,6,true)
		_croix.draw_line(v*8,v*28,ROUGE,3,true)
	_croix.draw_circle(Vector2.ZERO,3,ROUGE)
