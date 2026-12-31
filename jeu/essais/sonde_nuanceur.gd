extends SceneTree
## Quelles fautes de nuanceur le moteur sans fenêtre dit-il ? Chaque faute est écrite dans user:// puis chargée
## comme le fait `verifier`. Lire la sortie : une faute suivie d'aucune ERROR est une faute muette.

const TETE := "shader_type spatial;\nuniform float force = 1.0;\nuniform sampler2D image : source_color;\n"
const FAUTES: Dictionary[String, String] = {
	"sain": TETE + "void fragment() { ALBEDO = texture(image, UV).rgb * force; }",
	"syntaxe": TETE + "void fragment() { ALBEDO = vec3(1.0) }",
	"nom inconnu": TETE + "void fragment() { ALBEDO = vec3(forse); }",
	"type faux": TETE + "void fragment() { ALBEDO = 1.0; }",
	"fonction inconnue": TETE + "void fragment() { ALBEDO = vec3(bruit(UV)); }",
	"etage faux": TETE + "void vertex() { ALBEDO = vec3(1.0); }",
	"mode inconnu": "shader_type spatial;\nrender_mode cull_rien;\nvoid fragment() { ALBEDO = vec3(1.0); }",
	"globale absente": "shader_type spatial;\nglobal uniform vec3 personne;\nvoid fragment() { ALBEDO = personne; }",
	"inclusion absente": "shader_type spatial;\n#include \"res://rien.gdshaderinc\"\nvoid fragment() { ALBEDO = vec3(1.0); }",
	"genre absent": "void fragment() { ALBEDO = vec3(1.0); }",
}


func _initialize() -> void:
	for nom: String in FAUTES:
		var chemin := "user://faute_%s.gdshader" % nom.replace(" ", "_")
		var f := FileAccess.open(chemin, FileAccess.WRITE)
		f.store_string(FAUTES[nom])
		f.close()
		print("--- ", nom)
		var s := ResourceLoader.load(chemin, "", ResourceLoader.CACHE_MODE_IGNORE) as Shader
		var m := ShaderMaterial.new()
		m.shader = s
		m.set_shader_parameter(&"force", 0.5)
		printerr("fin ", nom, " : chargé ", s != null, ", réglages lus ", s.get_shader_uniform_list().size() if s else -1)
		DirAccess.remove_absolute(ProjectSettings.globalize_path(chemin))
	quit()
