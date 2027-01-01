extends "res://essais/tournee.gd"
## Rejoue la partie 1 originale avec mesure des appuis pendant les vues assises.
const Mesure := preload("res://foule/outils/essai_appuis.gd")
var assise := INF
var plateau := INF

func figurant(profil: String, tenue: String, point: Vector3, cap:=0.0, objet:=&"") -> PassantFoule:
	var p := super.figurant(profil,tenue,point,cap,objet)
	assise = INF
	plateau = INF
	p.corps.squelette.skeleton_updated.connect(_mesurer.bind(p))
	return p

func _mesurer(p: PassantFoule) -> void:
	if p!=acteur or not p.visible:
		return
	var pose := p.corps.pose
	if pose==&"assis" or pose==&"assis_siege":
		if pose==&"assis_siege" and plateau==INF:
			var appuis := preload("res://foule/appuis.gd").new(f)
			plateau = appuis._haut(p.to_global(Vector3(0,0,.06)))-p.global_position.y
			controler(plateau>.25 and plateau<.7,"plateau absent")
		assise = Mesure.distance_appui(p,pose,true,plateau)
		var ecart := Mesure.distance_appui(p,pose,false,plateau)
		controler(ecart<.02,"appui pendant la descente %.4f m"%ecart)

func saisir() -> void:
	if partie==1 and numero in [5,6]:
		controler(assise<.02,"bassin à %.4f m de son appui"%assise)
		print("Vue ",numero+1,", écart du bassin en mm ",assise*1000)
	await super.saisir()
