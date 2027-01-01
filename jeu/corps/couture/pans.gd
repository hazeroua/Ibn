extends SkeletonModifier3D
## La laine ne se simule qu'en atelier. Ici huit guides amortis suivent
## les segments de jambe et cèdent progressivement la place aux formes assises.
const Passage:=preload("res://corps/couture/passage.gd")
var couloir:=Vector2.ZERO
const Contacts:=preload("res://corps/couture/contacts.gd")
var contacts:=Contacts.new()
var relais: SkeletonModifier3D
var plan_impose:=false
var _plan_scene:=false
const Giron:=preload("res://corps/couture/giron.gd")
const Suspension := preload("res://corps/couture/suspension.gd")
var laine: Suspension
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

const CONTACTS:=Contacts.CONTACTS
var hauteurs: Array[Vector4]=[]

func _appuis(coupe: String) -> void:
	var mesures: Array=CONTACTS.get(coupe,CONTACTS.heros)
	for cote in 2:
		var h: Vector4=mesures[cote]*.001
		if hauteurs.size()<=cote:
			hauteurs.append(h)
		else:
			# Un squelette partagé porte les mains sur la couche la plus épaisse.
			hauteurs[cote]=hauteurs[cote].max(h)

func partager(portrait: MeshInstance3D,vetement: MeshInstance3D,coupe: String) -> void:
	_appuis(coupe)
	tablier_toile=tablier_toile or portrait.mesh.get_meta(&"port","")=="tablier"
	if not laine and portrait.mesh.get_meta(&"port","") in Suspension.PORTS:
		laine=Suspension.new()
	rang.append(portrait)
	rang.append(vetement)

var position_pan := PackedVector3Array()
var vitesse_pan := PackedVector3Array()
var banc := 0.0
var tailleur := 0.0
var accroupi := 0.0
var selle := 0.0
var cavalier := false
var burnous_bleu := false
var tunique := false
var tablier_toile := false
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
	couloir=Passage.couloir(source.get_meta(&"port",""))
	tablier_toile=source.get_meta(&"port","")=="tablier"
	contacts.installer(self)
	passant=c.get_parent() as PassantFoule
	c.child_entered_tree.connect(_observer)
	c.squelette.child_entered_tree.connect(_observer)
	habit=m
	if source.get_meta(&"port","") in Suspension.PORTS:
		laine=Suspension.new()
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
	burnous_bleu=source.get_meta(&"port","")=="cavalier"
	tunique=c.get_meta(&"couture","") in preload("res://corps/couture/ordre.gd").Coupons.COURTES
	_appuis(c.get_meta(&"couture","heros"))
	if cavalier and c.get_parent() is Heros:
		transfert=(c.get_parent() as Heros).passage
	regler(detail)

func _observer(noeud: Node) -> void:
	if noeud is SkeletonModifier3D and noeud.get(&"pans")==self and noeud.has_method(&"_lecture"):
		if is_instance_valid(relais) and relais!=noeud:
			_detacher()
		relais=noeud
		if not relais.tree_exiting.is_connected(_detacher):
			relais.tree_exiting.connect(_detacher)
		# Lire la consigne de la scène avant les verrous temporaires du clip.
		if not sujet.arbre.mixer_applied.is_connected(_consigne):
			sujet.arbre.mixer_applied.connect(_consigne)
	if noeud is Serment:
		serment=noeud
	if noeud is Teinture:
		teinture=noeud

func _detacher() -> void:
	relais.tree_exiting.disconnect(_detacher)
	relais=null
	if is_instance_valid(sujet.arbre) and sujet.arbre.mixer_applied.is_connected(_consigne):
		sujet.arbre.mixer_applied.disconnect(_consigne)

func _consigne() -> void:
	_plan_scene=sujet.get_meta(&"plan_rapproche",false)
	plan_impose=_plan_scene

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
	tissu.material_override=Contacts.preparer(maille.surface_get_material(0)) if detail==0 else null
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
	var naturel:=is_instance_valid(relais) and relais.active
	# Un clip peut imposer le mouvement des bras, même si les paumes
	# sont encore dans le vêtement. Distinguer ce cas des poses imposées
	# par le récit. Conserver les appuis du giron et le dégagement latéral
	# de la laine, sans rappeler les gestes de repos sur le clip naturel.
	var fixe := _plan_scene if naturel else bool(sujet.get_meta(&"plan_rapproche",false))
	if naturel and plan_impose and sujet.pose not in [&"assis_siege",&"assis",&"priere",&"debout",&"en_selle"]:
		fixe=true
	var assis := sujet.pose==&"assis_siege"
	var sol := sujet.pose==&"assis"
	banc=lerpf(banc,1.0 if assis else 0.0,f)
	# L'animation s'assoit à la cadence de chaque passant. Ne pas
	# déployer le pan à plat avant que le bassin ait fini de descendre.
	if assis:
		banc=clampf((.96-s.get_bone_global_pose(1).origin.y)/.405,0.,1.)
	tailleur=lerpf(tailleur,1.0 if sol else 0.0,f)
	if not sol and tailleur>.01:
		# La transition du bassin démarre parfois une pose après l'ordre de
		# se lever. Garder le repli au sol jusqu'au départ effectif des hanches.
		tailleur=maxf(tailleur,1.-smoothstep(.155,.78,s.get_bone_global_pose(1).origin.y))
	accroupi=lerpf(accroupi,1.0 if sujet.get_meta(&"accroupi",false) else 0.0,f)
	if naturel:
		# Le clip naturel a déjà plié les jambes. N'appliquer le repli
		# qu'au vêtement et aux guides, sans déplacer une seconde fois les os.
		accroupi=float(relais.get(&"plie"))
	elif accroupi>.001:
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
	# Sur les talons, la cuisse retrouve presque exactement l'orientation
	# du banc. Reprendre le contact déjà cousu du tablier et du pantalon.
	var talons := 0.0
	if sujet.pose==&"priere":
		talons=(1.-smoothstep(.247,.323,s.get_bone_global_pose(1).origin.y))*smoothstep(.48,.74,s.get_bone_global_pose(5).origin.y)
	var siege := banc
	if tunique and sujet.pose==&"priere":
		# La toile se pose à mesure que le giron se ferme, sans attendre
		# le contact des fesses avec les talons.
		var haut:=s.get_bone_global_pose(28).origin
		var axe:=s.get_bone_global_pose(29).origin-haut
		var angle:=atan2(-axe.z,-axe.y)
		var pli:=smoothstep(.41,1.04,angle)
		siege=lerpf(.72*pli,1.,talons)
	habit.set_blend_shape_value(0,siege)
	var plie:=tailleur
	if plie>.001:
		var ecart:=s.get_bone_global_pose(53).origin.x-s.get_bone_global_pose(29).origin.x
		plie*=smoothstep(.19,.465,ecart)
	habit.set_blend_shape_value(1,plie)
	habit.set_blend_shape_value(2,accroupi)
	# Après la prière les invités se mettent aussi en tailleur. Le squelette
	# se partage, mais chaque instance garde ses propres valeurs de mélange.
	if not rang.is_empty():
		for j in range(1,rang.size(),2):
			var autre := rang[j]
			if is_instance_valid(autre) and autre.is_visible_in_tree() and absf(autre.get_blend_shape_value(1)-plie)>.0001:
				autre.set_blend_shape_value(1,plie)
			if tunique and is_instance_valid(autre) and autre.is_visible_in_tree() and absf(autre.get_blend_shape_value(0)-siege)>.0001:
				autre.set_blend_shape_value(0,siege)
	var bassin := s.get_bone_global_pose(1)
	var inverse := bassin.affine_inverse()
	var angle := sujet.global_rotation.y
	virage=lerpf(virage,clampf(angle_difference(_angle,angle)/dt,-3,3),f)
	_angle=angle
	if laine:
		laine.suivre(s,sujet,avance,virage,appui,burnous_bleu)
	for cote in 2:
		if tunique:
			Giron.placer(s,cote,talons,tablier_toile)
			continue
		var genou := inverse*s.get_bone_global_pose(_mollets[cote]).origin
		var pied := inverse*s.get_bone_global_pose(_souliers[cote]).origin
		# Les deux pans postérieurs partagent le même point de suspension.
		var bas := Vector3.ZERO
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
				if talons>0:
					var guide := s.get_bone_pose(69+index)
					if not avant:
						guide.origin.z+=.122*talons
					s.set_bone_pose(69+index,guide)
				continue
			# La capsule pousse le panneau du côté de l'appui uniquement.
			var rayon := .103 if court else .127
			var limite := contact.z+(-rayon if avant else rayon)-repos.z
			var glisse := .013*virage*signf(repos.x)+.009*sujet._marche
			var cible := Vector3((contact.x-repos.x)*.42,0,glisse+.18*contact.z)
			if court and not avant and burnous_bleu:
				# Rentrer la robe sous le burnous quand le pied est posé.
				var pince := (1.-smoothstep(.0,.93,sujet._vitesse))*(1.-appui)
				cible.z-=pince*.045
				limite-=pince*.035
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
			if not avant and laine and not monte and appui<.99:
				# La robe et la cape se déplacent ensemble au passage de la
				# jambe. Garder la robe sous le pli intérieur du manteau.
				if court: bas=s.get_bone_global_pose(79+3*cote).origin
				var ourlet := bas.lerp(s.get_bone_global_pose(78+3*cote).origin,.21) if court else bas
				var sous := (inverse*ourlet).z-repos.z-(.068 if court else .017)
				ici.z=lerpf(minf(ici.z,sous),ici.z,appui)
			position_pan[index]=ici
			s.set_bone_pose_position(69+index,repos+ici*(1.0-appui))
	var prise := (is_instance_valid(serment) and serment.active)
	if passant and passant.geste.active:
		prise=prise or passant.geste.importance>0 or passant.geste._accessoire or passant.geste.libre._suivi
	if fixe and naturel and not prise and sujet.pose==&"priere" and not sujet.get_meta(&"plan_rapproche",false):
		Passage.saluer(s,bassin,talons)
	if fixe or prise:
		contacts.suivre(s,self,habit,rang,tunique)
		return
	if sujet.pose==&"priere":
		# La tête et le bassin distinguent le repos sur les talons des
		# deux prosternations. Ne jamais attirer vers les genoux une main au sol.
		if talons>.001:
			_paumes(s,talons,talons)
		else:
			_genoux(s,bassin)
			_rapprocher(s,bassin.origin.y)
		if bassin.origin.y<.46 and talons<.999: _franchir(s,talons)
	elif assis or sol or (not naturel and accroupi>.01) or (not naturel and niveau<2 and sujet.pose==&"debout" and sujet.sobre):
		_paumes(s,clampf(banc+tailleur+accroupi,0.,1.))

	# Décoller la paume avant que le bras retombe le long du pan. Le
	# pli du banc persiste pendant les premiers pas du retour au repos.
	if not assis and banc>.02:
		for j in 2:
			var paume:=s.get_bone_global_pose(_mains[j])
			var cible:=paume.origin
			var cote:=-1. if j==0 else 1.
			var genou:=s.get_bone_global_pose(_mollets[j]).origin
			var passage:=smoothstep(.044,.54,banc)
			cible.y=maxf(cible.y,genou.y+.271)
			cible.x=cote*maxf(cote*cible.x,.302)
			_joindre(s,_bras[j],cible,cote,passage)
			paume.origin=s.get_bone_global_pose(_mains[j]).origin
			s.set_bone_global_pose(_mains[j],paume)
	var libre:=sujet.pose==&"debout" or ((assis or sol) and bassin.origin.y>.87)
	if sujet.pose==&"en_selle" and not monte:
		Passage.renes(s,bassin.origin,couloir)
		libre=bassin.origin.y>.864
	if laine and sujet.pose==&"priere" and bassin.origin.y>.77: libre=true
	if libre and appui<.90 and not monte:
		Passage.degager(s,couloir,appui,burnous_bleu)
	contacts.suivre(s,self,habit,rang,tunique)

# Au salut incliné le genou se porte derrière la verticale du bassin.
# Garder la main sur le devant du pli, puis laisser le film poser les
# paumes au sol. L'inclinaison sert également lors de la remontée.
func _genoux(s: Skeleton3D,bassin: Transform3D) -> void:
	var haut:=smoothstep(.548,.649,bassin.origin.y)
	if haut<=0.: return
	var courbe:=smoothstep(.52,.92,-bassin.basis.get_euler().x)
	for j in 2:
		var main:=_mains[j]
		var signe:=-1. if j==0 else 1.
		var paume:=s.get_bone_global_pose(main)
		var vise:=paume.origin
		var distance:=maxf(0.,hauteurs[j].x-.12)
		var decolle:=1.-smoothstep(.94,1.19,vise.y)
		var repos:=smoothstep(.79,.92,bassin.origin.y)*decolle
		vise.x+=signe*(.043+distance*.7)*repos
		var inclinaison:=smoothstep(.054,.111,bassin.origin.z)*smoothstep(.87,.914,bassin.origin.y)
		vise.z-=.046*inclinaison*(1.-courbe)
		vise.z-=.055*repos
		# La main repliée remonte devant la poitrine, doigts compris.
		vise.z-=.131*smoothstep(1.0,1.125,vise.y)*smoothstep(1.40,1.22,vise.y)
		if laine: vise.z-=.058*repos
		vise.z-=.068*smoothstep(.08,.165,bassin.origin.z)*(1.-courbe)
		var appui:=s.get_bone_global_pose(_mollets[j]).origin
		appui+=Vector3(.029*signe,.071,-.237-1.55*distance-.024*smoothstep(.022,.025,distance))
		appui.z-=.034*smoothstep(.023,.026,distance)
		vise=vise.lerp(appui,courbe)
		if vise.distance_squared_to(paume.origin)<.000001: continue
		_joindre(s,_bras[j],vise,signe,haut)
		# La manche suit l'avant-bras. Tourner la main autour du poignet.
		var pose:=s.get_bone_global_pose(main)
		var sens:=Vector3(.15*signe*(1.-courbe),-1.,-.52*courbe).normalized()
		var retour:=Quaternion(-paume.basis.y.normalized(),sens)
		pose.basis=Basis(Quaternion.IDENTITY.slerp(retour,haut*maxf(courbe,repos)))*paume.basis
		s.set_bone_global_pose(main,pose)

# Dans un rang serré, ramener les coudes vers les côtes. L'axe du bras
# se replie dans le plan de la jambe. La paume garde son orientation.
func _rapprocher(s: Skeleton3D,h: float) -> void:
	var dose:=smoothstep(.277,.389,h)*(1.-smoothstep(.701,.845,h))
	if dose<.001: return
	for j in 2:
		var main:=_mains[j]
		var signe:=-1. if j==0 else 1.
		var paume:=s.get_bone_global_pose(main)
		var vise:=paume.origin
		var sol:=1.-smoothstep(.072,.245,vise.y)
		vise.x=signe*lerpf(.169,.186,sol)
		vise.z-=.079*(1.-sol)
		_joindre(s,_bras[j],vise,signe,dose,lerpf(.087,.38,sol))
		paume.origin=s.get_bone_global_pose(main).origin
		s.set_bone_global_pose(main,paume)

# Entre le repos sur les talons et le sol, décrire un arc au-dessus
# de l'ourlet. Il faut dégager les phalanges avant de basculer le poignet.
func _franchir(s: Skeleton3D,talons: float) -> void:
	for j in 2:
		var main:=_mains[j]
		var signe:=-1. if j==0 else 1.
		var paume:=s.get_bone_global_pose(main)
		var genou:=s.get_bone_global_pose(_mollets[j]).origin
		var but:=paume.origin
		var vers:=smoothstep(-.168,-.043,but.z-genou.z)
		var passage:=vers*smoothstep(.84,.24,talons)
		if passage<=0: continue
		var y:=genou.y+.290
		if but.y>=y: continue
		but.y=lerpf(but.y,y,passage)
		_joindre(s,_bras[j],but,signe,1.,.144)
		paume.origin=s.get_bone_global_pose(main).origin
		s.set_bone_global_pose(main,paume)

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
		angle=lerp_angle(angle,-.29,sol)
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

func _joindre(s: Skeleton3D,bras: int,cible: Vector3,signe: float,dose: float,ouverture:=.44) -> void:
	# La manche suit le coude. Résoudre les deux segments sans étirer le bras.
	var epaule := s.get_bone_global_pose(bras).origin
	var axe := epaule.direction_to(cible)
	var haut := s.get_bone_rest(bras+1).origin.length()
	var bas := s.get_bone_rest(bras+3).origin.length()
	var ecart := clampf(epaule.distance_to(cible),absf(haut-bas)+.001,haut+bas-.001)
	# Écarter le coude au passage du bord de la cuisse, jusque sous le tablier.
	var coude_haut:=smoothstep(.221,.063,cible.y)
	var cote := Vector3(signe*(ouverture+.36*banc),lerpf(-.54,.18,coude_haut),1)
	var appui := (cote-axe*axe.dot(cote)).normalized()
	var projection := (haut*haut-bas*bas+ecart*ecart)/(2.0*ecart)
	var coude := epaule+axe*projection+appui*sqrt(maxf(0,haut*haut-projection*projection))
	for j in 2:
		var i := bras+j
		var os := s.get_bone_global_pose(i)
		var actuel := os.origin.direction_to(s.get_bone_global_pose(bras+1 if j==0 else bras+3).origin)
		var souhaite := os.origin.direction_to(coude if j==0 else cible)
		os.basis = Basis(Quaternion.IDENTITY.slerp(Quaternion(actuel,souhaite),dose))*os.basis
		s.set_bone_global_pose(i,os)

func _paumes(s: Skeleton3D, appui: float, talons := 0.0) -> void:
	for cote in 2:
		var main := _mains[cote]
		var signe := -1.0 if cote==0 else 1.0
		# La pose conserve le balancement et la prise des autres gestes du jeu.
		var bras := _bras[cote]
		if appui<.96 and talons==0:
			var q := s.get_bone_pose_rotation(bras)
			var r := q.get_euler()
			r.z=lerpf(r.z,signe*.071,.75*(1-appui))
			s.set_bone_pose_rotation(bras,Quaternion.from_euler(r))
		if appui>.01:
			var cible := s.get_bone_global_pose(_mollets[cote]).origin
			var pente := 0.
			# La couche extérieure est comprimée par la paume. Le poignet
			# entraîne l'avant-bras et la manche, puis les doigts épousent la pente.
			var h := hauteurs[cote]
			var hauteur := h.z if talons>0 else (h.x*banc+h.y*tailleur+h.w*accroupi)/maxf(.001,banc+tailleur+accroupi)
			cible+=Vector3(-signe*(.023+.041*tailleur),hauteur,.126-.048*accroupi-.026*tailleur-.028*talons)
			# Laisser le pan se déplier avant de poser le poids du bras.
			cible.y+=.105*(1.-smoothstep(.53,.97,appui))
			if sujet.pose==&"assis_siege":
				# Au départ, dégager la main du côté du pan avant de la rabattre.
				if is_instance_valid(relais):
					# Le siège animé porte la hanche plus en avant et présente
					# les deux genoux en biais. Décoller aussi l'avant-bras.
					cible.x+=signe*.401*(1.-smoothstep(.17,.48,appui))
					if not tunique:
						cible.x=lerpf(cible.x,signe*.148,smoothstep(.57,.96,appui))
						cible.z-=.054*smoothstep(.34,.91,appui)
						var monte_rotule:=smoothstep(.497,.523,s.get_bone_global_pose(_mollets[cote]).origin.y)
						var contact:=.033 if cote==0 else .029
						cible.y-=(contact+.013*monte_rotule)*smoothstep(.865,1.,appui)
				else:
					cible.x+=signe*.32*(1.-smoothstep(.06,.30,appui))
				var ecart:=s.get_bone_global_pose(1).origin.y-.555
				# À cadence réduite le bassin peut être déjà posé alors que le
				# genou est encore haut. Le tablier se lève moins que le pantalon.
				var leve:=maxf(0.,cible.y-hauteur-(.4882 if cote==0 else .4861))
				# Le guide de tunique suit la rotation de la cuisse jusque sur
				# le banc. L'ancien retrait ne concerne que les robes longues.
				if tunique:
					var prolongement:=smoothstep(.15,.16,h.z)
					var correction:=.10*smoothstep(.16,.17,h.z)-.038*prolongement
					# Le cuir est plus raide sur la cuisse qui se lève.
					if cavalier: correction+=.112 if cote==0 else .027
					cible.y+=leve*correction
					if cote==1 and is_instance_valid(relais): cible.y-=.0035*smoothstep(.058,.081,leve)
				else:
					cible.y-=(.931 if cote==0 else .961)*leve*(1.-smoothstep(.001,.008,absf(ecart)))
					cible.y+=clampf(ecart,-.05,0.)*1.36
					if is_instance_valid(relais):
						var rotule:=s.get_bone_global_pose(_mollets[cote]).origin.y
						cible.y-=(.014*smoothstep(.497,.516,rotule)+.016*smoothstep(.536,.576,rotule))*smoothstep(.88,.985,appui)
				var reste:=maxf(0.,ecart)
				var tablier:=smoothstep(.134,.145,h.x)
				pente=.057*smoothstep(.0,.055,reste)
				cible.y+=.004*smoothstep(.002,.026,reste)-.005*smoothstep(.036,.051,reste)
				cible.y+=minf(.23,reste*(1.01+.25*tablier))-.007*(1.-tablier)*smoothstep(.0,.048,reste)
				cible.z-=smoothstep(.0,.24,reste)*.087
				cible.y+=.030*smoothstep(.13,.25,reste)
			if tailleur>.01:
				# Avant que les jambes s'ouvrent, les paumes contournent les
				# deux genoux. Laisser de la place pour la longueur des doigts.
				var passage:=smoothstep(.15,.43,s.get_bone_global_pose(1).origin.y)
				cible.x=signe*lerpf(signe*cible.x,.285,passage)
				cible.z-=.062*passage
				cible.y+=.190*passage+.017*smoothstep(.133,.171,s.get_bone_global_pose(1).origin.y)*smoothstep(.285,.22,s.get_bone_global_pose(1).origin.y)
			if accroupi>.01:
				var passage:=1.-smoothstep(.62,.974,accroupi)
				cible.x=signe*lerpf(signe*cible.x,.314,passage)
				cible.y+=.034*passage
			_joindre(s,bras,cible,signe,appui)
			var paume := s.get_bone_global_pose(main)
			var vers := Vector3(-signe*.115,-.116-pente-.04*talons-.06*tailleur,-1).normalized()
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
		# Le pouce s'écarte vers l'intérieur au lieu de passer sous les doigts.
		var pouce := Quaternion(_direction[cote*5],Vector3(signe*.04,-.88,-.475).normalized())
		s.set_bone_pose_rotation(main+1,Quaternion(Vector3.RIGHT,-.39).slerp(pouce,appui))
		s.set_bone_pose_rotation(main+2,Quaternion(Vector3.RIGHT,-.19*(1.-appui)))
