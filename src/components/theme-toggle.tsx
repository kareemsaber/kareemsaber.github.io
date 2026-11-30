"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useRef } from "react";

export function ThemeToggle() {
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function sync() {
      button.current?.setAttribute("aria-pressed", String(document.documentElement.dataset.theme === "dark"));
    }

    function storageChanged(event: StorageEvent) {
      if (event.key !== "portfolio-theme" && event.key !== null) return;
      document.documentElement.dataset.theme = event.newValue === "dark" ? "dark" : "light";
      sync();
    }

    sync();
    window.addEventListener("storage", storageChanged);
    return () => window.removeEventListener("storage", storageChanged);
  }, []);

  function toggle() {
    const root = document.documentElement;
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = theme;
    button.current?.setAttribute("aria-pressed", String(theme === "dark"));
    try { localStorage.setItem("portfolio-theme", theme); } catch { /* Keep the current page usable. */ }
  }

  return (
    <button type="button" className="theme-toggle" ref={button} aria-label="Dark mode" aria-pressed={false} onClick={toggle}>
      <Moon className="theme-moon" size={17} aria-hidden="true" />
      <Sun className="theme-sun" size={17} aria-hidden="true" />
    </button>
  );
}
