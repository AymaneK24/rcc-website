"""Assembles the static demo: the console's real front end + recorded data + the demo backend + the tour.

Writes to rootcauseconsole-site/public/demo/. Run again after re-recording.
"""
import json
import re
import shutil
from datetime import datetime, timezone
from pathlib import Path

APP = Path("/home/claude/sre-ai-agent/app/static")
LAB = Path("/home/claude/demo-lab")
OUT = Path("/home/claude/rootcauseconsole-site/public/demo")
REPO = "https://github.com/AymaneK24/SRE-AI-Agent"

if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir(parents=True)
for sub in ("css", "js", "fonts", "vendor"):
    shutil.copytree(APP / sub, OUT / sub)
shutil.copy(APP / "favicon.svg", OUT / "favicon.svg")
(OUT / "css" / "docs.css").unlink(missing_ok=True)
(OUT / "js" / "docs.js").unlink(missing_ok=True)

# The stylesheet's fonts are at the site root in the app; here they sit next to the demo.
css = (OUT / "css" / "app.css").read_text()
(OUT / "css" / "app.css").write_text(css.replace('url("/fonts/', 'url("../fonts/'))

# Recorded data. The fake crash log printed a fixed time; put it at the incident time instead.
rec = json.loads((LAB / "rec" / "api.json").read_text())
run = json.loads((LAB / "rec" / "run-main.json").read_text())
for e in run["events"]:  # drop a link to an investigation removed before recording
    if e["event"].get("type") == "past":
        e["event"]["items"] = [i for i in e["event"].get("items", []) if not i.get("title", "").startswith("3 problems found")]
t0 = datetime.fromtimestamp(rec["t0"], timezone.utc)
crash_minute = t0.strftime("%Y-%m-%dT%H:") + f"{(t0.minute + 1) % 60:02d}:"
payload = json.dumps({"recorded_at": rec["recorded_at"], "repo": REPO, "responses": rec["responses"], "run": run}, separators=(",", ":"))
payload = payload.replace("2026-11-16T22:16:", crash_minute)
# Local addresses from the recording machine read as real ones.
for local, shown in {"http://127.0.0.1:19090": "http://prometheus.monitoring:9090", "127.0.0.1:19090": "prometheus.monitoring:9090",
                     "http://127.0.0.1:13100": "http://loki.monitoring:3100", "http://127.0.0.1:16443": "https://eks-prod.kestrelle.internal",
                     "http://127.0.0.1:11434": "http://ollama.ai.svc:11434", "http://localhost:8000": "https://rootcause.kestrelle.example",
                     "127.0.0.1": "10.0.0.12"}.items():
    payload = payload.replace(local, shown)
(OUT / "demo-data.js").write_text("window.__RCC_DEMO__=" + payload + ";\n")
shutil.copy(LAB / "demo-backend.js", OUT / "demo-backend.js")
shutil.copy(LAB / "tour.js", OUT / "tour.js")

# The page: the app's own index.html, with relative asset paths and the demo layers loaded first.
html = (APP / "index.html").read_text()
html = re.sub(r'(href|src)="/(css|js|vendor|favicon)', r'\1="./\2', html)
html = html.replace("<title>Root Cause Console</title>",
                    "<title>Live demo, Root Cause Console</title>\n<meta name=\"robots\" content=\"noindex\">\n"
                    "<script src=\"./demo-data.js\"></script>\n<script src=\"./demo-backend.js\"></script>\n<script src=\"./tour.js\"></script>")
(OUT / "index.html").write_text(html)

size = sum(f.stat().st_size for f in OUT.rglob("*") if f.is_file())
print(f"demo built: {OUT} ({size / 1e6:.1f} MB, data {(OUT / 'demo-data.js').stat().st_size / 1e6:.2f} MB)")
