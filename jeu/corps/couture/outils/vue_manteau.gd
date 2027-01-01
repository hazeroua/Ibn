extends "res://corps/naturel/rue.gd"
## Rejouer le même film sans dessiner la ville pendant le chargement.
func _enter_tree() -> void:
	get_viewport().disable_3d=true
	RenderingServer.render_loop_enabled=false

func _tourner() -> void:
	cadre.far=16.
	get_viewport().disable_3d=false
	await super._tourner()
