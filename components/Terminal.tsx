"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

type Line = { kind: "q" | "c" | "tool" | "out" | "ans" | "ok" | "meta"; node: React.ReactNode };

const LINES: Line[] = [
  { kind: "q", node: "Why is payment crash-looping?" },
  { kind: "c", node: "Console gathered 3 pieces of evidence before the model started" },
  { kind: "tool", node: <><b>get_kubernetes_state</b>(view=&quot;problems&quot;, namespace=&quot;shop&quot;)</> },
  { kind: "out", node: <>payment   <span className="t-warn">CrashLoopBackOff</span>   restarts 14   <span className="t-err">exit code 1</span></> },
  { kind: "tool", node: <><b>get_pod_logs</b>(pod=&quot;payment-7d9f4&quot;, previous=true)</> },
  { kind: "out", node: <><span className="t-err">ERROR</span> could not connect to postgres:5432: connection refused</> },
  { kind: "tool", node: <><b>describe_object</b>(kind=&quot;Service&quot;, name=&quot;postgres&quot;)</> },
  { kind: "out", node: <>selector app=postgres   endpoints <span className="t-warn">&lt;none&gt;</span></> },
  { kind: "tool", node: <><b>run_range_query</b>(kube_deployment_status_replicas_available{"{"}deployment=&quot;postgres&quot;{"}"}[1h])</> },
  { kind: "out", node: <>first 1   last <span className="t-err">0</span>   biggest change 31 min ago</> },
  { kind: "ans", node: <><strong>Root cause, high confidence:</strong> the postgres Service has no pods behind it, so payment can&apos;t reach its database and exits on start. Payment is a symptom, not the cause.</> },
  { kind: "ok", node: <>{["3 cited numbers match your data", "2 cited queries ran again", "Competing explanation considered"].map((t) => <span key={t} className="badge"><Icon name="check" strokeWidth={2.5} /><span className="sr-only">✓ </span>{t}</span>)}</> },
  { kind: "meta", node: "4 tool calls, 6,120 tokens, 11.4 s" },
];

const delay = (k: Line["kind"]) => (k === "tool" ? 750 : k === "ans" ? 1100 : 420);

export default function Terminal() {
  const [shown, setShown] = useState(0);
  const body = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const play = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(LINES.length); return; }
    setShown(0);
    let t = 200;
    LINES.forEach((l, i) => {
      timers.current.push(setTimeout(() => setShown(i + 1), t));
      t += delay(l.kind);
    });
  }, []);

  // Plays once, when the transcript scrolls into view.
  useEffect(() => {
    const el = body.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { play(); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(el);
    return () => { io.disconnect(); timers.current.forEach(clearTimeout); };
  }, [play]);

  return (
    <figure className="terminal" aria-label="Example investigation">
      <div className="term-bar">
        <span className="dots" aria-hidden="true"><i /><i /><i /></span>
        <span>Investigate, shop namespace</span>
        <button type="button" onClick={play}><Icon name="rotate" strokeWidth={2} />Replay</button>
      </div>
      <div className="term-body" ref={body}>
        {LINES.map((l, i) => (
          <div key={i} className={`ln t-${l.kind}${i < shown ? " on" : ""}`}>{l.node}</div>
        ))}
      </div>
    </figure>
  );
}
