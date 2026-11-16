"""Helpers for driving the running console through its own API."""
import json
import sys

import httpx

BASE = "http://127.0.0.1:8000"
EMAIL = "maya.benali@kestrelle.example"
PASSWORD = "Kestrelle-Demo-Passphrase-2026"


def client() -> httpx.Client:
    c = httpx.Client(base_url=BASE, timeout=120, headers={"Origin": BASE, "Accept": "application/json"})
    for email, pw in ((EMAIL, PASSWORD), ("admin@rootcause.local", "admin")):
        r = c.post("/api/auth/login", json={"email": email, "password": pw})
        if r.status_code == 200:
            return c
    sys.exit(f"login failed: {r.status_code} {r.text}")


def call(c: httpx.Client, method: str, path: str, body=None, ok=(200, 201, 202, 204)):
    r = c.request(method, path, json=body)
    if r.status_code not in ok:
        print(f"!! {method} {path} -> {r.status_code} {r.text[:400]}")
        return None
    try:
        return r.json()
    except json.JSONDecodeError:
        return r.text
