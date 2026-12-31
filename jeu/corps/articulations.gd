extends RefCounted
## Les os supplémentaires sont frères du bras et de l'avant-bras. Même
## pivot, demi-angle. Les anciens patrons ont seulement les 65 premiers os.
var axes := PackedInt32Array()
var plis := PackedInt32Array()
var mains := PackedInt32Array()
var radius := PackedInt32Array()

func preparer(s: Skeleton3D, maille: MeshInstance3D) -> void:
	var peau := maille.skin.duplicate() as Skin
	for cote: String in ["G","D"]:
		for haut in 2:
			var axe := s.find_bone(("bras" if haut==0 else "avantBras")+cote)
			var nom := ("deltoide" if haut==0 else "coude")+cote
			var os := s.find_bone(nom)
			if os < 0:
				os = s.add_bone(nom)
				s.set_bone_parent(os,s.get_bone_parent(axe))
			s.set_bone_rest(os,s.get_bone_rest(axe))
			s.reset_bone_pose(os)
			if os >= peau.get_bind_count():
				peau.add_bind(os,peau.get_bind_pose(axe))
			axes.append(axe)
			plis.append(os)
		mains.append(s.find_bone("main"+cote))
		radius.append(s.find_bone("radius"+cote))
	maille.skin = peau

func suivre(s: Skeleton3D) -> void:
	for i in 4:
		s.set_bone_pose_rotation(plis[i],Quaternion.IDENTITY.slerp(s.get_bone_pose_rotation(axes[i]),0.5))
	for i in 2:
		var q := s.get_bone_pose_rotation(mains[i])
		s.set_bone_pose_rotation(radius[i],Quaternion(Vector3.UP,0.6*wrapf(2*atan2(q.y,q.w),-PI,PI)))
