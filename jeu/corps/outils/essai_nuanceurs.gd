extends SceneTree
## Les nuanceurs se compilent-ils ? Un nuanceur cassé exprès sert de témoin : sans fenêtre, il doit être refusé lui aussi.
## node outils/godot.mjs script res://corps/outils/essai_nuanceurs.gd


func _initialize() -> void:
	for nom: String in ["peau", "etoffe", "three_corps"]:
		var bon := load("res://corps/" + nom + ".gdshader") as Shader
		var casse := Shader.new()
		casse.code = bon.code.replace("void fragment() {", "void fragment() {\n\tfloat temoin = vec3(1.0);")
		print(nom, " : ", bon.get_shader_uniform_list().size(), " réglage(s) lu(s) ; témoin cassé : ", casse.get_shader_uniform_list().size())
	quit()
