extends RefCounted
## Pistes courtes de la version locale conservées pour les gestes absents
## des prises complètes. On ne lit que les os du bras occupé. La main
## libre et les jambes restent sur les pistes de l'arbre.
const Locaux := preload("res://corps/naturel/locaux.res")
const Limites := preload("res://corps/naturel/limites.gd")
const Porter := preload("res://corps/naturel/charge.gd")
const Gorgee := preload("res://corps/naturel/gorgee.gd")
const Transport := &"Walk_Carry_Loop"
const LEGERS := [&"legume",&"gobelet",&"livre",&"paquet",&"sacoche",&"chapelet",&"cabas",&"outre",&"seau"]
const DEUX := [&"panier",&"enfant",&"plier",&"pain",&"balai",&"ballot"]
const MANUELS := [&"petrir",&"marteler",&"balayer"]
static var masques: Dictionary[Animation,Array]={}

class Prise:
	var main: int
	var bras: int
	var avant: int
	var cote: int
	var _a: float
	var _b: float
	var _suivi := false
	var os: Skeleton3D
	var centre := Vector3.ZERO

	func ajuster(charge: StringName) -> void:
		match charge:
			&"tisser": centre=Vector3(-.043*cote,-.078,.003)
			&"gobelet": centre=Vector3(-.042*cote,-.073,-.005)
			&"livre": centre=Vector3(-.036*cote,-.118,-.008)
			&"legume": centre=Vector3(-.042*cote,-.076,.005)
			&"tapis": centre=Vector3(-.095*cote,-.084,0)
			&"jarre": centre=Vector3(-.039*cote,-.082,0)
			&"panier": centre=Vector3(-.018*cote,-.081,0)
			&"seau": centre=Vector3(-.034*cote,-.078,0)
			&"pain",&"plier": centre=Vector3(-.015*cote,-.081,.002)
			&"cabas",&"outre",&"peser": centre=Vector3(-.021*cote,-.085,.003)
			_: centre=Vector3(-.031*cote,-.076,0)


	func _init(s: Skeleton3D,sens: int) -> void:
		os=s
		cote=sens
		ajuster(&"")
		bras=9 if sens<0 else 33
		avant=bras+1
		main=bras+3
		_a=os.get_bone_rest(avant).origin.length()
		_b=os.get_bone_rest(main).origin.length()

	func attache() -> Transform3D:
		return os.get_bone_global_pose(main).translated_local(centre)

static func appliquer(s: Skeleton3D,a: Animation,t: float,miroir: bool,poids: float,proche: bool,bras_seul:=false) -> void:
	if not masques.has(a):
		var vues := []
		for reflechir in [false,true]:
			var pistes := PackedInt32Array()
			var doigts := PackedInt32Array()
			for i in a.get_track_count():
				var n := String(a.track_get_path(i).get_subname(0))
				if n.right(1) not in ["G","D"]: continue
				if reflechir: n=n.left(-1)+("D" if n.ends_with("G") else "G")
				var j := s.find_bone(n)
				if j in [8,9,10,11,12,32,33,34,35,36,65,66,67,68]:
					pistes.append(i*128+j)
				elif (j>12 and j<28) or (j>36 and j<52):
					doigts.append(i*128+j)
			vues.append([pistes,pistes+doigts])
		masques[a]=vues
	var pistes: PackedInt32Array=masques[a][int(miroir)][int(proche)]
	for cle in pistes:
		var j := cle%128
		if bras_seul and ((j>=12 and j<32) or j>=36): continue
		var q := a.rotation_track_interpolate(cle>>7,t*a.length)
		if miroir: q=Quaternion(q.x,-q.y,-q.z,q.w)
		if poids<1.: q=s.get_bone_pose_rotation(j).slerp(q,poids)
		s.set_bone_pose_rotation(j,q)

static func jouer(p: PassantFoule,proche: bool) -> void:
	var g := p.geste
	var c := p.corps
	var s := c.squelette
	var objet := g._objet
	var occupe := g._accessoire and (objet.visible or p.lien.solo.actif())
	var charge := g._charge if occupe else &""
	var sens := g.fixe.cote
	var action := g.nom if g.temps>0 and g.temps<g.duree else &""
	var t := g.temps/g.duree if action!=&"" else 0.
	var poids := smoothstep(0,.3,g.temps)*smoothstep(0,.3,g.duree-g.temps) if action!=&"" else 0.
	if g.retrait>0: poids*=smoothstep(0.,.3,g.retrait)
	var solo:=p.lien.solo
	var marche := p.etat==PassantFoule.Etat.MARCHE or solo.marche()
	if solo.actif() and charge==&"seau":
		_porteur(p,proche)
		return
	if solo.actif() and charge==&"gobelet":
		appliquer(s,Locaux.get_animation(&"gobelet_"),0.,sens<0,1.,proche)
		if solo.pas>0.:
			appliquer(s,Locaux.get_animation(&"gobelet_pas"),c._cycle,sens<0,solo.pas,proche)
		if not marche:
			var u:=clampf((solo.temps-.5)/4.,0.,1.)
			var film:=Locaux.get_animation(&"gobelet_boire")
			var lever:=smoothstep(0.,.15,u)*smoothstep(1.,.85,u)
			appliquer(s,film,u,sens<0,lever,proche)
		Gorgee.placer(p)
		return
	var choc := maxf(c.equilibre.choc,absf(c.equilibre._epaule))
	var signe := action in [&"oui",&"rire",&"ecoute",&"sourire"]
	if poids>0.:
		var accent := -.18 if action==&"oui" else (.087 if signe else -.064)
		var q := Quaternion(Vector3.RIGHT,accent*poids*sin(PI*t))
		s.set_bone_pose_rotation(5,q*s.get_bone_pose_rotation(5))
	var geste := not (p.assis and not occupe and c.pose==&"assis_siege") and not signe and poids>0. and not marche and action not in MANUELS
	if charge==&"ballot":
		var a := Limites.PRISES.get_animation(Transport)
		appliquer(s,a,c._cycle,false,1.,proche)
		s.set_bone_pose_rotation(2,Quaternion(Vector3.RIGHT,-.061)*s.get_bone_pose_rotation(2))
		Porter.porter(s,objet)
		return
	if charge!=&"":
		var nom := StringName(String(charge)+"_")
		if not Locaux.has_animation(nom): return
		var base := Locaux.get_animation(nom)
		if charge==&"livre" and (p.assis or c.get_meta(&"accroupi",false)):
			base=Locaux.get_animation(&"livre_examiner")
			appliquer(s,base,.54,sens<0,1.,proche)
		elif marche and charge in LEGERS and c._marche>.001:
			if c._marche<1.: appliquer(s,base,0.,sens<0,1.,proche)
			base=Locaux.get_animation(StringName(String(nom)+"pas"))
			appliquer(s,base,c._cycle,sens<0,c._marche,proche)
		else: appliquer(s,base,0.,sens<0,1.,proche)
		var detail := StringName(String(nom)+String(action))
		if charge==&"balai" and c._etat==&"balayer":
			appliquer(s,Locaux.get_animation(&"balai_balayer"),fposmod(c._temps/1.9,1.),sens<0,1.,proche)
		elif geste and Locaux.has_animation(detail) and not (p.assis and charge==&"livre"):
			appliquer(s,Locaux.get_animation(detail),t,sens<0,poids,proche)
			geste=false
		_placer(p,charge,t,poids)
	if geste and not (occupe and g._deux):
		var nom := StringName("_"+String(action))
		if Locaux.has_animation(nom):
			appliquer(s,Locaux.get_animation(nom),t,sens<0,poids,proche)
	if choc>0. and not g._deux:
		for main: Prise in [g.fixe,g.libre]:
			if occupe and main==g.fixe: continue
			var q := Quaternion.from_euler(Vector3(.22*choc,0,main.cote*.25*choc))
			s.set_bone_pose_rotation(main.bras,q*s.get_bone_pose_rotation(main.bras))

static func _placer(p: PassantFoule,nom: StringName,t: float,poids: float) -> void:
	var g := p.geste
	var s := p.corps.squelette
	var sens := g.fixe.cote
	var main := s.get_bone_global_pose(g.fixe.main)
	var centre := g.fixe.attache().origin
	var b := Basis.IDENTITY
	match nom:
		&"balai":
			var seconde := g.libre.attache().origin
			var axe := seconde.direction_to(centre)
			b=Basis(Quaternion(Vector3.UP,axe))
			centre-=axe*1.197
		&"panier",&"pain",&"plier",&"enfant":
			var d := g.fixe.attache().origin if sens>0 else g.libre.attache().origin
			var v := g.libre.attache().origin if sens>0 else g.fixe.attache().origin
			var largeur := .17 if nom in [&"panier",&"pain"] else (.112 if nom==&"enfant" else .18)
			var droite := v.direction_to(d)
			var z := droite.cross(Vector3.UP).normalized()
			b=Basis(droite,droite.cross(-z),z).scaled_local(Vector3(v.distance_to(d)/(2.*largeur),1.,1.))
			if nom==&"panier": b.z*=.86
			centre=v.lerp(d,.5)
		&"jarre": centre-=Vector3(sens*.167,-.047,0)
		&"fagot":
			b=s.get_bone_global_pose(3).basis*Basis(Vector3.BACK,-.14)
			centre-=b*Vector3(.19,.035,-.463)
		&"seau",&"cabas":
			# L'anse traverse le creux des doigts, le poids reste vertical.
			var axe := main.basis.z*Vector3(1.,0.,1.)
			if axe.length_squared()>.001:
				axe=axe.normalized()
				b=Basis(axe,Vector3.UP,axe.cross(Vector3.UP))
		&"sac":
			b=Basis(Vector3.RIGHT,-1.23)
			centre.y+=.013
		&"tapis":
			b=Basis(main.basis.y*sens,-main.basis.x*sens,main.basis.z).scaled_local(Vector3(.83,.83,1.))
		&"gobelet":
			# Le petit godet pivote avec la prise, son bord reste sous le pouce.
			b=main.basis*Basis(Vector3.RIGHT,-.54)
			b=b.scaled_local(Vector3(.56,1.08,.56))
		&"livre":
			b=(main.basis*Basis(Vector3.RIGHT,-1.49)).scaled_local(Vector3(.53,.88,.79))
		&"legume":
			b=Basis.from_scale(Vector3.ONE*.66)
		&"peser":
			if g.nom==&"peser":
				if t>=.5: g._transfert=true
				var en_main := g._plein==g._transfert
				g.pincee.visible=not en_main or (t>.14 and t<.86)
				g.pincee.scale=Vector3.ONE*(.36 if en_main else 1.)
				var creux := s.get_bone_global_pose(g.libre.main)*Vector3(.048*sens,-.095,-.004)
				g.pincee.position=creux-centre if en_main else g._plateau()
		&"baton":
			var bout := Vector3(centre.x,0.,centre.z+.12)
			b=Basis(Quaternion(Vector3.UP,bout.direction_to(centre))).scaled_local(Vector3(1.,bout.distance_to(centre)/.881,1.))
		&"tisser":
			# L'axe de la navette suit la largeur de la paume.
			b=main.basis*Basis(Vector3.UP,sens*PI*.5)
			b=b.scaled_local(Vector3(.85,.69,.69))
			centre-=b.x*.022
		&"paquet":
			b=main.basis*Basis.from_euler(Vector3(1.49,sens*.042,0)).transposed()
	g._objet.transform=Transform3D(b,centre)

static func _porteur(p: PassantFoule,proche: bool) -> void:
	var solo:=p.lien.solo
	var s:=p.corps.squelette
	var miroir:=p.geste.fixe.cote<0
	var sec:=solo.temps
	var prise:=1.-smoothstep(solo.touche,solo.touche+.46,sec)+smoothstep(16.1,16.9,sec) if solo.au_sol else 1.
	if prise>0.:
		appliquer(s,Locaux.get_animation(&"seau_"),0.,miroir,prise,proche)
		if solo.pas>0.: appliquer(s,Locaux.get_animation(&"seau_pas"),p.corps._cycle,miroir,solo.pas,proche)
		if not solo.marche():
			var baisse:=smoothstep(.65,2.4,sec)*smoothstep(19.5,17.55,sec)
			appliquer(s,Locaux.get_animation(&"seau_puiser"),solo.film_anse(),miroir,prise*baisse,proche)
	elif sec>5. and sec<8.:
		var u:=(sec-5.)/3.
		var souffle:=smoothstep(0.,.26,u)*smoothstep(1.,.64,u)
		appliquer(s,Locaux.get_animation(&"_souffle"),u,not miroir,souffle,proche)
		appliquer(s,Locaux.get_animation(&"_coeur"),u,not miroir,souffle,proche)
	elif sec>9. and sec<12.:
		var u:=(sec-9.)/3.
		# La main ouverte du film de repos sur le lever du bras du buveur.
		appliquer(s,Locaux.get_animation(&"_front"),u,not miroir,smoothstep(0.,.18,u)*smoothstep(1.,.82,u),proche)
		var lever:=smoothstep(.1,.34,u)*smoothstep(.86,.64,u)
		appliquer(s,Locaux.get_animation(&"_coeur"),u,not miroir,lever*smoothstep(.22,.62,u),proche)
		appliquer(s,Locaux.get_animation(&"gobelet_boire"),lerpf(.28,.65,u),miroir,lever,proche,true)
	if solo.au_sol:
		solo.contact(p)
		if solo.au_sol: return
	_placer(p,&"seau",0.,1.)
	if not solo.repris: solo.contact(p)
