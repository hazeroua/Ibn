extends RefCounted
## Bornes appliquées une fois aux pistes du jeu. Marges pour les
## différences de liaison entre patrons et l'interpolation sphérique.
const PRISES := preload("res://corps/naturel/prises.res")
static var rituels: Dictionary[AnimationLibrary,AnimationLibrary]={}

static func poignet(q: Quaternion, cote: float) -> Quaternion:
	var torsion := Quaternion(0,q.y,0,q.w).normalized()
	var v := (torsion.inverse()*q)*Vector3.DOWN
	var flexion := clampf(atan2(cote*v.x,-v.y),deg_to_rad(-64.),deg_to_rad(74.))
	var deviation := clampf(asin(clampf(-v.z,-1.,1.)),deg_to_rad(-35.),deg_to_rad(13.))
	var direction := Vector3(cote*sin(flexion)*cos(deviation),-cos(flexion)*cos(deviation),-sin(deviation))
	return (torsion*Quaternion(Vector3.DOWN,direction)).normalized()

static func borner(a: Animation) -> void:
	var repos := PRISES.get_animation(&"Idle_Loop")
	for suffixe: String in ["G","D"]:
		var sens := 1. if suffixe=="G" else -1.
		for os: String in ["bras","avantBras","main"]:
			var piste := a.find_track(NodePath("Squelette:"+os+suffixe),Animation.TYPE_ROTATION_3D)
			if piste<0: continue
			var double := {"bras":"deltoide","avantBras":"coude","main":"radius"}
			var autre := a.find_track(NodePath("Squelette:"+double[os]+suffixe),Animation.TYPE_ROTATION_3D)
			for k in a.track_get_key_count(piste):
				var q: Quaternion=a.track_get_key_value(piste,k)
				var demi: Quaternion
				if os=="main":
					q=poignet(q,sens)
					demi=Quaternion.IDENTITY.slerp(Quaternion(0,q.y,0,q.w).normalized(),.58)
				elif os=="avantBras":
					q=Quaternion(Vector3.RIGHT,clampf(2.*atan2(q.x,q.w),.09,deg_to_rad(138.)))
					demi=Quaternion.IDENTITY.slerp(q,.5)
				else:
					var v := q*Vector3.DOWN
					var hauteur := v.angle_to(Vector3.DOWN)
					if hauteur>deg_to_rad(165.):
						q=Quaternion(v,v.slerp(Vector3.DOWN,1.-deg_to_rad(165.)/hauteur))*q
					demi=Quaternion.IDENTITY.slerp(q,.5)
				a.track_set_key_value(piste,k,q.normalized())
				if autre>=0 and a.track_get_key_count(autre)==a.track_get_key_count(piste):
					a.track_set_key_value(autre,k,demi.normalized())
		# La série locale ne contient généralement que le poignet.
		for doigt: String in ["pouce","index","majeur","annulaire","auriculaire"]:
			for j in range(1,4):
				var chemin := NodePath("Squelette:"+doigt+str(j)+suffixe)
				var i := a.find_track(chemin,Animation.TYPE_ROTATION_3D)
				if i<0:
					i=a.add_track(Animation.TYPE_ROTATION_3D)
					a.track_set_path(i,chemin)
					var modele := repos.find_track(chemin,Animation.TYPE_ROTATION_3D)
					a.rotation_track_insert_key(i,0.,repos.rotation_track_interpolate(modele,0.))
				else:
					for k in a.track_get_key_count(i):
						var q: Quaternion=a.track_get_key_value(i,k)
						var angle := q.angle_to(Quaternion.IDENTITY)
						var maxi := deg_to_rad(85. if j==2 else 72.)
						if angle>maxi: a.track_set_key_value(i,k,Quaternion.IDENTITY.slerp(q,maxi/angle))

static func rituel(source: AnimationLibrary) -> AnimationLibrary:
	if not rituels.has(source):
		var b := AnimationLibrary.new()
		for n: StringName in [&"assis",&"priere"]:
			var a := source.get_animation(n).duplicate() as Animation
			borner(a)
			b.add_animation(n,a)
		rituels[source]=b
	return rituels[source]
