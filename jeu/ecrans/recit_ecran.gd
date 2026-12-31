extends CanvasLayer
var cadre: Control
var fond: ColorRect
const Papier := preload("res://ecrans/papier.gd")
var papier: Papier
const Encre := preload("res://ecrans/recit_encre.gd")
var encre: Encre
var but: Encre
var repere: Sprite2D
var menu: Menu
var duree := 0.0
var reste := 0.0
var livre := false

func installer(m: Menu, noms: Dictionary) -> void:
	menu = m
	layer = 6
	cadre = Control.new()
	cadre.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(cadre)
	cadre.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	fond = ColorRect.new()
	fond.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cadre.add_child(fond)
	fond.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	papier = preload("res://ecrans/papier.gd").new()
	cadre.add_child(papier)
	repere = Sprite2D.new()
	repere.texture = Encre.motifs
	repere.region_enabled = true
	repere.region_rect = Encre.FLEUR
	cadre.add_child(repere)
	but = Encre.new()
	cadre.add_child(but)
	but.preparer()
	encre = Encre.new()
	cadre.add_child(encre)
	encre.preparer()
	encre.noms = noms
	papier.planche = encre.planche
	fond.material = papier.table
	get_viewport().size_changed.connect(adapter)
	effacer()

func adapter() -> void:
	var taille := get_viewport().get_visible_rect().size
	encre.facteur = menu.taille_recit() if menu else 1.26
	papier.visible = livre
	fond.visible = livre
	if livre:
		papier.placer(taille,false)
		encre.vertical = papier.vertical
		encre.position = papier.position
		encre.scale = papier.scale
	else:
		encre.position = taille*.5
		encre.scale = Vector2.ONE*minf(taille.x/1470.0,taille.y/1080.0)
	but.facteur = encre.facteur
	but.transform = encre.transform
	repere.scale = encre.scale*.31
	but.queue_redraw()
	encre.composer()

func effacer() -> void:
	encre.texte = ""
	encre.titre = ""
	encre.touche = ""
	but.objectif = ""
	repere.hide()
	encre.page = []
	encre.options = []
	encre.fin = false
	duree = 0
	reste = 0
	livre = false
	adapter()

func manuscrit(page: Array) -> void:
	effacer()
	livre = true
	encre.page = page
	adapter()

func carton(titre: String, question: String) -> void:
	effacer()
	livre = true
	encre.fin = true
	encre.texte = question
	encre.titre = titre
	adapter()

func dire(nom: String, phrase: String, choix: Array = [], secondes := 0.0) -> void:
	encre.titre = nom
	encre.texte = phrase
	encre.options = choix
	encre.selection = 0
	duree = secondes
	adapter()

func objectif(texte: String, secondes := 5.0) -> void:
	but.objectif = texte
	reste = secondes
	but.modulate.a = 1
	but.queue_redraw()

## Une fleur du manuscrit indique l'ami perdu de vue, sans carte ni distance.
func retrouver(camera: Camera3D, cible: Vector3, distance: float) -> void:
	var local := camera.to_local(cible)
	if distance<5.0 or (distance<8.0 and local.z<0 and camera.is_position_in_frustum(cible)):
		repere.hide()
		return
	var cadre_vue := get_viewport().get_visible_rect().size
	var place := Vector2(cadre_vue.x if local.x>=0 else 0.0,cadre_vue.y*.46)
	if local.z<-.1:
		place = camera.unproject_position(cible)
	repere.position = place.clamp(cadre_vue*Vector2(.05,.16),cadre_vue*Vector2(.95,.71))
	repere.show()

func invite(texte: String) -> void:
	encre.touche = texte
	encre.queue_redraw()

func _process(dt: float) -> void:
	if menu and menu.taille_recit()!=encre.facteur:
		adapter()
	if duree>0:
		duree -= dt
		if duree<=0:
			dire("","")
	if reste>0:
		reste -= dt
		if reste<.68:
			but.modulate.a = smoothstep(0,.68,reste)
		if reste<=0:
			objectif("",0)
