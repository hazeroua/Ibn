extends SkeletonModifier3D
## La laine ne se simule qu'en atelier. Ici huit guides amortis suivent
## les segments de jambe et cèdent progressivement la place aux formes assises.
const SEUILS := [6.5,13.0,24.0]
var sujet: CorpsAnime
var habit: MeshInstance3D
var niveaux: Array[ArrayMesh] = []
var niveau := -1
const Teinture := preload("res://recit/teinture.gd")
var teinture: Teinture
const Serment := preload("res://recit/serment.gd")
var serment: Serment
var passant: PassantFoule
var dechausse := false
var rang: Array[MeshInstance3D]=[]
var fondu := Vector2.ZERO

func partager(portrait: MeshInstance3D,vetement: MeshInstance3D) -> void:
	rang.append(portrait)
	rang.append(vetement)

var position_pan := PackedVector3Array()
var vitesse_pan := PackedVector3Array()
var banc := 0.0
var tailleur := 0.0
var accroupi := 0.0
var selle := 0.0
var cavalier := false
var tunique := false
const Mise := preload("res://heros/mise_en_selle.gd")
var transfert: Mise
var virage := 0.0
var _angle := 0.0
var _precedent := 0.0
var _bras := PackedInt32Array([9,33])
var _mains := PackedInt32Array([12,36])
var _mollets := PackedInt32Array([29,53])
var _souliers := PackedInt32Array([30,54])
var _direction := PackedVector3Array()

func installer(c: CorpsAnime,m: MeshInstance3D,source: ArrayMesh,detail: int) -> void:
	sujet=c
	passant=c.get_parent() as PassantFoule
	c.child_entered_tree.connect(_observer)
	c.squelette.child_entered_tree.connect(_observer)
	habit=m
	_angle=c.global_rotation.y
	_precedent=c._temps
	niveaux.append(source)
	niveaux.append_array(source.get_meta(&"niveaux"))
	position_pan.resize(8)
	vitesse_pan.resize(8)
	for i in _mains:
		for doigt in 5:
			var j := i+1+doigt*3
			_direction.append(c.squelette.get_bone_rest(j+1).origin.normalized())
	cavalier=niveaux[1].get_blend_shape_count()>3
	tunique=c.get_meta(&"personne",&"") in [&"garcon",&"apprenti",&"porteur",&"forgeron",&"boulanger",&"paysan"]
	if cavalier and c.get_parent() is Heros:
		transfert=(c.get_parent() as Heros).passage
	regler(detail)

func _observer(noeud: Node) -> void:
	if noeud is Serment:
		serment=noeud
	if noeud is Teinture:
		teinture=noeud

func regler(detail: int) -> void:
	if niveau==detail:
		return
	niveau=detail
	habiller(sujet._drape.maille,habit,niveaux,detail)

## Même opération pour le porteur du squelette et ses invités. Godot
## réinitialise les formes de l'étoffe en changeant de maille, y compris
## si le personnage assis ne recevra plus de nouvelle pose.
static func habiller(portrait: MeshInstance3D,tissu: MeshInstance3D,choix: Array[ArrayMesh],detail: int) -> void:
	var formes := PackedFloat32Array()
	for i in tissu.get_blend_shape_count():
		formes.append(tissu.get_blend_shape_value(i))
	var maille := choix[2*detail+1]
	var soude := maille.has_meta(&"fusion")
	portrait.mesh=choix[2*detail]
	tissu.mesh=maille
	for i in mini(formes.size(),tissu.get_blend_shape_count()):
		if formes[i]!=0:
			tissu.set_blend_shape_value(i,formes[i])
	portrait.visible=not soude
	tissu.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_ON if detail<2 else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func _process_modification_with_delta(delta: float) -> void:
	var s := get_skeleton()
	var dt := clampf(delta,.001,.05)
	# Le serveur sans fenêtre peut regrouper plusieurs pas dans une seule pose.
	var avance := maxf(dt,sujet._temps-_precedent)
	_precedent=sujet._temps
	var f := 1.0-exp(-11.0*avance)
	if sujet.sobre and not sujet.rang and not passant:
		sujet.voisin=sujet.distance<(5.3 if Reglages.qualite==0 else 8.0)
	elif sujet.rang or not sujet.sobre:
		var observateur := get_viewport().get_camera_3d()
		if observateur:
			sujet.distance=sujet.global_position.distance_to(observateur.global_position)
	if is_instance_valid(teinture) and teinture.pieds_nus!=dechausse:
		dechausse=teinture.pieds_nus
		habit.set_instance_shader_parameter(&"sans_souliers",float(dechausse))
	var fixe := bool(sujet.get_meta(&"plan_rapproche",false))
	var assis := sujet.pose==&"assis_siege"
	var sol := sujet.pose==&"assis"
	banc=lerpf(banc,1.0 if assis else 0.0,f)
	tailleur=lerpf(tailleur,1.0 if sol else 0.0,f)
	accroupi=lerpf(accroupi,1.0 if sujet.get_meta(&"accroupi",false) else 0.0,f)
	if accroupi>.001:
		plier(s,accroupi)
	var monte := transfert!=null and transfert.actif
	if cavalier:
		# La jambe extérieure franchit la croupe bien après le premier
		# contact avec l'étrier. À la descente, suivre le même trajet inversé.
		if monte:
			selle=smoothstep(.39,.84,transfert.phase)
		else:
			selle=lerpf(selle,1.0 if sujet.pose==&"en_selle" else 0.0,f)
		habit.set_blend_shape_value(3,selle)
		if habit.mesh.get_blend_shape_count()>4:
			var jambe := smoothstep(.225,.52,transfert.phase)*(1.-selle) if monte else 0.
			habit.set_blend_shape_value(4,jambe)
	var appui := clampf(banc+tailleur+accroupi+selle,0,1)
	habit.set_blend_shape_value(0,banc)
	habit.set_blend_shape_value(1,tailleur)
	habit.set_blend_shape_value(2,accroupi)
	# Après la prière les invités se mettent aussi en tailleur. Le squelette
	# se partage, mais chaque instance garde ses propres valeurs de mélange.
	if sujet.rang and not rang.is_empty():
		for j in range(1,rang.size(),2):
			var autre := rang[j]
			if is_instance_valid(autre) and autre.is_visible_in_tree() and absf(autre.get_blend_shape_value(1)-tailleur)>.0001:
				autre.set_blend_shape_value(1,tailleur)
	var bassin := s.get_bone_global_pose(1)
	var inverse := bassin.affine_inverse()
	var angle := sujet.global_rotation.y
	virage=lerpf(virage,clampf(angle_difference(_angle,angle)/dt,-3,3),f)
	_angle=angle
	for cote in 2:
		var genou := inverse*s.get_bone_global_pose(_mollets[cote]).origin
		var pied := inverse*s.get_bone_global_pose(_souliers[cote]).origin
		for pan in 4:
			var index := 2*cote+4*(pan/2)+pan%2
			var avant := pan<2
			var court := pan%2==0
			var contact := genou if court else genou.lerp(pied,.96)
			var repos := s.get_bone_rest(69+index).origin
			if sujet.pose==&"priere":
				# Le bassin se penche jusqu'à l'horizontale. Les pans suivent
				# la cuisse puis la jambe au lieu de basculer avec le tronc.
				_prier(s,index,cote,avant,court)
				continue
			# La capsule pousse le panneau du côté de l'appui uniquement.
			var rayon := .103 if court else .127
			if tunique and court:
				# Le seroual dépasse la jambe nue, surtout au pli du genou.
				# Réserver sa largeur avant de relâcher le bas de la tunique.
				rayon+=.069*smoothstep(.02,.167,absf(contact.z))
			var limite := contact.z+(-rayon if avant else rayon)-repos.z
			var glisse := .013*virage*signf(repos.x)+.009*sujet._marche
			var cible := Vector3((contact.x-repos.x)*.42,0,glisse+.18*contact.z)
			if avant:
				cible.z=minf(limite,cible.z)
			else:
				cible.z=maxf(limite,cible.z)
			cible.y=.17*absf(cible.z)
			if not court:
				# L'ourlet remonte avec le talon du pied en suspension.
				cible.y+=clampf(pied.y+.875,0,.115)*.65
			var rapide := 19.0 if court else 14.0
			var vitesse := vitesse_pan[index]+(cible-position_pan[index])*rapide*rapide*dt
			vitesse_pan[index]=vitesse*exp(-1.48*rapide*dt)
			var ici := cible if avance>.18 else position_pan[index]+vitesse_pan[index]*dt
			ici.z=minf(ici.z,limite) if avant else maxf(ici.z,limite)
			if monte:
				var du_cote := signf(repos.x)==transfert.cote
				var phase := transfert.phase
				var lever := smoothstep(.13,.33,phase) if du_cote else smoothstep(.31,.525,phase)
				var haut := (contact-repos)*Vector3(.89,.84,.83)
				# Avant que les jambes ne se séparent, la moitié arrière du
				# tissu s'enroule avec la jambe libre, au-dessus du mollet.
				if not du_cote:
					var rejet := smoothstep(.49,.65,phase)*(1.-smoothstep(.72,.93,phase))
					haut+=Vector3(-transfert.cote*.14,.38,.30)*rejet
				# Dégager l'étrier avant la poussée. Le pied passe sous le
				# bord relevé et le genou se plie sans traverser le panneau.
				if du_cote:
					var etrier := smoothstep(.212,.328,phase)*(1.-smoothstep(.449,.62,phase))
					haut.y+=(.145 if court else .254)*etrier
				haut.y-=.031
				haut.z+=(-.058 if avant else .065)
				ici=ici.lerp(haut,lever)
				if not du_cote:
					# Le pied libre dégage l'ourlet au départ de la poussée.
					var elan := smoothstep(.16,.33,phase)*(1.-smoothstep(.43,.58,phase))
					ici.x-=transfert.cote*.057*elan
					ici.z+=(.076 if not avant else -.034)*elan
			position_pan[index]=ici
			s.set_bone_pose_position(69+index,repos+ici*(1.0-appui))
	var prise := (is_instance_valid(serment) and serment.active)
	if passant and passant.geste.active:
		prise=prise or passant.geste.importance>0 or passant.geste._accessoire or passant.geste.libre._suivi
	if niveau<2 and not fixe and not prise and (assis or sol or (sujet.pose==&"debout" and sujet.sobre)):
		_paumes(s,appui)

func _prier(s: Skeleton3D,index: int,cote: int,avant: bool,court: bool) -> void:
	var genou := s.get_bone_global_pose(_mollets[cote]).origin
	var cheville := s.get_bone_global_pose(_souliers[cote]).origin
	var haut := s.get_bone_global_pose(_mollets[cote]-1).origin
	var tibia := genou-cheville
	var cuisse := haut-genou
	var flexion := atan2(tibia.z,tibia.y)
	var angle := atan2(cuisse.z,cuisse.y)
	var sol := 1.-smoothstep(.085,.44,genou.y)
	var appui := genou if court else cheville+tibia*.126
	if court:
		angle=lerp_angle(angle,angle+.16 if tunique else -.29,sol)
	else:
		angle=flexion
	var axe := Basis(Vector3.RIGHT,angle)
	var ecart := lerpf(-.132,-.109,sol) if avant else .16
	var lieu := appui+axe.z*ecart
	lieu.x=lerpf(lieu.x,signf(lieu.x)*.11,.6)
	# Quand le genou se pose, le bord avant vient à plat sous le
	# tibia et le dos du vêtement recouvre le talon.
	lieu.y=maxf(lieu.y,.027 if avant else .148*sol)
	if court:
		if tunique:
			# Le lé s'arrête sur le haut du genou. Le pantalon prend le relais.
			lieu.z+=.082*sol
			lieu.y=lerpf(lieu.y,.213 if avant else .101,sol)
		else:
			lieu.z-=.026*sol
			lieu.y=lerpf(lieu.y,.049 if avant else .186,sol)
	else:
		lieu.z+=.038*sol
	lieu.x+=signf(lieu.x)*.036*sol
	s.set_bone_global_pose(69+index,Transform3D(axe,lieu))

## Même flexion pour le mannequin de coupe et pour le personnage joué.
static func plier(s: Skeleton3D,k: float) -> void:
	var haut := 1.415
	var bas := -.725
	var hanche := Vector3(0,.12+.435*cos(haut)+.405*cos(bas),.435*sin(haut)+.405*sin(bas))
	s.set_bone_pose_position(1,s.get_bone_pose_position(1).lerp(hanche,k))
	_tourner(s,1,0,k)
	_tourner(s,2,-.12,k)
	_tourner(s,3,-.41,k)
	_tourner(s,4,.27,k)
	for j in 2:
		var i := 28+j*24
		_tourner(s,i,haut,k)
		_tourner(s,i+1,bas-haut,k)
		_tourner(s,i+2,-bas,k)

static func _tourner(s: Skeleton3D,i: int,a: float,k: float) -> void:
	s.set_bone_pose_rotation(i,s.get_bone_pose_rotation(i).slerp(Quaternion(Vector3.RIGHT,a),k))

func _joindre(s: Skeleton3D,bras: int,cible: Vector3,signe: float,dose: float) -> void:
	# La manche suit le coude. Résoudre les deux segments sans étirer le bras.
	var epaule := s.get_bone_global_pose(bras).origin
	var axe := epaule.direction_to(cible)
	var ecart := clampf(epaule.distance_to(cible),.07,.523)
	var cote := Vector3(signe*.6,0,1)
	var appui := (cote-axe*axe.dot(cote)).normalized()
	var projection := (.276*.276-.251*.251+ecart*ecart)/(2.0*ecart)
	var coude := epaule+axe*projection+appui*sqrt(maxf(0,.276*.276-projection*projection))
	for j in 2:
		var i := bras+j
		var os := s.get_bone_global_pose(i)
		var actuel := os.origin.direction_to(s.get_bone_global_pose(bras+1 if j==0 else bras+3).origin)
		var souhaite := os.origin.direction_to(coude if j==0 else cible)
		os.basis = Basis(Quaternion.IDENTITY.slerp(Quaternion(actuel,souhaite),dose))*os.basis
		s.set_bone_global_pose(i,os)

func _paumes(s: Skeleton3D, appui: float) -> void:
	for cote in 2:
		var main := _mains[cote]
		var signe := -1.0 if cote==0 else 1.0
		# La pose conserve le balancement et la prise des autres gestes du jeu.
		var bras := _bras[cote]
		if appui<.96:
			var q := s.get_bone_pose_rotation(bras)
			var r := q.get_euler()
			r.z=lerpf(r.z,signe*.071,.75*(1-appui))
			s.set_bone_pose_rotation(bras,Quaternion.from_euler(r))
		if appui>.01:
			var cible := s.get_bone_global_pose(_mollets[cote]).origin
			cible+=Vector3(-signe*(.037+.036*tailleur),.119-.031*tailleur+.017*accroupi,.103-.048*accroupi)
			# Le haut du pantalon sous la tunique d'enfant forme un second
			# appui plus épais que la robe seule en position de tailleur.
			var epais := tailleur if tunique else 0.0
			cible+=Vector3(signe*.012,.081,-.017)*epais
			if accroupi+epais>.01:
				_joindre(s,bras,cible,signe,minf(1,accroupi+epais))
			var paume := s.get_bone_global_pose(main)
			var vers := Vector3(-signe*.18,-.07,-1).normalized()
			var x := Vector3.UP*signe
			var y := -vers
			var z := x.cross(y).normalized()
			var axe := Basis(y.cross(z),y,z)
			paume.basis = paume.basis.slerp(axe,appui)
			paume.origin=paume.origin.lerp(cible,appui)
			s.set_bone_global_pose(main,paume)
		for doigt in range(1,5):
			var base := main+1+3*doigt
			var axe := _direction[cote*5+doigt]
			var but := Vector3(-signe*(.09+.05*doigt)*(1.0-appui),-1,.026*(doigt-2)).normalized()
			s.set_bone_pose_rotation(base,Quaternion(axe,but))
			for j in range(1,3):
				var angle := (.19 if j==1 else .11)*(1.0-.76*appui)
				s.set_bone_pose_rotation(base+j,Quaternion(Vector3.BACK,-signe*angle))
		s.set_bone_pose_rotation(main+1,Quaternion(Vector3.RIGHT,-.39))
		s.set_bone_pose_rotation(main+2,Quaternion(Vector3.RIGHT,-.19))
