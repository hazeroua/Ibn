extends RefCounted
## [F] Les Trois Meules. Silhouette, menuiseries et accessoires sont cuits
## séparément pour que le dernier kilomètre ne soumette pas les petites pièces.
const Chaux := preload("res://terre/outils/maconnerie.gd")
const Marche := preload("res://ville/outils/formes_marche.gd")
const Piste := preload("res://terre/outils/piste.gd")
const BLANC := Color("fbf2da")
const PIERRE := Color("c6ae88")
const BOIS := Color("71482c")
const TERRE := Color("ac5f38")
const LIN := Color("d2b686")
var route := Piste.new()
var lieu := route.lieu
var bourg := Chaux.new()
var pres := Chaux.new()
var objets := Marche.new()
var sol: Transform3D


func batir(atelier: SceneTree) -> void:
	var centre := route.centre
	sol = atelier.call(&"_sol",centre.x,centre.y)
	for m: Array in lieu.maisons:
		var o := _pose(Vector2(m[0],m[1]),m[2])
		var taille := Vector3(m[3],m[4],m[5])
		_facade(o,taille,m[8],Color(m[6]),Color(m[7]))
		if m[8]==1:
			_chambre(o,taille,Color(m[6]))
			_lampe(atelier,_de(o,0.2,1.96,-taille.z/2-0.65))
	var t := _pose(lieu.four)
	pres.solides.append([_de(_pose(lieu.cour),3.9,0.4,-1.8),Vector3(0.82,0.8,0.82)])
	atelier.call(&"_repere",&"lampe",_de(t,0,1.02,-1.47),{&"portee":5.3})
	_lampe(atelier,_pose(lieu.cour).translated_local(Vector3(0,2.1,-2.36)))
	_cour()
	_dehors()
	_oratoire()
	var puits := _pose(lieu.puits)
	_margelle(puits)
	atelier.call(&"balancier",pres,_de(puits,0,-0.3,0))
	atelier.call(&"_repere",&"puits",_de(puits,0,0,1.9),{&"rayon":1.35})
	pres.solides.append([_de(puits,-1.84,0.37,0.56),Vector3(0.86,0.74,0.67)])
	pres.solides.append([_de(puits,1.4,0.18,1.2),Vector2(0.22,0.36)])
	_four()
	_moulin()
	for v in lieu.betes:
		pres.solides.append([_de(_pose(Vector2(v.x,v.y),v.z),0,0.42,0),Vector3(0.63,0.84,1.26)])
	for metier: StringName in lieu.etals:
		var e: Vector3 = lieu.etals[metier]
		_etal(_pose(Vector2(e.x,e.y),e.z),metier == &"orge")
	var proches := PackedInt32Array()
	for detail in [true,false]:
		objets.pres = detail
		objets.indices = PackedInt32Array()
		_mobilier()
		if detail:
			proches = objets.indices
	var i := MeshInstance3D.new()
	i.name = "MeulesMarche"
	i.mesh = objets.finir(proches)
	i.visibility_range_end = 81
	i.visibility_range_end_margin = 5
	atelier.call(&"_ajouter",i)
	atelier.call(&"_finir","MeulesChaux",bourg,860.0)
	atelier.call(&"_finir","MeulesCours",pres,156.0)
	_chantier(atelier)


func _de(t: Transform3D,x: float,y: float,z: float) -> Transform3D:
	return t.translated_local(Vector3(x,y,z))


func _pose(v: Vector2,a := 0.0) -> Transform3D:
	return _de(sol,v.x,0,v.y).rotated_local(Vector3.UP,a)


func _facade(o: Transform3D,d: Vector3,genre: int,ton: Color,peinture: Color) -> void:
	bourg.maison(o,d,ton)
	var f := _de(o,0,0,-d.z*0.5)
	var x := -d.x*(0.11+0.035*genre)
	var porte := _de(f,x,0,-0.23)
	var h := 1.33+0.045*genre
	# Le dormant rentre dans le mur incliné. L'arc de chaux déborde du fruit.
	pres.arche(&"chaux",porte,1.64,h+0.82,0.44,0.57,h,ton.lightened(0.28))
	pres.boite(&"pierre",_de(porte,0,-0.08,-0.28),Vector3(1.63,0.19,0.76),PIERRE,true,0.042)
	pres.boite(&"bois",_de(porte,0,0,-0.08),Vector3(1.19,h+0.59,0.125),Color("322522"))
	for j in 8:
		var u := (j-3.5)*0.14
		var haut := h+sqrt(0.57*0.57-u*u)
		pres.boite(&"bois",_de(porte,u,0,-0.151),Vector3(0.135,haut,0.06),peinture.lightened(0.038*(j%3)))
	for y: float in [0.35,h-0.12]:
		pres.boite(&"bois",_de(porte,0,y,-0.19),Vector3(1.07,0.064,0.039),BOIS.darkened(0.47))
		for j in 5:
			var a := _de(porte,0.23*(j-2),y+0.03,-0.207)
			pres.tube(&"bois",a.rotated_local(Vector3.RIGHT,-PI/2),0.019,0.012,0.016,6,LIN)
	pres.tube(&"bois",_de(porte,0.34,1,-0.18).rotated_local(Vector3.RIGHT,-PI/2),0.045,0.068,0.11,9,Color("be8e46"))
	pres.solides.append([_de(porte,0,1.12,-0.04),Vector3(1.6,2.24,0.32)])
	# Baie sombre, barreaux et paire de volets rabattus.
	var fen := _de(f,d.x*0.223,1.37,-0.14)
	pres.boite(&"chaux",_de(fen,0,-0.08,0.04),Vector3(1.01,0.97,0.23),ton.lightened(0.18))
	pres.boite(&"bois",_de(fen,0,0,-0.077),Vector3(0.78,0.77,0.065),Color("291b1c"))
	for k in 5:
		pres.boite(&"bois",_de(fen,-0.3+0.15*k,0,-0.12),Vector3(0.035,0.77,0.038),BOIS.darkened(0.32))
	for signe: float in [-1,1]:
		var montant := _de(fen,signe*0.59,0,-0.17).rotated_local(Vector3.UP,signe*(0.3+0.16*genre))
		pres.boite(&"bois",montant,Vector3(0.39,0.78,0.047),peinture.lightened(0.1))
		for y: float in [0.08,0.6]:
			pres.boite(&"bois",_de(montant,0,y,-0.03),Vector3(0.39,0.067,0.033),peinture)
	pres.boite(&"pierre",_de(fen,0,-0.084,-0.12),Vector3(1.11,0.11,0.36),PIERRE,false,0.018,true)
	for j in 8:
		var u := (j-3.5)*d.x/9
		pres.perche(f,Vector3(u,d.y-0.26,0.25),Vector3(u,d.y-0.27,-0.32+0.08*sin(j)),0.102,BOIS)
	# Contreforts différents aux deux angles et assises apparentes.
	for signe: float in [-1,1]:
		var pied := _de(f,signe*(d.x/2-0.78),-0.14,-0.19)
		var haut := d.y*(0.73+signe*0.14)
		pres.boite(&"chaux",pied,Vector3(0.93,haut,1.24),ton.darkened(0.065),true,0.29)
	for j in 14:
		var u := (j-6.5)*d.x/14
		if absf(u-x)>0.98:
			var y := 0.21+0.14*sin(j*4+genre)
			pres.boite(&"pierre",_de(f,u,-0.06,-0.2),Vector3(d.x/14,0.18+y,0.28),PIERRE.darkened(0.045*(j%4)),false,0.064)
	match genre:
		0:
			bourg.coupole(&"chaux",_de(o,0.53,d.y,0.4).scaled_local(Vector3(1,0.74,1)),1.92,ton.lightened(0.45),18,6)
		1:
			_roseaux(_de(f,x,0,0),3.37,1.72)
		2:
			bourg.berceau(_de(o,-0.5,d.y,0),1.84,d.z-0.84,ton.lightened(0.19))
		3:
			pres.tube(&"terre",_de(o,1.72,d.y-0.04,0),0.38,0.24,1.02,9,TERRE)


func _roseaux(t: Transform3D, largeur: float, fond: float) -> void:
	for s: float in [-1,1]:
		var x := s*(largeur/2-0.16)
		pres.perche(t,Vector3(x,0,-fond),Vector3(x*1.03,2.42,-fond),0.086,BOIS)
		pres.solides.append([_de(t,x,1.18,-fond),Vector3(0.16,2.36,0.16)])
		pres.perche(t,Vector3(x,2.36,-fond-0.12),Vector3(x,2.73,0.24),0.084,BOIS)
	for u: float in [0.08,0.88]:
		pres.perche(t,Vector3(-largeur*0.53,2.72-0.32*u,-fond*u),Vector3(largeur*0.53,2.72-0.32*u,-fond*u),0.063,BOIS)
	for j in 48:
		var x := largeur*(j/47.0-0.5)
		pres.perche(t,Vector3(x,2.78,0),Vector3(x+0.035*sin(j),2.43,-fond-0.23+0.095*sin(j*7)),0.048,LIN.darkened((j%5)*0.053),&"bois",4)


func _tour(q: Transform3D) -> void:
	var t := _de(q,lieu.tour.x,0,lieu.tour.z)
	var h := lieu.tour.y-3.26
	var blanc := Color.WHITE
	bourg.maison(t,Vector3(4.23,h,4.23),blanc,true)
	bourg.tube(&"chaux",_de(t,0,h,0),1.72,1.55,1.72,16,blanc)
	bourg.tube(&"chaux",_de(t,0,h+1.54,0),1.62,1.63,0.19,24,BLANC)
	bourg.coupole(&"chaux_lisse",_de(t,0,h+1.7,0),1.56,blanc,24,8)
	for i in 4:
		var p := t.rotated_local(Vector3.UP,i*PI/2)
		for y: float in [h-2.85,h-0.41]:
			bourg.boite(&"chaux",_de(p,0,y,-1.96),Vector3(3.96,0.19,0.46),BLANC,false,0.04,true)
		for x: float in [-0.84,0,0.84]:
			var baie := _de(p,x,h-2.62,-2.015)
			bourg.arche(&"chaux",baie,0.89,2.19,0.22,0.285,1.34,blanc,7)
			bourg.boite(&"bois",_de(baie,0,0.06,-0.046),Vector3(0.63,1.6,0.096),Color("433328"))
		for j in 6:
			bourg.boite(&"chaux",_de(p,(j-2.5)*0.61,h+0.2,-1.86),Vector3(0.39,0.54,0.37),blanc,false,0.08)
		for y: float in [1.3,3.8]:
			pres.boite(&"bois",_de(p,0,y,-2.21),Vector3(0.19,0.84,0.18),BOIS.darkened(0.6))


func _oratoire() -> void:
	var q := lieu.priere()
	q.origin.y = sol.origin.y+lieu.butte.z
	# Le regard porte vers -Z local. Niche au fond, entrée opposée, eau à l'écart.
	for s: float in [-1,1]:
		bourg.boite(&"chaux",_de(q,4.1*s,0,0),Vector3(0.46,3.55,6.6),BLANC,true,0.04)
		bourg.boite(&"chaux",_de(q,2.76*s,0,3.14),Vector3(3.05,3.55,0.46),BLANC,true,0.04)
	bourg.arche(&"chaux",_de(q,0,0,3.14),2.65,3.55,0.46,1.26,1.76,BLANC)
	bourg.solides.append([_de(q,0,3.27,3.14),Vector3(2.52,0.56,0.46)])
	bourg.boite(&"chaux",_de(q,0,0,-3.18),Vector3(8.35,3.55,0.48),BLANC,true,0.035)
	bourg.boite(&"chaux",_de(q,0,3.52,0),Vector3(8.91,0.38,7.12),BLANC,true,0.06,true)
	bourg.coupole(&"chaux_lisse",_de(q,0,3.86,-1.2),1.26,BLANC,14,5)
	pres.arche(&"pierre",_de(q,0,0,-2.71),1.94,2.77,0.5,0.68,1.53,PIERRE)
	pres.solides.append([_de(q,0,1.35,-2.69),Vector3(1.97,2.74,0.53)])
	pres.boite(&"terre",_de(q,0,0,-2.92),Vector3(1.52,2.46,0.12),Color("916f52"))
	pres.boite(&"pierre",_de(q,0,-0.03,0),Vector3(7.86,0.12,5.91),PIERRE,true)
	var eau := _de(q,2.7,0,5.25)
	pres.tube(&"pierre",eau,0.87,0.95,0.55,16,PIERRE,true,true)
	pres.tube(&"terre",_de(eau,0,0.55,0),0.77,0.77,0.01,16,Color("48716d"))
	_contreforts(q)
	_tour(q)


func _four() -> void:
	var t := _pose(lieu.four)
	pres.tube(&"terre",t,1.43,1.26,0.72,15,TERRE,true,true)
	pres.coupole(&"terre",_de(t,0,0.71,0),1.2,TERRE.lightened(0.13),16,6)
	pres.tube(&"terre",_de(t,0,1.78,0),0.22,0.16,0.67,10,TERRE.darkened(0.34),false)
	pres.arche(&"pierre",_de(t,0,0.68,-1.13),1.4,0.83,0.37,0.43,0.22,PIERRE)
	pres.boite(&"terre",_de(t,0,0.7,-1.24),Vector3(0.89,0.63,0.07),Color("311d15"))
	pres.solides.append([_de(t,0,1.19,0),Vector2(1.15,1.12)])


func _moulin() -> void:
	var m := _pose(lieu.moulin)
	pres.tube(&"pierre",m,1.54,1.57,0.56,24,PIERRE,true,true)
	pres.tube(&"terre",_de(m,0,0.56,0),1.38,1.37,0.045,24,BOIS)
	pres.tube(&"bois",_de(m,0,0.56,0),0.13,0.11,1.48,10,BOIS)
	var roue := _de(m,0.48,1.35,0).rotated_local(Vector3.BACK,-PI/2)
	pres.tube(&"pierre",roue,0.75,0.74,0.45,24,PIERRE.darkened(0.21))
	pres.tube(&"pierre",roue.rotated_local(Vector3.RIGHT,PI),0.75,0.75,0.015,24,PIERRE.darkened(0.2))
	pres.tube(&"bois",_de(m,-1.3,1.35,0).rotated_local(Vector3.BACK,-PI/2),0.096,0.08,4.8,9,BOIS)
	pres.solides.append([_de(m,1.12,1.29,0),Vector3(4.81,0.28,0.39)])
	pres.solides.append([_de(m,0.71,1.36,0),Vector3(0.46,1.49,1.5)])
	pres.solides.append([_de(m,-1.8,0.21,1.5),Vector3(0.78,0.42,0.55)])
	pres.solides.append([_de(m,-1.96,0.24,0.5),Vector2(0.42,0.48)])
	var banc := _de(m,0,0,-3.3)
	for x: float in [-0.91,0.91]:
		pres.boite(&"pierre",_de(banc,x,0,0),Vector3(0.37,0.43,0.52),PIERRE,false,0.025)
	pres.boite(&"bois",_de(banc,0,0.41,0),Vector3(2.61,0.1,0.52),BOIS,false,0,true)
	pres.solides.append([_de(banc,0,0.26,0),Vector3(2.61,0.52,0.52)])
	_fendue(_de(m,3.1,0,-2.7))


func _fendue(t: Transform3D) -> void:
	for i in 28:
		var v := PackedVector3Array()
		for j in 2:
			var a := 0.21+(i+j)*(TAU-0.078)/28
			var d := Vector3(cos(a),0,sin(a))
			for r: float in [0.14,0.88,0.92,0.95]:
				var y := 0.47 if r<0.9 else (0.425 if r<0.93 else 0.0)
				v.append(t*(d*r+Vector3.UP*y))
		for k in 3:
			pres.carre(&"pierre",v[k],v[k+1],v[k+5],v[k+4],PIERRE.darkened(0.04+0.03*cos(i)))
		if i == 0 or i == 27:
			var k := 0 if i == 0 else 4
			pres._oriente(&"pierre",v[k],v[k+1],v[k+3],v[k]-Vector3.UP*0.47,PIERRE.darkened(0.45),t.basis.z*(-1 if i==0 else 1))
	pres.solides.append([_de(t,0,0.24,0),Vector2(0.94,0.48)])
	# Petit cheval de terre oublié sur la meule.
	var f := _de(t,-0.37,0.47,0.2)
	for x: float in [-0.067,0.067]:
		for z: float in [-0.035,0.035]:
			pres.tube(&"terre",_de(f,x,0,z),0.017,0.023,0.11,6,TERRE)
	pres.coupole(&"terre",_de(f,0,0.092,0).scaled_local(Vector3(1.65,1,0.75)),0.081,TERRE)
	pres.tube(&"terre",_de(f,0.071,0.12,0).rotated_local(Vector3.BACK,-0.35),0.043,0.028,0.115,7,TERRE)
	pres.boite(&"terre",_de(f,0.139,0.207,0),Vector3(0.118,0.059,0.061),TERRE,false,0.01,true)


func _etal(t: Transform3D,orge: bool) -> void:
	for s: float in [-1,1]:
		pres.boite(&"bois",_de(t,1.13*s,0,0),Vector3(0.14,0.71,0.79),BOIS)
		pres.tube(&"bois",_de(t,1.46*s,0,-0.43),0.075,0.054,2.92,7,BOIS,true,true)
	pres.boite(&"bois",_de(t,0,0.69,0),Vector3(2.72,0.105,0.95),BOIS,false,0,true)
	pres.solides.append([_de(t,0,0.52,0),Vector3(2.73,1.04,0.97)])
	var ton := Color("ac5234") if orge else Color("476965")
	for j in 10:
		var x := j*0.322-1.61
		var h := 2.61+0.12*x*x
		var y := 2.61+0.12*(x+0.322)*(x+0.322)
		pres.carre(&"laine",t*Vector3(x,h,-1.5),t*Vector3(x+0.322,y,-1.5),t*Vector3(x+0.322,y-0.16,1.31),t*Vector3(x,h-0.16,1.31),ton if j%4 else LIN)
		pres.carre(&"laine",t*Vector3(x,h-0.16,1.31),t*Vector3(x+0.322,y-0.16,1.31),t*Vector3(x+0.322,y,-1.5),t*Vector3(x,h,-1.5),ton.darkened(0.18) if j%4 else LIN)
		pres.carre(&"laine",t*Vector3(x,h-0.16,1.31),t*Vector3(x+0.322,y-0.16,1.31),t*Vector3(x+0.322,y-0.39,1.33),t*Vector3(x,h-0.38,1.33),ton)


func _mobilier() -> void:
	for nom: StringName in lieu.etals:
		var e: Vector3 = lieu.etals[nom]
		var t := _pose(Vector2(e.x,e.y),e.z)
		for k in 4:
			var p := t*Vector3(-0.96+k*0.62,0.795,0.07*sin(k*5))
			if nom == &"orge":
				objets.panier(p,0.29,objets.OCRES[k],true)
			else:
				objets.jarre(p,0.54+0.22*sin(k*4),TERRE if k%2 else objets.BLEU)
	for v: Vector3 in [Vector3(13.1,-10,0.88),Vector3(12.7,-9.6,0.56),Vector3(8.7,-10,0.62),Vector3(-4,11.75,0.78),Vector3(-4.6,11.8,0.5),Vector3(-6,10.6,0.89)]:
		objets.jarre(sol*Vector3(v.x,0,v.y),v.z,TERRE if v.z>0.6 else objets.BLEU)
	var m := _pose(lieu.moulin)
	objets.ballot(m*Vector3(-1.8,0,1.5),0.2,LIN)
	objets.panier(m*Vector3(-1.96,0,0.5),0.42,Color("d9b469"),true)
	objets.latte(m*Vector3(-1.81,0.13,0.6),m*Vector3(-2.2,1.26,0.23),0.054)
	var p := _pose(lieu.puits)
	objets.jarre(p*Vector3(-1.65,0,0.68),0.82,TERRE)
	objets.jarre(p*Vector3(-2.08,0,0.42),0.56,objets.BLEU)
	objets.tour(p*Vector3(1.4,0,1.2),[[0.17,0],[0.22,0.36],[0.19,0.37],[0.14,0.04]],BOIS,8,12)
	for v in lieu.rangs:
		var q := lieu.priere()
		q.origin.y = sol.origin.y+lieu.butte.z+0.102
		var a := _de(q,v.x,0,v.y)
		objets.face(a*Vector3(-0.53,0,-0.71),a*Vector3(0.53,0,-0.71),a*Vector3(0.53,0,0.71),a*Vector3(-0.53,0,0.71),objets.ROUGE,27,Vector2.ZERO,Vector2.ONE)


func _lampe(atelier: SceneTree,t: Transform3D) -> void:
	atelier.call(&"_repere",&"lampe",t,{&"portee":4.65})
	pres.perche(t,Vector3(0,0.27,0.8),Vector3(0,0.27,-0.09),0.042,BOIS)
	pres.tube(&"terre",_de(t,0,-0.19,0),0.081,0.153,0.096,8,TERRE)
	pres.tube(&"bois",_de(t,0,0.11,0),0.148,0.04,0.146,8,BOIS)
	for j in 4:
		var a := Vector3.RIGHT.rotated(Vector3.UP,j*PI/2)*0.119
		pres.perche(t,a-Vector3.UP*0.1,a+Vector3.UP*0.12,0.014,BOIS)


func _cour() -> void:
	var t := _pose(lieu.cour)
	# Retour bas sous le figuier, seuil à l'autre bout de la treille.
	pres.boite(&"chaux",_de(t,5,-0.09,-0.32),Vector3(0.65,1.93,6.12),BLANC,true,0.13)
	pres.boite(&"chaux",_de(t,3.42,-0.08,2.4),Vector3(3.62,1.09,0.66),PIERRE,true,0.14)
	for x: float in [-3.23,1.11]:
		pres.perche(t,Vector3(x,0,1.18),Vector3(x,2.81,1.28),0.087,BOIS)
		pres.solides.append([_de(t,x,1.33,1.23),Vector3(0.18,2.66,0.18)])
		pres.perche(t,Vector3(x,2.6,-3.7),Vector3(x,2.6,1.65),0.095,BOIS)
	for j in 12:
		var z := 1.4-j*0.41
		pres.perche(t,Vector3(-3.57,2.69,z),Vector3(1.48,2.69,z),0.061,BOIS)
	# Sarments en festons, feuilles repliées sur leurs nervures.
	var r := RandomNumberGenerator.new()
	r.seed = 785
	for j in 9:
		var a := Vector3(1.13,2.67,1.32-j*0.52)
		for k in 16:
			var u := k/15.0
			var b := Vector3(1.16-4.64*u,2.82+0.19*sin(j*3+u*7)-0.25*pow(u,7),1.32-j*0.52+0.13*sin(k*2))
			pres.perche(t,a,b,0.025,BOIS,&"bois",4)
			a = b
			for i in 4:
				var p := b+Vector3(r.randf_range(-0.2,0.2),r.randf_range(-0.22,0.1),r.randf_range(-0.27,0.27))
				var v := Vector3.RIGHT.rotated(Vector3.UP,r.randf()*TAU)*r.randf_range(0.18,0.33)
				var w := v.cross(Vector3.UP)*0.47
				var ton := Color("57702e").lerp(Color("acac4e"),r.randf())
				var fin := p+v-Vector3.UP*r.randf_range(0.03,0.28)
				var gauche := p+v*0.42-w
				var droite := p+v*0.42+w
				pres.carre(&"laine",t*p,t*gauche,t*fin,t*droite,ton)
				pres.carre(&"laine",t*p,t*droite,t*fin,t*gauche,ton.darkened(0.16))
	pres.perche(t,Vector3(0,2.36,-2.36),Vector3(0,2.76,-2.36),0.019,BOIS)
	pres.perche(t,Vector3(1.08,0,1.04),Vector3(1.18,1.75,1.29),0.063,BOIS)
	pres.perche(t,Vector3(1.18,1.75,1.29),Vector3(1.13,2.71,1.37),0.046,BOIS)
	_linge(_de(t,0,0,-1.62))
	_linge(_pose(Vector2(5,15),0.21).translated_local(Vector3(0,3.45,2)))


func _linge(t: Transform3D) -> void:
	var avant := Vector3(-3,2.75,0)
	for j in 36:
		var x := j/6.0-3
		var b := Vector3(x+1.0/6,2.46+0.037*pow(x+1.0/6,2),0)
		pres.perche(t,avant,b,0.015,LIN,&"bois",4)
		var k := j/9
		var ton: Color = [Color("c16042"),BLANC,Color("46828a"),LIN][k]
		if j%9<7:
			var h := 0.96+0.23*sin(k*4)
			var bas := avant+Vector3(0.09,-h,0.18+0.1*sin(j*2.7))
			var fin := b+Vector3(0.09,-h,0.18+0.1*sin((j+1)*2.7))
			for l in 3:
				var u: float = [0,0.84,0.89][l]
				var v: float = [0.84,0.89,1][l]
				var a := t*avant.lerp(bas,u)
				var c := t*b.lerp(fin,u)
				var d := t*b.lerp(fin,v)
				var e := t*avant.lerp(bas,v)
				var teinte := ton if l!=1 else Color("f6ce86")
				pres.carre(&"laine",a,c,d,e,teinte)
				pres.carre(&"laine",e,d,c,a,teinte)
		avant = b
	for s: float in [-3,3]:
		pres.perche(t,Vector3(s,-0.46,0),Vector3(s,2.91,0),0.044,BOIS)
		pres.solides.append([_de(t,s,1.4,0),Vector3(0.09,2.8,0.09)])


func _dehors() -> void:
	var m: Array = lieu.maisons[-1]
	var t := _de(_pose(Vector2(m[0],m[1]),m[2]),m[3]/2+0.63,0,0)
	var h: float = m[4]+0.38
	for j in 16:
		pres.boite(&"chaux",_de(t,0,-0.1,-2.81+j*0.35),Vector3(1.38,h*(j+1)/16+0.1,0.46),BLANC,false,0.046)
	var rampe := _de(t,0,h/2-0.085,-0.16).rotated_local(Vector3.RIGHT,-atan(h/5.6))
	pres.solides.append([rampe,Vector3(1.36,0.32,Vector2(h,5.6).length())])
	pres.boite(&"chaux",_de(t,0,0,2.93),Vector3(1.38,h,1.16),BLANC,true,0.07)
	for i in 15:
		var a := _de(_pose(lieu.four),-1.6-0.21*(i%5),0.11+0.185*(i/5),0.28)
		pres.perche(a,Vector3(0,0,-0.55),Vector3(0,0,0.54+0.12*sin(i)),0.105,BOIS.lightened(i%3*0.12),&"bois",7)
	pres.solides.append([_de(_pose(lieu.four),-2,0.29,0.26),Vector3(1,0.58,1.19)])
	var enclos := _pose(Vector2(21,-14))
	for i in 4:
		var cote := _de(enclos.rotated_local(Vector3.UP,i*PI/2),0,0,-4)
		for k in 8:
			if i==2 and k in [3,4,5]:
				continue
			var a := _de(cote,k-4,0,0)
			pres.perche(a,Vector3.ZERO,Vector3(0.096*sin(k),1.2+0.16*cos(k),0),0.058,BOIS)
			for j in 7:
				pres.perche(a,Vector3(-0.14,0.1+j*0.14,0.06*cos(j*PI)),Vector3(1.15,0.21+j*0.122,0.08*sin(k)),0.043,BOIS.lightened(j%3*0.12),&"bois",4)
			pres.solides.append([_de(a,0.5,0.54,0),Vector3(1,1.08,0.18)])
	var aire := _pose(lieu.aire)
	pres.tube(&"terre",aire,5.8,5.53,0.049,40,LIN)
	for i in 44:
		var a := aire.rotated_local(Vector3.UP,i*TAU/44)
		pres.boite(&"pierre",_de(a,0,-0.08,-5.61+0.08*sin(i)),Vector3(0.77,0.19+0.05*cos(i),0.42),PIERRE,false,0.063)
	for v: Vector3 in [Vector3(-3,6.2,1.5),Vector3(1,7,2.16),Vector3(6,5,1.85)]:
		_meule(_de(aire,v.x,0,v.y),v.z)
	var soc := _de(aire,3,0,-3.5).rotated_local(Vector3.UP,0.36)
	pres.perche(soc,Vector3(-1,0.12,0),Vector3(2.4,0.67,0),0.093,BOIS)
	pres.perche(soc,Vector3(-1.5,1.36,0),Vector3(-0.36,0.1,0),0.083,BOIS)
	pres.perche(soc,Vector3(-1.7,1.36,-0.4),Vector3(-1.3,1.36,0.4),0.064,BOIS)
	pres.boite(&"bois",_de(soc,-0.4,0.04,0),Vector3(1.4,0.18,0.37),BOIS.darkened(0.4),false,0.076)
	pres.solides.append([_de(soc,0.42,0.43,0),Vector3(3.8,0.8,0.45)])


func _meule(t: Transform3D,r: float) -> void:
	var paille := Color("dead58")
	bourg.tube(&"laine",t,r*0.88,r,r*0.74,16,paille.darkened(0.12))
	bourg.tube(&"laine",_de(t,0,r*0.74,0),r*1.04,r*0.11,r*1.22,16,paille)
	bourg.solides.append([_de(t,0,0.73*r,0),Vector2(r,1.46*r)])
	pres.perche(t,Vector3.UP*r,Vector3.UP*r*2.17,0.058,BOIS)
	for i in 75:
		var a := t.rotated_local(Vector3.UP,i*TAU/75)
		var ton := paille.lightened(0.08*(i%4))
		pres.perche(a,Vector3(0,r*0.63+0.11*sin(i),1.05*r),Vector3(0.1,r*1.97,r*0.09),r*0.048,ton,&"laine",4)
	for h: float in [0.33,0.56]:
		pres.tube(&"bois",_de(t,0,h*r,0),r*(0.9+h*0.16),r*(0.91+h*0.16),0.047,16,BOIS,false)

func _chantier(atelier: SceneTree) -> void:
	var t := Chaux.new()
	var p := route.point(lieu.borne.x,lieu.borne.y)
	var o: Transform3D = atelier.call(&"_sol",p.x,p.y,0.12,0.32)
	t.boite(&"chaux",o,Vector3(1.48,2.38,1.35),BLANC,true,0.29)
	t.coupole(&"chaux",_de(o,0,2.32,0),0.51,BLANC,12,4)
	atelier.call(&"_finir","MeulesBorne",t,345.0)
	t = Chaux.new()
	p = route.point(lieu.charrette.x,lieu.charrette.y)
	o = atelier.call(&"_sol",p.x,p.y,0.84,0.03)
	# Charrette déchargée, ridelles disjointes, brancards au sol.
	for s: float in [-1,1]:
		var roue := _de(o,s*0.94,0.74,0)
		for j in 20:
			var a := Vector3.UP.rotated(Vector3.RIGHT,j*TAU/20)
			var b := Vector3.UP.rotated(Vector3.RIGHT,(j+1)*TAU/20)
			t.perche(roue,a*0.71,b*0.71,0.086,BOIS)
			if j%2==0:
				t.perche(roue,Vector3.ZERO,a*0.71,0.045,BOIS.lightened(0.13))
		t.perche(roue,Vector3.LEFT*0.18,Vector3.RIGHT*0.18,0.117,BOIS)
		t.perche(o,Vector3(0.59*s,0.82,1.1),Vector3(0.59*s,0.075,-3.78),0.078,BOIS)
		for z: float in [-1,0,1]:
			t.perche(o,Vector3(0.72*s,0.62,z),Vector3(0.78*s,1.64,z),0.041,BOIS)
		for j in 3:
			if j!=2 or s<0:
				t.boite(&"bois",_de(o,0.74*s,0.91+j*0.215,0),Vector3(0.08,0.17,2.35),BOIS.lightened(j*0.09))
	t.perche(o,Vector3.LEFT*1.1+Vector3.UP*0.74,Vector3.RIGHT*1.1+Vector3.UP*0.74,0.071,BOIS)
	for j in 8:
		t.boite(&"bois",_de(o,0,0.81,(j-3.5)*0.27),Vector3(1.47,0.085,0.262),BOIS.lightened(j%3*0.074),false,0,true)
	t.solides.append([_de(o,0,0.77,0),Vector3(2,1.54,2.31)])
	t.solides.append([_de(o,0,0.31,-2.36),Vector3(1.25,0.62,2.58)])
	atelier.call(&"_finir","MeulesChariot",t,123.0)
	# Les pierres plates du gué épousent le fond du lit.
	t = Chaux.new()
	for i in 11:
		for j in 7:
			var u := (i-5)*0.87
			var s := lieu.oued+0.21*u+sin(u*0.36)*1.1+(j-3)*0.61
			p = route.point(s+0.08*sin(i+j),u)
			o = atelier.call(&"_sol",p.x,p.y,0.11*sin(i*7+j),0.26)
			t.tube(&"pierre",o,0.6,0.47,0.282+0.018*cos(i+j),6,PIERRE.darkened(0.06*(j%3)))
	atelier.call(&"_finir","MeulesGue",t,87.0)

func _margelle(t: Transform3D) -> void:
	# Deux lits de moellons et un couronnement débordant, polis par les seaux.
	for j in 3:
		for i in 18:
			var a := t.rotated_local(Vector3.UP,(i+j*0.5)*TAU/18)
			var r := 1.24 if j==2 else 1.19
			var h := 0.19 if j==2 else 0.41
			var ton := PIERRE.lightened(0.06*((i+3*j)%4))
			var o := _de(a,0,j*0.4-0.034,-r)
			pres.boite(&"pierre",o,Vector3(0.475,h,0.36+0.042*sin(i)),ton,false,0.021)
	for s: float in [-1,1]:
		pres.perche(t,Vector3(3.1,2.52,0),Vector3(3.1,3.04,0.18*s),0.063,BOIS)
	pres.perche(t,Vector3(3.1,2.8,-0.23),Vector3(3.1,2.8,0.23),0.042,BOIS)
	for j in 5:
		pres.tube(&"laine",_de(t,3.1,2.21+j*0.045,0),0.147,0.147,0.041,9,LIN,false)
	var seau := _de(t,0.15,1.08,0)
	pres.tube(&"bois",seau,0.16,0.21,0.32,12,BOIS,false)
	for y: float in [0.03,0.26]:
		pres.tube(&"bois",_de(seau,0,y,0),0.174+y*0.17,0.18+y*0.17,0.038,12,BOIS.darkened(0.46),false)


func _chambre(o: Transform3D, d: Vector3, ton: Color) -> void:
	# À l'étage, le grenier recule pour laisser la terrasse libre.
	var t := _de(o,0.41,d.y,0.86).rotated_local(Vector3.UP,0.065)
	bourg.maison(t,Vector3(4.52,2.09,3.55),ton.lightened(0.22))
	for i in 4:
		var cote := t.rotated_local(Vector3.UP,i*PI/2)
		var z := -1.84 if i%2==0 else -2.34
		for x: float in [-0.38,0.38]:
			var baie := _de(cote,x,0.85,z)
			pres.arche(&"chaux",baie,0.76,1.0,0.32,0.225,0.54,BLANC,6)
			pres.boite(&"bois",_de(baie,0,0,-0.074),Vector3(0.49,0.8,0.084),Color("473427"))


func _contreforts(q: Transform3D) -> void:
	# Côté de la qibla vu depuis le puits, la niche saille au milieu des piles.
	var t := _de(q,0,-0.16,-3.33)
	pres.tube(&"chaux",t,1.06,0.83,2.74,16,BLANC,true,true)
	pres.coupole(&"chaux_lisse",_de(t,0,2.73,0),0.83,BLANC,16,6)
	for s: float in [-1,1]:
		pres.boite(&"chaux",_de(t,3.45*s,0,-0.24),Vector3(1.11,3.18,1.42),BLANC,true,0.38)
		for j in 3:
			var a := _de(t,(1.48+0.45*j)*s,2.12,-0.13)
			pres.arche(&"chaux",a,0.45,0.87,0.19,0.126,0.47,BLANC,5)
			pres.boite(&"bois",_de(a,0,0,-0.026),Vector3(0.28,0.6,0.048),Color("594333"))
	for i in 13:
		pres.perche(t,Vector3((i-6)*0.63,3.49,0.2),Vector3((i-6)*0.63,3.49,-0.48),0.087,BOIS)
