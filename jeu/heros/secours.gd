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


func installer(h: Heros) -> void:
	_preparer(h)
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


## La grille est un indice. L'appui sous l'axe et la liberté de la capsule
## sont contrôlés dans la scène chargée, objets et retouches compris.
const DUR := Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS
const VIVANT := Monde.COUCHE_PASSANTS | Monde.COUCHE_BETES
const DEMI := 17
const COTE := DEMI*2+1
const CENTRE := DEMI*COTE+DEMI
const PAS := .31
const RAYON := PAS*DEMI
const AXES := [Vector3.RIGHT,Vector3.LEFT,Vector3.BACK,Vector3.FORWARD]
const DELTAS := [1,-1,COTE,-COTE]
var rue := Monde.DEPART
var _trace: RayCast3D
var _place: ShapeCast3D
var _passe := KinematicCollision3D.new()
var _visite := PackedByteArray()
var _file := PackedInt32Array()
var _niveaux := PackedFloat32Array()
var _sonde := Vector3.INF
var _pause := 0.
var _coince := 0.
var _fixe := Vector3.INF
var _dernier_sol := Vector3.INF
var _controle := 0.

func _preparer(h: Heros) -> void:
	_trace = RayCast3D.new()
	_trace.enabled = false
	_trace.collision_mask = DUR
	_trace.top_level = true
	h.add_child(_trace)
	_place = ShapeCast3D.new()
	_place.enabled = false
	_place.shape = h.forme.shape
	_place.top_level = true
	_place.max_results = 1
	_place.collision_mask = DUR
	h.add_child(_place)
	_visite.resize(COTE*COTE)
	_file.resize(COTE*COTE)
	_niveaux.resize(COTE*COTE)

func sol(p: Vector3, haut := .25, bas := .38) -> float:
	_trace.global_transform = Transform3D(Basis.IDENTITY,p+Vector3.UP*haut)
	_trace.target_position = Vector3.DOWN*(haut+bas)
	_trace.force_raycast_update()
	return _trace.get_collision_point().y if _trace.is_colliding() and _trace.get_collision_normal().y>.72 else INF

func libre(p: Vector3, masque := DUR, vers := Vector3.ZERO) -> bool:
	_place.global_transform = Transform3D(Basis.IDENTITY,p+Vector3.UP*.909)
	_place.target_position = vers
	_place.collision_mask = masque
	_place.force_shapecast_update()
	return not _place.is_colliding()

func foule(p: Vector3) -> bool:
	for i in 4:
		if not libre(p,VIVANT,AXES[i]*.95):
			return true
	return false

func _stable(p: Vector3) -> bool:
	if not sur(p) or absf(sol(p)-p.y)>.11 or not libre(p):
		return false
	for i in 4:
		if absf(sol(p+AXES[i]*.265)-p.y)>.16:
			return false
	return true

## Une voie praticable sur plusieurs pas suffit pour enregistrer un point.
## Un bord de toit donnant dans le vide ne compte pas comme voie.
func appui(p: Vector3) -> bool:
	if not _stable(p):
		return false
	for i in 8:
		var v := Vector3.RIGHT.rotated(Vector3.UP,i*PI/4)
		if libre(p,DUR,v*RAYON) and absf(sol(p+v*1.6)-p.y)<.2 and absf(sol(p+v*RAYON)-p.y)<.2:
			return true
	return false

func souvenir(p: Vector3) -> void:
	_sonde = p
	if appui(p):
		dernier = p
		if case_de(p)>=0 and absf(p.y-plan.grille[5])<.28:
			rue = p

## Reprise après installation de toutes les collisions, avant le premier pas.
func reprise(p: Vector3) -> Vector3:
	if case_de(p)<0:
		return p
	if _stable(p) and (appui(p) or not enferme(_trace.get_parent(),p)):
		return p
	for j in range(1,21):
		for k in 16:
			var q := p+Vector3.RIGHT.rotated(Vector3.UP,k*PI/8)*(.55*j)
			q.y = sol(q,1.,1.)
			if is_finite(q.y) and appui(q) and libre(q,DUR|VIVANT):
				return q
	return vers_rue()

func vers_rue() -> Vector3:
	for centre: Vector3 in [rue,Monde.DEPART]:
		for i in 49:
			var p := centre+Vector3.RIGHT.rotated(Vector3.UP,i*2.4)*(.82*sqrt(i))
			p.y = sol(p,.55,.55)
			if is_finite(p.y) and appui(p) and libre(p,DUR|VIVANT):
				return p
	return Monde.DEPART

func _voie(p: Vector3) -> bool:
	# La plupart des essais contre un mur de rue s'arrêtent ici.
	for i in 8:
		if libre(p,DUR,Vector3.RIGHT.rotated(Vector3.UP,i*PI/4)*RAYON):
			return true
	return false

## Un détour compte aussi. Explorer à hauteur des pieds autour du point
## immobile, uniquement après six secondes d'efforts ou à la reprise.
func enferme(h: CharacterBody3D, p: Vector3) -> bool:
	if _voie(p): return false
	var masque := h.collision_mask
	h.collision_mask = DUR
	var ferme := _chercher(h,p)
	h.collision_mask = masque
	return ferme

func _chercher(h: CharacterBody3D, p: Vector3) -> bool:
	_visite.fill(0)
	_visite[CENTRE] = 1
	_file[0] = CENTRE
	_niveaux[CENTRE] = p.y
	var n := 1
	var i := 0
	while i<n:
		var k := _file[i]
		i += 1
		@warning_ignore("integer_division")
		var q := Vector3(p.x+(k%COTE-DEMI)*PAS,_niveaux[k],p.z+(k/COTE-DEMI)*PAS)
		for j in 4:
			var a: int = k+DELTAS[j]
			if _visite[a]: continue
			var v: Vector3 = AXES[j]*PAS
			var t := Transform3D(Basis.IDENTITY,q+Vector3.UP*.045)
			if h.test_move(t,v):
				if h.test_move(t,Vector3.UP*.39): continue
				t.origin.y += .39
				if h.test_move(t,v): continue
			t.origin += v
			# Un passage vers une cour inférieure est ouvert.
			if not h.test_move(t,Vector3.DOWN*1.52,_passe):
				return false
			var y := t.origin.y+_passe.get_travel().y
			if _passe.get_normal().y<.56 or y>q.y+.44: continue
			if a<COTE or a>=COTE*(COTE-1) or a%COTE==0 or a%COTE==COTE-1 or absf(y-p.y)>1.1:
				return false
			_visite[a] = 1
			_niveaux[a] = y
			_file[n] = a
			n += 1
	return true

func effacer(p: Vector3) -> void:
	effort = 0.
	depart = p
	_coince = 0.
	_fixe = Vector3.INF
	_dernier_sol = Vector3.INF
	_sonde = Vector3.INF
	_pause = 0.
	saut = 0.
	fondu = 0.
	voile.hide()

func suivre(h: Heros, d: Vector3, dt: float) -> void:
	var p := h.global_position
	if fondu>0.0:
		var avant := fondu
		fondu = maxf(0,fondu-dt)
		if avant>.22 and fondu<=.22:
			var cible := dernier if appui(dernier) and libre(dernier,DUR|VIVANT) else vers_rue()
			var restant := fondu
			h.placer(cible)
			fondu = restant
		voile.color = Color(0,0,0,1.0-absf(fondu-.22)/.22)
		voile.visible = fondu>0
		return
	if h.etat!=Heros.Etat.A_PIED or h.passage.actif:
		return
	var pose := h.is_on_floor()
	if pose: _dernier_sol = p
	_controle -= dt
	if pose and _controle<=0 and p.distance_squared_to(_sonde)>.64:
		_controle = .22
		souvenir(p)
	if Input.is_action_pressed(&"sauter"):
		saut = 1.18
	else:
		saut = maxf(0.,saut-dt)
	if d.is_zero_approx() and saut<=0:
		_pause += dt
		if _pause>.7: effort = 0.
		return
	_pause = 0.
	if not depart.is_finite() or Vector2(depart.x-p.x,depart.z-p.z).length_squared()>RAYON*RAYON or (pose and absf(p.y-depart.y)>1.15):
		depart = p
		effort = 0.
	effort += dt
	# Un joint en V peut renvoyer la capsule entre deux plans sans jamais
	# reconnaître le sol. Mesurer sa dérive réelle sur une demi-seconde.
	if pose or p.distance_squared_to(_fixe)>.0025:
		_fixe = p
		_coince = 0.
	else:
		_coince += dt
	if effort<5.999 or (not pose and _coince<.55): return
	# Tant que l'effort continue dans le même périmètre, réexaminer
	# les coudes depuis le nouvel appui sans imposer six secondes de plus.
	effort = 5.25
	var base := p
	if not pose and _dernier_sol.distance_squared_to(p)<1.:
		base = _dernier_sol
	if not foule(p) and enferme(h,base):
		saut = 0.
		effort = 0.
		fondu = .44
