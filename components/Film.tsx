"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

/** Where each part of the film starts, in seconds. Both cuts share the same timing. */
const CHAPTERS: [string, number][] = [["Alert", 0], ["Ask", 10.78], ["Evidence", 15.47], ["Cause", 22.03], ["Check", 28.13], ["Fix", 32.35]];
const LENGTH = 44.06;
const PHONE = "(max-width: 600px)";

/** One incident, start to finish. Plays by itself while it's in view, unless the visitor paused it or prefers less motion.
 *  It starts muted, because browsers block autoplay with sound. The sound button turns the music on. */
export default function Film() {
  const video = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const held = useRef(false); // the visitor paused it, or it has ended: don't restart it on scroll
  const [state, setState] = useState<"idle" | "playing" | "paused" | "ended">("idle");

  const [muted, setMuted] = useState(true);

  const play = () => { held.current = false; video.current?.play().catch(() => {}); }; // the poster stays if playback is blocked

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    held.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) v.pause();
      else if (e.intersectionRatio >= 0.1 && !held.current) v.play().catch(() => {});
    }, { threshold: [0, 0.1] });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  // The progress bar follows the film frame by frame, without re-rendering.
  useEffect(() => {
    const paint = () => {
      const t = video.current?.currentTime ?? 0;
      [...(bar.current?.children ?? [])].forEach((el, i) => {
        const from = CHAPTERS[i][1], to = CHAPTERS[i + 1]?.[1] ?? LENGTH;
        (el as HTMLElement).style.setProperty("--p", String(Math.min(1, Math.max(0, (t - from) / (to - from)))));
        if (t >= from && t < to) el.setAttribute("aria-current", "true"); else el.removeAttribute("aria-current");
      });
    };
    if (state === "idle") return;
    paint();
    if (state !== "playing") return;
    let id = requestAnimationFrame(function loop() { paint(); id = requestAnimationFrame(loop); });
    return () => cancelAnimationFrame(id);
  }, [state]);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) play(); else { held.current = true; v.pause(); }
  };
  const sound = () => { const v = video.current; if (v) { v.muted = !v.muted; setMuted(v.muted); if (!v.muted && v.paused) play(); } };
  const jump = (to: number) => { const v = video.current; if (v) { v.currentTime = to; play(); } };
  const label = state === "playing" ? "Pause the film" : state === "ended" ? "Replay the film" : "Play the film";

  return (
    <figure className="film">
      <div className="screen">
        <div className="reel" data-started={state !== "idle" || undefined}>
          <video ref={video} muted playsInline preload="none" onClick={toggle}
            onPlaying={() => setState("playing")} onPause={(e) => { if (!e.currentTarget.ended) setState((s) => (s === "idle" ? s : "paused")); }}
            onEnded={() => { held.current = true; setState("ended"); }}
            aria-label="A short film. At 3 a.m., checkout requests are failing. Someone asks the console why. It runs eight read-only queries and finds three clues, then names the cause: a database upgrade changed the pod's labels. It checks its own answer, confidence high, and the team makes the fix.">
            <source media={PHONE} src="/shots/story-phone.webm" type='video/webm; codecs="av01.0.08M.08, opus"' />
            <source media={PHONE} src="/shots/story-phone.mp4" type="video/mp4" />
            <source src="/shots/story.webm" type='video/webm; codecs="av01.0.08M.08, opus"' />
            <source src="/shots/story.mp4" type="video/mp4" />
          </video>
          <picture>
            <source media={PHONE} srcSet="/shots/story-phone.webp" />
            <img src="/shots/story.webp" width={1920} height={1080} alt="" fetchPriority="high" />
          </picture>
        </div>
      </div>
      <div className="film-bar">
        <button type="button" className="film-play" onClick={toggle} aria-label={label}><Icon name={state === "playing" ? "pause" : state === "ended" ? "replay" : "play"} /></button>
        <button type="button" className="film-play" onClick={sound} aria-label={muted ? "Turn sound on" : "Mute"}><Icon name={muted ? "muted" : "sound"} /></button>
        <div className="chapters" ref={bar} role="group" aria-label="Parts of the film">
          {CHAPTERS.map(([name, at]) => <button key={name} type="button" onClick={() => jump(at)}><span>{name}</span></button>)}
        </div>
      </div>
    </figure>
  );
}
