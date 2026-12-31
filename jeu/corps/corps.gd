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
## `Corps.precharger()` ouvre le catalogue et la scène commune avant de remplir la réserve.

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
# Robe, parement, manteau, coiffe, cuir, galon : pigments des fiches de src/personnages/corps/tenues.js.
# Plusieurs gammes par métier gardent la variété de la ville sans changer les visages ni les gestes.
const TEINTES_SOURCE: Dictionary = {
	&"marchand": [["8a7a5c", "4a302b", "5e3626", "a0957f", "4a3122", "6d5a38"], ["857860", "2f4c5c", "25404f", "2f4c5c", "4a3122", "6d5a38"], ["948873", "4d5038", "3e4430", "86693c", "4a3122", "6d5a38"]],
	&"porteur": [["74624a", "463022", "6b5747", "4a2e28", "463022", "463022"], ["6b5747", "2f4c5c", "5e5a49", "8a7c62", "463022", "7d5a26"]],
	&"boulanger": [["8a7a5c", "6f5c40", "8f846f", "4a2e28", "4a3122", "7d6a48"], ["857860", "4a302b", "6b5747", "8a7c62", "4a3122", "6d5a38"]],
	&"paysan": [["877b62", "2c2f3a", "292d3a", "a0957f", "4a3122", "6b5533"], ["7f735c", "3a261e", "262a38", "8a7c62", "4a3122", "6b5533"]],
	&"forgeron": [["2b4656", "7d6b4c", "4a3122", "483029", "4a3122", "6d5a38"], ["74624a", "463022", "5e5a49", "86693c", "4a3122", "6d5a38"]],
	&"ancien": [["5d5a50", "3a3d40", "343a44", "8f8878", "33221a", "4d5157"]],
	&"lettre": [["4d5038", "7d6a3f", "3e4430", "a89f8d", "66503a", "7d6a3f"]],
	&"apprenti": [["75593d", "543c28", "5e5a49", "98692a", "4d3420", "543c28"], ["74624a", "463022", "5e5a49", "8a7c62", "463022", "463022"]],
	&"tisseuse": [["573630", "6f5c40", "9c917d", "9c917d", "4a2e28", "6f5c40"], ["424f49", "8a806e", "877559", "877559", "4a2e28", "8a806e"]],
	&"mere": [["6a4a32", "4a302b", "94866a", "94866a", "4a2e28", "4a302b"], ["4d5038", "877559", "76503f", "76503f", "4a2e28", "877559"]],
	&"porteuse": [["36444f", "6f5c40", "9c917d", "9c917d", "4a2e28", "6f5c40"], ["452a3d", "6e5836", "8a7a6c", "8a7a6c", "4a2e28", "6e5836"]],
	&"garcon": [["75593d", "543c28", "75593d", "98692a", "4d3420", "543c28"], ["8a7a5c", "4a302b", "8a7a5c", "a0957f", "4a3122", "4a302b"]],
	&"fillette": [["573630", "6f5c40", "9c917d", "9c917d", "4a2e28", "6f5c40"], ["424f49", "8a806e", "877559", "877559", "4a2e28", "8a806e"]],
}
const PEAUX_SOURCE: Dictionary = {&"marchand": "a07a5c", &"porteur": "4a3428", &"boulanger": "8f6a4d", &"paysan": "7d5a41", &"forgeron": "8f6a4d", &"ancien": "96705a", &"lettre": "96705a", &"apprenti": "7f5b40", &"tisseuse": "a07a5c", &"mere": "8f6a4d", &"porteuse": "4f382b", &"garcon": "876248", &"fillette": "a98567"}
const PAS := 5

static var _gens: Array[Dictionary] = []
static var _scene: PackedScene
static var _peaux: Dictionary[StringName, Skin] = {}


static func _ouvrir() -> void:
	if _gens.is_empty():
		_gens = (load(DOSSIER + "gens.res") as CatalogueGensCorps).gens
		_scene = load("res://corps/corps_passant.tscn")


static func precharger() -> void:
	# La réserve charge elle-même ses variantes dans _ready. Ouvrir puis
	# lâcher chaque maillage ici le faisait décompresser une seconde fois.
	_ouvrir()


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
	if options.has("profil"):
		for candidat in _gens:
			if candidat["nom"] == options["profil"]:
				g = candidat
				break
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
	var ans := int(g["ans"])
	var lourd: bool = g["maintien"] == "ventre" or g["maintien"] == "large"
	c.equilibre.masse = clampf(pow(c.echelle,3)*(1.22 if lourd else 1.0),0.45,1.55)
	var variation := sin(c.phase * 9.41)
	c.rythme = (0.84 if ans >= 55 else (1.13 if ans < 18 else (0.94 if lourd else 1.0))) + 0.065 * variation
	c.longueur = (0.83 if ans >= 55 else (0.93 if lourd or ans < 18 else 1.0)) + 0.037 * variation
	c.amplitude = (0.73 if ans >= 55 else (1.2 if ans < 18 else (0.89 if lourd else 1.0))) + 0.09 * variation
	c.travail = GESTES.get(metier, &"vendre") if metier != &"" else &"marteler"
	c.set_meta(&"personne", g["nom"])
	c.set_meta(&"tenue", t["nom"])
	c.set_meta(&"femme", g["femme"])
	# Déterminer le visage avant tout tirage propre au vêtement.
	c.set_meta(&"variante_imposee",options.has("variante"))
	c.set_meta(&"identite",graine)
	_habiller(c, g, t, r, options.get("variante", posmod(hash(Vector2i(79,graine)),4)))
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


static func _source(code: String, r: RandomNumberGenerator) -> Vector3:
	var c := Color(code)
	c = Color.from_hsv(fposmod(c.h + r.randf_range(-0.006, 0.006), 1.0), clampf(c.s * r.randf_range(0.96, 1.04), 0.0, 1.0), clampf(c.v + r.randf_range(-0.025, 0.025), 0.0, 1.0)).srgb_to_linear()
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


static func ajuster_heros(s: Skeleton3D, chair: MeshInstance3D) -> void:
	if not chair.mesh.has_meta(&"bras"):
		return
	_carrure(s, chair.mesh.get_meta(&"bras"))
	var peau := chair.skin.duplicate() as Skin
	for i in s.get_bone_count():
		peau.set_bind_pose(i, s.get_bone_global_rest(i).affine_inverse())
	chair.skin = peau


static func _habiller(c: CorpsAnime, g: Dictionary, t: Dictionary, r: RandomNumberGenerator, variante: int) -> void:
	var s := c.get_node(^"Squelette") as Skeleton3D
	var nom: StringName = g["nom"]
	var yeux: Array = g["yeux"]
	if g["maintien"] != "droit":
		var gestes := c.get_node(^"Gestes") as AnimationPlayer
		gestes.remove_animation_library(&"corps")
		gestes.add_animation_library(&"corps", load(DOSSIER + "gestes_%s.res" % g["maintien"]))
	for i in 2:
		var k := s.find_bone("oeil" + ("G" if i == 0 else "D"))
		var place: Vector3 = yeux[i] - s.get_bone_global_rest(s.get_bone_parent(k)).origin
		s.set_bone_rest(k, Transform3D(Basis.IDENTITY, place))
		s.set_bone_pose_position(k, place)
	var chair := s.get_node(^"Chair") as MeshInstance3D
	var habit := s.get_node(^"Habit") as MeshInstance3D
	var ans: int = g["ans"]
	var femme: bool = g["femme"]
	var barbe: String = g["barbe"]
	var age := clampf((ans - 25.0) / 50.0, 0.0, 1.0)
	var gris := clampf((ans - 38.0) / 30.0 + r.randf_range(-0.15, 0.15), 0.0, 1.0)
	var poil := Vector3(0.022, 0.014, 0.009).lerp(Vector3(0.62, 0.59, 0.54), gris * gris)
	chair.set_instance_shader_parameter(&"teint", _source(PEAUX_SOURCE[nom], r) if PEAUX_SOURCE.has(nom) else _vif(PEAUX_NOIRES if g["noir"] else PEAUX, r, 0.03))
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
	var gamme: Array = (TEINTES_SOURCE[nom] as Array)[r.randi() % (TEINTES_SOURCE[nom] as Array).size()] if TEINTES_SOURCE.has(nom) else []
	habit.set_instance_shader_parameter(&"robe", _source(gamme[0], r) if not gamme.is_empty() else _vif(ROBES_FEMMES if femme else ROBES, r))
	habit.set_instance_shader_parameter(&"ceinture", _source(gamme[1], r) if not gamme.is_empty() else _vif(CEINTURES, r))
	habit.set_instance_shader_parameter(&"manteau", _source(gamme[2], r) if not gamme.is_empty() else _vif(MANTEAUX, r))
	habit.set_instance_shader_parameter(&"coiffe", _source(gamme[3], r) if not gamme.is_empty() else _vif(couvre, r))
	habit.set_instance_shader_parameter(&"cuir", _source(gamme[4], r) if not gamme.is_empty() else _vif(CUIRS, r))
	habit.set_instance_shader_parameter(&"galon", _source(gamme[5], r) if not gamme.is_empty() else _vif(CEINTURES, r))
	var raye := r.randf_range(0.35, 0.85) if r.randf() < (0.6 if t["nom"] == &"ample" else 0.18) else 0.0
	habit.set_instance_shader_parameter(&"motif", Vector4(raye, 0.5 if r.randf() < 0.3 else 0.0, r.randf_range(0.1, 0.55), r.randf()))
	if variante < 0:
		variante = r.randi() % 4
	var source := DOSSIER + "three_%s_%s_%d.res" % [nom, t["nom"], variante]
	if ResourceLoader.exists(source):
		chair.mesh = load(source)
		habit.visible = false
	else:
		chair.mesh = _maille("%s_chair" % nom)
		habit.mesh = _maille("%s_%s" % [nom, t["nom"]])
	# La peau et le squelette dépendent des mêmes axes que la coupe.
	var bras: Vector3 = chair.mesh.get_meta(&"bras",g["bras"])
	_carrure(s, bras)
	var cle := nom if bras == g["bras"] else StringName(str(nom)+"_mesure")
	if not _peaux.has(cle):
		var p := (load(DOSSIER + "peau_os.res") as Skin).duplicate() as Skin
		for i in s.get_bone_count():
			p.set_bind_pose(i, Transform3D(Basis.IDENTITY, -s.get_bone_global_rest(i).origin))
		_peaux[cle] = p
	chair.skin = _peaux[cle]
	if habit.visible:
		habit.skin = _peaux[cle]
