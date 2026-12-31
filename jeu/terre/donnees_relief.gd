class_name DonneesRelief
extends Resource
## Le relief fabriqué : hauteurs en mètres tous les 1,95 m, et ses cartes. Voir outils/fabriquer_relief.gd.

const DEMI := 2000.0
const CASES := 2048
const COTE := CASES + 1
const PAS := 2.0 * DEMI / CASES

@export var hauteurs: PackedFloat32Array
## Normales x et z codées signe × racine, creux signé, poids de montagne.
@export var normales: Image
## Rouge : distance à la piste ; vert : distance au bord de parcelle ; bleu : culture et sens des rangs ; alpha : sel.
@export var sols: Image
## Un point sur deux. Rouge : sable ; vert : roche ; bleu : herbe ; alpha : humidité.
@export var milieux: Image
## Hauteur la plus basse et la plus haute de chaque carreau de 125 m, 32 x 32.
@export var bornes: PackedVector2Array


## Hauteur exacte, sur les mêmes triangles que la collision et l'image.
func hauteur(x: float, z: float) -> float:
	var fx := clampf((x + DEMI) / PAS, 0.0, CASES - 0.0001)
	var fz := clampf((z + DEMI) / PAS, 0.0, CASES - 0.0001)
	var i := int(fx)
	var j := int(fz)
	var u := fx - i
	var v := fz - j
	var k := j * COTE + i
	var b := hauteurs[k + 1]
	var c := hauteurs[k + COTE]
	if u + v < 1.0:
		var a := hauteurs[k]
		return a + (b - a) * u + (c - a) * v
	var d := hauteurs[k + COTE + 1]
	return d + (c - d) * (1.0 - u) + (b - d) * (1.0 - v)
