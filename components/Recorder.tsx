"use client";

import { useState } from "react";
import { ASKED, connections, failed, restarts, START, STEP, UPGRADE } from "@/lib/incident";

/*
 * The hero: three signals from one incident on a shared clock, like a chart recorder.
 * The line where the Helm upgrade lands is the root cause; every trace turns red after it breaks.
 * Drag, hover, or use the arrow keys to read the values at any moment.
 */
const LAST = failed.length - 1;
const SPAN = LAST + 4;                       // a little empty paper after the newest reading
const pct = (i: number) => (i / SPAN) * 100;
const at = (unix: number) => (unix - START) / STEP;
const clock = (i: number) => new Date((START + i * STEP) * 1000).toISOString().slice(11, 16);

type Trace = { name: string; data: number[]; max: number; broke: number; step?: boolean; read: (v: number) => string };
const TRACES: Trace[] = [
  { name: "payments-db connections", data: connections, max: 56, broke: 49, read: (v) => String(v) },
  { name: "payments-api restarts", data: restarts, max: 16, broke: 51, step: true, read: (v) => String(v) },
  { name: "checkout requests failing", data: failed, max: 6, broke: 50, read: (v) => `${v.toFixed(1)}%` },
];

const y = (v: number, max: number) => 100 - (v / max) * 100;
function line({ data, max, step }: Trace, from: number, to: number) {
  let d = `M${from} ${y(data[from], max)}`;
  for (let i = from + 1; i <= to; i++) d += step ? `H${i}V${y(data[i], max)}` : `L${i} ${y(data[i], max)}`;
  return d;
}

// One rule every two minutes, a stronger one every ten, on the real clock.
const RULES = Array.from({ length: Math.floor(SPAN * STEP / 120) }, (_, n) => {
  const unix = Math.ceil(START / 120) * 120 + n * 120;
  return { i: at(unix), major: unix % 600 === 0 };
}).filter((r) => r.i < SPAN);

function phase(i: number) {
  if (i < at(UPGRADE)) return "Nothing is wrong yet. A few checkout requests fail, as they always do.";
  if (i < 52) return "payments-db is upgraded with Helm, and its connections drop to almost none.";
  if (i < at(ASKED)) return "payments-api can't reach its database and restarts again and again. Checkout starts to fail.";
  return "Root cause: the upgrade changed the database pod's labels, so the payments-db Service no longer finds it.";
}

export default function Recorder() {
  const [i, setI] = useState(LAST);
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;   // touch drags the slider itself
    const r = e.currentTarget.getBoundingClientRect();
    setI(Math.max(0, Math.min(LAST, Math.round(((e.clientX - r.left) / r.width) * SPAN))));
  };

  return (
    <figure className="rec">
      <div className="rec-body">
        {TRACES.map((t) => (
          <div className="rec-row" key={t.name}>
            <div className="rec-label">
              <span>{t.name}</span>
              <strong className={i >= t.broke ? "bad" : undefined}>{t.read(t.data[i])}</strong>
            </div>
            <div className="rec-plot"><div>
              <svg viewBox={`0 0 ${SPAN} 100`} preserveAspectRatio="none" aria-hidden="true">
                {RULES.map((r) => <line key={r.i} className={r.major ? "major" : undefined} x1={r.i} x2={r.i} y1="-20" y2="120" />)}
                <path d={line(t, 0, t.broke)} />
                <path className="bad" d={line(t, t.broke, LAST)} />
              </svg>
              <i className={i >= t.broke ? "pen bad" : "pen"} style={{ left: `${pct(i)}%`, top: `${y(t.data[i], t.max)}%` }} />
            </div></div>
          </div>
        ))}
        <div className="rec-over" onPointerMove={move} onPointerLeave={() => setI(LAST)}>
          <div className="rec-cause" style={{ left: `${pct(at(UPGRADE))}%` }}><span>Helm upgrade<span>, payments-db 3.8.0</span></span></div>
          <div className="rec-cursor" style={{ left: `${pct(i)}%` }} />
          <input type="range" min={0} max={LAST} value={i} onChange={(e) => setI(Number(e.target.value))} style={{ width: `${pct(LAST)}%` }}
            aria-label="Move through the incident"
            aria-valuetext={`${clock(i)}. ${TRACES.map((t) => `${t.name} ${t.read(t.data[i])}`).join(", ")}. ${phase(i)}`} />
        </div>
      </div>
      <div className="rec-axis" aria-hidden="true">
        {RULES.filter((r) => r.major).map((r) => <span key={r.i} style={{ left: `${pct(r.i)}%` }}>{clock(r.i)}</span>)}
      </div>
      <figcaption><time>{clock(i)}</time><p>{phase(i)}</p><small>Simulated incident, the same one as in the live demo. Move across the chart to replay it.</small></figcaption>
    </figure>
  );
}
