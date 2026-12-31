"""Manage only the isolated local rehearsal project."""
from pathlib import Path
import os, re, secrets, subprocess, sys, time

root = Path(__file__).resolve().parents[1]
work = root / ".release"
private = work / "demo.env"

def initialize():
    work.mkdir(mode=0o700, exist_ok=True)
    values = dict(COMPOSE_PROJECT_NAME="tiqrelease"+secrets.token_hex(6),
                  UI_PORT="13001", API_PORT="18091", AI_OFFLINE="true",
                  TACITIQ_TEST_EMAIL="operator@example.invalid")
    for key in ("DATABASE_PASSWORD","NEO4J_PASSWORD","REDIS_PASSWORD","JWT_SECRET","TACITIQ_TEST_PASSWORD"):
        values[key] = secrets.token_hex(32 if key != "TACITIQ_TEST_PASSWORD" else 14)
    with private.open("x") as f:
        for key, value in values.items():
            print(key+"="+value, file=f)
    private.chmod(0o600)

def config():
    values = dict(line.split("=",1) for line in private.read_text().splitlines() if line)
    if not re.fullmatch("tiqrelease[a-f0-9]{12}",values["COMPOSE_PROJECT_NAME"]):
        raise RuntimeError("Refusing non-demo project")
    return values

def compose(*args, data=None, capture=False):
    values = config()
    env = {k:v for k,v in os.environ.items() if not k.startswith("COMPOSE_")}
    env.update(values)
    if values["AI_OFFLINE"] == "true":
        env["GEMINI_API_KEY"] = ""
    options = ["--env-file",str(root/".env")] if (root/".env").exists() else []
    return subprocess.run(["docker","compose","-f",str(root/"docker-compose.yml"),
        *options,"--env-file",str(private),"-p",values["COMPOSE_PROJECT_NAME"],*args],
        cwd=root,env=env,text=True,input=data,check=True,capture_output=capture).stdout

def sql(statement):
    return compose("exec","-T","postgres","psql","-XAt","-v","ON_ERROR_STOP=1",
                   "-U","postgres","-d","tacitiq",data=statement,capture=True).strip()

if __name__ == "__main__":
    command, = sys.argv[1:]
    started = time.monotonic()
    if command == "init":
        initialize()
    elif command == "data":
        compose("up","-d","--wait","postgres","redis","neo4j")
    elif command in ("up","restart"):
        if command == "restart":
            compose("stop")
        flags = ["--build"] if command == "up" else ["--no-build"]
        compose("up","-d",*flags,"--wait","--wait-timeout","360")
    elif command in ("stop","ps"):
        compose(command)
    elif command == "account":
        import bcrypt
        c = config()
        if c["TACITIQ_TEST_EMAIL"] != "operator@example.invalid":
            raise RuntimeError("Unexpected demo user")
        digest = bcrypt.hashpw(c["TACITIQ_TEST_PASSWORD"].encode(), bcrypt.gensalt()).decode()
        sql(f"INSERT INTO users(email,password_hash,role) VALUES ('operator@example.invalid','{digest}','ADMIN') ON CONFLICT(email) DO NOTHING")
    else:
        raise SystemExit("Use init, data, up, account, restart, ps or stop")
    print(command, round(time.monotonic()-started,1), "seconds")
