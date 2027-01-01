extends RefCounted
## Maçonnerie annulaire commune aux puits et bassins. Les joints d'assise
## sont décalés. La pierre se poursuit sans rupture de projection autour du fût.
const Trousse := preload("res://terre/outils/trousse.gd")
const ROC := &"calcaire"
const EAU := &"eau_cuve"
const LIN := Color("bd955f")
const BOIS := Color("885c3b")
const PIERRE := Color("dbc49e")


static func _de(o: Transform3D,x: float,y: float,z: float) -> Transform3D:
	return o.translated_local(Vector3(x,y,z))


static func _p(a: float,r: float,y: float) -> Vector3:
	return Vector3(cos(a)*r,y,sin(a)*r)


static func _bloc(t: Trousse,o: Transform3D,rayon: float,interieur: float,y: float,h: float,
		a: float,b: float,i: int,haut: bool) -> void:
	var ton := PIERRE.darkened(.04+.09*absf(sin(i*28.33)))
	var r := rayon+.006*cos(i*2.7)
	var e := .017+.005*sin(3.4*i)
	var l := y+h+.005*sin(8.7*i)
	var u := interieur-.006*sin(i*5.45)
	var profil := [Vector2(r-.019,y),Vector2(r,y+e),Vector2(r,l-e),Vector2(r-e,l)]
	if haut:
		profil.append_array([Vector2(u+.024,l-.004),Vector2(u,l-.027),Vector2(u,y+.073),Vector2(u,y)])
	var n := 4 if haut else 3
	var precedent: Array[Vector3] = []
	for j in n+1:
		var az := lerpf(a,b,float(j)/n)
		var joint := j==0 or j==n
		if joint:
			az+=.0025/r if j==0 else -.0025/r
		var rang: Array[Vector3] = []
		for k in profil.size():
			var v: Vector2 = profil[k]
			var recul := .008 if joint else .0
			var x := v.x-recul*signf(v.x-(r+u)*.5)
			var chute := recul*1.35 if k in [3,4] else .0
			rang.append(o*_p(az,x,v.y-chute))
		if j>0:
			for k in rang.size()-1:
				var teinte := ton.lightened(.07) if k in [2,3] else ton
				if k==6:
					teinte=ton.darkened(.42)
				elif k==5:
					teinte=ton.darkened(.19)
				t.carre(ROC,precedent[k],rang[k],rang[k+1],precedent[k+1],teinte)
				var s := t.formes[ROC]
				for coin in 4:
					var v := (rang if coin in [1,2] else precedent)[k+int(coin>1)] as Vector3
					var p := o.affine_inverse()*v
					var angle := atan2(p.z,p.x)
					if angle<-.001:
						angle+=TAU
					var uv := Vector2(p.x,p.z) if k in [3,4] else Vector2(rayon*(az+wrapf(angle-az,-PI,PI)),-p.y)
					s[2][s[2].size()-4+coin]=uv
		if joint:
			var axe := o.basis*Vector3(-sin(az),0,cos(az))*(1 if j else -1)
			if haut:
				t._oriente(ROC,rang[0],rang[2],rang[5],rang[7],ton.darkened(.25),axe)
		precedent=rang


static func bassin(t: Trousse,o: Transform3D,r: float,h: float,puits := false) -> void:
	var u := r-(.31 if puits else .204)
	var eau := h-(.205 if puits else .158)
	var lits := 3 if puits else 2
	var n := 16 if puits else 13
	var dalle := .225 if puits else .184
	# Le mortier n'affleure ni sur la tranche ni à la surface.
	t.tube(&"pierre",_de(o,0,-.08,0),r-.071,r-.069,h-dalle+.083,n*2,PIERRE.darkened(.4),false)
	for j in lits:
		var haut := j==lits-1
		var pas := (h-dalle+.065)/(lits-1)
		var y := h-dalle if haut else -.065+j*pas
		for i in n:
			var a := TAU*(i+.48*j+.055*sin(i*TAU*5/n+j))/n
			var b := TAU*(i+1+.48*j+.055*sin((i+1)*TAU*5/n+j))/n
			_bloc(t,o,r if haut else r-.031,u,y,dalle if haut else pas,a,b,i+7*j,haut)
			if haut:
				var centre := .5*(a+b)
				var assise := o.rotated_local(Vector3.UP,-centre)
				t.solides.append([_de(assise,(r+u)/2,(h+eau)/2,0),Vector3(r-u,h-eau,(r+u)*tan((b-a)*.5))])
	t.solides.append([_de(o,0,eau*.5,0),Vector2(r-.025,eau)])
	var fond := o*(Vector3.UP*eau)
	for i in n*3:
		var a := TAU*i/(n*3)
		var b := TAU*(i+1)/(n*3)
		t.carre(EAU,fond,o*_p(a,u+.026,eau),o*_p(b,u+.026,eau),fond,Color.WHITE)
		var s := t.formes[EAU]
		# Position relative et dimensions de l'ouverture pour le reflet de la
		# paroi intérieure. Les maillages sont fusionnés une fois la ville bâtie.
		for j in 4:
			var k: int = s[0].size()-4+j
			var radiale: Vector3 = s[0][k]-fond
			s[2][k]=Vector2(radiale.x,radiale.z)
			s[3][k]=Color(.1 if j in [1,2] else 1.,u*.5,h-eau)
	if not puits:
		# Corde lovée sur la lèvre, le bout retombe dans le bassin.
		var a := Vector3.ZERO
		for i in 45:
			var angle := TAU*i/15
			var b := Vector3(-.72+(.054+i*.001)*cos(angle),h+.011+i*.00035,.265+.117*sin(angle))
			if i:
				_lien(t,o,a,b)
			a=b
		for b: Vector3 in [Vector3(-.666,h+.013,.19),Vector3(-.58,h-.022,.15),Vector3(-.56,eau-.012,.15)]:
			_lien(t,o,a,b)
			a=b


static func _lien(t: Trousse,o: Transform3D,a: Vector3,b: Vector3) -> void:
	var axe := Basis(Quaternion(Vector3.UP,(b-a).normalized()))
	t.tube(&"laine",o*Transform3D(axe,a),.011,.011,a.distance_to(b)+.003,5,LIN,false)


static func seau(t: Trousse,o: Transform3D) -> void:
	var s := _de(o,.15,1.08,0)
	t.tube(&"bois",s,.16,.21,.32,16,BOIS,false)
	t.tube(&"terre",_de(s,0,.03,0),.16,.16,.01,16,BOIS.darkened(.72))
	for y: float in [.03,.26]:
		t.tube(&"bois",_de(s,0,y,0),.174+y*.16,.18+y*.16,.034,16,BOIS.darkened(.55),false)
	for i in 12:
		var a := PI*i/12
		var b := PI*(i+1)/12
		_lien(t,s,Vector3(.208*cos(a),.28+.245*sin(a),0),Vector3(.208*cos(b),.28+.245*sin(b),0))
	_lien(t,o,Vector3(.15,1.595,0),Vector3(.143,4.735,0))


static func auge(t: Trousse,o: Transform3D) -> void:
	t.boite(ROC,o,Vector3(3.53,.653,1.04),PIERRE.darkened(.3),true,.01)
	for signe: float in [-1,1]:
		var cote := _de(o,0,.643,.45*signe)
		for k in 6:
			t.boite(ROC,_de(cote,(k-2.5)*.6,0,0),Vector3(.6,.209+.005*sin(k),.20),PIERRE.darkened(.09*absf(sin(k))),false,.012)
		t.solides.append([_de(cote,0,.105,0),Vector3(3.6,.21,.2)])
		t.boite(ROC,_de(o,1.69*signe,.643,0),Vector3(.22,.203,.71),PIERRE,true,.012)
	t.carre(EAU,o*Vector3(-1.593,.68,-.36),o*Vector3(1.593,.68,-.36),
		o*Vector3(1.593,.68,.36),o*Vector3(-1.593,.68,.36),Color.WHITE)
