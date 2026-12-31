"""Private CPU adapter. No network or user-provided scripts."""
import sys, json, hashlib
from pathlib import Path

from functools import lru_cache

@lru_cache(maxsize=1)
def encoder():
    import numpy as np
    import onnxruntime as ort
    from tokenizers import Tokenizer
    model = Path(sys.argv[2])
    tokenizer = model / "tokenizer.json"
    weights = model / "model_quint8_avx2.onnx"
    for file, expected in [(tokenizer,"be50c3628f2bf5bb5e3a7f17b1f74611b2561a3a27eeab05e5aa30f411572037"),
                            (weights,"b941bf19f1f1283680f449fa6a7336bb5600bdcd5f84d10ddc5cd72218a0fd21")]:
        if hashlib.sha256(file.read_bytes()).hexdigest()!=expected:
            raise ValueError("Model integrity failure")
    tok=Tokenizer.from_file(str(tokenizer))
    tok.enable_padding()
    tok.enable_truncation(max_length=256)
    opts=ort.SessionOptions()
    opts.intra_op_num_threads=2
    opts.inter_op_num_threads=1
    session=ort.InferenceSession(str(weights),opts,providers=["CPUExecutionProvider"])
    return tok,session

def embed(texts):
    import numpy as np
    tok,session=encoder()
    result=[]
    for start in range(0,len(texts),8):
        encoded=tok.encode_batch(texts[start:start+8])
        ids=np.array([e.ids for e in encoded],dtype=np.int64)
        mask=np.array([e.attention_mask for e in encoded],dtype=np.int64)
        states=session.run(None,dict(input_ids=ids,attention_mask=mask,token_type_ids=np.zeros_like(ids)))[0]
        pooled=(states*mask[:,:,None]).sum(axis=1)/mask.sum(axis=1,keepdims=True)
        pooled/=np.linalg.norm(pooled,axis=1,keepdims=True)
        # Existing pgvector schema is 768-wide. Zero padding preserves cosine similarity.
        result.extend(np.pad(pooled,((0,0),(0,384))).tolist())
    return result

def recognize(path):
    from rapidocr_onnxruntime import RapidOCR
    engine=RapidOCR(intra_op_num_threads=2,inter_op_num_threads=1)
    lines,_=engine(path)
    if not lines:
        raise ValueError("No text recognized")
    # Group tokens on the same baseline. Keep column boundaries for review.
    rows=[]
    for box,word,confidence in sorted(lines,key=lambda v:sum(p[1] for p in v[0])/4):
        y=sum(p[1] for p in box)/4
        height=max(p[1] for p in box)-min(p[1] for p in box)
        if not rows or abs(rows[-1][0]-y)>0.52*height:
            rows.append((y,[]))
        rows[-1][1].append((min(p[0] for p in box),word))
    return dict(text="\n".join(" | ".join(word for x,word in sorted(row)) for _,row in rows),
                confidence=sum(float(line[2]) for line in lines)/len(lines))

if __name__=="__main__":
    if sys.argv[1]=="serve":
        for line in sys.stdin.buffer:
            print(json.dumps(embed(json.loads(line)), allow_nan=False),flush=True)
        sys.exit(0)
    data=json.loads(sys.stdin.buffer.read())
    result=embed(data) if sys.argv[1]=="embed" else recognize(data)
    print(json.dumps(result,allow_nan=False))
