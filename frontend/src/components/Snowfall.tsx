import React, { useEffect, useState } from "react";

export function useSnowfall() {
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem("exam-snowfall") !== "off"; } catch { return true; }
  });
  const [reduced, setReduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return { enabled: enabled && !reduced, reduced, toggle: () => setEnabled(value => {
    const next = !value;
    try { localStorage.setItem("exam-snowfall", next ? "on" : "off"); } catch { /* Storage may be unavailable. */ }
    return next;
  }) };
}

export const Snowfall: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const [flakes] = useState(() => Array.from({ length: 36 }, (_, id) => ({
    id, left: `${Math.random() * 100}%`, size: `${2 + Math.random() * 3}px`,
    duration: `${12 + Math.random() * 14}s`, delay: `${-Math.random() * 26}s`,
    drift: `${Math.random() * 70 - 35}px`, opacity: .3 + Math.random() * .4,
  })));
  return <div aria-hidden="true" className={`snowfall ${enabled ? "snowfall-on" : ""}`}>
    {flakes.map(flake => <span key={flake.id} style={{ left: flake.left, width: flake.size, height: flake.size,
      animationDuration: flake.duration, animationDelay: flake.delay,
      "--snow-drift": flake.drift, "--snow-opacity": flake.opacity,
    } as React.CSSProperties} />)}
  </div>;
};
