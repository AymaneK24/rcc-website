"use client";

import { useEffect } from "react";

/**
 * Fades sections in as they scroll into view. Content is visible by default: the hidden state
 * only applies once this runs (html.js), and reduced motion turns it off in CSS.
 */
export default function Reveal() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (!("IntersectionObserver" in window)) return;
    // Anything already on screen (a deep link to #faq, say) shows at once, without a fade.
    const vh = window.innerHeight;
    els.forEach((el) => { if (el.getBoundingClientRect().top < vh) el.classList.add("in"); });
    document.documentElement.classList.add("js");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => { if (!el.classList.contains("in")) io.observe(el); });
    return () => io.disconnect();
  }, []);
  return null;
}
