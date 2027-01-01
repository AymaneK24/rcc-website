"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

const PHONE = "(max-width: 600px)";

/** One incident, start to finish. Plays by itself while it's in view, unless the visitor paused it or prefers less motion.
 *  Sound is on by default. Where the browser blocks autoplay with sound, it starts muted and the sound comes on with the
 *  visitor's first click, tap, or key press. */
export default function Film() {
  const video = useRef<HTMLVideoElement>(null);
  const held = useRef(false); // the visitor paused it, or it has ended: don't restart it on scroll
  const [state, setState] = useState<"idle" | "playing" | "paused" | "ended">("idle");

  const [muted, setMuted] = useState(false);
  const wantSound = useRef(true); // false once the visitor mutes it

  const start = async () => {
    const v = video.current;
    if (!v) return;
    v.muted = !wantSound.current;
    try { await v.play(); } catch (e) {
      if ((e as DOMException).name !== "NotAllowedError") return; // paused again before it could start
      v.muted = true;
      await v.play().catch(() => {}); // the poster stays if even this is blocked
    }
  };
  const play = () => { held.current = false; start(); };

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    held.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) v.pause();
      else if (e.intersectionRatio >= 0.1 && !held.current && v.paused) start();
    }, { threshold: [0, 0.1] });
    io.observe(v);

    // The first real interaction lets the browser play sound.
    const events = ["pointerup", "touchend", "keydown"] as const;
    const unlock = (e: Event) => {
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      events.forEach((n) => removeEventListener(n, unlock));
      if (!wantSound.current || (e.target as Element).closest?.("[data-sound]")) return;
      if (v.paused) v.muted = false; else start(); // falls back to muted if the browser still refuses
    };
    events.forEach((n) => addEventListener(n, unlock));
    return () => { io.disconnect(); events.forEach((n) => removeEventListener(n, unlock)); };
  }, []);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) play(); else { held.current = true; v.pause(); }
  };
  const sound = () => { const v = video.current; if (v) { v.muted = !v.muted; wantSound.current = !v.muted; } };
  const label = state === "playing" ? "Pause the film" : state === "ended" ? "Replay the film" : "Play the film";

  return (
    <figure className="film">
      <div className="screen">
        <div className="reel" data-started={state !== "idle" || undefined}>
          <video ref={video} playsInline preload="none" onClick={toggle} onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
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
        <button type="button" className="film-play" data-sound onClick={sound} aria-label={muted ? "Turn sound on" : "Mute"}><Icon name={muted ? "muted" : "sound"} /></button>
      </div>
    </figure>
  );
}
