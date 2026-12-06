"""Tests statiques de la porte U1, exécutables sans Unreal Engine."""

from __future__ import annotations

import json
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[3]
PROJECT = ROOT / "Reboot" / "UnrealValidation"


class U1ContractTests(unittest.TestCase):
    def test_versions_are_pinned(self) -> None:
        versions = json.loads((ROOT / "Tools" / "versions.json").read_text(encoding="utf-8"))
        self.assertEqual(versions["unreal_engine"]["version"], "5.8.4")
        for section in ("powershell", "python", "git", "git_lfs", "blender"):
            self.assertRegex(versions["tools"][section]["version"], r"^\d+\.\d+")

    def test_landscape_contract_is_honest_and_valid(self) -> None:
        manifest_source = (PROJECT / "Builders" / "build_validation_world.py").read_text(encoding="utf-8")
        self.assertIn('"vertex_count": 2017', manifest_source)
        self.assertIn('"vertex_spacing_m": 2', manifest_source)
        self.assertIn('"side_m": 4032', manifest_source)
        self.assertEqual((2017 - 1) * 2, 4032)

    def test_runtime_probe_has_fixed_capacity(self) -> None:
        header = (PROJECT / "Source" / "UnrealValidation" / "Public" / "ValidationProbe.h").read_text(encoding="utf-8")
        implementation = (PROJECT / "Source" / "UnrealValidation" / "Private" / "ValidationProbe.cpp").read_text(encoding="utf-8")
        self.assertIn("MaxFrameSamples = 32768", header)
        self.assertIn("SetNumUninitialized(MaxFrameSamples)", implementation)
        sample_body = implementation.split("void AValidationProbe::SampleFrame", 1)[1].split("void AValidationProbe::SampleMemory", 1)[0]
        self.assertNotRegex(sample_body, r"\.Add\(|FString|NewObject|SpawnActor|SaveString")

    def test_world_partition_is_verified_after_conversion(self) -> None:
        pipeline = (PROJECT / "valider.ps1").read_text(encoding="utf-8")
        builder = (PROJECT / "Source" / "UnrealValidationEditor" / "Private" / "ValidationWorldBuilder.cpp").read_text(encoding="utf-8")
        self.assertIn("validate_world_partition.py", pipeline)
        self.assertIn("GetWorldPartition() == nullptr", builder)

    def test_failed_combination_does_not_abort_matrix(self) -> None:
        validator = (PROJECT / "Validation" / "validate_report.py").read_text(encoding="utf-8")
        summarizer = (PROJECT / "Validation" / "summarize_results.py").read_text(encoding="utf-8")
        self.assertNotIn('raise SystemExit("; ".join(report["validation_failures"]))', validator)
        self.assertIn("functional_validation_passed", summarizer)
        self.assertIn("performance_within_reference", summarizer)
        self.assertIn('glob("*/verdict.json")', summarizer)
        self.assertNotIn("aucune combinaison ne respecte les budgets U1", summarizer)
        pipeline = (PROJECT / "valider.ps1").read_text(encoding="utf-8")
        self.assertIn("TimeoutSeconds 180", pipeline)
        self.assertIn("external_validation_passed = $false", pipeline)

    def test_measurement_thresholds_are_strict(self) -> None:
        validator = (PROJECT / "Validation" / "validate_report.py").read_text(encoding="utf-8")
        for contract in ("16.6", "frames_over_50_ms", "collision_misses", '"0x8086"', "1920", "1080"):
            self.assertIn(contract, validator)

    def test_performance_diagnostic_does_not_block_functional_validation(self) -> None:
        script = PROJECT / "Validation" / "summarize_results.py"
        with tempfile.TemporaryDirectory() as temporary:
            reports = Path(temporary)
            combination = reports / "C-TSR-50"
            combination.mkdir()
            verdict = {
                "profile": "C", "upscaler": "TSR", "screen_percentage": 50,
                "frame_time_p99_ms": 24.0, "gpu_time_p99_ms": 18.0, "frame_time_max_ms": 60.0,
                "ram_peak_bytes": 2**30, "vram_peak_bytes": 2**30,
                "external_validation_passed": True, "performance_within_reference": False,
            }
            (combination / "verdict.json").write_text(json.dumps(verdict), encoding="utf-8")
            completed = subprocess.run([sys.executable, str(script), str(reports)], capture_output=True, text=True, check=False)
            self.assertEqual(completed.returncode, 0, completed.stderr)
            self.assertIn("hors repères", (reports / "comparison.md").read_text(encoding="utf-8"))
            verdict["external_validation_passed"] = False
            (combination / "verdict.json").write_text(json.dumps(verdict), encoding="utf-8")
            completed = subprocess.run([sys.executable, str(script), str(reports)], capture_output=True, text=True, check=False)
            self.assertNotEqual(completed.returncode, 0)

    def test_codex_and_claude_skills_are_preserved(self) -> None:
        for skill in ("nouvelle-fonctionnalite", "unreal-cpp", "valider"):
            self.assertTrue((ROOT / ".agents" / "skills" / skill / "SKILL.md").is_file())
            self.assertTrue((ROOT / ".claude" / "skills" / skill / "SKILL.md").is_file())

    def test_no_personal_paths_or_forbidden_markers(self) -> None:
        scan_roots = (ROOT / "Tools", PROJECT / "Source", PROJECT / "Builders")
        patterns = re.compile(r"/Users/(?!Shared(?:/|$))[^/<]+|C:\\Users\\[^\\<]+|\b(TODO|FIXME|HACK)\b", re.IGNORECASE)
        text_suffixes = {".md", ".json", ".ps1", ".py", ".cpp", ".h", ".cs", ".ini", ".command", ".uproject"}
        offenders = []
        for scan_root in scan_roots:
            for path in scan_root.rglob("*"):
                if not path.is_file() or path.suffix not in text_suffixes:
                    continue
                relative = path.relative_to(ROOT).as_posix()
                if patterns.search(path.read_text(encoding="utf-8-sig", errors="replace")):
                    offenders.append(relative)
        self.assertEqual(offenders, [])


if __name__ == "__main__":
    unittest.main()
