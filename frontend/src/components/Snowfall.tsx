import React, { useState } from "react";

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
