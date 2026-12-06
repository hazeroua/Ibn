"""Construit les cartes U2 à partir de la source versionnée, sans éditeur interactif."""

import hashlib
import json
from pathlib import Path

import unreal


PROJECT = Path(unreal.Paths.project_dir())
SOURCE = PROJECT / "Data" / "config" / "niveaux.json"
SCRIPT = Path(__file__)
STAMP = PROJECT / "Saved" / "IbnBuilders" / "socle.sha256"
MAPS = ("/Game/Maps/Bootstrap", "/Game/Maps/TerrainTest")


def build() -> None:
    catalog = json.loads(SOURCE.read_text(encoding="utf-8"))
    if catalog.get("schema_version") != 1 or catalog.get("default_level") != "terrain_test":
        raise RuntimeError("Catalogue des niveaux U2 invalide")
    wanted = hashlib.sha256(
        SOURCE.read_bytes() + SCRIPT.read_bytes() + unreal.SystemLibrary.get_engine_version().encode("utf-8")
    ).hexdigest()
    if STAMP.exists() and STAMP.read_text(encoding="ascii") == wanted and all(
        unreal.EditorAssetLibrary.does_asset_exist(name) for name in MAPS
    ):
        unreal.log("Cartes U2 inchangées ; aucune reconstruction.")
        return

    for path in MAPS:
        if unreal.EditorAssetLibrary.does_asset_exist(path):
            if not unreal.EditorLevelLibrary.load_level(path):
                raise RuntimeError(f"Chargement de carte impossible : {path}")
            for actor in unreal.EditorLevelLibrary.get_all_level_actors():
                if not unreal.EditorLevelLibrary.destroy_actor(actor):
                    raise RuntimeError(f"Nettoyage de carte impossible : {path}")
        elif not unreal.EditorLevelLibrary.new_level(path):
            raise RuntimeError(f"Création de carte impossible : {path}")
        if path.endswith("TerrainTest"):
            start = unreal.EditorLevelLibrary.spawn_actor_from_class(
                unreal.PlayerStart, unreal.Vector(0, 0, 250)
            )
            if start is None:
                raise RuntimeError("Point de départ de test absent")
            start.set_actor_label("TerrainTest_Start")
            floor = unreal.EditorLevelLibrary.spawn_actor_from_class(
                unreal.StaticMeshActor, unreal.Vector(0, 0, -50)
            )
            if floor is None:
                raise RuntimeError("Sol de test absent")
            mesh = unreal.load_asset("/Engine/BasicShapes/Cube")
            floor.static_mesh_component.set_static_mesh(mesh)
            # Sol de 2 km : l'horizon de la caméra de mesure reste sur le sol, sans vide sous l'atmosphère.
            floor.set_actor_scale3d(unreal.Vector(2000, 2000, 1))
            floor.set_actor_label("TerrainTest_Floor")
            light = unreal.EditorLevelLibrary.spawn_actor_from_class(
                unreal.DirectionalLight, unreal.Vector(0, 0, 1000)
            )
            if light is None:
                raise RuntimeError("Soleil de test absent")
            # unreal.Rotator prend (roll, pitch, yaw) : nommer les axes évite un soleil couché à l'horizon.
            light.set_actor_rotation(unreal.Rotator(roll=0.0, pitch=-50.0, yaw=30.0), False)
            light.set_actor_label("TerrainTest_Sun")
            light.light_component.set_editor_property("atmosphere_sun_light", True)
            sky = unreal.EditorLevelLibrary.spawn_actor_from_class(
                unreal.SkyAtmosphere, unreal.Vector(0, 0, 0)
            )
            skylight = unreal.EditorLevelLibrary.spawn_actor_from_class(
                unreal.SkyLight, unreal.Vector(0, 0, 0)
            )
            if sky is None or skylight is None:
                raise RuntimeError("Atmosphère de test absente")
            sky.set_actor_label("TerrainTest_Atmosphere")
            skylight.set_actor_label("TerrainTest_SkyLight")
        if not unreal.EditorLevelLibrary.save_current_level():
            raise RuntimeError(f"Sauvegarde de carte impossible : {path}")
    STAMP.parent.mkdir(parents=True, exist_ok=True)
    STAMP.write_text(wanted, encoding="ascii")
    unreal.log("Cartes U2 construites et sauvegardées.")


build()
