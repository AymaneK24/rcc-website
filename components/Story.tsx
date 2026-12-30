"use client";

import { useEffect, useRef, useState } from "react";
import Shot from "./Shot";

const STEPS = [
  { title: "It's already watching.", text: "The console reads your metrics, logs, and cluster every few seconds, and lists problems under their likely cause.",
    shot: <Shot name="attention" w={1462} h={1148} alt="Needs attention: payments-api is crash-looping, with the related down target and alert grouped under it" /> },
  { title: "Ask, and it goes looking.", text: "It runs the obvious queries first. Then the model picks its own, up to 10, all read-only. You see every one of them.",
    shot: <Shot name="evidence" w={1410} h={1703} alt="Eight pieces of evidence: log searches, Kubernetes state, pod logs, recent changes, and metrics over time" /> },
  { title: "It names the cause.", text: "In plain words, with the evidence behind it, how confident it is, and what else could explain it.",
    shot: <Shot name="answer" w={1320} h={1076} alt="Summary: checkout is failing because payments-api can't reach its database. A Helm upgrade changed the database pod's labels." /> },
  { title: "Then the answer gets checked.", text: "Every number it cites is compared with your data, and every query it cites runs again. If something doesn't hold up, confidence drops. Checks can't prove a diagnosis is right, so the evidence always stays beside it.",
    shot: <Shot name="verified" w={900} h={243} alt="Confidence after checks: High. 5 of 5 cited numbers match the data. 1 of 1 cited queries ran successfully." /> },
];

/** The screen stays put while the steps scroll past it. On small screens each step carries its own picture. */
export default function Story() {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const items = Array.from(list.current?.children ?? []);
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setActive(items.indexOf(e.target)); }), { rootMargin: "-50% 0px -50% 0px" });
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="story">
      <ol ref={list}>
        {STEPS.map((s, i) => (
          <li key={s.title} className={i === active ? "on" : undefined}>
            <h3>{s.title}</h3><p>{s.text}</p>
            <div className="story-inline">{s.shot}</div>
          </li>
        ))}
      </ol>
      <div className="story-stage" aria-hidden="true">
        {STEPS.map((s, i) => <div key={s.title} className={i === active ? "on" : undefined}>{s.shot}</div>)}
      </div>
    </div>
  );
}
