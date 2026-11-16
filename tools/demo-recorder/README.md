# Demo recorder

Records the live demo from a real Root Cause Console. Paths at the top of each script assume the main repository is
cloned at `/home/claude/sre-ai-agent` and this folder's outputs go to `/home/claude/demo-lab`; change them for your machine.

| Script | What it does |
|---|---|
| `fakes.py` | Fake Prometheus (:19090), Loki (:13100), Kubernetes API (:16443), and a scripted Ollama model (:11434) playing the Kestrelle incident |
| `lab.py` | Signs in to the console's API |
| `setup.py` | Fills the installation: deployment events, team, alert channels, budget, project |
| `investigate.py` | Runs real investigations and records the event stream with timings |
| `record.py` | Walks every page in a browser and saves each API response |
| `build_demo.py` | Builds `public/demo/` from the app's static files, the recording, `demo-backend.js`, and `tour.js` |

Order:

```bash
python3 fakes.py &                                   # leave running
RCC_ALLOW_LOOPBACK_TARGETS=true RCC_DATA_DIR=./data RCC_OLLAMA_URL=http://127.0.0.1:11434 \
  RCC_COMPANY_NAME=Kestrelle RCC_OPERATOR_NAME="Kestrelle Ltd" python -m app   # in the main repo
# first sign-in: admin@rootcause.local / admin, then change the password (see lab.py) and connect
# prod-prometheus, prod-loki, and eks-prod-eu-west-1, and choose qwen3:32b with tools on
python3 setup.py
python3 investigate.py
# then: draft a workflow from the main investigation, start the "Containers keep restarting" run,
# add two panels, mark one verdict, and generate a project report
python3 record.py
python3 build_demo.py
```
