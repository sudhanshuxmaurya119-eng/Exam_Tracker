import React, { useState } from "react";

export const Snowfall: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const [flakes] = useState(() => Array.from({ length: 110 }, (_, id) => {
    const depth = Math.random();
    const duration = 13 + (1 - depth) * 17;
    return {
      id,
      left: `${((id + Math.random()) / 110) * 100}%`,
      size: `${1 + depth * 2.2}px`,
      duration: `${duration}s`,
      delay: `${-Math.random() * duration}s`,
      drift: `${Math.random() * 44 - 22}px`,
      sway: `${Math.random() * 24 - 12}px`,
      opacity: .25 + depth * .48,
    };
  }));
  if (!enabled) return null;
  return <div aria-hidden="true" className="snowfall snowfall-on">
    {flakes.map(flake => <span key={flake.id} style={{
      left: flake.left, width: flake.size, height: flake.size,
      animationDuration: flake.duration, animationDelay: flake.delay,
      "--snow-drift": flake.drift, "--snow-sway": flake.sway, "--snow-opacity": flake.opacity,
    } as React.CSSProperties} />)}
  </div>;
};
