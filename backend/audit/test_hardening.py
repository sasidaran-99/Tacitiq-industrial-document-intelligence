"""Checks on private captures from harden.py. No dependency on live credentials."""

from pathlib import Path
import json, unittest


def load(phase):
    return json.loads(
        (
            Path(__file__).resolve().parents[1]
            / "target/core-final"
            / (phase + "-measure.json")
        ).read_text()
    )


class HardeningEvidence(unittest.TestCase):
    def test_manual_pages(self):
        d = load("manual2")
        self.assertEqual(len(d), 2)
        for row in d.values():
            self.assertEqual(len(row["checks"]["1"]), 5)
            self.assertEqual(row["checks"]["1"], row["checks"]["3"])
            self.assertEqual(row["checks"]["4"], "text recovered")

    def test_boundaries(self):
        self.assertEqual(load("checks")["privacy"], [404, 404, 403, 404])
        self.assertEqual(load("checks")["unboundGateway"], 403)
        self.assertTrue(load("safety")["blockedEmbeddedInstruction"])
        self.assertIn(load("safety")["refreshAsAccess"], [401, 403])

    def test_history(self):
        result = load("checks")
        self.assertEqual(
            result["band"],
            ["NORMAL", "CRITICAL", "CRITICAL", "CRITICAL", "WARNING", "NORMAL"],
        )
        self.assertTrue(result["review"])
        self.assertEqual(result["rca"], "offline")

    def test_versions(self):
        result = load("checks")
        self.assertTrue(
            result["deletion"] and result["conflicts"] and result["repeatFields"]
        )
        self.assertIn("85 C", result["revision"])
        self.assertNotIn("81 C", result["revision"])

    def test_restart(self):
        self.assertEqual(load("resume")["chunks"], 1)
        self.assertGreaterEqual(load("resume")["retried"], 2)
        self.assertEqual(load("queue")["id"], load("recover")["recovered"])

    def test_pump(self):
        self.assertEqual(load("pump")["mode"], "offline")
        self.assertTrue(all(load("pump")["checks"].values()))
        self.assertEqual(load("pump")["unknownSerial"], "insufficient evidence")

    def test_projection(self):
        data = load("settled")
        self.assertEqual(data["pending"], "0")
        self.assertEqual(data["sqlSources"], data["neoSources"])
        for k in ["orphanFacts", "duplicateEdges"]:
            self.assertTrue(data[k].endswith("\n0"))

    def test_concurrent(self):
        self.assertEqual(load("load")["rows"], "72|72")


if __name__ == "__main__":
    unittest.main(verbosity=2)
