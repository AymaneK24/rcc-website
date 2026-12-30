"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

/** The console running an investigation. Plays once when it comes into view, then rests on the answer. */
export default function Film() {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = video.current;
    if (!v || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { io.disconnect(); v.play().catch(() => {}); } // the poster stays if autoplay is blocked
    }, { threshold: 0.45 });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  const toggle = () => { const v = video.current; if (v) { if (v.paused) v.play().catch(() => {}); else v.pause(); } };

  return (
    <figure className="film">
      <div className="screen">
        <video ref={video} muted playsInline preload="metadata" poster="/shots/film.webp" width={1920} height={1200}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
          aria-label="The console investigates why checkout requests are failing. It searches logs, reads Kubernetes state and recent changes, then answers that a database upgrade changed the pod's labels. Confidence after checks: high.">
          <source src="/shots/film.webm" type='video/webm; codecs="av01.0.08M.08"' />
          <source src="/shots/film.mp4" type="video/mp4" />
        </video>
      </div>
      <button type="button" onClick={toggle} aria-label={playing ? "Pause the film" : "Play the film"}><Icon name={playing ? "pause" : "play"} /></button>
    </figure>
  );
}
