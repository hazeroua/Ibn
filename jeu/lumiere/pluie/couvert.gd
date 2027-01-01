extends Jour
## La même horloge et la même palette que Lumiere. La lumière directe,
## l'exposition, les rebonds sur la chaux et le ciel lisent le même jour.
var voile := 0.


func calculer(h: float) -> void:
	super.calculer(h)
	if voile<=0.:
		return
	var diurne := 1.-nuit
	var niveau := .058+.942*diurne
	var gris := Color(.40,.48,.56)*niveau
	var trouee := 1.-voile
	force *= trouee
	astre *= trouee
	soleil *= trouee
	halo *= trouee
	etoiles *= trouee
	# Temps.palette applique encore l'assombrissement des cumulus du front.
	zenith = zenith.lerp(gris*.61,voile)
	milieu = milieu.lerp(gris*.83,voile)
	horizon = horizon.lerp(gris*1.12,voile)
	nuage = nuage.lerp(gris*1.33,voile)
	dessous = dessous.lerp(gris*.8,voile)
	ciel = ciel.lerp(Color(.46,.575,.71),voile)
	sol = sol.lerp(Color(.24,.245,.26),voile)
	hemi *= 1.+.26*voile*diurne
	brume *= 1.+3.*voile
