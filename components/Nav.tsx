"use client";

import { useEffect, useState } from "react";
import { REPO, REPO_URL } from "@/lib/site";
import { GitHubIcon, Logo } from "./icons";
import { toggleTheme } from "./theme";

const LINKS = [
  { href: "#demo", label: "Live demo" },
  { href: "#how", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#integrations", label: "Integrations" },
  { href: `${REPO_URL}/tree/main/app/docs`, label: "Docs" },
  { href: "#community", label: "Community" },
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
  const stars = useStars();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`nav${scrolled ? " scrolled" : ""}`}>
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
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <circle cx="12" cy="12" r="4.2" />
              <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
            </svg>
          </button>
          <a className="btn btn-primary" href="#quickstart">Get started</a>
          <button className="icon-btn menu-btn" type="button" aria-label="Open menu" aria-expanded={open} aria-controls="nav-links" onClick={() => setOpen((o) => !o)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </button>
        </div>
      </div>
    </header>
  );
}
