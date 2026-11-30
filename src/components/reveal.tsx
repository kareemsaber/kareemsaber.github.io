"use client";

import { useEffect } from "react";

export function Reveal() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const element = entry.target as HTMLElement;
          element.animate([{ transform: "translateY(14px)" }, { transform: "translateY(0)" }], {
            duration: 430,
            easing: "cubic-bezier(.2,.65,.3,1)",
          });
          observer.unobserve(element);
        }
      }
    }, { threshold: 0.2 });
    document.querySelectorAll(".section-heading, .feature-info, .case-block").forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return null;
}
