"""Construit le niveau d'essai U4 et installe les assets de mannequin du moteur."""

import hashlib
import json
import shutil
from pathlib import Path

import unreal


PROJECT = Path(unreal.Paths.project_dir())
ENGINE = Path(unreal.Paths.engine_dir()).parent
SOURCE = ENGINE / "Templates" / "TemplateResources" / "High" / "Characters" / "Content" / "Mannequins"
DESTINATION = PROJECT / "Content" / "Characters" / "Mannequins"
LEVEL = "/Game/Maps/JoueurTest"
SCRIPT = Path(__file__)
STAMP = PROJECT / "Saved" / "IbnBuilders" / "joueur.sha256"


def files():
    if not SOURCE.is_dir():
        raise RuntimeError(f"Mannequins UE 5.8 absents : {SOURCE}")
    chosen = []
    for folder in ("Meshes", "Materials", "Textures"):
        chosen.extend(sorted((SOURCE / folder).rglob("*.uasset")))
    chosen.append(SOURCE / "Rigs" / "PA_Mannequin.uasset")
    chosen.extend(p for p in sorted((SOURCE / "Anims" / "Unarmed").rglob("*.uasset")) if not p.name.startswith("ABP_"))
    for path in chosen:
        if not path.is_file():
            raise RuntimeError(f"Asset UE manquant : {path}")
    return chosen


def install_assets(selected):
    for source in selected:
        target = DESTINATION / source.relative_to(SOURCE)
        if not identical(source, target):
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(source, target)
    for asset in (
        "/Game/Characters/Mannequins/Meshes/SKM_Manny_Simple",
        "/Game/Characters/Mannequins/Anims/Unarmed/BS_Idle_Walk_Run",
        "/Game/Characters/Mannequins/Anims/Unarmed/Jump/MM_Jump",
        "/Game/Characters/Mannequins/Anims/Unarmed/Jump/MM_Fall_Loop",
    ):
        if unreal.load_asset(asset) is None:
            raise RuntimeError(f"Asset UE non chargeable : {asset}")


def identical(source, target):
    if not target.is_file() or source.stat().st_size != target.stat().st_size:
        return False
    with source.open("rb") as original, target.open("rb") as generated:
        while True:
            a, b = original.read(1024 * 1024), generated.read(1024 * 1024)
            if a != b:
                return False
            if not a:
                return True


def cube(actors, mesh, name, location, scale, pitch=0.0):
    actor = actors.spawn_actor_from_class(unreal.StaticMeshActor, unreal.Vector(*location))
    if actor is None:
        raise RuntimeError(f"Obstacle absent : {name}")
    actor.static_mesh_component.set_static_mesh(mesh)
    actor.set_actor_scale3d(unreal.Vector(*scale))
    if pitch:
        actor.set_actor_rotation(unreal.Rotator(roll=0.0, pitch=pitch, yaw=0.0), False)
    actor.set_actor_label(name)


def build():
    catalog = json.loads((PROJECT / "Data/config/niveaux.json").read_text(encoding="utf-8"))
    if not any(item["id"] == "joueur_test" and item["map"] == LEVEL for item in catalog["levels"]):
        raise RuntimeError("joueur_test absent du catalogue")
    selected = files()
    digest = hashlib.sha256()
    digest.update(SCRIPT.read_bytes())
    digest.update((PROJECT / "Data/joueur/parametres.json").read_bytes())
    digest.update(unreal.SystemLibrary.get_engine_version().encode("utf-8"))
    for path in selected:
        digest.update(str(path.relative_to(SOURCE)).encode("utf-8"))
        with path.open("rb") as asset:
            for block in iter(lambda: asset.read(1024 * 1024), b""):
                digest.update(block)
    wanted = digest.hexdigest()
    if STAMP.is_file() and STAMP.read_text(encoding="ascii") == wanted and unreal.EditorAssetLibrary.does_asset_exist(LEVEL) and all(
        identical(path, DESTINATION / path.relative_to(SOURCE)) for path in selected
    ):
        unreal.log("Joueur U4 inchangé ; aucune reconstruction.")
        return
    install_assets(selected)
    if unreal.EditorAssetLibrary.does_asset_exist(LEVEL):
        if not unreal.EditorLevelLibrary.load_level(LEVEL):
            raise RuntimeError("Chargement de joueur_test impossible")
        for actor in unreal.EditorLevelLibrary.get_all_level_actors():
            if not unreal.EditorLevelLibrary.destroy_actor(actor):
                raise RuntimeError("Nettoyage de joueur_test impossible")
    elif not unreal.EditorLevelLibrary.new_level(LEVEL):
        raise RuntimeError("Création de joueur_test impossible")
    actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    mesh = unreal.load_asset("/Engine/BasicShapes/Cube")
    if mesh is None:
        raise RuntimeError("Cube de test absent")
    cube(actors, mesh, "Sol", (0, 0, -50), (2000, 2000, 1))
    cube(actors, mesh, "Rampe", (900, 1300, 170), (8, 3, 0.4), 25)
    for index in range(5):
        height = (index + 1) * 24
        cube(actors, mesh, f"Marche_{index}", (0, 700 + index * 115, height / 2), (3, 1, height / 100))
    for index in range(12):
        x = -1200 + (index % 4) * 230
        y = -700 + (index // 4) * 220
        cube(actors, mesh, f"Obstacle_{index}", (x, y, 80), (0.8, 0.8, 1.6))
    start = actors.spawn_actor_from_class(unreal.PlayerStart, unreal.Vector(-1600, 0, 140))
    if start is None:
        raise RuntimeError("Point de départ U4 absent")
    start.set_actor_label("Depart_Joueur")
    light = actors.spawn_actor_from_class(unreal.DirectionalLight, unreal.Vector(0, 0, 1000))
    if light is None:
        raise RuntimeError("Soleil U4 absent")
    light.set_actor_rotation(unreal.Rotator(roll=0.0, pitch=-50.0, yaw=30.0), False)
    light.light_component.set_editor_property("atmosphere_sun_light", True)
    actors.spawn_actor_from_class(unreal.SkyAtmosphere, unreal.Vector(0, 0, 0))
    actors.spawn_actor_from_class(unreal.SkyLight, unreal.Vector(0, 0, 0))
    if not unreal.EditorLevelLibrary.save_current_level():
        raise RuntimeError("Sauvegarde de joueur_test impossible")
    STAMP.parent.mkdir(parents=True, exist_ok=True)
    STAMP.write_text(wanted, encoding="ascii")
    unreal.log("Joueur U4 et assets Manny construits.")


build()
