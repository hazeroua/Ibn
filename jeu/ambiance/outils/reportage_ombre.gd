extends Node3D
## Le même jeu et les mêmes repères pour la photométrie et les prises de vue.
## Capturer les valeurs envoyées par le jeu, aussi sur le serveur sans rendu.
class Ciel extends Lumiere:
	var tons: Dictionary[StringName, Color] = {}
	func _ready() -> void:
		# Le ciel tire sa propre graine, indépendante de seed(). Choisir
		# un matin dégagé et le garder pour les deux séries de photos.
		var tranche := floori((Heure.jour-1+11.0/24.0)*6)
		for graine in 1024:
			_meteo._graine.seed = graine
			if _meteo._tirage(tranche)==Temps.PUR and _meteo._tirage(tranche+1)==Temps.PUR:
				break
		super._ready()

	func _habiller_pays() -> void:
		if "--ancien" not in OS.get_cmdline_user_args():
			super._habiller_pays()

	func _globale(nom: StringName, couleur: Color) -> void:
		tons[nom] = couleur
		super._globale(nom, couleur)

class Figuration extends Foule:
	# Les prises de vue utilisent les vrais appuis de la foule, mais seuls
	# les acteurs du cadre sont distribués. Pas de doublure devant l'objectif.
	func _ready() -> void:
		set_physics_process(false)
		add_child(_visibilite)
		_sondes()
		attention.preparer(self)
		_quartiers.preparer(self,true)
		preload("res://foule/preparation.gd").charger(self)
		_pret = true

class Partie extends "res://foule/outils/jeu_reportage.gd":
	var plateau := false
	func _charger(chemin: String) -> PackedScene:
		return load(chemin) as PackedScene

	func _ajouter(n: Node) -> void:
		if n is Lumiere:
			n.set_script(Ciel)
		if plateau and n is Foule:
			n.set_script(Figuration)
		if _sans_fenetre and n.scene_file_path == "res://ville/ville.tscn":
			n.set_script(preload("res://corps/outils/ville_sans_ecran.gd"))
		super._ajouter(n)

var debut := Time.get_ticks_msec()
var limite := 59000
var jeu: Partie
var foule: Foule
var ciel: Ciel
var chambre: Camera3D
var ancien := "--ancien" in OS.get_cmdline_user_args()
var sans_ecran := DisplayServer.get_name() == "headless"
var variante: ShaderInclude

func _process(_delta: float) -> void:
	if Time.get_ticks_msec() - debut >= limite:
		push_error("VERDICT délai dépassé")
		get_tree().quit(1)

func ouvrir(plateau := false) -> void:
	# Variante de contrôle dans le cache de cette partie seule. Aucun
	# branchement de comparaison dans les programmes graphiques du jeu.
	if ancien:
		variante = load("res://ambiance/ambiance.gdshaderinc")
		variante.code = "#define AM_ANCIEN\n" + variante.code
	seed(1347)
	Heure.set_process(false)
	Heure.regler(11.0)
	var scene := preload("res://principal/principal.tscn").instantiate()
	scene.set_script(Partie)
	jeu = scene as Partie
	jeu.plateau = plateau
	jeu.depart_reportage = Vector2(Monde.DEPART.x, Monde.DEPART.z)
	add_child(jeu)
	await Monde.pret
	foule = jeu.get_node(^"Foule")
	ciel = jeu.get_node(^"Lumiere")
	for nom in ["res://ambiance/bati.gdshader","res://corps/three_corps.gdshader","res://terre/estive.gdshader"]:
		var programme := load(nom) as Shader
		var temoin := programme.get_shader_uniform_list().any(func(u: Dictionary) -> bool: return u.name=="temoin_ancien")
		if temoin!=ancien:
			push_error("Variante de lumière incorrecte pour "+nom)
			get_tree().quit(1)
			return
	while not foule._pret:
		await get_tree().physics_frame
	for couche: CanvasLayer in jeu.find_children("*", "CanvasLayer", true, false):
		if couche != ciel.get_node(^"Bord"):
			couche.hide()
	chambre = Camera3D.new()
	chambre.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	chambre.near = 0.045
	chambre.far = (Monde.heros as Heros).camera.far
	add_child(chambre)
	chambre.make_current()
	Monde.camera = chambre

func libre(p: Vector3, cible: Vector3) -> bool:
	return foule.attention.libre(p, cible)

func couvert(p: Vector3, h: float) -> bool:
	return not libre(p, p + Jour.direction_astre(h) * 55.0)

func milieu(nom: String) -> Vector3:
	for zone in Lumiere.LIEUX:
		if zone[5] == nom:
			var x: float = (float(zone[0]) + zone[1]) * 0.5
			var z: float = (float(zone[2]) + zone[3]) * 0.5
			return Vector3(x, Monde.sol_sous(Vector3(x,Monde.hauteur(x,z),z),2.0), z)
	return Vector3.INF

func regler(h: float, p: Vector3, cible: Vector3, angle := 48.0) -> void:
	chambre.look_at_from_position(p, cible)
	chambre.fov = angle
	Heure.regler(h)
	ciel._tout_refaire(h)
	ciel._ouvrir_l_oeil()

func boutique() -> PlaceFoule:
	var choix: PlaceFoule
	var minimum := INF
	var souk := milieu("souk")
	for pl in foule.places:
		if not pl.vendeur or pl.metier != &"cuivres" or pl.postes.is_empty():
			continue
		var p := pl.postes[0]+Vector3.UP*1.55
		var avant := Vector3.FORWARD.rotated(Vector3.UP,pl.caps[0])
		if absf(p.x-souk.x) > (float(Lumiere.LIEUX[0][1])-Lumiere.LIEUX[0][0])*0.5:
			continue
		if not couvert(p,11) or not libre(p,p+avant*2.7):
			continue
		var mesure := ciel._clarte.en(p+avant)
		var force := mesure.dot(Vector3(0.5,2.0,1.0))
		if force < minimum:
			minimum = force
			choix = pl
	return choix

func lampe() -> Vector3:
	var choix := Vector3.INF
	for i in ciel._lampes.nombre():
		if ciel._lampes.portee(i) < Lampes.PORTEE_MINI:
			continue
		var p := ciel._lampes.point(i)
		var sol := Monde.sol_sous(p, -0.15)
		if p.y-sol < 2 or p.y-sol > 5 or p.distance_to(Monde.DEPART) >= choix.distance_to(Monde.DEPART):
			continue
		var bas := Vector3(p.x,sol+1.4,p.z)
		if libre(bas,p) and libre(bas,bas+Vector3.BACK*5) and libre(bas,bas+Vector3.UP*7):
			choix = p
	return choix

func meule() -> Vector3:
	var lot := jeu.find_child("PailleJardin0",true,false) as MeshInstance3D
	var centres: PackedVector3Array = lot.get_meta(&"centres")
	return lot.global_transform*centres[0]

func sous_lampe(p: Vector3) -> Vector3:
	return Vector3(p.x,Monde.sol_sous(p,-0.15),p.z)

# Rectangles en coordonnées d'image. La rue est en partie masquée
# par l'établi, les pieds des acteurs ou la cape du portrait.
const SOL_VISIBLE := {
	1: Rect2(0.59,0.94,0.045,0.045),
	2: Rect2(0.04,0.92,0.15,0.055),
	3: Rect2(0.82,0.87,0.15,0.10),
	4: Rect2(0.02,0.88,0.17,0.09),
	5: Rect2(0.30,0.80,0.50,0.15),
	7: Rect2(0.04,0.75,0.34,0.22),
	8: Rect2(0.08,0.87,0.80,0.10),
	9: Rect2(0.04,0.75,0.34,0.22),
}

# La caméra conserve son angle vertical. Recentrer les mesures de la
# référence 16/10 quand la définition du tirage change.
func _abscisse(image: Image, u: float) -> int:
	return clampi(int(image.get_width()*0.5+(u-0.5)*image.get_height()*1.6),0,image.get_width()-1)

func sol_noir(image: Image, numero := 0) -> bool:
	var zone: Rect2 = SOL_VISIBLE.get(numero,Rect2(0,0,1,1))
	var noirs := 0
	for j in 20:
		for i in 40:
			var uv := zone.position+zone.size*Vector2((i+0.5)/40,(j+0.5)/20)
			var ton := image.get_pixel(_abscisse(image,uv.x),int(uv.y*image.get_height())).get_luminance()
			if not is_finite(ton):
				return true
			noirs += int(ton<0.008)
	return noirs>80

# Deux pans de pierre de part et d'autre du porche, sans grille ni porte.
# Mesurer sur les mêmes lignes les piliers et la maçonnerie derrière eux.
func contraste(image: Image, nom: String) -> bool:
	var facade := _pierre(image,[0.388,0.65])
	var fond := _pierre(image,[0.22,0.81])
	var rapport := facade/maxf(fond,0.00001)
	print(nom," façade %.5f, fond %.5f, rapport %.2f" % [facade,fond,rapport])
	return is_finite(rapport) and fond>0.001 and rapport>=2.0

func _pierre(image: Image, centres: Array) -> float:
	var y := 0.0
	for x: float in centres:
		for ligne in 60:
			for i in 24:
				var u := x+(i-11.5)*0.001
				var v := 0.28+ligne*0.004
				y += image.get_pixel(_abscisse(image,u),int(v*image.get_height())).srgb_to_linear().get_luminance()
	return y/(centres.size()*60*24)
