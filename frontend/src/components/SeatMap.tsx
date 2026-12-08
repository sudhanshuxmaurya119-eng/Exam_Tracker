import React, { useId } from "react";
import { SuppliedSeat } from "../data/suppliedSeating";

export const SeatMap: React.FC<{ seat: SuppliedSeat }> = ({ seat }) => {
  const id = useId().replace(/:/g, "");
  if (!seat.layout || seat.row === null || seat.column === null) return null;
  const { rows, columns, positions } = seat.layout;
  const depth = (rows - 1) * 11;
  const width = 90 + columns * 48 + depth;
  const height = 110 + rows * 37;
  const point = (r: number, c: number) => ({ x: 49 + (c - 1) * 48 + (rows - r) * 11, y: 83 + (r - 1) * 37 });
  const columnLabel = (c: number) => seat.plan.universityBatch ? `${Math.ceil(c / 2)}${c % 2 ? "A" : "B"}` : String(c);
  const selected = point(seat.row, seat.column);
  return (
    <figure className="mt-4 overflow-hidden rounded-2xl bg-[#f5f3ef] text-stone-900" aria-label="Your seat location">
      <figcaption className="flex items-center justify-between gap-2 px-4 pt-4 text-sm font-bold">
        <span>Your seat</span><span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs text-rose-700">{seat.room}</span>
      </figcaption>
      <svg role="img" aria-label={`Seat map for ${seat.room}: row ${seat.row}, column ${columnLabel(seat.column)} highlighted`}
        viewBox={`0 0 ${width} ${height}`} className="block w-full" style={{ maxHeight: 490 }}>
        <defs>
          <linearGradient id={`${id}-floor`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fafaf9"/><stop offset="1" stopColor="#e7e5e4"/></linearGradient>
          <linearGradient id={`${id}-chair`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#cbd5e1"/></linearGradient>
          <linearGradient id={`${id}-selected`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fb7185"/><stop offset="1" stopColor="#e11d48"/></linearGradient>
        </defs>
        <path d={`M${36 + depth} 51 H${width - 22} L${width - 22 - depth} ${height - 36} H25 Z`} fill="#d6d3d1" transform="translate(0 7)"/>
        <path d={`M${36 + depth} 51 H${width - 22} L${width - 22 - depth} ${height - 36} H25 Z`} fill={`url(#${id}-floor)`} stroke="#d6d3d1"/>
        {Array.from({ length: columns }, (_, c) => <text key={c} x={point(1, c + 1).x + 14} y="37" textAnchor="middle" fill="#78716c" fontSize="11" fontWeight="600">{columnLabel(c + 1)}</text>)}
        {Array.from({ length: rows }, (_, r) => <text key={r} x={point(r + 1, 1).x - 24} y={point(r + 1, 1).y + 5} textAnchor="middle" fill="#78716c" fontSize="11" fontWeight="600">{r + 1}</text>)}
        {positions.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([r, c]) => {
          const { x, y } = point(r, c);
          const active = r === seat.row && c === seat.column;
          return <g key={`${r}-${c}`} data-seat="true" data-selected={active ? "true" : undefined} transform={`translate(${x} ${y})`}>
            <title>{`Row ${r}, Column ${columnLabel(c)}${active ? " — Your seat" : ""}`}</title>
            <ellipse cx="15" cy="16" rx={active ? 23 : 19} ry={active ? 12 : 6} fill={active ? "#fda4af" : "#292524"} opacity={active ? .45 : .09}/>
            <path d="M3 1 V16 M25 1 V16 M10 9 V22 M31 8 V21" stroke={active ? "#9f1239" : "#94a3b8"} strokeWidth="2.5" strokeLinecap="round"/>
            <path d="M1 -2 L25 -2 L33 7 L9 7 Z" fill={active ? "#fda4af" : "#f8fafc"} stroke={active ? "#e11d48" : "#cbd5e1"}/>
            <path d="M9 7 H33 V11 H9 Z" fill={active ? "#be123c" : "#94a3b8"}/>
            <path d="M25 -2 L33 7 V11 L25 2 Z" fill={active ? "#9f1239" : "#64748b"}/>
            <rect x="0" y="-23" width="26" height="25" rx="5" fill={`url(#${id}-${active ? "selected" : "chair"})`} stroke={active ? "#be123c" : "#b0bac7"}/>
            <path d="M4 -18 H21" stroke={active ? "#fecdd3" : "#fff"} strokeWidth="2" strokeLinecap="round"/>
            {active && <text x="13" y="-7" textAnchor="middle" fill="white" fontSize="8" fontWeight="800">YOU</text>}
          </g>;
        })}
        <path d={`M${selected.x + 14} ${selected.y + 32} l-4 7 h8 Z`} fill="#e11d48"/>
      </svg>
    </figure>
  );
};
