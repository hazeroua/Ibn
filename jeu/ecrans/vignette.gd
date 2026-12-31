extends "res://ecrans/plume.gd"
## Un seul atlas pour les deux encres. Les textes restent de taille lisible
## pendant que les berges et les murs suivent strictement le terrain.
const Quartiers := preload("res://ecrans/quartiers.gd")
const Veille := preload("res://ecrans/veille.gd")
const CASE := 192
const CLES: Array[StringName] = [&"tunis",&"carthage",&"village",&"oliveraie",&"puits",&"montagne",
	&"campement_armee",&"marabout",&"nomades",&"oasis",&"zitouna",&"place",&"souk",&"bains",
	&"kasbah",&"bab_el_bhar",&"bab_souika",&"bab_jedid",&"lac",&"sebkha",&"trois_meules"]
# Diamètre, déport du nom, hauteur du dessin au-dessus du point visé.
const COTES := [
	Vector4(149,-158,-16,34), Vector4(110,-38,65,11), Vector4(96,133,-16,18),
	Vector4(88,-160,1,0), Vector4(62,170,9,0), Vector4(168,0,74,16),
	Vector4(109,-46,80,0), Vector4(79,170,-7,4), Vector4(96,201,-14,0),
	Vector4(126,-9,89,0), Vector4(157,-28,98,8), Vector4(56,133,-35,-23),
	Vector4(91,149,0,0), Vector4(90,145,0,0), Vector4(158,0,70,19),
	Vector4(86,152,-45,4), Vector4(84,145,-43,0), Vector4(84,-132,43,0),
	Vector4(409,35,0,0), Vector4(561,0,0,0), Vector4(110,-6,57,17)
]
var lieu: StringName
var point: Vector2
var indice: int
var urbain: bool
var _legende := ""
var _image: Sprite2D
var _crayon: Sprite2D
var _decalage: Vector4
var _demi: Vector2
var _taille: int
var _police: Font
var _laver := false


func installer(i: int, connu: bool, nouveau: bool, corps: float, images: Texture2D, lavis: ShaderMaterial) -> void:
	indice = i
	lieu = CLES[i]
	urbain = Quartiers.NOMS.has(lieu)
	_decalage = COTES[i]
	z_index = 1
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
	_taille = roundi((50 if i==0 else (36 if urbain or (i == 18 or i == 19) else 38))*facteur)
	_police = italique if (i == 18 or i == 19) else gras
	_demi = Vector2(_police.get_string_size(_legende,HORIZONTAL_ALIGNMENT_LEFT,-1,_taille).x/2,_taille*0.55)
	var lavis_i := i
	var trait_i := i+20
	if lieu == &"trois_meules":
		images = load("res://ecrans/meules.png")
		lavis_i = 0
		trait_i = 1
	_image = _gravure(images,lavis_i if connu else trait_i)
	_laver = connu and nouveau
	if _laver:
		_crayon = _gravure(images,trait_i)
		_image.material = lavis
	elif not connu:
		_crayon = _image
		_image = null


func _gravure(images: Texture2D,i: int) -> Sprite2D:
	var s := Sprite2D.new()
	s.texture = images
	s.region_enabled = true
	s.region_rect = Rect2(i%5*CASE,i/5*CASE,CASE,CASE)
	# Grouper les gravures sur le même plan, avant les glyphes.
	s.z_index = -1
	add_child(s)
	return s


func situer(origine: Vector2, zoom: float, detail: float, depot: float, cadre: Rect2) -> void:
	var opacite := detail if urbain else (1.0-detail if indice==0 else 1.0)
	var ancre := origine+point*zoom
	var k := clampf(zoom/(2.55 if urbain else 0.249),0.55,1.28)
	var taille := _decalage.x*(zoom if (indice == 18 or indice == 19) else k)
	visible = opacite>0.001 and cadre.grow(taille*0.65+260).has_point(ancre)
	if not visible:
		return
	var decalage := Vector2(_decalage.y,_decalage.z)*k
	if (indice == 18 or indice == 19):
		decalage.y = -taille*0.4-37
	elif indice==10:
		decalage.y = maxf(decalage.y,26.5*zoom+30)
	elif indice==14:
		decalage.y = minf(decalage.y,42*zoom-_demi.y-9)
	position = ancre+decalage
	var dessin := Vector2(0,-_decalage.w*k)-decalage
	var rapport := Vector2.ONE*taille/CASE
	modulate.a = opacite
	if _crayon:
		_crayon.position = dessin
		_crayon.scale = rapport
		_crayon.modulate.a = 1.0-depot if _laver else 1.0
	if not _image:
		return
	_image.position = dessin
	_image.scale = rapport
	# Ne jamais couper un mot, même au déplacement ou en format étroit.
	var marge := cadre.size*0.5-(position-cadre.get_center()).abs()-_demi
	var lisible := smoothstep(2.32,2.51,zoom) if urbain else 1.0
	if indice==0:
		lisible *= 1.0-smoothstep(0.55,0.75,zoom)
	self_modulate.a = lisible*smoothstep(7,20,minf(marge.x,marge.y))
	if _laver:
		_image.modulate.a = depot
		self_modulate.a *= depot
		if depot>=1:
			_image.material = null
			_crayon.hide()
			_crayon = null
			_laver = false


func occupe(r: Rect2) -> bool:
	if not visible:
		return false
	var image := _image if _image else _crayon
	var demi := image.scale*CASE*0.49
	var centre := position+image.position
	return r.intersects(Rect2(centre-demi,2*demi)) or (_image!=null and r.intersects(Rect2(position-_demi,2*_demi)))


func _draw() -> void:
	if not _image:
		return
	var origine := Vector2(-roundf(_demi.x),base_encre(_police,_taille))
	draw_string_outline(_police,origine,_legende,HORIZONTAL_ALIGNMENT_LEFT,-1,_taille,8,Color("ffeac4f7"))
	draw_string(_police,origine,_legende,HORIZONTAL_ALIGNMENT_LEFT,-1,_taille,ROUGE if indice==0 else ENCRE)
