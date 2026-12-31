extends "res://ville/outils/formes_marche.gd"
## Fabrication hors jeu. X, Z, lacet, largeur du comptoir, hauteur, teinture,
## métier et nombre de tapis. Les deux rangées se décalent autour de la voie de Bab el-Bhar.
const LOGES := [
	[29.55, -6.82, 2.91, 4.65, 3.88, Color("a04331"), "epices", 1],
	[38.68, -7.46, 3.32, 5.62, 4.26, Color("375b6c"), "tapis", 3],
	[27.73, 0.94, -0.29, 4.21, 3.76, Color("597060"), "dattes", 0],
	[37.78, 3.42, 0.16, 3.86, 4.07, Color("bf8035"), "poteries", 1],
	[51.48, -13.92, 1.27, 4.47, 3.82, Color("803535"), "olives", 2],
	[40.17, -21.49, 3.03, 5.08, 3.93, Color("52756e"), "tissus", 2],
	[30.24, 15.26, -0.52, 5.64, 4.15, Color("985737"), "fruits", 0],
	[43.53, -6.46, -0.83, 0.0],
	[34.1, -21.63, 0.38, 0.0]
]

var _solides: Array
var _corps: StaticBody3D
var _nappe: Image
var _rang: int


func monter(racine: Node3D, solides: Array) -> void:
	_solides = solides
	_nappe = (load("res://ville/reliefs.res") as Planches).images[0]
	# Les trois tables de fruits importées après la ville ont déjà leurs corps.
	var fruits := (load("res://ville/etals.scn") as PackedScene).instantiate()
	for n in fruits.get_children():
		if n is StaticBody3D:
			_solides.append([n.position.x, 12.0, n.position.z, 1.7, 0.75, 0.8, n.rotation.y])
	fruits.free()
	for k in LOGES.size():
		var loge: Array = LOGES[k]
		_rang = k
		_corps = StaticBody3D.new()
		_corps.name = "Comptoir%d" % k
		_corps.transform = Transform3D(Basis(Vector3.UP, loge[2]), Vector3(loge[0], 12, loge[1]))
		_corps.collision_mask = 0
		_corps.add_to_group(&"petit_etal", true)
		racine.add_child(_corps)
		if loge[3] > 0.0:
			var m := Marker3D.new()
			m.name = "Marchand"
			m.position = Vector3(-0.15, _sol(-0.15, 0.26), 0.26)
			m.set_meta(&"metier", StringName(loge[6]))
			m.set_meta(&"large", loge[3])
			m.add_to_group(&"etal", true)
			_corps.add_child(m)
		points.clear()
		normales.clear()
		couleurs.clear()
		uv.clear()
		var proches := PackedInt32Array()
		for fin: bool in [true, false]:
			pres = fin
			indices = PackedInt32Array()
			hasard.seed = 1529 + 173*k
			if loge[3] > 0.0:
				_tente(loge[3], loge[4], loge[5], loge[7])
				_vendre(loge[3], loge[6])
			else:
				_charrette()
			if pres:
				proches = indices
		var i := MeshInstance3D.new()
		i.mesh = finir(proches)
		i.name = "Echoppe%d" % k
		i.visibility_range_end = 96 if loge[3] > 0.0 else 69
		i.visibility_range_end_margin = 3
		i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_DOUBLE_SIDED
		_corps.add_child(i)
		print(i.name, " triangles ", proches.size()/3, " puis ", indices.size()/3)


func _sol(x: float, z: float) -> float:
	var p := _corps.transform * Vector3(x,0,z)
	var d := _nappe.get_pixel(roundi((p.x+176)*8), roundi((p.z+156)*8))
	return d.r * 0.4 - 0.17


## Même empreinte pour les collisions et les deux couches de navigation.
func _obstacle(x: float, z: float, l: float, h: float, p: float) -> void:
	if not pres:
		return
	var f := CollisionShape3D.new()
	f.shape = BoxShape3D.new()
	f.shape.size = Vector3(l,h,p)
	f.position = Vector3(x, _sol(x,z) + 0.5*h, z)
	_corps.add_child(f)
	var q := _corps.transform * f.position
	_solides.append([q.x, q.y - 0.5*h, q.z, l, h, p, _corps.rotation.y])


func _pan(u: float, v: float, l: float, h: float) -> Vector3:
	var x := u - 0.5
	var z := v - 0.5
	var creux := 0.25 + 0.07 * sin(_rang * 3.2)
	var y := h + 0.28*x + 0.19*z - creux*(1.0 - 4.0*x*x) - 0.17*(1.0 - 4.0*z*z)
	y += (0.03 + 0.07*absf(z)) * sin(u*33 + 1.8*v + _rang)
	return Vector3(x*(l+0.9) + 0.19*z, y, z*3.94 + 0.12*sin(2.0*x))


func _tente(l: float, h: float, ton: Color, tapis: int) -> void:
	var nx := 26 if pres else 12
	var nz := 9 if pres else 4
	var rayures := roundf((l+0.9) / (0.73 + 0.04*_rang))
	for i in nx:
		var u := float(i)/nx
		var w := float(i+1)/nx
		for j in nz:
			var v := float(j)/nz
			var b := float(j+1)/nz
			face(_pan(u,v,l,h), _pan(w,v,l,h), _pan(w,b,l,h), _pan(u,b,l,h),
				ton, 26, Vector2(u*rayures,v), Vector2(w*rayures,b))
		for v: float in [0.0,1.0]:
			var a := _pan(u,v,l,h)
			var b := _pan(w,v,l,h)
			face(a,b,b-Vector3.UP*(0.14+0.048*sin(w*46)),a-Vector3.UP*(0.14+0.048*sin(u*46)),
				ton,26,Vector2(u*rayures,0),Vector2(w*rayures,0.055))
	for s: int in [-1,1]:
		var x := s*l*0.5
		var bouts: Array[Vector3] = []
		for v: float in [0.0,1.0]:
			var z := (v-0.5)*2.22
			var pied := Vector3(x,_sol(x,z)-0.055,z)
			var haut := _pan((s+1)*0.5,v,l,h)
			var q := Vector3(x+0.07*s,haut.y,z)
			latte(pied, q + Vector3.UP*0.19, 0.105)
			latte(q, haut, 0.051, CLAIR)
			bouts.append(haut)
			if pres:
				for j in 3:
					tour(q+Vector3.UP*(0.032*j-0.04), [[0.08,0],[0.081,0.027]], CORDE, 7, 8)
				latte(q-Vector3.UP*0.6,haut,0.022,CORDE,7)
			_obstacle(x,z,0.18,h+0.12,0.18)
		latte(bouts[0],bouts[1],0.058,CLAIR)
	if tapis:
		latte(Vector3(-l/2,2.77,1.11),Vector3(l/2,2.77,1.11),0.075)
		var premier := -l*0.5+0.79 if _rang % 2 == 0 else l*0.5-0.79-(tapis-1)*1.25
		for i in tapis:
			_tapis(premier + i*1.25, 1.07 + 0.09*sin(i+_rang), 1.86+0.32*cos(i+_rang), [ROUGE,BLEU,Color("be7637")][(i+_rang)%3])
		_obstacle(premier+(tapis-1)*0.625,1.1,tapis*1.25,2.79,0.12)


func _tapis(x: float, l: float, h: float, ton: Color) -> void:
	var n := 16 if pres else 5
	for i in n:
		var u := float(i)/n
		var w := float(i+1)/n
		var a := Vector3(x+(u-0.5)*l,2.8,1.06+0.04*sin(u*17))
		var b := Vector3(x+(w-0.5)*l,2.8,1.06+0.04*sin(w*17))
		var c := b-Vector3(0,h+0.07*sin(PI*w),0.04)
		var d := a-Vector3(0,h+0.07*sin(PI*u),0.04)
		face(a,b,c,d,ton,27,Vector2(u,0),Vector2(w,1))
		if pres:
			latte(d,d-Vector3.UP*(0.075+0.017*sin(i*7)),0.016,LIN,5)


func _vendre(l: float, metier: String) -> void:
	var gauche := -l/2 + 0.15
	var largeur := l - 1.05
	var h := 0.81 + _sol(0,-0.73) + 0.08*sin(_rang*4)
	var centre := gauche + largeur*0.5
	_obstacle(centre,-0.73,largeur,h,0.83)
	for j in (3 if pres else 1):
		var z := -0.73 + (j-1)*0.27 if pres else -0.73
		boite(Vector3(centre,h-0.05,z),Vector3(largeur,0.1,0.265 if pres else 0.8),CLAIR.darkened(j*0.07))
	for x: float in [gauche+0.24,gauche+largeur-0.24]:
		for z: float in [-1.02,-0.47]:
			latte(Vector3(x,_sol(x,z)-0.06,z),Vector3(x,h-0.08,z),0.096)
		if pres:
			latte(Vector3(x,0.22,-1.03),Vector3(x,h-0.09,-0.46),0.05)
	var tissu := metier in ["tapis","tissus"]
	var n := floori(largeur / 0.62)
	for i in n:
		var x := gauche + (i+0.5)*largeur/n + hasard.randf_range(-0.046,0.046)
		var p := Vector3(x,h,-0.74+hasard.randf_range(-0.11,0.11))
		if tissu:
			for j in 2+(i%3):
				var t: Color = [LIN, BLEU, ROUGE, CORDE, Color("4d6653")][(j+2*i+_rang)%5]
				boite(p+Vector3.UP*(j*0.091+0.046), Vector3(0.55,0.093,0.46),t,5,Basis(Vector3.UP,hasard.randf_range(-0.14,0.14)))
		elif metier == "poteries":
			jarre(p,hasard.randf_range(0.41,0.76),[TERRE,LIN,BLEU][i%3])
		else:
			var ton: Color = OCRES[(i+_rang)%5] if metier == "epices" or metier == "fruits" else (Color("75723d") if metier == "olives" else Color("93472b"))
			panier(p,0.265+0.032*sin(i*9.7+_rang),ton,metier=="epices")
	var x := l*0.5-0.45
	_obstacle(x,-0.26,0.87,1.04,1.48)
	var pied := Vector3(x,_sol(x,-0.68)-0.025,-0.68)
	if tissu:
		# Rouleaux de laine, appuyés contre le montant.
		for i in 3:
			var axe := Basis(Vector3.BACK, -0.07 + 0.058*i)
			var q := pied + Vector3((i-1)*0.241,0,0.18*(i%2))
			var haut := 1.18 + 0.28*sin(i*3.8+_rang)
			tour(q, [[0.119,0],[0.12,haut],[0,haut]], [ROUGE,BLEU,LIN][i], 5, 10, axe)
			tour(q, [[0.125,0.41],[0.125,0.45]],CORDE,7,10,axe)
	elif metier == "dattes" or metier == "fruits":
		tonneau(pied,0.7)
		panier(pied + Vector3.UP*0.7,0.31,OCRES[_rang%5],false)
	else:
		jarre(pied,1.09,TERRE if _rang%2 else BLEU)
	var arriere := Vector3(x-0.09,_sol(x,0.11)-0.03,0.11)
	if metier == "poteries" or metier == "olives":
		jarre(arriere,0.76,LIN)
	else:
		tonneau(arriere,0.87)
	var g := gauche + 0.46
	_obstacle(g,0.48,1.0,0.87,1.08)
	ballot(Vector3(g,_sol(g,0.14)-0.03,0.14),0.08,CORDE)
	if _rang%3 != 2:
		ballot(Vector3(g+0.09,_sol(g,0.14)+0.39,0.14),-0.17,LIN)
	else:
		panier(Vector3(g,_sol(g,0.14)+0.39,0.14),0.26,OCRES[_rang%5],false)
	panier(Vector3(g,_sol(g,0.75)-0.02,0.75),0.32,OCRES[_rang%5],true)
	if _rang%3 != 1:
		var q := Vector3(gauche+largeur*(0.5+0.23*cos(_rang*2)),h,-1.15)
		face(q-Vector3.RIGHT*0.45,q+Vector3.RIGHT*0.45,q+Vector3(0.44,-0.51,-0.016),q+Vector3(-0.45,-0.46,-0.03),BLEU if _rang%2 else ROUGE,27,Vector2.ZERO,Vector2.ONE)
	if metier in ["epices","olives","dattes"]:
		_balance(gauche,l)


func _balance(gauche: float, l: float) -> void:
	# Fléau de bois, deux plateaux de cuivre à trois brins.
	var pivot := Vector3(gauche+0.68,2.1,-0.94)
	latte(Vector3(-l/2,2.96,-1.11),Vector3(l/2,2.96,-1.11),0.052)
	latte(Vector3(pivot.x,2.96,-1.11),pivot,0.023,CORDE,7)
	for s: int in [-1,1]:
		var a := pivot + Vector3(s*0.36,s*0.057,0)
		latte(pivot,a,0.037)
		var p := a - Vector3.UP*0.51
		tour(p,[[0.01,0],[0.12,0.027],[0.17,0.084]],Color("cc9255"),17,12 if pres else 6)
		for j in 3:
			latte(a,p+Vector3(0.17,0.084,0).rotated(Vector3.UP,j*TAU/3),0.011,CORDE,7)


func _charrette() -> void:
	_obstacle(-0.39,0,1.97,1.0,1.49)
	_obstacle(1.09,0,1.07,0.62,0.96)
	for s: int in [-1,1]:
		var z := s * 0.69
		var c := Vector3(-0.51,0.53+_sol(-0.51,z),z)
		var axes := Basis(Vector3.RIGHT, PI/2)
		var n := 22 if pres else 12
		tour(c, [[0.49,-0.055],[0.55,-0.055],[0.55,0.055],[0.49,0.055],[0.49,-0.055]],BOIS,8,n,axes)
		tour(c, [[0.09,-0.13],[0.09,0.13],[0,0.13]],CLAIR,8,9,axes)
		for j in 5:
			var d := Vector3.RIGHT.rotated(Vector3.BACK,PI*j/5)*0.51
			latte(c-d,c+d,0.048,CLAIR)
		latte(Vector3(-1.3,0.56,s*0.42),Vector3(1.65,0.12,s*0.42),0.079)
		for j in 3:
			boite(Vector3(-0.39,0.74+j*0.134,s*0.55),Vector3(1.92,0.112,0.061),CLAIR.darkened(j*0.11))
		for x: float in [-1.22,0.4]:
			latte(Vector3(x,0.58,s*0.59),Vector3(x,1.12,s*0.59),0.062)
	boite(Vector3(-0.39,0.61,0),Vector3(1.91,0.12,1.11),BOIS)
	latte(Vector3(-0.51,0.53,-0.82),Vector3(-0.51,0.53,0.82),0.12)
	boite(Vector3(-1.32,0.86,0),Vector3(0.09,0.4,1.04),CLAIR)
	ballot(Vector3(-0.8,0.67,-0.2),0.14,CORDE)
	ballot(Vector3(-0.71,1.09,-0.09),-0.22,LIN)
	if _rang%2:
		tonneau(Vector3(0.08,0.67,0.06),0.92)
	else:
		jarre(Vector3(0.03,0.67,0.13),1.08,TERRE)
