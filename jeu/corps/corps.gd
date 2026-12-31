class_name Corps
extends RefCounted
## La fabrique des passants. COMMENT L'APPELER :
##
##   var c := Corps.passant(graine)                                   # n'importe qui
##   var c := Corps.passant(12, {"metier": &"pain", "age": &"adulte"})  # un boulanger
##   mon_personnage.add_child(c)                                      # origine aux pieds, avant vers -Z
##
##   À chaque pas de physique :  c.animer(vitesse_locale, au_sol, delta)     vitesse_locale.z < 0 : il avance
##   Quand ça change :           c.poser(&"debout" | &"assis" | &"assis_siege" | &"priere" | &"travail" | &"vendre"
##                                       | &"parler" | &"ecouter" | &"attendre" | &"balayer" | &"petrir" | &"marteler")
##   Prier ensemble :            c.prier(secondes_depuis_le_debut)     une même horloge pour tous : ils s'inclinent au même instant
##                               c.regarder(point_du_monde)   puis   c.ne_plus_regarder()
##
## La même graine et les mêmes options donnent toujours la même personne. DES GRAINES QUI SE SUIVENT donnent des visages
## différents : numérotez vos passants 0, 1, 2... dans l'ordre des places, et deux voisins ne se ressemblent pas.
##
## Options, toutes facultatives (une demande impossible est assouplie, jamais refusée) :
##   femme  : bool
##   age    : &"enfant", &"jeune", &"adulte", &"vieux", ou un nombre d'années
##   metier : un nom de `Marker3D` `etal` (&"epices", &"pain", &"cuir", &"cuivres"...), ou &"forgeron", &"boulanger",
##            &"porteur", &"paysan", &"lettre", &"balayeur" ; il choisit le tablier et le geste de poser(&"travail")
##   tenue  : &"ceinte", &"ample", &"burnous", &"tablier" (hommes) ; &"haik", &"foulard", &"robe" (femmes)
##
## Le corps n'a pas de collision : c'est à la foule de la donner (couche 4). Il s'allège seul loin de la caméra.
## `Corps.precharger()` charge toutes les personnes d'avance (à faire dans `_ready`, pas en jeu).

const DOSSIER := "res://corps/donnees/"
const TABLIERS: Array[StringName] = [&"pain", &"boulanger", &"cuir", &"babouches", &"cuivre", &"cuivres", &"forgeron", &"poterie", &"poteries", &"lanternes", &"tablier"]
const GESTES: Dictionary[StringName, StringName] = {
	&"forgeron": &"marteler", &"cuivre": &"marteler", &"cuivres": &"marteler", &"lanternes": &"marteler", &"cuir": &"marteler", &"babouches": &"marteler",
	&"pain": &"petrir", &"boulanger": &"petrir", &"poterie": &"petrir", &"poteries": &"petrir", &"balayeur": &"balayer",
}
## Métiers tenus par une personne précise, quand elle convient aux autres demandes.
const QUI: Dictionary[StringName, Array] = {
	&"forgeron": [&"forgeron"], &"cuivres": [&"forgeron", &"apprenti"], &"cuivre": [&"forgeron", &"apprenti"], &"pain": [&"boulanger", &"apprenti"], &"boulanger": [&"boulanger"],
	&"porteur": [&"porteur"], &"paysan": [&"paysan"], &"lettre": [&"lettre", &"ancien"],
}
# Teintures d'époque, avivées : garance, indigo, safran, henné, noyer, olive, laine écrue
const ROBES: Array[Color] = [Color("e9dfc8"), Color("d9b36a"), Color("b5482f"), Color("3f6f9c"), Color("7f8f4a"), Color("a8683a"), Color("c9c0ad"), Color("d98a3a"), Color("6d4a35"), Color("8fb0b8"), Color("efe9da"), Color("93403f")]
const ROBES_FEMMES: Array[Color] = [Color("b8324a"), Color("e0a02f"), Color("2f7f86"), Color("7a3f78"), Color("d9693b"), Color("3a5fa0"), Color("5f8a4c"), Color("e6c9a0")]
const MANTEAUX: Array[Color] = [Color("ece2cc"), Color("6b4630"), Color("2b4a78"), Color("8c3b2c"), Color("4a4a42"), Color("c49a5c")]
const COIFFES: Array[Color] = [Color("f0e8d6"), Color("e8c468"), Color("c2553a"), Color("dcd4c2"), Color("5b7f98"), Color("8a9a58")]
const CALOTTES: Array[Color] = [Color("a52f2a"), Color("7a2b2a"), Color("ece3cf"), Color("3a4a5c")]
const VOILES: Array[Color] = [Color("f3ecdd"), Color("eadfc6"), Color("f0e6da"), Color("dcd3c4")]
const FOULARDS: Array[Color] = [Color("e8b24a"), Color("c23f4d"), Color("3b8a8c"), Color("f0e4cc"), Color("8a4a86"), Color("d97a3c")]
const CEINTURES: Array[Color] = [Color("a93a26"), Color("d6a23c"), Color("2f5d86"), Color("5a3a28"), Color("4f7a4c")]
const CUIRS: Array[Color] = [Color("9a6232"), Color("7a4526"), Color("c49a3c"), Color("5a3a26")]
const PEAUX: Array[Color] = [Color("c99b75"), Color("bb8a63"), Color("ab7850"), Color("9a6a45"), Color("d2a884")]
const PEAUX_NOIRES: Array[Color] = [Color("6b442c"), Color("573624"), Color("7d5236")]
const IRIS: Array[Color] = [Color("4a2a14"), Color("3a2010"), Color("6b4420"), Color("6a6a3a")]
const PAS := 5

static var _gens: Array[Dictionary] = []
static var _scene: PackedScene
static var _peaux: Dictionary[StringName, Skin] = {}


static func _ouvrir() -> void:
	if _gens.is_empty():
		_gens = (load(DOSSIER + "gens.res") as CatalogueGensCorps).gens
		_scene = load("res://corps/corps_passant.tscn")


static func precharger() -> void:
	_ouvrir()
	for g in _gens:
		_maille("%s_chair" % g["nom"])
		for t: Dictionary in g["tenues"]:
			_maille("%s_%s" % [g["nom"], t["nom"]])


static func passant(graine: int, options: Dictionary = {}) -> Node3D:
	_ouvrir()
	var r := RandomNumberGenerator.new()
	r.seed = hash(Vector2i(graine, 7919))
	var metier := StringName(str(options.get("metier", "")))
	var voulue := StringName(str(options.get("tenue", "")))
	if voulue == &"" and TABLIERS.has(metier):
		voulue = &"tablier"
	var choix := _choisir(options, metier, voulue)
	var g := choix[posmod(graine * PAS, choix.size()) if choix.size() % PAS else posmod(graine, choix.size())]
	var tenues: Array = g["tenues"]
	var t: Dictionary = tenues[r.randi() % tenues.size()]
	for x: Dictionary in tenues:
		if x["nom"] == voulue:
			t = x
	var c := _scene.instantiate() as CorpsAnime
	c.name = "Corps_%s" % g["nom"]
	c.echelle = float(g["taille"]) / 1.77 * r.randf_range(0.965, 1.035)
	c.sobre = true
	c.traine = t["cape"]
	c.phase = r.randf() * 4.0
	c.travail = GESTES.get(metier, &"vendre") if metier != &"" else &"marteler"
	c.set_meta(&"personne", g["nom"])
	c.set_meta(&"tenue", t["nom"])
	_habiller(c, g, t, r)
	return c


## Du plus exact au plus large : on lâche d'abord la tenue, puis le métier, puis l'âge.
static func _choisir(o: Dictionary, metier: StringName, tenue: StringName) -> Array[Dictionary]:
	for large in 4:
		var l: Array[Dictionary] = []
		for g in _gens:
			if o.has("femme") and bool(o["femme"]) != g["femme"]:
				continue
			if large < 3 and o.has("age") and not _a_l_age(g["ans"], o["age"]):
				continue
			if not o.has("age") and metier != &"" and int(g["ans"]) < 14:
				continue
			if large < 2 and QUI.has(metier) and not QUI[metier].has(g["nom"]):
				continue
			if large < 1 and tenue != &"" and not (g["tenues"] as Array).any(func(t: Dictionary) -> bool: return t["nom"] == tenue):
				continue
			l.append(g)
		if not l.is_empty():
			return l
	return _gens


static func _a_l_age(ans: int, voulu: Variant) -> bool:
	if voulu is int or voulu is float:
		return absf(float(voulu) - ans) <= 9.0
	match StringName(str(voulu)):
		&"enfant":
			return ans < 14
		&"jeune":
			return ans >= 14 and ans < 31
		&"vieux":
			return ans >= 55
	return ans >= 24 and ans < 60


static func _maille(nom: String) -> ArrayMesh:
	return load(DOSSIER + "gens/" + nom + ".res") as ArrayMesh


## Les réglages d'un exemplaire partent tels quels à la carte graphique : on donne donc la couleur en lumière linéaire.
static func _vif(l: Array[Color], r: RandomNumberGenerator, ecart: float = 0.05) -> Vector3:
	var c := l[r.randi() % l.size()]
	c = Color.from_hsv(fposmod(c.h + r.randf_range(-0.012, 0.012), 1.0), clampf(c.s * r.randf_range(0.9, 1.12), 0.0, 1.0), clampf(c.v + r.randf_range(-ecart, ecart), 0.0, 1.0)).srgb_to_linear()
	return Vector3(c.r, c.g, c.b)


## Écarte les bras selon les épaules et le ventre : décalage de l'épaule, du coude et du poignet.
static func _carrure(s: Skeleton3D, d: Vector3) -> void:
	for c: String in ["G", "D"]:
		var sens := -1.0 if c == "G" else 1.0
		for l: Array in [["bras", d.x], ["avantBras", d.y - d.x], ["radius", (d.z - d.y) * 0.5], ["main", d.z - d.y]]:
			var k := s.find_bone(String(l[0]) + c)
			var place := s.get_bone_rest(k).origin + Vector3(sens * float(l[1]), 0.0, 0.0)
			s.set_bone_rest(k, Transform3D(Basis.IDENTITY, place))
			s.set_bone_pose_position(k, place)


static func _habiller(c: CorpsAnime, g: Dictionary, t: Dictionary, r: RandomNumberGenerator) -> void:
	var s := c.get_node(^"Squelette") as Skeleton3D
	var nom: StringName = g["nom"]
	var yeux: Array = g["yeux"]
	_carrure(s, g["bras"])
	if g["maintien"] != "droit":
		var gestes := c.get_node(^"Gestes") as AnimationPlayer
		gestes.remove_animation_library(&"corps")
		gestes.add_animation_library(&"corps", load(DOSSIER + "gestes_%s.res" % g["maintien"]))
	for i in 2:
		var k := s.find_bone("oeil" + ("G" if i == 0 else "D"))
		var place: Vector3 = yeux[i] - s.get_bone_global_rest(s.get_bone_parent(k)).origin
		s.set_bone_rest(k, Transform3D(Basis.IDENTITY, place))
		s.set_bone_pose_position(k, place)
	if not _peaux.has(nom):
		var p := (load(DOSSIER + "peau_os.res") as Skin).duplicate() as Skin
		for i in s.get_bone_count():
			p.set_bind_pose(i, Transform3D(Basis.IDENTITY, -s.get_bone_global_rest(i).origin))
		_peaux[nom] = p
	var chair := s.get_node(^"Chair") as MeshInstance3D
	var habit := s.get_node(^"Habit") as MeshInstance3D
	chair.mesh = _maille("%s_chair" % nom)
	habit.mesh = _maille("%s_%s" % [nom, t["nom"]])
	chair.skin = _peaux[nom]
	habit.skin = _peaux[nom]
	var ans: int = g["ans"]
	var femme: bool = g["femme"]
	var barbe: String = g["barbe"]
	var age := clampf((ans - 25.0) / 50.0, 0.0, 1.0)
	var gris := clampf((ans - 38.0) / 30.0 + r.randf_range(-0.15, 0.15), 0.0, 1.0)
	var poil := Vector3(0.022, 0.014, 0.009).lerp(Vector3(0.62, 0.59, 0.54), gris * gris)
	chair.set_instance_shader_parameter(&"teint", _vif(PEAUX_NOIRES if g["noir"] else PEAUX, r, 0.03))
	chair.set_instance_shader_parameter(&"poil", poil)
	chair.set_instance_shader_parameter(&"iris", _vif(IRIS, r, 0.03))
	chair.set_instance_shader_parameter(&"expression", Vector4(0.0, 0.0, r.randf_range(-1.0, 1.0), r.randf_range(-1.0, 1.0)))
	var ras := 0.0 if femme or ans < 16 else (0.9 if barbe != "" and barbe != "rase" else r.randf_range(0.15, 0.6))
	chair.set_instance_shader_parameter(&"signes", Vector4(age, ras, r.randf(), r.randf_range(0.6, 0.85) if femme or ans < 14 else r.randf_range(0.85, 1.35)))
	var couvre: Array[Color] = COIFFES
	if femme:
		couvre = VOILES if t["nom"] == &"haik" else FOULARDS
	elif nom == &"porteur" or nom == &"boulanger":
		couvre = CALOTTES
	habit.set_instance_shader_parameter(&"robe", _vif(ROBES_FEMMES if femme else ROBES, r))
	habit.set_instance_shader_parameter(&"ceinture", _vif(CEINTURES, r))
	habit.set_instance_shader_parameter(&"manteau", _vif(MANTEAUX, r))
	habit.set_instance_shader_parameter(&"coiffe", _vif(couvre, r))
	habit.set_instance_shader_parameter(&"cuir", _vif(CUIRS, r))
	habit.set_instance_shader_parameter(&"galon", _vif(CEINTURES, r))
	var raye := r.randf_range(0.35, 0.85) if r.randf() < (0.6 if t["nom"] == &"ample" else 0.18) else 0.0
	habit.set_instance_shader_parameter(&"motif", Vector4(raye, 0.5 if r.randf() < 0.3 else 0.0, r.randf_range(0.1, 0.55), r.randf()))
