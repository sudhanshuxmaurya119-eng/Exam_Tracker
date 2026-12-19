import React, { createContext, useContext, useState } from "react";
const Theme = createContext({ enabled: true, toggle: () => {} });
export const ChristmasThemeProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [enabled, setEnabled] = useState(() => { try { return (localStorage.getItem("exam-christmas") ?? localStorage.getItem("exam-snowfall")) !== "off"; } catch { return true; } });
  const toggle = () => setEnabled(previous => { const next = !previous; try { localStorage.setItem("exam-christmas", next ? "on" : "off"); } catch {} return next; });
  return <Theme.Provider value={{ enabled, toggle }}>{children}</Theme.Provider>;
};
export const useChristmasTheme = () => useContext(Theme);
export function ChristmasToggle() {
  const { enabled, toggle } = useChristmasTheme();
  const label = enabled ? "Disable Christmas Theme" : "Enable Christmas Theme";
  return <button type="button" onClick={toggle} aria-pressed={enabled} aria-label={label} title={label} className={`christmas-toggle ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-lg ${enabled ? "border-rose-200 bg-rose-50" : "border-stone-200 bg-stone-100 grayscale"}`}>{"\u{1F384}"}</button>;
}
export function ChristmasLights() {
  const colors = ["#be3444", "#287452", "#d6a646", "#719db7", "#f3dfab"];
  return <div aria-hidden="true" className="christmas-lights"><svg width="100%" height="25"><defs><pattern id="festive-wire" width="150" height="25" patternUnits="userSpaceOnUse"><path d="M0 2 Q75 18 150 2" fill="none" stroke="#496458" strokeWidth="1" />{colors.map((color, i) => {
    const x = 15 + i * 30;
    const y = 2 + 16 * (x / 150) * (1 - x / 150);
    return <g key={color}><path d={`M${x} ${y} v4`} stroke="#496458" /><ellipse className="christmas-bulb" style={{ animationDelay: `${i * -.7}s`, color }} cx={x} cy={y + 8} rx="3" ry="4" fill={color}/></g>;
  })}</pattern></defs><rect width="100%" height="25" fill="url(#festive-wire)" /></svg></div>;
}
export function ChristmasTree() {
  return <g><path d="M50 10 20 51h13L12 80h23L7 112h86L65 80h23L67 51h13Z" fill="#246349"/><path d="M50 22 33 51h10L26 80h15l-20 25h29Z" fill="#327b5b"/><path d="m50 0 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z" fill="#dfb85c"/><path d="M43 112h14v16H43Z" fill="#79503b"/><path d="M30 56q20 12 40 0M23 86q27 13 54 0" fill="none" stroke="#d9bc76" strokeWidth="2"/>{[[40,44],[63,68],[33,79],[52,94],[74,101]].map(([x,y],i)=><circle className="christmas-bulb" key={i} cx={x} cy={y} r="3" fill={i%2?'#f0d497':'#ce4654'}/>)}<path d="M12 112h76" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round"/></g>;
}
export function SantaDecoration() {
 return <g transform="translate(128 39)"><path d="M8 72q-6-50 30-50t30 50Z" fill="#b63343"/><path d="M14 52h48v9H14Z" fill="#293b36"/><path d="M34 51h10v11H34Z" fill="#e2be69"/><path d="M18 72v10h16V71m11 0v11h16V72" stroke="#293b36" strokeWidth="7"/><circle cx="38" cy="13" r="21" fill="#f0cfb6"/><path d="M17 13q0 34 21 34t21-34q-11 10-21 0-10 10-21 0" fill="#fffaf1"/><path d="M15 1q3-36 39-23l8 20Z" fill="#b63343"/><path d="M14 1h47" stroke="#fffaf1" strokeWidth="9" strokeLinecap="round"/><circle cx="57" cy="-22" r="6" fill="#fffaf1"/><circle cx="31" cy="12" r="1.6" fill="#293b36"/><circle cx="45" cy="12" r="1.6" fill="#293b36"/><ellipse cx="38" cy="19" rx="5" ry="4" fill="#e5a58b"/><path d="M12 37 0 52m61-15 12-12" stroke="#b63343" strokeWidth="12" strokeLinecap="round"/><circle cx="74" cy="22" r="6" fill="#fffaf1"/></g>;
}
export function ReindeerDecoration() {
 return <g transform="translate(220 50)"><path d="M13 49v31m15-29v29m25-30v30m10-33v33" stroke="#77523c" strokeWidth="6" strokeLinecap="round"/><ellipse cx="38" cy="43" rx="31" ry="18" fill="#a87c54"/><path d="M58 39 64 7" stroke="#a87c54" strokeWidth="17" strokeLinecap="round"/><ellipse cx="67" cy="8" rx="17" ry="11" fill="#b58a62"/><circle cx="81" cy="8" r="4" fill="#b63343"/><circle cx="70" cy="4" r="2" fill="#293b36"/><path d="m58 0-8-17m3 6-8-1m16 9 3-20m0 10 8-7" fill="none" stroke="#77523c" strokeWidth="3" strokeLinecap="round"/><path d="m58 20 12 3" stroke="#b63343" strokeWidth="5"/><circle cx="69" cy="26" r="3" fill="#dfb85c"/></g>;
}
export function ChristmasScene() {
 const { enabled } = useChristmasTheme();
 if (!enabled) return null;
 return <div className="christmas-scene" aria-hidden="true"><svg viewBox="0 0 330 144" width="330" height="144"><ellipse cx="165" cy="133" rx="157" ry="7" fill="#e8edef"/><g transform="translate(18 3)"><ChristmasTree/></g><g className="christmas-santa"><SantaDecoration/></g><g className="christmas-reindeer"><ReindeerDecoration/></g><g transform="translate(108 107)"><rect width="24" height="25" rx="2" fill="#b63343"/><path d="M12 0v25M0 8h24" stroke="#dfb85c" strokeWidth="3"/></g></svg></div>;
}
