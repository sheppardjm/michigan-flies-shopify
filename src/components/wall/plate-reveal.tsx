"use client";

import { useEffect, useRef } from "react";

/**
 * Marks a plate once it enters view so its marks draw on: the hatch plate's rows,
 * a ranked answer's leader lines.
 * Content is visible by default; the animation is additive, never a gate.
 */
export function PlateReveal({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;
    el.dataset.reveal = "armed";
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.dataset.reveal = "in";
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="plate-reveal">
      {children}
    </div>
  );
}
