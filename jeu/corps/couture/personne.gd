extends RefCounted
## Le catalogue de Corps fournit les personnes et leurs gestes. La coupe et
## la teinture restent stables pour une même identité, même au retour en ville.
const Plis := preload("res://corps/couture/pans.gd")
const Regie := preload("res://corps/couture/foule.gd")
const Foulee := preload("res://foule/gestes/donnees/foulee.gd")
const DOSSIER := "res://corps/couture/"

const SECONDE := {"marchand":"marchand_ville","porteur":"porteur_marche","porteuse":"porteuse_simple",
		"paysan":"paysan_berger","apprenti":"apprenti_atelier"}
const BAINS := ["a54938","c69751","864537","466575","6e7651","cdb78d","6e3f47",
		"c9baa1","3a595b","865331","b88965","5a7081","94713f","8e9176","d3c4a4"]
const CAPES := ["65392c","79433a","3a5368","544441","50593c","643540","9a744e","3f4651"]
const VOILES := ["d3bc94","d7cab0","c6aa84","bda381","ddd1ba"]
static var _collection: Dictionary[String,ArrayMesh] = {}
static var _origines: Array[Resource] = []
static var _liens: Dictionary[Skin,Skin] = {}

## Retenir les ressources dès la création du héros. La réserve ne lit alors
## aucun nouveau fichier de maille ou d'animation au passage d'un habitant.
static func precharger() -> void:
	if not _collection.is_empty():
		return
	Corps.precharger()
	var noms := ["heros"]
	for g in Corps._gens:
		var nom := str(g.nom)
		noms.append(nom)
		if SECONDE.has(nom):
			noms.append(SECONDE[nom])
		if g.maintien!="droit":
			_origines.append(load(Corps.DOSSIER+"gestes_%s.res"%g.maintien))
		for t: Dictionary in g.tenues:
			var chemin := Corps.DOSSIER+"three_%s_%s_0.res"%[nom,t.nom]
			_origines.append(load(chemin))
	_origines.append(load(Corps.DOSSIER+"peau_os.res"))
	var fils := (load(Corps.DOSSIER+"tissages.res") as Planches).couches()
	for nom: String in noms:
		var chemin := DOSSIER+nom+".res"
		if not ResourceLoader.exists(chemin):
			continue
		var peau := load(chemin) as ArrayMesh
		_collection[nom]=peau
		var mat := (peau.get_meta(&"niveaux")[0] as ArrayMesh).surface_get_material(0) as ShaderMaterial
		mat.set_shader_parameter(&"armures",fils)
		_valeur(peau.get_meta(&"niveaux")[0])
	# La première utilisation d'un maintien reconstruit sa bibliothèque de
	# marche. L'effectuer pendant le chargement, avant l'arrivée des passants.
	var ouverts := {}
	for g in Corps._gens:
		for t: Dictionary in g.tenues:
			var cle := str(g.maintien)+str(t.cape)
			if ouverts.has(cle):
				continue
			ouverts[cle]=true
			var exemple := Corps.passant(0,{"profil":g.nom,"tenue":t.nom,"variante":0}) as CorpsAnime
			Foulee.installer(exemple)
			exemple.free()

static func _coupe(nom: String,graine: int,options: Dictionary) -> String:
	if not SECONDE.has(nom) or not _collection.has(SECONDE[nom]):
		return nom
	var demande := str(options.get("tenue",""))
	if demande!="":
		if nom=="marchand":
			return nom if demande=="burnous" else "marchand_ville"
		if nom=="paysan":
			return "paysan_berger" if demande=="burnous" else nom
		if nom=="porteuse":
			return nom if demande=="haik" else "porteuse_simple"
		if nom=="porteur":
			return "porteur_marche" if demande=="tablier" else nom
		return nom if demande=="ceinte" else "apprenti_atelier"
	return SECONDE[nom] if hash(Vector2i(graine,3253))%2==0 else nom

static func passant(graine: int,options: Dictionary={}) -> CorpsAnime:
	precharger()
	if str(options.get("metier",""))=="berger":
		options=options.merged({"profil":"paysan","tenue":"burnous"},true)
	# La maille initiale ne sert qu'aux pivots de bras des quatre portraits.
	var c := Corps.passant(graine,options.merged({"variante":0},true)) as CorpsAnime
	var cle := _coupe(str(c.get_meta(&"personne")),graine,options)
	var peau := _collection[cle]
	var variante := posmod(int(options.get("variante",hash(Vector2i(79,graine)))),4)
	c.set_meta(&"variante_imposee",options.has("variante"))
	if not options.has("tenue"):
		c.set_meta(&"tenue",StringName(peau.get_meta(&"tenue")))
	# L'animation du bras tient compte de la vraie cape, y compris si
	# la graine avait désigné une robe droite dans le catalogue initial.
	for g in Corps._gens:
		if g.nom==c.get_meta(&"personne"):
			for t: Dictionary in g.tenues:
				if t.nom==peau.get_meta(&"tenue"):
					c.traine=t.cape
					break
			break
	c.set_meta(&"couture",cle)
	c.set_meta(&"portrait_cousu",variante)
	if variante>0:
		peau=peau.get_meta(&"variantes")[variante-1]
	_preparer(c,peau,0)
	return c

static func heros() -> CorpsAnime:
	precharger()
	var c := (load("res://corps/corps_heros.tscn") as PackedScene).instantiate() as CorpsAnime
	c.ready.connect(equiper_heros.bind(c),CONNECT_ONE_SHOT)
	return c

static func equiper_heros(c: CorpsAnime) -> void:
	if c.squelette.has_node(^"Pans"):
		return
	# CorpsAnime a préparé les regards, les gestes et le squelette du cavalier.
	# Se désinscrire du remplacement automatique de son ancienne maille.
	if c._distances:
		for f in c._distances.figures.duplicate():
			if f.corps==c:
				c._distances._oublier(f)
		c._distances=null
	precharger()
	var peau := _collection["heros"]
	c._fin=true
	c._source_proche=peau
	c._drape.maille.mesh=peau
	_habiller(c,peau,0)

## PriereFoule déplace les deux mailles sur un autre orant, avant
## l'entrée de l'invité dans l'arbre. Le portrait est déplacé le premier.
## À l'arrivée de l'habit il désigne donc déjà le squelette du meneur.
static func _raccorder(invite: CorpsAnime,source: MeshInstance3D,habit: MeshInstance3D) -> void:
	if habit.get_parent() is Skeleton3D:
		return
	var os := source.get_node_or_null(source.skeleton) as Skeleton3D
	if not os or not os.has_node(^"Pans"):
		push_error("Squelette du meneur de prière absent")
		return
	var plis := os.get_node(^"Pans") as Plis
	source.skin=plis.sujet._drape.maille.skin
	habit.skin=plis.habit.skin
	habit.mesh=source.mesh.get_meta(&"niveaux")[0]
	_teindre(habit,invite,source.mesh)
	habit.material_override=null
	habit.visible=true
	plis.partager(source,habit,invite.get_meta(&"couture"))
	_regie(habit).inviter(source,habit)

static func creer(nom: String, graine := 42, detail := 0) -> CorpsAnime:
	if nom=="heros":
		return heros()
	precharger()
	var peau := _collection[nom]
	var c := Corps.passant(graine,{"profil":nom.get_slice("_",0),"tenue":peau.get_meta(&"tenue"),"variante":0}) as CorpsAnime
	c.set_meta(&"couture",nom)
	_preparer(c,peau,detail)
	c._manuel=true
	return c

static func _preparer(c: CorpsAnime,peau: ArrayMesh,detail: int) -> void:
	var chair := c.get_node(^"Squelette/Chair") as MeshInstance3D
	chair.mesh = peau
	var habit := c.get_node(^"Squelette/Habit") as MeshInstance3D
	habit.ready.connect(_raccorder.bind(c,chair,habit),CONNECT_ONE_SHOT)
	c._manuel = true
	c._fin = true
	c._source_proche = peau
	c.ready.connect(_habiller.bind(c,peau,detail),CONNECT_ONE_SHOT)

static func _habiller(c: CorpsAnime, peau: ArrayMesh, detail: int) -> void:
	var s := c.squelette
	var chair := s.get_node(^"Chair") as MeshInstance3D
	var habit := s.get_node(^"Habit") as MeshInstance3D
	# Reprendre la cible du regard du niveau fin. Le choix du détail de
	# cette collection est indépendant des sondes de pied et de la pose.
	if c.sobre:
		c._attention.position=c._oeil.position
		c._tete.primary_limit_angle=deg_to_rad(35.0)
		c._tete.primary_damp_threshold=.97
		c._tete.target_node=c._tete.get_path_to(c._attention)
		for oeil in c._yeux:
			oeil.duration=.035
	var plis := Plis.new()
	plis.name = "Pans"
	var liens := _liens.get(chair.skin) as Skin
	var neuf := liens==null
	if neuf:
		liens=chair.skin.duplicate() as Skin
		_liens[chair.skin]=liens
	# Quatre panneaux, avec chacun un guide de genou et un d'ourlet.
	for i in 8:
		var j := s.add_bone("pan_%d"%i)
		s.set_bone_parent(j,s.find_bone("bassin"))
		var p := Vector3(-.109 if i%4<2 else .109,.49 if i%2==0 else .128,-.154 if i<4 else .159)
		var t := Transform3D(Basis.IDENTITY,p)
		s.set_bone_rest(j,s.get_bone_global_rest(1).affine_inverse()*t)
		s.reset_bone_pose(j)
		if neuf:
			liens.add_bind(j,t.affine_inverse())
	habit.material_override = null
	chair.skin = liens
	habit.skin = liens
	habit.visible = true
	plis.installer(c,habit,peau,detail)
	_teindre(habit,c,peau)
	s.add_child(plis)
	_suivre(plis)
	c.tree_entered.connect(_suivre.bind(plis))

static func _suivre(plis: Plis) -> void:
	_regie(plis.sujet).suivre(plis.sujet,plis)

static func _regie(noeud: Node) -> Regie:
	var vue := noeud.get_viewport()
	if not vue.has_meta(&"couture_foule"):
		var regie := Regie.new()
		vue.set_meta(&"couture_foule",regie)
		vue.add_child.call_deferred(regie)
	return vue.get_meta(&"couture_foule") as Regie

static func _teindre(habit: MeshInstance3D,c: CorpsAnime,peau: ArrayMesh) -> void:
	if not c.has_meta(&"portrait_cousu"):
		return
	var i := int(c.get_meta(&"identite"))
	var rng := RandomNumberGenerator.new()
	rng.seed=hash(Vector2i(i,3967))
	var ton := Color(BAINS[rng.randi_range(0,BAINS.size()-1)]).srgb_to_linear()
	teindre(habit,ton*rng.randf_range(.83,1.08))
	var port := str(peau.get_meta(&"port"))
	if port in ["simple","cuir","tablier"]:
		return
	var gamme: Array=CAPES
	if port in ["voile","haik"]:
		gamme=VOILES
	elif port=="foulard":
		gamme=BAINS
	var autre := Color(gamme[rng.randi_range(0,gamme.size()-1)]).srgb_to_linear()
	teindre_dessus(habit,ton if port=="capuchon" else autre)

## La luminance de référence est mesurée une fois sur le devant.
## Les coutures, l'usure et la poussière gardent leurs valeurs relatives.
static func _valeur(tissu: ArrayMesh) -> void:
	if not tissu.has_meta(&"valeur_bain"):
		var a := tissu.surface_get_arrays(0)
		var tons: PackedColorArray = a[Mesh.ARRAY_COLOR]
		var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
		var dessus := 0.0
		var compte := 0
		var somme := 0.0
		var n := 0
		for j in uv.size():
			if uv[j].x>.04 and uv[j].x<.231 and uv[j].y>.051 and uv[j].y<.38:
				n+=1
				somme+=tons[j].get_luminance()
			elif uv[j].x>.566 and uv[j].y<.741:
				compte+=1
				dessus+=tons[j].get_luminance()
		tissu.set_meta(&"valeur_dessus",compte/maxf(dessus,.01))
		tissu.set_meta(&"valeur_bain",n/maxf(somme,.01))

static func teindre(habit: MeshInstance3D,teinte: Color) -> void:
	var tissu := habit.mesh as ArrayMesh
	_valeur(tissu)
	var bain := Vector4(teinte.r,teinte.g,teinte.b,float(tissu.get_meta(&"valeur_bain")))
	habit.set_meta(&"bain_cousu",bain)
	habit.set_instance_shader_parameter(&"bain_cousu",bain)

static func teindre_dessus(habit: MeshInstance3D,teinte: Color) -> void:
	var tissu := habit.mesh as ArrayMesh
	_valeur(tissu)
	var bain := Vector4(teinte.r,teinte.g,teinte.b,float(tissu.get_meta(&"valeur_dessus")))
	habit.set_meta(&"bain_dessus",bain)
	habit.set_instance_shader_parameter(&"bain_dessus",bain)
