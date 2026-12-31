"""Measure isolated local adapters. Arguments are baseline and current local_model.py."""

from pathlib import Path
import subprocess, sys, time, os, json

out = Path("target/core-final")
assert os.environ.get("AUDIT_LAB") == "final"
results = {}
for label, path in zip(("baseline", "final"), sys.argv[1:], strict=True):

    def cmd(op):
        return [sys.executable, path, op, str(out.resolve())]

    def invoke(op, data):
        start = time.perf_counter()
        result = subprocess.run(
            cmd(op),
            input=json.dumps(data).encode(),
            stdout=subprocess.PIPE,
            check=True,
            timeout=90,
        )
        return round((time.perf_counter() - start) * 1000), json.loads(result.stdout)

    image_ms, result = invoke("ocr", str((out / "inspection.png").resolve()))
    assert "ZETA-81" in result["text"]
    rows = [
        "Inspection report for test pump P-936. Bearing inspection record number "
        + str(i)
        for i in range(32)
    ]
    batch_ms, embeddings = invoke("embed", rows)
    assert len(embeddings) == 32 and all(len(e) == 768 for e in embeddings)
    results[label] = {"ocrMs": image_ms, "batch32Ms": batch_ms}
    if label == "final":
        with subprocess.Popen(
            cmd("serve"), stdin=subprocess.PIPE, stdout=subprocess.PIPE
        ) as proc:
            times = []
            for i in range(4):
                start = time.perf_counter()
                proc.stdin.write(json.dumps(rows).encode() + b"\n")
                proc.stdin.flush()
                assert len(json.loads(proc.stdout.readline())) == 32
                times.append(round((time.perf_counter() - start) * 1000))
            results[label]["pipeBatch32Ms"] = times
            proc.stdin.close()
print(results)
(out / "stages-measure.json").write_text(json.dumps(results, indent=2))
