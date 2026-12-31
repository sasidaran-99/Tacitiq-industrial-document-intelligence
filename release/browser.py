"""Run browser regressions on the isolated stack after preparing P-897."""
import os, shutil, subprocess
from stack import compose, config, root

settings = config()
if compose("port","frontend","80",capture=True).strip() != "127.0.0.1:13001":
    raise RuntimeError("Browser suite requires the rehearsal on port 13001")
env = dict(os.environ, TEST_URL="http://localhost:13001", TEST_UPLOAD="1", TACITIQ_SCENARIO_TAG="P-897")
env.update({k:v for k,v in settings.items() if k.startswith("TACITIQ_TEST_")})
subprocess.run([shutil.which("npm"), "test"], cwd=root/"frontend", env=env, check=True)
