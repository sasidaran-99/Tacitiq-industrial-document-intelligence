"""Assertions on real API, SQL and Cypher results. No network stubs."""

import json
from pathlib import Path
import unittest

folder = Path(__file__).resolve().parents[1] / "target/core-final"


def capture(name):
    return json.loads((folder / (name + ".json")).read_text(encoding="utf8"))


class Evidence(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.run_data = capture("fixed")
        cls.restart = capture("restart")

    def test_document(self):
        manual, record, sop, sheet, scan, bad, empty, duplicate = self.run_data["docs"]
        for doc in (manual, record, sop, sheet, duplicate):
            self.assertTrue(doc["stored"])
            self.assertEqual(doc["embeddingStatus"], "DONE")
        self.assertEqual(manual["extractedTags"], "P-786")
        self.assertEqual(manual["extractedFailureModes"], "Rotor rub")
        self.assertEqual(manual["extractedProcedures"], "SOP-ORBIT-84")
        self.assertEqual(manual["fields"]["maintenanceInterval"], "43 days")
        self.assertEqual(record["extractedWorkOrders"], "WO-783458")
        self.assertEqual(sheet["extractedTags"], "P-1010")
        self.assertEqual(sheet["relatedAssets"], [])
        for failed in (scan, bad):
            self.assertEqual(failed["embeddingStatus"], "FAILED")
            self.assertFalse(failed["extractedTags"])
        self.assertEqual(empty["http"], 400)

    def test_access(self):
        r = self.run_data
        self.assertEqual((r["unauthorized"], r["lowerRole"]), (403, 403))
        self.assertEqual(
            (r["refresh"], r["logout"], r["refreshAfterLogout"]), (200, 200, 401)
        )
        self.assertEqual(r["emptyChat"], 400)

    def test_assets(self):
        r = self.run_data
        self.assertEqual(
            (r["registration"], r["duplicate"], r["badScore"]), (200, 409, 400)
        )
        self.assertIn("manual.pdf|DONE|1|1", r["after"]["rows"])
        self.assertEqual(r["negativePoints"], 400)
        normal, degraded = r["samples"]
        self.assertEqual([normal[0], degraded[0]], [0.96, 0.58])
        for metric in ("temperature", "vibration"):
            self.assertLess(
                max(s[metric] for s in normal[1]), min(s[metric] for s in degraded[1])
            )

    def test_retrieval(self):
        r = self.run_data
        self.assertEqual(r["after"]["chunks"], "5|0")
        self.assertEqual(r["search"]["unrecorded99"], [])
        self.assertEqual(len(r["search"]["QZ84"]), 2)
        for hit in r["search"]["QZ84"]:
            self.assertIn("QZ84", hit["content"])
            self.assertEqual(hit["method"], "text")

    def test_relationships(self):
        r = self.run_data
        self.assertEqual(r["unknown"]["nodes"], 0)
        for view in ("overview", "tagGraph"):
            self.assertEqual([r[view][k] for k in ("duplicates", "dangling")], [0, 0])
        lines = r["neoEvidence"].splitlines()[1:]
        self.assertEqual(len(lines), 12)
        self.assertTrue(all(line.endswith(", 1") for line in lines))
        for target in ("P-786", "SOP-ORBIT-84", "Rotor rub"):
            self.assertTrue(
                any("manual.pdf" in line and target in line for line in lines)
            )

    def test_answer_support(self):
        answers = list(self.run_data["chat"].values())
        self.assertEqual(len(answers), 8)
        for answer, word in zip(
            answers,
            (
                "137 L/min",
                "SOP-ORBIT-84",
                "simulated",
                "Rotor rub",
                "ZETA-43",
                "REFERENCES",
                "not registered",
                "0.58",
            ),
        ):
            self.assertIn(word, answer)
        self.assertNotIn("137 L/min", answers[6])
        self.assertIn(self.run_data["docs"][0]["id"], answers[0])

    def test_restart(self):
        r, after = self.run_data, self.restart
        for key in ("rows", "assets", "chunks", "files", "neo"):
            self.assertEqual(r["after"][key], after["before"][key])
        self.assertTrue(all(after["before"]["files"].values()))
        for key in ("pgEvidence", "neoEvidence", "search"):
            self.assertEqual(r[key], after[key])
        self.assertIn("137 L/min", next(iter(after["chat"].values())))


if __name__ == "__main__":
    unittest.main(verbosity=2)
