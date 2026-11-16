"""Runs real investigations against the fakes and records the event stream with timings."""
import json
import os
import time

from lab import BASE, call, client

os.makedirs("/home/claude/demo-lab/rec", exist_ok=True)
c = client()


def investigate(prompt: str, style: str, record_as: str | None):
    conv = call(c, "POST", "/api/conversations", {"title": "New investigation"})
    run = call(c, "POST", f"/api/conversations/{conv['id']}/messages", {"prompt": prompt, "answer_style": style})
    print("conversation", conv["id"], "run", run)
    events, start = [], time.time()
    with c.stream("GET", f"/api/runs/{run['run_id']}/stream", timeout=300) as r:
        for line in r.iter_lines():
            if line.strip():
                events.append({"t": round(time.time() - start, 3), "event": json.loads(line)})
    print(f"  {len(events)} events in {time.time() - start:.1f}s:", sorted({e['event'].get('type') for e in events}))
    if record_as:
        with open(f"/home/claude/demo-lab/rec/{record_as}.json", "w") as f:
            json.dump({"conversation_id": conv["id"], "prompt": prompt, "events": events}, f)
    return conv["id"]


investigate("Why was catalog slow this morning?", "short", None)
main_id = investigate("Why are checkout requests failing?", "report", "run-main")
detail = call(c, "GET", f"/api/conversations/{main_id}")
msgs = detail.get("messages", [])
answer = next((m for m in reversed(msgs) if m.get("role") == "assistant"), {})
print(json.dumps({k: v for k, v in answer.items() if k not in ("content",)}, default=str)[:2500])
print(answer.get("content", "")[:600])
