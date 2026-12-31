extends SceneTree
## Même masque géométrique avant et après. Conserve les indices, l'ordre,
## les douze flottants de chaque semis et toutes les couches du relief.
const BASE := "res://terre/donnees/"
const Piste := preload("res://terre/outils/piste.gd")
const N := DonneesRelief.COTE
const PAS := DonneesRelief.PAS
const DEMI := DonneesRelief.DEMI
var route := Piste.new()
## Relevé du témoin avant cuisson. À renouveler sur l'original si l'emprise change.
const TEMOIN := {
	"hauteurs": "fba349285dd95db51246e12f12dbf27864fd98088a62615595d614908be1affd",
	"masques": "5bd715445a386ca75aa32d71e6510e01b8ea145e62eed00ee3c6155c0bfcab04",
	"semis": "03025d601495c3f4a32fe9d4b349d081dbfa6a335e58163c075558ca816cc865",
}
const UNION := {
	"hauteurs": "f48abb741e7e5597b13cdcdbe0f3c8f7578aebe207667f80bb316bfe12f67574",
	"masques": "4297ea007d3b90731842cbd3f8adf727fa96d3644cf6fc0e10ef1dfdf28d3c44",
	"semis": "294302195bcf772887ed89f9a8963231eae7a7e9817ddd323f3eafb80abda33e",
}
var _ancienne: Piste
var _ecarts := 0


func _initialize() -> void:
	var base := BASE
	var args := OS.get_cmdline_user_args()
	if "--union" in args:
		if not FileAccess.file_exists("res://terre/outils/.avant/lieux_ifriqiya.tres"):
			push_error("La comparaison avec le tracé précédent nécessite le témoin décrit dans route.md.")
			quit(1)
			return
		_ancienne = Piste.new(load("res://terre/outils/.avant/lieux_ifriqiya.tres"))
	if "--avant" in args:
		base = "res://terre/outils/.avant/"
	var r := load(base + "relief.res") as DonneesRelief
	var s := load(base + "semis.res") as DonneesSemis
	print("Longueur ", route.longueur, " rayon ", route.rayon)
	var h := r.hauteurs.to_byte_array()
	var a := r.sols.get_data()
	var b := r.normales.get_data()
	var c := r.milieux.get_data()
	var compte := 0
	var cadre := Rect2(route.points[0], Vector2.ZERO)
	for p in route.points:
		cadre = cadre.expand(p)
	cadre = cadre.grow(route.lieu.replat + 23)
	for j in range(floori((cadre.position.y+DEMI)/PAS), ceili((cadre.end.y+DEMI)/PAS)):
		for i in range(floori((cadre.position.x+DEMI)/PAS), ceili((cadre.end.x+DEMI)/PAS)):
			var p := Vector2(i,j)*PAS - Vector2.ONE*DEMI
			if not _dans(p):
				continue
			compte += 1
			var k := (j*N+i)*4
			h.encode_u32(k,0)
			a.encode_u32(k,0)
			b.encode_u32(k,0)
			if i%2 == 0 and j%2 == 0:
				c.encode_u32((j/2*(N/2+1)+i/2)*4,0)
	print("Exclus ", compte, " sur ", N*N)
	_empreinte("hauteurs", [h])
	_empreinte("masques", [a,b,c])
	var lots := []
	for nom in s.places:
		var t := s.places[nom]
		var reste := PackedFloat32Array()
		for i in range(0,t.size(),12):
			var p := Vector2(t[i+3],t[i+11])
			if not _dans(p):
				reste.append_array(t.slice(i,i+12))
		lots.append(String(nom).to_utf8_buffer())
		lots.append(reste.to_byte_array())
	for liste: PackedVector4Array in [s.troncs,s.coins,s.haltes]:
		var reste := PackedVector4Array()
		for t in liste:
			var p := Vector2(t.x,t.z)
			if not _dans(p):
				reste.append(t)
		lots.append(reste.to_byte_array())
	_empreinte("semis", lots)
	print("Empreintes hors emprise, écarts ",_ecarts)
	quit(int(_ecarts>0))


func _empreinte(nom: String, blocs: Array) -> void:
	var h := HashingContext.new()
	h.start(HashingContext.HASH_SHA256)
	for b: PackedByteArray in blocs:
		if not b.is_empty():
			h.update(b)
	var somme := h.finish().hex_encode()
	print(nom, " ", somme)
	if somme != (UNION[nom] if _ancienne else TEMOIN[nom]):
		push_error("Écart hors emprise dans les "+nom)
		_ecarts += 1

func _dans(p: Vector2) -> bool:
	return route.dedans(p,route.projection(p)) or (_ancienne and _ancienne.dedans(p,_ancienne.projection(p)))
