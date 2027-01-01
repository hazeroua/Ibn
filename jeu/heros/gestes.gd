extends SkeletonModifier3D
## Après le balancier des bras et avant la visée des pieds et des rênes.
## Les corrections portent sur la pose du jour, jamais sur celle du pas précédent.
const NOMS := ["pouce","index","majeur","annulaire","auriculaire"]
const DETENDU := [0.0,.13,.16, .24,.34,.16, .31,.41,.19, .37,.45,.22, .42,.43,.20]
const FERME := [0.0,.73,.60, 1.06,1.31,.71, 1.13,1.35,.72, 1.18,1.36,.74, 1.23,1.29,.70]
@onready var escalier := preload("res://heros/appui_marche.gd").new()
var _h: Heros
var _c: CorpsAnime
var _doigts := PackedInt32Array()
var _axes := PackedVector3Array()
var _rapproche := PackedFloat32Array()
var _membres := PackedInt32Array()
var _ventre: int
var _sol := true
var _vitesse_y := 0.0
var _vol := 0.0
var _impact := 0.0
var _depuis := 1.0
var _souffle := 0.0

func installer(h: Heros, c: CorpsAnime) -> void:
	_h = h
	_c = c
	var s := c.squelette
	_ventre = s.find_bone("ventre")
	for cote: String in ["G","D"]:
		for os: String in ["bras","avantBras","main"]:
			_membres.append(s.find_bone(os+cote))
		# Le pli est perpendiculaire à la phalange et à la normale de la paume.
		var dedans := Vector3.RIGHT if cote=="G" else Vector3.LEFT
		for doigt: String in NOMS:
			var axe := Vector3.ZERO
			for i in 3:
				var os := s.find_bone(doigt+str(i+1)+cote)
				_doigts.append(os)
				if i<2:
					var direction := s.get_bone_rest(s.find_bone(doigt+str(i+2)+cote)).origin
					if i==0:
						# Conserver un interstice, amortir l'écartement du patron à plat.
						_rapproche.append(.7*atan2(direction.z,-direction.y))
					axe = direction.cross(Vector3(0,-.3,.95) if doigt=="pouce" else dedans).normalized()
				_axes.append(axe)
	s.add_child(self)
	s.move_child(self,c._pieds.get_index())
	escalier.installer(c)

func effacer() -> void:
	escalier.effacer()
	_sol = true
	_vol = 0
	_vitesse_y = 0
	_depuis = 1
	_impact = 0

func suivre(au_sol: bool, vy: float, dt: float) -> void:
	if not au_sol:
		_vol += dt
		_vitesse_y = vy
	elif not _sol:
		_impact = smoothstep(1.6,6.6,-_vitesse_y)
		_depuis = 0
		_vol = 0
	_sol = au_sol
	_depuis += dt
	_souffle = _impact*smoothstep(0,.085,_depuis)*(1.0-smoothstep(.095,.38,_depuis))

func _process_modification_with_delta(_dt: float) -> void:
	if _c.pose!=&"debout" and _c.pose!=&"en_selle":
		return
	var s := get_skeleton()
	var t := _c._temps
	var vol := smoothstep(.015,.16,_vol)
	var chute := smoothstep(-.4,4.0,-_vitesse_y)*vol
	var course := smoothstep(1.9,5.4,_c._vitesse)
	var b := _h.monture as Barq
	var prise := 0.0
	var tension := 0.0
	if b:
		prise = smoothstep(.06,.18,_h.passage.phase) if _h.passage.actif else 1.0
		tension = clampf(-b.corps.main.z*17.0+.18*absf(b._lacet)+.14*absf(b.corps.vie.souffle),0,1)
	if _souffle>0:
		_c._pieds.poids.y -= .107*_souffle
		_tourner(s,_ventre,Vector3(-.21*_souffle,0,0))
	for i in 2:
		var cote := -1.0 if i==0 else 1.0
		var cycle := TAU*_c._cycle+PI*i
		var balance := sin(cycle-.52)*_c._marche
		var respire := sin(1.9*t+.45*i)
		var vague := sin(_vol*6.4+.68*i)
		if vol>0 or _souffle>0:
			var bras := .18*vol+.23*chute+.095*vague*vol+.26*_souffle
			_tourner(s,_membres[i*3],Vector3(.14*vol*cos(_vol*5.7+i)+.17*_souffle,0,cote*bras))
			_tourner(s,_membres[i*3+1],Vector3(.19*chute+.12*vol*vague,0,0))
		var retard := .020*respire+(.065+.042*course)*balance+.12*vol*vague
		var poignet := Vector3(retard,cote*.037*balance,cote*(.025*respire-.05*balance))
		_tourner(s,_membres[i*3+2],poignet.lerp(Vector3(.077*tension,cote*.04*tension,0),prise))
		var pli := .045+.036*respire+.065*balance+.34*course
		pli = lerpf(pli,-.09+.055*vague,vol)
		if b:
			var serre := .76+.21*clampf(tension-.1*cote*b._lacet,0,1)
			if _h.passage.actif:
				# Desserre la main qui quitte la selle avant de saisir le cuir.
				var proche := cote==_h.passage.cote
				var debut := .78 if proche else .56
				var fin := .97 if proche else .855
				serre -= .55*sin(PI*smoothstep(debut,fin,_h.passage.phase))
			pli = lerpf(pli,serre,prise)
		if _h.escalade.actif:
			var u := _h.escalade.phase
			pli = lerpf(pli,.03,smoothstep(.04,.18,u)*(1.-smoothstep(.59,.85,u)))
		_main(s,i,cote,pli)

func _tourner(s: Skeleton3D, os: int, v: Vector3) -> void:
	s.set_bone_pose_rotation(os,s.get_bone_pose_rotation(os)*Quaternion.from_euler(v))

func _main(s: Skeleton3D, i: int, cote: float, pli: float) -> void:
	var base := 15*i
	for j in 15:
		var os := _doigts[base+j]
		if j==0:
			s.set_bone_pose_rotation(os,Quaternion.from_euler(Vector3(lerpf(-.45,.40,pli),0,-cote*lerpf(.1,.22,pli))))
		else:
			var angle := lerpf(DETENDU[j],FERME[j],pli)
			var rotation_os := Quaternion(_axes[base+j],angle)
			if j%3==0:
				@warning_ignore("integer_division")
				var ecart := _rapproche[i*5+j/3]
				rotation_os = Quaternion(Vector3.RIGHT,ecart)*rotation_os
			s.set_bone_pose_rotation(os,rotation_os)
