extends "res://ville/outils/formes_marche.gd"
## Atelier hors jeu. Même géométrie indexée, couleur et couche de photo
## que les objets de la ville. Les UV des pièces façonnées sont en mètres.
const FAMILLES := ["poterie","cuivre","bois","table","nature","plantes","etoffe"]
const LAINE := 5
const CUIR := 6
const BOIS_SEC := 8
const TERRE_CUITE := 13
const JONC := 4
const FIL := Color("a2895e")
const ECRU := Color("af9876")
const NOIX := Color("644333")
var niveau := 0
var couches := PackedByteArray()
var couche := 0
var scans := {}

func detail(a: int,b: int,c: int) -> int:
	return a if niveau==0 else (b if niveau==1 else c)

func sommet(p: Vector3,n: Vector3,u: Vector2,c: Color) -> void:
	super.sommet(p,n,u,c)
	couches.append_array([couche,0,0,0])

## Même lecture que src/monde/decors/scans.js. Ne garder que les
## positions, normales, UV et indices. Aucune copie des atlas dans le jeu.
func ouvrir_scans() -> void:
	for famille: String in ["poterie","bois","table","nature"]:
		var chemin := ProjectSettings.globalize_path("res://../ressources/objets/"+famille+".bin")
		var f := FileAccess.open(chemin,FileAccess.READ)
		var en_tete: Dictionary = JSON.parse_string(f.get_buffer(f.get_32()).get_string_from_utf8())
		f.seek((f.get_position()+int(en_tete.image)+3)&~3)
		for nom: String in en_tete.objets:
			var d: Dictionary = en_tete.objets[nom]
			var n := int(d.sommets)
			var q := f.get_buffer(n*6)
			f.seek((f.get_position()+3)&~3)
			var normales_scan := f.get_buffer(n*4)
			var u := f.get_buffer(n*4)
			f.seek(f.get_position()+n*4)
			var niveaux: Array[PackedByteArray] = []
			for taille: int in d.niveaux:
				niveaux.append(f.get_buffer(2*taille))
			f.seek((f.get_position()+3)&~3)
			scans[nom] = [d,q,normales_scan,u,niveaux,FAMILLES.find(famille)+1]

func scan(nom: String, origine: Vector3, axes := Basis.IDENTITY, ton := Color.WHITE, minimum := 0) -> void:
	var donnees: Array = scans[nom]
	var d: Dictionary = donnees[0]
	var q: PackedByteArray = donnees[1]
	var n: PackedByteArray = donnees[2]
	var u: PackedByteArray = donnees[3]
	var tri: PackedByteArray = donnees[4][maxi(minimum,niveau)]
	var ton_scan := couleur(ton,BOIS_SEC)
	var inv := axes.inverse().transposed()
	couche = donnees[5]
	var correspondance := {}
	for j in range(0,tri.size(),6):
		# Three.js et Godot orientent les triangles en sens opposé.
		for offset: int in [0,4,2]:
			var i := tri.decode_u16(j+offset)
			if not correspondance.has(i):
				var v := Vector3.ZERO
				var no := Vector3.ZERO
				for k in 3:
					v[k] = lerpf(d.min[k],d.max[k],(q.decode_s16(6*i+2*k)+32768)/65535.)
					no[k] = n.decode_s8(4*i+k)
				var tex := Vector2(u.decode_u16(i*4),u.decode_u16(i*4+2))/65535.
				correspondance[i] = points.size()
				sommet(origine+axes*v,(inv*no).normalized(),tex,ton_scan)
			indices.append(correspondance[i])
	couche = 0

# Quadrillage souple. La couture doublée pour les UV garde la même
# normale de chaque côté. Le relief des plis suit le volume lui-même.
func surface(n: int,m: int,taille: Vector2,ton: Color,mat: int,forme: Callable,ferme := true,patine := Callable()) -> void:
	var debut := points.size()
	for j in m+1:
		var t := j/float(m)
		for i in n+1:
			var s := i/float(n)
			var p: Vector3 = forme.call(s,t)
			var c := ton
			if patine.is_valid():
				c = patine.call(ton,s,t,p)
			var coord := Vector2(s,t)*taille
			if mat==JONC:
				coord += Vector2(17,17)
			var k := points.size()
			sommet(p,Vector3.ZERO,coord,couleur(c,mat))
			if i and j:
				indices.append_array([k-n-2,k-n-1,k,k-n-2,k,k-1])
	for j in m+1:
		for i in n+1:
			var k := debut+j*(n+1)+i
			var gauche := k-1 if i else (k+n-1 if ferme else k)
			var droite := k+1 if i<n else (k-n+1 if ferme else k)
			var haut := k+n+1 if j<m else k
			var bas := k-n-1 if j else k
			var normale := (points[haut]-points[bas]).cross(points[droite]-points[gauche])
			normales[k] = normale.normalized() if normale.length_squared()>1e-18 else Vector3.UP

# Brins souples, coutures et anses. Le repère suit le brin sans se
# retourner lorsque sa direction passe par la verticale.
func fil(chemin: PackedVector3Array,r: float,c: Color,mat := LAINE,largeur := 1.,brins := 0) -> void:
	var n := brins if brins else detail(8,5,3)
	var tangente := chemin[0].direction_to(chemin[1])
	var x := tangente.cross(Vector3.BACK if absf(tangente.z)<.87 else Vector3.RIGHT).normalized()
	var longueur := 0.
	for j in chemin.size():
		var a := chemin[maxi(0,j-1)]
		var b := chemin[mini(j+1,chemin.size()-1)]
		tangente = a.direction_to(b)
		x = x.slide(tangente).normalized()
		var z := x.cross(tangente)
		if j:
			longueur += chemin[j-1].distance_to(chemin[j])
		for i in n+1:
			var angle := TAU*i/n
			var v := x*cos(angle)
			var w := z*sin(angle)
			var k := points.size()
			sommet(chemin[j]+r*(v*largeur+w),(v/largeur+w).normalized(),Vector2(angle*r,longueur),couleur(c,mat))
			if i and j:
				indices.append_array([k-n-2,k-n-1,k,k-n-2,k,k-1])

func cercle(centre: Vector3,rayon: Vector3,r: float,ton: Color,mat := LAINE) -> void:
	var chemin := PackedVector3Array()
	var n := detail(28,12,7)
	for i in n+1:
		var a := TAU*i/n
		chemin.append(centre+Vector3(cos(a)*rayon.x,sin(a*2)*rayon.y,sin(a)*rayon.z))
	fil(chemin,r,ton,mat,1,detail(6,4,3))

func tendre(a: Vector3,b: Vector3,c: Vector3,n: int) -> PackedVector3Array:
	var chemin := PackedVector3Array()
	for i in n+1:
		var t := i/float(n)
		chemin.append(a.lerp(b,t).lerp(b.lerp(c,t),t))
	return chemin

func fermer(nom: String,lots: Array[PackedInt32Array]) -> ArrayMesh:
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = points
	a[Mesh.ARRAY_NORMAL] = normales
	a[Mesh.ARRAY_COLOR] = couleurs
	a[Mesh.ARRAY_TEX_UV] = uv
	a[Mesh.ARRAY_CUSTOM0] = couches
	a[Mesh.ARRAY_INDEX] = lots[0]
	var m := ArrayMesh.new()
	var lod := {}
	if lots[1].size()<lots[0].size():
		lod[.0065] = lots[1]
	if lots[2].size()<lots[1].size():
		lod[.018] = lots[2]
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,[],lod,Mesh.ARRAY_CUSTOM_RGBA8_UNORM<<Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT)
	m.surface_set_name(0,"decor")
	m.resource_name = nom
	return m
