"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

const STOPS = [
  { step: 1, label: "Overview" },
  { step: 2, label: "Investigation" },
  { step: 4, label: "Ask a question" },
  { step: 5, label: "Workflows" },
  { step: 6, label: "Projects" },
  { step: 7, label: "Logs" },
];

/** The real console UI, running in the page against recorded sample data. Loads only when scrolled near. */
export default function LiveDemo() {
  const frameWrap = useRef<HTMLDivElement>(null);
  const [load, setLoad] = useState(false);
  const [step, setStep] = useState(1);

  useEffect(() => {
    const el = frameWrap.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { setLoad(true); io.disconnect(); } }, { rootMargin: "400px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="demo">
      <div className="demo-stops" role="group" aria-label="Jump to a part of the demo">
        {STOPS.map((s) => (
          <button key={s.step} type="button" aria-pressed={step === s.step} onClick={() => setStep(s.step)}>{s.label}</button>
        ))}
      </div>
      <div className="browser" ref={frameWrap}>
        <div className="browser-bar">
          <span className="dots" aria-hidden="true"><i /><i /><i /></span>
          <span className="browser-url"><Icon name="lockSmall" strokeWidth={2} />rootcause.kestrelle.example</span>
          <a className="browser-open" href={`/demo/index.html?step=${step}`} target="_blank" rel="noopener"><Icon name="maximize" />Open full screen</a>
        </div>
        {load ? (
          <iframe key={step} src={`/demo/index.html?embed=1&step=${step}`} title="Root Cause Console live demo" loading="lazy" />
        ) : (
          <div className="browser-placeholder">Loading the demo</div>
        )}
      </div>
    </div>
  );
}
