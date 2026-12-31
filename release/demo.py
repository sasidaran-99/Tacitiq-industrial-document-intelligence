"""Controlled LAB measurements only. Run each stage against stack.py's project."""
from datetime import datetime, timezone, timedelta
import os, sys, time, requests, json, uuid
from reportlab.pdfgen.canvas import Canvas
from PIL import Image, ImageFont, ImageDraw
from stack import compose, config, sql, work

if not __debug__:
    raise RuntimeError("Assertions must be enabled")
stage, = sys.argv[1:]
cfg = config()
port = cfg["UI_PORT"]
binding = compose("port","frontend","80",capture=True).strip()
assert binding == "127.0.0.1:"+port
url = "http://127.0.0.1:"+port+"/api/"
s = requests.Session()
s.trust_env = False

def call(path, body=None, method=None, expected=None, **kw):
    response = s.request(method or ("POST" if body is not None or kw else "GET"),
                         url+path, json=body, timeout=100, allow_redirects=False, **kw)
    if expected:
        assert response.status_code in expected,(path,response.status_code)
        return
    assert 200 <= response.status_code < 300,(path,response.status_code)
    return response.json() if response.content else None

call("assets",expected=[401,403])
token = call("auth/login",dict(email=cfg["TACITIQ_TEST_EMAIL"],password=cfg["TACITIQ_TEST_PASSWORD"]))
s.headers["Authorization"]="Bearer "+token["accessToken"]
tag = "P-897"
asset = next((a for a in call("assets") if a["tagNumber"]==tag),None)
if not asset and stage=="register":
    asset=call("assets",dict(tagNumber=tag,assetType="Pump",plantArea="Audit",criticality="HIGH",
                             installationDate="2025-01-01",healthScore=.96,oemModel="Delta 920"))
assert asset and asset["plantArea"]=="Audit"
p="assets/"+asset["id"]+"/"
if stage=="register":
    limits={k:dict(unit=u,warning=w,critical=c,lower=w>c,component=part)
            for k,u,w,c,part in [("temperature","C",70,80,"Bearing"),
                                 ("vibration","mm/s",4,7,"Bearing"),("flow","m3/h",100,70,"Impeller")]}
    print(tag,call(p+"limits",limits,"PUT")["status"])

def upload(name,kind):
    return call("documents/upload",files={"file":(name,(work/name).read_bytes()),"docType":(None,kind)})["id"]

def wait_for(check):
    for _ in range(180):
        if check():
            return
        time.sleep(1)
    raise RuntimeError("Timed out waiting for "+check.__name__)

def graph():
    result=compose("exec","-T","neo4j","sh","-c",
                   'export NEO4J_PASSWORD="$(printenv NEO4J_AUTH | cut -d/ -f2)"; cypher-shell -u neo4j --format plain',
                   data="MATCH (d:Document)-[:ASSERTS]->(e:Evidence)-[:OBSERVED_IN]->(:Asset {tagNumber:'P-897'}) RETURN d.title,e.field,e.value;",capture=True)
    return "F42" in result and "80" in result

if stage=="documents":
    c=Canvas(str(work/"manual.pdf"),invariant=1)
    for i,line in enumerate(["Pump P-897 equipment manual","Manufacturer: North Works","Model: Delta 920",
                             "Temperature limit: 80 C","Capacity: 139 L/min","Pressure limit: 9 bar","Maintenance interval: 60 days"]):
        c.drawString(45,760-i*23,line)
    c.save()
    if not (work/"scan.pdf").exists():
        image=Image.new("RGB",(1600,640),"white")
        lines=["Inspection report","Pump P-897","Model: Delta 920","Component: Bearing",
               "Fault code: F42","Symptom: Elevated vibration","Procedure: Check the inspection record ZETA-81"]
        font=ImageFont.truetype(os.getenv("DEMO_FONT","arial.ttf" if os.name=="nt" else "DejaVuSans.ttf"),54)
        ImageDraw.Draw(image).multiline_text((60,45),"\n".join(lines),font=font,fill="black",spacing=21)
        image.save(work/"scan.pdf",resolution=170.0)
    for name,kind in [("manual.pdf","MANUAL"),("scan.pdf","OTHER")]:
        did=upload(name,kind)
        def indexed():
            status=call("documents/"+did)["embeddingStatus"]
            assert status!="FAILED",name
            return status=="DONE"
        wait_for(indexed)
        assert upload(name,kind)==did
        (work/(name+".id")).write_text(did)
        print(name,"DONE",flush=True)

if stage in ("documents","verify"):
    hits=call("search",dict(query="maximum operating heat",assetTag=tag))
    assert hits and hits[0]["documentId"]==(work/"manual.pdf.id").read_text() and hits[0]["method"]=="vector"
    assert not call("search",dict(query="maximum operating heat",assetTag="P-898"))
    assert "ZETA-81" in sql("select content from document_chunks where embedding is not null and upper(extraction) like '%OCR%' and page_number=1")
    print("OCR and vector search verified",flush=True)
    wait_for(graph)
    print("Graph links verified")

def sample(t,v,f,offset=0):
    return dict(timestamp=(datetime.now(timezone.utc)+timedelta(seconds=offset)).isoformat(),
                source="LAB",sourceId="demo-bench",values=dict(temperature=t,vibration=v,flow=f,rpm=1480),
                units=dict(temperature="C",vibration="mm/s",flow="m3/h",rpm="rpm"))

if stage in ("normal","abnormal"):
    normal=stage=="normal"
    if normal and not call(p+"history?points=1"):
        call(p+"telemetry",{**sample(52,2,180),"units":{}},expected=[400,422])
        assert call(p+"telemetry",sample(52,2,180,-2000))["condition"]["status"]=="STALE"
    x=sample(52,2,180) if normal else sample(86,9,58)
    state=call(p+"telemetry",x)["condition"]
    assert not call(p+"telemetry",x)["accepted"]
    print("LAB",state["status"],state["score"],len(state["alerts"]),"alerts")
    assert state["status"]==("NORMAL" if normal else "CRITICAL")
    assert len(state["alerts"])==(0 if normal else 3)

question="Investigate elevated vibration and temperature for P-897. What inspection procedure applies?"
record=work/"review.json"
if stage=="investigate":
    state=call(p+"condition")
    assert state["status"]=="CRITICAL","Run abnormal again"
    result=call("agents/chat",dict(query=question))
    answer=result["response"]
    print(result["mode"],answer)
    assert all(v in answer for v in ["F42","ZETA-81","page 1","86.0",state["latest"]["id"]])
    saved=next(a for a in call("agents/investigations") if a["answer"]==answer)
    record.write_text(json.dumps([saved["id"],state["latest"]["id"]]))
    unknown=call("agents/chat",dict(query="What is the serial number of P-897?"))
    assert "Insufficient evidence" in unknown["response"]
    print("Unknown serial correctly withheld")

if stage in ("review","verify"):
    investigation,reading=json.loads(record.read_text())
    if stage=="review":
        call("agents/investigations/"+investigation+"/review",dict(decision="needs_evidence",note="Await inspection record ZETA-81"))
    assert any(i["id"]==investigation and i["decision"]=="needs_evidence" for i in call("agents/investigations"))
    assert any(i["id"]==reading for i in call(p+"history"))
    print("Review and history verified")
if stage=="revision":
    import secrets
    marker=secrets.token_hex(5)
    def revision(limit,previous=None):
        files={"file":("revision-"+marker+".txt",
                       f"Pump P-936 inspection report\nReference {marker}\nTemperature limit: {limit} C\nSymptom: High vibration\nFault code: F99\n".encode()),
               "docType":(None,"MANUAL")}
        if previous:
            files["replaces"]=(None,previous)
        doc=str(uuid.UUID(call("documents/upload",files=files)["id"]))
        wait_for(lambda: call("documents/"+doc)["embeddingStatus"]=="DONE")
        wait_for(lambda: sql(f"select count(*) from work_jobs where kind='graph' and target='{doc}' and due is null and diagnostic is null")=="1")
        projected=compose("exec","-T","neo4j","sh","-c",
                          'export NEO4J_PASSWORD="$(printenv NEO4J_AUTH | cut -d/ -f2)"; cypher-shell -u neo4j --format plain',
                          data=f"MATCH (e:Evidence {{documentId:'{doc}'}}) WHERE e.field='temperature limit' RETURN e.value;",capture=True)
        assert f"{limit} C" in projected
        if previous:
            assert doc==previous and "81 C" not in projected
        return doc
    did=revision(81)
    revision(85,did)
    assert call("documents/"+did+"/processing")["version"]==2
    assert call("documents/"+did+"/revisions")[0]["version"]==1
    print("Version history and graph replacement verified")

if stage=="security":
    call("documents/upload",files={"file":("unsupported.exe",b"MZ\x00\x00"),"docType":(None,"OTHER")},expected=[400,415,422])
    assert call("search",dict(query="ZETA-81",assetTag=tag))[0]["documentId"]==(work/"scan.pdf.id").read_text()
    import bcrypt, secrets
    password=secrets.token_hex(14)
    digest=bcrypt.hashpw(password.encode(),bcrypt.gensalt()).decode()
    email="reader-"+secrets.token_hex(6)+"@example.invalid"
    sql(f"INSERT INTO users(email,password_hash,role) VALUES ('{email}','{digest}','MAINTENANCE_ENGINEER')")
    s.headers.pop("Authorization")
    s.headers["Authorization"]="Bearer "+call("auth/login",dict(email=email,password=password))["accessToken"]
    did=(work/"scan.pdf.id").read_text()
    call("documents/"+did,expected=[404])
    call("documents/"+did+"/processing",expected=[404])
    call("documents/"+did+"/reindex",{},expected=[403])
    call("agents/investigations/"+json.loads(record.read_text())[0]+"/review",dict(decision="supported",note="test"),expected=[404])
    call(p+"telemetry",{**sample(52,2,180),"source":"SENSOR"},expected=[403])
    assert not call("search",dict(query="ZETA-81",assetTag=tag))
    restricted=call("agents/chat",dict(query=question))["response"]
    assert did not in restricted and "ZETA-81" not in restricted
    print("Unsupported upload, keyword search, private sources, review and gateway checks passed")

if stage=="outage":
    did=str(uuid.UUID((work/"scan.pdf.id").read_text()))
    def job(where):
        return sql(f"select count(*) from work_jobs where target='{did}' and {where}")=="1"
    try:
        compose("stop","neo4j")
        call("documents/"+did+"/reindex",{})
        wait_for(lambda: job("kind='graph' and diagnostic is not null and due is not null"))
        print("Graph retry queued",flush=True)
    finally:
        compose("up","-d","--wait","neo4j")
    wait_for(lambda: job("kind='graph' and diagnostic is null and due is null") and
             call("documents/"+did)["embeddingStatus"]=="DONE")
    wait_for(graph)
    print("Graph recovered")
    call("documents/"+did+"/reindex",{})
    wait_for(lambda: job("kind='parse' and due is not null"))
    try:
        compose("kill","backend")
    finally:
        compose("up","-d","--wait","backend")
    wait_for(lambda: call("documents/"+did)["embeddingStatus"]=="DONE" and
             job("kind='parse' and due is null"))
    print("Reindex completed after backend interruption")

if stage=="live":
    assert cfg["AI_OFFLINE"]=="false"
    assert call("agents/provider")["availability"]!="NOT_CONFIGURED"
    assert call(p+"condition")["status"]=="CRITICAL"
    for value in (81,89):
        name=f"conflict-{value}.txt"
        (work/name).write_text(f"Pump P-936 inspection report\nTemperature limit: {value} C\nTemperature limit: 91 C\nSymptom: High vibration\nFault code: F99\n")
        did=upload(name,"OTHER")
        wait_for(lambda:call("documents/"+did)["embeddingStatus"]=="DONE")
    passed=[]
    for prompt,required in [
        ("What is the temperature limit in the P-897 manual?","80 C"),
        ("Find maximum operating heat for P-897","80 C"),
        (question,"F42"),
        ("Investigate abnormal vibration for P-897","86.0"),
        ("Investigate P-936 vibration and temperature limit","Contradictory evidence"),
        ("What is the serial number of P-897?","Insufficient evidence")]:
        result=call("agents/chat",dict(query=prompt))
        print(prompt,result["mode"],result["providerStatus"],required in result["response"])
        passed.append(required in result["response"] and
                      (result["mode"]=="live" if required!="Insufficient evidence" else result["mode"]=="offline"))
    assert all(passed),"One or more cases not verified"

if stage not in ["revision","security","outage","live","register","documents","normal","abnormal","investigate","review","verify"]:
    raise SystemExit("Unknown stage")
