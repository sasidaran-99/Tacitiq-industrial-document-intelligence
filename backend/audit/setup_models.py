"""Install the pinned MiniLM artifacts. Inference itself is offline."""
import hashlib
from pathlib import Path
import os
import requests

directory=Path(os.getenv("TACITIQ_MODELS","target/core-final"))
directory.mkdir(exist_ok=True,parents=True)
base="https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2/resolve/1110a243fdf4706b3f48f1d95db1a4f5529b4d41/"
for source,digest in [
    ("tokenizer.json","be50c3628f2bf5bb5e3a7f17b1f74611b2561a3a27eeab05e5aa30f411572037"),
    ("onnx/model_quint8_avx2.onnx","b941bf19f1f1283680f449fa6a7336bb5600bdcd5f84d10ddc5cd72218a0fd21")
]:
    dest=directory/Path(source).name
    if dest.exists() and hashlib.sha256(dest.read_bytes()).hexdigest()==digest:
        continue
    response=requests.get(base+source,timeout=120)
    response.raise_for_status()
    if hashlib.sha256(response.content).hexdigest()!=digest:
        raise RuntimeError("Model integrity failure")
    dest.write_bytes(response.content)
