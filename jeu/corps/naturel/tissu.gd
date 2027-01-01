extends SkeletonModifier3D
## Garder le matériau, ses cartes et ses paramètres de teinture. Seul
## le prototype branche la fonction de contact dans le sommet de laine.
static var nuanceur: Shader
static var copies: Dictionary[Material,Material]={}
const COUDES := [&"nat_coude_g",&"nat_coude_d"]
const POIGNETS := [&"nat_poignet_g",&"nat_poignet_d"]
const BOUTS := [&"nat_bout_g",&"nat_bout_d"]
var habit: MeshInstance3D
const Plis := preload("res://corps/couture/pans.gd")
var pans: Plis
var manteau := false
var replie := false
var actif := true
var equipe := false
static var contours := ConfigFile.new()
var bords: Array[PackedVector3Array]=[]

# Couture distingue la locomotion debout et l'attente. La coupe
# reste valable pendant l'attente immobile et l'écoute debout.
var tombes: Array[PackedVector3Array]=[]

func mesurer(c: CorpsAnime) -> void:
	if contours.get_sections().is_empty(): contours.load("res://corps/naturel/paumes.cfg")
	var cle := str(c.get_meta(&"couture",""))+("+" if manteau else "")
	if contours.has_section(cle):
		tombes.assign([contours.get_value(cle,"G"),contours.get_value(cle,"D")])
		bords=tombes


func installer(s: Skeleton3D) -> void:
	pans=s.get_node(^"Pans")
	habit=s.get_node(^"Habit")
	manteau=pans.sujet.get_meta(&"dessus","")!=""
	pans.active=false
	s.add_child(self)
	var coupe := pans.niveaux[1]
	var laine := coupe.surface_get_material(0) as ShaderMaterial
	if nuanceur and laine.shader==nuanceur: return
	if not nuanceur:
		var marque := "void vertex() {"
		assert(laine.shader.code.contains(marque))
		nuanceur=Shader.new()
		nuanceur.code=laine.shader.code.replace("UV.x == 0.0","UV.x <= 0.0").replace(marque,"#include \"res://corps/naturel/contact.gdshaderinc\"\n"+marque+"\n VERTEX=nat_recul(VERTEX,UV,UV2,COLOR.a);")
		nuanceur.code=nuanceur.code.replace("vec3 laine_couleur = COLOR.rgb;","""vec3 laine_couleur = COLOR.rgb;
	if (UV.x < -.98 && UV.y >= 1.99 && distance_couture < 6. && sans_souliers < .5) {
		laine_couleur = nat_cuir(UV,laine_couleur);
	}""")
	if not copies.has(laine):
		var autre := laine.duplicate(false) as ShaderMaterial
		autre.shader=nuanceur
		copies[laine]=autre
	coupe.surface_set_material(0,copies[laine])

func _process_modification_with_delta(dt: float) -> void:
	var s := get_skeleton()
	if replie and pans.tunique:
		for i in 2: Plis.Giron.placer(s,i,0.)
	elif not replie:
		# Laisser Pans habiller les jambes sans modifier les bras.
		# Limiter ce signal au seul appel, car la régie l'utilise
		# aussi pour forcer le détail maximal de tous les passants.
		var c := pans.sujet
		var deja: bool=c.get_meta(&"plan_rapproche",false)
		c.set_meta(&"plan_rapproche",true)
		pans._process_modification_with_delta(dt)
		if not deja: c.remove_meta(&"plan_rapproche")
	suivre(s,pans.niveau==0)

func _point(nom: StringName,p: Vector3,r: float) -> void:
	habit.set_instance_shader_parameter(nom,Vector4(p.x,p.y,p.z,r))

func suivre(s: Skeleton3D,proche: bool) -> void:
	var proteger := actif and proche
	if proteger!=equipe:
		equipe=proteger
		if not proteger:
			habit.set_instance_shader_parameter(&"nat_axe",Vector4.ZERO)
	if not proteger: return
	var assis := pans.sujet.pose==&"assis_siege"
	var talons := pans.sujet.pose==&"priere" and s.get_bone_global_pose(1).origin.y<.3
	var vers_le_bas := assis or talons
	var mode := (2. if manteau else 1.)+(4. if replie and not pans.tunique else 0.)
	var c := pans.sujet
	var profil := bords
	if profil.is_empty() and c.pose in [&"attendre",&"ecouter"] and maxf(pans.banc,maxf(pans.accroupi,pans.tailleur))<.015:
		profil=tombes
	var libre := not profil.is_empty() and c._etat in [&"sol",&"attendre",&"ecouter"] and c._marche<.02 and not c.rang and c.equilibre._impact<=0.
	if libre and pans.passant:
		var g := pans.passant.geste
		libre=not g._accessoire and not g.importance and not c.get_meta(&"accroupi",false)
	if libre and s.get_bone_global_pose(12).origin.y<.95 and s.get_bone_global_pose(36).origin.y<.95:
		mode=3.
	if c.pose==&"priere" and pans.relais and pans.relais.salut.poids>.99: mode=2.4
	_point(&"nat_axe",s.get_bone_global_pose(1).origin,-mode if vers_le_bas else mode)
	if replie and not pans.tunique:
		var g := s.get_bone_global_pose(29).origin
		var d := s.get_bone_global_pose(53).origin
		_point(&"nat_genou",g if g.y>d.y else d,.112)
	for i in 2:
		var main := s.get_bone_global_pose(12+24*i)
		var extremite := s.get_bone_global_pose(21+24*i)
		_point(COUDES[i],s.get_bone_global_pose(10+24*i).origin,.052)
		var limite := 0.
		var pente := 0.
		if mode==3.:
			var sens := -1. if i==0 else 1.
			limite=INF
			pente=INF
			for v in profil[i]:
				var point := main*v
				limite=minf(limite,point.x*sens)
				pente=minf(pente,point.x*sens+.28*point.y)
			limite=maxf(.085,limite-.0045)
			pente-=.0065
		_point(POIGNETS[i],main.origin,limite)
		var bout := extremite*Vector3(0,-.013,0)
		if vers_le_bas:
			bout=bout.lerp(s.get_bone_global_pose(15+24*i).origin,.18)
		_point(BOUTS[i],bout,pente if mode==3. else .069 if vers_le_bas else (.057 if manteau else .044))

func accroupir(oui: bool) -> void:
	if not oui and not replie: return
	# Employer la forme d'étoffe seule, sans la routine plier de Pans
	# qui remplacerait le bassin et les jambes du clip accroupi.
	replie=oui
	habit.set_blend_shape_value(2,float(oui))
	if oui:
		habit.set_blend_shape_value(0,0.)
		habit.set_blend_shape_value(1,0.)