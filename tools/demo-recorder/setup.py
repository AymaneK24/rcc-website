"""Fills the Kestrelle installation: changes, team, alert channels, budget, a project."""
import json
import time
from datetime import datetime, timezone

from lab import call, client

c = client()
T0 = json.load(open("/home/claude/demo-lab/t0.json"))["t0"]


def iso(ts):
    return datetime.fromtimestamp(ts, timezone.utc).isoformat().replace("+00:00", "Z")


# Deployment events, through the real webhook
hooks = call(c, "GET", "/api/org/webhooks")
print("webhooks", hooks)
token = hooks.get("token") or (hooks.get("changes_url") or hooks.get("changes", "")).rstrip("/").split("/")[-1]
changes = [
    ("payments-db", "Helm upgrade payments-db 3.7.2 → 3.8.0", "helm", T0 - 40, {"chart": "bitnami/postgresql 16.4.0", "revision": 12, "by": "argocd"}),
    ("checkout", "Deploy checkout v4.12.0", "GitHub Actions", T0 - 3 * 3600, {"commit": "9f3c2e1", "by": "y.amrani"}),
    ("frontend", "Deploy frontend v2.31.4", "GitHub Actions", T0 - 26 * 3600, {"commit": "4b7a0d9", "by": "s.idrissi"}),
    ("catalog", "Deploy catalog v3.4.0", "GitHub Actions", T0 - 50 * 3600, {"commit": "e12f8aa", "by": "k.tazi"}),
]
for service, title, origin, ts, detail in changes:
    print(call(c, "POST", f"/hooks/changes/{token}", {"service": service, "title": title, "origin": origin, "ts": iso(ts), "detail": detail}))

# The team
for email, name, role in [("youssef.amrani@kestrelle.example", "Youssef Amrani", "engineer"), ("sara.idrissi@kestrelle.example", "Sara Idrissi", "admin"),
                          ("karim.tazi@kestrelle.example", "Karim Tazi", "engineer"), ("lina.haddad@kestrelle.example", "Lina Haddad", "viewer")]:
    call(c, "POST", "/api/org/members/invite", {"email": email, "name": name, "role": role})

# Alert channels (not tested, so nothing is sent)
call(c, "POST", "/api/org/channels", {"kind": "slack", "name": "#incidents", "min_severity": "warning", "url": "https://hooks.slack.com/services/T0KESTREL/B0INCIDENT/demo"})
call(c, "POST", "/api/org/channels", {"kind": "email", "name": "On-call email", "min_severity": "critical", "recipients": ["oncall@kestrelle.example"]})
call(c, "PUT", "/api/org/auto-investigate", {"enabled": True, "per_hour": 5})
call(c, "PUT", "/api/org/spend", {"monthly_budget_usd": 150, "max_tokens_per_investigation": 400000, "prices": {}})

# A project for the checkout platform
proj = call(c, "POST", "/api/projects", {"name": "Checkout platform", "description": "Everything behind placing an order: frontend, checkout, payments, and the payments database.",
                                          "source_ids": [1], "namespaces": ["shop"]})
print("project", proj and proj.get("id"))
print(call(c, "GET", "/api/workflows") and "workflows ok")
