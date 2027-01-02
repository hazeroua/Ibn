extends RefCounted
## La réserve partage les mêmes pistes natives. Seules les jambes de la
## marche viennent du cycle de déplacement avec ses marqueurs de contact.
const Limites := preload("res://corps/naturel/limites.gd")
const Prises := Limites.PRISES
const REPOS := [&"appui_g",&"appui_d",&"non_g",&"non_d"]
const ETATS := REPOS+[&"bas",&"dialogue_assis"]
static var carrures := ConfigFile.new()
static var arbres: Dictionary[AnimationNodeBlendTree,AnimationNodeBlendTree]={}
static var films: Dictionary[String,Animation]={}

static func _arbre(source: AnimationNodeBlendTree) -> AnimationNodeBlendTree:
	if arbres.has(source): return arbres[source]
	var t := source.duplicate(true) as AnimationNodeBlendTree
	var x := t.get_node(&"etat") as AnimationNodeTransition
	assert(x!=source.get_node(&"etat"))
	var debut := x.input_count
	x.input_count=debut+ETATS.size()+1
	x.xfade_time=.32
	for i in ETATS.size():
		var n: StringName=ETATS[i]
		var clip := AnimationNodeAnimation.new()
		clip.animation=StringName("corps/"+String(n))
		var lecture := StringName("clip_"+String(n))
		t.add_node(lecture,clip)
		t.add_node(n,AnimationNodeTimeSeek.new())
		t.connect_node(n,0,lecture)
		x.set_input_name(debut+i,n)
		x.set_input_reset(debut+i,true)
		t.connect_node(&"etat",debut+i,n)
	# Deux prises existantes. Seul le porteur règle la durée du fondu.
	var halte:=AnimationNodeBlend2.new()
	var debout:=AnimationNodeAnimation.new()
	debout.animation=&"corps/attendre"
	var bas:=AnimationNodeAnimation.new()
	bas.animation=&"corps/bas"
	t.add_node(&"halte",halte)
	t.add_node(&"halte_debout",debout)
	t.add_node(&"halte_bas",bas)
	t.add_node(&"halte_prise",AnimationNodeTimeSeek.new())
	t.connect_node(&"halte_prise",0,&"halte_bas")
	t.connect_node(&"halte",0,&"halte_debout")
	t.connect_node(&"halte",1,&"halte_prise")
	x.set_input_name(x.input_count-1,&"halte")
	t.connect_node(&"etat",x.input_count-1,&"halte")
	arbres[source]=t
	return t

static func installer(c: CorpsAnime) -> void:
	var arbre := c.get_node(^"Arbre") as AnimationTree
	arbre.tree_root=_arbre(arbre.tree_root)
	var lecteur := c.get_node(^"Gestes") as AnimationPlayer
	var source := lecteur.get_animation_library(&"corps")
	var profil: StringName=c.get_meta(&"personne")
	var numero := int(c.get_meta(&"identite"))
	var suffixe := "_M" if numero%2 else ""
	var marche := "marche_25" if c.get_meta(&"femme") else "Walk_Loop"
	if profil in [&"ancien",&"lettre"]: marche="marche_75"
	if profil==&"marchand": marche="marche_50"
	var collection := AnimationLibrary.new()
	var coupe := str(c.get_meta(&"couture",""))+("+" if c.get_meta(&"dessus","")!="" else "")
	if not coupe.is_empty() and carrures.get_sections().is_empty(): carrures.load("res://corps/naturel/carrures.cfg")
	for i in REPOS.size():
		var nom := "Idle_Loop" if i<2 else "Idle_No_Loop"
		if profil==&"porteur": nom+="_fort"
		if i%2: nom+="_M"
		collection.add_animation(REPOS[i],_attendre(nom,coupe))
	var libre := collection.get_animation(REPOS[numero%4])
	for nom in source.get_animation_list():
		var a: Animation
		match nom:
			&"repos",&"attendre",&"monter",&"tomber": a=libre
			&"vendre": a=libre
			&"parler": a=Prises.get_animation("Idle_Talking_Loop"+suffixe)
			&"ecouter": a=collection.get_animation(REPOS[2+numero%2])
			&"assis_siege": a=Prises.get_animation("Sitting_Idle_Loop"+suffixe)
			&"en_selle",&"en_selle_galop": a=source.get_animation(nom)
			_:
				var pas := nom in [&"marche_lente",&"marche",&"marche_vive",&"marche_vieux"]
				var cle := str(source.resource_path,"/",nom,"/",marche+suffixe if pas else "")
				if not films.has(cle):
					a=source.get_animation(nom).duplicate() as Animation
					if pas:
						_marcher(a,Prises.get_animation(marche+suffixe),numero%2!=0)
					else:
						if nom==&"marteler": _frappe(a)
						Limites.borner(a)
					films[cle]=a
				a=films[cle]
		collection.add_animation(nom,a)
	collection.add_animation(&"bas",Prises.get_animation("Crouch_Idle_Loop"+suffixe))
	collection.add_animation(&"dialogue_assis",Prises.get_animation("Sitting_Talking_Loop"+suffixe))
	lecteur.remove_animation_library(&"corps")
	lecteur.add_animation_library(&"corps",collection)

static func _marcher(a: Animation,source: Animation,miroir: bool) -> void:
	# La gauche d'une prise inversée part au deuxième demi-pas.
	# Échantillons en phase avec le talon gauche du déplacement local.
	for i in source.get_track_count():
		var voie := source.track_get_path(i)
		var os := String(voie.get_subname(0))
		if os.right(1) not in ["G","D"] or os.left(-1) in ["cuisse","tibia","pied","orteils"]: continue
		var ancien := a.find_track(voie,Animation.TYPE_ROTATION_3D)
		if ancien>=0: a.remove_track(ancien)
		var j := a.add_track(Animation.TYPE_ROTATION_3D)
		a.track_set_path(j,voie)
		for k in 31:
			var u := float(k)/30.
			var t := fposmod(u+(.5 if miroir else 0.),1.)*source.length
			a.rotation_track_insert_key(j,u*a.length,source.rotation_track_interpolate(i,t))

static func _voie(a: Animation, nom: String) -> int:
	var chemin := NodePath("Squelette:"+nom)
	var voie := a.find_track(chemin,Animation.TYPE_ROTATION_3D)
	if voie<0:
		voie = a.add_track(Animation.TYPE_ROTATION_3D)
		a.track_set_path(voie,chemin)
	else:
		for k in range(a.track_get_key_count(voie)-1,-1,-1):
			a.track_remove_key(voie,k)
	return voie

# Conserver la frappe locale et son rebond.
static func _frappe(a: Animation) -> void:
	var bras := _voie(a,"brasD")
	var avant := _voie(a,"avantBrasD")
	var poignet := _voie(a,"mainD")
	var radius := _voie(a,"radiusD")
	for k in 57:
		var t := k/56.0
		var h := smoothstep(0,.62,t)*(1-smoothstep(.62,.76,t))
		h += .10*sin(PI*clampf((t-.76)/.16,0,1))
		a.rotation_track_insert_key(bras,a.length*t,Quaternion.from_euler(Vector3(.245+.36*h,.18,.18)))
		a.rotation_track_insert_key(avant,a.length*t,Quaternion(Vector3.RIGHT,1.02+.78*h))
		a.rotation_track_insert_key(poignet,a.length*t,Quaternion.from_euler(Vector3(.19+.23*h,-.18,.04)))
		a.rotation_track_insert_key(radius,a.length*t,Quaternion(Vector3.UP,-.108))

static func _attendre(nom: String,coupe: String) -> Animation:
	var prise := Prises.get_animation(nom)
	if not carrures.has_section_key(coupe,nom): return prise
	var cle := coupe+"/"+nom
	if films.has(cle): return films[cle]
	var a := prise.duplicate() as Animation
	var angles: PackedVector2Array=carrures.get_value(coupe,nom)
	for i in 2:
		var cote := "D" if i else "G"
		var j := a.find_track(NodePath("Squelette:bras"+cote),Animation.TYPE_ROTATION_3D)
		var d := a.find_track(NodePath("Squelette:deltoide"+cote),Animation.TYPE_ROTATION_3D)
		for k in a.track_get_key_count(j):
			var t := a.track_get_key_time(j,k)/a.length*(angles.size()-1)
			var n := mini(floori(t),angles.size()-2)
			var ouverture := clampf(angles[n].lerp(angles[n+1],t-n)[i]-(.088 if coupe=="mere" else .046),-.135,-.093 if coupe=="mere" else -.008)
			var q: Quaternion=a.track_get_key_value(j,k)
			q=Quaternion(Vector3.RIGHT,(-.041 if coupe=="mere" else -.057))*Quaternion(Vector3.BACK,ouverture if i else -ouverture)*q
			a.track_set_key_value(j,k,q)
			a.track_set_key_value(d,k,Quaternion.IDENTITY.slerp(q,.5))
	films[cle]=a
	return a
