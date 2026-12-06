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
