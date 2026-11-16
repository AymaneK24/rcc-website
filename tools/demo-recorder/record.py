"""Records every API response the real console UI needs, for the static demo.

1. A browser signs in and walks every page, tab, time range, workflow, and investigation,
   saving each /api response it sees.
2. Detail endpoints the walk might miss are called directly.
3. One live-context event and the app's static files are saved too.
Output: rec/api.json  {"recorded_at": unix, "t0": unix, "responses": {key: {status, body}}}
"""
import asyncio
import json
import sys
import time
from urllib.parse import parse_qsl, urlparse

import httpx
from playwright.async_api import async_playwright

sys.path.insert(0, "/home/claude/demo-lab")
from lab import BASE, EMAIL, PASSWORD, client  # noqa: E402

VOLATILE = {"start", "end", "step", "_", "t", "time"}
responses: dict[str, dict] = {}


def key_for(method: str, url: str) -> str:
    u = urlparse(url)
    params = dict(parse_qsl(u.query))
    extra = ""
    if "start" in params and "end" in params:  # charts: keep the window length, drop the absolute times
        try:
            extra = f"&dur={round((float(params['end']) - float(params['start'])) / 60)}"
        except ValueError:
            pass
    q = "&".join(f"{k}={v}" for k, v in sorted(params.items()) if k not in VOLATILE)
    return f"{method} {u.path}?{q}{extra}".rstrip("?")


def range_key(b: dict) -> str:
    dur = round((float(b.get("end", 0)) - float(b.get("start", 0))) / 60)
    return f"POST /api/metrics/query_range?q={b.get('query', '').strip()}&src={b.get('source_id')}&dur={dur}"


async def crawl():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 1440, "height": 900}, color_scheme="dark")
        page = await ctx.new_page()
        pending = []

        async def on_response(resp):
            url = resp.url
            if "/api/" not in url or url.endswith("/api/stream") or "/stream" in urlparse(url).path:
                return
            post_key = None
            if resp.request.method == "POST" and urlparse(url).path == "/api/metrics/query_range":
                b = json.loads(resp.request.post_data or "{}")
                post_key = range_key(b)
            elif resp.request.method != "GET":
                return
            try:
                body = await resp.json()
            except Exception:
                return
            responses[post_key or key_for("GET", url)] = {"status": resp.status, "body": body}

        page.on("response", lambda r: pending.append(asyncio.ensure_future(on_response(r))))
        await page.goto(BASE + "/")
        await page.request.post(BASE + "/api/auth/login", data={"email": EMAIL, "password": PASSWORD}, headers={"Origin": BASE})

        async def visit(route, clicks=(), wait=2500):
            print("visit", route, len(responses), flush=True)
            await page.goto(BASE + "/" + route)
            await page.reload()
            await page.wait_for_timeout(wait)
            for text in clicks:
                loc = page.get_by_role("button", name=text, exact=True)
                if not await loc.count():
                    loc = page.get_by_role("tab", name=text, exact=True)
                if not await loc.count():
                    loc = page.get_by_text(text, exact=True)
                if not await loc.count():
                    loc = page.get_by_text(text)
                if await loc.count():
                    try:
                        await loc.first.click(timeout=2000)
                        await page.wait_for_timeout(1300)
                    except Exception as e:
                        print("  click failed:", route, text, str(e)[:80])
                else:
                    print("  not found:", route, text)

        await visit("#/overview", ["Metrics", "Logs", "Cluster", "5m", "15m", "6h", "24h", "7d", "1h"], 4000)
        await visit("#/investigate")
        await visit("#/investigate/7", ["Show exact text sent"], 4000)
        await page.keyboard.press("Escape")
        await visit("#/investigate/6", [], 3000)
        await visit("#/projects")
        await visit("#/projects/1", ["7 days", "90 days", "30 days"], 3000)
        wf = ["Containers keep restarting", "Disk filling up", "Error rate is high", "High CPU use", "Memory running out",
              "Responses are slow", "Target can't be scraped", "Restore a Service that selects no pods"]
        await visit("#/workflows", wf)
        await visit("#/logs", ["Prompts sent", "State changes", "Alerts sent", "Audit trail", "Investigations"])
        await visit("#/connections", [], 3500)
        await visit("#/organization", [], 3500)
        await visit("#/account")
        print("gathering", len(pending), flush=True)
        await asyncio.wait(pending, timeout=20)
        await b.close()


def items(x):
    if isinstance(x, list):
        return x
    return (x or {}).get("items") or (x or {}).get("conversations") or (x or {}).get("calls") or []


def direct():
    print("direct calls", flush=True)
    c = client()

    def get(path):
        r = c.get(path)
        try:
            responses[key_for("GET", BASE + path)] = {"status": r.status_code, "body": r.json()}
        except ValueError:
            pass
        return r.json() if r.status_code == 200 else None

    for path in ["/api/auth/me", "/api/public/info", "/api/context", "/api/sources", "/api/integrations", "/api/collectors", "/api/connections/main",
                 "/api/ai/settings", "/api/ai/savings", "/api/org", "/api/org/members", "/api/org/channels", "/api/org/deliveries", "/api/org/usage",
                 "/api/org/retention", "/api/org/noise", "/api/org/heartbeat", "/api/org/auto-investigate", "/api/org/webhooks", "/api/org/sso",
                 "/api/panels", "/api/projects", "/api/workflows", "/api/k8s/namespaces", "/api/events?limit=300", "/api/audit?limit=300",
                 "/api/audit/verify", "/api/llm-calls?limit=500", "/api/conversations", "/api/ai/providers/ollama/models", "/api/docs"]:
        get(path)
    for conv in items(get("/api/conversations")):
        get(f"/api/conversations/{conv['id']}")
    for call in items(get("/api/llm-calls?limit=500")):
        get(f"/api/llm-calls/{call['id']}")
    wfs = get("/api/workflows") or []
    for w in (wfs if isinstance(wfs, list) else wfs.get("items", [])):
        get(f"/api/workflows/{w['id']}/runs")
        get(f"/api/workflows/{w['id']}/records")
    for d in (7, 30, 90):
        get(f"/api/projects/1?days={d}")
    get("/api/projects/1/reports")
    docs = get("/api/docs") or {}
    for section in docs.get("sections", []):
        for pg in section.get("pages", []):
            get(f"/api/docs/{pg['slug']}")
    # one live-context event, as the stream sends it
    print("stream", flush=True)
    with c.stream("GET", "/api/stream", timeout=20) as r:
        for line in r.iter_lines():
            if line.startswith("data:"):
                ev = json.loads(line[5:])
                responses[f"STREAM {ev.get('type')}"] = {"status": 200, "body": ev}
                if ev.get("type") == "context":
                    break


asyncio.run(crawl())
direct()
t0 = json.load(open("/home/claude/demo-lab/t0.json"))["t0"]
json.dump({"recorded_at": time.time(), "t0": t0, "responses": responses}, open("/home/claude/demo-lab/rec/api.json", "w"))
print(len(responses), "responses recorded")
print("\n".join(sorted(k for k in responses)[:400]))
