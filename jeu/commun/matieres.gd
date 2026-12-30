class_name Matieres
## Les matières photographiées, communes à tous : une même chaux partout, une seule copie en mémoire.
## `Matieres.creer(&"chaux", Color("e8dcc4"))` ; UV en mètres, teinte de sommet acceptée.
## Images fabriquées par outils/fabriquer_matieres.gd ; leur couleur moyenne vaut MOYENNE (linéaire).

const DOSSIER := "res://matieres/"
const MOYENNE := 0.6
## Taille du motif, en mètres.
const TAILLES: Dictionary[StringName, float] = {
	&"chaux": 1.6, &"chaux_lisse": 1.8, &"pierre": 2.4, &"pierre_taillee": 2.2, &"tapis": 0.55, &"laine": 0.32,
	&"cuir": 0.6, &"satin": 0.5, &"bois": 1.1, &"bois_fonce": 1.3, &"roche": 5.0, &"sable": 1.6, &"sable_humide": 1.6,
	&"terre": 2.0, &"ecorce": 0.9, &"pave": 2.0, &"peau": 0.085, &"metal": 0.5, &"poil": 0.12,
}

static var _faites: Dictionary[String, StandardMaterial3D] = {}


static func creer(nom: StringName, teinte := Color.WHITE, relief := 1.0, triplanaire := false) -> StandardMaterial3D:
	var cle := "%s %s %.2f %s" % [nom, teinte.to_html(), relief, triplanaire]
	if _faites.has(cle):
		return _faites[cle]
	var m := StandardMaterial3D.new()
	var l := teinte.srgb_to_linear() / MOYENNE
	l.a = 1.0
	m.albedo_color = l.linear_to_srgb()
	m.vertex_color_use_as_albedo = true
	m.vertex_color_is_srgb = true
	m.albedo_texture = load(DOSSIER + nom + "_couleur.webp")
	m.normal_enabled = true
	m.normal_texture = load(DOSSIER + nom + "_relief.webp")
	m.normal_scale = relief
	var orm: Texture2D = load(DOSSIER + nom + "_orm.webp")
	m.roughness_texture = orm
	m.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_GREEN
	m.ao_enabled = true
	m.ao_texture = orm
	m.ao_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_RED
	m.metallic = 1.0 if nom == &"metal" else 0.0
	m.uv1_scale = Vector3.ONE / TAILLES[nom]
	m.uv1_triplanar = triplanaire
	m.uv1_world_triplanar = triplanaire
	_faites[cle] = m
	return m
