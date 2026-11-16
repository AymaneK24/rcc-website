export const THEME_EVENT = "rcc-theme-change";

/** True when the page is showing the dark theme, chosen or from the system. */
export function isDark(): boolean {
  if (typeof document === "undefined") return true;
  const chosen = document.documentElement.dataset.theme;
  return chosen ? chosen === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
}

export function toggleTheme() {
  const root = document.documentElement;
  root.dataset.theme = isDark() ? "light" : "dark";
  try {
    localStorage.setItem("rcc-theme", root.dataset.theme);
  } catch {}
  window.dispatchEvent(new Event(THEME_EVENT));
}
