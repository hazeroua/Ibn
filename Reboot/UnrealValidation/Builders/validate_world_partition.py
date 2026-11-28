"""Confirme que la conversion de la carte U1 a réellement activé World Partition."""

import unreal


if not unreal.ValidationWorldBuilder.validate_world_partition():
    raise RuntimeError("World Partition n'est pas actif sur la carte U1")
unreal.log("Validation post-conversion World Partition réussie")
