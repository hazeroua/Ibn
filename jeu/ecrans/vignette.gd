extends "res://ecrans/plume.gd"
## Un seul atlas pour les deux encres. Les textes restent de taille lisible
## pendant que les berges et les murs suivent strictement le terrain.
const Quartiers := preload("res://ecrans/quartiers.gd")
const Veille := preload("res://ecrans/veille.gd")
const IMAGES := preload("res://ecrans/miniatures.png")
const CLES: Array[StringName] = [&"tunis",&"carthage",&"village",&"oliveraie",&"puits",&"montagne",
	&"campement_armee",&"marabout",&"nomades",&"oasis",&"zitouna",&"place",&"souk",&"bains",
	&"kasbah",&"bab_el_bhar",&"bab_souika",&"bab_jedid",&"lac",&"sebkha"]
# Largeur à l'ouverture, puis décalage calligraphique par rapport au point géographique.
const COTES := [
	Vector3(128,-104,-23), Vector3(115,-4,52), Vector3(90,118,-9),
	Vector3(78,-129,-16), Vector3(68,115,19), Vector3(208,0,81),
	Vector3(102,-149,6), Vector3(80,124,3), Vector3(98,151,1),
	Vector3(129,110,18), Vector3(120,-32,48), Vector3(67,106,-40),
	Vector3(83,98,1), Vector3(84,111,0), Vector3(133,0,61),
	Vector3(85,125,-6), Vector3(79,125,-3), Vector3(79,-116,5),
	Vector3(440,0,-66), Vector3(600,-14,-89)
]
var lieu: StringName
var point: Vector2
var indice: int
var urbain: bool
var _legende := ""
var _image: Sprite2D
var _crayon: Sprite2D
var _decalage: Vector3
var _laver := false


func installer(i: int, connu: bool, nouveau: bool, corps: float) -> void:
	indice = i
	lieu = CLES[i]
	urbain = Quartiers.NOMS.has(lieu)
	_decalage = COTES[i]
	if urbain:
		point = Quartiers.centre(lieu)
		_legende = Quartiers.NOMS[lieu]
	else:
		var v := Monde.LIEUX[lieu]
		point = Vector2(v.x,v.y)
		_legende = Veille.LIEUX[lieu]
		if lieu==&"marabout":
			# Centre du bâtiment dans fabriquer_lieux, à l'intérieur du rayon de visite.
			point = Vector2(374,459)
	facteur = minf(corps,1.1)
	_image = _gravure(i)
	_crayon = _gravure(i+20)
	_image.visible = connu
	_crayon.visible = not connu or nouveau
	_crayon.modulate.a = 0.32
	_laver = nouveau
	if nouveau:
		_image.modulate.a = 0
		queue_redraw()
	elif connu:
		_image.modulate.a = 1


func _gravure(i: int) -> Sprite2D:
	var s := Sprite2D.new()
	s.texture = IMAGES
	s.region_enabled = true
	s.region_rect = Rect2(i%5*256,i/5*256,256,256)
	s.show_behind_parent = true
	add_child(s)
	return s


func situer(origine: Vector2, zoom: float, detail: float, depot: float) -> void:
	var opacite := detail if urbain else (1.0-detail if indice==0 else 1.0)
	visible = opacite>0.001
	if not visible:
		return
	position = origine+point*zoom
	var k := clampf(zoom/(2.52 if urbain else 0.25),0.55,1.28)
	var taille := _decalage.x*(zoom if indice>=18 else k)
	var decalage := Vector2(_decalage.y,_decalage.z)*k
	var ancre := Vector2.ZERO
	if indice==0:
		ancre.y -= 37*k
	elif indice==11:
		ancre += Vector2(10,11)*k
	elif indice>=18:
		decalage.y = -taille*0.43-20
	_image.scale = Vector2.ONE*taille/256
	_crayon.scale = _image.scale
	_image.position = ancre-decalage
	_crayon.position = _image.position
	position += decalage
	modulate.a = opacite
	var lisible := smoothstep(1.48,2.25,zoom) if urbain else 1.0
	self_modulate.a = lisible
	if _laver:
		_crayon.modulate.a = 0.32*(1.0-depot)
		_image.modulate.a = depot
		self_modulate.a = depot*lisible
		if depot>=1:
			_crayon.hide()
			_laver = false


func _draw() -> void:
	if not _image.visible:
		return
	var taille := roundi((47 if indice==0 else (36 if urbain or indice>=18 else 38))*facteur)
	var police := italique if indice>=18 else gras
	var l := police.get_string_size(_legende,HORIZONTAL_ALIGNMENT_LEFT,-1,taille).x
	var origine := Vector2(-roundf(l/2),base_encre(police,taille))
	draw_string_outline(police,origine,_legende,HORIZONTAL_ALIGNMENT_LEFT,-1,taille,8,Color("f9e6bded"))
	draw_string(police,origine,_legende,HORIZONTAL_ALIGNMENT_LEFT,-1,taille,ROUGE if indice==0 else ENCRE)
