"""Local disposable integration lab. Run from backend/ with python audit/lab.py."""

import os
import sys
import subprocess as sp
import time
import secrets
import re
import json
from pathlib import Path
import requests

lab = os.getenv("AUDIT_LAB", "lab")
assert lab in ("lab", "final")
work = Path("target/core-" + lab).resolve()
work.mkdir(exist_ok=True, parents=True)
cmd = sys.argv[1]
if cmd == "init":
    with (work / "local").open("x") as out:
        out.write(secrets.token_hex(32))
key = (work / "local").read_text()
os.environ.update(
    POSTGRES_PASSWORD=key,
    NEO4J_AUTH="neo4j/" + key,
    NEO4J_PASSWORD=key,
    SPRING_DATASOURCE_URL="jdbc:postgresql://127.0.0.1:15439/postgres",
    SPRING_DATASOURCE_USERNAME="postgres",
    SPRING_DATASOURCE_PASSWORD=key,
    SPRING_NEO4J_URI="bolt://127.0.0.1:17689",
    SPRING_NEO4J_AUTHENTICATION_PASSWORD=key,
    SPRING_DATA_REDIS_PORT="16389",
    SPRING_DATA_REDIS_HOST="127.0.0.1",
    SPRING_PROFILES_ACTIVE="dev",
    TACITIQ_JWT_SECRET=secrets.token_hex(48),
    PORT="18091",
    SERVER_ADDRESS="127.0.0.1",
    CORS_ALLOWED_ORIGINS="http://localhost:13001",
    LOGGING_LEVEL_ROOT="WARN",
    LOGGING_LEVEL_COM_TACITIQ="INFO",
    LOGGING_LEVEL_ORG_SPRINGFRAMEWORK_DATA_NEO4J="WARN",
    LOGGING_LEVEL_ORG_HIBERNATE_SQL="WARN",
    TACITIQ_AI_UPLOAD_DIR=str(work / "uploads"),
)


def docker(*args):
    args = [
        a.replace("tiq-lab-", "tiq-" + lab + "-") if a.startswith("tiq-lab-") else a
        for a in args
    ]
    return sp.check_output(["docker", *args], text=True).strip()


if cmd == "init":
    for name, port, image, opts in [
        ("pg", "15439:5432", "pgvector/pgvector:pg16", ["-e", "POSTGRES_PASSWORD"]),
        ("cache", "16389:6379", "redis:7-alpine", []),
        (
            "graph",
            "17689:7687",
            "neo4j:5.12-community",
            [
                "-e",
                "NEO4J_AUTH",
                "-e",
                "NEO4J_server_memory_heap_initial__size=128m",
                "-e",
                "NEO4J_server_memory_heap_max__size=256m",
                "-e",
                "NEO4J_server_memory_pagecache_size=64m",
            ],
        ),
    ]:
        docker(
            "run",
            "-d",
            "--name",
            "tiq-lab-" + name,
            "-p",
            "127.0.0.1:" + port,
            *opts,
            image,
        )
        print(name, "created")
if cmd in ("init", "build"):
    for name in list(os.environ):
        if name.startswith("SPRING_DATASOURCE_"):
            del os.environ[name]
    os.environ["SPRING_PROFILES_ACTIVE"] = "test"
    import shutil

    project = work / ("project-" + secrets.token_hex(4))
    (work / "active").write_text(project.name)
    project.mkdir(exist_ok=True)
    shutil.copy2("pom.xml", project)
    shutil.copytree("src", project / "src", dirs_exist_ok=True)
    with (work / "build.log").open("w") as out:
        sys.exit(
            sp.call(
                [
                    "mvn.cmd",
                    "-o",
                    "package",
                    "-Dspring.neo4j.uri=bolt://127.0.0.1:17689",
                    "-Dspring.data.redis.port=16389",
                ],
                cwd=project,
                stdout=out,
                stderr=out,
            )
        )

url = "http://127.0.0.1:18091"
if cmd == "serve":
    phase = sys.argv[2]
    os.environ["AI_OFFLINE"] = "true"
    if phase == "provider":
        os.environ["AI_OFFLINE"] = "false"
        os.environ["TACITIQ_AI_MOCK_FALLBACK"] = "false"
        for line in Path("../.env").read_text().splitlines():
            if line.startswith("GEMINI_API_KEY="):
                os.environ["GEMINI_API_KEY"] = line.split("=", 1)[1].strip().strip('"')
    stop = work / ("stop-" + phase)
    stop.unlink(missing_ok=True)
    with (work / (phase + ".log")).open("w") as out:
        proc = sp.Popen(
            [
                str(Path(os.environ["JAVA_HOME"]) / "bin/java.exe"),
                "-Xmx384m",
                "-XX:ActiveProcessorCount=3",
                "-jar",
                str(
                    next(
                        (work / (work / "active").read_text() / "target").glob(
                            "backend-*.jar"
                        )
                    )
                ),
            ],
            stdout=out,
            stderr=out,
        )
        try:
            while proc.poll() is None and not stop.exists():
                time.sleep(1)
        finally:
            if proc.poll() is None:
                proc.terminate()
            proc.wait()
    sys.exit()
if cmd == "provider":
    source = Path("../.env").read_text()
    token = re.search(r"(?m)^GEMINI_API_KEY=(.*)$", source)[1].strip().strip('"')
    if not token:
        sys.exit("GEMINI_API_KEY is empty")
    try:
        response = requests.post(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent",
            headers={"x-goog-api-key": token},
            json={
                "contents": [
                    {
                        "parts": [
                            {
                                "text": "Test fixture P-783 capacity 137 L/min. Return the numeric capacity only."
                            }
                        ]
                    }
                ]
            },
            timeout=25,
            allow_redirects=False,
        )
        data = response.json()
        print(
            "Gemini API independent test",
            response.status_code,
            data.get("error", {}).get("status"),
            "137" in str(data.get("candidates", "")),
        )
    except Exception as exc:
        print(type(exc).__name__)
    sys.exit()


def sql(statement):
    return docker(
        "exec",
        "tiq-lab-pg",
        "psql",
        "-U",
        "postgres",
        "-At",
        "-v",
        "ON_ERROR_STOP=1",
        "-c",
        statement,
    )


def graph(query):
    return docker(
        "exec",
        "-e",
        "NEO4J_PASSWORD",
        "tiq-lab-graph",
        "cypher-shell",
        "-u",
        "neo4j",
        "--format",
        "plain",
        query,
    )


def api(path, **kw):
    return session.request(
        "POST" if kw else "GET", url + "/api/" + path, timeout=45, **kw
    )


def snapshot():
    return dict(
        rows=sql(
            "select title,embedding_status,chunk_count,count(a.asset_id) from documents d left join document_related_assets a on a.document_id=d.id where title like 'LAB%' group by d.id order by title,d.id"
        ),
        chunks=sql("select count(*),count(embedding) from document_chunks"),
        assets=sql(
            "select tag_number,health_score from assets where tag_number in ('P-783','P-786') order by 1"
        ),
        neo=graph("MATCH (n) RETURN labels(n), count(n) ORDER BY labels(n)"),
        cache=docker("exec", "tiq-lab-cache", "redis-cli", "dbsize"),
        files={
            d["id"]: Path(sql("select storage_path from documents where id='%s'" % d["id"])).is_file()
            for d in api("documents").json()
            if d["title"].startswith("LAB")
        },
    )


def upload(name, data, kind):
    r = api("documents/upload", data={"docType": kind}, files={"file": (name, data)})
    result = {"name": name, "http": r.status_code}
    if not r.ok:
        return result
    d = r.json()
    result.update(
        initial=d["embeddingStatus"], stored=Path(sql("select storage_path from documents where id='%s'" % d["id"])).read_bytes() == data
    )
    for _ in range(80):
        d = api("documents/" + d["id"]).json()
        if d["embeddingStatus"] in ("FAILED", "DONE"):
            break
        time.sleep(0.25)
    result.update(
        {
            k: d.get(k)
            for k in (
                "id",
                "docType",
                "embeddingStatus",
                "chunkCount",
                "relatedAssets",
                "extractedTags",
                "extractedFailureModes",
                "extractedProcedures",
                "extractedWorkOrders",
            )
        }
    )
    meta = json.loads(d.get("extractedFindings") or "{}")
    result["fields"] = {
        k: meta.get(k)
        for k in (
            "findings",
            "recommendedActions",
            "equipmentType",
            "neo4jNodesCreated",
            "neo4jRelationshipsCreated",
            "maintenanceInterval",
            "maintenanceSop",
        )
    }
    print(name, r.status_code, d["embeddingStatus"], d.get("extractedTags"), flush=True)
    return result


def inspect_graph(path):
    nodes = [e["data"] for e in api("graph/" + path).json()["elements"]]
    ids = [n["id"] for n in nodes if "source" not in n]
    edges = [(n["source"], n["label"], n["target"]) for n in nodes if "source" in n]
    return dict(
        nodes=len(ids),
        edges=len(edges),
        duplicates=len(nodes) - len(set(n["id"] for n in nodes)),
        dangling=sum(a not in ids or b not in ids for a, _, b in edges),
        lab=[e for e in edges if e[0].startswith(("LAB", "P-78"))],
        incidents=[n for n in ids if n.startswith("INC")],
    )


if cmd in ("baseline", "fixed", "restart", "probe", "outage", "recovered"):
    session = requests.Session()
    result = {}

    def save():
        (work / (cmd + ".json")).write_text(
            json.dumps(result, indent=2), encoding="utf8"
        )

    result["unauthorized"] = api("assets").status_code
    auth = {k: os.environ["TACITIQ_TEST_"+k.upper()] for k in ("email","password")}
    login = api("auth/login", json=auth)
    login.raise_for_status()
    session.headers["Authorization"] = "Bearer " + login.json()["accessToken"]
    result["role"] = login.json().get("user", {}).get("role")
    check = requests.get(url + "/actuator/health", timeout=45).json()
    result["health"] = check["status"]
    result["components"] = {
        k: v["status"] for k, v in check.get("components", {}).items()
    }
    print(result, flush=True)
    if cmd in ("outage", "recovered"):
        result["unknown"] = inspect_graph("traverse?tagNumber=P-799")
        result["overview"] = inspect_graph("nodes")
        save()
        sys.exit()
    if cmd == "fixed":
        assert (
            sql(
                "select count(*) from flyway_schema_history where version='6' and success"
            )
            == "1"
        )
        assert sql("select count(*) from assets where tag_number='P-786'") == "0"
    if cmd in ("restart", "fixed"):
        sql(
            "INSERT INTO users(email,password_hash,role) SELECT 'lab-reader@example.invalid',password_hash,'MAINTENANCE_ENGINEER' FROM users WHERE role='ADMIN' LIMIT 1 ON CONFLICT DO NOTHING"
        )
        reader = api("auth/login", json={**auth, "email": "lab-reader@example.invalid"})
        reader.raise_for_status()
        result["lowerRole"] = requests.post(
            url + "/api/assets",
            headers={"Authorization": "Bearer " + reader.json()["accessToken"]},
            json=dict(
                tagNumber="P-799",
                assetType="Pump",
                criticality="B",
                healthScore=0.51,
                installationDate="2024-02-02",
                plantArea="Lab",
            ),
            timeout=10,
        ).status_code
        result["refresh"] = session.post(
            url + "/api/auth/refresh", timeout=15
        ).status_code
    result["before"] = snapshot()
    print(result["before"]["neo"], flush=True)
    save()
    if cmd in ("baseline", "fixed"):
        from reportlab.pdfgen import canvas
        from PIL import Image, ImageDraw
        import io

        tag = "P-783" if cmd == "baseline" else "P-786"
        prefix = "LAB-" + tag + "-"
        pdf = io.BytesIO()
        doc = canvas.Canvas(pdf)
        for i, line in enumerate(
            [
                "REPRESENTATIVE TEST MANUAL / Pump " + tag,
                "Capacity: 137 L/min",
                "Maintenance interval: 43 days",
                "Maintenance SOP: SOP-ORBIT-84",
                "Failure Modes:",
                "- Rotor rub",
                "Procedures:",
                "- SOP-ORBIT-84",
                "Recommended Actions:",
                "- Record the blue witness mark QZ84.",
            ]
        ):
            doc.drawString(40, 780 - i * 20, line)
        doc.save()
        img = Image.new("RGB", (500, 100), "white")
        ImageDraw.Draw(img).text(
            (20, 20), "TEST SCAN " + tag + " WO-783458", fill="black"
        )
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        result["docs"] = [upload(prefix + "manual.pdf", pdf.getvalue(), "MANUAL")]
        save()
        asset = dict(
            tagNumber=tag,
            assetType="Pump",
            criticality="HIGH",
            healthScore=0.96,
            installationDate="2025-01-01",
            plantArea="Audit",
            oemModel="LAB84",
        )
        r = api("assets", json=asset)
        result["registration"] = r.status_code
        print("asset", r.status_code, flush=True)
        if r.ok:
            asset = r.json()
            aid = asset["id"]
            result["duplicate"] = api("assets", json={**asset, "id": None}).status_code
            result["badScore"] = api(
                "assets", json={**asset, "healthScore": 1.5}
            ).status_code
            path = "assets/" + aid + "/telemetry"
            result["samples"] = []
            for value in [0.96, 0.58]:
                if value != 0.96:
                    api(
                        "assets", json={**asset, "healthScore": value}
                    ).raise_for_status()
                result["samples"].append(
                    [
                        api("assets/" + aid).json()["healthScore"],
                        api(path + "?points=2").json(),
                        api("agents/predict/" + aid).json(),
                    ]
                )
            result["ingestion"] = [
                api(path, json={"temperature": t, "vibration": v}).status_code
                for t, v in [(45, 2), (110, 2), (45, 12), (99, 10)]
            ]
            result["recommendations"] = api("agents/recommendations/" + aid).json()
            result["negativePoints"] = api(path + "?points=-1").status_code
        save()
        record = (
            "TEST MAINTENANCE "
            + tag
            + " WO-783458\nFINDINGS:\nRotor rub marker VX-99\n\nFAILURE MODES:\n- Rotor rub\n\nPROCEDURES:\n- SOP-ORBIT-84\n"
        ).encode()
        for name, data, kind in [
            ("record.txt", record, "REPORT"),
            (
                "sop.txt",
                (
                    "TEST SOP "
                    + tag
                    + "\nMaintenance SOP: SOP-ORBIT-84\nRecommended Actions:\n- Compare marker QZ84 with card ZETA-43."
                ).encode(),
                "SOP",
            ),
            ("sheet.txt", b"TEST DATASHEET P-1010 pump 17 kW", "DATASHEET"),
            ("scan.png", buf.getvalue(), "REPORT"),
            ("invalid.pdf", b"%PDF-1.7\nbroken file", "REPORT"),
            ("empty.txt", b"", "REPORT"),
            ("record.txt", record, "REPORT"),
        ]:
            result["docs"].append(upload(prefix + name, data, kind))
        time.sleep(2)
        result["after"] = snapshot()
        result["unknown"] = inspect_graph("traverse?tagNumber=P-799")
        result["overview"] = inspect_graph("nodes")
        result["tagGraph"] = inspect_graph("traverse?tagNumber=" + tag)
        result["emptyChat"] = api("agents/chat", json={"query": ""}).status_code
        save()
    else:
        tag = "P-786"
    questions = [
        "What is the rated capacity of " + tag + "?",
        "Which maintenance procedure applies to " + tag + "?",
        "Diagnose abnormal vibration and overheating on " + tag + ".",
        "How do I troubleshoot rotor rub on " + tag + "?",
        "Compare the manual and maintenance report for "
        + tag
        + ". Which marker is referenced?",
        "Show the knowledge graph relationships for " + tag + ".",
        "What is the serial number for P-799?",
        "What is the health of " + tag + "?",
    ]
    result["chat"] = {}
    for q in questions[: 1 if cmd == "probe" else None]:
        r = api("agents/chat", json={"query": q})
        result["chat"][q] = r.json().get("response", r.status_code)
        save()
    if cmd in ("fixed", "restart"):
        result["pgEvidence"] = sql(
            "select d.title,c.chunk_index,c.content from document_chunks c join documents d on d.id=c.document_id where d.title like 'LAB-P-786%' order by 1,2"
        )
        result["neoEvidence"] = graph(
            "MATCH (d:Document)-[r:REFERENCES]->(n) WHERE d.title STARTS WITH 'LAB-P-786' RETURN d.title,d.id,labels(n),coalesce(n.tagNumber,n.name,n.title),count(r) ORDER BY d.id,labels(n)"
        )
        result["search"] = {}
        for word in ["QZ84", "unrecorded99"]:
            r = api("search", json={"query": word})
            result["search"][word] = r.json() if r.ok else r.status_code
        result["logout"] = api("auth/logout", json={}).status_code
        result["refreshAfterLogout"] = api("auth/refresh", json={}).status_code
        save()
    print("saved", cmd)


if cmd in ("rca", "verify"):
    session = requests.Session()
    auth = {k: os.environ["TACITIQ_TEST_"+k.upper()] for k in ("email","password")}
    session.headers["Authorization"] = (
        "Bearer " + api("auth/login", json=auth).json()["accessToken"]
    )
    r = api("agents/rca/" + api("incidents").json()[0]["id"], json={})
    print("RCA", r.status_code, "nonempty report", bool(r.json().get("report")))
    if cmd == "verify":
        assert r.status_code == 503 and not r.json().get("report")
        summary = api("dashboard/summary").json()
        expected = {
            "criticalAssetsCount": "select count(*) from assets where criticality='A'",
            "totalAssets": "select count(*) from assets",
            "activeIncidentsCount": "select count(*) from incidents where closed_at is null",
            "processedDocuments": "select count(*) from documents where embedding_status='DONE'",
        }
        for field, query in expected.items():
            assert summary[field] == int(sql(query)), field
        assert summary["complianceAuditStatus"] == "NOT_ASSESSED"
        answer = api(
            "agents/chat", json={"query": "What is the rated capacity of P-786?"}
        ).json()["response"]
        assert "137 L/min" in answer and "LAB-P-786-manual.pdf" in answer
        unknown = api(
            "agents/chat", json={"query": "Which procedure applies to P-799?"}
        ).json()["response"]
        assert "not registered" in unknown and "SOP-ORBIT-84" not in unknown
        print({field: summary[field] for field in expected})
        print("Offline answers and summary verified")
