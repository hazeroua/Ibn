class_name Planches
extends Resource
## Des images de même taille rangées ensemble. Le moteur sans fenêtre ne sait pas garder une texture à plusieurs couches :
## on garde les images, et la texture se fabrique à l'ouverture.

@export var images: Array[Image]
@export var infos: Dictionary


func couches() -> Texture2DArray:
	var t := Texture2DArray.new()
	t.create_from_images(images)
	return t


## Volume fait des images `de` à `de + nombre`.
func volume(de := 0, nombre := images.size()) -> ImageTexture3D:
	var t := ImageTexture3D.new()
	var i := images[de]
	t.create(i.get_format(), i.get_width(), i.get_height(), nombre, false, images.slice(de, de + nombre))
	return t
