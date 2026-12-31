extends Node
## Ce que tous les modules partagent : lieux, héros, Barq, hauteur du sol.

## Tout est chargé, la partie peut commencer.
signal pret
signal en_selle(monture: Node3D)
signal a_pied
## Bruit ou geste qui fait réagir autour : &"galop", &"chute", &"siffler"...
signal remous(position: Vector3, force: float, cause: StringName)

const COUCHE_DECOR := 1
const COUCHE_HEROS := 2
const COUCHE_BETES := 4
const COUCHE_PASSANTS := 8
const COUCHE_OBJETS := 16
const COUCHE_ZONES := 32

const SOL_TUNIS := 12.0
const DEMI_MONDE := 2000.0
## Devant Bab el-Bhar, face à la porte.
const DEPART := Vector3(22.0, SOL_TUNIS, -4.0)

## x, z et rayon en mètres : mêmes lieux que Docs/CONCEPTION.md, section 3.
const IFRIQIYA := preload("res://terre/donnees/lieux_ifriqiya.tres")
var LIEUX: Dictionary[StringName, Vector3] = {
	IFRIQIYA.cle: IFRIQIYA.lieu(),
	&"tunis": Vector3(0, 0, 230), &"lac": Vector3(620, 40, 190), &"carthage": Vector3(1150, -750, 110),
	&"sebkha": Vector3(-750, -520, 260), &"oliveraie": Vector3(-350, 330, 150), &"village": Vector3(-180, -640, 80),
	&"puits": Vector3(-420, 640, 45), &"montagne": Vector3(-1000, 1550, 400), &"campement_armee": Vector3(-980, 720, 90),
	&"marabout": Vector3(360, 470, 30), &"nomades": Vector3(640, 940, 80), &"oasis": Vector3(1180, 1280, 110),
}

var heros: CharacterBody3D
var barq: CharacterBody3D
var camera: Camera3D
## Donnée par le module `terre` : func(x: float, z: float) -> float.
var hauteur_terrain := Callable()


## Hauteur du terrain nu, sans les bâtiments.
func hauteur(x: float, z: float) -> float:
	return hauteur_terrain.call(x, z) if hauteur_terrain.is_valid() else SOL_TUNIS


## Hauteur de ce sur quoi on marche sous un point, bâtiments compris. À appeler pendant la physique.
func sol_sous(p: Vector3, au_dessus := 1.5, en_dessous := 60.0) -> float:
	var q := PhysicsRayQueryParameters3D.create(p + Vector3.UP * au_dessus, p + Vector3.DOWN * en_dessous, COUCHE_DECOR)
	var r := get_viewport().world_3d.direct_space_state.intersect_ray(q)
	return r["position"].y if r else hauteur(p.x, p.z)
