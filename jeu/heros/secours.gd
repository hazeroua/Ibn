extends RefCounted
## Une case n'est sûre que si sa couche a un retour calculé vers la rue.
## Hors du relevé de ville, laisser la main au terrain.
const PLAN := preload("res://ville/assemblage.gd")
var plan: PLAN
var dernier := Monde.DEPART
var depart := Vector3.INF
var effort := 0.0
var saut := 0.0
var fondu := 0.0
var voile: ColorRect
var calque: CanvasLayer


func _init() -> void:
	if ResourceLoader.exists("res://ville/assemblage.res"):
		plan = load("res://ville/assemblage.res") as PLAN


func installer(h: CharacterBody3D) -> void:
	calque = CanvasLayer.new()
	calque.layer = 95
	voile = ColorRect.new()
	voile.mouse_filter = Control.MOUSE_FILTER_IGNORE
	voile.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	voile.hide()
	calque.add_child(voile)
	h.add_child(calque)


func case_de(p: Vector3) -> int:
	if not plan or plan.grille.is_empty():
		return -1
	var g := plan.grille
	var x := floori((p.x-g[0])/g[4])
	var z := floori((p.z-g[1])/g[4])
	if x<0 or z<0 or x>=int(g[2]) or z>=int(g[3]):
		return -1
	return (x+int(g[2])*z)*4


func hauteur(i: int, y: float) -> float:
	var a := plan.retours.decode_u16(i)
	if not a:
		return INF
	var b := plan.retours.decode_u16(i+2)
	var sol := plan.grille[5]
	var bas := sol+(a-1024)*0.01
	var haut := sol+(b-1024)*0.01
	return bas if absf(y-bas)<absf(y-haut) else haut


func sur(p: Vector3) -> bool:
	var i := case_de(p)
	return i<0 or absf(hauteur(i,p.y)-p.y)<0.24


## Une ancienne sauvegarde peut être à l'intérieur d'un comblement.
## Chercher alors le centre d'une plage libre, en privilégiant la même altitude.
func relire(p: Vector3) -> Vector3:
	var i := case_de(p)
	if i<0 or sur(p):
		return p
	var g := plan.grille
	var meilleur := Monde.DEPART
	var cout := INF
	var largeur := int(g[2])
	var z0 := floori((p.z-g[1])/g[4])
	var x0 := floori((p.x-g[0])/g[4])
	var rayon := ceili(24.0/g[4])
	for z in range(maxi(1,z0-rayon),mini(int(g[3])-1,z0+rayon)):
		for x in range(maxi(1,x0-rayon),mini(largeur-1,x0+rayon)):
			var k := 4*(x+largeur*z)
			var y := hauteur(k,p.y)
			if not is_finite(y) or absf(hauteur(k-4,y)-y)>.3 or absf(hauteur(k+4,y)-y)>.3:
				continue
			if absf(hauteur(k-largeur*4,y)-y)>.3 or absf(hauteur(k+largeur*4,y)-y)>.3:
				continue
			var q := Vector3(g[0]+(x+.5)*g[4],y,g[1]+(z+.5)*g[4])
			var d := q.distance_squared_to(p)
			if d<cout:
				cout = d
				meilleur = q
	return meilleur


func suivre(h: CharacterBody3D, d: Vector3, dt: float) -> void:
	var p := h.global_position
	if fondu>0.0:
		var avant := fondu
		fondu = maxf(0,fondu-dt)
		if avant>.22 and fondu<=.22:
			h.global_position = dernier+Vector3.UP*.04
			h.velocity = Vector3.ZERO
			h.reset_physics_interpolation()
			(h.get_node(^"Camera") as Camera3D).call(&"rejoindre",h.rotation.y)
		voile.color = Color(0,0,0,1.0-absf(fondu-.22)/.22)
		voile.visible = fondu>0
		return
	if h.is_on_floor() and sur(p):
		dernier = p
		depart = p
		effort = 0.0
		saut = 0.0
		return
	if Input.is_action_pressed(&"sauter"):
		# Laisser une courte reprise au sol entre deux impulsions.
		saut = 1.25
	else:
		saut = maxf(0.0,saut-dt)
	if d.is_zero_approx() and saut<=0.0:
		effort = 0.0
		return
	if not depart.is_finite() or Vector2(depart.x-p.x,depart.z-p.z).length_squared()>1:
		depart = p
		effort = 0.0
	effort += dt
	if effort<4.0 or not h.is_on_floor() or sur(p) or (d.is_zero_approx() and saut<.3):
		return
	for k in h.get_slide_collision_count():
		if not h.get_slide_collision(k).get_collider() is StaticBody3D:
			effort = 0.0
			return
	# Une rue longeant un mur offre toujours une échappée latérale.
	# Écarter aussi les personnes et animaux sans tenir compte de leur vitesse.
	var masque := h.collision_mask
	h.collision_mask = Monde.COUCHE_PASSANTS | Monde.COUCHE_BETES
	var foule := false
	for k in 8:
		if h.test_move(h.global_transform,Vector3.RIGHT.rotated(Vector3.UP,k*PI/4)):
			foule = true
			break
	h.collision_mask = Monde.COUCHE_DECOR
	var libre := false
	for k in 12:
		if not h.test_move(h.global_transform.translated(Vector3.UP*.12),Vector3.RIGHT.rotated(Vector3.UP,k*PI/6)):
			libre = true
			break
	h.collision_mask = masque
	effort = 0.0
	if not foule and not libre:
		saut = 0.0
		fondu = .44

