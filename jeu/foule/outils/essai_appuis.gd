extends "res://foule/outils/photos_postures.gd"
## --headless --fixed-fps 60 res://foule/outils/essai_appuis.tscn
## Comme la vue 7 de la tournée, partir d'une pause déjà animée, sans place réservée.
var etape: StringName
var hz: int
var temps: float
var maximum := 0.
var nombre := 0
var mains := 0
var cout := 0
var mesures := 0
var lectures := PackedInt32Array()
var groupe: Array[PassantFoule] = []
var trace := "--trace" in OS.get_cmdline_user_args()

func _ready() -> void:
	_lancer.call_deferred()

func _lancer() -> void:
	lectures.resize(Foule.RESERVE)
	await _studio()
	_bloc(Vector3(0,-.1,0),Vector3(10,.2,16),false)
	Monde.heros = CharacterBody3D.new()
	add_child(Monde.heros)
	Monde.heros.position = Vector3.RIGHT*2
	cadre.look_at_from_position(Vector3(1,1,-2),Vector3.UP)
	await pas(2)
	for depart in range(0,Foule.RESERVE,24):
		await _serie(depart)
		for p in groupe:
			p.ranger()
			p.free()
		groupe.clear()
	print("Appuis de prière mesurés ",mains)
	if mains!=8*(1 if trace else Foule.RESERVE): echecs+=1
	print("VERDICT appuis ",nombre," poses, ",echecs," écarts, maximum ",maximum*1000," mm, ",float(cout)/mesures," µs/pas")
	get_tree().quit(int(echecs>0))

func _serie(depart: int) -> void:
	for i in range(depart,mini(depart+24,Foule.RESERVE)):
		if trace and i!=3:
			continue
		var p := _passant(i,Vector3.ZERO,&"libre")
		p.etat = PassantFoule.Etat.PAUSE
		p.attente = 300.
		p.corps.squelette.skeleton_updated.connect(_lire.bind(p))
		groupe.append(p)
	if groupe.is_empty():
		return
	for cadence: int in [30,60]:
		hz = cadence
		Engine.physics_ticks_per_second = hz
		for nom: StringName in [&"assis",&"assis_siege",&"accroupi",&"priere"]:
			etape = &""
			for p in groupe:
				p.corps.set_meta(&"accroupi",false)
				p.poser(&"debout")
				p.geste.amorcer()
			for j in hz:
				await _avancer()
			var banc: StaticBody3D
			if nom==&"assis_siege":
				_bloc(Vector3(0,.39,.06),Vector3(1,.08,.28),false)
				banc = get_child(-1) as StaticBody3D
				await get_tree().physics_frame
			etape = nom
			for p in groupe:
				if nom==&"accroupi":
					p.corps.set_meta(&"accroupi",true)
				elif nom==&"priere":
					p.corps.prier()
				else:
					p.poser(nom)
			lectures.fill(0)
			var avant := nombre
			var erreurs := echecs
			var duree := hz*(40 if nom==&"priere" else 1)
			for j in duree:
				temps = float(j+1)/hz
				await _avancer()
			for p in groupe:
				if lectures[p.numero] < (duree if nom==&"priere" else duree>>1):
					print("Lecture incomplète ",nom," ",p.numero," ",lectures[p.numero])
					echecs+=1
			print(nom," à ",hz," Hz, ",nombre-avant," poses, ",echecs-erreurs," écarts")
			if banc:
				banc.free()
	etape = &""

func _avancer() -> void:
	var dt := 1./hz
	var debut_pas := Time.get_ticks_usec()
	for p in groupe:
		p.corps.voisin = true
		p.geste.avancer(dt)
		p._immobile(dt)
	cout += Time.get_ticks_usec()-debut_pas
	mesures+=groupe.size()
	await get_tree().physics_frame

func _lire(p: PassantFoule) -> void:
	if etape==&"":
		return
	var ecart := distance_appui(p,etape,temps>.65)
	if etape==&"priere" and temps in [15.,29.]:
		var surface := preload("res://corps/naturel/surface_appui.gd").new()
		var s := p.corps.squelette
		surface.charger(s)
		for i in 2:
			var d := surface.distance(s,i,temps>20.)*s.global_basis.y.length()
			mains+=1
			if not d.is_finite() or d.x<0 or d.x>.015 or d.y<0:
				print("Appui de prière ",p.numero," ",temps," côté ",i," paume et doigts mm ",d*1000)
				echecs+=1
	lectures[p.numero]+=1
	nombre+=1
	maximum=maxf(maximum,ecart)
	if not ecart<.02:
		echecs+=1
		if echecs<=5:
			print("Écart ",p.numero," ",etape," ",hz," ",temps," ",ecart)
	if trace and hz==30 and (etape!=&"priere" or int(temps*30)%6==0):
		print(etape," ",snappedf(temps,.001)," écart en mm ",ecart*1000)

## Lire dans skeleton_updated, après le vêtement et la dernière correction des jambes.
## La place du passant donne le plan du sol. Le squelette porte l'échelle du corps.
static func distance_appui(p: PassantFoule, posture: StringName, installe: bool, plateau:=.43) -> float:
	var c := p.corps
	var s := c.squelette
	var monde := s.global_transform
	var plan := p.global_position.y
	var bassin := (monde*s.get_bone_global_pose(s.find_bone("bassin")).origin).y-plan
	var sol := INF
	for pied: String in ["piedG","piedD"]:
		var t := monde*s.get_bone_global_pose(s.find_bone(pied))
		sol = minf(sol,minf((t*PiedsAuSol.TALON).y,(t*PiedsAuSol.PLANTE).y)-plan)
	if posture==&"assis" or posture==&"assis_siege":
		var assise := absf(bassin-.125*c.echelle-(plateau if posture==&"assis_siege" else 0.))
		return assise if installe else minf(absf(sol),assise)
	if posture==&"accroupi" and installe and bassin>.55*c.echelle:
		return INF
	return absf(sol)