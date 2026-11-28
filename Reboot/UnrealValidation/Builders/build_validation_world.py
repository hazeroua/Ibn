"""Construit entièrement la carte U1 sans fenêtre et sans ressource tierce."""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path

import unreal


TEXTURE_SIZE = 2048
GENERATED_ROOT = "/Game/Generated"


def _write_tga(path: Path) -> None:
    """Écrit une texture sable BGRA 2K déterministe, non téléchargée."""
    path.parent.mkdir(parents=True, exist_ok=True)
    header = struct.pack("<BBBHHBHHHHBB", 0, 0, 2, 0, 0, 0, 0, 0, TEXTURE_SIZE, TEXTURE_SIZE, 32, 0x20)
    with path.open("wb") as stream:
        stream.write(header)
        row = bytearray(TEXTURE_SIZE * 4)
        for y in range(TEXTURE_SIZE):
            for x in range(TEXTURE_SIZE):
                wave = math.sin(x * 0.031 + math.sin(y * 0.009) * 2.0)
                grain = ((x * 73856093) ^ (y * 19349663) ^ 109) & 15
                red = max(0, min(255, int(176 + wave * 15 + grain)))
                green = max(0, min(255, int(119 + wave * 10 + grain // 2)))
                blue = max(0, min(255, int(64 + wave * 6)))
                offset = x * 4
                row[offset : offset + 4] = bytes((blue, green, red, 255))
            stream.write(row)


def _create_material() -> None:
    project_saved = Path(unreal.Paths.project_saved_dir())
    source = project_saved / "U1Generated" / "procedural_sand_2k.tga"
    _write_tga(source)
    asset_tools = unreal.AssetToolsHelpers.get_asset_tools()
    task = unreal.AssetImportTask()
    task.filename = str(source)
    task.destination_path = GENERATED_ROOT
    task.destination_name = "T_ProceduralSand_2K"
    task.automated = True
    task.replace_existing = True
    task.save = True
    asset_tools.import_asset_tasks([task])
    texture = unreal.load_asset(f"{GENERATED_ROOT}/T_ProceduralSand_2K")
    if texture is None:
        raise RuntimeError("L'import de la texture procédurale 2K a échoué")

    material_path = f"{GENERATED_ROOT}/M_ProceduralSand"
    if unreal.EditorAssetLibrary.does_asset_exist(material_path):
        unreal.EditorAssetLibrary.delete_asset(material_path)
    material = asset_tools.create_asset("M_ProceduralSand", GENERATED_ROOT, unreal.Material, unreal.MaterialFactoryNew())
    if material is None:
        raise RuntimeError("La création du matériau procédural a échoué")
    sample = unreal.MaterialEditingLibrary.create_material_expression(material, unreal.MaterialExpressionTextureSample, -360, 0)
    sample.texture = texture
    roughness = unreal.MaterialEditingLibrary.create_material_expression(material, unreal.MaterialExpressionConstant, -360, 180)
    roughness.r = 0.92
    unreal.MaterialEditingLibrary.connect_material_property(sample, "RGB", unreal.MaterialProperty.MP_BASE_COLOR)
    unreal.MaterialEditingLibrary.connect_material_property(roughness, "", unreal.MaterialProperty.MP_ROUGHNESS)
    unreal.MaterialEditingLibrary.recompile_material(material)
    unreal.EditorAssetLibrary.save_loaded_asset(material, only_if_is_dirty=False)


def main() -> None:
    _create_material()
    if not unreal.ValidationWorldBuilder.build_validation_world():
        raise RuntimeError("Le constructeur C++ du monde U1 a échoué")
    if not unreal.EditorAssetLibrary.save_directory(GENERATED_ROOT, only_if_is_dirty=False, recursive=True):
        raise RuntimeError("La sauvegarde des assets générés a échoué")
    manifest = {
        "schema_version": 1,
        "seed": 109,
        "landscape": {
            "vertex_count": 2017,
            "vertex_spacing_m": 2,
            "side_m": 4032,
            "components": 256,
            "world_partition_required": True,
        },
        "rocks": {"instances": 1000, "component": "HISM"},
        "particles": {"system": "Niagara", "deterministic_seed_offset": 109},
        "texture": {"size": [2048, 2048], "origin": "procedural", "third_party": False},
    }
    manifest_path = Path(unreal.Paths.project_saved_dir()) / "U1Generated" / "build-manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    unreal.log(f"Manifeste U1 écrit : {manifest_path}")


main()
