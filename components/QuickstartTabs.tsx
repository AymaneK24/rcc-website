"use client";

import { Fragment, useRef, useState } from "react";
import { docs, REPO_URL } from "@/lib/site";
import CopyButton from "./CopyButton";

type Line = [cmd: string, comment?: string];
const TABS: { id: string; label: string; lines: Line[] }[] = [
  { id: "docker", label: "Docker Compose", lines: [
    [`git clone ${REPO_URL}.git`], ["cd SRE-AI-Agent"],
    ["sh deploy/setup-env.sh", "writes .env and prints your password"],
    ["docker compose up -d --build"], ["docker compose ps", "console, postgres, caddy"]] },
  { id: "k8s", label: "Kubernetes", lines: [
    ["kubectl apply -f deploy/k8s/reader-rbac.yaml", "namespace and read-only account"],
    ["kubectl apply -f deploy/k8s/postgres.yaml"], ["kubectl apply -f deploy/k8s/console.yaml"],
    ["kubectl apply -f deploy/k8s/caddy.yaml"], ["kubectl apply -f deploy/k8s/networkpolicy.yaml"]] },
  { id: "demo", label: "Try the demo", lines: [
    ["kubectl apply -f deploy/examples/shop-simulation.yaml"], ["kubectl -n shop get pods -w"],
    ["", "after 1 to 3 minutes, open Investigate and ask:"], ["", "\"Why is payment crash-looping?\""]] },
  { id: "dev", label: "Develop", lines: [
    ["python3 -m venv .venv && source .venv/bin/activate"], ["pip install -r requirements-dev.txt"],
    ["RCC_ALLOW_LOOPBACK_TARGETS=true python -m app"], ["ruff check . && pytest"]] },
];

/** A small shell highlighter: programs, flags, strings, VAR=value, and && / |. */
function highlight(cmd: string) {
  const out: React.ReactNode[] = [];
  let atStart = true;
  cmd.split(/(\s+)/).forEach((tok, i) => {
    if (!tok) return;
    if (/^\s+$/.test(tok)) { out.push(tok); return; }
    let cls: string | undefined;
    if (tok === "&&" || tok === "|") { cls = "o"; atStart = true; }
    else if (atStart && /^[A-Z_][A-Z0-9_]*=/.test(tok)) cls = "v";
    else if (atStart) { cls = "k"; atStart = false; }
    else if (tok.startsWith("-")) cls = "f";
    else if (/^["']/.test(tok)) cls = "s";
    out.push(cls ? <span key={i} className={cls}>{tok}</span> : tok);
  });
  return out;
}

export default function QuickstartTabs() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const select = (i: number) => { setActive(i); refs.current[i]?.focus(); };

  return (
    <div className="tabs">
      <div className="tablist" role="tablist" aria-label="Install method">
        {TABS.map((t, i) => (
          <button key={t.id} ref={(el) => { refs.current[i] = el; }} role="tab" id={`tab-${t.id}`} aria-controls={`panel-${t.id}`}
            aria-selected={i === active} tabIndex={i === active ? 0 : -1} onClick={() => setActive(i)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") select((i + 1) % TABS.length);
              if (e.key === "ArrowLeft") select((i - 1 + TABS.length) % TABS.length);
              if (e.key === "Home") { e.preventDefault(); select(0); }
              if (e.key === "End") { e.preventDefault(); select(TABS.length - 1); }
            }}>
            {t.label}
          </button>
        ))}
      </div>
      {TABS.map((t, i) => {
        const copyText = t.lines.map(([c]) => c).filter(Boolean).join("\n");
        return (
          <div key={t.id} className="tabpanel" role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={i !== active}>
            <pre><code>{t.lines.map(([cmd, comment], j) => (
              <Fragment key={j}>
                {comment && <span className="ln c"># {comment}</span>}
                {cmd && <span className="ln cmd">{highlight(cmd)}</span>}
              </Fragment>
            ))}</code></pre>
            <CopyButton text={copyText} />
          </div>
        );
      })}
      <div className="tab-foot">
        Certificates, Azure VMs, AKS, and offline servers are covered in the <a href={docs("docs/DEPLOY.md")}>deployment guide</a>.
      </div>
    </div>
  );
}
