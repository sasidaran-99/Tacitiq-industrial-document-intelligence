"""Prepare runtime inputs without touching a running backend or its database."""
import os, shutil, subprocess, secrets, tempfile, sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
backend = root / "backend"
out = backend / "target/release"
out.mkdir(parents=True, exist_ok=True)
env = dict(os.environ, TACITIQ_JWT_SECRET=secrets.token_hex(48))
with tempfile.TemporaryDirectory(dir=out) as folder:
    project = Path(folder)
    shutil.copy2(backend / "pom.xml", project)
    shutil.copytree(backend / "src", project / "src")
    subprocess.run([shutil.which("mvn"), "package"], cwd=project, env=env, check=True)
    jar, = (project / "target").glob("*.jar")
    shutil.copy2(jar, out / "app.jar")
subprocess.run([sys.executable, "audit/setup_models.py"], cwd=backend,
               env=dict(env, TACITIQ_MODELS=str(out / "models")), check=True)
with tempfile.TemporaryDirectory(dir=out) as folder:
    ui = Path(folder) / "frontend"
    shutil.copytree(root / "frontend", ui, ignore=shutil.ignore_patterns(
        "node_modules", "dist", "dist-release", ".env*", "playwright-report", "test-results", ".git"))
    for args in [["ci"], ["run", "lint"], ["run", "build"], ["run", "budget"]]:
        subprocess.run([shutil.which("npm"), *args], cwd=ui,
                       env=dict(env, VITE_API_BASE_URL=""), check=True)
    destination = root / "frontend/dist-release"
    if destination.exists():
        destination.rename(Path(folder) / "previous-dist")
    shutil.copytree(ui / "dist", destination)
