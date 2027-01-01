extends "res://corps/naturel/reportage.gd"
## Reprendre les vrais passants de la rue et du marché. Garder leur
## animation et le tirage du reportage, sans rendre les plans larges.
func _enter_tree() -> void:
	get_viewport().disable_3d=true
	RenderingServer.render_loop_enabled=false

func _mains(site: int) -> void:
	cadre.far=16.
	get_viewport().disable_3d=false
	await super._mains(site)
	get_viewport().disable_3d=true

func _photo(nom: String,eclairci:=false) -> void:
	if eclairci: super._photo(nom,true)
