extends SkeletonModifier3D
## Le même chemin pour un passant autonome et un meneur de rang.
## Le clip est déjà fondu dans l'arbre. Aucune cible de bras ici.
const Coupe := preload("res://corps/naturel/coupe.gd")
const Plis := preload("res://corps/couture/pans.gd")
var salut := preload("res://corps/naturel/salut.gd").new()
var c: CorpsAnime
var pans: Plis
var bas := false
var plie := 0.
var _precedent := &""
static var cuir: Dictionary[Material,Material]={}

func installer(corps: CorpsAnime) -> void:
	c=corps
	var s := c.squelette
	pans=s.get_node(^"Pans")
	Coupe.preparer(s,true)
	c.arbre.mixer_applied.connect(_lecture)
	c._paumes.active=false
	s.add_child(self)
	s.move_child(self,pans.get_index())
	assert(pans.relais==self)
	pans.contacts.lecteur.manteau=c.get_meta(&"dessus","")!=""
	pans.contacts.lecteur.mesurer(c)

func _lecture() -> void:
	c._paumes.active=false
	c._drape.bras=false
	c._souplesse.bras=false
	if c._marche<.001 and c.equilibre._impact<=0 and c.equilibre._epaule==0 and c.equilibre._reprise<=0:
		c._souplesse.active=false
		c._pieds.poids=Vector3.ZERO
		c._pieds.roulis=0.
	if c.pose in [&"assis",&"priere",&"assis_siege"]:
		var s := c.squelette
		var h := s.get_bone_global_pose(1).origin.y
		c._paumes._caler(s,h)
		if c.pose==&"assis" and h<.22:
			var dose := 1.-smoothstep(.15,.22,h)
			var b := s.get_bone_global_pose(1).origin.y
			for i in 2: c._paumes._ouvrir(s,i,b+.065+(.005 if i else -.005),dose)
	salut.appliquer(c,pans.niveau)
	bas=c.get_meta(&"accroupi",false) and c.pose!=&"priere"
	var p := pans.passant
	if p and p.geste._charge==&"seau" and p.lien.tache and p.lien.tache.seuil and not p.assis and not c.rang and p.etat!=PassantFoule.Etat.MARCHE:
		var sec: float=p.lien.tache.seconde
		bas=bas or (sec>2.42 and sec<3.36) or (sec>16.53 and sec<17.52)
	var etat := &"bas" if bas else c._etat
	if c.pose==&"assis_siege" and pans.passant:
		var g := pans.passant.geste
		if g.importance>0 and not g._accessoire and g.nom in [&"parler",&"rire",&"offre",&"montre",&"bonjour",&"compte",&"refuse"]:
			etat=&"dialogue_assis"
	if etat!=_precedent or (bas and c.arbre.get("parameters/etat/current_state")!=&"bas"):
		if etat in [&"bas",&"dialogue_assis"] or _precedent in [&"bas",&"dialogue_assis"]: c.arbre.set(c.P_ETAT,etat)
		_precedent=etat
	if bas or (plie>.001 and c.pose not in [&"assis",&"priere",&"assis_siege"]):
		# La trajectoire du talon décrit un arc pendant le fondu.
		var s := c.squelette
		var sol := INF
		for i: int in [30,54]:
			var t := s.get_bone_global_pose(i)
			sol=minf(sol,minf((t*PiedsAuSol.TALON).y,(t*PiedsAuSol.PLANTE).y))
		s.set_bone_pose_position(1,s.get_bone_pose_position(1)-Vector3.UP*sol)
		c._pieds.active=false
		c._jambes.active=false
		c._redresser.active=false

var appui := Vector2i(-1,-1)
var milieu := [Vector3.ZERO,Vector3.ZERO]

func _tenir() -> void:
	var f := c._pieds
	var s := c.squelette
	var monde := s.global_transform
	var repris := false
	for i in 2:
		if not f._pose[i]:
			appui[i]=-1
			continue
		var pied := monde*s.get_bone_global_pose(f._pieds[i])
		var talon := pied*PiedsAuSol.TALON
		var avant := pied*PiedsAuSol.PLANTE
		var pivot := int(talon.y>=avant.y)
		var point := talon if pivot==0 else avant
		# Au changement de cap ou à l'impact, les deux extrémités de
		# la semelle sont presque à égalité. Conserver celle qui porte
		# réellement après l'IK, jusqu'à la levée du talon ou de l'avant.
		if appui[i]==pivot:
			var ecart := (Vector3(milieu[i])-point)*Vector3(1,0,1)
			if ecart.length_squared()<.0625 and ecart.length_squared()>.000004:
				f._buts[i]+=monde.basis.inverse()*ecart
				f._ancre[i]+=ecart
				f._derniere[i]+=ecart
				repris=true
				continue
		milieu[i]=point
		appui[i]=pivot
	if repris: f.affermir(s)

func _process_modification_with_delta(delta: float) -> void:
	# La consigne de Pans est relue à chaque mixer_applied. Juste
	# avant le vêtement, garder ses guides et ses capsules, sans
	# appeler la seconde résolution des bras (même assis ou en prière).
	pans.plan_impose=true
	if salut.poids>0.: pans._plan_scene=true
	if c._niveau==0 and c._pieds.active and c._pied>=.999:
		c._pieds.affermir(c.squelette)
		_tenir()
	else: appui=Vector2i(-1,-1)
	plie=move_toward(plie,float(bas),delta/.32)
	if pans.niveau==0: _cuir()

static var nuanceur: Shader

func _cuir() -> void:
	var mat := pans.habit.material_override as ShaderMaterial
	if not mat: return
	if not cuir.has(mat):
		var propre := mat.duplicate(false) as ShaderMaterial
		if not nuanceur:
			nuanceur=Shader.new()
			nuanceur.code=mat.shader.code.replace("VERTEX=cou_habiller(VERTEX,UV2,UV,COLOR.a);","VERTEX=cou_habiller(VERTEX,UV2,UV,COLOR.a);\n VERTEX=nat_flanc(VERTEX,UV);").replace("UV.x == 0.0","UV.x <= 0.0").replace("vec3 laine_couleur = COLOR.rgb;","""vec3 laine_couleur = COLOR.rgb;
	if (UV.x < -.98 && UV.y >= 1.99 && distance_couture < 6. && sans_souliers < .5) {
		laine_couleur = nat_cuir(UV,laine_couleur);
	}""")
		propre.shader=nuanceur
		cuir[mat]=propre
		cuir[propre]=propre
	if cuir[mat]!=mat: pans.habit.material_override=cuir[mat]