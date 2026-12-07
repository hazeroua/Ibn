import json
import tempfile
import unittest
from pathlib import Path

from synchroniser_ressources import sync
from valider_sources import validate


class SourceContractTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary = tempfile.TemporaryDirectory()
        self.root = Path(self.temporary.name)
        (self.root / "Data" / "config").mkdir(parents=True)
        (self.root / "Data" / "budgets").mkdir()
        (self.root / "Data" / "mesures").mkdir()
        self.write("config/niveaux.json", {
            "schema_version": 1,
            "default_level": "test",
            "levels": [{"id": "test", "map": "/Game/Maps/Test"}],
        })
        self.write("budgets/test.json", {
            "schema_version": 1,
            "level": "test",
            "frame_p99_ms": 16.6,
            "frame_max_ms": 50,
            "collision_misses": 0,
        })
        self.write("mesures/test.json", {
            "schema_version": 1,
            "level": "test",
            "points_de_vue": [{"id": "vue", "position_m": [0, 0], "hauteur_sol_m": 2, "cible_m": [0, 10],
                               "cible_hauteur_sol_m": 0, "prechauffage_s": 1, "duree_s": 2}],
        })
        self.write("ressources.json", {"schema_version": 1, "resources": []})
        self.write("ressources.lock.json", {"schema_version": 1, "resources": []})

    def tearDown(self) -> None:
        self.temporary.cleanup()

    def write(self, name: str, data: dict) -> None:
        (self.root / "Data" / name).write_text(json.dumps(data), encoding="utf-8")

    def test_invalid_catalog_fails_before_unreal(self) -> None:
        self.write("config/niveaux.json", {
            "schema_version": 1,
            "default_level": "missing",
            "levels": [{"id": "test", "map": "/Game/Maps/Test"}],
        })
        with self.assertRaisesRegex(ValueError, "défaut"):
            validate(self.root)

    def test_valid_sources_pass(self) -> None:
        validate(self.root)

    def test_route_too_short_fails(self) -> None:
        self.write("mesures/test.json", {
            "schema_version": 1,
            "level": "test",
            "points_de_vue": [{"id": "vue", "position_m": [0, 0], "hauteur_sol_m": 2, "cible_m": [0, 10],
                               "cible_hauteur_sol_m": 0, "prechauffage_s": 1, "duree_s": 2}],
            "parcours": {"points_m": [[0, 0], [100, 0]], "vitesse_m_s": 70, "duree_max_s": 10, "distance_min_m": 500},
        })
        with self.assertRaisesRegex(ValueError, "distance minimale"):
            validate(self.root)

    def test_incomplete_schema_2_budget_fails(self) -> None:
        self.write("budgets/test.json", {"schema_version": 2, "level": "test", "frame_p99_ms": 16.6, "frame_max_ms": 50, "collision_misses": 0})
        with self.assertRaisesRegex(ValueError, "gpu_p99_ms"):
            validate(self.root)

    def test_asset_path_cannot_escape_resource_directory(self) -> None:
        self.write("ressources.json", {"schema_version": 1, "resources": [{
            "id": "escape", "source_type": "cc0", "path": "../outside",
            "license_page": "https://example.org/license", "url": "https://example.org/file",
        }]})
        self.write("ressources.lock.json", {"schema_version": 1, "resources": [{
            "id": "escape", "sha256": "0" * 64,
        }]})
        with self.assertRaisesRegex(ValueError, "Chemin"):
            sync(self.root)


if __name__ == "__main__":
    unittest.main()
