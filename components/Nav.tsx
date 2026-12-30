"use client";

import { useEffect, useRef, useState } from "react";
import { DEMO_URL, REPO, REPO_URL } from "@/lib/site";
import { GitHubIcon, Icon, Logo } from "./icons";
import { toggleTheme } from "./theme";

const LINKS = [
  { href: "#how", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#integrations", label: "Tech specs" },
  { href: `${REPO_URL}/tree/main/app/docs`, label: "Docs" },
  { href: "#community", label: "Open source" },
  { href: DEMO_URL, label: "Live demo" },
];

function useStars() {
  const [stars, setStars] = useState<string>("");
  useEffect(() => {
    fetch(`https://api.github.com/repos/${REPO}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.stargazers_count === "number") {
          const n: number = d.stargazers_count;
          setStars(n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));
        }
      })
      .catch(() => {}); // stays hidden while the repository is private or the API is unreachable
  }, []);
  return stars;
}

export default function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const stars = useStars();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The mobile menu closes on Escape (focus goes back to its button) and when the window grows past it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); menuBtn.current?.focus(); } };
    const mq = matchMedia("(min-width: 1041px)");
    const onWide = () => { if (mq.matches) setOpen(false); };
    window.addEventListener("keydown", onKey);
    mq.addEventListener("change", onWide);
    return () => { window.removeEventListener("keydown", onKey); mq.removeEventListener("change", onWide); };
  }, [open]);

  return (
    <header className={`nav${scrolled ? " scrolled" : ""}${open ? " menu-open" : ""}`}>
      <div className="wrap nav-in">
        <a className="brand" href="#top" aria-label="Root Cause Console home">
          <Logo />
          Root Cause Console
        </a>
        <nav className={`nav-links${open ? " open" : ""}`} id="nav-links" aria-label="Main" onClick={(e) => { if ((e.target as HTMLElement).tagName === "A") setOpen(false); }}>
          {LINKS.map((l) => <a key={l.label} href={l.href}>{l.label}</a>)}
        </nav>
        <div className="nav-end">
          <a className="gh" href={REPO_URL} aria-label="Root Cause Console on GitHub">
            <GitHubIcon />
            <span className="gh-label">GitHub</span>
            {stars && <span data-stars>{stars}</span>}
          </a>
          <button className="icon-btn" type="button" aria-label="Switch between light and dark" onClick={toggleTheme}>
            <Icon name="sun" />
          </button>
          <a className="btn btn-primary" href="#quickstart">Get started</a>
          <button ref={menuBtn} className="icon-btn menu-btn" type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="nav-links" onClick={() => setOpen((o) => !o)}>
            <Icon name="menu" className="bars" />
            <Icon name="x" className="x" />
          </button>
        </div>
      </div>
    </header>
  );
}
