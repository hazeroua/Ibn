extends "res://corps/naturel/finale.gd"
const PersonneRue := preload("res://corps/couture/personne.gd")
var paume: Transform3D
var noter := false
func _photos() -> void:
	if not "--mesurer" in args:
		await super._photos()
		return
	cadre=Camera3D.new()
	add_child(cadre)
	await _filmer()
	get_tree().quit()

func _filmer() -> void:
	var p := PassantFoule.new()
	add_child(p)
	p.preparer(0,PersonneRue.tenue_de_rue(Foule.PROFILS,0,Foule.METIERS))
	p.paraitre(Vector3.ZERO if "--mesurer" in args else foule.gens[14].global_position+Vector3(.4,0.,-1.23),0.)
	p.etat=PassantFoule.Etat.MARCHE
	var c := p.corps
	var s := c.squelette
	c.voisin=true
	cadre.look_at_from_position(p.position+Vector3(-1.,1.4,-1.7),p.position+Vector3.UP)
	c._mesurer()
	s.modifier_callback_mode_process=Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
	c._manuel=true
	s.skeleton_updated.connect(_lire.bind(p))
	for nom in [&"jarre",&"tapis",&"panier",&"seau"]:
		p.geste.equiper(&"",nom)
		for j in 28:
			noter=j==27
			c.animer(Vector3.FORWARD,true,1./30.)
			await get_tree().process_frame
		if "--mesurer" in args: continue
		var sens := p.geste.fixe.cote
		var cible := s.global_transform*(paume*p.geste.fixe.centre)
		cadre.fov=32.
		cadre.look_at_from_position(cible+(Vector3(.49*sens,.105,-.42) if nom!=&"panier" else Vector3(.35*sens,.24,-.7)),cible)
		await pas(3)
		_prendre(nom)
		cadre.look_at_from_position(cible+(Vector3(.23*sens,-.42,-.33) if nom==&"tapis" else Vector3(.56*sens,-.095,.13)),cible)
		await pas(3)
		_prendre(nom+"-profil")
	p.free()

func _lire(p: PassantFoule) -> void:
	var s := p.corps.squelette
	var m := p.geste.fixe.main
	paume=s.get_bone_global_pose(m)
	if noter:
		noter=false
		var poignet := paume
		var sens := p.geste.fixe.cote
		print("Prise ",p.geste._charge," ",p.geste._charge," ",sens," ",poignet," local ",s.get_bone_pose_rotation(m)," objet ",p.geste._objet.transform)
		var surface := preload("res://corps/naturel/surface_appui.gd").new()
		surface.preparer(s)
		surface.lier(s)
		var ecarts := PackedFloat32Array([100.,100.,100.,100.,100.,100.])
		var axe := Vector3.UP
		var rayon := .0135
		match p.geste._charge:
			&"panier":
				axe=p.geste._objet.transform.basis.z.normalized()
				rayon=.009
			&"seau":
				axe=p.geste._objet.transform.basis.x
				rayon=.01
			&"tapis":
				axe=p.geste._objet.transform.basis.z
				rayon=.071
		if "--chercher" in args and p.geste._charge!=&"tapis":
			_calibrer(p,surface,axe,rayon)
		for i: int in surface.paume[int(sens>0)]:
			var b := surface.os[i*4]-m
			var j := ceili(b/3.)
			var v := surface._plier(i)-p.geste.fixe.attache().origin
			ecarts[j]=minf(ecarts[j],(v.slide(axe).length()-rayon)*1000.)
		print("Contact ",p.geste._charge," mm ",ecarts," axe ",paume.basis.inverse()*axe)

func _calibrer(p: PassantFoule,surface: RefCounted,axe: Vector3,rayon: float) -> void:
	var s:=p.corps.squelette
	var m:=p.geste.fixe.main
	var cote:=int(m==36)
	var centre:=p.geste.fixe.attache().origin
	var meilleur: Array=[]
	for j in 5:
		var cout:=INF
		var retenu:=Vector3.ZERO
		var points:=PackedInt32Array()
		for i: int in surface.paume[cote]:
			if ceili((surface.os[i*4]-m)/3.)==j+1: points.append(i)
		for a in 15:
			for b in 12:
				for c in 4:
					var v:=Vector3(-.12+.071*a,.49+.083*b,.41+.155*c)
					var souci:=v.distance_squared_to(Vector3(.46,1.08,.64))*6.
					if j==0:
						v=Vector3(-.53+a*.036,.05+.034*b,-.09-c*.08)
						souci=v.distance_squared_to(Vector3(-.32,.30,-.20))*18.
					for k in 3:
						var signe:=1.-2.*cote
						var q:=Quaternion(Vector3.BACK,signe*v[k])
						if j==0:
							var pose:=v if k==0 else (Vector3(-.19,.13,v.z*.67) if k==1 else Vector3(-.13,.14,-.08))
							q=Quaternion.from_euler(pose*Vector3(1.,-signe,-signe))
						s.set_bone_pose_rotation(m+1+j*3+k,q)
					surface.lier(s)
					var d:=INF
					var bout:=INF
					for i in points:
						var dist: float=((surface._plier(i)-centre).slide(axe).length()-rayon)*1000.
						d=minf(d,dist)
						if surface.os[i*4]==m+3+j*3: bout=minf(bout,dist)
					souci+=pow(d-.45,2.)*(12. if d<0. else 1.)+pow(maxf(bout-4.,0.),2.)*.05
					if souci<cout:
						cout=souci
						retenu=v
		meilleur.append(retenu)
	print("Plis ",p.geste._charge," ",meilleur)