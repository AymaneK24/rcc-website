"""Fake infrastructure for the Kestrelle demo incident.

A small online shop runs in the `shop` namespace. A Helm upgrade of payments-db (3.7.2 -> 3.8.0)
changed the database pod's labels, so the payments-db Service selects nothing. payments-api can't
reach its database and crash-loops, and checkout requests fail because payments can't authorize.

Servers: Prometheus :19090, Loki :13100, Kubernetes API :16443, Ollama :11434.
Run: python fakes.py   (the incident starts INCIDENT_MINUTES_AGO before launch)
"""
from __future__ import annotations

import json
import math
import random
import re
import sys
import threading
import time
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

sys.path.insert(0, "/home/claude/sre-ai-agent")
sys.path.insert(0, "/home/claude/sre-ai-agent/tests")
from app.context.signals import SIGNALS  # noqa: E402
import fake_kube  # noqa: E402

INCIDENT_MINUTES_AGO = 19
import os as _os
T0 = (json.load(open("/home/claude/demo-lab/t0.json"))["t0"] if _os.path.exists("/home/claude/demo-lab/t0.json")
      else time.time() - INCIDENT_MINUTES_AGO * 60)  # when payments-db was upgraded
NS = "shop"


def iso_at(ts: float) -> str:
    return datetime.fromtimestamp(ts, timezone.utc).isoformat().replace("+00:00", "Z")


def ramp(t: float, delay: float = 60, width: float = 120) -> float:
    """0 before the incident, rising to 1 over `width` seconds, `delay` after T0."""
    x = (t - T0 - delay) / width
    return 0.0 if x <= 0 else 1.0 if x >= 1 else x


def wobble(t: float, seed: float, amp: float) -> float:
    return amp * (math.sin(t / 97 + seed) * .6 + math.sin(t / 23 + seed * 3) * .3 + math.sin(t / 7 + seed * 7) * .1)


# --------------------------------------------------------------------------- Prometheus
JOBS = {"frontend": 3, "checkout": 3, "cart": 2, "catalog": 3, "payments-api": 2}
NODES = ["ip-10-0-1-21", "ip-10-0-1-37", "ip-10-0-2-14", "ip-10-0-2-58"]
PODS = {
    "frontend": ["frontend-6c9d8b7f4-2xkqp", "frontend-6c9d8b7f4-8wtnm", "frontend-6c9d8b7f4-q4vzr"],
    "checkout": ["checkout-7b5f9d6c8-hn2lc", "checkout-7b5f9d6c8-r7ksx", "checkout-7b5f9d6c8-zt9wp"],
    "cart": ["cart-5d8c7b9f6-kq3mv", "cart-5d8c7b9f6-x8pjn"],
    "catalog": ["catalog-84f6d9c7b-4nrxz", "catalog-84f6d9c7b-bm2tq", "catalog-84f6d9c7b-wv7hd"],
    "payments-api": ["payments-api-6f7d8c9b5-7xk2p", "payments-api-6f7d8c9b5-m4qzt"],
    "payments-db": ["payments-db-0"],
}
BASE_RATE = {"frontend": 524, "checkout": 182, "cart": 141, "catalog": 412, "payments-api": 64}


def http_rate(t):
    r = ramp(t)
    out = []
    for i, (job, base) in enumerate(BASE_RATE.items()):
        v = base + wobble(t, i, base * .05)
        if job == "payments-api":
            v = v * (1 - .93 * r)
        out.append(({"job": job}, v))
    return out


def http_errors(t):
    r = ramp(t)
    rows = {"frontend": .12 + 1.1 * r, "checkout": .31 + 4.6 * r, "cart": .08, "catalog": .05, "payments-api": .1 + 37.8 * r}
    return [({"job": job}, max(0, v + wobble(t, i, v * .04))) for i, (job, v) in enumerate(rows.items())]


def p95(t, q=.95):
    r = ramp(t)
    k = 1 if q == .95 else 1.7
    rows = {"frontend": (.118 + .19 * r) * k, "checkout": (.21 + .63 * r) * k, "cart": .064 * k, "catalog": .092 * k, "payments-api": (.048 + 2.9 * r) * k}
    return [({"job": job}, v + wobble(t, i, v * .05)) for i, (job, v) in enumerate(rows.items())]


def node_cpu(t):
    base = [41, 47, 38, 55]
    return [({"instance": f"{n}:9100"}, b + wobble(t, i, 4) + 3 * ramp(t)) for i, (n, b) in enumerate(zip(NODES, base))]


def node_memory(t):
    return [({"instance": f"{n}:9100"}, b + wobble(t, i, 1.2)) for i, (n, b) in enumerate(zip(NODES, [63, 71, 58, 67]))]


def node_disk(t):
    return [({"instance": f"{n}:9100", "mountpoint": "/", "device": "/dev/nvme0n1p1"}, b + wobble(t, i, .2)) for i, (n, b) in enumerate(zip(NODES, [44, 52, 41, 58]))]


def node_load(t):
    return [({"instance": f"{n}:9100"}, b + wobble(t, i, .06)) for i, (n, b) in enumerate(zip(NODES, [.42, .51, .37, .63]))]


def restarts_15m(t):
    since = max(0, t - T0 - 60)
    n = min(14, int(since / 75))  # back-off restarts since the upgrade
    if n <= 0:
        return []
    return [({"namespace": NS, "pod": PODS["payments-api"][0]}, float(n)), ({"namespace": NS, "pod": PODS["payments-api"][1]}, float(max(1, n - 1)))]


def container_cpu(t):
    out = []
    base = {"frontend": .21, "checkout": .34, "cart": .12, "catalog": .27, "payments-api": .09, "payments-db": .18}
    for j, (svc, pods) in enumerate(PODS.items()):
        for k, p in enumerate(pods):
            v = base[svc] + wobble(t, j * 3 + k, base[svc] * .15)
            if svc == "payments-api":
                v *= 1 - .7 * ramp(t)
            if svc == "payments-db":
                v *= 1 - .8 * ramp(t)
            out.append(({"namespace": NS, "pod": p}, max(.005, v)))
    return out


def container_memory(t):
    base = {"frontend": 182e6, "checkout": 296e6, "cart": 141e6, "catalog": 238e6, "payments-api": 212e6, "payments-db": 612e6}
    return [({"namespace": NS, "pod": p}, base[svc] + wobble(t, j + k, base[svc] * .03))
            for j, (svc, pods) in enumerate(PODS.items()) for k, p in enumerate(pods)]


def pg_connections(t):
    return [({"instance": "payments-db-exporter:9187"}, 46 + wobble(t, 2, 3) - 44 * ramp(t, 30, 60))]


def head_series(t):
    return [({"instance": "localhost:9090", "job": "prometheus"}, 148_230 + wobble(t, 1, 600))]


SIGNAL_FUNCS = {
    "node_cpu": node_cpu, "node_memory": node_memory, "node_disk": node_disk, "node_load": node_load,
    "http_rate": http_rate, "http_errors_code": http_errors, "http_p95": p95, "http_p99": lambda t: p95(t, .99),
    "kube_restarts": restarts_15m, "container_cpu": container_cpu, "container_memory": container_memory,
    "postgres_connections": pg_connections, "prom_head_series": head_series,
}
SIGNAL_BY_QUERY = {s.query: s.id for s in SIGNALS}
METRIC_NAMES = sorted({name for s in SIGNALS if s.id in SIGNAL_FUNCS for name in s.requires} | {
    "up", "http_requests_total", "kube_deployment_status_replicas_available", "kube_deployment_spec_replicas",
    "kube_pod_container_status_waiting_reason", "kube_endpoint_address_available", "scrape_duration_seconds"})


def by_keywords(query: str):
    """Answers for queries the model or a panel writes, by what they ask about."""
    q = query.replace(" ", "")
    if "replicas_available" in q and "payments-db" in q:
        return lambda t: [({"deployment": "payments-db", "namespace": NS}, 1.0)]
    if "replicas_available" in q and "payments-api" in q:
        return lambda t: [({"deployment": "payments-api", "namespace": NS}, 0.0 if ramp(t) > .5 else 2.0)]
    if "endpoint_address_available" in q:
        return lambda t: [({"endpoint": "payments-db", "namespace": NS}, 0.0 if t > T0 + 20 else 1.0)]
    if "waiting_reason" in q:
        return lambda t: [({"namespace": NS, "pod": p, "reason": "CrashLoopBackOff"}, 1.0) for p in PODS["payments-api"]] if ramp(t) > .3 else []
    if q.startswith("up"):
        return lambda t: [({"job": j, "instance": f"{j}-{i}:8080"}, 0.0 if j == "payments-api" and i == 0 and ramp(t) > .5 else 1.0) for j, n in JOBS.items() for i in range(n)]
    if "http_requests_total" in q and ("5.." in q or "code=~\"5" in q or "status=~\"5" in q):
        rows = http_errors
    elif "duration" in q or "histogram_quantile" in q:
        rows = p95
    elif "http_requests_total" in q:
        rows = http_rate
    elif "restarts" in q:
        rows = restarts_15m
    elif "pg_stat" in q:
        rows = pg_connections
    elif "memory" in q:
        rows = container_memory
    elif "cpu" in q:
        rows = container_cpu
    else:
        return lambda t: []
    for job in list(JOBS) + ["payments-db"]:
        if f'"{job}"' in q or f"={job}" in q:
            return lambda t, rows=rows, job=job: [r for r in rows(t) if job in (r[0].get("job"), r[0].get("pod", "").rsplit("-", 2)[0], r[0].get("instance", "").split(":")[0].replace("-exporter", ""))]
    if "sum(" in q and "by" not in q:
        return lambda t, rows=rows: [({}, sum(v for _, v in rows(t)) / (1 if "rate" in q and "100*" not in q else max(1, len(rows(t)))))]
    return rows


def series_for(query: str):
    sid = SIGNAL_BY_QUERY.get(query.strip())
    if sid:
        return SIGNAL_FUNCS.get(sid, lambda t: [])
    return by_keywords(query)


TARGETS = [(job, f"{job}-{i}:8080") for job, n in JOBS.items() for i in range(n)] + \
          [("node-exporter", f"{n}:9100") for n in NODES] + \
          [("kube-state-metrics", "kube-state-metrics.monitoring:8080"), ("postgres-exporter", "payments-db-exporter:9187"),
           ("prometheus", "localhost:9090"), ("alertmanager", "alertmanager.monitoring:9093"), ("loki", "loki.monitoring:3100"),
           ("cadvisor", "cadvisor:8080"), ("ingress-nginx", "ingress-nginx-controller:10254")]


def alerts():
    out = []
    if time.time() > T0 + 180:
        out.append({"labels": {"alertname": "HighErrorRate", "severity": "critical", "job": "checkout", "namespace": NS},
                    "annotations": {"summary": "More than 1% of checkout requests are failing", "description": "5xx ratio above 1% for 2 minutes."},
                    "state": "firing", "activeAt": iso_at(T0 + 180), "value": "4.9"})
    if time.time() > T0 + 240:
        out.append({"labels": {"alertname": "KubePodCrashLooping", "severity": "warning", "namespace": NS, "pod": PODS["payments-api"][0], "container": "app"},
                    "annotations": {"summary": "Pod shop/payments-api is crash looping", "description": "Pod is restarting repeatedly."},
                    "state": "firing", "activeAt": iso_at(T0 + 240), "value": "1"})
    if time.time() > T0 + 300:
        out.append({"labels": {"alertname": "TargetDown", "severity": "warning", "job": "payments-api"},
                    "annotations": {"summary": "1 of 2 payments-api targets are down"}, "state": "firing", "activeAt": iso_at(T0 + 300), "value": "50"})
    return out


class Prom(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    def _send(self, data, status=200):
        body = json.dumps({"status": "success", "data": data}).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _params(self):
        url = urlparse(self.path)
        params = {k: v[0] for k, v in parse_qs(url.query).items()}
        if self.command == "POST":
            raw = self.rfile.read(int(self.headers.get("Content-Length", 0))).decode()
            params.update({k: v[0] for k, v in parse_qs(raw).items()})
        return url.path, params

    def handle_req(self):
        path, p = self._params()
        now = time.time()
        if path.endswith("/status/buildinfo"):
            return self._send({"version": "3.7.2", "revision": "a1b2c3", "branch": "HEAD"})
        if path.endswith("/targets"):
            down = now > T0 + 300
            return self._send({"activeTargets": [{
                "labels": {"job": job, "instance": inst}, "scrapePool": job, "scrapeUrl": f"http://{inst}/metrics",
                "health": "down" if (down and inst == "payments-api-0:8080") else "up",
                "lastError": "Get \"http://payments-api-0:8080/metrics\": dial tcp 10.0.3.41:8080: connect: connection refused" if (down and inst == "payments-api-0:8080") else "",
                "lastScrape": iso_at(now - 7), "lastScrapeDuration": 0.012} for job, inst in TARGETS]})
        if path.endswith("/alerts"):
            return self._send({"alerts": alerts()})
        if path.endswith("/rules"):
            rules = [{"name": a["labels"]["alertname"], "query": "…", "type": "alerting", "state": "firing", "alerts": [a], "labels": a["labels"], "health": "ok"} for a in alerts()]
            return self._send({"groups": [{"name": "shop.rules", "file": "shop.yaml", "rules": rules}]})
        if "label/__name__/values" in path:
            return self._send(METRIC_NAMES)
        if path.endswith("/query_range"):
            start, end, step = float(p.get("start", now - 3600)), float(p.get("end", now)), float(p.get("step", 60))
            fn = series_for(p.get("query", ""))
            ts = [start + i * step for i in range(int((end - start) / step) + 1)][-11000:]
            buckets: dict[str, dict] = {}
            for t in ts:
                for labels, v in fn(t):
                    key = json.dumps(labels, sort_keys=True)
                    buckets.setdefault(key, {"metric": labels, "values": []})["values"].append([round(t, 3), f"{v:.6g}"])
            return self._send({"resultType": "matrix", "result": list(buckets.values())})
        if path.endswith("/query"):
            fn = series_for(p.get("query", ""))
            t = float(p.get("time", now))
            return self._send({"resultType": "vector", "result": [{"metric": l, "value": [t, f"{v:.6g}"]} for l, v in fn(t)]})
        if path.endswith("/series") or path.endswith("/labels"):
            return self._send([])
        return self._send({})

    do_GET = handle_req
    do_POST = handle_req


# --------------------------------------------------------------------------- Loki
LOG_LINES = {
    "checkout": [("error", "level=error msg=\"payment authorization failed\" order_id={o} upstream=payments-api status=503 duration_ms={d}"),
                 ("error", "level=error msg=\"POST /api/checkout 502\" order_id={o} reason=\"payments unavailable\""),
                 ("info", "level=info msg=\"POST /api/checkout 200\" order_id={o} duration_ms={d}")],
    "payments-api": [("fatal", "FATAL: could not connect to payments-db:5432: connection refused (retries exhausted after 5 attempts)"),
                     ("info", "INFO  payments-api v2.14.1 starting, connecting to postgres://payments-db:5432/payments")],
    "frontend": [("warn", "level=warn msg=\"checkout call failed\" status=502 path=/checkout"), ("info", "level=info msg=\"GET / 200\" duration_ms={d}")],
    "catalog": [("info", "level=info msg=\"GET /api/products 200\" duration_ms={d}")],
    "cart": [("info", "level=info msg=\"PUT /api/cart 200\" duration_ms={d}")],
}
ERRORS_5M = {"payments-api": 212, "checkout": 96, "frontend": 11, "cart": 0, "catalog": 0}
VOLUME_5M = {"payments-api": 260, "checkout": 1480, "frontend": 3100, "cart": 640, "catalog": 2200}


def make_lines(job: str, start_ns: int, end_ns: int, limit: int, text: str | None):
    rnd = random.Random(job)
    out = []
    t = end_ns
    while t > start_ns and len(out) < limit:
        t -= int(rnd.uniform(.4, 3.5) * 1e9)
        in_incident = t / 1e9 > T0 + 60
        choices = [c for c in LOG_LINES[job] if in_incident or c[0] in ("info",)]
        if job == "payments-api" and in_incident:
            choices = LOG_LINES[job]
        level, tmpl = rnd.choice(choices)
        line = tmpl.format(o=f"ord_{rnd.randint(100000, 999999)}", d=rnd.randint(18, 900))
        if text and text.lower() not in line.lower():
            continue
        out.append(([str(t), line], level))
    return out


class Loki(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    def _send(self, data):
        body = json.dumps({"status": "success", "data": data}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        url = urlparse(self.path)
        p = {k: v[0] for k, v in parse_qs(url.query).items()}
        q = p.get("query", "")
        r = ramp(time.time())
        if url.path.endswith("/labels"):
            return self._send(["job", "namespace", "pod", "level", "container"])
        if url.path.endswith("/query"):
            table = ERRORS_5M if "error|exception" in q else VOLUME_5M
            rows = [{"metric": {"job": j}, "value": [time.time(), str(int(v * (r if table is ERRORS_5M and j in ("payments-api", "checkout", "frontend") else 1)))]}
                    for j, v in table.items() if v]
            return self._send({"resultType": "vector", "result": rows})
        if url.path.endswith("/query_range"):
            m = re.search(r'\|[=~]\s*"([^"]+)"', q)
            text = m.group(1) if m and "|" not in m.group(1) else None
            jobs = [j for j in LOG_LINES if j in q] or list(LOG_LINES)
            if text is None and re.search(r"error|fatal|exception", q, re.I):
                text = None
                errors_only = True
            else:
                errors_only = False
            limit = int(p.get("limit", 40))
            result = []
            for j in jobs:
                lines = make_lines(j, int(p.get("start", (time.time() - 1800) * 1e9)), int(p.get("end", time.time() * 1e9)), limit * 3, text)
                if errors_only:
                    lines = [x for x in lines if x[1] in ("error", "fatal")]
                lines = lines[:limit]
                if lines:
                    result.append({"stream": {"job": j, "namespace": NS, "app": j}, "values": [v for v, _ in lines]})
            return self._send({"resultType": "streams", "result": result})
        return self._send({})


# --------------------------------------------------------------------------- Kubernetes
def build_cluster() -> fake_kube.ClusterState:
    s = fake_kube.ClusterState()
    ago = (time.time() - T0) / 60
    s.nodes = [{"metadata": {"name": n, "labels": {"node.kubernetes.io/instance-type": "m6i.xlarge"}}, "spec": {},
                "status": {"conditions": [{"type": "Ready", "status": "True"}], "capacity": {"cpu": "4", "memory": "16Gi"}}} for n in NODES]
    images = {"frontend": "ghcr.io/kestrelle/frontend:2.31.4", "checkout": "ghcr.io/kestrelle/checkout:4.12.0", "cart": "ghcr.io/kestrelle/cart:1.9.3",
              "catalog": "ghcr.io/kestrelle/catalog:3.4.0", "payments-api": "ghcr.io/kestrelle/payments-api:2.14.1", "payments-db": "bitnami/postgresql:16.4.0"}
    s.deployments = []
    s.pods = []
    for svc, pods in PODS.items():
        if svc == "payments-db":
            continue
        crashing = svc == "payments-api"
        d = fake_kube.deployment(NS, svc, len(pods), 0 if crashing else len(pods), image=images[svc])
        d["metadata"]["annotations"]["deployment.kubernetes.io/revision"] = {"frontend": "41", "checkout": "27", "cart": "12", "catalog": "19", "payments-api": "33"}[svc]
        s.deployments.append(d)
        for i, name in enumerate(pods):
            if crashing:
                p = fake_kube.pod(NS, name, svc, waiting="CrashLoopBackOff", last_reason="Error", exit_code=1, restarts=14 - i, ready=False, image=images[svc],
                                  limits={"cpu": "500m", "memory": "512Mi"}, created_minutes_ago=4000)
            else:
                p = fake_kube.pod(NS, name, svc, image=images[svc], limits={"cpu": "1", "memory": "1Gi"}, created_minutes_ago=200 + i * 7,
                                  ready=not (svc == "checkout" and i == 1))
            p["metadata"]["labels"]["pod-template-hash"] = name.split("-")[-2]
            p["metadata"]["ownerReferences"] = [{"kind": "ReplicaSet", "name": name.rsplit("-", 1)[0]}]
            s.pods.append(p)
    # The upgraded database: a StatefulSet pod whose labels no longer match the Service selector.
    db = fake_kube.pod(NS, "payments-db-0", None, image=images["payments-db"], created_minutes_ago=ago, limits={"cpu": "2", "memory": "4Gi"})
    db["metadata"]["labels"] = {"app.kubernetes.io/name": "postgresql", "app.kubernetes.io/instance": "payments-db", "role": "primary"}
    db["metadata"]["ownerReferences"] = [{"kind": "StatefulSet", "name": "payments-db"}]
    s.pods.append(db)
    s.services = [{"metadata": {"namespace": NS, "name": svc}, "spec": {"type": "ClusterIP", "selector": {"app": svc}, "ports": [{"port": 8080}]}}
                  for svc in PODS if svc != "payments-db"]
    s.services.append({"metadata": {"namespace": NS, "name": "payments-db", "labels": {"app.kubernetes.io/managed-by": "Helm"}},
                       "spec": {"type": "ClusterIP", "selector": {"app": "payments-db"}, "ports": [{"port": 5432}]}})
    s.events = [
        {"metadata": {"namespace": NS}, "involvedObject": {"kind": "Pod", "name": PODS["payments-api"][0]}, "reason": "BackOff",
         "message": "Back-off restarting failed container app in pod payments-api-6f7d8c9b5-7xk2p", "count": 61, "lastTimestamp": fake_kube.iso(.5), "type": "Warning"},
        {"metadata": {"namespace": NS}, "involvedObject": {"kind": "Pod", "name": PODS["payments-api"][1]}, "reason": "BackOff",
         "message": "Back-off restarting failed container app in pod payments-api-6f7d8c9b5-m4qzt", "count": 57, "lastTimestamp": fake_kube.iso(1.2), "type": "Warning"},
        {"metadata": {"namespace": NS}, "involvedObject": {"kind": "Pod", "name": PODS["checkout"][1]}, "reason": "Unhealthy",
         "message": "Readiness probe failed: HTTP probe failed with statuscode: 503", "count": 34, "lastTimestamp": fake_kube.iso(2), "type": "Warning"},
        {"metadata": {"namespace": NS}, "involvedObject": {"kind": "StatefulSet", "name": "payments-db"}, "reason": "SuccessfulCreate",
         "message": "create Pod payments-db-0 in StatefulSet payments-db successful", "count": 1, "lastTimestamp": fake_kube.iso(ago), "type": "Normal"},
    ]
    crash_log = ("2026-11-16T22:16:41Z INFO  payments-api v2.14.1 starting, connecting to postgres://payments-db:5432/payments\n"
                 "2026-11-16T22:16:42Z WARN  database not reachable, retrying (1/5)\n"
                 "2026-11-16T22:16:50Z WARN  database not reachable, retrying (5/5)\n"
                 "2026-11-16T22:16:51Z FATAL could not connect to payments-db:5432: connection refused (retries exhausted after 5 attempts)\n"
                 "2026-11-16T22:16:51Z INFO  shutting down, exit code 1")
    for name in PODS["payments-api"]:
        s.logs[(NS, name, True)] = crash_log
        s.logs[(NS, name, False)] = crash_log.splitlines()[0]
    for svc in ("checkout", "frontend", "cart", "catalog"):
        for name in PODS[svc]:
            s.logs[(NS, name, False)] = "\n".join(make_lines(svc, int((time.time() - 600) * 1e9), int(time.time() * 1e9), 1, None)[0][0][1] for _ in range(1))
    s.logs[(NS, "payments-db-0", False)] = ("LOG:  database system is ready to accept connections\nLOG:  checkpoint complete: wrote 412 buffers (2.5%)")
    return s


# --------------------------------------------------------------------------- Ollama: a scripted investigator
def tool_calls_for_round(n: int, question: str):
    q = question.lower()
    if "catalog" in q:  # a quick, older investigation
        plan = [[("run_range_query", {"query": "histogram_quantile(0.95, sum by (job, le) (rate(http_request_duration_seconds_bucket{job=\"catalog\"}[5m])))", "minutes": 60})]]
    else:
        plan = [
            [("get_kubernetes_state", {"resource": "problems", "namespace": NS}), ("query_logs", {"query": '{job="checkout"} |= "error"', "minutes": 30})],
            [("get_pod_logs", {"namespace": NS, "pod": "payments-api", "previous": True}), ("get_kubernetes_state", {"resource": "services", "namespace": NS})],
            [("get_recent_changes", {"contains": "payments"}), ("run_range_query", {"query": "sum by (instance) (pg_stat_activity_count)", "minutes": 60})],
        ]
    return plan[n] if n < len(plan) else None


def final_answer(question: str, tool_text: str, short: bool) -> str:
    if "catalog" in question.lower():
        return ("## Summary\nCatalog latency is normal now. Its p95 stayed near 92 ms over the last hour, so there is nothing to fix.\n\n"
                "## Likely root cause\nNo problem found.\nConfidence: Medium\nThe range query shows a flat p95 with no step change.\n\n"
                "## Evidence\n- `histogram_quantile(0.95, sum by (job, le) (rate(http_request_duration_seconds_bucket{job=\"catalog\"}[5m])))` stayed near 0.092 s.\n\n"
                "## Next checks\n- Look at a longer window if users still report slowness.")
    restarts = "14" if "14" in tool_text else "several"
    body = (
        "## Summary\nCheckout is failing because payments-api can't reach its database. The payments-db Helm upgrade to 3.8.0 changed the database pod's labels, "
        "so the `payments-db` Service selects no pods, and payments-api crash-loops on start.\n\n"
        "## Likely root cause\nThe `payments-db` Service selector `app=payments-db` matches no pod after the upgrade: the new pod is labeled "
        "`app.kubernetes.io/name=postgresql`. payments-api exits with code 1 when it can't connect to `payments-db:5432`, and checkout returns 502 when payments is unavailable.\n"
        "Confidence: High\nThe crash log, the empty Service, and the upgrade time all line up, and nothing else changed in the shop namespace.\n\n"
        "## Evidence\n"
        f"- payments-api is in CrashLoopBackOff with {restarts} restarts, exit code 1.\n"
        "- Its previous container logged `FATAL could not connect to payments-db:5432: connection refused`.\n"
        "- The `payments-db` Service selector reaches 0 ready pods.\n"
        "- `Helm upgrade payments-db 3.7.2 → 3.8.0` was recorded right before the errors began.\n"
        "- Checkout failed requests reached 4.9%, against a 1% limit, and checkout logs show `payment authorization failed ... status=503`.\n"
        "- `sum by (instance) (pg_stat_activity_count)` fell to almost no connections right after the upgrade.\n"
        "- The other problems are symptoms of the same cause: HighErrorRate and TargetDown are firing, payments-api-0:8080 is down, "
        "Container restarts, 15 min is over its limit for both payments-api pods, the Request rate of payments-api dropped, "
        "and Response time, p95 and Response time, p99 rose for checkout, frontend, and payments-api.\n"
    )
    if short:
        return body + ("\n## Next checks\n- `kubectl -n shop get endpoints payments-db` should show no addresses.\n"
                       "- `kubectl -n shop get pod payments-db-0 --show-labels`\n- Follow the workflow **Service selects no pods**.")
    return body + (
        "\n## Competing explanation\nThe database itself could be down. That's ruled out: payments-db-0 is Running and Ready, and its log says it is ready to accept connections.\n\n"
        "## Next checks\n- `kubectl -n shop get endpoints payments-db` should show no addresses.\n"
        "- `kubectl -n shop get pod payments-db-0 --show-labels` to compare its labels with the Service selector.\n"
        "- `helm -n shop diff revision payments-db 11 12` to see the label change in the chart.\n\n"
        "## Suggested remediation\n"
        "- Roll back the chart: `helm -n shop rollback payments-db 11`. Risk: low. Undo by upgrading to 3.8.0 again.\n"
        "- Or set the Service selector to the new labels in the chart values and upgrade. Risk: medium, since other clients may rely on the old labels.\n"
        "- Then restart payments-api so it reconnects at once: `kubectl -n shop rollout restart deploy/payments-api`. Risk: low.\n"
        "- Matching workflow: **Service selects no pods**.")


class Ollama(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    def _json(self, body, status=200):
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/api/tags":
            self._json({"models": [
                {"name": "qwen3:32b", "size": 20_200_000_000, "details": {"parameter_size": "32.8B", "family": "qwen3"}},
                {"name": "llama3.1:8b", "size": 4_920_000_000, "details": {"parameter_size": "8.0B", "family": "llama"}},
                {"name": "gpt-oss:20b", "size": 13_800_000_000, "details": {"parameter_size": "20.9B", "family": "gptoss"}},
            ]})
        else:
            self._json({"error": "not found"}, 404)

    def _line(self, obj):
        self.wfile.write((json.dumps(obj) + "\n").encode())
        self.wfile.flush()

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
        if self.path != "/api/chat":
            return self._json({"error": "not found"}, 404)
        self.send_response(200)
        self.send_header("Content-Type", "application/x-ndjson")
        self.send_header("Connection", "close")
        self.end_headers()
        self.close_connection = True
        msgs = body["messages"]
        system = msgs[0]["content"] if isinstance(msgs[0]["content"], str) else json.dumps(msgs[0]["content"])
        if "Turn this investigation into a remediation workflow" in system:
            wf = {"name": "Restore a Service that selects no pods", "summary": "When a chart upgrade changes pod labels, point the Service back at the pods.", "risk": "low",
                  "match": {"alerts": ["KubePodCrashLooping"], "keywords": ["selects no pods", "connection refused"]},
                  "steps": [{"title": "Confirm the Service has no endpoints", "detail": "An empty endpoint list confirms the selector matches nothing.", "command": "kubectl -n shop get endpoints payments-db", "risk": "none", "undo": "", "verify": "ENDPOINTS shows <none>."},
                            {"title": "Roll back the chart", "detail": "Return to the last revision whose labels matched.", "command": "helm -n shop rollback payments-db 11", "risk": "low", "undo": "helm -n shop upgrade payments-db bitnami/postgresql --version 16.4.0", "verify": "Endpoints list one address."},
                            {"title": "Restart payments-api", "detail": "So it reconnects at once instead of waiting for its back-off.", "command": "kubectl -n shop rollout restart deploy/payments-api", "risk": "low", "undo": "", "verify": "Both pods are Ready."}]}
            text = json.dumps(wf)
            for i in range(0, len(text), 40):
                self._line({"message": {"role": "assistant", "content": text[i:i + 40]}, "done": False})
            self._line({"message": {"role": "assistant", "content": ""}, "done": True, "done_reason": "stop", "prompt_eval_count": 2400, "eval_count": 380})
            return
        question = next((m["content"] for m in msgs if m["role"] == "user"), "")
        rounds = sum(1 for m in msgs if m["role"] == "assistant")
        calls = tool_calls_for_round(rounds, question) if body.get("tools") else None
        time.sleep(1.2)  # the model "thinks"
        if calls:
            self._line({"message": {"role": "assistant", "content": "", "tool_calls": [{"function": {"name": n, "arguments": a}} for n, a in calls]}, "done": False})
            self._line({"message": {"role": "assistant", "content": ""}, "done": True, "done_reason": "stop", "prompt_eval_count": 3100 + 900 * rounds, "eval_count": 64})
            return
        tool_text = " ".join(m.get("content", "") for m in msgs if m["role"] == "tool")
        short = "under 250 words" in system
        for word in re.findall(r"\S+\s*", final_answer(question, tool_text, short)):
            self._line({"message": {"role": "assistant", "content": word}, "done": False})
            time.sleep(0.012)
        self._line({"message": {"role": "assistant", "content": ""}, "done": True, "done_reason": "stop", "prompt_eval_count": 5200, "eval_count": 410})


def start(handler, port):
    server = ThreadingHTTPServer(("127.0.0.1", port), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


if __name__ == "__main__":
    fake_kube.FakeKube.state = build_cluster()
    start(Prom, 19090)
    start(Loki, 13100)
    start(fake_kube.FakeKube, 16443)
    start(Ollama, 11434)
    with open("/home/claude/demo-lab/t0.json", "w") as f:
        json.dump({"t0": T0}, f)
    print("fakes up, incident at", iso_at(T0), flush=True)
    while True:
        time.sleep(3600)
